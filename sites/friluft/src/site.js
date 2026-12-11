// vindskydden.se (mapp sites/friluft): vindskydd i Sverige. Raststugor, kåtor, grillplatser, leder och
// naturreservat är stödjande. All data byggs av scripts/10-build.mjs till data/friluft.json (OSM + Naturvårdsregistret).
// Vilka sidor som byggs styrs av sökdata (seo/efterfragan.json) och trösklar – se seo/sokord.md.
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { idagStockholm, iso } from "@natverk/core/datum.js";
import { kmText, slug } from "@natverk/core/katalog.js";

export const IDAG = idagStockholm();

const las = (f, std) => { const p = resolve(process.cwd(), f); return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : std; };
const D = las(process.env.DATAFIL ?? "data/friluft.json", { objekt: [], reservat: [], kommuner: [], lan: [], leder: [], ledAlla: [], meta: {} });
const KARTOR = las("data/kartor.json", { lan: {}, kommun: {} });
const EFTER = las("seo/efterfragan.json", {});
if (!D.objekt.length) console.warn("[vindskydden] Ingen data i data/friluft.json");
export const META = D.meta;
// "Uppdaterad" på sidorna = datum för senaste datauttaget, inte byggdagen (inga tomma färskhetsdatum).
export const UPPDATERAD = [META.osm_datum, META.nvr_datum].filter(Boolean).sort().at(-1) ?? iso(IDAG);

export const SITE = {
  tema: "friluft",
  namn: "Vindskydden",
  visningsnamn: "vindskydden.se",
  url: "https://vindskydden.se",
  tagline: "Vindskydd i hela Sverige",
  tjanstText: "Oberoende tjänst · kartdata från OpenStreetMap och Naturvårdsregistret",
  beskrivning: "Hitta vindskydd nära dig: karta över vindskydd i hela Sverige med eldstad, närmaste sjö, parkering, hållplats och vandringsled.",
  organisation: "vindskydden.se",
  kontakt: "info@vindskydden.se",
  ansvar: "Oberoende tjänst utan koppling till Naturvårdsverket, länsstyrelserna eller kommunerna.",
  farg: "#2f4a2c",
  kallor: ["© OpenStreetMap-bidragsgivare (ODbL)", "Naturvårdsverket, Naturvårdsregistret (CC0)"],
  meny: [
    { namn: "Karta", href: "/#karta" },
    { namn: "Län", href: "/#lan" },
    { namn: "Leder", href: "/#leder" },
    { namn: "Vid sjö", href: "/vindskydd-vid-sjo/" },
    { namn: "Med eldstad", href: "/vindskydd-med-eldstad/" },
    { namn: "Sova i vindskydd", href: "/sova-i-vindskydd/" },
    { namn: "Elda", href: "/elda-vid-vindskydd/" },
  ],
  sidfot: [
    { namn: "Om vindskydden.se", href: "/om/" },
    { namn: "Källor och metod", href: "/om/#kallor" },
    { namn: "Kontakt", href: "/om/#kontakt" },
    { namn: "Integritet och cookies", href: "/integritet/" },
  ],
};
export const CTA = { huvud: { text: "Vindskydd nära mig", geo: "/data/narmaste.json" } };

// ---------- text
export const tal = (n) => Number(n).toLocaleString("sv-SE");
export const st = (n, sing, plur) => `${tal(n)} ${n === 1 ? sing : plur}`;
export const lista = (a) => (a.length <= 1 ? a.join("") : `${a.slice(0, -1).join(", ")} och ${a.at(-1)}`);
export const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
export const mText = (m) => (m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : kmText(m / 1000));
export const versal = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
export const ha = (x) => (x == null ? null : x >= 100 ? tal(Math.round(x)) : x.toLocaleString("sv-SE", { maximumFractionDigits: 1 }));
export const kmTal = (km) => km.toLocaleString("sv-SE", { maximumFractionDigits: km < 10 ? 1 : 0 });
/** Stabil variant per sida (samma sida får alltid samma formulering). */
export const variant = (nyckel, n) => { let h = 0; for (const c of String(nyckel)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % n; };
export const ATTR_OSM = "© OpenStreetMap-bidragsgivare (ODbL)";
export const KALLA_OSM = `Källa: OpenStreetMap (${ATTR_OSM}), kartdata från ${META.osm_datum ?? "–"}.`;
export const KALLA_NVR = `Källa: Naturvårdsverket, Naturvårdsregistret (CC0), hämtat ${META.nvr_datum ?? "–"}.`;
const MANAD = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];
/** "2026-11-19" -> "19 november 2026" */
export const datumText = (d) => { const m = String(d ?? "").match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${Number(m[3])} ${MANAD[Number(m[2]) - 1]} ${m[1]}` : "–"; };

// ---------- typer
export const UNDERTYP = {
  lean_to: "vindskydd", weather_shelter: "väderskydd", shelter: "vindskydd", rock_shelter: "klippskydd",
  basic_hut: "raststuga", picnic_shelter: "grillkåta", wilderness_hut: "obemannad stuga", alpine_hut: "fjällstuga",
  firepit: "eldstad", bbq: "grill", hut: "stuga", wildlife_hide: "fågeltorn/gömsle",
};
export const typNamn = (o) => UNDERTYP[o.undertyp] ?? (o.typ === "grillplats" ? "grillplats" : o.typ === "stuga" ? "raststuga" : "vindskydd");

// ---------- data
export const OBJEKT = D.objekt.filter((o) => o.typ !== "rastplats");
// Städa namn från kartdatan: koordinater i namnet, interna koder (t.ex. "DANO63") och engelska "shelter".
for (const o of OBJEKT) {
  let n = o.namn.replace(/\s*LAT:.*$/i, "").replace(/\s*\((open shelter|windshelter[^)]*)\)/i, "").trim();
  const kod = n.match(/^([A-ZÅÄÖ]{3,}\s?\d+)(?![\d])\s*[-–]?\s*(.*)$/);
  if (kod) {
    const plats = kod[2] || (o.vatten ? `vid ${o.vatten.namn}` : o.ort ? `${o.ort.m < 1500 ? "i" : "nära"} ${o.ort.namn}` : "");
    n = `${o.typ === "stuga" ? "Raststuga" : "Vindskydd"} ${plats} (${kod[1]})`.replace(/\s+/g, " ");
    if (!kod[2]) o.namngiven = false;
  }
  n = n.replace(/^Offene Schutzhütte am (.+)$/i, "Vindskydd vid $1").replace(/\(round hut\)/i, "(rund stuga)").replace(/\s+hut$/i, o.typ === "stuga" ? " stuga" : " vindskydd")
    .replace(/\s*(wind ?shelter|shelter)\s+East\b/gi, " vindskydd öst").replace(/\s*(wind ?shelter|shelter)\s+West\b/gi, " vindskydd väst")
    .replace(/\s*(wind ?shelter|shelter)\b/gi, " vindskydd").replace(/'s vindskydd/, "s vindskydd").replace(/^Fishing vindskydd$/i, "Fiskeskydd").replace(/^vindskydd /, "Vindskydd ").replace(/\s+/g, " ").trim();
  o.namn = svLed(n);
  for (const l of o.leder ?? []) l.namn = svLed(l.namn);
}
for (const l of D.ledAlla ?? []) l.namn = svLed(l.namn);
function svLed(s) { return s.replace(/High Coast Trail - Excursions/g, "Höga Kustenleden, utflyktsslingor"); }
export const VS = OBJEKT.filter((o) => o.typ === "vindskydd");
export const STUGOR = OBJEKT.filter((o) => o.typ === "stuga" && o.undertyp !== "wildlife_hide");
export const GRILL = OBJEKT.filter((o) => o.typ === "grillplats");
// Vindskydd vars närmaste hållplats är en tågstation inom 2 km. Rastplatser och hållplatser på museibanor utan
// reguljär trafik räknas inte (Pershyttan: Nora Bergslags Veteran-Jernväg; Munkedals hamn: Munkedals Jernväg).
// Datan har bara den NÄRMASTE hållplatsen, så ett vindskydd med en busshållplats närmare än stationen räknas inte.
// Ledlängd enligt huvudmannen, när den skiljer sig från summan av relationerna i kartdatan (granskad 2026-12-11).
export const LED_HUVUDMAN = { sormlandsleden: { km: "cirka 1 000", kalla: "sormlandsleden.se", url: "https://www.sormlandsleden.se/" } };
export const MUSEIBANA = new Set(["Pershyttan", "Munkedals hamn"]);
export const narTag = (o) => o.hallplats?.slag === "tåg" && o.hallplats.m <= 2000 && !/rastplats/i.test(o.hallplats.namn ?? "") && !MUSEIBANA.has(o.hallplats.namn);
export const SKYDD = [...VS, ...STUGOR]; // det som får kort (vindskydd + raststugor/kåtor)
// Kortets rubrik (H3): samma namn två gånger i ett län skiljs åt med ortens eller vattnets namn, annars väderstreck,
// så att en sida aldrig har två likadana H3. Tillägget hålls kort (ett namn eller ett ord) så att rubrikerna inte blir
// mallmeningar. Namn som inte är skrivna med latinska bokstäver (t.ex. ryska) får svensk rubrik.
for (const o of SKYDD) o.rubrik = /[\u0400-\u04FF]/.test(o.namn) ? `${o.typ === "stuga" ? "Stuga" : "Vindskydd"} ${o.ort ? `nära ${o.ort.namn}` : o.vatten ? `vid ${o.vatten.namn}` : ""}`.trim() : o.namn;
{
  const grupp = new Map(); for (const o of SKYDD) { const k = `${o.lan}\u0000${o.rubrik.toLowerCase()}`; grupp.set(k, [...(grupp.get(k) ?? []), o]); }
  const ingar = (o, s) => o.rubrik.toLowerCase().includes(String(s).toLowerCase());
  const STRECK = ["norra", "nordöstra", "östra", "sydöstra", "södra", "sydvästra", "västra", "nordvästra"];
  for (const lista of grupp.values()) if (lista.length > 1) {
    const till = new Map(lista.map((o) => [o, null]));
    const etikett = (o) => `${o.rubrik}|${till.get(o) ?? ""}`;
    const dubbla = () => { const r = new Map(); for (const o of lista) r.set(etikett(o), [...(r.get(etikett(o)) ?? []), o]); return [...r.values()].filter((v) => v.length > 1); };
    for (const f of [(o) => (o.ort && !ingar(o, o.ort.namn) ? o.ort.namn : null), (o) => (o.vatten && !ingar(o, o.vatten.namn) ? o.vatten.namn : null)]) {
      const d = dubbla(); if (!d.length) break;
      // Byt bara tillägget om det faktiskt skiljer platserna åt.
      for (const grp of d) { const ny = grp.map(f); if (new Set(ny).size > 1) grp.forEach((o, k) => { if (ny[k]) till.set(o, ny[k]); }); }
    }
    // Kvar: väderstreck från gruppens mittpunkt (en plats per streck), annars ordningstal från norr.
    for (const grp of dubbla()) {
      const la = grp.reduce((s, o) => s + o.lat, 0) / grp.length, lo = grp.reduce((s, o) => s + o.lon, 0) / grp.length;
      const st = grp.map((o) => STRECK[Math.round(((Math.atan2((o.lon - lo) * Math.cos(la * Math.PI / 180), o.lat - la) * 180 / Math.PI + 360) % 360) / 45) % 8]);
      const unika = new Set(st).size === grp.length;
      // Annars avståndet till närmaste ort ("3,4 km"), annars nummer räknat från norr.
      const avst = grp.map((o) => (o.ort ? mText(o.ort.m) : null));
      const avstOk = avst.every(Boolean) && new Set(avst).size === grp.length;
      [...grp].sort((a, b) => b.lat - a.lat).forEach((o, k) => { const j = grp.indexOf(o); const s = unika ? st[j] : avstOk ? avst[j] : `nr ${k + 1}`; till.set(o, till.get(o) ? `${till.get(o)}, ${s}` : s); });
    }
    for (const o of lista) { const x = till.get(o); if (x) o.rubrik = o.rubrik.endsWith(")") ? `${o.rubrik.slice(0, -1)}, ${x})` : `${o.rubrik} (${x})`; }
  }
}
export const RESERVAT = D.reservat;
export const KOMMUNER = D.kommuner;
export const LAN = D.lan;
const resMap = new Map(RESERVAT.map((r) => [r.id, r]));
export const reservatAv = (id) => resMap.get(id);
const kommunMap = new Map(KOMMUNER.map((k) => [k.namn, k]));
export const kommunAv = (n) => kommunMap.get(n);
const lanMap = new Map(LAN.map((l) => [l.namn, l]));
export const lanAv = (n) => lanMap.get(n);
const ledRel = new Map((D.ledAlla ?? []).map((l) => [l.id, l]));
export const ledRelAv = (id) => ledRel.get(id);

/** Beskrivningen i kartdatan, bara om den är på svenska och säger något mer än namnet (annars null). */
const SVENSKA = /[åäö]|\b(och|med|finns|stuga|vindskydd|eldstad|ved|plats|bord|bänk|dass|utsikt|grillplats)\b/i;
export function notering(o) {
  const ra = o.beskrivning ?? "";
  // Telefonnummer och e-post (privatpersoner) visas aldrig – då hoppar vi över hela noteringen.
  if (/@|\b0\d{1,3}[- ]?\d{2,3}[- ]?\d{2}[- ]?\d{2}\b|\+46/.test(ra)) return null;
  let t = ra.replace(/\d{1,3}°[^A-Za-zÅÄÖåäö]*[NSEWÖV]/g, "").replace(/-?\d{1,2}[.,]\d{3,}\s*[, ]\s*-?\d{1,2}[.,]\d{3,}/g, "")
    .replace(/\s+([.,])/g, "$1").replace(/\.{2,}/g, ".").replace(/\s+/g, " ").trim();
  if (t.length < 15 || t.length > 400 || !SVENSKA.test(t) || /https?:|Totalbetyg|\b(the|and|is|for|with)\b/i.test(t)) return null;
  // OpenStreetMap kapar texter vid 255 tecken: avsluta vid sista hela meningen.
  if (ra.length >= 240 && !/[.!?]$/.test(t)) { const i = Math.max(t.lastIndexOf(". "), t.lastIndexOf("! "), t.lastIndexOf("? ")); t = i > 40 ? t.slice(0, i + 1) : `${t} …`; }
  const l = t.toLowerCase();
  if (l === o.namn.toLowerCase() || o.namn.toLowerCase().includes(l)) return null;
  return t.endsWith("…") ? versal(t) : versal(t.replace(/[.\s]+$/, "")) + ".";
}
/** Säger noteringen att det finns ved (och inte att ved saknas)? */
export const vedINotering = (o) => {
  const t = (notering(o) ?? "").toLowerCase();
  return /\bved\b|vedförråd|vedbod|vedskjul/.test(t) && !/\b(ingen|inget|ej|inte|utan|dåligt med|eller)\s+(\w+\s+){0,2}ved\b|\bved\s*[:,]\s*nej|\bved\s+finns\s+(inte|ej)|alltid varit tomt/.test(t);
};
/** Meningen i noteringen som nämner ved (för tabellen på eldguiden). */
export const vedMening = (o) => {
  const m = (notering(o) ?? "").split(/(?<=[.!?])\s+/).find((x) => /\bved\b|vedförråd|vedbod|vedskjul|vedspis/i.test(x)) ?? "";
  return m.length > 140 ? `${m.slice(0, m.lastIndexOf(" ", 137))} …` : m;
};
/** Webbadress som visas som domän (förvaltarens eller platsens sida i kartdatan). */
export const doman = (w) => { try { return new URL(/^https?:/.test(w) ? w : `https://${w}`).hostname.replace(/^www\./, ""); } catch { return null; } };
export const vidVatten = (o) => !!(o.vatten || o.hav != null);
export const medEld = (o) => !!(o.eldstad || (o.grillNara != null && o.grillNara <= 60));
export const iReservat = (o) => !!o.reservat;
export const vidLed = (o) => o.leder.length > 0;
export const parkNara = (o, m = 500) => !!(o.parkering && o.parkering.m <= m);
export const hallNara = (o, m = 1000) => !!(o.hallplats && o.hallplats.m <= m);

// ---------- län: kort namn i rubriker ("Skåne", "Stockholms län")
const LAN_RUBRIK = { "Stockholms län": "Stockholms län", "Uppsala län": "Uppsala län", "Örebro län": "Örebro län", "Kalmar län": "Kalmar län", "Jönköpings län": "Jönköpings län", "Kronobergs län": "Kronobergs län", "Västmanlands län": "Västmanland", "Södermanlands län": "Sörmland", "Skåne län": "Skåne", "Hallands län": "Halland", "Blekinge län": "Blekinge", "Gotlands län": "Gotland", "Dalarnas län": "Dalarna", "Värmlands län": "Värmland", "Jämtlands län": "Jämtland", "Gävleborgs län": "Gävleborg", "Västernorrlands län": "Västernorrland", "Västerbottens län": "Västerbotten", "Norrbottens län": "Norrbotten", "Östergötlands län": "Östergötland", "Västra Götalands län": "Västra Götaland" };
export const lanRubrik = (l) => LAN_RUBRIK[l.namn] ?? l.kortnamn ?? l.namn;
// Län-slug utan "-lan" och utan å/ä/ö: /skane/, /stockholm/, /vastra-gotaland/
export const lanUrl = (l) => `/${l.slug}/`;

// ---------- vilka sidor som byggs (seo/sokord.md)
const antalVS = (lista) => lista.filter((o) => o.typ === "vindskydd").length;
const perKommun = new Map(); const perLan = new Map();
for (const o of OBJEKT) {
  if (!perKommun.has(o.kommun)) perKommun.set(o.kommun, []); perKommun.get(o.kommun).push(o);
  if (!perLan.has(o.lan)) perLan.set(o.lan, []); perLan.get(o.lan).push(o);
}
export const iKommun = (k, typ) => (perKommun.get(k.namn) ?? []).filter((o) => !typ || o.typ === typ);
export const iLan = (l, typ) => (perLan.get(l.namn) ?? []).filter((o) => !typ || o.typ === typ);
export const MIN_LAN = 10, MIN_KOMMUN = 15, MIN_LED = 10, MIN_OMRADE = 5;
// Publiceringsspärren: en egen sida bara om den bär minst 1 500 ord belagt innehåll.
// Sidorna nedan mättes med scripts/seo/kvalitet.mjs 2026-12-09 och låg under gränsen.
// De byggs inte; deras vindskydd visas i stället på kommun- eller länssidan.
// Mät om efter datauppdatering och ta bort en rad när sidan klarar gränsen.
// 2026-12-09 (granskning): Hallandsleden mätte 1 500+ ord efter snabbval och noteringar och byggs nu.
// Munkedal klarar också gränsen men står kvar: en egen sida skulle flytta korten från Västra Götalands länssida.
export const TUNNA = new Set([
  "dalarna/orsa", "dalarna/hedemora", "ostergotland/boxholm", "ostergotland/valdemarsvik", "ostergotland/kinda", "ostergotland/finspang",
  "norrbotten/pitea", "jonkoping/gislaved", "vastra-gotaland/tanum", "vastra-gotaland/vanersborg", "vastra-gotaland/munkedal",
  "leder/tjustleden", "leder/roslagsleden", "leder/blekingeleden", "leder/bergslagsleden",
  "omrade/Skrylle", "omrade/Bogesundslandet", "omrade/Fulufjället", "omrade/Färnebofjärden",
]);
export const LANSIDOR = LAN.filter((l) => antalVS(perLan.get(l.namn) ?? []) >= MIN_LAN).sort((a, b) => a.namn.localeCompare(b.namn, "sv"));
const lanSida = new Set(LANSIDOR.map((l) => l.namn));
export const harLansida = (l) => lanSida.has(l.namn ?? l);
export const KOMMUNSIDOR = KOMMUNER.filter((k) => EFTER[k.namn] && lanSida.has(k.lan) && antalVS(perKommun.get(k.namn) ?? []) >= MIN_KOMMUN && !TUNNA.has(`${k.lanSlug}/${k.slug}`))
  .sort((a, b) => a.namn.localeCompare(b.namn, "sv"));
const kommunSida = new Set(KOMMUNSIDOR.map((k) => k.namn));
export const harKommunsida = (k) => kommunSida.has(k.namn ?? k);
export const kommunUrl = (k) => `/${k.lanSlug}/${k.slug}/`;
export const sokordFor = (namn) => EFTER[namn] ?? [];

// Kända leder: etapper och delsträckor i kartdatan slås ihop under ledens namn.
const LEDFAMILJER = [
  ["Skåneleden", /^Skåneleden/i], ["Sörmlandsleden", /^Sörmlandsleden/i], ["Östgötaleden", /^Östgötaleden/i], ["Bohusleden", /^Bohusleden/i],
  ["Upplandsleden", /^Upplandsleden/i], ["Bergslagsleden", /^Bergslagsleden/i], ["Hallandsleden", /^Hallandsleden/i],
  ["Höga kusten", /^(Höga Kusten-?leden|High Coast Trail)/i, "Höga Kustenleden"], ["Blekingeleden", /^Blekingeleden/i], ["Roslagsleden", /^Roslagsleden/i],
  ["Tjustleden", /^Tjustleden/i], ["Kalmarsundsleden", /^Kalmarsundsleden/i], ["Kungsleden", /^Kungsleden/i], ["Sjuhäradsleden", /^Sjuhäradsleden/i],
];
export const LEDER = LEDFAMILJER.map(([nyckel, re, visning]) => {
  const rel = (D.ledAlla ?? []).filter((l) => re.test(l.namn));
  const ids = new Set(rel.map((l) => l.id));
  const platser = OBJEKT.filter((o) => o.leder.some((l) => ids.has(l.id)));
  const km = rel.reduce((s, l) => s + (l.km ?? 0), 0);
  const namn = visning ?? nyckel;
  return { nyckel, namn, slug: slug(namn), href: `/leder/${slug(namn)}/`, rel, ids, platser, km, vs: platser.filter((o) => o.typ === "vindskydd"), efter: EFTER[nyckel] ?? [] };
}).filter((f) => f.efter.length && f.vs.length >= MIN_LED && !TUNNA.has(`leder/${f.slug}`)).sort((a, b) => b.vs.length - a.vs.length);
const ledSida = new Map(); for (const f of LEDER) for (const id of f.ids) ledSida.set(id, f);
export const ledFamiljAv = (id) => ledSida.get(id);
/** Ledens namn för ett objekt: familjen om leden har egen sida, annars relationens namn. */
export const ledNamn = (l) => ledSida.get(l.id)?.namn ?? l.namn;

// Skyddade områden med efterfrågan och minst 5 vindskydd inne i området.
const OMRADE_KAND = ["Glaskogen", "Färnebofjärden", "Fulufjället", "Skrylle", "Bogesundslandet", "Tyresta", "Söderåsen", "Kullaberg", "Skuleskogen", "Vålådalen"];
const perRes = new Map(); for (const o of OBJEKT) if (o.reservat) { if (!perRes.has(o.reservat)) perRes.set(o.reservat, []); perRes.get(o.reservat).push(o); }
export const iOmrade = (r, typ) => (perRes.get(r.id) ?? []).filter((o) => !typ || o.typ === typ);
export const omradeFor = (namn) => RESERVAT.filter((r) => r.namn === namn || r.namn === `${namn}s nationalpark` || r.namn === `${namn} nationalpark`).sort((a, b) => iOmrade(b).length - iOmrade(a).length)[0];
export const OMRADEN = OMRADE_KAND.map((n) => ({ nyckel: n, r: omradeFor(n) })).filter((x) => x.r && EFTER[x.nyckel] && iOmrade(x.r, "vindskydd").length >= MIN_OMRADE && !TUNNA.has(`omrade/${x.nyckel}`))
  .map(({ nyckel, r }) => ({ nyckel, r, href: `/${r.typ === "nationalpark" ? "nationalparker" : "naturreservat"}/${r.slug}/`, efter: EFTER[nyckel] }));
const omradeSida = new Map(OMRADEN.map((x) => [x.r.id, x]));
export const omradeSidaAv = (id) => omradeSida.get(id);
/** Områden med efterfrågan men för få vindskydd för egen sida – de blir avsnitt på kommunsidan. */
export const OMRADE_AVSNITT = OMRADE_KAND.map((n) => ({ nyckel: n, r: omradeFor(n) })).filter((x) => x.r && EFTER[x.nyckel] && !omradeSida.has(x.r.id));

// ---------- var varje plats har sitt kort (en enda plats på sajten)
export function hem(o) {
  if (o.reservat && omradeSida.has(o.reservat)) return omradeSida.get(o.reservat).href;
  const k = kommunAv(o.kommun);
  if (k && kommunSida.has(k.namn)) return kommunUrl(k);
  if (lanSida.has(o.lan)) return `/${k?.lanSlug ?? slug(o.lan)}/`;
  return null;
}
export const ankare = (o) => `${o.kommunSlug}-${o.slug}${o.typ === "vindskydd" ? "" : o.typ === "stuga" ? "-stuga" : "-grill"}`;
export const hrefFor = (o) => { const h = hem(o); return h ? `${h}#${ankare(o)}` : null; };

// ---------- länkar ut
export const vagLank = (o) => `https://www.google.com/maps/dir/?api=1&destination=${o.lat},${o.lon}`;
export const osmLank = (o) => `https://www.openstreetmap.org/?mlat=${o.lat}&mlon=${o.lon}#map=16/${o.lat}/${o.lon}`;

// ---------- vatten
const VATTENTYP = { lake: "sjön", "sjö": "sjön", pond: "dammen", reservoir: "magasinet", river: "älven", stream: "bäcken", rapids: "forsen", canal: "kanalen", tarn: "tjärnen", basin: "dammen", oxbow: "korvsjön", "lake;pond": "sjön" };
export const vattenText = (o) => (o.vatten ? o.vatten.namn : o.hav != null ? "havet" : null);
export const vattenOrd = (v) => VATTENTYP[v?.typ] ?? "vattnet";

// ---------- statistik för en samling platser (län, kommun, led, område) och för riket
export function statistik(lista) {
  const vs = lista.filter((o) => o.typ === "vindskydd");
  const n = vs.length;
  const rakna = (f) => vs.filter(f).length;
  const vatten = new Map(); for (const o of vs) if (o.vatten) vatten.set(o.vatten.namn, (vatten.get(o.vatten.namn) ?? 0) + 1);
  const res = new Map(); for (const o of vs) if (o.reservat) res.set(o.reservat, (res.get(o.reservat) ?? 0) + 1);
  const led = new Map(); for (const o of vs) for (const nm of new Set(o.leder.map(ledNamn))) led.set(nm, (led.get(nm) ?? 0) + 1);
  const ort = new Map(); for (const o of vs) if (o.ort) ort.set(o.ort.namn, (ort.get(o.ort.namn) ?? 0) + 1);
  const topp = (m) => [...m].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]), "sv"))[0] ?? null;
  const parkM = vs.filter((o) => o.parkering).map((o) => o.parkering.m).sort((a, b) => a - b);
  return {
    n, stugor: lista.filter((o) => o.typ === "stuga" && o.undertyp !== "wildlife_hide").length, grill: lista.filter((o) => o.typ === "grillplats").length,
    eld: rakna(medEld), vatten: rakna(vidVatten), hav: rakna((o) => !o.vatten && o.hav != null), reservat: rakna(iReservat), led: rakna(vidLed),
    park500: rakna((o) => parkNara(o, 500)), hall1000: rakna((o) => hallNara(o, 1000)), namngivna: rakna((o) => o.namngiven),
    ved: rakna((o) => o.ved), toalett: rakna((o) => o.toalett), sov: rakna((o) => !!o.sovplatser),
    parkMedian: parkM.length ? parkM[Math.floor(parkM.length / 2)] : null,
    toppVatten: topp(vatten), toppRes: topp(res), toppLed: topp(led), toppOrt: topp(ort), antalVatten: vatten.size,
  };
}
export const RIKET = statistik(OBJEKT);

/**
 * EN källrad per sida: vilka källor och vilket dataläge som gäller just den sidans platser.
 * Antalen räknas ur samma platser som sidan visar, så raden skiljer sig mellan sidorna.
 * Metoden (avstånd, definitioner) står bara på /om/.
 */
export function kallrad(namn, platser, { nvr = null } = {}) {
  const S = statistik(platser);
  const vatten = new Set(platser.map((o) => o.vatten?.namn).filter(Boolean)).size;
  const leder = new Set(platser.flatMap((o) => o.leder.map((l) => l.id))).size;
  const res = new Set(platser.map((o) => o.reservat).filter(Boolean)).size;
  const objekt = [S.n && st(S.n, "vindskydd", "vindskydd"), S.stugor && st(S.stugor, "stuga eller kåta", "stugor och kåtor"), S.grill && st(S.grill, "grillplats", "grillplatser")].filter(Boolean);
  const kring = [vatten && st(vatten, "namngivet vatten", "namngivna vatten"), leder && st(leder, "ledsträcka", "ledsträckor")].filter(Boolean);
  const osm = `${lista(objekt)}${kring.length ? ` samt ${lista(kring)} intill dem` : ""} kommer från OpenStreetMap, uttaget ${datumText(META.osm_datum)} (© OpenStreetMap-bidragsgivare, ODbL)`;
  const nvrDel = nvr ?? (res ? `gränserna för ${res === 1 ? "det skyddade område" : `de ${tal(res)} skyddade områden`} där platserna ligger` : null);
  return `Källor för ${namn}: ${osm}${nvrDel ? `; ${nvrDel} kommer från Naturvårdsverkets naturvårdsregister, hämtat ${datumText(META.nvr_datum)} (CC0)` : ""}.`;
}

/** Sjöar och vatten med flest vindskydd. Samma namn räknas som ett vatten om platserna ligger inom 30 km från varandra (t.ex. Stora Le i två län).
 * De största sjöarna (namnen är unika i landet) räknas alltid som ett vatten, hur långt isär platserna än ligger. */
export const STORA_SJOAR = new Set(["Vänern", "Vättern", "Mälaren", "Hjälmaren", "Siljan"]);
export function sjoarMedVs(urval = VS.filter(vidVatten)) {
  const sjoar = new Map();
  for (const o of urval) if (o.vatten) {
    const kand = sjoar.get(o.vatten.namn) ?? [];
    let x = STORA_SJOAR.has(o.vatten.namn) ? kand[0] : kand.find((k) => k.punkter.some((q) => avstand(q, o) <= 30000));
    if (!x) { x = { namn: o.vatten.namn, typ: o.vatten.typ, lan: new Set(), kommuner: new Set(), punkter: [], n: 0, eld: 0 }; kand.push(x); sjoar.set(o.vatten.namn, kand); }
    x.n++; x.punkter.push(o); x.lan.add(o.lan); x.kommuner.add(o.kommun); if (medEld(o)) x.eld++;
  }
  return [...sjoar.values()].flat().sort((a, b) => b.n - a.n);
}

// ---------- kartor (SVG) – projicerar gränser och platser till en ruta
export function karta(linjer, punkter, { bredd = 640, hojd = 520, marg = 12 } = {}) {
  const alla = [...linjer.flat(), ...punkter.map((p) => [p.lat, p.lon])];
  if (!alla.length) return null;
  let a = 90, b = 180, c = -90, d = -180;
  for (const [la, lo] of alla) { a = Math.min(a, la); c = Math.max(c, la); b = Math.min(b, lo); d = Math.max(d, lo); }
  const k = Math.cos(((a + c) / 2) * Math.PI / 180);
  const w = (d - b) * k || 0.01, h = c - a || 0.01;
  const s = Math.min((bredd - 2 * marg) / w, (hojd - 2 * marg) / h);
  const W = Math.round(w * s + 2 * marg), H = Math.round(h * s + 2 * marg);
  const xy = (la, lo) => [+((lo - b) * k * s + marg).toFixed(1), +((c - la) * s + marg).toFixed(1)];
  const vag = linjer.map((g) => g.map(([la, lo], i) => `${i ? "L" : "M"}${xy(la, lo).join(" ")}`).join("")).join("");
  return { W, H, vag, xy, proj: { b, c, k, s, marg } };
}
export const konturLan = (l, fin = false) => (KARTOR.lan[l.slug]?.[fin ? "fin" : "grov"] ?? []);
export const konturKommun = (k) => KARTOR.kommun[k.slug] ?? [];
export const konturSverige = () => Object.values(KARTOR.lan).flatMap((x) => x.grov);

// ---------- schema
export const platsLd = (o) => ({
  "@type": "TouristAttraction", name: o.namn, url: `${SITE.url}${hrefFor(o)}`,
  geo: { "@type": "GeoCoordinates", latitude: o.lat, longitude: o.lon },
  address: { "@type": "PostalAddress", addressLocality: o.ort?.namn ?? o.kommun, addressRegion: o.lan, addressCountry: "SE" },
  isAccessibleForFree: o.avgift === true ? false : true, publicAccess: true,
});
export const itemListLd = (namn, lista) => ({
  "@context": "https://schema.org", "@type": "ItemList", name: namn, numberOfItems: Math.min(lista.length, 100),
  itemListElement: lista.slice(0, 100).map((o, i) => ({ "@type": "ListItem", position: i + 1, item: platsLd(o) })),
});

/** Grupperar Naturvårdsregistrets syften ("Huvudsyfte: detalj") per huvudsyfte. */
export function syftesGrupper(r) {
  const g = new Map();
  for (const s of r.syften ?? []) { const i = s.indexOf(": "); const h = i > 0 ? s.slice(0, i) : s, d = i > 0 ? s.slice(i + 2) : null; if (h === "Ej angivet") continue; if (!g.has(h)) g.set(h, []); if (d && !/ej preciserat/i.test(d)) g.get(h).push(d); }
  return [...g].map(([huvud, detaljer]) => ({ huvud, detaljer: [...new Set(detaljer)] }));
}

/** Avstånd i meter (haversine). */
export function avstand(a, b) {
  const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(x));
}

/** Kort etikett för reservatets första syfte (Naturvårdsregistret) i tabeller. */
const SYFTE_KORT = [
  [/^Bevara biologisk mångfald/, "Biologisk mångfald"],
  [/^Tillgodose behov av område för friluftslivet/, "Friluftsliv"],
  [/^Vårda och bevara värdefulla naturmiljöer/, "Värdefull natur"],
  [/^Skydda och återställa eller nyskapa värdefulla naturmiljöer/, "Återställa natur"],
  [/^Skydda, återställa eller nyskapa livsmiljöer/, "Livsmiljöer för arter"],
];
export function syfteKort(s) {
  if (!s || s.startsWith("Ej angivet")) return "–";
  const h = s.split(": ")[0];
  return SYFTE_KORT.find(([re]) => re.test(h))?.[1] ?? h;
}

/** Närmaste andra vindskydd (namngivet eller inte) inom 15 km, fågelvägen. */
export function narmasteVs(o) {
  let bast = null;
  for (const v of VS) {
    if (v === o || Math.abs(v.lat - o.lat) > 0.14 || Math.abs(v.lon - o.lon) > 0.28) continue;
    const m = avstand(o, v);
    if (m > 30 && m <= 15000 && (!bast || m < bast.m)) bast = { o: v, m };
  }
  return bast;
}
