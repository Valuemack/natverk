// Djup på enhets-, kommun- och länssidor (2026-12-09, "tjocka sidor"): bara uppgifter som räknas fram ur sajtens egen
// data för just den sidan – veckans öppettimmar jämförda med kommunen, länet och riket, tätorten (SCB), hållplatser
// (OpenStreetMap) och närmaste bibliotek som har öppet när det här är stängt.
//
// Meningar: varje meningstyp får stå på högst cirka 3 % av sidorna av samma slag. Alla kandidater räknas fram för hela
// sajten när modulen laddas; per typ behålls bara de sidor där uppgiften sticker ut mest, och varje sida visar högst
// två. Allt annat står som data i tabeller och faktalistor.
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { DAGAR, tolkaIntervall, avstandKm, narmaste, talText, oppetHelg, kmText } from "@natverk/core/katalog.js";
// Avstånd som text; core:s kmText skriver "1000 m" för 995–999 m, här blir det "1,0 km".
export const avst = (km) => (km < 0.05 ? "under 50 m" : km >= 0.995 && km < 1 ? "1,0 km" : kmText(km));
// "Bibliotek, Kommun" utan att upprepa kommunen när den redan står i namnet ("Åkarps bibliotek, i kommunen Burlöv").
export const behovKommun = (e, kommun) => e.kommun !== kommun && !e.namn.includes(e.kommun);
export const visaKommun = (e) => !e.namn.includes(e.kommun);
import { KAT } from "../site.js";

const fil = resolve(process.cwd(), "src/data/narhet.json");
export const NARHET = existsSync(fil) ? JSON.parse(readFileSync(fil, "utf8")) : { enheter: {}, kommuner: {}, tatorter: {}, kalla: {} };
const kommunkod = (k) => k.enheter.find((e) => e.extra?.kommunkod)?.extra.kommunkod ?? null;
// Utan koordinat (t.ex. rättad bort för att OSM pekade fel) visas inget läge.
export const narhetFor = (e) => (e.lat == null || e.lon == null ? {} : NARHET.enheter[e.id] ?? {});
export const tatortFor = (e) => { const kod = narhetFor(e).tatort; return kod && NARHET.tatorter[kod] ? { kod, ...NARHET.tatorter[kod] } : null; };
export const tatorterI = (k) => { const kod = kommunkod(k); return kod ? NARHET.kommuner[kod] ?? [] : []; };

// ---- Öppettider ---------------------------------------------------------------------------------------------
const iv = (e, d) => tolkaIntervall(e.oppettider?.[d]);
/** Alla sju dagar kända och biblioteket inte tillfälligt stängt. */
export const fullVecka = (e) => !!e.oppettider && !e.extra?.tillfalligt_stangt && DAGAR.every((d) => iv(e, d) !== null) && DAGAR.some((d) => iv(e, d).length);
/** Ordinarie öppettimmar en vanlig vecka (meröppet räknas inte). */
export const veckoTimmar = (e) => DAGAR.reduce((s, d) => s + (iv(e, d) ?? []).reduce((a, [x, y]) => a + Math.min(y - x, 24 * 60), 0), 0) / 60;
export const oppnaDagar = (e) => DAGAR.filter((d) => (iv(e, d) ?? []).length).length;
export const senast = (e) => Math.max(0, ...DAGAR.flatMap((d) => (iv(e, d) ?? []).map(([, b]) => b)));
export const tidigast = (e) => Math.min(24 * 60, ...DAGAR.flatMap((d) => (iv(e, d) ?? []).map(([a]) => a)));
export const kvallar = (e) => DAGAR.slice(0, 5).filter((d) => (iv(e, d) ?? []).some(([, b]) => b >= 19 * 60)).length;
export const klock = (m) => { const h = Math.floor(m / 60) % 24, mm = m % 60; return mm ? `${h}.${String(mm).padStart(2, "0")}` : String(h); };
export const timText = (h) => (Number.isInteger(h) ? String(h) : h.toFixed(1).replace(".", ","));
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null; };

const MED_TIDER = KAT.enheter.filter(fullVecka);
const RIKS_TIMMAR = MED_TIDER.map(veckoTimmar);
/** 2026-12-10: timmar på lördag + söndag och vardagstimmar efter kl. 17 (för den som jobbar dagtid). */
export const helgTimmar = (e) => ["sat", "sun"].reduce((s, d) => s + (iv(e, d) ?? []).reduce((a, [x, y]) => a + Math.min(y - x, 24 * 60), 0), 0) / 60;
export const kvallTimmar = (e) => DAGAR.slice(0, 5).reduce((s, d) => s + (iv(e, d) ?? []).reduce((a, [x, y]) => a + Math.max(0, Math.min(y, 24 * 60) - Math.max(x, 17 * 60)), 0), 0) / 60;
export const RIKET_TIDER = { antal: MED_TIDER.length, median: median(RIKS_TIMMAR), senast: median(MED_TIDER.map(senast)),
  helg: median(MED_TIDER.map(helgTimmar)), kvall: median(MED_TIDER.map(kvallTimmar)) };
/** Hur många av biblioteken med veckotider som har färre timmar (andel 0–1). */
export const andelUnder = (h) => RIKS_TIMMAR.filter((x) => x < h).length / RIKS_TIMMAR.length;
export const platsTimmar = (h) => RIKS_TIMMAR.filter((x) => x > h).length + 1;
export const medianTimmar = (enheter) => { const t = enheter.filter(fullVecka).map(veckoTimmar); return t.length ? { median: median(t), antal: t.length } : null; };

// ---- Alternativ när biblioteket är stängt ---------------------------------------------------------------------
export const ALTERNATIV = [
  { id: "lor", namn: "Öppet på lördagar", test: (x) => oppetHelg(x, "sat") === true },
  { id: "son", namn: "Öppet på söndagar", test: (x) => oppetHelg(x, "sun") === true },
  { id: "kvall", namn: "Kvällsöppet vardagar", test: (x) => kvallar(x) > 0 },
  { id: "mer", namn: "Meröppet", test: (x) => x.extra?.meroppet === true },
];
/** För varje behov som biblioteket självt inte uppfyller: närmaste bibliotek som gör det (högst 60 km). */
// okandaTider: bibliotekets egna veckotider är inte kända; då hoppas bara de behov över som det bevisligen uppfyller.
const uppfyller = (e, a) => (a.id === "lor" ? oppetHelg(e, "sat") === true : a.id === "son" ? oppetHelg(e, "sun") === true : a.id === "mer" ? e.extra?.meroppet === true : false);
export const alternativ = (e, okandaTider = false) => ALTERNATIV.filter((a) => (okandaTider ? !uppfyller(e, a) : !a.test(e))).map((a) => {
  const n = narmaste(e, KAT.enheter, 1, (x) => a.test(x) && !x.extra?.tillfalligt_stangt && sammaLand(e, x), 60)[0];
  return n ? { ...a, enhet: n.enhet, km: n.km } : null;
}).filter(Boolean);

// ---- Läget ------------------------------------------------------------------------------------------------------
export const huvudbiblioteket = (k) => { const h = k.enheter.filter((x) => x.typ === "huvudbibliotek"); return h.length === 1 ? h[0] : null; };
// Gotland är en ö: där räknas bara bibliotek på ön, och från fastlandet och Öland räknas inte Gotland (avstånd fågelvägen över havet).
// Haparanda ligger vid gränsen mot Torneå; där står "närmaste svenska bibliotek", eftersom finska bibliotek inte finns i KB:s databas.
export const narmastText = (e) => (e.kommun === "Haparanda" ? "Närmaste svenska bibliotek" : null);
// Tätort utan bibliotek vars närmaste bibliotek bär ortens namn (t.ex. Angered, Lilla Edet västra): biblioteket ligger
// strax utanför SCB:s tätortsgräns. Sådana orter räknas inte som "utan bibliotek" i listor och meningar.
export const namnetsBibliotek = (t) => {
  const e = t.narmast && KAT.enheter.find((x) => x.id === t.narmast.id);
  const bas = t.namn.replace(/ (västra|östra|norra|södra)$/i, "").toLowerCase();
  return e && t.narmast.km < 5 && `${e.namn} ${e.ort ?? ""}`.toLowerCase().includes(bas) ? e : null;
};
export const sammaLand = (a, b) => (a.kommun === "Gotland") === (b.kommun === "Gotland");
export const narmasteAnnanKommun = (e) => narmaste(e, KAT.enheter, 1, (x) => x.kommun !== e.kommun && sammaLand(e, x), 150)[0] ?? null;
export const narmasteAndra = (e) => narmaste(e, KAT.enheter, 1, (x) => sammaLand(e, x), 400)[0] ?? null;
const HALL = { buss: "busshållplats", tåg: "tågstation", spårvagn: "spårvagnshållplats", tunnelbana: "tunnelbanestation" };
export const hallTyp = (t) => HALL[t] ?? t;

// ---- Kandidatmeningar för enhetssidor -----------------------------------------------------------------------------
const lista = (x) => (x.length <= 1 ? x.join("") : `${x.slice(0, -1).join(", ")} och ${x.at(-1)}`);
const kmT = (km) => `${km < 10 ? km.toFixed(1).replace(".", ",") : Math.round(km)} km`;
const SIDOR = KAT.enheter.filter((e) => e.egenSida);
const TAK = Math.max(3, Math.floor(SIDOR.length * 0.03));
const TYPER = {
  timmarHog: (e) => {
    if (!fullVecka(e)) return null;
    const h = veckoTimmar(e), a = andelUnder(h);
    return a >= 0.9 ? { v: a, m: `${e.namn} har ${timText(h)} ordinarie öppettimmar i en vanlig vecka. Det är fler än ${Math.round(a * 100)} procent av de ${talText(RIKET_TIDER.antal)} bibliotek i landet som vi har hela veckans tider för.` } : null;
  },
  timmarLag: (e) => {
    if (!fullVecka(e)) return null;
    const h = veckoTimmar(e), a = andelUnder(h);
    return a <= 0.1 ? { v: 1 - a, m: `Med ${timText(h)} öppettimmar i veckan hör ${e.namn} till de bibliotek som har kortast tider. Mittenbiblioteket i landet har ${timText(RIKET_TIDER.median)} timmar.` } : null;
  },
  sondagEnsam: (e) => {
    const k = KAT.kommuner.find((x) => x.slug === e.kommunSlug);
    // Påståendet kräver att söndagen är känd för alla bibliotek i kommunen.
    if (oppetHelg(e, "sun") !== true || k.enheter.length < 3 || k.enheter.some((x) => oppetHelg(x, "sun") === null)) return null;
    const andra = k.enheter.filter((x) => x !== e && oppetHelg(x, "sun") === true);
    return andra.length ? null : { v: k.enheter.length, m: `Av de ${k.enheter.length} biblioteken i ${k.namn} är det här det enda som håller öppet på söndagar.` };
  },
  tatortEnsam: (e) => {
    const t = tatortFor(e);
    if (!t || t.bef < 8000) return null;
    const i = (NARHET.kommuner[t.kod.slice(0, 4)] ?? []).find((x) => x.kod === t.kod);
    return i && i.bib.length === 1 ? { v: t.bef, m: `Det här är det enda biblioteket i KB:s databas som ligger i tätorten ${t.namn}, där SCB räknade ${talText(t.bef)} invånare.` } : null;
  },
  station: (e) => {
    const s = (narhetFor(e).hall ?? []).find((h) => h.typ === "tåg" || h.typ === "tunnelbana");
    return s && s.m <= 250 ? { v: 1000 - s.m, m: `${s.typ === "tåg" ? "Tågstationen" : "Tunnelbanestationen"} ${s.namn} ligger ungefär ${s.m} meter från biblioteket.` } : null;
  },
  ensligt: (e) => {
    const n = narmasteAndra(e);
    const ort = n?.enhet.ort ?? n?.enhet.kommun;
    return n && n.km >= 25 ? { v: n.km, m: `${narmastText(e) ?? "Närmaste andra bibliotek"} är ${n.enhet.namn}${ort && !n.enhet.namn.includes(ort) ? ` i ${ort}` : ""}, ${kmT(n.km)} bort fågelvägen.` } : null;
  },
  sent: (e) => {
    if (!fullVecka(e)) return null;
    const s = senast(e);
    if (s < 21 * 60) return null;
    const dagar = DAGAR.filter((d) => (iv(e, d) ?? []).some(([, b]) => b === s));
    const N = ["måndagar", "tisdagar", "onsdagar", "torsdagar", "fredagar", "lördagar", "söndagar"];
    return { v: s, m: `Biblioteket har öppet till ${klock(s)} på ${lista(dagar.map((d) => N[DAGAR.indexOf(d)]))}, senare än de flesta bibliotek i landet.` };
  },
};
const VALDA = new Map();
for (const [typ, f] of Object.entries(TYPER)) {
  const kand = SIDOR.map((e) => ({ e, k: f(e) })).filter((x) => x.k).sort((a, b) => b.k.v - a.k.v).slice(0, TAK);
  for (const { e, k } of kand) (VALDA.get(e.href) ?? VALDA.set(e.href, []).get(e.href)).push({ typ, ...k, rang: kand.findIndex((x) => x.e === e) / kand.length });
}
/** Högst två meningar för sidan: de där sidan ligger högst upp i sin typs topplista. */
const LAGE = new Set(["tatortEnsam", "station", "ensligt"]);
export const enhetMeningar = (e) => {
  const v = (VALDA.get(e.href) ?? []).sort((a, b) => a.rang - b.rang).slice(0, 2);
  return { tider: v.filter((x) => !LAGE.has(x.typ)).map((x) => x.m), lage: v.filter((x) => LAGE.has(x.typ)).map((x) => x.m) };
};
