// Socialstyrelsens statistikdatabas – väntetider till primärvård per vårdcentral (ägarens ja 2026-12-11).
// Formuläret resultat.aspx (inget API, ingen robots.txt). Lugnt tempo: en fråga åt gången, 15 s mellan frågorna,
// en region per fråga (långt under gränsen 70 000 celler). Svaren cachas i ../../radata/socialstyrelsen/ och
// frågas bara om när cachen är äldre än 25 dagar (databasen uppdateras månadsvis). Källa ska anges:
// "Socialstyrelsens statistikdatabas för väntetider i primärvården".
//   node scripts/14-fetch-vantetider.mjs [--tvinga]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const ROT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const UT = path.join(ROT, "..", "..", "radata", "socialstyrelsen");
fs.mkdirSync(UT, { recursive: true });
const BAS = "https://sdb.socialstyrelsen.se/vantetider-primarvard/";
const UA = "Mozilla/5.0 (compatible; vardcentralen.nu datahamtning)";
const tvinga = process.argv.includes("--tvinga");
const vanta = (ms) => new Promise((r) => setTimeout(r, ms));
let cookie = "";
async function hamta(url, body) {
  const r = await fetch(url, { method: body ? "POST" : "GET", headers: { "user-agent": UA, cookie, referer: BAS, ...(body ? { "content-type": "application/x-www-form-urlencoded" } : {}) }, body });
  const sc = r.headers.get("set-cookie"); if (sc) cookie = sc.split(";")[0];
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return Buffer.from(await r.arrayBuffer()).toString("utf8");
}
const farsk = (p, dagar) => !tvinga && fs.existsSync(p) && Date.now() - fs.statSync(p).mtimeMs < dagar * 864e5;
const startFil = path.join(UT, "start.html");
if (!farsk(startFil, 25)) { fs.writeFileSync(startFil, await hamta(BAS)); await vanta(5000); }
const start = fs.readFileSync(startFil, "utf8");
const dold = (id) => (start.match(new RegExp(`id='${id}'[^>]*value='([^']*)'`)) ?? start.match(new RegExp(`id="${id}"[^>]*value="([^"]*)"`)))?.[1]?.split("|") ?? [];
const regionNamn = Object.fromEntries([...(start.match(/name='REGION'[\s\S]*?<\/select>/)?.[0] ?? "").matchAll(/<option[^>]*value='(\d+)'[^>]*>([^<]*)/g)].map((m) => [m[1], m[2]]));

const ATT = {
  bed: { fordelning: "VARDCENTRAL", rss: "RSS3", matt: ["InomNollAndel", "InomTreAndel", "Median", "TotaltExklPvv"], faltMatt: "IND" },
  // Första kontakt (TELECHATT) gav inget resultat via formuläret 2026-12-11 och frågas inte.
};
for (const AR of (process.env.AR ?? "2025,2024").split(",")) for (const [nyckel, A] of Object.entries(ATT)) {
  const reg = dold(`${A.rss}_REGION`), vc = dold(`${A.rss}_SJUKHUS`);
  const regioner = [...new Set(reg)].filter((r) => r && r !== "0" && (!process.env.REGION || process.env.REGION === r));
  for (const r of regioner) {
    const fil = path.join(UT, `${nyckel}-${AR}-r${r}.html`);
    if (farsk(fil, 25)) continue;
    const koder = [...new Set(vc.filter((_, i) => reg[i] === r))].filter((k) => k && k !== "0");
    if (!koder.length) continue;
    const p = new URLSearchParams();
    const v = (l) => l.map((x) => `;${x};`).join("");
    const satt = (n, l) => { for (const x of l) p.append(n, x); p.set("v" + n, v(l)); };
    p.set("TYP", "TABELL");
    satt("ARMANAD_IND", ["AR"]); satt("FORDELNING", [A.fordelning]); satt("AR", [AR]); satt(A.faltMatt, A.matt);
    satt("REGION", [r]); satt("VARDCENTRAL", koder);
    if (nyckel === "tel") satt("PVTYP", ["0"]);
    p.set("OMR_ANTALRADER", String(koder.length));
    for (const [k, x] of Object.entries({ AR_MIN: "2019", MANAD_MIN: "0", AR_MAX: "2026", MANAD_MAX: "10", clientScreenWidth: "1200", clientScreenHeight: "900" })) p.set(k, x);
    try {
      const html = await hamta(BAS + "resultat.aspx", p.toString());
      fs.writeFileSync(fil, html);
      console.log(`${nyckel} ${regionNamn[r] ?? r}: ${koder.length} vårdcentraler, ${html.length} byte`);
    } catch (e) { console.error(`${nyckel} ${r}: ${e.message}`); process.exitCode = 1; }
    await vanta(15000);
  }
}
fs.writeFileSync(path.join(UT, "hamtad.txt"), new Date().toISOString().slice(0, 10));
