import { ROST } from "./rost.js";
import { idagStockholm, iso } from "@natverk/core/datum.js";
import { laddaKatalog } from "@natverk/core/katalog.js";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

export const IDAG = idagStockholm();
export const UPPDATERAD = iso(IDAG);

/** Ordformer som mallarna använder. art: "en" | "ett". */
export const ORD = {"sing":"simhall","plur":"simhallar","art":"en"};
export const SCHEMA_TYP = "PublicSwimmingPool";
export const TITEL_ORD = "öppettider och priser";
export const KALLA = "Källor: kommunernas och badanläggningarnas webbplatser samt OpenStreetMap (© OpenStreetMap-bidragsgivare, ODbL).";

const lasJson = (f, standard) => { const p = resolve(process.cwd(), f); return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : standard; };
/** Handgranskade prisrättelser (data/pris-rattelser.json): id -> { priser } där null betyder att priset inte visas. */
export const RATTELSER = lasJson("data/pris-rattelser.json", {});
const MANAD = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];
const datumText = (d) => (d ? `${Number(d.slice(8, 10))} ${MANAD[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}` : null);
const doman = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return null; } };
/** Källraden för en sida: vilka webbplatser just de här baden hämtats från och när. Skiljer sig därför mellan sidor. */
export function kallaFor(enheter) {
  const webb = [...new Set(enheter.flatMap((e) => (e.extra?.kalla_urls ?? []).map(doman)).filter(Boolean))];
  const datum = enheter.map((e) => e.extra?.senast_kontrollerad).filter(Boolean).sort().at(-1);
  const utanWebb = enheter.filter((e) => !(e.extra?.kalla_urls ?? []).length).length;
  const delar = [];
  if (webb.length) delar.push(`Tider, entré och bassänger är avlästa på ${webb.length > 4 ? `${webb.slice(0, 4).join(", ")} med flera` : webb.join(webb.length === 2 ? " och " : ", ")}${datum ? ` (senast ${datumText(datum)})` : ""}.`);
  if (utanWebb) delar.push(`${utanWebb === enheter.length ? (enheter.length === 1 ? "Badets" : "Badens") : `${utanWebb === 1 ? "Ett" : utanWebb} av baden har bara`} läge och namn från OpenStreetMap (© OpenStreetMap-bidragsgivare, ODbL).`);
  return delar.join(" ");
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

export const KAT = laddaKatalog("data/simhallar.json", {
  harEgenSida: (e) => !!(e.oppettider || e.extra?.priser || e.gatuadress),
  forbered: (e) => {
    const r = RATTELSER[e.id];
    const x = r ? { ...(e.extra ?? {}), priser: r.priser } : (e.extra ?? {});
    const tider = e.oppettider && !(x.oppettider_etikett && FEL_TIDER.test(x.oppettider_etikett.trim())) ? e.oppettider : null;
    const priser = Object.entries(PRIS).filter(([k]) => x.priser?.[k] != null).map(([k, n]) => `${n} ${krText(x.priser[k])}`);
    const fac = Object.entries(FACILITET).filter(([k]) => harFacilitet(e, k)).map(([, v]) => v);
    const bass = (x.bassanger ?? []).filter((b) => b.namn).map(bassangText);
    return {
      ...e,
      extra: x,
      oppettider: tider,
      listaRad: [e.typ && e.typ[0].toUpperCase() + e.typ.slice(1), x.priser?.vuxen != null && `vuxen ${krText(x.priser.vuxen)}`, harFacilitet(e, "rutschkana") && "rutschkana", harFacilitet(e, "bastu") && "bastu"].filter(Boolean).join(" · "),
      fakta: [
        x.tillfalligt_stangd === true && { namn: "Obs!", varde: "Badets webbplats anger att anläggningen är tillfälligt stängd. Kontrollera innan du åker." },
        priser.length > 0 && { namn: "Entré", varde: priser.join(", ") },
        bass.length > 0 && { namn: "Bassänger", varde: { __html: bass.map((b) => b.replace(/&/g, "&amp;").replace(/</g, "&lt;")).join("<br>") } },
        fac.length > 0 && { namn: "Finns här", varde: fac.join(", ") },
        tider && x.avvikande_tider && { namn: "Avvikande tider", varde: "Badet har avvikande tider vissa dagar, till exempel vid lov och helgdagar. Se badets webbplats." },
        x.senast_kontrollerad && x.oppettider_kalla === "webb" && { namn: "Uppgifterna kontrollerade", varde: x.senast_kontrollerad },
      ].filter(Boolean),
    };
  },
});

export const SITE = {
  rost: ROST,
  tema: "sim",
  tagline: "Simhallar och badhus i hela Sverige",
  tjanstText: "Oberoende guide till simhallar · Uppgifter från kommuner och OpenStreetMap",
  kallor: ["Kommunernas och badens webbplatser","© OpenStreetMap-bidragsgivare (ODbL)"],
  namn: "Simhallar",
  visningsnamn: "simhallar.se",
  url: "https://simhallar.se",
  beskrivning: "Alla simhallar, badhus och äventyrsbad i Sverige med öppettider, priser och bassänger – se vilken simhall som har öppet nu. Uppdateras varje natt.",
  organisation: "simhallar.se",
  farg: "#007c91",
  meny: [{"namn":"Äventyrsbad","href":"/aventyrsbad/"},{"namn":"50 meter","href":"/50-meter/"},{"namn":"Priser","href":"/simhall-priser/"},{"namn":"Simskola","href":"/simskola/"},{"namn":"Guider","href":"/guider/"},{"namn":"Alla län","href":"/#lan"}],
  sidfot: [
    { namn: "Om simhallar.se", href: "/om/" },
    { namn: "Källor", href: "/om/#kallor" },
    { namn: "Integritet och cookies", href: "/integritet/" },
  ],
  sidfotText: "Uppgifterna läses av från kommunernas och badens egna webbplatser varje natt. Kartdata © OpenStreetMap-bidragsgivare (ODbL).",
  natverk: [],
};
