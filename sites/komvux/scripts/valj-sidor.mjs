// Engångsunderlag för sammanslagningen 2026-12-03 (REGLER-AGENTER.md, ägarens godkännande samma dag).
// Körs från sites/komvux MOT BYGGET FÖRE sammanslagningen och skriver två frysta filer:
//   data/gamla-url.txt         – alla URL:er i sitemapen före sammanslagningen (källor för 301)
//   data/behall-enheter.json   – skolenheter (Skolverkets id) vars sida har egen efterfrågan i Search Console
//
// Regel för skolenhetssidor: sidan behålls om den hade minst en visning i Google (senaste 3 månaderna)
// OCH kommunen har minst två skolenheter. I kommuner med en enda skolenhet var enhetssidan och kommunsidan
// samma svar på samma fråga ("komvux <kommun>"), alltså kannibalisering (SEO-plan 3.2) – där blir kommunsidan
// den enda sidan. Alla andra skolenheter blir ett avsnitt med ankare (#slug) på kommunsidan.
//
//   node scripts/valj-sidor.mjs 2026-09-03 2026-12-02
import fs from "node:fs";
import { gsc } from "../../../scripts/seo/gsc.mjs";
import { KAT } from "../src/site.js";

const [start = "2026-09-03", slut = "2026-12-02"] = process.argv.slice(2);
const sm = fs.readFileSync("dist/sitemap-0.xml", "utf8").match(/<loc>[^<]+<\/loc>/g).map((x) => new URL(x.slice(5, -6)).pathname);
const r = await gsc(`sites/${encodeURIComponent("sc-domain:komvux.nu")}/searchAnalytics/query`, {
  startDate: start, endDate: slut, dimensions: ["page"], rowLimit: 25000, dataState: "all",
});
const visn = new Map((r.rows ?? []).map((x) => [new URL(x.keys[0]).pathname, { v: x.impressions, k: x.clicks }]));
const egna = KAT.enheter.filter((e) => e.egenSida);
const behall = egna.filter((e) => (visn.get(e.href)?.v ?? 0) >= 1 && KAT.kommuner.find((k) => k.slug === e.kommunSlug).enheter.length >= 2);

fs.mkdirSync("data", { recursive: true });
fs.writeFileSync("data/gamla-url.txt", sm.join("\n") + "\n");
fs.writeFileSync("data/behall-enheter.json", JSON.stringify({
  beskrivning: "Skolenheter vars egna sida behålls efter sammanslagningen 2026-12-03. Regel: minst en visning i Google Search Console och minst två skolenheter i kommunen.",
  period: `${start}–${slut}`,
  enheter: behall.map((e) => ({ id: e.id, url: e.href, visningar: visn.get(e.href).v, klick: visn.get(e.href).k })).sort((a, b) => b.visningar - a.visningar),
}, null, 1) + "\n");
console.log(`sitemap ${sm.length} URL:er; enhetssidor ${egna.length}, behålls ${behall.length}, slås ihop ${egna.length - behall.length}`);
