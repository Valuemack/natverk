// Engångsskript 2026-12-03: förslag till sammanslagning (sammanslagning-forslag.csv) och frysta underlag.
//   node sites/forskolor/scripts/forslag.mjs <kvalitet.json>   (från natverk-roten, mot dist byggd FÖRE ändringen)
// Underlag: dist/sitemap-0.xml (alla URL:er före sammanslagningen), data/gsc-sidor.json (scripts/gsc-sidor.mjs,
// Search Console 1 sep–30 nov 2026) och kvalitet.mjs --json (ordantal).
// Skriver:
//   data/gamla-url.txt      – alla sitemap-URL:er före sammanslagningen (fryst, underlag för _redirects)
//   data/behall-enheter.txt – förskolesidor med egna visningar i Search Console (fryst lista; bara de får egen sida)
//   sammanslagning-forslag.csv
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const kv = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const ordFor = new Map(kv.fel.ord.map((x) => [x.url, x.ord]));
const gsc = JSON.parse(fs.readFileSync(path.join(ROT, "data/gsc-sidor.json"), "utf8"));
const xml = fs.readFileSync(path.join(ROT, "dist/sitemap-0.xml"), "utf8");
const urler = [...xml.matchAll(/<loc>https:\/\/[^/]+(\/[^<]*)<\/loc>/g)].map((m) => decodeURIComponent(m[1]));

const ARSIDOR = new Set(["guider", "lan", "om", "jamfor", "maxtaxa", "forskoleplats", "allman-forskola", "forskoleklass", "forskollarare", "inskolning", "kommunal-eller-fristaende", "lpfo-18", "packlista", "pedagogisk-omsorg"]);
const rader = [], behall = [];
for (const u of urler) {
  const d = u.split("/").filter(Boolean);
  const g = gsc.sidor[u] ?? { visningar: 0, klick: 0, position: null };
  const ord = ordFor.get(u) ?? "≥1500";
  let typ, forslag, mal = "", skal;
  if (d[0] === "lan" && d.length === 2) {
    typ = "län"; forslag = "slå ihop"; mal = `/#lan-${d[1]}`;
    skal = `${ord} ord. Kommunerna, antalet förskolor och länets Skolverkssiffror finns redan på startsidan (länslistan med ankare per län och länstabellen); per län finns inte belagd text för 1 500 ord utan mallmeningar.`;
  } else if (u === "/guider/") {
    typ = "hubb"; forslag = "slå ihop"; mal = "/#guider";
    skal = `${ord} ord, ${g.visningar} visningar. Samma guidelista finns på startsidan.`;
  } else if (u === "/om/") {
    typ = "om"; forslag = "bygg ut"; skal = "Blir sajtens enda om- och metodsida: källor, definitioner och vad statistiken gäller.";
  } else if (d.length === 2 && !ARSIDOR.has(d[0])) {
    typ = "förskola";
    if (g.visningar > 0) { forslag = "behåll"; behall.push(u); skal = `egna visningar i Search Console (${g.visningar})`; }
    else { forslag = "slå ihop"; mal = `/${d[0]}/#${d[1]}`; skal = `${ord} ord, 0 visningar sep–nov. Förskolan står kvar med ankare på kommunsidan.`; }
  } else continue;
  rader.push([u, typ, mal, ord, g.visningar, g.klick, g.position ?? "", forslag, skal]);
}
const q = (v) => `"${String(v).replace(/"/g, '""')}"`;
fs.writeFileSync(path.join(ROT, "sammanslagning-forslag.csv"),
  [["kalla", "sidtyp", "mal", "ord", "visningar_sep_nov", "klick", "snittposition", "forslag", "skal"], ...rader].map((r) => r.map(q).join(";")).join("\n") + "\n");
fs.writeFileSync(path.join(ROT, "data/gamla-url.txt"), urler.join("\n") + "\n");
fs.writeFileSync(path.join(ROT, "data/behall-enheter.txt"), behall.join("\n") + "\n");
const per = rader.reduce((m, r) => (m[`${r[1]}: ${r[7]}`] = (m[`${r[1]}: ${r[7]}`] ?? 0) + 1, m), {});
console.log(`${urler.length} URL:er i sitemapen.`, per);
