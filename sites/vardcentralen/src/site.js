import { ROST } from "./rost.js";
import { idagStockholm, iso } from "@natverk/core/datum.js";
import { laddaKatalog, veckoSammanfattning } from "@natverk/core/katalog.js";
import { dropinKlass, dropinTider, raderText } from "./lib/dropin.js";
import { kort } from "./lib/vag1.js";
import KORT1177 from "./data/kort-1177.json";
import { MAL } from "./lib/sammanslagning.js";
import { stadaAdress } from "./lib/adress.js";

export const IDAG = idagStockholm();
export const UPPDATERAD = iso(IDAG);

/** Ordformer som mallarna använder. art: "en" | "ett". */
export const ORD = {"sing":"vårdcentral","plur":"vårdcentraler","art":"en"};
export const SCHEMA_TYP = "MedicalClinic";
export const TITEL_ORD = "öppettider";
// Källraden under varje katalogsida. Börjar med "Källor" så att den läses som källhänvisning, inte som brödtext.
// Hela meningen om källor och kontroll står bara på /om/ och i llms.txt (KALLA_LANG). Katalogsidorna har en kort
// källrad utan brödtext (granskning 2026-12-10: meningen stod på 99 % av sidorna).
export const KALLA_LANG = "Källor: 1177 Hitta vård (Inera), regionernas öppna data, Vårdbetyg och SCB, kontrollerade varje natt. Akut: 112. Rådgivning: 1177.";
export const KALLA = "Källor: 1177 Hitta vård (Inera), regionernas öppna data, Vårdbetyg, SCB och Läkemedelsverket · akut 112, rådgivning 1177 ·";

const lank = (href, text) => ({ __html: `<a href="${href}" rel="nofollow noopener" target="_blank">${text}</a>` });
// Granskningen 2026-12-17: bara mottagningar som finns i det incheckade 1177-utdraget (scripts/18-kort-utdrag.mjs)
// byggs, så att resultatet blir detsamma oavsett om CI:s datacache träffar eller inte.
export const KAT = laddaKatalog("data/enheter.json", {
  filter: (e) => Boolean(e.extra?.hsa_id && KORT1177.kort[e.extra.hsa_id]),
  forbered: (e0) => {
    // Drop-in tolkas om ur 1177-kortet (lib/dropin.js): bara läkar- och sjuksköterskebesök räknas, inte
    // provtagning, labb eller tillfälligt stängd drop-in. Gäller alla sidor, filtret och /drop-in/.
    const k = dropinKlass(e0);
    const x0 = e0.extra ?? {};
    const x = k.dropin === null && x0.dropin === true && !kort(e0)
      ? x0
      : { ...x0, dropin: k.dropin === true ? true : k.dropin === false ? false : null, dropin_endast_provtagning: k.dropin === false && k.prov.length > 0, dropin_tider: dropinTider(e0) ?? (k.prov.length ? x0.dropin_tider : null), dropin_strikt: k.strikt, dropin_prov: k.dropin === false && k.prov.length ? raderText(k.prov) : null, dropin_okand: k.dropin === "okand" ? raderText(k.okand) : null, dropin_blodtryck: k.dropin === false && !k.prov.length && k.blodtryck.length ? raderText(k.blodtryck) : null };
    // Adressfältet städat (lib/adress.js): våning, vägbeskrivning eller postnummer i gatuadressen.
    const A = stadaAdress(e0.gatuadress, kort(e0));
    const e = { ...e0, ...(A ? { gatuadress: A.gatuadress } : {}), extra: A?.vaning ? { ...x, vaning: A.vaning } : x };
    const dropin = k.vard.length ? raderText(k.vard) : null;
    return {
      ...e,
      fakta: [
        x.huvudman && { namn: "Huvudman", varde: x.huvudman === "privat" ? "Privat vårdgivare (ingår i vårdvalet)" : x.huvudman === "region" ? "Regionen" : x.huvudman },
        x.vardgivare && x.vardgivare !== e.kedja && { namn: "Vårdgivare", varde: x.vardgivare },
        x.dropin === true && { namn: "Drop-in", varde: dropin ? `Ja, ${dropin}` : "Ja" },
        x.dropin === false && x.dropin_endast_provtagning && { namn: "Drop-in", varde: `Bara för provtagning: ${raderText(k.prov)}` },
        x.dropin_blodtryck && { namn: "Drop-in", varde: `Bara för blodtryckskontroll: ${x.dropin_blodtryck}` },
        x.dropin === false && !x.dropin_endast_provtagning && k.stangd && { namn: "Drop-in", varde: "Tillfälligt stängd enligt 1177" },
        x.dropin === false && !x.dropin_endast_provtagning && !x.dropin_blodtryck && !k.stangd && { namn: "Drop-in", varde: "Nej, boka tid" },
        x.dropin_okand && { namn: "Drop-in", varde: `Tider utan angiven inriktning på 1177: ${x.dropin_okand}` },
        A?.vaning && { namn: "Våning", varde: A.vaning.replace(/^\w/, (c) => c.toUpperCase()) },
        x.narakut && { namn: "Närakut", varde: "Ja" },
        x.listning === true && { namn: "Lista dig", varde: "Ja, via 1177" },
        x.url_1177 && { namn: "1177", varde: lank(x.url_1177, "Kontaktkort och e-tjänster på 1177.se") },
      ].filter(Boolean),
    };
  },
});

// Sammanslagna mottagningar (lib/sammanslagning.js, 2026-12-11): sidan byggs inte längre och varje länk till den
// går direkt till avsnittet på kommunsidan. egenSida står kvar, så att listorna länkar namnet till avsnittet
// (EnhetLista ger då inget eget id; avsnittet har ankaret). sidHref = den gamla adressen.
const KAT_EN_PER_KOMMUN = new Map(KAT.kommuner.map((k) => [k.slug, k.enheter.length]));
for (const e of KAT.enheter) {
  if (e.egenSida && MAL.has(e.href)) { e.sidHref = e.href; e.href = MAL.get(e.href); e.sammanslagen = true; }
  if (e.sammanslagen && KAT_EN_PER_KOMMUN.get(e.kommunSlug) === 1) e.ensamSammanslagen = true;
}

export const SITE = {
  rost: ROST,
  tema: "vard",
  tagline: "Vårdcentraler och hälsocentraler i Sverige",
  tjanstText: "Oberoende vårdguide · Akut: ring 112 · Rådgivning dygnet runt: 1177",
  kallor: ["1177 Hitta vård (Inera)","Vårdbetyg öppna data (CC BY 4.0)","Västra Götalandsregionen (CC0)","SCB (CC0)","Läkemedelsverket","© OpenStreetMap-bidragsgivare (ODbL)"],
  namn: "Vårdcentralen",
  visningsnamn: "vårdcentralen.nu",
  url: "https://xn--vrdcentralen-tcb.nu",
  beskrivning: "Alla vårdcentraler och hälsocentraler i Sverige med adress, telefon och öppettider – hitta din närmaste vårdcentral. Uppdateras varje natt.",
  organisation: "vårdcentralen.nu",
  // Ansvarig person (ägarbeslut 2026-12-17): bara förnamnet. Gör Article-författaren till en Person (packages/core/src/seo.js).
  ansvarig: "Christofer",
  // Kontaktadressen visas med åäö; mailto är samma adress i punycode (alla e-postklienter klarar inte åäö i länkar).
  kontakt: "info@vårdcentralen.nu",
  kontaktMailto: "info@xn--vrdcentralen-tcb.nu",
  farg: "#1f5fa8",
  meny: [{"namn":"Byta vårdcentral","href":"/byta-vardcentral/"},{"namn":"Drop-in","href":"/drop-in/"},{"namn":"Guider","href":"/guider/"},{"namn":"Alla län","href":"/#lan"},{"namn":"Om","href":"/om/"}],
  sidfot: [
    { namn: "Om vårdcentralen.nu", href: "/om/" },
    { namn: "Källor", href: "/om/#kallor" },
    { namn: "Integritet och cookies", href: "/integritet/" },
  ],
  sidfotText: "Uppgifterna sammanställs från öppna källor och kontrolleras varje natt. Vid akut sjukdom: ring 112. Sjukvårdsrådgivning dygnet runt: 1177.",
  natverk: [],
};
