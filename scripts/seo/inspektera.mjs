// URL-inspektion i Search Console: indexstatus, senaste genomsökning och Googles canonical.
// Kör: node scripts/seo/inspektera.mjs <sajt-ascii> <url> [url ...]
import { gsc } from "./gsc.mjs";
const [sajt, ...urlar] = process.argv.slice(2);
for (const u of urlar) {
  try {
    const r = await gsc("../../v1/urlInspection/index:inspect", { inspectionUrl: u, siteUrl: `sc-domain:${sajt}`, languageCode: "sv" });
    const i = r.inspectionResult?.indexStatusResult ?? {};
    console.log(`${i.verdict ?? "?"} | ${i.coverageState ?? "-"} | genomsökt ${i.lastCrawlTime?.slice(0, 10) ?? "-"} | googleCanonical ${i.googleCanonical ?? "-"} | ${u}`);
  } catch (e) { console.log("FEL", e.message.slice(0, 120), u); }
}
