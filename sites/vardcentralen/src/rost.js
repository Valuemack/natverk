// vårdcentralen.nu:s egen röst för katalogmallarna (se packages/core/src/rost.js).
// Vinkel: var du får vård i din kommun – vårdcentralen, dess huvudman och var närmaste alternativ finns.

import { talText, kmText, veckoSammanfattning, kmText as km2, talText as tt2 } from "@natverk/core/katalog.js";
const sonText = (e) => veckoSammanfattning({ sun: e.oppettider.sun }).replace(/^sön /, "");

export const ROST = {
  enhetTitel: ({ titelNamn: n, plats, harOrt, vs }) => [
    `${n}${harOrt ? "" : `, ${plats}`} | ${vs ? "öppet idag, adress, telefon" : "adress och telefon"}`,
    `${n}${harOrt ? "" : `, ${plats}`} | ${vs ? "öppet idag" : "kontakt"}`,
  ],
  enhetSvar: ({ e, adress, plats, vs }) =>
    `${e.namn} tar emot patienter på ${adress || plats}.${e.kedja && e.kedja !== e.namn ? ` Huvudman eller vårdgivare: ${e.kedja}.` : ""}${vs ? ` Mottagningen har öppet ${vs}.` : ""}`,
  enhetBesk: ({ nara, vs, e }) => [vs && "Se om mottagningen har öppet just nu.", e.kedja && `Vårdgivare: ${e.kedja}.`, nara.length && "Närmaste andra vårdcentral med avstånd.", "Vid akut sjukdom: 112."],
  kommunTitel: ({ k, n }) => [`Vårdcentraler i ${k.namn} | ${n} st, öppet idag`, `Vårdcentraler i ${k.namn} | ${n} st`],
  kommunSvar: ({ k, n, kedjor }) =>
    `${n === 1 ? `${k.namn} har en vårdcentral` : `Invånarna i ${k.namn} kan välja mellan ${n} vårdcentraler`}.${kedjor.length > 1 ? ` De drivs av ${kedjor.length} olika vårdgivare, oftast ${kedjor[0][0]}.` : ""} Du kan lista dig på vilken vårdcentral du vill, även i en annan kommun.`,
  kommunBesk: () => ["Öppettider, vårdgivare och närmaste alternativ i grannkommunerna.", "Du får lista dig var du vill.", "Vid akut sjukdom: ring 112."],
  lanTitel: ({ l }) => [`Vårdcentraler i ${l.namn} | ${l.antal} st`, `Vårdcentraler i ${l.kortnamn}`],
  lanSvar: ({ l, perLan, talText: tt }) => `${l.namn} har ${l.antal} vårdcentraler i ${l.kommuner.length} kommuner${perLan ? `, i snitt en per ${tt(perLan)} invånare` : ""}. Region och privata vårdgivare driver dem sida vid sida.`,
  lanBesk: () => ["Antal per kommun och invånare per vårdcentral.", "Jämför täckningen mellan kommunerna i länet.", "Regionens och de privata vårdgivarnas mottagningar."],
  rubrik: {
    tider: (e) => `När har ${e.namn} öppet?`,
    kontakt: () => "Hitta dit och kontakta mottagningen",
    nara: () => "Andra vårdcentraler i närheten",
    fler: (k) => `Fler mottagningar i ${k.namn}`,
    alla: (k) => `Alla vårdcentraler i ${k.namn}`,
    ort: (ort) => `Vårdcentraler i ${ort}`,
    tidtabell: (k) => `Mottagningstider i ${k.namn}`,
    tathet: (k) => `Hur många invånare per vårdcentral i ${k.namn}?`,
    utanfor: () => "Närmaste vårdcentraler i grannkommunerna",
    grannar: () => "Grannkommuner",
    lanTathet: (l) => `Vårdcentraler per invånare i ${l.kortnamn}`,
    lanStorst: () => "Flest vårdcentraler",
  },
  ordning: {
    enhet: ["tider", "helg", "kontakt", "nara", "slot"],
    kommun: ["lista", "tidtabell", "slot", "tathet", "grannar"],
    lan: ["tabell", "tathet", "storst"],
  },
  tidNot: "Telefontider och drop-in kan skilja sig från mottagningens öppettider.",
  lage: ({ nara }) => nara[0] ? `Närmaste andra vårdcentral är ${nara[0].enhet.namn}, ${kmText(nara[0].km)} bort.` : null,
  tathet: ({ t, k }) => `På varje vårdcentral i ${k.namn} går det ${talText(t.per)} invånare. Riksgenomsnittet är ${talText(t.perRiket)}${t.perLan ? `, och i ${t.lan.namn} ${talText(t.perLan)}` : ""}. Bland ${t.antal} kommuner är ${k.namn} nummer ${t.plats} räknat per invånare.`,
  utanforIntro: ({ k, t }) => `${k.namn} har ${t.n === 1 ? "bara en vårdcentral" : `${t.n} vårdcentraler`}. Du får lista dig även i grannkommunen – här är de närmaste.`,
  lanTathet: ({ l, perLan, perRiket, tatast, glesast, talText: tt }) => `I ${l.namn} delar ${tt(perLan)} invånare på varje vårdcentral, mot ${tt(perRiket)} i hela landet.${tatast && glesast ? ` Bäst täckning har ${tatast.k.namn} (${tt(tatast.per)} per vårdcentral), sämst ${glesast.k.namn} (${tt(glesast.per)}).` : ""}`,
  fel: { text: "Har mottagningen flyttat eller bytt namn?", lank: "Meddela oss" },
  faq: {
    enhet: ({ e, vs, nara, sondag, kommun }) => [
      e.gatuadress && { fraga: `Var ligger ${e.namn}?`, svar: `Mottagningen finns på ${e.gatuadress}${e.ort ? `, ${e.ort}` : ""} i ${kommun.namn}.` },
      vs && { fraga: `Vilka tider har ${e.namn} öppet?`, svar: `Mottagningen har öppet ${vs}.${sondag && !sondag.length ? " Söndagar är det stängt." : ""}` },
      e.kedja && e.kedja !== e.namn && { fraga: `Vem driver ${e.namn}?`, svar: `Vårdgivare är ${e.kedja}.` },
      e.telefon && { fraga: `Vilket nummer ringer jag till ${e.namn}?`, svar: `${e.telefon}. Vid akut sjukdom ringer du 112, och för sjukvårdsrådgivning 1177.` },
      nara[0] && { fraga: `Finns det fler vårdcentraler nära ${e.namn}?`, svar: `Ja, närmast är ${nara[0].enhet.namn} (${km2(nara[0].km)})${nara[1] ? ` och ${nara[1].enhet.namn} (${km2(nara[1].km)})` : ""}.` },
    ],
    kommun: ({ k, n, lordag }) => [
      { fraga: `Hur många vårdcentraler finns i ${k.namn}?`, svar: `${n === 1 ? "En" : n} enligt regionernas uppgifter.` },
      lordag.length > 0 && { fraga: `Vilka vårdcentraler i ${k.namn} har lördagsöppet?`, svar: lordag.map((x) => x.namn).join(", ") + "." },
    ],
  },
  lage: ({ e, iKommunen, kommun, nara, perInv }) => iKommunen === 1 ? `${e.namn} är den enda vårdcentralen i ${kommun.namn}.${nara[0] ? ` Närmaste alternativ är ${nara[0].enhet.namn}, ${km2(nara[0].km)} bort.` : ""}` : `${kommun.namn} har ${iKommunen} vårdcentraler${perInv ? ` på ${tt2(kommun.folk)} invånare, i snitt ${tt2(perInv)} per mottagning` : ""}.${nara[0] ? ` Närmaste andra vårdcentral är ${nara[0].enhet.namn}, ${km2(nara[0].km)} bort.` : ""}`,
};
