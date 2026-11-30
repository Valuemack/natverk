// komvux.nu:s egen röst för katalogmallarna (se packages/core/src/rost.js).
// Vinkel: studier för vuxna – vilka skolformer enheten har och hur man söker via hemkommunen.

import { talText, veckoSammanfattning, kmText as km2, talText as tt2 } from "@natverk/core/katalog.js";
const sonText = (e) => veckoSammanfattning({ sun: e.oppettider.sun }).replace(/^sön /, "");

export const ROST = {
  enhetTitel: ({ titelNamn: n, plats, harOrt }) => [
    `${n}${harOrt ? "" : `, ${plats}`} – komvux, sfi och kontakt`,
    `${n} – komvux och sfi`,
  ],
  enhetSvar: ({ e, adress, plats, kommun }) =>
    `${e.namn} bedriver vuxenutbildning i ${kommun.namn} och finns på ${adress || plats}.`,
  enhetBesk: ({ kommun }) => ["Skolformer, adress och kontakt.", `Så söker du komvux i ${kommun.namn}.`, "Grundläggande, gymnasial och sfi.", "Källa: Skolverket."],
  lanTitel: ({ l }) => [`Komvux i ${l.namn} – ${l.kommuner.length} kommuner`, `Komvux i ${l.kortnamn}`],
  lanSvar: ({ l }) => `Skolverkets register listar ${l.antal} enheter för vuxenutbildning i ${l.namn}. Varje kommun ansvarar för att erbjuda komvux och sfi till sina invånare.`,
  lanBesk: () => ["Enheter för komvux och sfi i varje kommun i länet.", "Ansökan görs alltid hos hemkommunen.", "Källa: Skolverkets register."],
  rubrik: {
    kontakt: () => "Kontakt och adress",
    fler: (k) => `Mer vuxenutbildning i ${k.namn}`,
    tathet: (k) => `Vuxenutbildning i ${k.namn} i siffror`,
    utanfor: () => "Vuxenutbildning i grannkommunerna",
    nara: () => "Studieorter inom pendlingsavstånd",
  },
  ordning: {
    enhet: ["slot", "kontakt", "nara", "fler"],
    lan: ["tabell"],
  },
  tathet: ({ t, k }) => `${k.namn} har ${t.n === 1 ? "en enhet" : `${t.n} enheter`} för vuxenutbildning på ${talText(t.folk)} invånare.`,
  utanforIntro: () => "Många kommuner samarbetar om vuxenutbildning. Fråga din kommun om du kan läsa i en grannkommun.",
  faq: {
    enhet: ({ e, kommun, nara }) => [
      nara.some((x) => x.enhet.kommun !== e.kommun) && { fraga: `Vilka komvuxenheter i andra kommuner ligger nära ${e.namn}?`, svar: nara.filter((x) => x.enhet.kommun !== e.kommun).slice(0, 3).map((x) => `${x.enhet.namn} i ${x.enhet.kommun} (${km2(x.km)})`).join(", ") + `. Vill du läsa där söker du ändå via ${kommun.namn} kommun, som avgör om den betalar för platsen.` },
      e.telefon && { fraga: `Vilket nummer ringer jag till ${e.namn}?`, svar: `${e.telefon}.` },
      e.gatuadress && { fraga: `Var ligger ${e.namn}?`, svar: `${e.gatuadress}${e.ort ? ` i ${e.ort}` : ""}, ${kommun.namn} kommun.` },
      { fraga: `Hur söker jag till ${e.namn}?`, svar: `Bor du i ${kommun.namn} söker du via ${kommun.namn} kommuns vuxenutbildning, även till kurser hos ${e.namn}.` },
      kommun.enheter.length > 1 && { fraga: `Finns det fler skolor för vuxna i ${kommun.namn}?`, svar: kommun.enheter.filter((x) => x !== e).slice(0, 5).map((x) => x.namn).join(", ") + "." },
    ],
  },
  lage: ({ e, iKommunen, kommun, perInv, nara }) => `${iKommunen === 1 ? `${e.namn} är den enda enheten för vuxenutbildning i ${kommun.namn} enligt Skolverket.` : `I ${kommun.namn} finns ${iKommunen} enheter för vuxenutbildning, ${e.namn} är en av dem.`}${perInv ? ` Kommunen har ${tt2(kommun.folk)} invånare, alltså en enhet per ${tt2(perInv)}.` : ""}${nara[0] ? ` Närmaste andra enhet är ${nara[0].enhet.namn}, ${km2(nara[0].km)} bort.` : ""}`,
};
