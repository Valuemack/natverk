// förskolor.nu:s egen röst för katalogmallarna (se packages/core/src/rost.js).
// Vinkel: föräldern som väljer förskola – huvudman, kommunens statistik och förskolorna i närområdet.

import { talText, veckoSammanfattning, kmText as km2, talText as tt2 } from "@natverk/core/katalog.js";
const sonText = (e) => veckoSammanfattning({ sun: e.oppettider.sun }).replace(/^sön /, "");

export const ROST = {
  enhetTitel: ({ titelNamn: n, e }) => [`${n}, förskola i ${e.kommun}`, `${n} (${e.kommun})`],
  enhetSvar: ({ e, adress, plats }) =>
    `${e.namn} är en ${e.typ === "kommunal förskola" ? "kommunal" : "fristående"} förskola på ${adress || plats}.`,
  enhetBesk: ({ kommun }) => ["Huvudman, adress och förskolorna närmast.", `Barngrupper och personal i ${kommun.namn} enligt Skolverket.`, "Jämför innan du söker plats."],
  lanTitel: ({ l }) => [`Förskolor i ${l.namn}: ${l.antal} i ${l.kommuner.length} kommuner`, `Förskolor i ${l.kortnamn}`],
  lanSvar: ({ l, storst }) => `${l.namn} har ${talText(l.antal)} förskolor. ${storst[0].namn} har flest, ${talText(storst[0].enheter.length)} stycken.`,
  lanBesk: () => ["Antal förskolor och invånare per förskola i varje kommun.", "Kommunala och fristående förskolor.", "Källa: Skolverket och SCB."],
  rubrik: {
    kontakt: () => "Adress och huvudman",
    nara: (e) => `Förskolor nära ${e.namn}`,
    tathet: () => "Förskolor och folkmängd",
    utanfor: () => "Förskolor i grannkommunen",
    fler: (k) => `Fler förskolor att jämföra i ${k.namn}`,
    lanTathet: (l) => `Förskoletäthet i ${l.kortnamn}`,
  },
  ordning: {
    enhet: ["slot", "kontakt", "nara", "fler"],
    lan: ["tabell", "tathet"],
  },
  tathet: ({ t, k }) => `Med ${talText(t.folk)} invånare och ${talText(t.n)} förskolor går det en förskola på ${talText(t.per)} invånare i ${k.namn}.`,
  utanforIntro: () => "Du kan söka plats i en annan kommun, men hemkommunen ansvarar för din förskoleplats.",
  lanTathet: ({ l, perLan, perRiket, talText: tt }) => `I ${l.namn} finns en förskola per ${tt(perLan)} invånare. Siffran för riket är ${tt(perRiket)}.`,
  faq: {
    enhet: ({ e, kommun, nara }) => [
      { fraga: `Är ${e.namn} kommunal eller fristående?`, svar: e.typ === "kommunal förskola" ? `Kommunal. Huvudman är ${kommun.namn} kommun.` : `Fristående${e.kedja ? `, huvudman är ${e.kedja}` : ""}.` },
      e.gatuadress && { fraga: `Var ligger ${e.namn}?`, svar: `${e.gatuadress}${e.ort ? `, ${e.ort}` : ""}.` },
      { fraga: `Hur många förskolor finns i ${kommun.namn}?`, svar: `${tt2(kommun.enheter.length)} i Skolverkets register, varav ${tt2(kommun.enheter.filter((x) => x.typ === "kommunal förskola").length)} kommunala och ${tt2(kommun.enheter.filter((x) => x.typ !== "kommunal förskola").length)} fristående.` },
      nara.length > 1 && { fraga: `Vilka förskolor ligger nära ${e.namn}?`, svar: nara.slice(0, 3).map((x) => `${x.enhet.namn} (${km2(x.km)})`).join(", ") + "." },
    ],
  },
  lage: ({ e, iKommunen, kommun, perInv, nara }) => `${kommun.namn} har ${tt2(iKommunen)} förskolor i Skolverkets register, och ${e.namn} är en av dem.${perInv ? ` Det blir en förskola per ${tt2(perInv)} invånare.` : ""}${nara.filter((x) => x.km <= 1).length ? ` Inom en kilometer ligger ${tt2(nara.filter((x) => x.km <= 1).length)} ${nara.filter((x) => x.km <= 1).length === 1 ? "förskola" : "förskolor"} till.` : ""}`,
};
