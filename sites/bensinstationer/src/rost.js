// bensinstationer.nu:s egen röst för katalogmallarna (se packages/core/src/rost.js).
// Vinkel: drivmedel och pris – vad stationen säljer och kedjans listpris, inte bara öppettider.
import { veckoSammanfattning, kmText as km2, talText as tt2 } from "@natverk/core/katalog.js";
const sonText = (e) => veckoSammanfattning({ sun: e.oppettider.sun }).replace(/^sön /, "");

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
  lage: ({ e, iKommunen, kommun, perInv }) => `${iKommunen === 1 ? `${e.namn} är den enda stationen vi har i ${kommun.namn}.` : `${kommun.namn} har ${iKommunen} bensinstationer i vår lista.`}${perInv ? ` Det motsvarar en station per ${tt2(perInv)} invånare.` : ""}`,
  tidNot: "Obemannade pumpar har ofta öppet dygnet runt även när butiken är stängd.",
  faq: {
    enhet: ({ e, sondag, nara, vs }) => [
      vs && { fraga: `Vilka tider har ${e.namn}?`, svar: `Butiken har öppet ${vs}.` },
      e.gatuadress && { fraga: `Var ligger ${e.namn}?`, svar: `På ${e.gatuadress}${e.ort ? ` i ${e.ort}` : ""}.` },
      e.kedja && { fraga: `Vilken kedja tillhör ${e.namn}?`, svar: `${e.kedja}.` },
      sondag && { fraga: `Går det att tanka på ${e.namn} på söndag?`, svar: sondag.length ? `Ja, stationen har öppet söndagar ${sonText(e)}.` : "Butiken har stängt på söndagar, men obemannade pumpar kan vara öppna." },
      nara[0] && { fraga: `Var ligger närmaste andra bensinstation?`, svar: `${nara[0].enhet.namn}, cirka ${km2(nara[0].km)} från ${e.namn}.` },
    ],
  },
};
