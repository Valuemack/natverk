// Hämtar simhallar.se:s Search Console-data för 90 dagar (sida, fråga+sida), dataState "all". Rådata gitignoreras.
//   node sites/simhallar/scripts/seo/hamta-gsc90.mjs [utmapp]
// Standard: sites/simhallar/data/raw/gsc-<datum>/. En egen utmapp måste ligga under en data/raw/-mapp (gitignorerad),
// så att rådata från Search Console aldrig kan hamna i repot.
import { writeFileSync, mkdirSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { gsc } from "../../../../scripts/seo/gsc.mjs";

const SAJT = resolve(fileURLToPath(new URL("../..", import.meta.url)));
const ut = resolve(process.argv[2] ?? join(SAJT, "data", "raw", `gsc-${new Date().toISOString().slice(0, 10)}`));
if (!ut.split(sep).join("/").includes("/data/raw/")) { console.error(`Utmappen måste ligga under data/raw/ (gitignorerad): ${ut}`); process.exit(1); }
mkdirSync(ut, { recursive: true });
const EGENDOM = "sc-domain:simhallar.se";
const iso = (d) => d.toISOString().slice(0, 10);
const slut = new Date(Date.now() - 864e5), start = new Date(slut - 89 * 864e5);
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
writeFileSync(join(ut, "qp90.json"), JSON.stringify({ start: iso(start), slut: iso(slut), rader: qp }));
writeFileSync(join(ut, "p90.json"), JSON.stringify({ start: iso(start), slut: iso(slut), rader: p }));
console.log(`${iso(start)}–${iso(slut)}: ${qp.length} rader fråga+sida, ${p.length} sidor`);
