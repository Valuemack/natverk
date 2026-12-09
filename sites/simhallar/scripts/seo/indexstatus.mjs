// Indexstatus via URL Inspection API (gräns 2 000 anrop/dag och egendom). Sparar till JSON (gitignorerad mapp).
//   node sites/simhallar/scripts/seo/indexstatus.mjs <urlar.json (lista med sökvägar)> <ut.json>
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { gsc } from "../../../../scripts/seo/gsc.mjs";
const [inF, utF] = process.argv.slice(2);
const urlar = JSON.parse(readFileSync(inF, "utf8"));
const ut = existsSync(utF) ? JSON.parse(readFileSync(utF, "utf8")) : {};
for (const u of urlar) {
  if (ut[u]?.coverageState) continue;
  try {
    const r = await gsc("../../v1/urlInspection/index:inspect", { inspectionUrl: `https://simhallar.se${u}`, siteUrl: "sc-domain:simhallar.se", languageCode: "sv" });
    const i = r.inspectionResult?.indexStatusResult ?? {};
    ut[u] = { verdict: i.verdict, coverageState: i.coverageState, lastCrawlTime: i.lastCrawlTime, googleCanonical: i.googleCanonical, robotsTxtState: i.robotsTxtState, sitemap: i.sitemap };
  } catch (e) { ut[u] = { fel: e.message.slice(0, 200) }; if (/429|quota/i.test(e.message)) break; }
  writeFileSync(utF, JSON.stringify(ut, null, 1));
}
const r = {}; for (const v of Object.values(ut)) { const k = v.coverageState ?? v.fel?.slice(0, 60); r[k] = (r[k] ?? 0) + 1; }
console.log(r);
