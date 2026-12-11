import { idagStockholm, iso } from "@natverk/core/datum.js";
import { laddaKatalog, avstandKm } from "@natverk/core/katalog.js";

export const IDAG = idagStockholm();
export const UPPDATERAD = iso(IDAG);

/** Ordformer som mallarna använder. art: "en" | "ett". */
export const ORD = {"sing":"parkering","plur":"parkeringar","art":"en"};
export const SCHEMA_TYP = "ParkingFacility";
export const TITEL_ORD = "pris och öppettider";
export const KALLA = "Källor: kommunernas öppna data, parkeringsoperatörernas webbplatser och öppna kartdata. Kontrollera alltid skyltningen på plats.";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
// Tal med mellanslag som tusentalsavgränsare, som i resten av sajten ("2 700", inte "2700").
const tusen = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const KEDJA = { trafikverket: "Trafikverket", "okänd": null };
export const TYP = {
  parkeringshus: "Parkeringshus", parkeringsgarage: "Parkeringsgarage", markparkering: "Markparkering", gatuparkering: "Gatuparkering",
  pendlarparkering: "Pendlarparkering", flygplatsparkering: "Flygplatsparkering", friluftsparkering: "Friluftsparkering",
  rastficka: "Rastficka", husbilsparkering: "Husbilsparkering", takparkering: "Takparkering", parkering: "Parkering",
};
/** Taxetexten delas upp i rader; tomma rader och skräp ("Alla dagar 00-24:") tas bort. */
const taxaRader = (t) => (t ? t.split(/\s*[|;]\s*/).map((x) => x.replace(/:\s*$/, "").trim()).filter((x) => x && x.length > 2) : []);
export const krTim = (v) => (v === 0 ? "gratis" : `${String(v).replace(".", ",")} kr/tim`);
// OSM anger maxtid på engelska ("2 hours", "7 days").
const maxTid = (s) => String(s)
  .replace(/(\d+)\s*(?:hours?|timmar|timme|tim)\b/gi, (m, n) => `${n} ${n === "1" ? "timme" : "timmar"}`)
  .replace(/(\d+)\s*days?\b/gi, "$1 dygn").replace(/(\d+)\s*weeks?\b/gi, (m, n) => `${n} ${n === "1" ? "vecka" : "veckor"}`)
  .replace(/(\d+)\s*min(?:utes)?\b/gi, "$1 minuter");
// Ordinarie timpris för bil: första timtaxan i taxetexten (operatörerna listar ordinarie taxa först). MC-, boende- och abonnemangstaxor räknas inte,
// annars blir "4 kr/tim" (MC) parkeringens pris. Hittas inget timpris används källans värde.
const ANNAN_TAXA = /^(?:besöksparkering\s+)?(?:mc|motorcykel|motorvärmar\w*|boende|boendeparkering|hyresgäst\w*|abonnemang|månadskort)\b/i;
const tal = (s) => Number(s.replace(",", "."));
export function timpris(taxa, kalla) {
  if (!taxa) return kalla ?? null;
  const priser = [];
  for (const grupp of taxa.split("|")) {
    if (ANNAN_TAXA.test(grupp.trim())) continue;
    for (const del of grupp.split(";")) {
      const d = del.trim();
      if (ANNAN_TAXA.test(d) && d.length < 25) break;
      for (const m of d.matchAll(/(\d+(?:[,.]\d+)?)\s*kr\s*(?:\/\s*)?(?:per\s+)?(?:påbörjad\s+|påbörjade\s+)?(timmen|timme|tim|h)(?![a-zåäö])/gi)) priser.push(tal(m[1]));
      for (const m of d.matchAll(/(\d+(?:[,.]\d+)?)\s*kr\s*(?:\/\s*)?(?:per\s+)?påbörjade?\s+(\d+)\s*min/gi)) priser.push(Math.round((tal(m[1]) * 60) / Number(m[2])));
      for (const m of d.matchAll(/(\d+(?:[,.]\d+)?)\s*kr\s*(?:\/\s*)?(?:per\s+)?påbörjad\s+halvtimme/gi)) priser.push(tal(m[1]) * 2);
    }
  }
  const p = priser.filter((v) => v > 0 && v < 200);
  return p.length ? p[0] : kalla ?? null;
}
/** Taxa per påbörjad period som inte går jämnt upp i en timme ("29 kr per påbörjad 45 min"). En timme kostar då två perioder,
 *  så timpriset i källan (29 × 60/45 = 38,67) är inte vad en timme kostar. Används för en egen taxarad och för att hålla
 *  parkeringen utanför jämförelser av timpris; svar och meta på befintliga sidor ändras inte. */
export function periodTaxa(taxa) {
  const m = (taxa ?? "").match(/(\d+(?:[,.]\d+)?)\s*(?:kr|sek)\s*(?:\/\s*)?(?:per\s+)?(?:påbörjade?\s+)?(\d+)[\s-]*min/i);
  if (!m) return null;
  const min = Number(m[2]), kr = Number(m[1].replace(",", "."));
  if (!min || 60 % min === 0 || !(kr > 0)) return null;
  return { kr, min, timme: kr * Math.ceil(60 / min) };
}
export const arGratis =(e) => e.extra?.avgift === false || e.extra?.taxa_per_timme === 0;

import { flygplatsFor } from "./flygplatser.js";
import { harEgenSida, kommunHarSida, platser } from "./grind.js";
import { readFileSync, existsSync } from "node:fs";
import { fryst, frystTill } from "./frys.js";

const lasJson = (fil, reserv) => (existsSync(fil) ? JSON.parse(readFileSync(fil, "utf8")) : reserv);
/** Verifierade uppgifter (operatörens eller kommunens egen sida, med källa och datum) för de mest sökta anläggningarna. */
export const VERIFIERADE = new Map(lasJson("data/verifierade-anlaggningar.json", []).map((v) => [v.id, v]));
/** Rättelser ur kommunens egen sida (namn, dygnspris) för parkeringar utan egen sida. Ger inga grindpoäng: bara datan blir rätt. */
export const RATTELSER = new Map(lasJson("data/rattelser.json", []).map((r) => [r.id, r]));
/** Kommunernas gatutaxor, boendeparkering, betalsätt och felparkeringsavgifter (kommunens egen webbplats, med datum). */
// Poster med "vantar" (kontrollsidor i ett pågående SEO-test, seo-test.json) är insamlade men visas inte än.
export const KOMMUNTAXOR = Object.fromEntries(Object.entries(lasJson("data/kommuntaxor.json", {})).filter(([, t]) => !t.vantar));
/** Kommunens taxor för bil: MC-taxor (Solnas taxa D) räknas inte när lägsta och högsta gatupris jämförs. */
export const bilZoner = (t) => (t?.zoner ?? []).filter((z) => !/\b(MC|motorcykel)/i.test(z.namn));
// Operatörernas egna flaggor (besöksparkering, endast uthyrning, inomhus, uppvärmt) från parkering-lek:s cache.
// Saknas cachen blir flaggorna tomma och grinden bedömer bara på övriga uppgifter.
const OP = new Map();
for (const op of ["aimo", "apcoa", "stockholmparkering"]) {
  for (const p of lasJson(`../parkering-lek/data/raw/operator-${op}.json`, { poster: [] }).poster ?? []) {
    if (p.webb) OP.set(p.webb, { endast_uthyrning: p.endast_uthyrning ?? null, kategori: p.kategori ?? null, inomhus: p.inomhus ?? null, uppvarmd: p.uppvarmd ?? null, besoksparkering: p.besoksparkering ?? null });
  }
}

// Rena dubbletter (2026-12-10): samma anläggning finns två gånger i källdatan (samma namn, samma läge, samma taxa eller
// adress). data/dubbletter.json anger per kommun vilken variant som behålls (den med flest visningar i Search Console)
// och vilka som slopas. Regeln används bara om båda posterna finns, har samma namn och ligger inom 150 m från varandra;
// annars gör den ingenting. Tomma fält i den behållna posten fylls från den slopade (t.ex. antal platser), så inget
// faktum försvinner. Den slopade adressen får 301 till den behållna sidan (scripts/omdirigeringar.mjs).
const RA = lasJson("../parkering-lek/data/parkeringar.json", []);
const normNamn = (s) => String(s ?? "").toLowerCase().replace(/[^a-zåäö0-9]/g, "");
const SLOPADE = new Set();
const PATCH = new Map();
export const DUBBLETTREGLER = [];
for (const r of lasJson("data/dubbletter.json", { regler: [] }).regler ?? []) {
  const hitta = (slug) => RA.find((e) => e.kommun === r.kommun && e.slug === slug);
  const behall = hitta(r.behall);
  const slopa = r.slopa.map(hitta);
  if (!behall || slopa.some((s) => !s || normNamn(s.namn) !== normNamn(behall.namn) || (s.lat != null && behall.lat != null && avstandKm(s, behall) > 0.15))) {
    console.warn(`[dubbletter] Regeln för ${r.kommun}/${r.behall} gäller inte längre – inget slopas.`);
    continue;
  }
  const extra = {};
  for (const s of slopa) {
    SLOPADE.add(s.id);
    for (const [nyckel, varde] of Object.entries(s.extra ?? {})) if (behall.extra?.[nyckel] == null && extra[nyckel] == null && varde != null) extra[nyckel] = varde;
  }
  PATCH.set(behall.id, { extra, gatuadress: behall.gatuadress ?? slopa.find((s) => s.gatuadress)?.gatuadress ?? null });
  DUBBLETTREGLER.push({ ...r, behallId: behall.id });
}

export const KAT = laddaKatalog("../parkering-lek/data/parkeringar.json", {
  harEgenSida,
  filter: (e) => !SLOPADE.has(e.id),
  forbered: (e00) => {
    const p = PATCH.get(e00.id);
    const e0 = p ? { ...e00, gatuadress: p.gatuadress, extra: { ...(e00.extra ?? {}), ...p.extra } } : e00;
    const v = VERIFIERADE.get(e0.id) ?? null;
    const r = RATTELSER.get(e0.id) ?? null;
    const e = { ...e0, verifierad: v };
    const x1 = { ...(e.extra ?? {}), op: (e.webb && OP.get(e.webb)) || null };
    const x0 = v ? { ...x1, kapacitet: v.platser ?? x1.kapacitet, hojdbegransning: v.hojd_m ?? x1.hojdbegransning, laddplatser: v.laddplatser ?? x1.laddplatser, handikapplatser: v.hcp ?? x1.handikapplatser } : x1;
    if (!x0.kapacitet) x0.kapacitet = null;
    // Stockholm Parkerings sidor ger ibland samma tal för laddplatser som för alla platser (ex. Arenagaraget 761/761).
    // Det går inte att skilja från "alla platser förberedda", så talet visas inte om det inte är verifierat.
    if (!v?.laddplatser && x0.laddplatser && x0.kapacitet && x0.laddplatser >= x0.kapacitet && x0.kapacitet >= 20) x0.laddplatser = null;
    const x = v?.timpris != null ? { ...x0, taxa_per_timme: v.timpris, avgift: true } : x0.taxa ? { ...x0, taxa_per_timme: timpris(x0.taxa, x0.taxa_per_timme) } : x0;
    if (!v?.timpris) x.periodtaxa = periodTaxa(x.taxa);
    const kedja = e.kedja in KEDJA ? KEDJA[e.kedja] : e.kedja;
    const taxa = v?.taxa?.length ? v.taxa : taxaRader(x.taxa);
    return {
      ...e,
      // Rättat namn från kommunens sida, när namnet i kartdatan pekar på fel gata (Fältvägen i Märsta, 2026-12-11).
      ...(r?.namn ? { namn: r.namn } : {}),
      rattelse: r,
      extra: x,
      kedja,
      listaRad: [TYP[e.typ] ?? "Parkering", x.taxa_per_timme != null ? krTim(x.taxa_per_timme) : x.avgift === false ? "gratis" : null, x.kapacitet && `${tusen(x.kapacitet)} platser`, x.max_tid && `max ${maxTid(x.max_tid)}`, x.laddplatser && "laddning"].filter(Boolean).join(" · "),
      fakta: [
        { namn: "Typ", varde: TYP[e.typ] ?? "Parkering" },
        x.avgift === false && { namn: "Avgift", varde: "Avgiftsfri enligt källan – kontrollera skyltningen" },
        x.periodtaxa && { namn: "Taxa per period", varde: `${tusen(String(x.periodtaxa.kr).replace(".", ","))} kr per påbörjad ${x.periodtaxa.min} min (en timme = ${tusen(String(x.periodtaxa.timme).replace(".", ","))} kr)` },
        !x.periodtaxa && x.taxa_per_timme != null && x.taxa_per_timme > 0 && { namn: "Pris per timme", varde: krTim(x.taxa_per_timme) },
        taxa.length > 0 && { namn: "Taxa", varde: { __html: taxa.map(esc).join("<br>") } },
        x.anmarkning && { namn: "Anmärkning", varde: x.anmarkning },
        x.max_tid && { namn: "Längsta parkeringstid", varde: maxTid(x.max_tid) },
        x.kapacitet && { namn: "Antal platser", varde: tusen(x.kapacitet) },
        x.laddplatser && { namn: "Laddplatser", varde: tusen(x.laddplatser) },
        x.handikapplatser && { namn: "Platser för rörelsehindrade", varde: tusen(x.handikapplatser) },
        x.hojdbegransning && { namn: "Höjdbegränsning", varde: `${String(x.hojdbegransning).replace(".", ",")} m` },
        x.zonkod && { namn: "Zonkod (för betalning i app)", varde: x.zonkod },
        x.taxezon_kommun?.namn && { namn: "Gatuparkering i närheten", varde: `${x.taxezon_kommun.namn}${x.taxezon_kommun.taxa ? `, ${x.taxezon_kommun.taxa}` : ""}` },
        flygplatsFor(e) && { namn: "Flygplats", varde: flygplatsFor(e) },
      ].filter(Boolean),
    };
  },
});

// Kommungrinden (src/grind.js). Kommuner utan egen sida visas som sektion på länssidan: /lan/<län>/#<kommun>,
// och deras parkeringar som rader där med ankaret <kommun>-<parkering>.
for (const k of KAT.kommuner) {
  k.harSida = kommunHarSida(k, !!KOMMUNTAXOR[k.namn]);
  k.taxa = KOMMUNTAXOR[k.namn] ?? null;
  const lan = KAT.lan.find((l) => l.slug === k.lanSlug);
  if (k.harSida) { for (const e of k.enheter) e.ankare = e.slug; continue; }
  k.href = `${lan.href}#${k.slug}`;
  for (const e of k.enheter) { e.egenSida = false; e.ankare = `${k.slug}-${e.slug}`; e.href = `${lan.href}#${e.ankare}`; }
}
export const MED_SIDA = KAT.kommuner.filter((k) => k.harSida);

// Sammanslagningar (ägarens beslut 2026-12-11, src/data/sammanslagningar.json): tunna parkeringssidor utan visningar
// blir ett avsnitt med ankare på kommunsidan (components/Sammanslagna.astro). Parkeringen behåller allt den visade
// (adress, taxa, tider, platser, källa), men sidan byggs inte och adressen får 301 till kommunsidan#ankare
// (scripts/omdirigeringar.mjs). e.href blir målet, så alla interna länkar pekar dit direkt.
// En rad där frånsidan eller målsidan ingår i ett pågående SEO-test (frys.js) väntar: frånsidan byggs och målsidan är
// orörd tills mätperioden är slut, och raden slår på av sig själv i första nattbygget därefter.
// Kommungrinden ovan räknas före sammanslagningen, så en kommunsida försvinner aldrig för att dess parkeringar slås ihop.
export const SAMMANSLAGNINGAR = lasJson("src/data/sammanslagningar.json", []).map((r) => {
  const [mal, ankare = null] = r.till.split("#");
  const fran = r.fran.split("/").filter(Boolean);
  const k = KAT.kommuner.find((x) => x.slug === fran[0]);
  const e = k?.enheter.find((x) => x.slug === fran[1]);
  const vantar = fryst(r.fran) || fryst(mal);
  let skal = null;
  if (!e) skal = "parkeringen finns inte längre i datan";
  else if (!k.harSida || k.href !== mal) skal = "målet är inte parkeringens kommunsida";
  else if (ankare && ankare !== e.ankare) skal = "ankaret är inte parkeringens rad på kommunsidan";
  return { ...r, mal, ankare: ankare ?? e?.ankare ?? null, e, vantar, vantarTill: vantar ? [frystTill(r.fran), frystTill(mal)].filter(Boolean).sort().at(-1) : null, skal };
});
for (const r of SAMMANSLAGNINGAR) {
  if (r.skal) { console.warn(`[sammanslagning] ${r.fran} hoppas över: ${r.skal}.`); continue; }
  if (r.vantar) continue;
  const e = r.e;
  e.sammanslagen = { fran: r.fran, till: `${r.mal}#${r.ankare}`, varEgenSida: !!e.egenSida };
  e.egenSida = false;
  e.ankare = r.ankare;
  e.href = e.sammanslagen.till;
}
/** Länk till parkeringen från sidan `sida`. En sida i ett pågående SEO-test (frys.js) ska vara oförändrad under mätperioden,
 *  så den behåller länken till den sammanslagna parkeringens gamla adress (som har 301 till samma avsnitt) tills
 *  mätperioden är slut. Alla andra sidor länkar direkt till kommunsidan#ankare. */
export const lankPa = (sida) => (y) => (y.sammanslagen && fryst(sida) ? y.sammanslagen.fran : y.href);
/** Aktiva sammanslagningar: { fran, till } med ankare (scripts/omdirigeringar.mjs skriver 301:orna). */
export const AKTIVA_SAMMANSLAGNINGAR = KAT.enheter.filter((e) => e.sammanslagen).map((e) => e.sammanslagen);

/** Slopade dubbletters gamla adresser → den behållna parkeringens sida (används av scripts/omdirigeringar.mjs). */
export const DUBBLETT_MAL = new Map(DUBBLETTREGLER.flatMap((r) => {
  const e = KAT.enheter.find((x) => x.id === r.behallId);
  return e?.egenSida || e?.sammanslagen ? r.slopa.map((s) => [`/${e.kommunSlug}/${s}/`, e.href]) : [];
}));
export { maxTid, platser };

/** Handskrivna titlar, H1, svar och beskrivningar för sidor i SEO-testet (våg 1), nyckel = sidans sökväg. */
export const SEO = lasJson("data/seo-v1.json", {});

// Samlingssidor (SEO-plan 3.2 och 10.1 spår B): en sida för ett sökbehov som i dag sprids över många adressidor.
// medlem(e, km) avgör vilka parkeringar som listas där; de får e.samling så att kommunsidan, parkeringssidan och
// omdirigeringarna (scripts/omdirigeringar.mjs) pekar dit. Koordinaterna är platsens mittpunkt för avstånd och vägbeskrivning.
export const SAMLINGAR = [
  { kommun: "malung-salen", slug: "parkering-salen", href: "/malung-salen/parkering-salen/", namn: "Parkering i Sälen", plats: "Sälenfjällen",
    lat: 61.15042, lon: 13.21043, medlem: (e) => e.lat != null && e.lat > 61.1 && e.lat < 61.3 && e.lon < 13.4 },
  { kommun: "sigtuna", slug: "parkering-marsta-station", href: "/sigtuna/parkering-marsta-station/", namn: "Parkering vid Märsta station", plats: "Märsta station",
    lat: 59.6276, lon: 17.8607, medlem: (e, km) => km <= 3.1 && !/sigtuna$/i.test(e.ort ?? "") },
  { kommun: "lulea", slug: "parkeringshus", href: "/lulea/parkeringshus/", namn: "Parkeringshus i Luleå", plats: "Luleå centrum",
    lat: 65.585758, lon: 22.152556, medlem: (e, km) => ["parkeringshus", "parkeringsgarage"].includes(e.typ) && km <= 4 },
  // Flygplatshubbar (2026-12-03): alla parkeringar som flygplatsFor() knyter till flygplatsen. Koordinaterna är terminalens läge.
  { kommun: "sigtuna", slug: "parkering-arlanda", href: "/sigtuna/parkering-arlanda/", namn: "Parkering vid Arlanda", plats: "Arlandas terminaler",
    lat: 59.6498, lon: 17.9305, medlem: (e) => flygplatsFor(e) === "Stockholm Arlanda Airport" },
  { kommun: "harryda", slug: "parkering-landvetter", href: "/harryda/parkering-landvetter/", namn: "Parkering vid Landvetter flygplats", plats: "Landvetters terminal",
    lat: 57.6685, lon: 12.2925, medlem: (e) => flygplatsFor(e) === "Göteborg Landvetter Airport" },
];
for (const s of SAMLINGAR) {
  const k = KAT.kommuner.find((x) => x.slug === s.kommun);
  s.k = k;
  s.enheter = (k?.enheter ?? []).map((e) => ({ e, km: avstandKm(s, e) })).filter(({ e, km }) => s.medlem(e, km)).sort((a, b) => a.km - b.km);
  for (const { e } of s.enheter) e.samling = s;
}
export const samlingFor = (kommunSlug) => SAMLINGAR.filter((s) => s.kommun === kommunSlug);

// H1 måste vara unik på sajten: parkeringar med samma namn (två "Brinken P-hus", "Arenagaraget" i två städer)
// får gatuadress, ort eller kommun efter namnet.
const h1Antal = new Map();
// Sammanslagna parkeringar räknas med, så att ingen kvarvarande sida byter H1 när en namne slås ihop.
for (const e of KAT.enheter.filter((x) => x.egenSida || x.sammanslagen)) h1Antal.set(e.namn, (h1Antal.get(e.namn) ?? 0) + 1);
export const h1For = (e) => {
  if (SEO[e.href]?.h1) return SEO[e.href].h1;
  if ((h1Antal.get(e.namn) ?? 0) < 2) return e.namn;
  const tillagg = e.skilj ?? e.gatuadress ?? (e.ort && !e.namn.includes(e.ort) ? e.ort : e.kommun);
  return `${e.namn}, ${tillagg}`;
};

export const SITE = {
  tema: "trafik",
  tagline: "Parkering i hela Sverige",
  tjanstText: "Oberoende parkeringsguide · Uppgifter från kommuner, operatörer och öppna kartdata",
  kallor: ["Kommunernas öppna data","Parkeringsoperatörernas anläggningssidor"],
  licenser: [{ text: "Platsuppgifter och kartdata: © OpenStreetMap-bidragsgivare, tillgängliga under Open Database License (ODbL)", url: "https://www.openstreetmap.org/copyright", lanktext: "openstreetmap.org/copyright" }],
  namn: "Parkeringar",
  visningsnamn: "parkeringar.nu",
  url: "https://parkeringar.nu",
  beskrivning: "Parkeringar i hela Sverige med pris per timme, öppettider, antal platser och laddplatser – parkeringshus, garage, pendlarparkeringar och gratis parkering. Uppdateras varje natt.",
  organisation: "parkeringar.nu",
  kontakt: "info@parkeringar.nu",
  farg: "#1659a8",
  meny: [{ namn: "Parkeringshus", href: "/parkeringshus/" }, { namn: "Gratis parkering", href: "/gratis-parkering/" }, { namn: "Pendlarparkering", href: "/pendlarparkering/" }, { namn: "Flygplats", href: "/flygplatsparkering/" }, { namn: "Guider", href: "/guider/" }, { namn: "Om", href: "/om/" }],
  sidfot: [
    { namn: "Guider om parkering", href: "/guider/" },
    { namn: "Om parkeringar.nu", href: "/om/" },
    { namn: "Källor", href: "/om/#kallor" },
    { namn: "Integritet och cookies", href: "/integritet/" },
  ],
  sidfotText: "Källor: kommunernas öppna data, parkeringsoperatörernas webbplatser och öppna kartdata. Kontrollera alltid skyltningen på plats.",
  natverk: [],
};
