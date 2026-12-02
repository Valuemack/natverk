// Sidor som hade visningar under toppen men inte senaste dagarna. Kör: node scripts/seo/fallna.mjs <sajt-ascii> <topp-från> <topp-till> <efter-från>
import { gsc } from "./gsc.mjs";
const [sajt, f1, t1, f2] = process.argv.slice(2);
const till = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
const q = (a, b) => gsc(`sites/${encodeURIComponent("sc-domain:" + sajt)}/searchAnalytics/query`, { startDate: a, endDate: b, dimensions: ["page"], rowLimit: 5000, dataState: "all" });
const [fore, efter] = await Promise.all([q(f1, t1), q(f2, till)]);
const e = new Map((efter.rows ?? []).map((r) => [r.keys[0], r.impressions]));
const f = (fore.rows ?? []).sort((a, b) => b.impressions - a.impressions);
console.log(`${sajt}: sidor med visningar i toppen ${f.length}, efter ${e.size}. Visningar topp ${f.reduce((s, r) => s + r.impressions, 0)}, efter ${[...e.values()].reduce((s, v) => s + v, 0)}`);
for (const r of f.slice(0, 8)) console.log(`  ${String(r.impressions).padStart(5)} -> ${String(e.get(r.keys[0]) ?? 0).padStart(4)}  ${r.keys[0]}`);
