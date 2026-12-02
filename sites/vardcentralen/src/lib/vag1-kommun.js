// Våg 1, spår B: de tre kommunsidor som hade flest visningar i Search Console (28 dagar till 2026-12-01):
// Örebro (40), Lund (37) och Skellefteå (37). Kommunsidan blir huvudsidan med varje vårdcentral som eget
// avsnitt. Fakta per mottagning: kontaktkortet på 1177 (hämtat 2026-11-19), sammanfattat med egna ord.
// Jourmottagningarnas tider: deras kontaktkort på 1177, lästa 2026-12-02.
import { harOppettider, veckoSammanfattning } from "@natverk/core/katalog.js";
import { avgift } from "./vag1.js";

export const JOUR_KOMMUN = {
  orebro: {
    namn: "Vårdcentralsjouren Örebro", adress: "Wadköpingsvägen 36, Örebro",
    url: "https://www.1177.se/hitta-vard/kontaktkort/Vardcentralsjouren-Orebro/",
    tider: "måndag–fredag 17–21, lördag och söndag 9–21",
    text: "Jouren delar entré med Skebäcks vårdcentral. Du checkar in själv i receptionen och tar hissen till plan 2. Mottagningen tar inte emot drop-in; sjukvårdsrådgivning får du på 1177. Den är till för dig som blir sjuk på kvällen eller helgen och inte kan vänta till nästa vardag.",
    region: "I Region Örebro län registrerar 1177 dessutom samtliga vårdcentraler som närakut, eftersom de tar emot akuta besvär dagtid.",
  },
  lund: {
    namn: "Kvälls- och helgmottagningen Lund", adress: "Entrégatan 3, Lund", telefon: "077-162 50 00",
    url: "https://www.1177.se/hitta-vard/kontaktkort/Kvalls-och-helgmottagningen-Lund/",
    tider: "vardagar 17–21, lördag, söndag och helgdagar 10–21",
    text: "Mottagningen ligger vid apoteket på sjukhusområdet och har drop-in under öppettiderna. Telefonen 077-162 50 00 svarar vardagar 16.30–21 och helger 9.15–21; ringer du först kan de ge råd eller boka in en tid. Flera vårdcentraler i Lund anger samma nummer som sin jourtid.",
    region: null,
  },
  skelleftea: {
    namn: "Primärvårdsjour Skellefteå", adress: "akutmottagningen, Skellefteå lasarett",
    url: "https://www.1177.se/hitta-vard/kontaktkort/Primarvardsjour-Skelleftea/",
    tider: "vardagar 18–20, lördag och söndag 9–20",
    text: "Jouren finns på akutmottagningen vid Skellefteå lasarett och är till för dig som behöver bedömas innan hälsocentralen öppnar igen men inte behöver sjukhusets resurser. Enligt 1177 ska du ringa 1177 för bedömning och hänvisning först.",
    region: "Hälsocentralerna i Västerbotten har enligt regionen öppet dagtid på vardagar.",
  },
};

// Egna anteckningar per mottagning (1177-kortet, hämtat 2026-11-19).
export const ENHET_NOT = {
  "brickebackens-vardcentral-orebro": "Ligger i Brickebackens centrum. Drop-in tar bara emot akuta besvär.",
  "capio-vardcentral-haga-orebro": "Under en provperiod till februari 2027 får du ingen bokad telefontid när du väljer knappval till till exempel fysioterapeut, kurator, BVC eller barnmorska. I stället ringer de upp senast nästa helgfria vardag. Sjuksköterskerådgivningen fungerar som vanligt.",
  "eyra-vardcentral": "Ny privat vårdcentral som öppnar 1 februari 2027. Du kan redan nu ställa dig i kö för att bli listad där när den öppnar, och fram till dess söker du vård på den vårdcentral där du är listad i dag.",
  "mitt-i-stan-vardcentral-orebro": "Drop-in till läkare måndag–torsdag 10.00–11.30 och drop-in för provtagning måndag–torsdag 08.30–11.00, enligt mottagningens meddelande på 1177 (gäller året ut).",
  "odensbackens-vardcentral": "Innanför entrén går du till höger och checkar in på skärmen, som visar vilket väntrum du ska till. Samma provperiod med uppringning som på Capio Haga gäller här.",
  "skebacks-vardcentral-orebro": "E-bokningen till bedömningsmottagningen är stängd tills vidare. Använd 1177 direkt eller ring. Vårdcentralsjouren har samma entré.",
  "tybble-vardcentral-orebro": "Har en drop-in-mottagning för dig som är 75 år eller äldre.",
  "varberga-vardcentral-orebro": "Ingång genom entré A. Fysioterapin har flyttat till Karla vårdcentral på Älvtomtagatan 30 men har kvar sitt telefonnummer, 019-602 29 75.",
  "vivalla-lundby-vardcentral-orebro": "Ambulansintaget ligger på baksidan, på samma sida som badets entré. Den 16, 23 och 30 december 2026 har mottagningen bara drop-in klockan 08–10.",
  "angens-vardcentral-orebro": "Provtagningen har öppet vardagar 08–10 och dessutom måndag och torsdag 13–15.",
  "mikaeli-vardcentral-orebro": "Provtagningen har drop-in; fasteprov före klockan 10 kräver att du fastar från klockan 22 kvällen innan.",
  "karla-vardcentral-orebro": "Mottagningen ligger på våning 1 och tar sedan 2026 också emot Varbergas fysioterapipatienter.",
  "adolfsbergs-vardcentral-orebro": "Barnavårdscentral finns i samma hus.",
  "vardcentralen-dalby": "Ligger nära Dalby centrum. Arbetsterapeut, dietist, fysioterapeut och rehabkoordinator har egna direktnummer.",
  "vardcentralen-getingen": "Ligger bredvid apoteket på sjukhusområdet, nära Kvälls- och helgmottagningen.",
  "vardcentralen-linero-ostra-torn": "Busshållplatsen heter Lund Linero torg. Drop-in tar emot bland annat akuta öron- och ögonbesvär, feber och halsont, allergi, urinvägsinfektion, sår och misstänkta frakturer.",
  "vardcentralen-masen": "Busshållplatsen heter Lund Måsens vårdcentral. Parkeringen intill betalas bara med parkeringsapp.",
  "vardcentralen-norra-faladen": "Närmaste busshållplats är Lund Fäladstorget. Fysioterapeut, arbetsterapeut och rehabkoordinator har egna nummer.",
  "vardcentralen-nobbelov": "Närmaste busshållplats är Lund Nöbbelövs torg. Drop-in till sjuksköterska vardagar 09.15–11.00 för besvär som har pågått kortare än två veckor. Äldremottagningen för dig över 80 har öppet onsdagar 14–16.",
  "vardcentralen-sankt-lars": "Stadsbuss 6 stannar vid Lund Sankt Lars parkering. Mottagningen finns i byggnad 6.",
  "vardcentralen-sodertull": "Busshållplatsen heter Lund Södertull Vårdcentral. Det finns tre parkeringsplatser i garaget under huset.",
  "vardcentralen-sodra-sandby": "Närmaste busshållplats är Södra Sandby Centrum.",
  "kry-vardcentral-laurentii": "Vaccin mot pneumokocker är gratis från det år du fyller 65. Boka genom att ringa sjuksköterskorna på 046-280 57 00.",
  "vardcentralen-sankt-hans-lund": "Drivs av Praktikertjänst och anger Kvälls- och helgmottagningens nummer som jourtid.",
  "erikslids-halsocentral": "Ligger i centrala Skellefteå norr om järnvägen. Buss 1, 2 och 10 stannar vid Erikslid centrum.",
  "kage-halsocentral": "Du kan kontakta hälsocentralen dygnet runt och få en telefontid då de ringer upp dig.",
  "lovangers-halsocentral": "Uteblir du eller avbokar senare än 24 timmar före besöket kostar det 550 kronor, även med frikort. Avboka dygnet runt på 090-785 91 20 eller på 1177.",
  "moro-backe-halsocentral": "Här arbetar ingen barnmorska. Hälsocentralen hänvisar till barnmorskemottagningen på Skellefteå lasarett.",
  "ursvikens-halsocentral": "Har ingen drop-in, bara tidsbokning.",
  "burea-halsocentral": "Meddelar att receptförnyelse just nu tar längre tid än de fem arbetsdagar som utlovas. Provtagningen har ingen drop-in.",
};

const oppna = (k) => k.enheter.filter(harOppettider);
export const kommunTitelVag1 = (k) => ({
  orebro: `Vårdcentral i Örebro – ${oppna(k).length} öppna, drop-in, telefon och jour`,
  lund: `Vårdcentral i Lund – ${oppna(k).length} st, drop-in och kvällsmottagning`,
  skelleftea: `Vårdcentral i Skellefteå – ${oppna(k).length} hälsocentraler och jour`,
})[k.slug];

export function kommunSvarVag1(k) {
  const A = avgift(k.enheter[0]?.lan);
  const n = oppna(k).length;
  const dropin = k.enheter.filter((e) => e.extra?.dropin === true).length;
  const privat = k.enheter.filter((e) => e.extra?.huvudman === "privat").length;
  if (k.slug === "orebro") return `I Örebro kommun finns ${n} vårdcentraler i drift, ${privat - 1} av dem privata, och en ny, Eyra, öppnar 1 februari 2027. Alla har öppet vardagar och ingen på helgen. ${dropin} har drop-in enligt 1177. Kvällar och helger har Vårdcentralsjouren på Wadköpingsvägen 36 öppet, men utan drop-in. Ett läkarbesök kostar ${A.lakare} kronor, lika på alla vårdcentraler i länet, och väljer du inte själv listas du på den närmaste.`;
  if (k.slug === "lund") return `I Lunds kommun finns ${n} vårdcentraler: ${n - privat} drivs av Region Skåne och ${privat} av privata vårdgivare. Alla har öppet vardagar 8–17. ${dropin} har drop-in för besök enligt 1177. Kvällar och helger tar Kvälls- och helgmottagningen på Entrégatan 3 emot, vardagar 17–21 och helger 10–21. Ett läkarbesök kostar ${A.lakare} kronor, och väljer du inte själv listas du på vårdcentralen närmast hemmet.`;
  if (k.slug === "skelleftea") return `Skellefteå kommun har ${n} hälsocentraler, alla drivna av Region Västerbotten: fyra i tätorten och resten i Boliden, Bureå, Burträsk, Byske, Kåge, Lövånger och Ursviken. De har öppet vardagar och stänger senast 17. Kvällar och helger finns Primärvårdsjouren på lasarettets akutmottagning, dit 1177 hänvisar. Ett läkarbesök kostar ${A.lakare} kronor, och väljer du inte själv tillhör du hälsocentralen där du är folkbokförd.`;
  return null;
}
export const kommunBeskVag1 = (k) => [
  `Telefontider, drop-in och läge för varje ${k.slug === "skelleftea" ? "hälsocentral" : "vårdcentral"}.`,
  `${JOUR_KOMMUN[k.slug].namn}: ${JOUR_KOMMUN[k.slug].tider}.`,
];
export const vs = (e) => (e.oppettider ? veckoSammanfattning(e.oppettider) : null);
