// Hämtar simhallar.se:s Search Console-data (fråga + sida och bara sida, 28 dagar, dataState "all").
// Nyckeln läses av rotens scripts/seo/gsc.mjs och skrivs aldrig ut.
//   node sites/simhallar/scripts/seo/hamta-gsc.mjs <utmapp>
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { gsc } from "../../../../scripts/seo/gsc.mjs";

const ut = process.argv[2] ?? ".";
mkdirSync(ut, { recursive: true });
const EGENDOM = "sc-domain:simhallar.se";
const iso = (d) => d.toISOString().slice(0, 10);
const slut = new Date(Date.now() - 864e5), start = new Date(slut - 27 * 864e5);
const fraga = async (dimensions) => {
  const rader = [];
  for (let startRow = 0; ; startRow += 25000) {
    const j = await gsc(`sites/${encodeURIComponent(EGENDOM)}/searchAnalytics/query`, {
      startDate: iso(start), endDate: iso(slut), dimensions, rowLimit: 25000, startRow, dataState: "all",
    });
    rader.push(...(j.rows ?? []));
    if ((j.rows ?? []).length < 25000) break;
  }
  return rader;
};
const qp = await fraga(["query", "page"]);
const p = await fraga(["page"]);
writeFileSync(join(ut, "gsc-query-page.json"), JSON.stringify({ start: iso(start), slut: iso(slut), rader: qp }, null, 1));
writeFileSync(join(ut, "gsc-page.json"), JSON.stringify({ start: iso(start), slut: iso(slut), rader: p }, null, 1));
console.log(`${iso(start)}–${iso(slut)}: ${qp.length} rader fråga+sida, ${p.length} sidor`);
