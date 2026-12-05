// Alla regler och belopp som sidorna bygger på, med källa. Kontrollerade mot källorna 4 december 2026.
// Ändras ett belopp eller en paragraf: ändra här och sätt nytt datum i KONTROLLERAD. Ingen siffra skrivs direkt i sidorna.

export const KONTROLLERAD = "2026-12-04";

/** Källor. `uppdaterad` = det datum källsidan själv anger, när den anger något. */
export const KALLA = {
  skollagen: { namn: "Skollagen (2010:800), kapitel 20, ändrad till och med SFS 2026:1636", url: "https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/skollag-2010800_sfs-2010-800/" },
  forordningen: { namn: "Förordningen (2011:1108) om vuxenutbildning, ändrad till och med SFS 2026:1723", url: "https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/forordning-20111108-om-vuxenutbildning_sfs-2011-1108/" },
  csnStudiemedel: { namn: "CSN – Studiemedel", url: "https://www.csn.se/bidrag-och-lan/studiemedel.html", uppdaterad: "2026-12-04" },
  csnBelopp2026: { namn: "CSN – Belopp och fribelopp 2026 (blankett 2437B)", url: "https://www.csn.se/download/18.4d7595ec19a0342c1ca493/1763026113261/2437B_belopp_2511.pdf" },
  csnBelopp2027: { namn: "CSN – Belopp och fribelopp 2027 (blankett 2437B)", url: "https://www.csn.se/download/18.5830d0141a21c01c60cdd/1796363455318/2437B_belopp_2611_ny.pdf" },
  csnHogre: { namn: "CSN – Högre bidraget för vissa studier", url: "https://www.csn.se/bidrag-och-lan/tillagg-till-studiestodet/for-studier-med-studiemedel/hogre-bidraget-for-vissa-studier.html", uppdaterad: "2026-11-23" },
  csnAlder: { namn: "CSN – Åldersgränser", url: "https://www.csn.se/fragor-och-svar/vad-har-csn-for-aldersgranser/aldersgranser.html", uppdaterad: "2026-02-16" },
  csnVeckor: { namn: "CSN – Antal veckor med studiemedel", url: "https://www.csn.se/fragor-och-svar/hur-manga-veckor-kan-jag-fa-studiemedel/antal-veckor-med-studiemedel.html", uppdaterad: "2025-08-01" },
  csnTakt: { namn: "CSN – Studietakt, heltid eller deltid", url: "https://www.csn.se/fragor-och-svar/hur-manga-poang-maste-jag-lasa-for-att-fa-fullt-studiemedel/studietakt---heltid-eller-deltid.html", uppdaterad: "2026-01-13" },
  csnFribelopp: { namn: "CSN – Inkomst och fribelopp", url: "https://www.csn.se/fragor-och-svar/hur-stor-inkomst-far-jag-ha-nar-jag-studerar-med-studiemedel/inkomst-och-fribelopp.html", uppdaterad: "2026-11-24" },
  csnBarn: { namn: "CSN – Tilläggsbidrag för barn", url: "https://www.csn.se/bidrag-och-lan/tillagg-till-studiestodet/for-studier-med-studiemedel/tillaggsbidrag.html", uppdaterad: "2026-11-23" },
  csnResultat: { namn: "CSN – Studieresultat", url: "https://www.csn.se/fragor-och-svar/hur-manga-poang-maste-jag-klara-for-att-fortsatta-fa-studiestod/studieresultat.html", uppdaterad: "2026-09-25" },
  csnUnder20: { namn: "CSN – Under 20 år på komvux eller folkhögskola", url: "https://www.csn.se/bidrag-och-lan/for-din-situation/studera-pa-en-utbildning-i-sverige/om-du-ar-under-20-ar-pa-komvux-eller-folkhogskola.html" },
  sfiStyrdokument: { namn: "Skolverket – Styrdokument för komvux i sfi", url: "https://www.skolverket.se/undervisning/komvux/komvux-i-svenska-for-invandrare-sfi/styrdokumenten-satter-ramarna-for-ditt-arbete-inom-komvux-i-svenska-for-invandrare" },
  sfiRatt: { namn: "Skolverket – Rätt till sfi", url: "https://www.skolverket.se/styrning-och-ansvar/regler-och-ansvar/ansvar-i-skolfragor/ratt-till-sfi" },
  regelandringar: { namn: "Skolverket – Aktuella regeländringar", url: "https://www.skolverket.se/styrning-och-ansvar/en-skola-i-forandring/aktuella-regelandringar" },
  sfi2027: { namn: "Skolverket – Ny sfi från 1 januari 2027 (informationsmaterial, 8 juli 2026)", url: "https://www.skolverket.se/download/18.3060aad01a0184c2c4bab3/1787130557802/pdf13429.pdf" },
  yrkespaket: { namn: "Skolverket – Yrkespaket och Gy25", url: "https://www.skolverket.se/styrning-och-ansvar/en-skola-i-forandring/tidigare-forandringar/yrkespaket-och-gy25" },
  yrkespaketVO: { namn: "Skolverket – Yrkespaket undersköterska (VO25)", url: "https://www.skolverket.se/undervisning/komvux/komvux-pa-gymnasial-niva/yrkespaket-inom-komvux/yrkespaket-inom-komvux-pa-gymnasial-niva-gy25/vocational-packages/VO25" },
  regionaltYrkesvux: { namn: "Skolverket – Statsbidrag för regionalt yrkesvux 2027", url: "https://www.skolverket.se/styrning-och-ansvar/statsbidrag/hitta-statsbidrag/statsbidrag-for-regionalt-yrkesvux-2027" },
  provning: { namn: "Skolverket – Prövning för betyg", url: "https://www.skolverket.se/styrning-och-ansvar/regler-och-ansvar/ansvar-i-skolfragor/provning-for-betyg" },
  anpassad: { namn: "Utbildningsguiden (Skolverket) – Om komvux som anpassad utbildning", url: "https://utbildningsguiden.skolverket.se/utbildning-for-vuxna/om-utbildningar-for-vuxna/om-komvux-som-anpassad-utbildning" },
  ssTitel: { namn: "Socialstyrelsen – Skyddad yrkestitel för undersköterska", url: "https://legitimation.socialstyrelsen.se/skyddad-yrkestitel-for-underskoterska/information-om-skyddad-yrkestitel/" },
  ssUtbildad: { namn: "Socialstyrelsen – Undersköterska utbildad i Sverige", url: "https://legitimation.socialstyrelsen.se/skyddad-yrkestitel-for-underskoterska/utbildad-i-sverige/" },
  behorighetGy25: { namn: "Antagning.se – Behörighet med Gy25", url: "https://www.antagning.se/sv/betyg-och-behorighet/amnesbetyg-pa-gymnasieniva-gy25/behorighet-med-gy25/" },
  behorighetKomvux: { namn: "Antagning.se – Grundläggande behörighet med examen från komvux", url: "https://www.antagning.se/sv/betyg-och-behorighet/gymnasial-vuxenutbildning/gymnasieexamen-fran-komvux/grundlaggande-behorighet/" },
  urvalUhr: { namn: "UHR – Urval med gymnasieexamen", url: "https://www.uhr.se/syv/svenska-meriter-i-antagningen/gymnasieexamen/urval/" },
  viktigaDatum: { namn: "Antagning.se – Viktiga datum", url: "https://www.antagning.se/sv/anmal-dig-sa-har/viktiga-datum/" },
  register: { namn: "Skolverket – Skolenhetsregistret (API v2)", url: "https://api.skolverket.se/skolenhetsregistret/v2/school-units" },
  planerade: { namn: "Skolverket – Planned Educations API v4 (kurstillfällen i Utbildningsguiden)", url: "https://api.skolverket.se/planned-educations/v4/adult-education-events-count" },
  jamforelsetal: { namn: "Skolverkets statistikdatabas – kommunala jämförelsetal", url: "https://statistikdatabasen.skolverket.se/PxWeb/pxweb/sv/Skolverkets_statistikdatabas/" },
  scbFolk: { namn: "SCB – Folkmängd 31 december 2024 (BE0101)", url: "https://www.statistikdatabasen.scb.se/" },
};

// ---------- CSN ----------
export const CSN = {
  // Kronor per vecka på heltid. Källa: CSN:s beloppsblad 2026 och 2027, csn.se/studiemedel.
  2026: { bidrag: 1030, lan: 2368, hogreBidrag: 2279, hogreLan: 1119, fribelopp20: 114676, fribelopp26: 80257, barn: [0, 195, 319, 384, 449] },
  2027: { bidrag: 1037, lan: 2384, hogreBidrag: 2294, hogreLan: 1127, fribelopp20: 115451, fribelopp26: 80799, barn: [0, 196, 321, 386, 451] },
};
export const CSN_NU = 2026;
export const CSN_NASTA = 2027;
/** Studietakt på komvux: verksamhetspoäng per vecka → andel av fullt studiemedel. */
export const TAKT = [
  { fran: 20, till: null, andel: 1 },
  { fran: 15, till: 19, andel: 0.75 },
  { fran: 10, till: 14, andel: 0.5 },
];
export const taktFor = (poang) => (poang >= 20 ? 1 : poang >= 15 ? 0.75 : poang >= 10 ? 0.5 : 0);
/** Veckor med studiemedel (CSN, antal veckor). */
export const VECKOR = {
  grundskola: { med: 40, utan: 80, lasSkriv: 100 },
  gymnasium: { med: 80, utan: 120 },
};
/** Lånerätt som trappas ned från 51 år (CSN, åldersgränser). Bidrag t.o.m. det år man fyller 60. */
export const LANEVECKOR_ALDER = Array.from({ length: 10 }, (_, i) => ({ alder: 51 + i, veckor: 220 - 20 * i })).filter((x) => x.veckor >= 40);
export const STUDIERESULTAT_PER_VECKA = 15;

// ---------- Verksamhetspoäng ----------
/** Förordningen (2011:1108) 2 kap. 2 §: 20 verksamhetspoäng per heltidsvecka; 800 poäng = en årsstudieplats. */
export const POANG_VECKA = 20;
export const POANG_AR = 800;
export const veckorFor = (poang, takt = 1) => Math.ceil(poang / (POANG_VECKA * takt));

// ---------- Sfi ----------
/** Kurser i nya sfi från 1 januari 2027 (SKOLFS 2026:67). Poäng bara där Skolverkets material anger dem. */
export const SFI_2027 = [
  { vag: 1, kurser: ["1A", "1B", "1C", "1D"], slut: { kurs: "1D", poang: 900 } },
  { vag: 2, kurser: ["2B", "2C", "2D"], slut: { kurs: "2D", poang: 700 } },
  { vag: 3, kurser: ["3C", "3D"], slut: { kurs: "3D", poang: 300 } },
];

// ---------- Yrkespaket (Gy25, Skolverket) ----------
export const YRKESPAKET = [
  { omrade: "Vård och omsorg", paket: [["Undersköterska", 1500], ["Vårdbiträde", 800], ["Undersköterska, påbyggnad från vårdbiträde", 700]] },
  { omrade: "Barn och fritid", paket: [["Barnskötare", 1400], ["Elevassistent", 1400], ["Personal inom funktionshinderområdet", 1500], ["Väktare", 1300]] },
  { omrade: "El och energi", paket: [["Service- och installationselektriker", 1400], ["Distributionselektriker", 1500], ["Drifttekniker it", 1100], ["Larm- och säkerhetstekniker", 800]] },
  { omrade: "Restaurang och livsmedel", paket: [["Kock", 1200], ["Bagare och konditor", 1400], ["Servitör", 1200], ["Charkuterist", 900], ["Styckare", 800]] },
  { omrade: "Bygg och anläggning", paket: [["Träarbetare", 1100], ["Murare", 1100], ["Betongarbetare", 1100], ["Anläggningsmaskinförare", 1000], ["Byggnadsmålare", 1000], ["Byggnadsplåtslagare", 600]] },
  { omrade: "Industriteknik", paket: [["Rörsvetsare", 1600], ["Plåtsvetsare (MIG/MAG, MMA eller TIG)", 1400], ["Sågverk", 1400], ["CNC-operatör metall", 1300], ["Låssmed", 700]] },
  { omrade: "Hantverk och övrigt", paket: [["Florist", 1500], ["Guldsmed", 1500]] },
];
/** Undersköterskepaketet VOXABF (SKOLFS 2025:24), gymnasiepoäng per ämne. */
export const USK_AMNEN = [
  ["Hälso- och sjukvård", 200], ["Omvårdnad", 200], ["Psykiatri", 200], ["Social omsorg", 200], ["Funktionsförmåga och funktionsnedsättning", 200],
  ["Anatomi och fysiologi", 100], ["Gerontologi och geriatrik", 100], ["Vård och omsorg – specialisering", 100], ["Svenska eller svenska som andraspråk, nivå 1", 100],
  ["Psykologi", 50], ["Samhällskunskap", 50],
];

// ---------- Högskolan ----------
export const ANMALAN = [
  { termin: "Höstterminen 2027", oppnar: "2027-03-15", sista: "2027-04-15", komplettering: "2027-06-21", besked: "2027-07-09" },
  { termin: "Vårterminen 2027", oppnar: "2026-09-15", sista: "2026-10-15", komplettering: null, besked: null },
];
