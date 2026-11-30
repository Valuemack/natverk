// simhallar.se:s egen röst för katalogmallarna (se packages/core/src/rost.js).
// Vinkel: badet som utflyktsmål – bassänger, entré och vad som finns i kommunen och runt omkring.

import { talText, veckoSammanfattning, kmText as km2, talText as tt2 } from "@natverk/core/katalog.js";
const sonText = (e) => veckoSammanfattning({ sun: e.oppettider.sun }).replace(/^sön /, "");

export const ROST = {
  enhetTitel: ({ titelNamn: n, plats, harOrt, vs, titelOrd }) => [
    `${n}${harOrt ? "" : ` ${plats}`} · ${vs ? titelOrd : "adress"}`,
    `${n} · ${vs ? "öppettider" : "adress"}`,
  ],
  enhetSvar: ({ e, adress, plats, kommun }) =>
    `${e.namn} är ${kommun.enheter.length === 1 ? `badhuset i ${kommun.namn}` : `ett av ${kommun.enheter.length} bad i ${kommun.namn}`} och ligger på ${adress || plats}.`,
  enhetBesk: ({ nara }) => ["Bassänger, entré och öppettider för bad och motionssim.", nara.length && "Fler bad i närheten.", "Kolla badtiderna innan du åker."],
  kommunSvar: ({ k, n }) => `${n === 1 ? `${k.namn} har ett badhus` : `Det finns ${n} simhallar och badhus i ${k.namn}`}. Här ser du vilka som har motionssim, äventyrsbad och vad entrén kostar där uppgiften finns.`,
  kommunBesk: ({ k }) => ["Bassänger, entré och öppettider för varje bad.", `Jämför baden i ${k.namn} och grannkommunerna.`, "Motionssim och äventyrsbad."],
  lanTitel: ({ l }) => [`Simhallar i ${l.namn} · ${l.antal} badhus`, `Simhallar i ${l.kortnamn}`],
  lanSvar: ({ l, storst }) => `${l.antal} simhallar och badhus i ${l.namn}. Flest bad har ${storst[0].namn} (${storst[0].enheter.length}).`,
  lanBesk: () => ["Alla kommuner i länet med antal bad.", "Hitta äventyrsbad, 50-metersbassänger och motionssim.", "Badtider och entré på varje badhus sida."],
  rubrik: {
    tider: () => "Badtider",
    kontakt: () => "Så hittar du dit",
    nara: (e) => `Fler bad nära ${e.namn}`,
    fler: (k) => `Andra bad i ${k.namn}`,
    alla: (k) => `Simhallar och badhus i ${k.namn}`,
    ort: (ort) => `Bad i ${ort}`,
    tidtabell: () => "Badtider i kommunen",
    grannar: () => "Badhus i kommunerna runt omkring",
    lanStorst: () => "Kommuner med flest bad",
  },
  ordning: {
    enhet: ["slot", "tider", "helg", "kontakt", "nara"],
    kommun: ["slot", "lista", "tidtabell", "grannar"],
    lan: ["tabell", "storst"],
  },
  tidNot: "Bassänger kan vara bokade för skolsim och föreningar – kolla badets schema före besöket.",
  tathet: ({ t, k }) => `${talText(t.folk)} invånare i ${k.namn}, ${t.n === 1 ? "ett bad" : `${t.n} bad`}.`,
  faq: {
    enhet: ({ e, vs, sondag, nara, kommun }) => [
      e.gatuadress && { fraga: `Hur hittar jag till ${e.namn}?`, svar: `Badet ligger på ${e.gatuadress}${e.ort ? ` i ${e.ort}` : ""}.` },
      kommun.enheter.length > 1 && { fraga: `Vilka andra bad finns i ${kommun.namn}?`, svar: kommun.enheter.filter((x) => x !== e).slice(0, 5).map((x) => x.namn).join(", ") + "." },
      vs && { fraga: `Vilka badtider har ${e.namn}?`, svar: `Anläggningen är öppen ${vs}. Motionssim och familjebad kan ha egna tider.` },
      sondag && { fraga: `Kan man bada på ${e.namn} på söndagar?`, svar: sondag.length ? `Ja, söndagar ${sonText(e)}.` : "Nej, enligt badets tider är det stängt på söndagar." },
      nara[0] && { fraga: `Vilket bad ligger närmast ${e.namn}?`, svar: `${nara[0].enhet.namn}, ${km2(nara[0].km)} bort fågelvägen.` },
    ],
    kommun: ({ k, sondag, visaTider }) => [
      visaTider && { fraga: `Vilka bad i ${k.namn} är öppna på söndagar?`, svar: sondag.length ? sondag.map((x) => x.namn).join(", ") + "." : "Inget av baden har söndagsöppet enligt deras egna tider." },
    ],
  },
  lage: ({ e, iKommunen, kommun, nara }) => `${iKommunen === 1 ? `${e.namn} är det enda badhuset i ${kommun.namn}.` : `${kommun.namn} har ${iKommunen} bad, och ${e.namn} är ett av dem.`}${nara[0] ? ` Närmaste andra bad är ${nara[0].enhet.namn} (${km2(nara[0].km)}).` : ""}`,
};
