// snödjupet.se (projektmapp "vinter"): all data och alla beräkningar på ett ställe, så att samma siffra
// alltid visas likadant på alla sidor. Data: data/vinter.json (SMHI + OSM) och data/platser.json (orter med sida).
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { idagStockholm, iso } from "@natverk/core/datum.js";
import { slug } from "@natverk/core/katalog.js";

export const IDAG = idagStockholm();
export const IDAG_ISO = iso(IDAG);

const las = (f) => {
  const p = resolve(process.cwd(), "data", f);
  if (!existsSync(p)) throw new Error(`data/${f} saknas – kör npm run data`);
  return JSON.parse(readFileSync(p, "utf8"));
};
const D = las("vinter.json");
const P = las("platser.json");

export const META = D.meta;
/** Senaste mätdag i datan (ändras bara när datan ändras). */
export const UPPDATERAD = D.meta.smhiSenaste ?? IDAG_ISO;
export const STATIONER = D.stationer;
// Två stationer med samma namn: den med kortast arkiv heter "X automatstation".
{
  const perNamn = new Map();
  for (const s of STATIONER) perNamn.set(s.namn, [...(perNamn.get(s.namn) ?? []), s]);
  for (const grupp of perNamn.values()) {
    if (grupp.length < 2) continue;
    grupp.sort((a, b) => (b.stat?.antalSasonger ?? 0) - (a.stat?.antalSasonger ?? 0));
    grupp.slice(1).forEach((s, i) => { s.namn = `${s.namn} automatstation${grupp.length > 2 ? ` ${i + 1}` : ""}`; });
  }
}
// Vinterns första snö räknas bara när stationen har mätt obrutet sedan hösten: första mätningen senast 1 oktober och inget
// uppehåll på mer än sju dygn fram till första snön (eller till i dag). Annars kan en lucka se ut som "första snön" –
// t.ex. en station vars serie börjar mitt i november med snö redan på marken. Då blir uppgiften "saknas".
export const SASONG_START = `${+UPPDATERAD.slice(5, 7) >= 8 ? UPPDATERAD.slice(0, 4) : +UPPDATERAD.slice(0, 4) - 1}-10-01`;
const LUCKA_MAX = 7;
for (const s of STATIONER) {
  if (!s.sasong || !s.serie?.length) continue;
  const slut = s.sasong.forstaSno ?? s.senaste?.datum ?? UPPDATERAD;
  const v = s.serie.filter(([d]) => d >= `${SASONG_START.slice(0, 4)}-08-01` && d <= slut);
  let obruten = v.length > 0 && v[0][0] <= SASONG_START;
  for (let i = 1; i < v.length && obruten; i++) if ((Date.parse(v[i][0]) - Date.parse(v[i - 1][0])) / 864e5 > LUCKA_MAX) obruten = false;
  if (!obruten) s.sasong = { ...s.sasong, forstaSno: null, okand: true };
}
/** Har vi en säker uppgift om vinterns första snö (eller att den inte kommit) för stationen? */
export const forstaKand = (s) => !!s.sasong && !s.sasong.okand;
export const LAN_KARTA = D.lanKarta ?? [];
const stationById = new Map(STATIONER.map((s) => [s.id, s]));
export const station = (id) => stationById.get(id);
/** Stationer med mätning de senaste tre dygnen. */
export const AKTUELLA = STATIONER.filter((s) => s.aktuell);
/** Stationer som mätte på senaste gemensamma mätdagen (UPPDATERAD). Alla antal, placeringar och "i morse"-uppgifter
 *  räknas på det här urvalet, så att talen aldrig blandar mätdagar. */
export const dagens = (s) => !!s.aktuell && s.senaste?.datum === UPPDATERAD;
export const DAGENS = AKTUELLA.filter(dagens);
export const MED_SNO = DAGENS.filter((s) => s.senaste.cm >= 1).sort((a, b) => b.senaste.cm - a.senaste.cm || a.namn.localeCompare(b.namn, "sv"));
export const MED_STAT = STATIONER.filter((s) => s.stat);
export const [P0, P1] = D.meta.statistikPeriod ?? [1996, 2026];

export const KOMMUNER = D.kommuner;
export const kommunBySlug = new Map(KOMMUNER.map((k) => [k.slug, k]));
export const kommunAvNamn = (namn) => KOMMUNER.find((k) => k.namn === namn);

// ---------------------------------------------------------------- orter med egen sida
// Sammanslagna orter (ägarens beslut 2026-12-11, src/data/sammanslagningar.json): ingen egen sida, i stället ett avsnitt
// med ankare på länssidan och 301 dit (skrivs vid bygget, se astro.config.mjs). Länkar går direkt till mål#ankare.
export const SAMMANSLAGNINGAR = JSON.parse(readFileSync(resolve(process.cwd(), "src", "data", "sammanslagningar.json"), "utf8"));
const MAL = new Map(SAMMANSLAGNINGAR.map((x) => [x.fran.replace(/^\/|\/$/g, ""), x.till]));
const ALLA_PLATSER = P.platser.map((p) => ({ ...p, s: station(p.stationId) })).filter((p) => p.s);
export const SAMMANSLAGNA = ALLA_PLATSER.filter((p) => MAL.has(p.slug)).map((p) => ({ ...p, till: MAL.get(p.slug), ankare: MAL.get(p.slug).split("#")[1] }));
export const PLATSER = ALLA_PLATSER.filter((p) => !MAL.has(p.slug));
const sammanByStation = new Map(SAMMANSLAGNA.map((p) => [p.stationId, p]));
export const UTAN_STATION = P.utanStation ?? [];
export const AUTOCOMPLETE_DATUM = "2026-12-09";
const platsByStation = new Map(PLATSER.map((p) => [p.stationId, p]));
/** Sidan (om någon) som visar den här stationen. */
export const platsFor = (s) => platsByStation.get(s.id) ?? null;
export const platsHref = (s) => { const p = platsFor(s); return p ? `/${p.slug}/` : sammanByStation.get(s.id)?.till ?? null; };

export const LAN = [...new Set(KOMMUNER.map((k) => k.lan).filter(Boolean))].sort((a, b) => a.localeCompare(b, "sv")).map((namn) => {
  const kort = namn.replace(/\s+län$/i, "").replace(/s$/, "");
  return {
    namn, kortnamn: kort, slug: slug(kort),
    kommuner: KOMMUNER.filter((k) => k.lan === namn),
    stationer: STATIONER.filter((s) => s.lan === namn),
  };
});
export const lanAv = (namn) => LAN.find((l) => l.namn === namn);
export const lanHref = (namn) => { const l = lanAv(namn); return l ? `/lan/${l.slug}/` : "/"; };

// ---------------------------------------------------------------- text
export const MANADER = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];
export const MAN_KORT = ["jan", "feb", "mar", "apr", "maj", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
export const stor = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** "2026-11-22" → "22 november 2026" (utan år om utanAr). */
export const datumText = (s, utanAr = false) => (s ? `${+s.slice(8, 10)} ${MANADER[+s.slice(5, 7) - 1]}${utanAr ? "" : " " + s.slice(0, 4)}` : "–");
export const datumKort = (s) => (s ? `${+s.slice(8, 10)} ${MAN_KORT[+s.slice(5, 7) - 1]}` : "–");
/** Säsongsdag (1 aug = 0) → "14 november". */
export const sasongsdagText = (d) => {
  if (d == null) return "–";
  const t = new Date(Date.UTC(2001, 7, 1) + Math.round(d) * 864e5);
  return `${t.getUTCDate()} ${MANADER[t.getUTCMonth()]}`;
};
export const sasongsdag = (isoDatum) => {
  const [y, m, d] = isoDatum.split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(m >= 8 ? y : y - 1, 7, 1)) / 864e5);
};
export const cm = (v) => (v == null ? "–" : `${v.toLocaleString("sv-SE")} cm`);
export const km = (v) => `${Number(v).toLocaleString("sv-SE", { maximumFractionDigits: 1 })} km`;
export const tal = (v) => Number(v).toLocaleString("sv-SE");
export const st = (n, sing, plur) => `${tal(n)} ${n === 1 ? sing : plur}`;
export function lista(a) {
  if (a.length <= 1) return a.join("");
  return `${a.slice(0, -1).join(", ")} och ${a.at(-1)}`;
}
/** Säsongsetikett: 2025 → "2025/26". */
export const sasongText = (s) => `${s}/${String((s + 1) % 100).padStart(2, "0")}`;
// Öar och halvöar tar "på" (på Ekerö, på Hammarö, på Tjörn), liksom fjäll och berg med skidbackar.
export const iOrt = (namn) => `${/^(Gotland|Öland|Ekerö|Hammarö|Tjörn|Orust|Öckerö|Värmdö|Lidingö|Holmön|Visingsö|Kungsberget|Gesundaberget|Romme Alpin)$/.test(namn) || /(berget|fjället|toppen)$/.test(namn) ? "på" : "i"} ${namn}`;
export const procent = (v) => `${v} %`;
const median = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); const h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
export const medel = (a) => (a.length ? a.reduce((t, x) => t + x, 0) / a.length : null);
export { median };

/** Avstånd i km mellan två punkter. */
export function avstandKm(a, b) {
  const r = Math.PI / 180, dLa = (b.lat - a.lat) * r, dLo = (b.lon - a.lon) * r;
  const x = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
}
export const narmasteStationer = (p, n = 5, filter = (s) => s.aktuell) => STATIONER.filter(filter)
  .map((s) => ({ s, km: avstandKm(p, s) })).sort((a, b) => a.km - b.km).slice(0, n);

// ---------------------------------------------------------------- dagens läge mot det normala
const [MAN_NU, DAG_NU] = [+UPPDATERAD.slice(5, 7) - 1, +UPPDATERAD.slice(8, 10)];
export const MANAD_NU = MAN_NU;
/** Halvmånad för senaste mätdag: 0 = 1–15 jan, 1 = 16–31 jan … */
export const HALV_NU = MAN_NU * 2 + (DAG_NU > 15 ? 1 : 0);
export const halvText = (h) => `${h % 2 ? "16" : "1"}–${h % 2 ? [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][h >> 1] : 15} ${MANADER[h >> 1]}`;
export const JULTID = MAN_NU === 10 || MAN_NU === 11;
export const JULAR = MAN_NU === 0 ? +UPPDATERAD.slice(0, 4) - 1 : +UPPDATERAD.slice(0, 4);
/** En "normal" kräver minst så här många fullständigt mätta vintrar; kortare serier ger skenstatistik. */
export const MIN_VINTRAR_NORMAL = 10;
export const langSerie = (s) => (s?.stat?.antalSasonger ?? 0) >= MIN_VINTRAR_NORMAL;
/** Normalt snödjup (median alla dagar) och andel dagar med snö för den här tiden på vintern. Bara för långa serier. */
export const normalNu = (s) => (langSerie(s) ? s.stat?.halvmanad?.[HALV_NU] ?? null : null);
/** Varifrån normalvärdena för stationen kommer: stationen själv om serien är lång, annars närmaste station med lång
 *  serie (se nedan). null om ingen finns. */
const NORMAL_KALLA = new Map();
export function normalKalla(s) {
  if (langSerie(s)) return { s, km: 0, egen: true };
  if (NORMAL_KALLA.has(s.id)) return NORMAL_KALLA.get(s.id);
  // Först inom 40 km och 200 m höjdskillnad; finns ingen sådan, inom 70 km och 250 m (avståndet står alltid på sidan).
  const kand = STATIONER.filter((x) => x.id !== s.id && langSerie(x) && x.stat.halvmanad)
    .map((x) => ({ s: x, km: avstandKm(s, x), dh: Math.abs((x.hojd ?? 0) - (s.hojd ?? 0)), egen: false })).sort((a, b) => a.km - b.km);
  const r = kand.find((x) => x.km <= 40 && x.dh <= 200) ?? kand.find((x) => x.km <= 70 && x.dh <= 250) ?? null;
  NORMAL_KALLA.set(s.id, r);
  return r;
}
/** Avvikelse i cm mot det normala för perioden (null om något saknas). */
export const avvikelse = (s) => { const n = normalNu(s); return s.aktuell && n ? s.senaste.cm - n.medianCm : null; };
/** Värde n dagar före senaste mätningen (ur serien). */
export function vardeFore(s, dagar) {
  if (!s.senaste) return null;
  const t = new Date(Date.parse(s.senaste.datum) - dagar * 864e5).toISOString().slice(0, 10);
  return s.serie.find(([d]) => d === t)?.[1] ?? null;
}
/** Rang (1 = mest snö) bland stationer i gruppen som mätte på senaste mätdagen. */
export function rang(s, grupp) {
  const a = grupp.filter(dagens).sort((x, y) => y.senaste.cm - x.senaste.cm);
  const i = a.findIndex((x) => x.id === s.id);
  // Ingen placering för barmark: alla stationer utan snö delar då sista platsen och siffran säger inget.
  if (i < 0 || !(s.senaste.cm >= 1)) return null;
  return { plats: a.filter((x) => x.senaste.cm > s.senaste.cm).length + 1, av: a.length };
}
/** Placering för ett statistikmått bland alla stationer med statistik (1 = högst). */
export function statRang(s, f, stigande = false) {
  const a = MED_STAT.map((x) => ({ x, v: f(x) })).filter((o) => o.v != null);
  const v = f(s);
  if (v == null) return null;
  return { plats: a.filter((o) => (stigande ? o.v < v : o.v > v)).length + 1, av: a.length };
}

// ---------------------------------------------------------------- källor
export const KALLA_SMHI = "SMHI:s öppna meteorologiska observationer (CC BY 4.0), bearbetade av snödjupet.se";
export const KALLA_OSM = "© OpenStreetMap-bidragsgivare (ODbL)";
export const OSM_DATUM = D.meta.osmDatum ?? null;

// ---------------------------------------------------------------- skidorter (OSM-anläggningar med lift)
export const SKIDORTER = KOMMUNER.flatMap((k) => k.anlaggningar.filter((a) => a.liftar > 0 && a.lat).map((a) => {
  const n = narmasteStationer(a, 1, (s) => s.aktuell)[0];
  return { ...a, kommun: k.namn, kommunSlug: k.slug, lan: k.lan, s: n?.s ?? null, kmStation: n ? Math.round(n.km) : null };
})).sort((a, b) => b.liftar - a.liftar || a.namn.localeCompare(b.namn, "sv"));

// ---------------------------------------------------------------- vit jul: ett enda urval för alla medianer
/** Stationer med minst så här många mätta julaftnar räknas i alla vit jul-medianer (län, landet, /vit-jul/). */
export const VIT_JUL_MIN = 15;
export const vitJulUrval = (grupp) => grupp.filter((s) => s.stat?.vitJul?.ar >= VIT_JUL_MIN);
export const vitJulMedian = (grupp) => { const v = vitJulUrval(grupp).map((s) => s.stat.vitJul.andel); return v.length ? Math.round(median(v)) : null; };
const VJ_LAN = new Map(LAN.map((l) => [l.namn, vitJulMedian(l.stationer)]));
/** Vit jul-median för ett län (samma tal på /vit-jul/, länssidan och ortssidorna). */
export const vitJulLan = (lanNamn) => VJ_LAN.get(lanNamn) ?? null;
export const VIT_JUL_RIKET = vitJulMedian(STATIONER);

/** Kortar en metabeskrivning till högst max tecken: vid en meningsgräns om det går (minst 110 tecken kvar),
 *  annars vid ett ordmellanrum. Kapar aldrig mitt i ett ord. */
export function kapa(t, max = 158) {
  if (t.length <= max) return t;
  const b = t.slice(0, max + 1);
  const m = b.lastIndexOf(". ");
  if (m >= 110) return b.slice(0, m + 1);
  const o = b.slice(0, max - 1).lastIndexOf(" ");
  return b.slice(0, o).replace(/[\s,;:–-]+$/, "") + "…";
}
