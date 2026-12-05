// Läser butiksregistret (data/butiker.json, byggt av scripts/run-nightly.mjs) och kompletterar varje butik med det
// kedjornas egna listor har utöver registret (om Myrorna-butiken tar emot möbler). Allt räknas vid bygget.
// E-postadresser visas aldrig (samma beslut som i scripts/merge.mjs: många tillhör privatpersoner).
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { slug } from "@natverk/core/katalog.js";
import { KEDJA, KEDJOR, KALLNAMN } from "./fakta/kedjor.js";
import { valjStader, hemAdress, deladeWebbar, kandaTider } from "./urval.js";

// Bygget körs från sajtens mapp (npm -w), testerna från natverk-roten.
function hitta(rel) {
  for (const bas of [process.cwd(), resolve(process.cwd(), "sites/loppisar")]) {
    const p = resolve(bas, rel);
    if (existsSync(p)) return p;
  }
  return null;
}
const las = (rel, std) => { const p = hitta(rel); return p ? JSON.parse(readFileSync(p, "utf8")) : std; };

const RA = las("data/butiker.json", []).filter((e) => e.namn && e.kommun);
const RAKEDJA = {};
for (const k of ["myrorna", "erikshjalpen", "pmu", "rodakorset", "stadsmissionen", "helamanniskan", "humanbridge", "emmaus"]) {
  RAKEDJA[k] = new Map((las(`data/raw/chain-${k}.json`, { stores: [] }).stores ?? []).map((s) => [String(s.source_id), s]));
}

const MANAD = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];
export const datumText = (iso) => { if (!iso) return null; const [y, m, d] = iso.split("-").map(Number); return `${d} ${MANAD[m - 1]} ${y}`; };

const DELADE = deladeWebbar(RA);
// Den fria texten visas bara när den säger mer än tabellen (t.ex. "jämna veckor", "första lördagen"): rensad från
// dagnamn, klockslag och "stängt" ska något ord finnas kvar.
// Texten måste också innehålla ett klockslag – annars är det t.ex. en adress som hamnat i fel fält.
const DAGORD = /(?<!\p{L})(måndag|tisdag|onsdag|torsdag|fredag|lördag|söndag|vardagar|helg(er)?|dagar|mån|tis|ons|tors?|fre|lör|sön|stängt|kl|och|öppet|alla)(ar|s)?(?!\p{L})/giu;
export const sagerMer = (t) => !!t && /\d{1,2}([.:]\d{2})?\s*[-–]\s*\d{1,2}/.test(t)
  && /\p{L}{2,}/u.test(t.toLowerCase().replace(DAGORD, " ").replace(/[\d.:–\-,;/()]+/g, " "));
// Fria tidstexter från kedjornas listor visas under tidtabellen – de kan säga sådant som tabellen inte kan
// ("jämna veckor", "kl 10–13 sista lördagen"). Röda Korsets och Erikshjälpens text är bara tabellen i ord.
const FRI_TEXT = new Set(["pmu", "myrorna", "helamanniskan", "humanbridge", "emmaus", "stadsmissionen"]);

const kommunSlug = new Map();
{
  const anvand = new Set();
  for (const namn of [...new Set(RA.map((e) => e.kommun))].sort((a, b) => a.localeCompare(b, "sv"))) {
    let s = slug(namn);
    if (anvand.has(s)) s = `${s}-${slug(RA.find((e) => e.kommun === namn).lan.replace(/s? län$/, ""))}`;
    anvand.add(s);
    kommunSlug.set(namn, s);
  }
}

export const STADER = valjStader(RA);
const stadSet = new Set(STADER);

export const BUTIKER = RA.map((e) => {
  const kedja = KEDJA[e.kedja] ?? null;
  const tidKalla = e.kvalitet?.oppettider;
  const kalla = (e.kallor ?? []).find((x) => x.kalla === tidKalla) ?? (e.kallor ?? []).find((x) => x.kalla !== "osm") ?? e.kallor?.[0] ?? null;
  const ra = (e.kallor ?? []).map((x) => RAKEDJA[x.kalla]?.get(String(x.id))).find(Boolean) ?? null;
  const ks = kommunSlug.get(e.kommun);
  const b = {
    ...e,
    kedjaInfo: kedja,
    kommunSlug: ks,
    stadSlug: stadSet.has(e.kommun) ? ks : null,
    tider: kandaTider(e),
    egenWebb: e.webb && /^https?:\/\//.test(e.webb) && !DELADE.has(e.webb) ? e.webb : null,
    mobler: typeof ra?.tar_emot_mobler === "boolean" ? ra.tar_emot_mobler : null,
    friTid: kalla && FRI_TEXT.has(kalla.kalla) && sagerMer(e.oppettider_text) ? e.oppettider_text : null,
    kalla: kalla ? { namn: KALLNAMN[kalla.kalla] ?? kalla.kalla, url: kalla.kalla === "osm" ? null : kalla.url, hamtad: kalla.hamtad, osm: kalla.kalla === "osm" } : null,
  };
  b.href = hemAdress(b, { kedja, stadSlug: b.stadSlug });
  return b;
});

/** Senaste hämtningsdatum i registret (visas som "uppgifterna hämtade"). */
export const HAMTAD = BUTIKER.flatMap((e) => (e.kallor ?? []).map((k) => k.hamtad)).filter(Boolean).sort().at(-1) ?? null;

export const svSort = (a, b) => a.localeCompare(b, "sv");
const ortNamn = (e) => e.ort || e.kommun;

/** Kommuner med sina butiker, A–Ö. */
export const KOMMUNER = [...kommunSlug].map(([namn, s]) => ({
  namn, slug: s, lan: BUTIKER.find((e) => e.kommun === namn).lan,
  butiker: BUTIKER.filter((e) => e.kommun === namn).sort((a, b) => svSort(a.namn, b.namn)),
  guide: stadSet.has(namn),
})).sort((a, b) => svSort(a.namn, b.namn));

/** Butikerna i en kedja grupperade per län och ort: [{ lan, orter: [{ ort, slug, butiker }] }]. */
export function perLanOchOrt(butiker, prefix = "") {
  const lan = new Map();
  for (const e of butiker) {
    if (!lan.has(e.lan)) lan.set(e.lan, new Map());
    const o = lan.get(e.lan);
    const namn = ortNamn(e);
    if (!o.has(namn)) o.set(namn, []);
    o.get(namn).push(e);
  }
  const anvand = new Set();
  const unik = (s, l) => { const u = anvand.has(s) ? `${s}-${slug(l)}` : s; anvand.add(u); return u; };
  return [...lan].sort((a, b) => svSort(a[0], b[0])).map(([l, o]) => ({
    lan: l, slug: `${prefix}lan-${slug(l)}`,
    orter: [...o].sort((a, b) => svSort(a[0], b[0])).map(([ort, B]) => ({ ort, slug: unik(`${prefix}ort-${slug(ort)}`, l), butiker: B.sort((a, b) => svSort(a.namn, b.namn)) })),
  }));
}

export const kedjansButiker = (k) => BUTIKER.filter((e) => e.kedja === k.nyckel);
export const KEDJOR_MED_BUTIKER = KEDJOR.map((k) => ({ ...k, butiker: kedjansButiker(k) })).filter((k) => k.butiker.length);
export const kommun = (namn) => KOMMUNER.find((k) => k.namn === namn);
