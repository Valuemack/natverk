// Unikhetstest mellan sajterna: får ingen mening gemensam med postabrev.se:s brevsidor.
// Jämför varje byggd sida i dist/ med alla sidor som postabrev publicerar (postabrev-lovable/public/data/brevsidor/*.json,
// läses bara, ändras aldrig). Namn byts mot § och siffror mot # innan jämförelsen, så att "Brevlådor i Stockholm: 358"
// och "Brevlådor i Malmö: 120" räknas som samma mening.
//
//   node scripts/mot-postabrev.mjs                 sammanfattning och de sämsta sidorna
//   node scripts/mot-postabrev.mjs --visa /x       visar delade meningar och fraser för sidan /x
//   node scripts/mot-postabrev.mjs --alla          listar alla delade meningar
//
// Två mått per sida:
//   meningar  – meningar (minst 5 ord) som finns ordagrant på någon postabrev-sida. Krav: 0.
//   fraser    – andel av sidans 8-ordsfraser som också finns hos postabrev (fångar halvt omskrivna meningar). Krav: under 2 %.
// Tabeller och listor med platser (data-lista="platser") räknas inte; de är fakta (adresser, tider).
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { brodtext, huvudinnehall, namnRegex } from "./text.mjs";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// BL_DIST: egen utmapp (t.ex. när flera bygger samtidigt). Standard: dist/.
const DIST = process.env.BL_DIST ? path.resolve(process.env.BL_DIST) : path.join(ROT, "dist");
const DATA = path.join(ROT, "src/content/brevsidor/data");
const POSTABREV = path.resolve(ROT, "../../../postabrev-lovable/public/data/brevsidor");
const args = process.argv.slice(2);
const GRANS_FRASER = 0.02;

const namn = namnRegex(DATA);
const norm = (s) => s.replace(namn, "§").toLowerCase().replace(/\d+([ ,.:]\d+)*/g, "#").replace(/[^\p{L}#§ ]+/gu, " ").replace(/\s+/g, " ").trim();
function meningarAv(html) {
  const ut = [];
  for (const b0 of brodtext(html, { hoppaGemensam: false })) {
    const b = b0.replace(/\b(kl|ca|t\.ex|bl\.a|st|nr|resp|jfr|tel)\. /g, "$1._");
    for (const s of b.split(/(?<=[.!?])\s+(?=[A-ZÅÄÖ0-9"§(])/u)) {
      const n = norm(s);
      if (n.split(" ").length >= 5) ut.push({ text: s.trim(), n });
    }
  }
  return ut;
}
const fraser = (n, k = 8) => { const o = n.split(" "); const ut = []; for (let i = 0; i + k <= o.length; i++) ut.push(o.slice(i, i + k).join(" ")); return ut; };

// ---------------------------------------------------------------- postabrev
if (!fs.existsSync(POSTABREV)) { console.error(`Hittar inte ${POSTABREV}`); process.exit(2); }
const pMeningar = new Map(); // norm -> postabrev-sida
const pFraser = new Set();
const pFiler = fs.readdirSync(POSTABREV).filter((f) => f.endsWith(".json"));
for (const f of pFiler) {
  const j = JSON.parse(fs.readFileSync(path.join(POSTABREV, f), "utf8"));
  const html = j.html ?? zlib.gunzipSync(Buffer.from(j.z, "base64")).toString("utf8");
  const sida = j.path ?? "/" + f.replace(/\.json$/, "").replace(/__/g, "/");
  for (const m of meningarAv(html)) {
    if (!pMeningar.has(m.n)) pMeningar.set(m.n, sida);
    for (const fr of fraser(m.n)) pFraser.add(fr);
  }
  // title, description och h1 räknas också
  for (const t of [j.title, j.description, j.h1]) if (t) { const n = norm(t); if (n.split(" ").length >= 4) pMeningar.set(n, sida + " (head)"); }
}

// ---------------------------------------------------------------- brevladorna
function sidorIDist(dir, bas = "") {
  const ut = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory() && !["assets", "data", "vendor", ".vite"].includes(e.name)) ut.push(...sidorIDist(path.join(dir, e.name), `${bas}/${e.name}`));
    else if (e.name === "index.html") ut.push({ path: bas || "/", fil: path.join(dir, e.name) });
    else if (e.name.endsWith(".html") && !(bas === "" && e.name === "404.html")) ut.push({ path: `${bas}/${e.name.slice(0, -5)}`, fil: path.join(dir, e.name) });
  }
  return ut;
}
const resultat = [];
for (const s of sidorIDist(DIST)) {
  const full = fs.readFileSync(s.fil, "utf8");
  const head = [/<title>([^<]*)/.exec(full)?.[1], /name="description" content="([^"]*)/.exec(full)?.[1]].filter(Boolean);
  const m = meningarAv(huvudinnehall(s.fil));
  for (const t of head) { const n = norm(t); if (n.split(" ").length >= 4) m.push({ text: `[head] ${t}`, n }); }
  const delade = m.filter((x) => pMeningar.has(x.n));
  const alla = m.flatMap((x) => fraser(x.n));
  const fr = alla.filter((x) => pFraser.has(x));
  resultat.push({ path: s.path, meningar: m.length, delade, fraserAndel: alla.length ? fr.length / alla.length : 0, fraser: [...new Set(fr)] });
}

const pct = (x) => `${(x * 100).toFixed(1)} %`;
const medDelade = resultat.filter((r) => r.delade.length);
const overFraser = resultat.filter((r) => r.fraserAndel >= GRANS_FRASER);
console.log(`Jämförde ${resultat.length} sidor på brevladorna.se med ${pFiler.length} sidor på postabrev.se (${pMeningar.size} meningar).`);
console.log(`Sidor med minst en ordagrant delad mening: ${medDelade.length} (totalt ${medDelade.reduce((n, r) => n + r.delade.length, 0)} meningar)`);
console.log(`Sidor där minst ${pct(GRANS_FRASER)} av 8-ordsfraserna finns hos postabrev: ${overFraser.length}`);
console.log("\nSämsta sidorna:");
for (const r of [...resultat].sort((a, b) => b.delade.length - a.delade.length || b.fraserAndel - a.fraserAndel).slice(0, 15)) {
  console.log(`  ${String(r.delade.length).padStart(3)} meningar  ${pct(r.fraserAndel).padStart(6)} fraser  ${r.path}`);
}
const vi = args.indexOf("--visa");
if (vi >= 0) {
  const r = resultat.find((x) => x.path === args[vi + 1]);
  if (r) {
    console.log(`\n${r.path}: delade meningar`);
    for (const d of r.delade) console.log(`  [${pMeningar.get(d.n)}] ${d.text}`);
    console.log(`\n${r.path}: delade 8-ordsfraser`);
    for (const f of r.fraser) console.log("  " + f);
  }
}
if (args.includes("--alla")) {
  const per = new Map();
  for (const r of resultat) for (const d of r.delade) per.set(d.n, { text: d.text, mot: pMeningar.get(d.n), n: (per.get(d.n)?.n ?? 0) + 1 });
  console.log("\nAlla delade meningar (antal sidor):");
  for (const x of [...per.values()].sort((a, b) => b.n - a.n)) console.log(`  ${String(x.n).padStart(4)}  [${x.mot}] ${x.text}`);
}
const ok = !medDelade.length && !overFraser.length;
console.log(ok ? "\nOK: ingen delad mening och inga sidor över frasgränsen." : "\nINTE OK.");
process.exitCode = ok ? 0 : 1;
