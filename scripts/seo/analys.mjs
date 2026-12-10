// Samlar Search Console-underlag per sajt till .hemligt/analys/<sajt>.json (gitignorerad mapp, rådata committas aldrig).
// Innehåll: 90 dagar fråga×sida, sida, senaste dygnet per timme, sitemaps och URL-inspektion av ett urval.
// Kör: node scripts/seo/analys.mjs [antal-inspektioner=40] [sajt-ascii ...]
import { mkdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { gsc, sajter } from "./gsc.mjs";
import { HUVUD } from "../drift/domaner.mjs";

const ROT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const UT = join(ROT, ".hemligt", "analys");
mkdirSync(UT, { recursive: true });
const [antalArg, ...valda] = process.argv.slice(2);
const ANTAL = Number(antalArg ?? 40);
const dag = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
const enc = encodeURIComponent;

const egna = new Map(HUVUD.map((d) => [`sc-domain:${d.ascii}`, d]));
const lista = (await sajter()).filter((s) => egna.has(s.siteUrl) && (!valda.length || valda.includes(egna.get(s.siteUrl).ascii)));

async function alla(site, kropp) {
  const ut = [];
  for (let start = 0; ; start += 25000) {
    const r = await gsc(`sites/${enc(site)}/searchAnalytics/query`, { ...kropp, rowLimit: 25000, startRow: start });
    ut.push(...(r.rows ?? []));
    if ((r.rows ?? []).length < 25000) return ut;
  }
}

async function inspektera(site, url) {
  try {
    const r = await gsc("../../v1/urlInspection/index:inspect", { inspectionUrl: url, siteUrl: site, languageCode: "sv" });
    const i = r.inspectionResult?.indexStatusResult ?? {};
    return { url, verdict: i.verdict, tillstand: i.coverageState, genomsokt: i.lastCrawlTime?.slice(0, 10), canonical: i.googleCanonical, robots: i.robotsTxtState, sidhamtning: i.pageFetchState };
  } catch (e) { return { url, fel: e.message.slice(0, 120) }; }
}

await Promise.all(lista.map(async (s) => {
  const d = egna.get(s.siteUrl);
  const bas = { startDate: dag(92), endDate: dag(1), dataState: "all" };
  const [fragaSida, sida, timmar, smap] = await Promise.all([
    alla(s.siteUrl, { ...bas, dimensions: ["query", "page"] }),
    alla(s.siteUrl, { ...bas, dimensions: ["page"] }),
    gsc(`sites/${enc(s.siteUrl)}/searchAnalytics/query`, { startDate: dag(3), endDate: dag(0), dimensions: ["hour"], dataState: "hourly_all", rowLimit: 200 }).then((r) => r.rows ?? []).catch((e) => ({ fel: e.message.slice(0, 200) })),
    gsc(`sites/${enc(s.siteUrl)}/sitemaps`).catch(() => ({})),
  ]);
  // Sitemap-URL:er för att hitta sidor utan visningar
  let sitemapUrlar = [];
  try {
    const hamta = async (u) => (await (await fetch(u, { signal: AbortSignal.timeout(20000) })).text());
    const idx = await hamta(`https://${d.ascii}/sitemap-index.xml`);
    for (const m of idx.matchAll(/<loc>([^<]+)<\/loc>/g)) {
      const x = await hamta(m[1]);
      sitemapUrlar.push(...[...x.matchAll(/<loc>([^<]+)<\/loc>/g)].map((y) => y[1]));
    }
  } catch {}
  const medVisn = new Set(sida.map((r) => r.keys[0]));
  const utan = sitemapUrlar.filter((u) => !medVisn.has(u) && !medVisn.has(decodeURI(u)));
  // Urval: hälften toppsidor, hälften slumpade sidor utan visningar
  const topp = [...sida].sort((a, b) => b.impressions - a.impressions).slice(0, Math.ceil(ANTAL / 2)).map((r) => r.keys[0]);
  const slump = utan.sort(() => Math.random() - 0.5).slice(0, ANTAL - topp.length);
  const insp = [];
  for (const u of [...topp, ...slump]) insp.push(await inspektera(s.siteUrl, u));
  const tillstand = {};
  for (const i of insp) tillstand[i.tillstand ?? i.fel ?? "?"] = (tillstand[i.tillstand ?? i.fel ?? "?"] ?? 0) + 1;
  writeFileSync(join(UT, `${d.ascii}.json`), JSON.stringify({ sajt: d.namn, ascii: d.ascii, period: bas, sitemapAntal: sitemapUrlar.length, utanVisningar: utan.length, sitemaps: smap.sitemap ?? [], timmar, inspektion: insp, sidor: sida, fragaSida }, null, 0));
  console.log(`${d.namn}: sidor m. visn ${sida.length}, sitemap ${sitemapUrlar.length}, utan visn ${utan.length}, fråga×sida ${fragaSida.length}, timrader ${Array.isArray(timmar) ? timmar.length : "fel"}, inspektion ${JSON.stringify(tillstand)}`);
}));
