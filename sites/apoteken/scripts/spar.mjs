// Spårindelning (SEO-plan 10.1) för apoteken.nu utifrån Search Console före fallet (data/gsc-efterfragan.json).
//   cd sites/apoteken && node scripts/spar.mjs [min=10]
// A = enhetssida med egen efterfrågan (minst <min> visningar på frågor med ett ord ur apotekets namn, adress eller ort).
// C = enhetssida utan egen efterfrågan → FÖRSLAG: avsnitt med ankare på kommunsidan + 301. Genomförs INTE här.
// Kommuner med ett enda apotek: en sida, den URL som hade flest visningar behålls (förslag).
// Utdata: ihopslagning-forslag.csv (bara förslag C och ensamma kommuner) och data/spar.json (alla enhetssidor).
import { writeFileSync } from "node:fs";
import { KAT } from "../src/site.js";
import { sida, egenEfterfragan, PERIOD } from "../src/efterfragan.js";

const MIN = +(process.argv[2] ?? 10);
const URL_BAS = "https://apoteken.nu";
const sidor = KAT.enheter.filter((e) => e.egenSida);
const rader = sidor.map((e) => {
  const k = KAT.kommuner.find((x) => x.slug === e.kommunSlug);
  const s = sida(e.href);
  return { e, k, visn: s?.v ?? 0, egen: egenEfterfragan(e), kommunVisn: sida(k.href)?.v ?? 0, ensam: k.enheter.length === 1 };
});
const A = rader.filter((r) => r.egen >= MIN);
const C = rader.filter((r) => r.egen < MIN && !r.ensam);
const ensamma = rader.filter((r) => r.ensam);

const csv = [["forslag", "fran_url", "till_url", "visningar_fran", "egen_efterfragan_fran", "visningar_till", "kommun", "apotek"].join(";")];
for (const r of C.sort((a, b) => a.k.namn.localeCompare(b.k.namn, "sv") || a.e.namn.localeCompare(b.e.namn, "sv")))
  csv.push(["C: avsnitt på kommunsidan + 301", URL_BAS + r.e.href, `${URL_BAS}${r.k.href}#${r.e.slug}`, r.visn, r.egen, r.kommunVisn, r.k.namn, r.e.namn].join(";"));
for (const r of ensamma.sort((a, b) => a.k.namn.localeCompare(b.k.namn, "sv"))) {
  const behallEnhet = r.visn > r.kommunVisn;
  csv.push([`En sida per kommun: behåll ${behallEnhet ? "enhetssidan" : "kommunsidan"}`,
    URL_BAS + (behallEnhet ? r.k.href : r.e.href), URL_BAS + (behallEnhet ? r.e.href : `${r.k.href}#${r.e.slug}`),
    behallEnhet ? r.kommunVisn : r.visn, behallEnhet ? "" : r.egen, behallEnhet ? r.visn : r.kommunVisn, r.k.namn, r.e.namn].join(";"));
}
writeFileSync(new URL("../ihopslagning-forslag.csv", import.meta.url), "﻿" + csv.join("\r\n") + "\r\n");
writeFileSync(new URL("../data/spar.json", import.meta.url), JSON.stringify({ period: PERIOD, min: MIN,
  sidor: Object.fromEntries(rader.map((r) => [r.e.href, { spar: r.ensam ? "ensam" : r.egen >= MIN ? "A" : "C", visn: r.visn, egen: r.egen }])) }, null, 0) + "\n");

const indexerbaraNu = 1653;
const bortC = C.length, bortEnsam = ensamma.length; // varje rad = en URL som 301:as
console.log(`Enhetssidor: ${rader.length}. A (egen efterfrågan >= ${MIN}, utom ensamma): ${A.filter((r) => !r.ensam).length}. C (förslag ihopslagning): ${C.length}. Kommuner med ett apotek: ${ensamma.length}` +
  ` (behåll enhetssidan: ${ensamma.filter((r) => r.visn > r.kommunVisn).length}, behåll kommunsidan: ${ensamma.filter((r) => r.visn <= r.kommunVisn).length}).`);
console.log(`Indexerbara sidor i dag: ${indexerbaraNu}. Efter förslaget: ${indexerbaraNu - bortC - bortEnsam} (−${bortC} C, −${bortEnsam} dubbla kommun-/enhetssidor).`);
console.log(`C-sidor med visningar alls före fallet: ${C.filter((r) => r.visn > 0).length}, summa visningar ${C.reduce((s, r) => s + r.visn, 0)}.`);
