// Skriver sammanslagning-forslag.csv ur Search Console (senaste 3 månaderna) och data/gamla-url.txt.
// Regel (samma som bensinstationer, ägarens beslut 2026-12-03):
//   badplatssida med minst 10 visningar eller minst ett klick  → "behåll" (egen efterfrågan, förstärks)
//   1–9 visningar utan klick                                  → "granska" (slås ihop: tunn mallsida, ingen egen efterfrågan)
//   inga visningar                                            → "slå ihop"
// Målet är alltid kommunsidan, där badplatsen finns kvar som avsnitt med id = sluggen.
// Kör från natverk-roten: node sites/badstrander/scripts/sammanslagning-forslag.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gsc } from "../../../scripts/seo/gsc.mjs";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SAJT = "sc-domain:xn--badstrnder-v5a.se";
const iso = (d) => d.toISOString().slice(0, 10);
const slut = new Date(Date.now() - 864e5), start = new Date(slut - 92 * 864e5);
const r = await gsc(`sites/${encodeURIComponent(SAJT)}/searchAnalytics/query`, {
  startDate: iso(start), endDate: iso(slut), dimensions: ["page"], rowLimit: 25000, dataState: "all",
});
const m = new Map();
for (const x of r.rows ?? []) {
  const p = decodeURI(new URL(x.keys[0]).pathname); // http- och https-varianten räknas ihop
  const o = m.get(p) ?? { v: 0, k: 0 };
  o.v += x.impressions; o.k += x.clicks; m.set(p, o);
}
const gamla = fs.readFileSync(path.join(ROT, "data/gamla-url.txt"), "utf8").split(/\r?\n/).filter(Boolean);
const enheter = gamla.filter((u) => u.split("/").filter(Boolean).length === 2 && !u.startsWith("/lan/"));
const rader = enheter.map((u) => {
  const { v, k } = m.get(u) ?? { v: 0, k: 0 };
  const forslag = v >= 10 || k >= 1 ? "behåll" : v > 0 ? "granska" : "slå ihop";
  return [u, `/${u.split("/")[1]}/`, forslag, v, k];
});
fs.writeFileSync(path.join(ROT, "sammanslagning-forslag.csv"),
  [`kalla;mal;forslag;visningar_${iso(start)}_${iso(slut)};klick`, ...rader.map((x) => x.join(";"))].join("\n") + "\n");
const n = (f) => rader.filter((x) => x[2] === f).length;
console.log(`sammanslagning-forslag.csv: ${rader.length} badplatssidor – behåll ${n("behåll")}, granska ${n("granska")}, slå ihop ${n("slå ihop")}.`);
