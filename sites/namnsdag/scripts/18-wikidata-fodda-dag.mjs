// Svenskar födda på varje kalenderdag ur Wikidata (CC0). Bara personer med svenskt medborgarskap (P27 = Sverige),
// födelsedatum angivet på dagen (precision 11), födda 1800 eller senare (äldre datum kan stå i julianska kalendern)
// och med en artikel på svenska Wikipedia. Antal språkversioner (sitelinks) används som mått på hur omskriven
// personen är. Används på datumsidorna under "Födda den …". En fråga per månad med paus emellan; svaren sparas
// löpande så att en avbruten körning kan fortsätta (--om hämtar allt på nytt).
import { hamta, skrivJson, lasJson } from "./lib.mjs";

const SPARQL = "https://query.wikidata.org/sparql";
const FIL = "wikidata-fodda-dag.json";
const tidigare = process.argv.includes("--om") ? null : lasJson(FIL, null);
const dagar = tidigare?.dagar ?? {};
const klara = new Set(tidigare?.klara ?? []);
const MAX_PER_DAG = 60;

const fraga = (m) => `SELECT ?p ?born ?died ?sl ?label ?desc ?art WHERE {
  ?p wdt:P27 wd:Q34; wdt:P31 wd:Q5; p:P569/psv:P569 ?bv.
  ?bv wikibase:timePrecision 11; wikibase:timeValue ?born.
  FILTER(MONTH(?born) = ${m} && YEAR(?born) >= 1800)
  ?art schema:about ?p; schema:isPartOf <https://sv.wikipedia.org/>.
  ?p wikibase:sitelinks ?sl.
  OPTIONAL { ?p wdt:P570 ?died }
  OPTIONAL { ?p rdfs:label ?label FILTER(LANG(?label) = "sv") }
  OPTIONAL { ?p schema:description ?desc FILTER(LANG(?desc) = "sv") }
}`;

function spara() {
  skrivJson(FIL, {
    kalla: "Wikidata: personer med svenskt medborgarskap (P27), födelsedatum (P569) och artikel på svenska Wikipedia",
    licens: "CC0 1.0 (Wikidata)",
    hamtad: new Date().toISOString().slice(0, 10),
    dagar,
    klara: [...klara].sort(),
  });
}

for (let m = 1; m <= 12; m++) {
  if (klara.has(m)) continue;
  const rader = (await hamta(`${SPARQL}?format=json&query=${encodeURIComponent(fraga(m))}`, { json: true, paus: 5000 })).results.bindings;
  const perDag = {};
  for (const r of rader) {
    const id = r.p.value.split("/").pop();
    const born = r.born.value.slice(0, 10);
    const k = born.slice(5);
    const dag = (perDag[k] ??= new Map());
    const dod = r.died?.value ? Number(r.died.value.slice(0, 4)) : null;
    const fanns = dag.get(id);
    // Flera födelse- eller dödsdatum för samma person: behåll den första raden, men en person med två olika
    // födelsedagar räknas på båda dagarna (Wikidata anger båda).
    if (fanns) { if (dod && (!fanns.dod || dod < fanns.dod)) fanns.dod = dod; continue; }
    dag.set(id, {
      id,
      namn: r.label?.value ?? decodeURIComponent(r.art.value.split("/wiki/").pop()).replace(/_/g, " "),
      fodd: Number(born.slice(0, 4)),
      dod,
      beskr: r.desc?.value ?? null,
      sl: Number(r.sl.value),
      url: r.art.value,
    });
  }
  for (const [k, dag] of Object.entries(perDag)) {
    const alla = [...dag.values()].sort((a, b) => b.sl - a.sl || a.fodd - b.fodd || (a.id < b.id ? -1 : 1));
    dagar[k] = { antal: alla.length, personer: alla.slice(0, MAX_PER_DAG) };
  }
  klara.add(m);
  spara();
  console.log(`månad ${m}: ${rader.length} rader, ${Object.keys(perDag).length} dagar`);
}
spara();
