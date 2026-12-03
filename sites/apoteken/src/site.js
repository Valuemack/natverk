import { ROST } from "./rost.js";
import { idagStockholm, iso } from "@natverk/core/datum.js";
import { laddaKatalog } from "@natverk/core/katalog.js";
import { slaIhop } from "./sammanslagning.js";

export const IDAG = idagStockholm();
export const UPPDATERAD = iso(IDAG);

/** Ordformer som mallarna använder. art: "en" | "ett". */
export const ORD = {"sing":"apotek","plur":"apotek","art":"ett"};
export const SCHEMA_TYP = "Pharmacy";
export const TITEL_ORD = "öppettider";
export const KALLA = "Källor: Läkemedelsverkets register över öppenvårdsapotek och öppna kartdata.";

const AR_TEXT = (d) => d && `${d.slice(0, 4)}`;
// slaIhop: sidor som slagits ihop med 301 (src/sammanslagning.js, sammanslagning-utford.csv).
export const KAT = slaIhop(laddaKatalog("data/apotek.json", {
  // Bara apotek som tar emot kunder på plats (inte e-handel, dos eller sjukhusenheter).
  filter: (e) => e.typ === "butik" || e.typ === "okänd",
  forbered: (e) => ({
    ...e,
    typ: "öppenvårdsapotek",
    fakta: [
      e.tillstandshavare && !(e.kedja && e.tillstandshavare.startsWith(e.kedja)) && { namn: "Tillståndshavare", varde: e.tillstandshavare },
      e.tillstand_fran && { namn: "Tillstånd sedan", varde: AR_TEXT(e.tillstand_fran) },
    ].filter(Boolean),
  }),
}));

export const SITE = {
  rost: ROST,
  tema: "apotek",
  tagline: "Sveriges apoteksregister – kedja, tillstånd och kontakt",
  tjanstText: "Oberoende apoteksguide · Uppgifter från Läkemedelsverkets register och apotekskedjorna",
  kallor: ["Läkemedelsverket (register över öppenvårdsapotek)","Apotekskedjornas apotekssök"],
  licenser: [{ text: "Platsuppgifter och kartdata: © OpenStreetMap-bidragsgivare, tillgängliga under Open Database License (ODbL)", url: "https://www.openstreetmap.org/copyright", lanktext: "openstreetmap.org/copyright" }],
  namn: "Apoteken",
  visningsnamn: "apoteken.nu",
  url: "https://apoteken.nu",
  beskrivning: "Alla apotek i Sverige med adress, telefon, kedja och tillståndshavare – vem som driver apoteket och sedan när det har tillstånd. Från Läkemedelsverkets register, avstämt varje natt.",
  organisation: "apoteken.nu",
  farg: "#0b7a4b",
  meny: [{"namn":"Guider","href":"/guider/"},{"namn":"Jourapotek","href":"/jourapotek/"},{"namn":"Alla län","href":"/#lan"},{"namn":"Om","href":"/om/"}],
  sidfot: [
    { namn: "Om apoteken.nu", href: "/om/" },
    { namn: "Källor", href: "/om/#kallor" },
    { namn: "Integritet och cookies", href: "/integritet/" },
  ],
  sidfotText: "Källor: Läkemedelsverkets register över öppenvårdsapotek och öppna kartdata.",
  natverk: [],
};
