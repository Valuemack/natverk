// biblioteken.nu:s egen röst för katalogmallarna (se packages/core/src/rost.js).
// Vinkel: folkbiblioteken som en del av kommunen – huvudbibliotek, filialer och hur tätt biblioteken ligger.
//
// Våg 1 (SEO-plan avsnitt 10, 2026-12-02): meningar som stod på hundratals sidor med samma byggnad är borta.
// Siffror som är likadana för alla kommuner visas i tabeller; i löptext står bara det som faktiskt sticker ut för
// just den kommunen (topp eller botten tio procent i landet). Sidor med en fördjupning (src/data/fordjupning)
// får egen titel, eget svar och egen beskrivning därifrån.

import { talText as tt2 } from "@natverk/core/katalog.js";
import { fordjupning, meningarAv } from "./lib/fordjupning.js";

const tal1 = (x) => (x == null ? "–" : x.toFixed(1).replace(".", ","));
const tal0 = (x) => (x == null ? "–" : String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, " "));

// Ett mått per rad: hur det formateras, och en egen mening för när kommunen hör till de högsta respektive lägsta
// tio procenten i landet. Varje mening kan alltså bara stå på ungefär var tionde kommunsida.
const MATT = {
  besok: {
    hog: ({ K, v, p, N, AR }) => `${K} hör till kommunerna med flest biblioteksbesök per invånare: ${tal1(v)} under ${AR}, plats ${p} av ${N}.`,
    lag: ({ v, p, N, AR }) => `Besöken per invånare är få jämfört med andra kommuner – ${tal1(v)} under ${AR}, plats ${p} av ${N}.`,
  },
  lan: {
    hog: ({ K, v, R }) => `Invånarna i ${K} lånar mer än nästan alla andra, ${tal1(v)} fysiska lån per person mot ${tal1(R)} i riket.`,
    lag: ({ v, R }) => `Utlåningen är låg: ${tal1(v)} fysiska lån per invånare, att jämföra med ${tal1(R)} i landet.`,
  },
  aktiva: {
    hog: ({ v, p, N }) => `Andelen aktiva låntagare, ${tal0(v)} procent av befolkningen, är bland de högsta i landet (plats ${p} av ${N}).`,
    lag: ({ v }) => `Bara ${tal0(v)} procent av invånarna lånade något under året, en av de lägsta andelarna i Sverige.`,
  },
  barnLan: {
    hog: ({ K, v, p }) => `Barn och unga i ${K} lånar flitigt: ${tal1(v)} tryckta barn- och ungdomsböcker per invånare under 18 år, plats ${p} i landet.`,
    lag: ({ v, p, N }) => `Utlåningen av barn- och ungdomsböcker ligger lågt, ${tal1(v)} per invånare under 18 år (plats ${p} av ${N}).`,
  },
  eLan: {
    hog: ({ v, R }) => `E-böcker och e-ljudböcker används ovanligt mycket – ${tal0(v)} lån per 1 000 invånare, ${tal1(v / R)} gånger rikets nivå. Så höga tal kan också bero på att kommunen räknat annorlunda än andra.`,
    lag: ({ v, R }) => `E-boksutlåningen är liten, ${tal0(v)} lån per 1 000 invånare där riket har ${tal0(R)}.`,
  },
  fjarr: {
    hog: ({ v, p, N }) => `Fjärrlånen från andra bibliotek är många: ${tal1(v)} per 1 000 invånare ger plats ${p} av ${N}.`,
    lag: ({ v, R }) => `Få böcker beställs som fjärrlån, ${tal1(v)} per 1 000 invånare mot ${tal1(R)} i riket.`,
  },
  kostnad: {
    hog: ({ v, p, N }) => `Kommunen lägger mer på biblioteken än de flesta: ${tal0(v)} kronor per invånare, plats ${p} av ${N}.`,
    lag: ({ v, p, N }) => `Biblioteken drivs med små medel jämfört med andra kommuner, ${tal0(v)} kronor per invånare och plats ${p} av ${N}.`,
  },
  arsverken: {
    hog: ({ v, R }) => `Personaltätheten är hög med ${tal1(v)} årsverken per 10 000 invånare; snittet i riket är ${tal1(R)}.`,
    lag: ({ v, R }) => `Personalen är liten i förhållande till befolkningen, ${tal1(v)} årsverken per 10 000 invånare mot ${tal1(R)} i riket.`,
  },
  stallen: {
    hog: ({ K, v }) => `Med ${tal1(v)} bemannade serviceställen per 10 000 invånare har ${K} ett av landets tätaste biblioteksnät.`,
    lag: ({ v, R }) => `Nätet av bemannade bibliotek är glest – ${tal1(v)} serviceställen per 10 000 invånare, där riket har ${tal1(R)}.`,
  },
  aktiviteter: {
    hog: ({ v, p, N }) => `Programutbudet är stort: ${tal1(v)} programtillfällen per 1 000 invånare, plats ${p} av ${N}.`,
    lag: ({ v }) => `Programverksamheten är liten med ${tal1(v)} tillfällen per 1 000 invånare.`,
  },
  timmar: {
    hog: ({ v }) => `Huvudbiblioteket har en av de längsta öppettiderna i landet, ${tal0(v)} timmar i veckan enligt KB.`,
    lag: ({ v, R }) => `Huvudbibliotekets öppettid är kort jämfört med andra kommuner: ${tal0(v)} timmar i veckan, där mittenkommunen har ${tal0(R)}.`,
  },
};

const KB_TEXT = {
  rubrik: {
    siffror: (k) => `Biblioteken i ${k.namn} i siffror`,
    utmarker: (k) => `Utmärkande för ${k.namn}`,
    tabell: (k) => `${k.namn} bredvid grannarna`,
    enhet: (k) => `${k.namn} i KB:s statistik`,
  },
  // Högst tre meningar: de mått där kommunen ligger längst ut i landets fördelning (topp/botten 10 %).
  utmarker: ({ k, t, R, AR, plats }) => {
    const kand = [];
    for (const [falt, m] of Object.entries(MATT)) {
      const p = plats(falt);
      const v = t[falt];
      if (!p || v == null) continue;
      const ref = falt === "timmar" ? R.medianTimmar : R[falt];
      const andel = p.plats / p.av;
      if (andel <= 0.1) kand.push({ hur: andel, text: m.hog({ K: k.namn, v, R: ref, p: p.plats, N: p.av, AR }) });
      else if (andel > 0.9) kand.push({ hur: 1 - andel + 1 / p.av, text: m.lag({ K: k.namn, v, R: ref, p: p.plats, N: p.av, AR }) });
    }
    return kand.sort((a, b) => a.hur - b.hur).slice(0, 3).map((x) => x.text);
  },
  tabellNot: ({ AR }) => `Källa: Kungliga biblioteket, Bibliotek ${AR}; länet och riket är summor delade med invånarna i de kommuner som redovisat uppgiften, och platsen räknas bland kommuner med uppgift.`,
  faq: () => [],
};

// Våg 2: i städer där sökningarna på stadsbiblioteket är många samlas de på EN sida (stadsbibliotekets enhetssida).
// Kommunsidan länkar dit med texten "Stadsbiblioteket i X" och har en egen titel om alla bibliotek i kommunen.
// Uppsala, Lund och Halmstad saknas med avsikt: deras kommunsidor är kontrollsidor i test biblioteken-v1.
export const STADSBIBLIOTEK = {
  "/umea/": { href: "/umea/umea-stadsbibliotek/", stad: "Umeå", not: "ligger på plan 2–4 i kulturhuset Väven vid Umeälven" },
  "/karlstad/": { href: "/karlstad/karlstads-stadsbibliotek/", stad: "Karlstad", not: "finns tillfälligt i Arkaden på Östra Torggatan 9 medan Bibliotekshuset byggs om" },
  "/jonkoping/": { href: "/jonkoping/jonkopings-stadsbibliotek/", stad: "Jönköping", not: "ligger på Dag Hammarskjölds plats 1 i centrala Jönköping" },
  "/stockholm/": { href: "/stockholm/stockholms-stadsbibliotek/", stad: "Stockholm", not: "är stängt för renovering och planeras öppna för besökare i början av 2028" },
  "/malmo/": { href: "/malmo/malmo-stadsbibliotek/", stad: "Malmö", not: "ligger på Kung Oscars väg 11 vid Slottsparken" },
  "/goteborg/": { href: "/goteborg/goteborgs-stadsbibliotek/", stad: "Göteborg", not: "ligger på Götaplatsen 3" },
  "/vaxjo/": { href: "/vaxjo/vaxjo-stadsbibliotek/", stad: "Växjö", not: "ligger på Västra Esplanaden 7" },
  "/orebro/": { href: "/orebro/orebro-bibliotek/", stad: "Örebro", not: "ligger i Kulturkvarteret, med besöksadress Fabriksgatan 4" },
  "/helsingborg/": { href: "/helsingborg/helsingborgs-stadsbibliotek/", stad: "Helsingborg", not: "finns på Carl Krooks gata 24" },
};

export const ROST = {
  kb: KB_TEXT,
  enhetTitel: ({ e, titelNamn: n, plats, harOrt, vs }) => [
    fordjupning(e.href)?.titel,
    `${n}${harOrt ? "" : `, ${plats}`}: ${vs ? "öppettider veckan" : "adress"}`,
    `${n}: ${vs ? "öppettider" : "adress"}`,
  ],
  enhetSvar: ({ e, adress, plats, kommun }) =>
    fordjupning(e.href)?.svar ??
    `${e.namn} är ett av folkbiblioteken i ${kommun.namn}${kommun.enheter.length > 1 ? ` (${kommun.enheter.length} totalt)` : ""} och finns på ${adress || plats}.`,
  enhetBesk: ({ e, kommun }) => {
    const fd = fordjupning(e.href);
    // Core inleder redan beskrivningen med namn och adress; upprepa dem inte.
    const utanUpprepning = (s) => (s.startsWith(e.namn) ? "Biblioteket" + s.slice(e.namn.length) : s)
      .replace(e.gatuadress ? ` på ${e.gatuadress}` : /^$/, "").replace(/^Biblioteket,? /, "Biblioteket ");
    return fd?.beskrivning ? meningarAv(fd.beskrivning).map(utanUpprepning) : ["Veckans öppettider och kontaktuppgifter.", `Alla bibliotek i ${kommun.namn}.`, "Från KB:s biblioteksdatabas."];
  },
  kommunTitel: ({ k, n }) => [
    fordjupning(k.href)?.titel,
    STADSBIBLIOTEK[k.href] && `Bibliotek i ${k.namn} – alla ${n} med öppettider`,
    `Bibliotek i ${k.namn}: ${n} st och deras öppettider`, `Bibliotek i ${k.namn}: ${n} st`,
  ],
  kommunSvar: ({ k, n, orter }) =>
    fordjupning(k.href)?.svar ??
    `${k.namn} kommun driver ${n === 1 ? "ett folkbibliotek" : `${n} folkbibliotek`}${orter.length > 1 ? ` på ${orter.length} orter` : ""}.`,
  kommunBesk: ({ k }) => {
    const fd = fordjupning(k.href);
    return fd?.beskrivning ? meningarAv(fd.beskrivning) : ["Huvudbibliotek och filialer med öppettider.", `Så tätt ligger biblioteken i ${k.namn} jämfört med landet.`, "Källa: KB:s biblioteksdatabas."];
  },
  lanTitel: ({ l }) => [`Folkbibliotek i ${l.namn}: alla ${l.antal}`, `Bibliotek i ${l.kortnamn}`],
  lanSvar: ({ l, storst }) => `Länets ${l.kommuner.length} kommuner har tillsammans ${l.antal} folkbibliotek. Störst nät har ${storst[0].namn} med ${storst[0].enheter.length}.`,
  lanBesk: () => ["Antal bibliotek och invånare per bibliotek i varje kommun.", "Vilken kommun har tätast biblioteksnät?", "Källa: Kungliga biblioteket."],
  rubrik: {
    tider: () => "Öppet den här veckan",
    kontakt: (e) => `Hitta till ${e.namn}`,
    fler: (k) => `Övriga bibliotek i ${k.namn}`,
    alla: (k) => `Folkbiblioteken i ${k.namn}`,
    ort: (ort) => `${ort}`,
    tidtabell: () => "Öppettider sida vid sida",
    tathet: (k) => `${k.namn} jämfört med landet`,
    utanfor: () => "Bibliotek i grannkommunerna",
    grannar: (k) => `Bibliotek runt ${k.namn}`,
    lanTathet: () => "Täthet",
    nara: () => "Bibliotek i närheten",
  },
  ordning: {
    enhet: ["tider", "slot", "kontakt", "nara", "fler"],
    kommun: ["lista", "tathet", "tidtabell", "slot"],
    lan: ["tathet", "tabell"],
  },
  // Tätheten (bibliotek per invånare) står i siffertabellen. Som löptext bara när kommunen ligger i landets ytterkant.
  tathet: ({ t, k }) => (t.plats <= 25
    ? `${t.plats === 1 ? "Ingen kommun" : t.plats === 2 ? "Bara en kommun" : `Bara ${t.plats - 1} kommuner`} har fler bibliotek per invånare än ${k.namn}, där det går ett bibliotek på ${tt2(t.per)} invånare. I hela landet är det ett på ${tt2(t.perRiket)}.`
    : t.plats > t.antal - 25
      ? `Biblioteken i ${k.namn} får dela på många invånare – ${tt2(t.per)} per bibliotek, plats ${t.plats} av ${t.antal}, mot ${tt2(t.perRiket)} i landet som helhet.`
      : null),
  utanforIntro: () => null,
  lanTathet: ({ l, perLan, perRiket, tatast, glesast, talText: tt }) => `Ett folkbibliotek per ${tt(perLan)} invånare i ${l.namn}, jämfört med ${tt(perRiket)} i riket.${tatast && glesast ? ` ${tatast.k.namn} har tätast nät och ${glesast.k.namn} glesast.` : ""}`,
  // Frågorna upprepade förut det som redan står i tabellerna ovanför (öppettider, närmaste bibliotek, övriga i
  // kommunen) på hundratals sidor. Kvar är bara det som är unikt per sida.
  faq: {
    enhet: ({ e }) => [
      e.gatuadress && { fraga: `Vilken adress har ${e.namn}?`, svar: `${e.gatuadress}${e.ort ? `, ${e.ort}` : ""}.` },
    ],
    kommun: ({ k, n, orter }) => [
      { fraga: `Hur många bibliotek har ${k.namn}?`, svar: `${n === 1 ? "Ett" : n} folkbibliotek${orter.length > 1 ? ` på ${orter.length} orter` : ""}.` },
    ],
  },
  lage: ({ e, iKommunen, kommun, perInv }) => `${e.namn} är ${iKommunen === 1 ? "kommunens enda bibliotek" : `ett av ${iKommunen} bibliotek i ${kommun.namn}`}${perInv ? `, som har ett bibliotek per ${tt2(perInv)} invånare` : ""}.`,
};
