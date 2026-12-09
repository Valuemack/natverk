// Prisdata: TLV:s referenspriser (2026 och från 15 jan 2027) och Tandpriskollens kommunstatistik
// (lägsta/median/högsta pris per kommun, december 2024). Allt räknas vid bygget.
import REF26 from "../data/referenspriser-2026.json";
import REF27 from "../data/referenspriser-2027.json";
import KP from "../data/kommunpriser.json";

export const REF_AR = 2026;
export const REF_NASTA = "15 januari 2027";
export const KP_PERIOD = "december 2024";
export const KALLA_REF = "Källa: TLV, referenspriser i allmäntandvård (HSLF-FS), gäller från 1 januari 2026 respektive 15 januari 2027.";
export const KALLA_KP = "Källa: TLV, Tandpriskollen – mottagningarnas medianpriser per kommun i december 2024 (bilaga till TLV:s pressmeddelande 18 februari 2025).";
export const TANDPRISKOLLEN = "https://www.tandpriskollen.se/";

const r26 = new Map(REF26.map((r) => [r.nr, r]));
const r27 = new Map(REF27.map((r) => [r.nr, r]));
/** Referenspris för en åtgärd: { nr, namn, allman, specialist, nasta (2027), andring (%) }. */
export function ref(nr) {
  const a = r26.get(nr), b = r27.get(nr);
  if (!a && !b) return null;
  const allman = a?.allman ?? null, nasta = b?.allman ?? null;
  return {
    nr, namn: (a ?? b).namn, allman, specialist: a?.specialist ?? null, tandteknik: a?.tandteknik ?? null, nasta, nastaSpecialist: b?.specialist ?? null,
    andring: allman && nasta ? Math.round(((nasta - allman) / allman) * 1000) / 10 : null,
    ny: !a, utgar: !b,
  };
}
export const allaRef = () => [...new Set([...r26.keys(), ...r27.keys()])].sort().map(ref);

export const GRUPPER = [
  { fran: 100, till: 199, namn: "Undersökning, utredning och röntgen" },
  { fran: 200, till: 299, namn: "Förebyggande åtgärder" },
  { fran: 300, till: 399, namn: "Sjukdomsbehandlande åtgärder" },
  { fran: 400, till: 499, namn: "Kirurgi och implantat (operation)" },
  { fran: 500, till: 599, namn: "Rotbehandling" },
  { fran: 600, till: 699, namn: "Bettfysiologi" },
  { fran: 700, till: 799, namn: "Fyllningar (reparativa åtgärder)" },
  { fran: 800, till: 899, namn: "Protetik: kronor, broar, proteser och implantatkronor" },
  { fran: 900, till: 999, namn: "Tandreglering och utbytesåtgärder" },
];

// De fyra åtgärder som TLV redovisar per kommun.
export const KOMMUNATGARDER = [
  { nr: "101", kort: "Undersökning", namn: "Basundersökning hos tandläkare", guide: "/priser/undersokning/" },
  { nr: "705", kort: "Fyllning", namn: "Fyllning, två ytor på kindtand", guide: "/priser/fyllning/" },
  { nr: "503", kort: "Rotfyllning", namn: "Rotfyllning, tre rotkanaler", guide: "/priser/rotfyllning/" },
  { nr: "800", kort: "Krona", namn: "Tandstödd krona", guide: "/priser/krona/" },
];

const median = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2); };
export const KOMMUNER_MED_PRIS = Object.keys(KP.kommuner).length;

/** Riksmedian (median av kommunernas medianpriser) per åtgärd. */
export const RIKS = Object.fromEntries(KOMMUNATGARDER.map(({ nr }) => [nr, median(Object.values(KP.kommuner).map((k) => k.atgarder[nr]?.median).filter(Boolean))]));

// Prisindex: kommunens medianpris i förhållande till riksmedianen, snitt över de fyra åtgärderna (100 = riksmedian).
const index = (k) => {
  const v = KOMMUNATGARDER.map(({ nr }) => k.atgarder[nr]?.median / RIKS[nr]).filter((x) => x > 0);
  return v.length >= 2 ? Math.round((v.reduce((s, x) => s + x, 0) / v.length) * 1000) / 10 : null;
};
export const KOMMUNPRIS = Object.fromEntries(Object.entries(KP.kommuner).map(([namn, k]) => [namn, { namn, lan: k.lan, atgarder: k.atgarder, index: index(k) }]));

// Rangordning per åtgärd och för index (1 = billigast).
const rangLista = (f) => Object.values(KOMMUNPRIS).filter((k) => f(k) != null).sort((a, b) => f(a) - f(b) || a.namn.localeCompare(b.namn, "sv"));
export const RANG_INDEX = rangLista((k) => k.index);
export const RANG = Object.fromEntries(KOMMUNATGARDER.map(({ nr }) => [nr, rangLista((k) => k.atgarder[nr]?.median)]));
const plats = (lista, namn) => { const i = lista.findIndex((k) => k.namn === namn); return i < 0 ? null : i + 1; };

/** Allt om priserna i en kommun, eller null om TLV saknar uppgifter. */
export function kommunPris(namn) {
  const k = KOMMUNPRIS[namn];
  if (!k) return null;
  return {
    ...k,
    plats: plats(RANG_INDEX, namn),
    antal: RANG_INDEX.length,
    rad: KOMMUNATGARDER.map((a) => ({ ...a, ...k.atgarder[a.nr], riks: RIKS[a.nr], ref: ref(a.nr), plats: plats(RANG[a.nr], namn), antal: RANG[a.nr].length })).filter((r) => r.median),
  };
}

export const kr = (n) => (n == null ? "–" : `${Math.round(n).toLocaleString("sv-SE").replace(/[\s ]/g, " ")} kr`);
export const tal = (n) => Math.round(n).toLocaleString("sv-SE").replace(/[\s ]/g, " ");
export const procent = (n) => `${n > 0 ? "+" : ""}${String(n).replace(".", ",")} %`;
export const indexText = (i) => (i == null ? "–" : i < 100 ? `${String(Math.round((100 - i) * 10) / 10).replace(".", ",")} % under riksmedianen` : i > 100 ? `${String(Math.round((i - 100) * 10) / 10).replace(".", ",")} % över riksmedianen` : "i nivå med riksmedianen");

export { STOD, atbBelopp, hksErsattning, beraknaKostnad, steKod } from "./stod.js";

// Län: TLV:s länsnamn → visningsnamn och URL. Gotland (en kommun) får ingen egen sida.
const LANNAMN = {
  "Stockholm": "Stockholms län", "Uppsala": "Uppsala län", "Södermanland": "Södermanlands län", "Östergötland": "Östergötlands län",
  "Jönköping": "Jönköpings län", "Kronoberg": "Kronobergs län", "Kalmar": "Kalmar län", "Gotland": "Gotlands län", "Blekinge": "Blekinge län",
  "Skåne": "Skåne län", "Halland": "Hallands län", "Västra Götaland": "Västra Götalands län", "Värmland": "Värmlands län", "Örebro": "Örebro län",
  "Västmanland": "Västmanlands län", "Dalarna": "Dalarnas län", "Gävleborg": "Gävleborgs län", "Västernorrland": "Västernorrlands län",
  "Jämtland": "Jämtlands län", "Västerbotten": "Västerbottens län", "Norrbotten": "Norrbottens län",
};
export const slug = (s) => s.toLowerCase().replace(/[åä]/g, "a").replace(/ö/g, "o").replace(/é/g, "e").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const LAN = Object.entries(LANNAMN).map(([kort, namn]) => {
  const kommuner = Object.values(KOMMUNPRIS).filter((k) => k.lan === kort).sort((a, b) => a.namn.localeCompare(b.namn, "sv"));
  const med = Object.fromEntries(KOMMUNATGARDER.map(({ nr }) => {
    const v = kommuner.map((k) => k.atgarder[nr]?.median).filter(Boolean);
    return [nr, v.length ? median(v) : null];
  }));
  return { kort, namn, slug: slug(kort), href: kommuner.length > 1 ? `/lan/${slug(kort)}/` : null, kommuner, median: med };
}).filter((l) => l.kommuner.length);
export const lanFor = (kort) => LAN.find((l) => l.kort === kort);
/** Länk till kommunens avsnitt på länssidan (eller till rikstabellen för Gotland). */
export const kommunHref = (k) => { const l = lanFor(k.lan); return l?.href ? `${l.href}#${slug(k.namn)}` : `/billigast-tandlakare/#${slug(k.namn)}`; };
export { median };
