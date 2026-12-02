// Hämtar Search Console-data för apoteken.nu FÖRE fallet 28 nov 2026 och sparar efterfrågan per sida.
//   node scripts/gsc-efterfragan.mjs [start=2026-10-03] [slut=2026-11-26]
// Utdata: data/gsc-efterfragan.json  { period, sidor: { "/sokvag/": { v, k, pos, fragor: [[fraga, visningar, position], …] } } }
// Nyckeln läses av scripts/seo/gsc.mjs och skrivs aldrig ut. Filen innehåller bara visningar, klick och sökfrågor.
import { writeFileSync } from "node:fs";
import { gsc } from "../../../scripts/seo/gsc.mjs";

const [start = "2026-10-03", slut = "2026-11-26"] = process.argv.slice(2);
const S = `sites/${encodeURIComponent("sc-domain:apoteken.nu")}/searchAnalytics/query`;
const hamta = async (dimensions) => {
  const ut = [];
  for (let startRow = 0; ; startRow += 25000) {
    const j = await gsc(S, { startDate: start, endDate: slut, dimensions, rowLimit: 25000, startRow, dataState: "all" });
    ut.push(...(j.rows ?? []));
    if ((j.rows ?? []).length < 25000) break;
  }
  return ut;
};
const sokvag = (u) => new URL(u).pathname;
const sidor = {};
for (const r of await hamta(["page"])) sidor[sokvag(r.keys[0])] = { v: r.impressions, k: r.clicks, pos: +r.position.toFixed(1), fragor: [] };
for (const r of await hamta(["query", "page"])) {
  const s = sidor[sokvag(r.keys[1])];
  if (s) s.fragor.push([r.keys[0], r.impressions, +r.position.toFixed(1)]);
}
for (const s of Object.values(sidor)) s.fragor = s.fragor.sort((a, b) => b[1] - a[1]).slice(0, 25);
const sorterad = Object.fromEntries(Object.entries(sidor).sort((a, b) => b[1].v - a[1].v));
writeFileSync(new URL("../data/gsc-efterfragan.json", import.meta.url), JSON.stringify({ period: { start, slut }, hamtad: new Date().toISOString().slice(0, 10), sidor: sorterad }, null, 0) + "\n");
console.log(`${Object.keys(sidor).length} sidor med visningar ${start}–${slut}`);
