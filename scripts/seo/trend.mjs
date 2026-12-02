// Visningar per dag per sajt (Search Console), för att se ras. Kör: node scripts/seo/trend.mjs [dagar]
import { gsc, sajter } from "./gsc.mjs";
import { HUVUD } from "../drift/domaner.mjs";
const dagar = Number(process.argv[2] ?? 28);
const till = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
const fran = new Date(Date.now() - dagar * 864e5).toISOString().slice(0, 10);
const egna = new Set(HUVUD.map((d) => `sc-domain:${d.ascii}`));
for (const s of (await sajter()).filter((s) => egna.has(s.siteUrl))) {
  const r = await gsc(`sites/${encodeURIComponent(s.siteUrl)}/searchAnalytics/query`, { startDate: fran, endDate: till, dimensions: ["date"], rowLimit: 100, dataState: "all" });
  const rad = (r.rows ?? []).map((x) => `${x.keys[0].slice(5)}:${x.impressions}`).join(" ");
  console.log(HUVUD.find((h) => `sc-domain:${h.ascii}` === s.siteUrl).namn.padEnd(20), rad);
}
