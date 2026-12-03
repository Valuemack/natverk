// Hämtar visningar/klick per sida ur Search Console (senaste 3 månaderna) och sparar data/gsc-sidor.json.
// Underlag för sammanslagningen 2026-12-03: förskolesidor med egna visningar behålls, övriga slås ihop.
//   node sites/forskolor/scripts/gsc-sidor.mjs   (från natverk-roten)
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";
import { gsc } from "../../../scripts/seo/gsc.mjs";

const ROT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SAJT = "sc-domain:xn--frskolor-n4a.nu";
const iso = (d) => d.toISOString().slice(0, 10);
const slut = new Date(Date.now() - 2 * 864e5), start = new Date(slut - 90 * 864e5);

const rader = [];
for (let startRow = 0; ; startRow += 25000) {
  const j = await gsc(`sites/${encodeURIComponent(SAJT)}/searchAnalytics/query`, {
    startDate: iso(start), endDate: iso(slut), dimensions: ["page"], rowLimit: 25000, startRow, dataState: "all",
  });
  rader.push(...(j.rows ?? []));
  if ((j.rows ?? []).length < 25000) break;
}
const sidor = {};
for (const r of rader) {
  const p = decodeURIComponent(new URL(r.keys[0]).pathname);
  const s = (sidor[p] ??= { visningar: 0, klick: 0, posSumma: 0 });
  s.visningar += r.impressions; s.klick += r.clicks; s.posSumma += r.position * r.impressions;
}
const ut = Object.fromEntries(Object.entries(sidor).map(([p, s]) => [p, { visningar: s.visningar, klick: s.klick, position: s.visningar ? +(s.posSumma / s.visningar).toFixed(1) : null }]));
writeFileSync(join(ROT, "data", "gsc-sidor.json"), JSON.stringify({ period: { start: iso(start), slut: iso(slut) }, sidor: ut }, null, 1));
console.log(`${Object.keys(ut).length} sidor med visningar ${iso(start)}–${iso(slut)}`);
