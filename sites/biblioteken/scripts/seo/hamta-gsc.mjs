// Hämtar biblioteken.nu:s Search Console-data (query+page och page, 28 dagar, dataState all) till en temp-fil.
// Nyckeln läses av rotens gsc.mjs och skrivs aldrig ut.
//   node sites/biblioteken/scripts/seo/hamta-gsc.mjs <utfil.json>
import { writeFileSync } from "node:fs";
import { gsc } from "../../../../scripts/seo/gsc.mjs";

const SAJT = "sc-domain:biblioteken.nu";
const iso = (d) => d.toISOString().slice(0, 10);
const slut = new Date(Date.now() - 2 * 864e5), start = new Date(slut - 27 * 864e5);
const fraga = async (dimensions) => {
  const rader = [];
  for (let startRow = 0; ; startRow += 25000) {
    const j = await gsc(`sites/${encodeURIComponent(SAJT)}/searchAnalytics/query`, {
      startDate: iso(start), endDate: iso(slut), dimensions, rowLimit: 25000, startRow, dataState: "all",
    });
    rader.push(...(j.rows ?? []));
    if ((j.rows ?? []).length < 25000) break;
  }
  return rader;
};
const ut = { sajt: SAJT, start: iso(start), slut: iso(slut), queryPage: await fraga(["query", "page"]), page: await fraga(["page"]) };
writeFileSync(process.argv[2], JSON.stringify(ut));
console.log(`query+page: ${ut.queryPage.length} rader, page: ${ut.page.length} rader (${ut.start}–${ut.slut})`);
