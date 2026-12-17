// Källor som guiderna (och brevlåde- och ombudssidorna) delar. Varje källa är läst i sin helhet; "datum" anger källans
// eget datum och dagen då vi senast läste den.
import type { Kalla } from "./GuideMall";

const K = "läst av oss 26 november 2026";
const KS = "Läst av oss 26 november 2026";

export const KALLOR = {
  ptsMarknad2026: {
    namn: "Svensk postmarknad 2026 (PTS-ER-2026:8)",
    utgivare: "Post- och telestyrelsen (PTS)",
    url: "https://pts.se/contentassets/c427052e925a47da832852a2fdaa1749/svensk-postmarknad-2026.pdf",
    datum: `Utgiven 17 april 2026, ${K}`,
  },
  ptsVillkor2026: {
    namn: "Ändring av tillståndsvillkor för PostNord Sverige AB (dnr 25-18450)",
    utgivare: "Post- och telestyrelsen (PTS)",
    url: "https://pts.se/contentassets/6842e92663574b25989c3ba59be4ba3e/25-18450-andrade-tillstandsvillkor-for-postnord-sverige-ab.pdf",
    datum: "I kraft 16 juni 2026, läst av oss 8 december 2026",
  },
  ptsMarknad2025: {
    namn: "Svensk postmarknad 2025 (PTS-ER-2025:6)",
    utgivare: "Post- och telestyrelsen (PTS)",
    url: "https://via.tt.se/files/3236104/3881585/168077/sv",
    datum: `Utgiven 17 april 2025, ${K}`,
  },
  ptsfs: {
    namn: "PTSFS 2022:20 – föreskrifter och allmänna råd om utdelning av post",
    utgivare: "Post- och telestyrelsen (PTS)",
    url: "https://www.pts.se/contentassets/aeb1fb62e8234b0abfcf8f73d52f45bf/ptsfs-2022_20-foreskrifter-och-allmanna-rad-om-postutdelning-till-styrelsen-12-dec.pdf",
    datum: `Beslutad 12 december 2022, i kraft 1 april 2023, ${K}`,
  },
  ptsRegler: {
    namn: "Regler om postutdelning",
    utgivare: "Post- och telestyrelsen (PTS)",
    url: "https://pts.se/post/regler-om-postutdelning/",
    datum: `Uppdaterad 15 juli 2025, ${K}`,
  },
  srBrevlador: {
    namn: "Brevbärare möts av tomma brevlådor – nu försvinner 2 900 stycken",
    utgivare: "Sveriges Radio P4 Sjuhärad",
    url: "https://www.sverigesradio.se/artikel/brevbarare-mots-av-tomma-brevlador-nu-forsvinner-2-900-stycken",
    datum: `Utgiven 17 maj 2024, ${K}`,
  },
  upuSverige: {
    namn: "Postal addressing systems: Sweden",
    utgivare: "Världspostföreningen (UPU), uppgifter lämnade av PostNord",
    url: "https://www.upu.int/UPU/media/upu/PostalEntitiesFiles/addressingUnit/sweEn.pdf",
    datum: `Version 11/2024, ${K}`,
  },
  postnordUtrikesVillkor: {
    namn: "Brev Utrikes, särskilda villkor (företagskunder)",
    utgivare: "PostNord Sverige AB",
    url: "https://www.avropa.se/globalassets/bilagor/1.-aktuella-rao/postformedlingstjanster-2021/brevformedlingstjanster--2-lev/postnord/sarskilda-villkor-1a-klassbrev-utrikes-2026.pdf",
    datum: `Gäller från 1 januari 2026, ${K}`,
  },
  skvPostRattAdress: {
    namn: "Så får du posten till rätt adress",
    utgivare: "Skatteverket",
    url: "https://www.skatteverket.se/privat/folkbokforing/flyttanmalan/safardupostentillrattadress.4.3810a01c150939e893f18d65.html",
    datum: KS,
  },
  skvLagenhetsnummer: {
    namn: "Kommer lägenhetsnumret ingå i min adress?",
    utgivare: "Skatteverket",
    url: "https://www.skatteverket.se/privat/etjansterochblanketter/svarpavanligafragor/lagenhetsnummer/lagenhetsnummer/ingarlagenhetsnumretiminadress.5.1a098b721295c544e1f800023557.html",
    datum: KS,
  },
  skvSarskildPostadress: {
    namn: "Särskild postadress",
    utgivare: "Skatteverket",
    url: "https://www.skatteverket.se/privat/folkbokforing/flyttanmalan/sarskildpostadress.4.3aa8c78a1466c5845873561.html",
    datum: KS,
  },
  skvFlyttat: {
    namn: "Jag har precis flyttat. Ska jag tänka på något speciellt eller anmäla detta någonstans?",
    utgivare: "Skatteverket",
    url: "https://www.skatteverket.se/privat/etjansterochblanketter/svarpavanligafragor/flyttfolkbokforing/faqfolkbokforing/jagharprecisflyttatskajaganmaladettanagonstans.5.18e1b10334ebe8bc8000118390.html",
    datum: KS,
  },
  skvHurFlyttanmalan: {
    namn: "Hur gör jag flyttanmälan?",
    utgivare: "Skatteverket",
    url: "https://www.skatteverket.se/privat/etjansterochblanketter/svarpavanligafragor/flyttfolkbokforing/faqfolkbokforing/hurgorjagflyttanmalan.5.64a656d113f4c75970110db.html",
    datum: KS,
  },
  skvDeklDatum: {
    namn: "Datum för deklarationen 2026",
    utgivare: "Skatteverket",
    url: "https://www.skatteverket.se/privat/deklaration/datumfordeklarationen2026.4.1997e70d1848dabbac95d72.html",
    datum: KS,
  },
  skvPostaDekl: {
    namn: "Posta pappersdeklarationen senast den 22 april",
    utgivare: "Skatteverket (pressmeddelande)",
    url: "https://www.skatteverket.se/omoss/pressochmedia/pressmeddelanden/2026/2026/postapappersdeklarationensenastden22april.5.70685bee19c85dd5dd03bc8.html",
    datum: `Publicerat 13 april 2026, ${K}`,
  },
  skvSparr: {
    namn: "Spärra obehörig adressändring",
    utgivare: "Skatteverket",
    url: "https://www.skatteverket.se/privat/folkbokforing/flyttanmalan/sparraobehorigadressandring.4.361dc8c15312eff6fd2ca7c.html",
    datum: KS,
  },
  adressandring: {
    namn: "Svensk Adressändring – tjänster",
    utgivare: "Svensk Adressändring AB",
    url: "https://www.adressandring.se/",
    datum: KS,
  },
  adressandringPris: {
    namn: "Prislista",
    utgivare: "Svensk Adressändring AB",
    url: "https://www.adressandring.se/prislista",
    datum: `Priser inklusive moms, ${K}`,
  },
  diggPrivat: {
    namn: "Digital post för dig som privatperson",
    utgivare: "Myndigheten för digital förvaltning (Digg)",
    url: "https://www.digg.se/for-privatpersoner/digital-post-for-dig-som-privatperson",
    datum: `Uppdaterad 9 mars 2026, ${K}`,
  },
  diggDigitalPost: {
    namn: "Digital post",
    utgivare: "Myndigheten för digital förvaltning (Digg)",
    url: "https://www.digg.se/digitala-tjanster/digital-post",
    datum: KS,
  },
  mmpStart: {
    namn: "Min myndighetspost",
    utgivare: "Digg",
    url: "https://www.minmyndighetspost.se/",
    datum: KS,
  },
  mmpFragor: {
    namn: "Vanliga frågor och svar",
    utgivare: "Min myndighetspost (Digg)",
    url: "https://minmyndighetspost.se/kontakt/vanligafragorochsvar.106.1cceee0019692e8a30d37b.html",
    datum: KS,
  },
  kivraSkapa: {
    namn: "Skapa ett konto i mobilen",
    utgivare: "Kivra",
    url: "https://kivra.se/en/private/how-it-works/create-account-guide/cellphone",
    datum: KS,
  },
  kivraMinderariga: {
    namn: "Minderåriga i Kivra",
    utgivare: "Kivra",
    url: "https://kivra.se/en/private/how-it-works/kivra-for-under-aged",
    datum: KS,
  },
  internetstiftelsen2026: {
    namn: "Svenskarna och internet 2026 – Användning av internet och e-tjänster",
    utgivare: "Internetstiftelsen",
    url: "https://svenskarnaochinternet.se/rapporter/svenskarna-och-internet-2026/anvandning-av-internet-och-e-tjanster/",
    datum: `Rapport 2026, ${K}`,
  },
  valRostkort: {
    namn: "Röstkorten skickas digitalt vid nästa års val",
    utgivare: "Valmyndigheten (pressmeddelande)",
    url: "https://www.val.se/servicelankar/servicelankar/pressrum/nyheter--pressmeddelanden/pressmeddelande-nya/2025-10-16-rostkorten-skickas-digitalt-vid-nasta-ars-val",
    datum: `Publicerat 16 oktober 2025, ${K}`,
  },
  tv4Rostkort: {
    namn: "I dag är sista dagen att få digitalt röstkort till valet 2026",
    utgivare: "TV4",
    url: "https://www.tv4.se/artikel/7v7ChGUkJmeGuA5eXM5NG3/i-dag-aer-sista-dagen-att-fa-digitalt-roestkort-till-valet-2026",
    datum: `Utgiven 12 augusti 2026, ${K}`,
  },
  sou2024_47: {
    namn: "Digital myndighetspost (SOU 2024:47)",
    utgivare: "Regeringskansliet / Riksdagen",
    url: "https://www.riksdagen.se/sv/dokument-och-lagar/dokument/statens-offentliga-utredningar/digital-myndighetspost_hcb347/html/",
    datum: `Betänkande 2024, ${K}`,
  },
  forvaltningslagen: {
    namn: "Förvaltningslag (2017:900), 22, 44 och 45 §§",
    utgivare: "Riksdagen",
    url: "https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/forvaltningslag-2017900_sfs-2017-900/",
    datum: `Ändrad t.o.m. SFS 2025:582, ${K}`,
  },
  lagTid: {
    namn: "Lag (1930:173) om beräknande av lagstadgad tid",
    utgivare: "Riksdagen",
    url: "https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/lag-1930173-om-beraknande-av-lagstadgad-tid_sfs-1930-173/",
    datum: KS,
  },
  fkInteNojd: {
    namn: "När du tycker att Försäkringskassan har gjort fel",
    utgivare: "Försäkringskassan",
    url: "https://www.forsakringskassan.se/om-forsakringskassan/om-du-inte-ar-nojd",
    datum: `Uppdaterad 15 juli 2026, ${K}`,
  },
  ystadPostlada: {
    namn: "Kravet: Höj postlådan – annars blir det inga brev",
    utgivare: "Ystads Allehanda",
    url: "https://www.ystadsallehanda.se/ystad/kravet-hoj-postladan-annars-blir-det-inga-brev",
    datum: `Utgiven 27 oktober 2026, ${K}`,
  },
  // Lästa 17 december 2026 för guiden /guider/brevlada-eller-postombud. PostNords villkor för avtalskunder, publicerade
  // på avropa.se (postnord.se tar inte emot automatiska besök).
  postlagen: {
    namn: "Postlag (2010:1045), 1 kap. 2 § och 3 kap. 1 §",
    utgivare: "Riksdagen (via lagen.nu)",
    url: "https://lagen.nu/2010:1045",
    datum: "Läst av oss 17 december 2026",
  },
  pnVillkor1aKlass: {
    namn: "1:a-klassbrev inrikes, särskilda villkor (avtalskunder)",
    utgivare: "PostNord Sverige AB, publicerat på avropa.se",
    url: "https://www.avropa.se/globalassets/bilagor/1.-aktuella-rao/postformedlingstjanster-2021/brevformedlingstjanster--2-lev/postnord/sarskilda-villkor-1a-klassbrev-inrikes-2026.pdf",
    datum: "Gäller från 1 januari 2025, läst av oss 17 december 2026",
  },
  pnVillkorRek: {
    namn: "Rek, särskilda villkor (avtalskunder)",
    utgivare: "PostNord Sverige AB, publicerat på avropa.se",
    url: "https://www.avropa.se/globalassets/bilagor/1.-aktuella-rao/postformedlingstjanster-2021/brevformedlingstjanster--2-lev/postnord/sarskilda-villkor-rek-2026.pdf",
    datum: "Gäller från 1 januari 2026, läst av oss 17 december 2026",
  },
  pnVillkorServicePoint: {
    namn: "PostNord Service Point, särskilda villkor (avtalskunder)",
    utgivare: "PostNord Sverige AB, publicerat på avropa.se",
    url: "https://www.avropa.se/globalassets/bilagor/1.-aktuella-rao/postformedlingstjanster-2021/paketformedlingstjanster--1-lev-postnord/sarskilda-villkor-service-point-2026.pdf",
    datum: "Gäller från 1 januari 2026, läst av oss 17 december 2026",
  },
  pnVillkorVarde: {
    namn: "Värde, särskilda villkor (avtalskunder)",
    utgivare: "PostNord Sverige AB, publicerat på avropa.se",
    url: "https://www.avropa.se/globalassets/bilagor/1.-aktuella-rao/postformedlingstjanster-2021/brevformedlingstjanster--2-lev/postnord/sarskilda-villkor-varde-2026.pdf",
    datum: "Gäller från 2 maj 2025, läst av oss 17 december 2026",
  },
} satisfies Record<string, Kalla>;
