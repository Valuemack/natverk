import { ROST } from "./rost.js";
import { idagStockholm, iso } from "@natverk/core/datum.js";
import { laddaKatalog, slug } from "@natverk/core/katalog.js";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { FRYS_IDAG } from "./lib/frys.js";
import { malFor } from "./lib/sammanslagning.js";

export const IDAG = idagStockholm();
export const UPPDATERAD = iso(IDAG);

/** Ordformer som mallarna använder. art: "en" | "ett". */
export const ORD = {"sing":"simhall","plur":"simhallar","art":"en"};
export const SCHEMA_TYP = "PublicSwimmingPool";
export const TITEL_ORD = "öppettider och priser";
export const KALLA = "Källor: kommunernas och badanläggningarnas webbplatser samt öppna kartdata.";

const lasJson = (f, standard) => { const p = resolve(process.cwd(), f); return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : standard; };
/** Handgranskade prisrättelser (data/pris-rattelser.json): id -> { priser } där null betyder att priset inte visas. */
export const RATTELSER = lasJson("data/pris-rattelser.json", {});
/** Handgranskade rättelser av grunddata (data/fakta-rattelser.json): id -> { falt, extra, url }. Kontrollerade mot badens egna sidor. */
export const FAKTA_RATTELSER = lasJson("data/fakta-rattelser.json", {});
// Bad med samma namn i olika kommuner (Åbybadet i Mölndal och i Norrköping …) får kommunen i namnet, så att H1 och titel
// alltid skiljer dem åt. URL:en låses till den gamla sluggen.
const ANTAL_NAMN = (() => {
  const m = new Map();
  for (const e of lasJson("data/simhallar.json", [])) if (e.namn && e.kommun) m.set(e.namn, new Set([...(m.get(e.namn) ?? []), e.kommun]));
  return m;
})();
// Orter som källan skrivit med versaler ("DANDERYD") syntes i titel och H1-rad: skrivs som vanliga namn (2026-12-08).
const ortForm = (o) => (o && o.length > 2 && o === o.toUpperCase() && /\p{Lu}{2}/u.test(o)
  ? o.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()) : o);
// Undantag tills testerna v1/v3 är utvärderade: på de här sidorna syntes versalorten inte i titel eller metabeskrivning,
// men rättningen skulle ändra metan (core lägger då inte till "(X kommun)"). Test- och kontrollsidor byggs som live.
const BEHALL_ORT = new Set(["osm-way-103203079", "osm-node-5257577058", "web-0583-motala-simhall"]);
const tillampaRattelse = (e0) => {
  const e = e0.ort && !BEHALL_ORT.has(e0.id) && ortForm(e0.ort) !== e0.ort ? { ...e0, ort: ortForm(e0.ort) } : e0;
  // "senare": { fran, falt, extra } (skribentomgång 2) – rättelse som ändrar titel eller metabeskrivning på en fryst
  // test- eller kontrollsida läggs in från första dagen efter mätperioden (FRYS_DATUM förhandsgranskar).
  const r0 = FAKTA_RATTELSER[e.id];
  const r = r0?.senare && r0.senare.fran <= FRYS_IDAG ? { ...r0, falt: { ...(r0.falt ?? {}), ...(r0.senare.falt ?? {}) }, extra: { ...(r0.extra ?? {}), ...(r0.senare.extra ?? {}) } } : r0;
  let x = r ?{ ...e, ...(r.falt ?? {}), extra: { ...(e.extra ?? {}), ...(r.extra ?? {}), ...(r.extra?.faciliteter && { faciliteter: { ...(e.extra?.faciliteter ?? {}), ...r.extra.faciliteter } }) } } : e;
  if ((ANTAL_NAMN.get(e.namn)?.size ?? 0) > 1 && !r?.falt?.namn) x = { ...x, namn: `${e.namn} i ${e.kommun}`, slug: x.slug ?? slug(e.namn) };
  return x;
};
const MANAD = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];
const datumText = (d) => (d ? `${Number(d.slice(8, 10))} ${MANAD[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}` : null);
const doman = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return null; } };
/** Källraden för en sida: vilka webbplatser just de här baden hämtats från och när. Skiljer sig därför mellan sidor. */
export function kallaFor(enheter) {
  const webb = [...new Set(enheter.flatMap((e) => (e.extra?.kalla_urls ?? []).map(doman)).filter(Boolean))];
  const datum = enheter.map((e) => e.extra?.senast_kontrollerad).filter(Boolean).sort().at(-1);
  const utanWebb = enheter.filter((e) => !(e.extra?.kalla_urls ?? []).length).length;
  const delar = [];
  if (webb.length) delar.push(`tider, entré och bassänger från ${webb.length > 4 ? `${webb.slice(0, 4).join(", ")} med flera` : webb.join(webb.length === 2 ? " och " : ", ")}${datum ? ` (avläst ${datumText(datum)})` : ""}`);
  if (utanWebb) delar.push(`${utanWebb === enheter.length ? "läge och namn" : `läge och namn för ${utanWebb === 1 ? "ett" : utanWebb} av baden`} från öppna kartdata`);
  return delar.length ? `Källor: ${delar.join("; ")}.` : "";
}

const PRIS = { vuxen: "Vuxen", barn: "Barn", pensionar: "Pensionär", student: "Student", familj: "Familj" };
export const FACILITET = {
  motionssim: "Motionssim", simskola: "Simskola", babysim: "Babysim", vattengympa: "Vattengympa", barnbassang: "Barnbassäng",
  varmbassang: "Varmvattenbassäng", rutschkana: "Rutschkana", hopptorn: "Hopptorn", aventyrsbad: "Äventyrsbad",
  utomhusbassang: "Utomhusbassäng", bastu: "Bastu", relax: "Relax/spa", gym: "Gym", cafe: "Café", tillganglighet: "Tillgänglighetsanpassat",
};
export const harFacilitet = (e, k) => e.extra?.faciliteter?.[k] === true;
export const krText = (v) => (v === 0 ? "gratis" : `${v} kr`);
// Tider som skrapats från fel tabell (telefontider, bibliotek, gym …) används inte.
const FEL_TIDER = /telefontid|bibliotek|gym entré|nyckelgym|^stängt$|simtips|skriv tabell|funktionsnedsättning|aktuellt|^[|]/i;
// Längd visas bara för bassänger där en längd är rimlig.
const KORT_BASSANG = /bubbel|barn|plask|spa|varm|relax|jacuzzi|undervisning|lek|pluppen/i;
const bassangText = (b) => {
  const visaLangd = b.langd_m && !KORT_BASSANG.test(b.namn) && !b.namn.includes(String(b.langd_m));
  return [b.namn, visaLangd && `${b.langd_m} m`, b.banor && `${b.banor} banor`, b.temp_c && `${b.temp_c} °C`].filter(Boolean).join(", ");
};

// Bad som fick tider/adress genom rättelserna i våg 4 (2026-12-08) men saknade egen sida: de visas som avsnitt
// på kommunsidan, som redan tar sökningarna. En ny URL kräver egen efterfrågan i Search Console (publiceringsspärren p. 3).
const UTAN_EGEN_SIDA = new Set(["osm-node-9152780384", "osm-way-318857625", "osm-way-1106442633", "osm-way-662955023", "osm-way-105254412",
  "osm-node-6978249502", "osm-way-1131518822", "osm-way-188671593", "osm-way-296849346", "osm-node-4473468171"]);

// Inte bad (2026-12-09): Badhusgaraget i Uppsala är Vasakronans parkeringsgarage med laddplatser vid Centralbadet
// (OpenStreetMap: amenity=charging_station). Det räknas inte som bad; URL:en har en egen sida (pages/uppsala/badhusgaraget).
export const INTE_BAD = new Set(["osm-node-10742375487"]);

// Dubbletter (granskning 2026-12-09): samma anläggning fanns två gånger. Dubbletten räknas inte; id -> det bad som visas.
// - "Badhus och bassängbad" (Danderyd) är rubriken på kommunens sida om Mörbybadet och Kvarnparksbadet, samma adress som Mörbybadet.
// - "Hallstaviks badhus" (Badhusvägen 3) är en kartbyggnad; Norrtälje kommun har ett badhus i Hallstavik, på Ansgarsvägen 20.
// - "Badhuset i Östermalm" (Kiruna) är samma byggnad som Simhallsbadet, 20 m bort.
// URL:er med visningar finns kvar som egna sidor som leder till badet (pages/danderyd/…, pages/norrtalje/…).
// Stängda bad (granskning 2026-12-09) räknas inte som aktiva och står inte i listor eller antal. URL:en finns kvar som egen
// sida (pages/kiruna/simhallsbadet) och kommunsidan nämner badet i brödtexten (KommunDjup).
export const STANGDA = {
  "osm-node-849813276": { namn: "Simhallsbadet", kommun: "Kiruna", href: "/kiruna/simhallsbadet/", ersatt: "web-2584-midnattssolsbadet",
    text: "Kirunas gamla badhus, Simhallsbadet på Bergmästaregatan 10, är stängt. Det påverkas av gruvbrytningen, och kommunen har byggt Midnattssolsbadet på Badhusgatan 8 som ersättning. Det nya badhuset öppnade 10 maj 2026.",
    url: "https://kiruna.se/stadsomvandling/startsida/besokare/avslutade-projekt/badhus.html", kalla: "kiruna.se", datum: "2026-12-09", aventyrsbad: true },
};
export const DUBBLETT = { "web-0162-badhus-och-bassangbad": "osm-way-121808105", "osm-way-569153900": "osm-way-983812871", "osm-way-426900211": "osm-node-849813276" };

// Bad som redan har en egen sida behåller den när en rättelse tar bort felaktig adress eller tid (2026-12-09):
// Särna simhall (adressen var kommunens besöksadress i Älvdalen).
// Saltö (2026-12-11): OSM:s "dygnet runt" togs bort; URL:en har visningar och behålls.
const BEHALL_SIDA = new Set(["web-2039-sarna-simhall", "osm-way-320317441"]);

export const KAT = laddaKatalog("data/simhallar.json", {
  filter: (e) => !INTE_BAD.has(e.id) && !DUBBLETT[e.id] && !STANGDA[e.id],
  harEgenSida: (e) => !UTAN_EGEN_SIDA.has(e.id) && (BEHALL_SIDA.has(e.id) || !!(e.oppettider || e.extra?.priser || e.gatuadress)),
  forbered: (e0) => {
    const e = tillampaRattelse(e0);
    const r = RATTELSER[e.id];
    const x0 = r ? { ...(e.extra ?? {}), priser: r.priser } : (e.extra ?? {});
    // Tidsbegränsad status (t.ex. underhållsstängning) visas bara till och med extra.status_till.
    // extra.status_rad (2026-12-11): saklig statusrad ("Obs!") som inte rör titel, svar eller metabeskrivning, så att den
    // kan visas även på frysta testsidor (rättelse går före testfrysning). Också den döljs efter status_till.
    const x = x0.status_till && x0.status_till < UPPDATERAD ? { ...x0, status_text: null, status_titel: null, status_rad: null } : x0;
    const tider = e.oppettider && !(x.oppettider_etikett && FEL_TIDER.test(x.oppettider_etikett.trim())) ? e.oppettider : null;
    // Ett pris per rad: korta rader är data, inte meningar som upprepas över sajten.
    const priser = Object.entries(PRIS).filter(([k]) => x.priser?.[k] != null).map(([k, n]) => ({ namn: `Entré ${n.toLowerCase()}`, varde: krText(x.priser[k]) }));
    const fac = Object.entries(FACILITET).filter(([k]) => x.faciliteter?.[k] === true).map(([, v], i) => (i ? v.toLowerCase() : v));
    const bass = (x.bassanger ?? []).filter((b) => b.namn).map(bassangText);
    return {
      ...e,
      extra: x,
      oppettider: tider,
      // Typen som egen kort rad och punkt sist, så att listraden inte blir en mening som upprepas över sajten.
      listaRad: [e.typ && `${e.typ[0].toUpperCase() + e.typ.slice(1)}.`, [x.priser?.vuxen != null && `Vuxen ${krText(x.priser.vuxen)}`, x.faciliteter?.rutschkana === true && "rutschkana", x.faciliteter?.bastu === true && "bastu"].filter(Boolean).join(" · ")].filter(Boolean).join(" ").replace(/([^.])$/, "$1."),
      fakta: [
        x.tillfalligt_stangd === true && { namn: "Obs!", varde: x.status_text ?? "Badets webbplats anger att anläggningen är tillfälligt stängd. Kontrollera innan du åker." },
        x.status_rad && x.tillfalligt_stangd !== true && { namn: "Obs!", varde: x.status_rad },
        ...priser,
        bass.length > 0 && { namn: "Bassänger", varde: { __html: bass.map((b) => b.replace(/&/g, "&amp;").replace(/</g, "&lt;")).join("<br>") } },
        fac.length > 0 && { namn: "Finns här", varde: fac.join(", ") },
        // Driftare i två nivåer: "Drivs av" (core, fältet kedja) bara där källan säger det uttryckligen; annars det källan
        // faktiskt visar, t.ex. "Entré och prislista: Eslövs kommun" och "Gymmet: Actic" (extra.drift, 2026-12-08).
        ...(x.drift ?? []).map(([namn, varde]) => ({ namn, varde })),
        x.senast_kontrollerad && x.oppettider_kalla === "webb" && { namn: "Uppgifterna kontrollerade", varde: x.senast_kontrollerad },
      ].filter(Boolean),
    };
  },
});

// Sammanslagningar med 301 (src/lib/sammanslagning.js): en sammanslagen bad- eller kommunsida byggs inte, och alla länkar
// till den (listor, brödsmulor, grannar, närmaste.json) pekar direkt på avsnittet på målsidan. Badet finns kvar i listor
// och antal. Gäller bara aktiva rader, alltså först när frysningen av båda sidorna har släppt.
for (const e of KAT.enheter) {
  const mal = e.egenSida ? malFor(`/${e.kommunSlug}/${e.slug}/`) : null;
  if (mal) { e.sammanslagen = mal; e.href = mal; }
}
for (const k of KAT.kommuner) {
  const mal = malFor(`/${k.slug}/`);
  if (mal) { k.sammanslagen = mal; k.href = mal; }
}

export const SITE = {
  rost: ROST,
  tema: "sim",
  tagline: "Simhallar och badhus i hela Sverige",
  tjanstText: "Oberoende guide till simhallar · Uppgifter från kommuner och öppna kartdata",
  kallor: ["Kommunernas och badens webbplatser"],
  licenser: [{ text: "Platsuppgifter och kartdata: © OpenStreetMap-bidragsgivare, tillgängliga under Open Database License (ODbL)", url: "https://www.openstreetmap.org/copyright", lanktext: "openstreetmap.org/copyright" }],
  namn: "Simhallar",
  visningsnamn: "simhallar.se",
  url: "https://simhallar.se",
  beskrivning: "Alla simhallar, badhus och äventyrsbad i Sverige med öppettider, priser och bassänger – se vilken simhall som har öppet nu. Uppdateras varje natt.",
  organisation: "simhallar.se",
  kontakt: "info@simhallar.se",
  farg: "#007c91",
  meny: [{"namn":"Äventyrsbad","href":"/aventyrsbad/"},{"namn":"50 meter","href":"/50-meter/"},{"namn":"Priser","href":"/simhall-priser/"},{"namn":"Simskola","href":"/simskola/"},{"namn":"Guider","href":"/guider/"},{"namn":"Alla län","href":"/#lan"}],
  sidfot: [
    { namn: "Om simhallar.se", href: "/om/" },
    { namn: "Källor", href: "/om/#kallor" },
    { namn: "Integritet och cookies", href: "/integritet/" },
  ],
  sidfotText: "Uppgifterna läses av från kommunernas och badens egna webbplatser varje natt.",
  natverk: [],
};
