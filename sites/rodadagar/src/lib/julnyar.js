// Fakta och beräkningar för jul och nyår (/julafton/, /nyarsafton/ och perioden jul–trettondagen på /nyarsafton/).
// Alla källor kontrollerade 2026-12-02. Ändra aldrig en uppgift utan ny kontroll mot källan.
import { datum, plusDagar, iso, arHelg, dagarMellan } from "@natverk/core/datum.js";
import { ledigaHelgdagar, arLedig } from "./helgdagar.js";

export const KONTROLLERAD = "2026-12-02";

export const KALLOR = {
  helgdagslagen: { namn: "Lag (1989:253) om allmänna helgdagar", url: "https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/lag-1989253-om-allmanna-helgdagar_sfs-1989-253/", text: "1 § räknar upp de allmänna helgdagarna; ikraft 1 januari 1990" },
  prop1989: { namn: "Prop. 1988/89:114 (Riksdagen)", url: "https://data.riksdagen.se/dokument/GC03114", text: "vilka äldre regler lagen ersatte (1772, 1938:107, 1952:48)" },
  prop2005: { namn: "Prop. 2004/05:23 (lagen.nu)", url: "https://lagen.nu/prop/2004/05:23", text: "nationaldagen blev helgdag och annandag pingst ströks från 2005 (SFS 2004:1320)" },
  semesterlagen: { namn: "Semesterlagen (1977:480) 3 a §", url: "https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/semesterlag-1977480_sfs-1977-480/", text: "midsommarafton, julafton och nyårsafton jämställs med söndag" },
  arbetstidslagen: { namn: "Arbetstidslagen (1982:673)", url: "https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/arbetstidslag-1982673_sfs-1982-673/", text: "veckovila i 14 §; aftnarna nämns inte" },
  fristlagen: { namn: "Lag (1930:173) om beräkning av lagstadgad tid", url: "https://rkrattsbaser.gov.se/sfst?bet=1930:173", text: "2 §: frist som går ut på en helgafton flyttas till nästa vardag" },
  flaggdagar: { namn: "Förordning (1982:270) om allmänna flaggdagar", url: "https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/forordning-1982270-om-allmanna-flaggdagar_sfs-1982-270/", text: "nyårsdagen, juldagen och drottningens födelsedag" },
  bankgirot: { namn: "Bankgirot – Frequently asked questions", url: "https://www.bankgirot.se/en/Frequently-asked-questions", text: "midsommarafton, julafton och nyårsafton är inte bankdagar", datum: KONTROLLERAD },
  systembolaget: { namn: "Systembolaget – Öppettider under helgdagar", url: "https://www.systembolaget.se/butiker-ombud/oppettider-helgdagar/", text: "öppettider jul och nyår 2026/27; lokala avvikelser kan förekomma", datum: KONTROLLERAD },
  handels: { namn: "Handels – Röda dagar och OB", url: "https://www.handels.se/fakta-och-rad/lon-ob/roda-dagar/", text: "OB-ersättning på aftnar i butik och på lager/e-handel", datum: KONTROLLERAD },
  forsakringskassan: { namn: "Försäkringskassan – Utbetalningsdatum", url: "https://www.forsakringskassan.se/privatperson/utbetalningsdatum-och-handlaggningstider", text: "barnbidrag senast den 20:e, föräldrapenning den 25:e", datum: "2026-11-25" },
  pensionsmyndigheten: { namn: "Pensionsmyndigheten – När betalas din pension ut?", url: "https://www.pensionsmyndigheten.se/for-pensionarer/nar-far-jag-mina-utbetalningar/nar-betalas-din-pension-ut", text: "den 18:e eller 19:e; lördag ger fredag, söndag ger måndag", datum: "2026-11-25" },
  wikipedia: { namn: "Wikipedia – Helgdagar i Sverige", url: "https://sv.wikipedia.org/wiki/Helgdagar_i_Sverige", text: "helgdagsreduktionen 1772 (sekundärkälla)", datum: KONTROLLERAD },
};

/** Systembolagets publicerade tider. Dagar som inte står med på deras sida finns inte här. */
export const SYSTEMBOLAGET = {
  2026: {
    "2026-12-21": "Ordinarie öppettid", "2026-12-22": "Öppet till minst 19.00", "2026-12-23": "Öppet till minst 19.00",
    "2026-12-24": "Stängt", "2026-12-25": "Stängt", "2026-12-26": "Stängt",
    "2026-12-29": "Öppet till minst 19.00", "2026-12-30": "Öppet till minst 19.00", "2026-12-31": "Öppet till 15.00",
    "2027-01-01": "Stängt", "2027-01-02": "Ordinarie öppettid", "2027-01-04": "Ordinarie öppettid",
    "2027-01-05": "Ordinarie öppettid", "2027-01-06": "Stängt",
  },
};

const cache = (d) => ledigaHelgdagar(d.getUTCFullYear());

/** Bankdag enligt Bankgirot: vardag som varken är röd dag eller midsommar-, jul- eller nyårsafton. */
export const bankdag = (d) => !arLedig(d, cache(d));

/** Nästa vardag efter en dag – samma regel som lag (1930:173) 2 § och Bankgirots bankdagar. */
export function nastaVardag(d) {
  let x = plusDagar(d, 1);
  while (!bankdag(x)) x = plusDagar(x, 1);
  return x;
}

/** Sista bankdagen på eller före en dag (lön "senast den 25:e"). */
export function bankdagFore(d) {
  let x = d;
  while (!bankdag(x)) x = plusDagar(x, -1);
  return x;
}

/** Måndag–fredag i veckan som innehåller dagen, och hur många av dem som kostar en semesterdag. */
export function veckansSemesterdagar(d) {
  const man = plusDagar(d, -((d.getUTCDay() + 6) % 7));
  const dagar = Array.from({ length: 5 }, (_, i) => plusDagar(man, i));
  return { man, fre: dagar[4], semesterdagar: dagar.filter(bankdag).length };
}

/** Sammanhängande lediga dagar runt en dag (helg, röd dag eller helgafton), oavsett årsskifte. */
export function ledigRunt(d) {
  if (bankdag(d)) return null;
  let fran = d, till = d;
  while (!bankdag(plusDagar(fran, -1))) fran = plusDagar(fran, -1);
  while (!bankdag(plusDagar(till, 1))) till = plusDagar(till, 1);
  return { fran, till, dagar: dagarMellan(fran, till) + 1 };
}

/** Barnbidrag: senast den 20:e, lördag/söndag → fredagen före (Försäkringskassan). */
export function barnbidrag(y, m) {
  const d = datum(y, m, 20);
  return d.getUTCDay() === 6 ? plusDagar(d, -1) : d.getUTCDay() === 0 ? plusDagar(d, -2) : d;
}
/** Pension: den 18:e eller 19:e, lördag → fredag före, söndag → måndag efter (Pensionsmyndigheten). */
export function pension(y, m, dag) {
  const d = datum(y, m, dag);
  return d.getUTCDay() === 6 ? plusDagar(d, -1) : d.getUTCDay() === 0 ? plusDagar(d, 1) : d;
}

/** Dagstatus för en tabell. */
export function status(d, helgMap) {
  const h = helgMap.get(iso(d));
  if (h?.typ === "rod") return { text: "Röd dag", namn: h.namn, rod: true };
  if (h?.typ === "afton") return { text: arHelg(d) ? "Helgafton (helg)" : "Helgafton", namn: h.namn };
  if (d.getUTCDay() === 0) return { text: "Söndag (röd dag)", rod: true };
  if (d.getUTCDay() === 6) return { text: "Lördag" };
  return { text: "Vardag" };
}

/** Säsongen jul–trettondagen som pågår eller kommer härnäst (jul Y, nyår Y/Y+1). */
export const sasongAr = (idag) => (idag.getUTCMonth() === 0 && idag.getUTCDate() <= 6 ? idag.getUTCFullYear() - 1 : idag.getUTCFullYear());

export { datum };
