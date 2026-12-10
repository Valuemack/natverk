// Visningar och klick i Googles AI-funktioner (AI-översikter, AI Mode) per sajt, 28 dagar. scope=generativeAi (API från 2026-12-09).
// Kör: node scripts/seo/ai-visningar.mjs
import { gsc, sajter } from "./gsc.mjs";
import { HUVUD } from "../drift/domaner.mjs";
const dag = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
const egna = new Map(HUVUD.map((d) => [`sc-domain:${d.ascii}`, d]));
for (const s of (await sajter()).filter((s) => egna.has(s.siteUrl))) {
  try {
    const r = await gsc(`sites/${encodeURIComponent(s.siteUrl)}/searchAnalytics/query`, { startDate: dag(29), endDate: dag(1), type: "web", scope: "generativeAi", dimensions: ["page"], rowLimit: 5 });
    const rows = r.rows ?? [];
    const tot = await gsc(`sites/${encodeURIComponent(s.siteUrl)}/searchAnalytics/query`, { startDate: dag(29), endDate: dag(1), type: "web", scope: "generativeAi", rowLimit: 1 });
    const t = tot.rows?.[0];
    console.log(egna.get(s.siteUrl).namn.padEnd(22), t ? `${t.impressions} v / ${t.clicks} k` : "0", rows.map((x) => `${x.keys[0].replace(/^https?:\/\/[^/]+/, "")}:${x.impressions}`).join(" "));
  } catch (e) { console.log(egna.get(s.siteUrl).namn, "FEL", e.message.slice(0, 150)); }
}
