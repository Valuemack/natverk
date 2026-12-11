// Fakta per operatör som inte kommer från OpenStreetMap: priser från operatörernas egna prissidor (lästa 2026-12-09,
// se data/research-2026-12.md) och en egen inledning per operatör, skriven för just den operatören.
// Priser i kr/kWh inklusive moms. Operatörerna kan ändra priserna när som helst; sidorna anger inget giltighetsdatum.
import { tal, procent, lista } from "./site.js";

export const PRIS_LAST = "2026-12-09";

/** Lägsta–högsta pris per kWh i operatörens egen prislista (roaming räknas inte), eller null. Används i alla tabeller. */
export const prisSpann = (namn) => {
  const v = (OPFAKTA[namn]?.pris?.rader ?? []).filter(([a]) => !/^Roaming/.test(a)).flatMap(([, p]) => [...p.matchAll(/\d+,\d+/g)].map((m) => +m[0].replace(",", ".")));
  if (!v.length) return null;
  const f = (x) => x.toFixed(2).replace(".", ",");
  return Math.min(...v) === Math.max(...v) ? f(v[0]) : `${f(Math.min(...v))}–${f(Math.max(...v))}`;
};

const topLan = (o, n = 3) => lista(o.lan.slice(0, n).map(([l, c]) => `${l.replace(/s län$| län$/, "")} (${c})`));

export const OPFAKTA = {
  Mer: {
    intro: (o) => [
      `Mer är den operatör som har flest laddstationer registrerade i OpenStreetMap i Sverige: ${tal(o.antal)} stationer i ${o.kommuner} kommuner. De flesta är platser för normalladdning med Typ 2, ofta vid hotell, restauranger och arbetsplatser, medan ${o.dc.length} är snabbladdare.`,
      `Flest Mer-stationer finns i ${topLan(o)}. Jämtland ligger tvåa trots att länet har få invånare.`,
    ],
    pris: {
      rader: [["Snabbladdning natt (22–07), registrerad kund", "från 3,40"], ["Snabbladdning låg belastning (11–16, 20–22)", "från 4,68"], ["Snabbladdning hög belastning (07–11, 16–20)", "från 5,10"], ["Mer Energy (79 kr/mån)", "20 % rabatt"]],
      not: "Mer anger tidsstyrda från-priser för registrerade kunder. Drop-in med kort har ett fast pris dygnet runt, men beloppet står inte på prissidan; det fullständiga listpriset visas i Mer Connect-appen.",
      url: "https://se.mer.eco/laddstationer/priser/",
    },
  },
  "Vattenfall InCharge": {
    intro: (o) => [
      `Vattenfall InCharge har ${tal(o.antal)} stationer registrerade och finns i samtliga ${o.lan.length} län som ingår i datan. ${o.hpc.length} av stationerna är registrerade för 150 kW eller mer, och den kraftigaste ger upp till ${o.maxKw} kW.`,
      `Västra Götaland, Stockholm och Västerbotten har flest InCharge-stationer (${topLan(o)}).`,
    ],
    pris: {
      rader: [],
      not: "Vattenfall InCharge skriver att priset på de egna snabbladdarna beror på effekt och tid på dygnet och att det inte krävs abonnemang eller månadsavgift. Ett aktuellt pris per kWh står inte på sidan utan visas i appen.",
      url: "https://incharge.vattenfall.se/kunskapshubb/artiklar/priserna-pa-vara-laddstationer",
    },
  },
  "E.ON Drive": {
    intro: (o) => [
      `E.ON Drive har ${tal(o.antal)} registrerade laddstationer, och mer än hälften av dem (${o.lan[0][1]}) ligger i Skåne. Utanför Skåne har E.ON flest stationer i ${lista(o.lan.slice(1, 3).map(([l]) => l))}.`,
      `${o.dc.length} av stationerna är snabbladdare, och den kraftigaste är registrerad för ${o.maxKw} kW.`,
    ],
    pris: {
      rader: [["Direktbetalning, normalladdning (under 45 kW)", "från 4,95"], ["Direktbetalning, snabb (under 100 kW)", "från 5,59"], ["Direktbetalning, ultrasnabb (100–400 kW)", "från 6,19"], ["Appen, Member (0 kr/mån) AC / DC", "4,45 / från 5,03"], ["Appen, Plus (59 kr/mån, kampanj) AC / DC", "4,39 / från 4,99"], ["Appen, Premium (129 kr/mån, kampanj) AC / DC", "4,29 / från 4,79"]],
      not: "Kampanjpriserna för Plus och Premium gäller till och med 2026-12-31 enligt E.ON. Ordinarie månadsavgift är 109 respektive 249 kr.",
      url: "https://www.edri.com/sv-se/tariffs",
    },
  },
  Recharge: {
    intro: (o) => [
      `Recharge har ${tal(o.antal)} registrerade stationer och nästan alla, ${o.dc.length}, är snabbladdare. ${o.cha} av dem har också CHAdeMO, vilket är ovanligt många jämfört med andra operatörer.`,
      `Värmland är Recharges starkaste län med ${o.lan.find(([l]) => l.startsWith("Värmland"))?.[1] ?? 0} stationer. ${o.stationer.filter((e) => /McDonald|Max|Burger|IKEA|Espresso|Sibylla/.test(e.namn)).length} av Recharges stationer har namn efter en restaurang eller ett varuhus, som McDonald's, Max eller IKEA.`,
    ],
    pris: {
      rader: [["Normalladdning upp till 22 kW", "5,99"], ["Snabb (upp till 150 kW) och ultrasnabb (upp till 400 kW)", "6,49"], ["Med Recharge Move (79 kr/mån), snabb och ultrasnabb", "4,49"]],
      not: "Recharge skriver att priset beror på laddarens maxeffekt och på hur laddningen startas.",
      url: "https://rechargeinfra.com/se/priser/",
    },
  },
  Tesla: {
    intro: (o) => [
      `Teslas Supercharger-nät har ${tal(o.antal)} platser registrerade i OpenStreetMap, med sammanlagt ${tal(o.uttag)} angivna uttag. Det gör Tesla till den operatör som har flest uttag per plats: ${tal(o.uttag / o.antal)} i genomsnitt.`,
      `${o.ccs} av platserna har CCS, så även andra elbilar än Tesla kan ladda där. ${o.tesla} platser har dessutom Teslas äldre kontakt registrerad.`,
      `Superchargers finns i ${o.lan.length} av 21 län, och de ligger ofta längs de stora vägarna: flest finns i ${topLan(o)}.`,
    ],
    pris: { rader: [], not: "Vi har inte kunnat läsa Teslas egna prissidor, så inga priser visas här. Kontrollera priset i Tesla-appen innan du laddar.", url: null },
  },
  OKQ8: {
    // Sökordet är "okq8 laddning" (seo/sokord.md avsnitt 4); "okq8" ensamt söks för bensinkedjan.
    titel: (o) => `OKQ8 laddning – ${o.antal} laddstationer i Sverige, pris per kWh`,
    h1: "OKQ8 laddning: laddstationer i Sverige",
    intro: (o) => [
      `För laddning hos OKQ8 finns ${tal(o.antal)} egna laddstationer registrerade i ${o.kommuner} kommuner. ${o.hpc.length} av dem är registrerade för 150 kW eller mer.`,
      `OKQ8:s snabbladdare på 150–200 kW tar betalkort direkt i laddaren, enligt OKQ8:s prissida.`,
    ],
    pris: {
      rader: [["Snabbladdare 150–200 kW (även kortläsare)", "5,69"], ["Snabbladdare 50 kW (app, webb, företagskort)", "5,44"]],
      not: "OKQ8 skriver att lokala avvikelser kan förekomma.",
      url: "https://www.okq8.se/elbilsladdning/kostnad-ladda-elbil/",
    },
  },
  Ionity: {
    intro: (o) => [
      (() => {
        const ccs = o.dc.filter((e) => e.extra.kontakter.ccs).length, ovr = o.antal - o.dc.length;
        return `Ionity bygger laddstationer med snabbladdare. ${ccs === o.antal ? `Alla ${tal(o.antal)} registrerade stationer i Sverige är för likström med CCS` : `${ccs} av de ${tal(o.antal)} registrerade stationerna i Sverige är snabbladdare med CCS${ovr ? `; ${ovr} står som normalladdning utan angivna kontakter, troligen ofullständiga uppgifter i kartan` : ""}`}. ${o.hpc.length} är registrerade för 150 kW eller mer, och den kraftigaste ger ${o.maxKw} kW.`;
      })(),
      `Stationerna ligger längs de stora vägarna och är spridda över ${o.lan.length} län, med flest i ${topLan(o)}.`,
    ],
    pris: {
      rader: [["Direct (utan app, ad hoc)", "6,09"], ["Ionity Go (app)", "5,79"], ["Motion (65 kr/mån)", "4,34"], ["Power (136 kr/mån)", "3,47"]],
      not: "Ionity kallar priserna minimipriser och skriver att priset vid stationen kan vara högre. Motion och Power finns också som årsabonnemang (540 respektive 1 140 kr/år, 4,51 och 3,61 kr/kWh).",
      url: "https://www.ionity.eu/se/laddnatverk/tillgang-och-betalning",
    },
  },
  ICA: {
    intro: (o) => [
      `Laddstationerna med ICA som angiven operatör eller ägare är ${tal(o.antal)} st och ligger vid ICA-butiker. ${o.dc.length ? `Bara ${o.dc.length} av dem är snabbladdare` : "Ingen av dem är snabbladdare"}; resten är Typ 2-laddare för normalladdning medan du handlar.`,
      `Ytterligare ${o.icaAndra} stationer har ICA i namnet men en annan operatör, oftast E.ON Drive, Mer eller Eviny. De står under respektive operatör.`,
    ],
    pris: { rader: [], not: "Vi har inte hittat någon gemensam prislista för laddning hos ICA att hänvisa till.", url: null },
  },
  Eviny: {
    intro: (o) => [
      `Eviny har ${tal(o.antal)} registrerade stationer i Sverige, och ${o.dc.length} av dem är snabbladdare. Hela ${o.hpc.length} är registrerade för 150 kW eller mer, så Eviny är främst ett nät för snabbladdning längs vägarna.`,
      `Stationerna finns i ${o.lan.length} län, med flest i ${topLan(o)}.`,
    ],
    pris: {
      rader: [["Snabbladdning", "6,29"], ["Normalladdning", "4,59"]],
      not: "Eviny anger priserna för sina laddstationer i Sverige på startsidan utan att skriva om moms ingår eller om det finns start- eller minutavgifter. Aktuellt pris för varje station står i appen Bilkraft, och laddar du med en biltillverkares app eller bricka gäller den tillverkarens priser.",
      url: "https://eviny.se/",
      utanMoms: true,
    },
  },
  Virta: {
    intro: (o) => [
      `Virta står som operatör för ${tal(o.antal)} registrerade stationer i ${o.kommuner} kommuner. ${o.dc.length} är snabbladdare, och den kraftigaste är registrerad för ${o.maxKw} kW.`,
      `Blekinge har flest Virta-stationer (${o.lan.find(([l]) => l.startsWith("Blekinge"))?.[1] ?? 0}), följt av ${lista(o.lan.slice(1, 3).map(([l]) => l))}.`,
      (() => {
        // Ort med kommunen i parentes när de heter olika ("Strand i Karlstad").
        const namn = (e) => ((e.ort ?? e.kommun) === e.kommun ? e.kommun : `${e.ort} i ${e.kommun}`);
        const orter = [...o.stationer.reduce((m, e) => m.set(namn(e), (m.get(namn(e)) ?? 0) + 1), new Map())].sort((a, b) => b[1] - a[1]);
        const ac = o.stationer.filter((e) => !e.extra.dc).length;
        return `Flest Virta-stationer på en och samma ort har ${lista(orter.slice(0, 3).map(([ort, c]) => `${ort} (${c})`))}. ${ac} av de ${o.antal} stationerna är för normalladdning med växelström.`;
      })(),
    ],
    pris: { rader: [], not: "Vi har inte hittat någon gemensam prislista från Virta att hänvisa till.", url: null },
  },
  "Aimo Park": {
    intro: (o) => [
      `Aimo Park är ett parkeringsbolag, och dess ${tal(o.antal)} registrerade laddstationer ligger i parkeringshus och på parkeringsplatser. ${o.dc.length} är snabbladdare; resten är Typ 2-laddare där bilen står parkerad en längre stund.`,
      `Vid ${o.stationer.filter((e) => e.extra.parkeringsavgift).length} av stationerna är parkeringsavgift angiven i OpenStreetMap, så räkna med att betala både för parkeringen och för elen.`,
    ],
    pris: {
      rader: [],
      not: "Aimo Park publicerar ingen prislista för laddningen. Bolagets laddsajt Aimo Charge beskriver i en nyhet från 2026-09-17 tidsstyrda priser per kWh som kan anpassas för varje anläggning, så priset kan skilja mellan två parkeringar. Kontrollera priset i appen eller vid laddaren.",
      url: "https://www.aimocharge.se/om-aimocharge/nyheter/flexibla-kwh-tariffer/",
    },
  },
  "Circle K": {
    intro: (o) => [
      `Circle K har ${tal(o.antal)} egna laddstationer registrerade i ${o.kommuner} kommuner. ${o.hpc.length} är registrerade för 150 kW eller mer, och Circle K anger själv att de egna snabbladdarna ger 300–400 kW.`,
    ],
    pris: {
      rader: [["Egna laddare 300–400 kW (app och engångsbetalning)", "6,69"], ["Roaming hos Mer, växelström / likström", "6,59 / 7,09"], ["Roaming hos Mer, likström över 150 kW", "7,49"], ["Roaming hos Ionity, över 150 kW", "6,96"]],
      not: "Roamingpriserna gäller när du laddar hos Mer eller Ionity och betalar via Circle K.",
      url: "https://www.circlek.se/laddning/priser",
    },
  },
};
// Allego: ingen egen sida (21 stationer), men priset används i guiden om laddkostnad.
export const ALLEGO_PRIS = {
  rader: [["Ad hoc, växelström", "6,25"], ["Ad hoc, likström", "6,30"], ["Allego Smart (gratis app), likström", "6,00"], ["Allego Plus (9,99 euro/mån), likström", "4,40"]],
  url: "https://www.allego.eu/pricing/",
};
