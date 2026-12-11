// Antal listade per vårdcentral där regionen själv publicerar det (ägarens ja 2026-12-11):
//  - Region Blekinge: webbtabeller per månad (valbara-vardcentraler.html)
//  - Region Dalarna: kvartals-PDF:er "listningsstatistik vårdcentraler totalt" (månadsvärden), läses med pdftotext
//    (poppler-utils). Saknas pdftotext hoppas Dalarna över och förra resultatet används.
// Västmanland (senaste fil 2025-09, tabellen går inte att läsa ut säkert) och Halland (bara årsrapport) tas inte med.
// Resultat: ../../radata/listning/listning.json. Ett anrop åt gången, 5 s mellan.
//   node scripts/15-fetch-listning.mjs
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const ROT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const UT = path.join(ROT, "..", "..", "radata", "listning");
fs.mkdirSync(UT, { recursive: true });
const UA = "Mozilla/5.0 (compatible; vardcentralen.nu datahamtning)";
const vanta = (ms) => new Promise((r) => setTimeout(r, ms));
const hamta = async (u, bin = false) => { const r = await fetch(u, { headers: { "user-agent": UA } }); if (!r.ok) throw new Error(`${u}: HTTP ${r.status}`); await vanta(5000); return bin ? Buffer.from(await r.arrayBuffer()) : r.text(); };
const avk = (s) => s.replace(/<[^>]+>/g, "").replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/\s+/g, " ").trim();
const tal = (s) => Number(String(s).replace(/[\s ]/g, ""));
const MAN = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];
const fil = path.join(UT, "listning.json");
const ut = fs.existsSync(fil) ? JSON.parse(fs.readFileSync(fil, "utf8")) : {};

// Blekinge
try {
  const url = "https://regionblekinge.se/samverkan-blekinge/halsa/avtal-och-overenskommelser/halsoval-blekinge/valbara-vardcentraler.html";
  const s = await hamta(url);
  const rader = {};
  const delar = s.split(/<table/).slice(1);
  let forra = "";
  const rubriker = [...s.matchAll(/listade per vårdcentral\s+([a-zåäö]+)\s+(\d{4})/gi)].map((m) => `${m[2]}-${String(MAN.indexOf(m[1].toLowerCase()) + 1).padStart(2, "0")}`);
  delar.forEach((d, i) => {
    let man = rubriker[i] ?? null;
    if (!man || man === forra) return; forra = man;
    for (const r of d.split("</table>")[0].matchAll(/<tr[\s\S]*?<\/tr>/g)) {
      const c = [...r[0].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map((m) => avk(m[1]));
      if (c.length < 3 || !/\d/.test(c[1]) || /summa|övrigt/i.test(c[0])) continue;
      (rader[c[0]] ??= {})[man] = tal(c[1]) + tal(c[2]);
    }
  });
  ut.blekinge = { kalla: "Region Blekinge, Hälsoval Blekinge – valbara vårdcentraler (antal listade, blekingar och utomlänningar)", url, hamtad: new Date().toISOString().slice(0, 10), enheter: rader };
  console.log("Blekinge:", Object.keys(rader).length, "vårdcentraler", rubriker.length, "månader");
} catch (e) { console.error("Blekinge:", e.message); process.exitCode = 1; }

// Dalarna
try {
  const sida = "https://www.regiondalarna.se/plus/vard/vardval-dalarna/vardval-primarvard/antal-listade-pa-vardcentraler/";
  const s = await hamta(sida);
  const pdfer = [...new Set([...s.matchAll(/href="([^"]*\/(\d{4})-([a-zåäö]+)[-_]listningsstatistik-vardcentraler-totalt-dalarna[^"]*\.pdf)"/gi)].map((m) => m[1]))];
  const rader = {};
  // Senaste PDF:en har alla årets månader. pdftotext -table ger en rad per vårdcentral.
  const MANT = (x) => MAN.indexOf(x.toLowerCase());
  const sist = pdfer.map((p) => ({ p, ar: +p.match(/(\d{4})-/)[1], m: MANT(p.match(/\d{4}-([a-zåäö]+)/i)[1]) })).sort((a, b) => a.ar - b.ar || a.m - b.m).at(-1);
  if (sist) {
    const lok = path.join(UT, "dalarna-" + path.basename(sist.p));
    if (!fs.existsSync(lok)) fs.writeFileSync(lok, await hamta(new URL(sist.p, sida).href, true));
    const txt = execFileSync("pdftotext", ["-table", "-enc", "UTF-8", lok, "-"]).toString().replace(/\r/g, "");
    const rad = txt.split("\n");
    const huvud = rad.find((r) => /Listad VC/.test(r)) ?? "";
    const manader = [...huvud.matchAll(/(Januari|Februari|Mars|April|Maj|Juni|Juli|Augusti|September|Oktober|November|December)/g)].map((m) => `${sist.ar}-${String(MANT(m[1]) + 1).padStart(2, "0")}`);
    for (const r of rad) {
      const m = r.match(/^\s*(\S.*?\S)\s{2,}(\d[\d\s]*)$/);
      if (!m || /Totalsumma|Listad VC|Listade totalt/.test(m[1])) continue;
      const tok = m[2].trim().split(/\s+/);
      const v = [];
      for (let i = 0; i < tok.length; i++) { if (tok[i + 1]?.length === 3 && tok[i].length <= 3) { v.push(+(tok[i] + tok[i + 1])); i++; } else v.push(+tok[i]); }
      if (v.length !== manader.length) { console.error(`Dalarna ${m[1]}: ${v.length} värden för ${manader.length} månader, hoppar över`); continue; }
      rader[m[1]] = Object.fromEntries(manader.map((x, j) => [x, v[j]]));
    }
  }
  ut.dalarna = { kalla: "Region Dalarna, Vårdval primärvård – antal listade på vårdcentraler", url: sida, hamtad: new Date().toISOString().slice(0, 10), enheter: rader };
  console.log("Dalarna:", Object.keys(rader).length, "vårdcentraler ur", sist?.p);
} catch (e) { console.error("Dalarna:", e.message); process.exitCode = 1; }
fs.writeFileSync(fil, JSON.stringify(ut, null, 1));
