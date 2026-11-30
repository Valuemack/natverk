// biblioteken.nu:s egen röst för katalogmallarna (se packages/core/src/rost.js).
// Vinkel: folkbiblioteken som en del av kommunen – huvudbibliotek, filialer och hur tätt biblioteken ligger.

import { talText, veckoSammanfattning, kmText as km2, talText as tt2, tolkaIntervall } from "@natverk/core/katalog.js";
const sonText = (e) => veckoSammanfattning({ sun: e.oppettider.sun }).replace(/^sön /, "");
const tolkSon = (x) => (tolkaIntervall(x.oppettider?.sun) ?? []).length > 0;

export const ROST = {
  enhetTitel: ({ titelNamn: n, plats, harOrt, vs }) => [
    `${n}${harOrt ? "" : `, ${plats}`}: ${vs ? "öppettider veckan" : "adress"}`,
    `${n}: ${vs ? "öppettider" : "adress"}`,
  ],
  enhetSvar: ({ e, adress, plats, kommun }) =>
    `${e.namn} är ett av folkbiblioteken i ${kommun.namn}${kommun.enheter.length > 1 ? ` (${kommun.enheter.length} totalt)` : ""} och finns på ${adress || plats}.`,
  enhetBesk: ({ kommun }) => ["Veckans öppettider och kontaktuppgifter.", `Alla bibliotek i ${kommun.namn}.`, "Från KB:s biblioteksdatabas."],
  kommunTitel: ({ k, n }) => [`Bibliotek i ${k.namn}: ${n} st och deras öppettider`, `Bibliotek i ${k.namn}: ${n} st`],
  kommunSvar: ({ k, n, orter }) => `${k.namn} kommun driver ${n === 1 ? "ett folkbibliotek" : `${n} folkbibliotek`}${orter.length > 1 ? ` på ${orter.length} orter` : ""}.`,
  kommunBesk: ({ k }) => ["Huvudbibliotek och filialer med öppettider.", `Så tätt ligger biblioteken i ${k.namn} jämfört med landet.`, "Källa: KB:s biblioteksdatabas."],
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
    nara: () => "Kortast väg till ett annat bibliotek",
  },
  ordning: {
    enhet: ["tider", "slot", "kontakt", "nara", "fler"],
    kommun: ["lista", "tathet", "tidtabell", "slot"],
    lan: ["tathet", "tabell"],
  },
  tathet: ({ t, k }) => `Ett bibliotek per ${talText(t.per)} invånare gör ${k.namn} till nummer ${t.plats} av ${t.antal} kommuner. För hela Sverige är talet ${talText(t.perRiket)}.`,
  utanforIntro: () => "Lånekortet gäller ofta i hela regionen. De här biblioteken ligger närmast utanför kommungränsen.",
  lanTathet: ({ l, perLan, perRiket, tatast, glesast, talText: tt }) => `Ett folkbibliotek per ${tt(perLan)} invånare i ${l.namn}, jämfört med ${tt(perRiket)} i riket.${tatast && glesast ? ` ${tatast.k.namn} har tätast nät och ${glesast.k.namn} glesast.` : ""}`,
  faq: {
    enhet: ({ e, vs, kommun, sondag, nara }) => [
      vs && { fraga: `När är ${e.namn} öppet?`, svar: `Biblioteket har öppet ${vs}.` },
      sondag && { fraga: `Kan jag låna böcker på ${e.namn} en söndag?`, svar: sondag.length ? `Ja, biblioteket håller öppet ${sonText(e)} på söndagar.` : `Nej, söndagar är biblioteket stängt.${nara.find((x) => tolkSon(x.enhet)) ? ` ${nara.find((x) => tolkSon(x.enhet)).enhet.namn} har söndagsöppet.` : ""}` },
      nara[0] && { fraga: `Hur långt är det till närmaste andra bibliotek?`, svar: `${nara[0].enhet.namn}${nara[0].enhet.kommun && nara[0].enhet.kommun !== e.kommun ? ` i ${nara[0].enhet.kommun}` : ""} ligger ${km2(nara[0].km)} från ${e.namn}.` },
      e.gatuadress && { fraga: `Vilken adress har ${e.namn}?`, svar: `${e.gatuadress}${e.ort ? `, ${e.ort}` : ""}.` },
      kommun.enheter.length > 1 && { fraga: `Vilka andra bibliotek finns i ${kommun.namn}?`, svar: kommun.enheter.filter((x) => x !== e).slice(0, 6).map((x) => x.namn).join(", ") + "." },
    ],
    kommun: ({ k, n, orter }) => [
      { fraga: `Hur många bibliotek har ${k.namn}?`, svar: `${n === 1 ? "Ett" : n} folkbibliotek${orter.length > 1 ? ` på ${orter.length} orter` : ""}.` },
    ],
  },
  lage: ({ e, iKommunen, kommun, perInv }) => `${e.namn} är ${iKommunen === 1 ? "kommunens enda bibliotek" : `ett av ${iKommunen} bibliotek i ${kommun.namn}`}${perInv ? `, som har ett bibliotek per ${tt2(perInv)} invånare` : ""}.`,
};
