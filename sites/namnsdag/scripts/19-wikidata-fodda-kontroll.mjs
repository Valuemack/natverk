// Avstämning av födelsedagar (2026-12-11, granskning omgång 2). Wikidata kan ha flera födelsedatum (P569) för samma
// person, och svenska Wikipedias datumartiklar har ibland fel (Peder Winstrup står som född den dag han dog).
// Skriptet hämtar alla P569 med dagprecision för
//  - personerna som kan visas i "Fler svenskar födda den …" (de 20 mest omskrivna per dag som klarar urvalet), och
//  - personerna i Wikipedias urval "Födda den …" (slås upp på artikeltiteln i svenska Wikipedia),
// så att src/lib/fodda.js kan utesluta personer med motstridiga datum och rader där Wikidata säger en annan dag.
// Wikidatas API (wbgetentities), 50 objekt per anrop, beskrivande User-Agent, 1,1 s mellan anropen.
import { hamta, skrivJson, lasJson } from "./lib.mjs";

const API = "https://www.wikidata.org/w/api.php";
const WD = lasJson("wikidata-fodda-dag.json", { dagar: {} });
const WP = lasJson("wikipedia-datum.json", { dagar: {} });

const dagarAv = (ent) => [...new Set((ent?.claims?.P569 ?? [])
  .map((c) => c.mainsnak?.datavalue?.value)
  .filter((v) => v && v.precision === 11 && /^[+-]\d+-\d\d-\d\d/.test(v.time))
  .map((v) => v.time.replace(/^[+-]\d+-/, "").slice(0, 5)))];

// 1. Kandidaterna ur Wikidata-listan.
const ids = new Set();
for (const d of Object.values(WD.dagar)) {
  d.personer.filter((p) => p.sl >= 4 && p.beskr && (p.dod || p.fodd >= 1915)).slice(0, 20).forEach((p) => ids.add(p.id));
}
const personer = {};
const idLista = [...ids];
for (let i = 0; i < idLista.length; i += 50) {
  const del = idLista.slice(i, i + 50);
  const svar = await hamta(`${API}?action=wbgetentities&format=json&props=claims&ids=${del.join("|")}`, { json: true });
  for (const [id, ent] of Object.entries(svar.entities ?? {})) personer[id] = dagarAv(ent);
  if (i % 1000 === 0) console.log(`personer ${i + del.length}/${idLista.length}`);
}

// 2. Wikipedias urval, på artikeltitel.
const titlar = [...new Set(Object.values(WP.dagar).flatMap((d) => (d.fodda ?? []).map((x) => x.namn.replace(/&nbsp;/g, " "))))];
const wikipedia = {};
for (let i = 0; i < titlar.length; i += 50) {
  const del = titlar.slice(i, i + 50);
  const svar = await hamta(`${API}?action=wbgetentities&format=json&props=claims|sitelinks&sitefilter=svwiki&sites=svwiki&titles=${encodeURIComponent(del.join("|"))}`, { json: true });
  for (const [id, ent] of Object.entries(svar.entities ?? {})) {
    const titel = ent.sitelinks?.svwiki?.title;
    if (!titel || id.startsWith("-")) continue;
    wikipedia[titel] = { id, dagar: dagarAv(ent) };
  }
  if (i % 1000 === 0) console.log(`wikipedia ${i + del.length}/${titlar.length}`);
}

skrivJson("wikidata-fodda-kontroll.json", {
  kalla: "Wikidata (CC0), födelsedatum P569 med dagprecision",
  hamtad: new Date().toISOString().slice(0, 10),
  personer,
  wikipedia,
});
console.log(`klart: ${Object.keys(personer).length} personer, ${Object.keys(wikipedia).length} av ${titlar.length} Wikipedia-titlar`);
