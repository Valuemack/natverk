// Wikidata (CC0): personer med förnamnet (P735 = sajtens förnamnsobjekt i data/wikidata-namn.json), per namn:
//  - antal personer (människor, P31 Q5) och fördelning på medborgarskap (P27)
//  - ledamöter av Sveriges riksdag (P39 Q10655178), de mest omskrivna
//  - helgon och saligförklarade (P411), med festdag (P841) om den finns
//  - den tidigast födda personen med svenskt medborgarskap (P27 Q34) och födelseår med minst årsprecision
// SPARQL med beskrivande User-Agent, 8 namn per fråga och minst 1,1 s mellan frågorna. Resultat: data/wikidata-namnbarare.json.
import { hamta, skrivJson, lasJson } from "./lib.mjs";
import { sidnamn } from "./sidnamn.mjs";

const SPARQL = "https://query.wikidata.org/sparql?format=json&query=";
const WDN = lasJson("wikidata-namn.json").namn;
const namnen = sidnamn().sidor.filter((n) => WDN[n]?.wikidata?.length);
const fraga = async (q) => (await hamta(SPARQL + encodeURIComponent(q), { json: true, paus: 1500, forsok: 3 })).results.bindings;
// Tunga frågor kan avbrytas av tjänsten (trasigt svar): försök då namn för namn, och hoppa över det som ändå inte går.
const missade = [];
const sakert = async (bygg, del, tillNamn) => {
  try { return await fraga(bygg([...tillNamn.keys()])); } catch {
    const ut = [];
    for (const n of del) {
      try { ut.push(...await fraga(bygg(WDN[n].wikidata))); } catch { missade.push(n); }
    }
    return ut;
  }
};
const MELLAN = "../../radata/namn/wikidata-namnbarare-delvis.json"; // gitignorerad mellanfil, skriptet fortsätter där det slutade
const id = (u) => u.split("/").pop();
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const ut = existsSync(MELLAN) ? JSON.parse(readFileSync(MELLAN, "utf8")) : {};
const klara = new Set(Object.keys(ut));
const kvar = namnen.filter((n) => !klara.has(n));
for (let i = 0; i < kvar.length; i += 8) {
  const del = kvar.slice(i, i + 8);
  const tillNamn = new Map(del.flatMap((n) => WDN[n].wikidata.map((q) => [q, n])));
  const V = (ids) => `VALUES ?item { ${ids.map((q) => `wd:${q}`).join(" ")} }`;
  const o = (n) => (ut[n] ??= { antal: 0, land: {}, riksdag: [], helgon: [], aldst: null });
  const o0 = o;
  for (const b of await sakert((ids) => `SELECT ?item (COUNT(DISTINCT ?p) AS ?n) WHERE { ${V(ids)} ?p wdt:P735 ?item ; wdt:P31 wd:Q5 . } GROUP BY ?item`, del, tillNamn))
    o(tillNamn.get(id(b.item.value))).antal += Number(b.n.value);
  for (const b of await sakert((ids) => `SELECT ?item ?ll (COUNT(DISTINCT ?p) AS ?n) WHERE { ${V(ids)} ?p wdt:P735 ?item ; wdt:P31 wd:Q5 ; wdt:P27 ?land . ?land rdfs:label ?ll . FILTER(LANG(?ll) = "sv") } GROUP BY ?item ?ll`, del, tillNamn)) {
    const x = o(tillNamn.get(id(b.item.value)));
    x.land[b.ll.value] = (x.land[b.ll.value] ?? 0) + Number(b.n.value);
  }
  for (const b of await sakert((ids) => `SELECT DISTINCT ?item ?p ?pl ?sl WHERE { ${V(ids)} ?p wdt:P735 ?item ; p:P39/ps:P39 wd:Q10655178 ; wikibase:sitelinks ?sl ; rdfs:label ?pl . FILTER(LANG(?pl) = "sv") }`, del, tillNamn))
    o(tillNamn.get(id(b.item.value))).riksdag.push({ id: id(b.p.value), namn: b.pl.value, sl: Number(b.sl.value) });
  for (const b of await sakert((ids) => `SELECT DISTINCT ?item ?p ?pl ?sl ?fl WHERE { ${V(ids)} ?p wdt:P735 ?item ; wdt:P411 ?st ; wikibase:sitelinks ?sl ; rdfs:label ?pl . FILTER(LANG(?pl) = "sv") OPTIONAL { ?p wdt:P841 ?fd . ?fd rdfs:label ?fl . FILTER(LANG(?fl) = "sv") } }`, del, tillNamn))
    o(tillNamn.get(id(b.item.value))).helgon.push({ id: id(b.p.value), namn: b.pl.value, sl: Number(b.sl.value), fest: b.fl?.value ?? null });
  for (const b of await sakert((ids) => `SELECT ?item ?p ?pl ?t ?sl WHERE { ${V(ids)} ?p wdt:P735 ?item ; wdt:P27 wd:Q34 ; wikibase:sitelinks ?sl ; p:P569/psv:P569 [ wikibase:timeValue ?t ; wikibase:timePrecision ?pr ] ; rdfs:label ?pl . FILTER(?pr >= 9 && LANG(?pl) = "sv") }`, del, tillNamn)) {
    const x = o(tillNamn.get(id(b.item.value)));
    const ar = Number(b.t.value.slice(0, b.t.value.indexOf("-", 1)));
    if (ar >= 1000 && (!x.aldst || ar < x.aldst.ar)) x.aldst = { id: id(b.p.value), namn: b.pl.value, ar, sl: Number(b.sl.value) };
  }
  for (const n of del) o0(n);
  writeFileSync(MELLAN, JSON.stringify(ut));
  if (i % 40 === 0) console.log(`${klara.size + i + del.length}/${namnen.length}`);
}
if (missade.length) console.log(`ofullständiga (någon fråga misslyckades): ${[...new Set(missade)].join(", ")}`);
for (const x of Object.values(ut)) {
  const unik = (l) => [...new Map(l.map((p) => [p.id, p])).values()].sort((a, b) => b.sl - a.sl);
  x.riksdagAntal = unik(x.riksdag).length; x.riksdag = unik(x.riksdag).slice(0, 5);
  x.helgon = unik(x.helgon).slice(0, 5);
  x.land = Object.fromEntries(Object.entries(x.land).sort((a, b) => b[1] - a[1]).slice(0, 8));
}
skrivJson("wikidata-namnbarare.json", {
  kalla: "Wikidata (CC0): personer med förnamnet (P735), medborgarskap (P27), ledamot av Sveriges riksdag (P39 Q10655178), helgon/saligförklarade (P411) med festdag (P841), födelseår (P569)",
  licens: "CC0 1.0",
  hamtad: new Date().toISOString().slice(0, 10),
  ofullstandiga: [...new Set(missade)],
  namn: ut,
});
console.log(`klart: ${Object.keys(ut).length} namn`);
