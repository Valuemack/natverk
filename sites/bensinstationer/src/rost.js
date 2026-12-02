// bensinstationer.nu:s egen röst för katalogmallarna (se packages/core/src/rost.js).
// Vinkel: drivmedel och pris – vad stationen säljer och kedjans listpris, inte bara öppettider.
import { kmText as km2 } from "@natverk/core/katalog.js";

export const ROST = {
  enhetTitel: ({ titelNamn: n, plats, harOrt }) => [
    `${n}${harOrt ? "" : `, ${plats}`} – drivmedel, pris och öppet`,
    `${n}${harOrt ? "" : `, ${plats}`} – drivmedel`,
  ],
  enhetSvar: ({ e, adress, plats }) =>
    `${e.kedja && e.kedja !== e.namn ? `${e.kedja}-stationen` : "Stationen"} ${e.namn} ligger på ${adress || plats}.`,
  enhetBesk: ({ e }) => ["Drivmedel, kedjans listpris och öppettider.", e.kedja && `${e.kedja}.`, "Hitta närmaste station att tanka på.", "Priser per kedja."],
  rubrik: {
    tider: () => "Stationens öppettider",
    kontakt: () => "Plats och kedja",
    nara: () => "Tanka i närheten",
    fler: (k) => `Fler stationer i ${k.namn}`,
  },
  ordning: { enhet: ["slot", "tider", "helg", "kontakt", "nara"] },
  // Bara antalet i kommunen (kommunnamnet först gör meningen unik). Täthet per invånare står på kommunsidan, inte på varje station.
  lage: ({ e, iKommunen, kommun }) => (iKommunen === 1 ? `${e.namn} är den enda stationen vi har i ${kommun.namn}.` : `${kommun.namn} har ${iKommunen} bensinstationer i vår lista.`),
  tidNot: null,
  faq: {
    // Öppettider och söndagstider står redan i tabellen ovanför; frågorna upprepade dem på över 900 sidor.
    enhet: ({ e, nara }) => [
      e.gatuadress && { fraga: `Var ligger ${e.namn}?`, svar: `På ${e.gatuadress}${e.ort ? ` i ${e.ort}` : ""}.` },
      e.kedja && { fraga: `Vilken kedja tillhör ${e.namn}?`, svar: `${e.kedja}.` },
      nara[0] && { fraga: `Var ligger närmaste andra bensinstation?`, svar: `${nara[0].enhet.namn}, cirka ${km2(nara[0].km)} från ${e.namn}.` },
    ],
  },
};
