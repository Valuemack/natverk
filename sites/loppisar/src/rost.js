// loppisar.nu:s egen röst för katalogmallarna (se packages/core/src/rost.js).
// Vinkel: second hand och välgörenhet – vem som driver butiken, vad den tar emot och vart pengarna går.

import { talText, veckoSammanfattning, kmText as km2, talText as tt2 } from "@natverk/core/katalog.js";
const sonText = (e) => veckoSammanfattning({ sun: e.oppettider.sun }).replace(/^sön /, "");

export const ROST = {
  enhetTitel: ({ titelNamn: n, plats, harOrt, vs }) => [
    `${n}${harOrt ? "" : ` ${plats}`}: ${vs ? "öppet och vad de tar emot" : "adress och gåvor"}`,
    `${n}${harOrt ? "" : ` ${plats}`}: ${vs ? "öppet" : "adress"}`,
  ],
  enhetSvar: ({ e, adress, plats }) =>
    `${e.namn} säljer begagnat på ${adress || plats}.${e.kedja && e.kedja !== e.namn ? ` Butiken drivs av ${e.kedja}.` : ""}`,
  enhetBesk: ({ kommun }) => ["Öppettider, vad butiken tar emot och vart överskottet går.", `Mer second hand i ${kommun.namn}.`, "Uppgifter från organisationerna själva."],
  rubrik: {
    tider: () => "När är butiken öppen?",
    kontakt: () => "Hitta till butiken",
    fler: (k) => `Mer second hand i ${k.namn}`,
    tathet: (k) => `Second hand per invånare i ${k.namn}`,
    utanfor: () => "Loppisar strax utanför kommunen",
    nara: () => "Gör en loppisrunda – butiker i närheten",
  },
  ordning: { enhet: ["tider", "helg", "slot", "kontakt", "nara", "fler"] },
  lage: ({ e, iKommunen, kommun, nara }) => `${iKommunen === 1 ? `${e.namn} är den enda second hand-butiken vi har listad i ${kommun.namn}.` : `Vi har ${iKommunen} second hand-butiker listade i ${kommun.namn}.`}${nara.filter((x) => x.km <= 3).length > 1 ? ` ${nara.filter((x) => x.km <= 3).length} av dem ligger inom tre kilometer, så det går att besöka flera på samma runda.` : ""}`,
  tathet: ({ t, k }) => {
    const jmf = (per, ref) => (!ref ? null : per < ref * 0.85 ? "tätare än" : per > ref * 1.15 ? "glesare än" : "ungefär lika tätt som");
    const riket = jmf(t.per, t.perRiket), lan = t.lan && jmf(t.per, t.perLan);
    const topp = t.plats && t.antal ? (t.plats <= Math.ceil(t.antal / 10) ? `bland de tio procent av landets kommuner som har flest` : t.plats > t.antal - Math.ceil(t.antal / 4) ? `bland den fjärdedel av kommunerna som har minst` : null) : null;
    return `${k.namn} har ${t.n === 1 ? "en butik" : `${t.n} butiker`} för second hand på ${talText(t.folk)} invånare${t.per ? `, alltså en per ${talText(t.per)}` : ""}.`
      + (riket ? ` Det är ${riket} i landet som helhet, där det går en butik på ${talText(t.perRiket)} invånare` : "")
      + (lan && t.perLan ? `, och ${lan === "ungefär lika tätt som" ? "i nivå med" : lan} ${t.lan.namn} (en per ${talText(t.perLan)}).` : riket ? "." : "")
      + (t.plats && t.antal ? ` Räknat per invånare hamnar ${k.namn} på plats ${t.plats} av de ${t.antal} kommuner där vi har butiker${topp ? `, ${topp} butiker` : ""}.` : "");
  },
  utanforIntro: () => "Fler butiker finns på bekvämt avstånd i grannkommunerna.",
  fel: { text: "Har butiken stängt eller ändrat tider?", lank: "Hör av dig" },
  faq: {
    enhet: ({ e, vs, sondag, nara }) => [
      vs && { fraga: `När har ${e.namn} öppet?`, svar: `Butiken har öppet ${vs}. Sommaruppehåll och helger kan ge andra tider.` },
      e.kedja && e.kedja !== e.namn && { fraga: `Vem driver ${e.namn}?`, svar: `Butiken drivs av ${e.kedja}.` },
      sondag && { fraga: `Går det att fynda på ${e.namn} på söndagar?`, svar: sondag.length ? `Ja, söndagar ${sonText(e)}.` : "Nej, butiken håller stängt på söndagar." },
      nara.length > 1 && { fraga: `Vilka loppisar ligger nära ${e.namn}?`, svar: nara.slice(0, 3).map((x) => `${x.enhet.namn} (${km2(x.km)})`).join(", ") + "." },
    ],
  },
};
