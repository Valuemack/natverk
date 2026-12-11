// laddstationerna.se: laddstationer för elbil i Sverige.
// Data: OpenStreetMap (stationerna, scripts/10-bygg.mjs), Trafikanalys (elbilar per kommun, scripts/02-trafa.py),
// SCB (folkmängd, via @natverk/core). All siffra som visas på flera sidor räknas här, på ett ställe.
//
// Sidstruktur efter publiceringsspärren (2026-12-09): inga sidor per station. Egen kommunsida bara när kommunen har
// minst KOMMUN_MIN registrerade stationer; övriga kommuner är avsnitt med ankare på länssidan. Varje station är en rad
// med ankare på den sida där den står (kommunsidan eller länssidan).
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { idagStockholm, iso, MANADER } from "@natverk/core/datum.js";
import { byggKatalog, slug, avstandKm, kmText, rakna, lanKortnamn, FOLK_SVERIGE, FOLKMANGD_AR } from "@natverk/core/katalog.js";

export { kmText, slug, rakna, avstandKm, FOLKMANGD_AR };
export const IDAG = idagStockholm();
const las = (f, def) => { const p = resolve(process.cwd(), f); return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : def; };
const META = las("data/meta.json", {});
export const UPPDATERAD = iso(IDAG);
export const DATA_DATUM = META.uppdaterad ?? UPPDATERAD;
export const MANAD_AR = `${MANADER[IDAG.getUTCMonth()]} ${IDAG.getUTCFullYear()}`;
export const KOMMUN_MIN = 20;

export const SITE = {
  tema: "ladd",
  namn: "Laddstationerna",
  visningsnamn: "laddstationerna.se",
  url: "https://laddstationerna.se",
  tagline: "Var du laddar elbilen – och hur snabbt",
  tjanstText: "Oberoende tjänst · inte knuten till någon laddoperatör",
  beskrivning: "Laddstationer för elbil i Sverige: snabbladdare, effekt, kontakter och operatör per kommun och län, laddstopp längs E4, E6, E18 och E20, samt guider om laddtid och vad det kostar att ladda.",
  organisation: "laddstationerna.se",
  kontakt: "info@laddstationerna.se",
  farg: "#0b4f3c",
  meny: [
    { namn: "Snabbladdare", href: "/snabbladdare/" },
    { namn: "Längs vägen", href: "/vagar/" },
    { namn: "Operatörer", href: "/operatorer/" },
    { namn: "Vad kostar det?", href: "/laddkostnad/" },
    { namn: "Laddtid", href: "/laddtid/" },
  ],
  sidfot: [
    { namn: "Om laddstationerna.se", href: "/om/" },
    { namn: "Hur mycket täcker kartan?", href: "/om/#tackning" },
    { namn: "Rätta en station i OpenStreetMap", href: "/om/#fel" },
    { namn: "Kontakter: CCS, Typ 2, CHAdeMO", href: "/kontakter/" },
    { namn: "Kontakt", href: "/om/#kontakt" },
    { namn: "Integritet", href: "/integritet/" },
  ],
  kallor: ["© OpenStreetMap-bidragsgivare (ODbL)", "Trafikanalys", "SCB"],
  sidfotText: "Laddstationerna är de som finns registrerade i OpenStreetMap (© OpenStreetMap-bidragsgivare, ODbL); elbilarna räknas av Trafikanalys och invånarna av SCB. Om en laddare är ledig, trasig eller har bytt pris syns bara i operatörens app.",
  ansvar: "Ingen laddoperatör betalar för att synas här.",
  natverk: [],
};
// Källraderna skrivs per sida i kallrad.js (en rad med sidans eget dataläge); täckningen förklaras på /om/#tackning.

// ------------------------------------------------------------------ elbilar (Trafikanalys)
export const ELBILAR = las("data/elbilar.json", { kommuner: {}, riket: {} });

// ------------------------------------------------------------------ kontakter och effekt
export const KONTAKT = {
  ccs: { namn: "CCS", lang: "CCS (Combo 2)", dc: true },
  typ2: { namn: "Typ 2", lang: "Typ 2", dc: false },
  chademo: { namn: "CHAdeMO", lang: "CHAdeMO", dc: true },
  tesla: { namn: "Tesla", lang: "Teslas egen kontakt", dc: true },
  schuko: { namn: "Schuko", lang: "Schuko (vanligt eluttag)", dc: false },
};
export const kontaktText = (e) => Object.entries(e.extra.kontakter).map(([k, n]) => `${n}×${KONTAKT[k].namn}`).join(", ");
export const effektText = (e) => (e.extra.maxKw ? `${e.extra.maxKw} kW` : e.extra.dc ? "DC" : "AC");
export const klass = (e) => (e.extra.maxKw >= 150 ? "hpc" : e.extra.dc ? "dc" : "ac");
export const arHpc = (e) => e.extra.maxKw >= 150;
// Effektklasser för tabeller (samma indelning på alla sidor).
export const EFFEKTKLASSER = [
  { id: "300", namn: "300 kW eller mer", test: (e) => e.extra.maxKw >= 300 },
  { id: "150", namn: "150–299 kW", test: (e) => e.extra.maxKw >= 150 && e.extra.maxKw < 300 },
  { id: "50", namn: "50–149 kW", test: (e) => e.extra.maxKw >= 50 && e.extra.maxKw < 150 },
  { id: "40", namn: "Snabbladdare 40–49 kW", test: (e) => e.extra.dc && e.extra.maxKw >= 40 && e.extra.maxKw < 50 },
  { id: "dc", namn: "Snabbladdare, effekt ej angiven", test: (e) => e.extra.dc && e.extra.maxKw == null },
  { id: "22", namn: "12–39 kW (normalladdning)", test: (e) => !e.extra.dc && e.extra.maxKw > 11 },
  { id: "11", namn: "upp till 11 kW", test: (e) => !e.extra.dc && e.extra.maxKw != null && e.extra.maxKw <= 11 },
  { id: "ac", namn: "Normalladdning, effekt ej angiven", test: (e) => !e.extra.dc && e.extra.maxKw == null },
];

// ------------------------------------------------------------------ katalog
const RA = las("data/laddstationer.json", []);
// Antal laddpunkter = summan av angivna uttag per kontakttyp. OSM:s capacity-tagg anger ofta antalet parkeringsplatser
// (upp till 400 på en station), så den används inte som antal laddpunkter.
// Operatörsnamn: samma bolag stavas på flera sätt i OSM ("Härnösand Energi och Miljö", "Härnösands Energi och miljö", "HEMAB").
// Varianter med samma nyckel slås ihop till den vanligaste stavningen. Privatpersoner som står som operatör visas inte.
const PRIVATPERSONER = new Set(["Hans Vestberg", "Ola Gustafsson", "Nils Skoglund", "Magnus Olsson", "Andreas Bernmyr", "Rikard Lundgren"]);
const ALIAS = { hemab: "harnosandenergiochmiljo", ronnebymiljoteknik: "ronnebymiljoochteknik", filipstadenerginart: "filipstadenerginar", hedemorenergi: "hedemoraenergi", sundvallelnat: "sundsvallelnat", vikoncounsulting: "vikonconsulting" };
const opNyckel = (n) => {
  const k = n.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/&amp;|&/g, " och ")
    .replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w && w !== "ab" && w !== "i").map((w) => w.replace(/s$/, "")).join("");
  return ALIAS[k] ?? k;
};
{
  const varianter = new Map();
  for (const e of RA) {
    if (e.kedja && PRIVATPERSONER.has(e.kedja.trim())) { e.namn = e.namn.replace(` (${e.kedja.trim()})`, ""); e.kedja = null; }
    if (!e.kedja) continue;
    e.kedja = e.kedja.trim().replace(/&amp;/g, "&").replace(/\s+i$/, "");
    const k = opNyckel(e.kedja); const m = varianter.get(k) ?? new Map();
    m.set(e.kedja, (m.get(e.kedja) ?? 0) + 1); varianter.set(k, m);
  }
  const basta = new Map([...varianter].map(([k, m]) => [k, [...m].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)[0][0]]));
  for (const e of RA) if (e.kedja) e.kedja = basta.get(opNyckel(e.kedja));
}
for (const e of RA) e.extra.uttag = Object.values(e.extra.kontakter ?? {}).reduce((s, n) => s + (n || 0), 0) || null;
export const KAT = byggKatalog(RA.filter((e) => e.namn && e.kommun), { harEgenSida: () => false });
export const ST = KAT.enheter;
const kodTillLan = new Map();
for (const k of KAT.kommuner) {
  k.kod = k.enheter.find((e) => e.extra.kommunkod)?.extra.kommunkod ?? null;
  k.dc = k.enheter.filter((e) => e.extra.dc);
  k.hpc = k.enheter.filter(arHpc);
  k.egenSida = k.enheter.length >= KOMMUN_MIN;
  if (!k.egenSida) k.href = `/lan/${k.lanSlug}/#${k.slug}`;
  k.bilar = k.kod ? ELBILAR.kommuner[k.kod] ?? null : null;
  if (k.kod) kodTillLan.set(k.kod.slice(0, 2), k.lanSlug);
  for (const e of k.enheter) {
    e.ankare = `${k.slug}-${e.slug}`;
    e.href = k.egenSida ? `/${k.slug}/#${e.ankare}` : `/lan/${k.lanSlug}/#${e.ankare}`;
  }
}
for (const l of KAT.lan) {
  l.enheter = l.kommuner.flatMap((k) => k.enheter);
  l.dc = l.enheter.filter((e) => e.extra.dc);
  l.hpc = l.enheter.filter(arHpc);
  l.kortForm = lanKortnamn(l.namn);
  l.kod = [...kodTillLan].find(([, s]) => s === l.slug)?.[0] ?? null;
  // Alla kommuner i länet enligt Trafikanalys, även de utan registrerad laddstation.
  const tk = Object.entries(ELBILAR.kommuner).filter(([kod]) => kod.slice(0, 2) === l.kod);
  l.allaKommuner = tk.map(([kod, b]) => ({ kod, namn: b.namn, bilar: b, k: l.kommuner.find((k) => k.kod === kod) ?? null }));
  l.utanStation = l.allaKommuner.filter((x) => !x.k);
  l.bilar = tk.length ? tk.reduce((s, [, b]) => {
    for (const f of ["el", "laddhybrid", "alla", "elNyreg", "allaNyreg", "elForra"]) s[f] = (s[f] ?? 0) + (b[f] ?? 0);
    return s;
  }, {}) : null;
}
// Sammanslagna sidor med 301 (ägarens beslut 2026-12-11): frånsidan byggs inte och alla länkar går direkt till målet.
export const SAMMANSLAGNINGAR = JSON.parse(readFileSync(resolve("src/data/sammanslagningar.json"), "utf8"));
const sammanslagen = new Map(SAMMANSLAGNINGAR.map((r) => [r.fran, r.till]));
for (const l of KAT.lan) {
  const till = sammanslagen.get(`/lan/${l.slug}/`);
  if (till) { l.sammanslagen = true; l.href = till; }
}
for (const k of KAT.kommuner) if (!k.egenSida && sammanslagen.has(`/lan/${k.lanSlug}/`)) throw new Error(`${k.namn} saknar egen sida men länet ${k.lanSlug} är sammanslaget`);
export const KOMMUNER_MED_SIDA = KAT.kommuner.filter((k) => k.egenSida);
export const DC = ST.filter((e) => e.extra.dc);
export const HPC = ST.filter(arHpc);
export const sumUttag = (lista) => lista.reduce((s, e) => s + (e.extra.uttag ?? 0), 0);
export const kontaktAntal = (lista, typ) => lista.filter((e) => e.extra.kontakter[typ]).length;
export const lanFor = (k) => KAT.lan.find((l) => l.slug === k.lanSlug);
export const RIKET = {
  n: ST.length, dc: DC.length, hpc: HPC.length,
  bilar: ELBILAR.riket,
  folk: FOLK_SVERIGE,
};

// Ort inom kommunen (OSM:s närmaste ort). Stationer utan ort räknas till kommunens namn.
export const ortFor = (e) => e.ort ?? e.kommun;
export function orterI(enheter) {
  const m = new Map();
  for (const e of enheter) { const o = ortFor(e); if (!m.has(o)) m.set(o, []); m.get(o).push(e); }
  return [...m].map(([namn, st]) => ({ namn, slug: slug(namn), st: sorteraStationer(st) })).sort((a, b) => b.st.length - a.st.length || a.namn.localeCompare(b.namn, "sv"));
}
// "Linköpings kommun", "Västerås kommun", "Upplands Väsby kommun", "Uppsala kommun", "Umeå kommun" (inget s efter vokal).
export const kommunNamn = (n) => n === "Gotland" ? "Region Gotland" : `${/[sxzaeiouyåäö]$/i.test(n) || /^Upplands/.test(n) ? n : `${n}s`} kommun`;
export const sorteraStationer = (lista) => [...lista].sort((a, b) => (b.extra.dc - a.extra.dc) || ((b.extra.maxKw ?? 0) - (a.extra.maxKw ?? 0)) || a.namn.localeCompare(b.namn, "sv"));

// ------------------------------------------------------------------ laddplatser (stationer inom 250 m = en plats)
// Flera operatörer på samma rastplats eller köpcentrum räknas som en plats när man söker "största laddplatsen".
export const PLATSER = (() => {
  const dc = [...DC].sort((a, b) => (b.extra.uttag ?? 0) - (a.extra.uttag ?? 0));
  const anv = new Set(), ut = [];
  for (const e of dc) {
    if (anv.has(e)) continue;
    const grupp = dc.filter((x) => !anv.has(x) && avstandKm(e, x) <= 0.25);
    grupp.forEach((x) => anv.add(x));
    ut.push({ st: grupp, uttag: sumUttag(grupp), maxKw: Math.max(0, ...grupp.map((x) => x.extra.maxKw ?? 0)) || null, ops: [...new Set(grupp.map((x) => x.kedja).filter(Boolean))], e });
  }
  return ut.sort((a, b) => b.uttag - a.uttag || (b.maxKw ?? 0) - (a.maxKw ?? 0));
})();

// ------------------------------------------------------------------ operatörer
// Egen sida: minst 30 registrerade stationer och belagd sökefterfrågan (seo/sokord.md, avsnitt 4).
// Göteborg Energi (58) finns bara i Göteborg och står där; en egen sida skulle upprepa kommunsidan.
const OP_SIDA = new Set(["Mer", "Vattenfall InCharge", "E.ON Drive", "Recharge", "Tesla", "OKQ8", "Ionity", "ICA", "Eviny", "Virta", "Aimo Park", "Circle K"]);
const OP_PUBLICERAD = new Set(["Aimo Park", "Circle K", "E.ON Drive", "Eviny", "ICA", "Ionity", "Mer", "OKQ8", "Recharge", "Tesla", "Vattenfall InCharge", "Virta"]);
export const OPERATORER = rakna(ST, (e) => e.kedja).filter(([namn]) => namn && namn !== "null").map(([namn, n]) => {
  const st = ST.filter((e) => e.kedja === namn);
  // En publicerad operatörssida tas aldrig bort av sig själv när antalet sjunker (Circle K: 31 → 29 när två
  // stavningar av samma station slogs ihop 2026-12-11); borttagning kräver ägarens beslut.
  const sida = OP_SIDA.has(namn) && (n >= 30 || (OP_PUBLICERAD.has(namn) && n >= 20));
  return { namn, slug: slug(namn), antal: n, stationer: st, dc: st.filter((e) => e.extra.dc), hpc: st.filter(arHpc), sida, href: sida ? `/operatorer/${slug(namn)}/` : null, lan: rakna(st, (e) => e.lan),
    kommuner: new Set(st.map((e) => e.kommun)).size, maxKw: Math.max(0, ...st.map((e) => e.extra.maxKw ?? 0)) || null, uttag: sumUttag(st),
    ccs: kontaktAntal(st, "ccs"), cha: kontaktAntal(st, "chademo"), tesla: kontaktAntal(st, "tesla"),
    icaAndra: namn === "ICA" ? ST.filter((e) => /\bICA\b/.test(e.namn) && e.kedja && e.kedja !== "ICA").length : 0 };
});
export const OP_MED_SIDA = OPERATORER.filter((o) => o.sida);
export const opHref = (namn) => OPERATORER.find((o) => o.namn === namn)?.href ?? null;

// ------------------------------------------------------------------ vägar
const VR = las("data/vagar.json", []);
const perId = new Map(ST.map((e) => [e.id, e]));
export const VAGAR = VR.map((v) => {
  const rader = v.stationer.map((x) => ({ ...x, e: perId.get(x.id) })).filter((x) => x.e);
  const stopp = [];
  for (const r of rader) {
    const sista = stopp.at(-1);
    if (sista && r.km - sista.km < 3) { sista.st.push(r); sista.maxKw = Math.max(sista.maxKw ?? 0, r.maxKw ?? 0) || null; }
    else stopp.push({ km: r.km, st: [r], maxKw: r.maxKw ?? null });
  }
  for (let i = 0; i < stopp.length; i++) stopp[i].tillNasta = i < stopp.length - 1 ? Math.round((stopp[i + 1].km - stopp[i].km) * 10) / 10 : null;
  const glapp = stopp.filter((s) => s.tillNasta != null).sort((a, b) => b.tillNasta - a.tillNasta);
  const snitt = stopp.length > 1 ? (stopp.at(-1).km - stopp[0].km) / (stopp.length - 1) : null;
  return { ...v, rader, stopp, glapp, storstaGlapp: glapp[0] ?? null, snitt, href: `/vagar/${v.slug}/` };
}).filter((v) => v.stopp.length > 1);

// ------------------------------------------------------------------ hjälp
export const gmaps = (e) => `https://www.google.com/maps/dir/?api=1&destination=${e.lat.toFixed(6)},${e.lon.toFixed(6)}`;
export const st = (n, sing, plur) => `${n.toLocaleString("sv-SE")} ${n === 1 ? sing : plur}`;
export const lista = (a) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} och ${a.at(-1)}`);
export const tal = (n, d = 0) => (n ?? 0).toLocaleString("sv-SE", { minimumFractionDigits: d, maximumFractionDigits: d });
export const procent = (a, b) => (b ? Math.round((100 * a) / b) : 0);
export const pct1 = (a, b) => (b ? tal((100 * a) / b, 1) : "–");
export const narmasteDc = (punkt, n = 4, utom = () => false) => DC.filter((x) => !utom(x)).map((x) => ({ e: x, km: avstandKm(punkt, x) })).sort((a, b) => a.km - b.km).slice(0, n);
export const elbilarPerStation = (bilar, n) => (bilar?.el && n ? bilar.el / n : null);

/** Laddtid i minuter från franPct till tillPct (förenklad modell, se /laddtid/ och /om/). */
export function laddtidMin(batteriKwh, laddKw, franPct = 10, tillPct = 80, bilMaxKw = 150) {
  const ac = laddKw <= 22;
  const effekt = ac ? Math.min(laddKw, 11) : Math.min(laddKw, bilMaxKw);
  const snitt = ac ? effekt * 0.9 : effekt * 0.7;
  const under80 = Math.max(0, Math.min(tillPct, 80) - franPct) / 100 * batteriKwh;
  const over80 = Math.max(0, tillPct - Math.max(franPct, 80)) / 100 * batteriKwh;
  return Math.round(((under80 / snitt) + (over80 / (ac ? snitt : Math.max(snitt * 0.35, 7)))) * 60);
}
export const tidText = (min) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")} min`);
