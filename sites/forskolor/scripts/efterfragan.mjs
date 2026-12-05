// Efterfrågan per kommun ur Search Console för den nedlagda domänen (senaste 16 månaderna).
// Underlaget avgör vilka kommuner som får en egen sida vid lanseringen (src/data.js, EGNA_KOMMUNSIDOR_KRAV).
//   node sites/forskolor/scripts/efterfragan.mjs   (från natverk-roten)
// Skriver data/efterfragan.json: visningar och klick per kommun (kommunsidan + dess gamla förskolesidor)
// samt sökfrågor som nämner kommunen tillsammans med förskola/förskolor/dagis.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";
import { gsc } from "../../../scripts/seo/gsc.mjs";

const ROT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SAJT = "sc-domain:xn--frskolor-n4a.nu";
const iso = (d) => d.toISOString().slice(0, 10);
const slut = new Date(Date.now() - 2 * 864e5), start = new Date(slut - 486 * 864e5);

async function alla(dimensioner) {
  const rader = [];
  for (let startRow = 0; ; startRow += 25000) {
    const j = await gsc(`sites/${encodeURIComponent(SAJT)}/searchAnalytics/query`, {
      startDate: iso(start), endDate: iso(slut), dimensions: dimensioner, rowLimit: 25000, startRow, dataState: "all",
    });
    rader.push(...(j.rows ?? []));
    if ((j.rows ?? []).length < 25000) break;
  }
  return rader;
}

const kommuner = JSON.parse(readFileSync(join(ROT, "../skolor/data/kommuner.json"), "utf8"));
const perSlug = Object.fromEntries(kommuner.map((k) => [k.slug, { namn: k.namn, visningar: 0, klick: 0, fragor: [] }]));
const ovrigt = {};

for (const r of await alla(["page"])) {
  const delar = decodeURIComponent(new URL(r.keys[0]).pathname).split("/").filter(Boolean);
  const mal = perSlug[delar[0]];
  if (mal) { mal.visningar += r.impressions; mal.klick += r.clicks; }
  else { const k = "/" + (delar[0] ?? ""); ovrigt[k] = (ovrigt[k] ?? 0) + r.impressions; }
}
const gemen = (s) => s.toLowerCase();
const amne = /\b(förskol\w*|dagis|barnomsorg)\b/;
for (const r of await alla(["query"])) {
  const q = gemen(r.keys[0]);
  if (!amne.test(q)) continue;
  for (const k of kommuner) if (new RegExp(`(^|\\s)${gemen(k.namn)}(\\s|$)`).test(q)) perSlug[k.slug].fragor.push({ fraga: r.keys[0], visningar: r.impressions });
}

writeFileSync(join(ROT, "data", "efterfragan.json"), JSON.stringify({
  sajt: SAJT, period: { start: iso(start), slut: iso(slut) },
  not: "Visningar och klick summerade per kommun: den gamla kommunsidan plus kommunens gamla förskolesidor. fragor = sökfrågor med kommunnamnet och förskola/förskolor/dagis/barnomsorg.",
  ovrigaSidor: ovrigt,
  kommuner: Object.fromEntries(Object.entries(perSlug).filter(([, v]) => v.visningar || v.fragor.length)),
}, null, 1));
console.log(`Efterfrågan ${iso(start)}–${iso(slut)} sparad.`);
