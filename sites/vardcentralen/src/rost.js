// vårdcentralen.nu:s egen röst för katalogmallarna (se packages/core/src/rost.js).
// Vinkel: var du får vård i din kommun – vårdcentralen, dess huvudman och var närmaste alternativ finns.

import { talText, kmText, veckoSammanfattning, kmText as km2, talText as tt2 } from "@natverk/core/katalog.js";
import { arTest, noter, telefoner, avgift, listningsUrl, listningsKo, TEST_KOMMUNER } from "./lib/vag1.js";
import { kommunSvarVag1, kommunTitelVag1, kommunBeskVag1 } from "./lib/vag1-kommun.js";
// Sidor utanför seo-test.json får text byggd av det som sticker ut för just dem (lib/unik.js, 2026-12-08).
import * as U from "./lib/unik.js";
const ny = (x) => !U.fryst(x);
const sonText = (e) => veckoSammanfattning({ sun: e.oppettider.sun }).replace(/^sön /, "");

// Våg 1 (seo-test.json): svaret först, 50–80 ord, i den ordning som sidans sökfrågor efterfrågar.
const kortNamn = (e) => e.namn.replace(/,.*$/, "");
function svarVag1(e, adress, vs) {
  const N = noter(e) ?? {};
  const x = e.extra ?? {};
  const t = telefoner(e).find((p) => p.titel === "Telefonnummer") ?? telefoner(e)[0];
  const dv = x.dropin_tider ? veckoSammanfattning(x.dropin_tider) : null;
  const del = {
    tider: vs ? `Mottagningen på ${adress} har öppet ${vs}.` : `Mottagningen ligger på ${adress}.`,
    telefon: t ? `Telefonnumret är ${t.nummer}${t.tider ? ` och telefonen är öppen ${t.tider}` : ""}.` : null,
    dropin: N.dropin ? N.dropin.split(/(?<=\.)\s/)[0]
      : x.dropin === true ? `Drop-in finns${dv ? ` ${dv}` : ""}.`
      : x.dropin === false && x.dropin_endast_provtagning ? `Drop-in finns bara för provtagning${x.dropin_prov ? `: ${x.dropin_prov}` : dv ? `, ${dv}` : ""}.`
      // Rättat 2026-12-08 (granskning): tider utan angiven inriktning och blodtryckskontroll visas som de står på 1177.
      : x.dropin_okand ? `1177 visar drop-in-tider utan angiven inriktning: ${x.dropin_okand}.`
      : x.dropin_blodtryck ? `Drop-in finns bara för blodtryckskontroll, ${x.dropin_blodtryck}.`
      : x.dropin === false ? "Det finns ingen drop-in, så du behöver boka tid."
      : "1177 anger inga drop-in-tider, så ring eller boka i e-tjänsterna.",
  };
  const A = avgift(e.lan);
  const drift = x.huvudman === "privat" ? `${kortNamn(e)} drivs privat${e.kedja && !/^Region|regionen$/i.test(e.kedja) ? ` av ${e.kedja}` : ""} på uppdrag av regionen` : `${kortNamn(e)} drivs av ${e.kedja ?? "regionen"}`;
  const pris = A ? `, och ett läkarbesök kostar ${A.lakare} kronor` : "";
  const svar = [...(N.fokus ?? ["tider", "telefon", "dropin"]).map((k) => del[k]), `${drift}${pris}.`].filter(Boolean).join(" ");
  // Under 50 ord: lägg till hur man listar sig, enligt mottagningens kontaktkort på 1177.
  const lista = listningsUrl(e) ? `Du listar dig här via 1177${listningsKo(e) ? ", men mottagningen har kö för listning" : ""}.` : null;
  return lista && svar.split(/\s+/).length < 50 ? `${svar} ${lista}` : svar;
}

export const ROST = {
  enhetTitel: ({ e, titelNamn: n, plats, harOrt, vs }) => [
    arTest(e) && noter(e)?.titel,
    ...(ny(e) && !arTest(e) ? U.enhetTitlar({ e, titelNamn: n, plats, harOrt, vs }) : []),
    `${n}${harOrt ? "" : `, ${plats}`} | ${vs ? "öppet idag, adress, telefon" : "adress och telefon"}`,
    `${n}${harOrt ? "" : `, ${plats}`} | ${vs ? "öppet idag" : "kontakt"}`,
  ],
  enhetSvar: ({ e, adress, plats, vs, kommun }) => arTest(e) ? svarVag1(e, adress || plats, vs) : ny(e) ? U.enhetSvar(e, kommun, adress || plats) :
    `${e.namn} tar emot patienter på ${adress || plats}.${e.kedja && e.kedja !== e.namn ? ` Huvudman eller vårdgivare: ${e.kedja}.` : ""}${vs ? ` Mottagningen har öppet ${vs}.` : ""}`,
  enhetBesk: ({ nara, vs, e }) => !arTest(e) && ny(e) ? U.enhetBesk({ e, vs }) : arTest(e)
    ? [telefoner(e)[0] && `Telefon ${telefoner(e)[0].nummer}${telefoner(e)[0].tider ? ` (${telefoner(e)[0].tider})` : ""}.`, "Drop-in, lista dig, avgift och jour när det är stängt."]
    : [vs && "Se om mottagningen har öppet just nu.", e.kedja && `Vårdgivare: ${e.kedja}.`, nara.length && "Närmaste andra vårdcentral med avstånd.", "Vid akut sjukdom: 112."],
  kommunTitel: ({ k, n }) => [TEST_KOMMUNER.has(k.slug) && kommunTitelVag1(k, n), `Vårdcentraler i ${k.namn} | ${n} st, öppet idag`, `Vårdcentraler i ${k.namn} | ${n} st`],
  kommunSvar: ({ k, n, kedjor }) => TEST_KOMMUNER.has(k.slug) ? kommunSvarVag1(k) : ny(k) ? U.kommunSvar(k) :
    `${n === 1 ? `${k.namn} har en vårdcentral` : `Invånarna i ${k.namn} kan välja mellan ${n} vårdcentraler`}.${kedjor.length > 1 ? ` De drivs av ${kedjor.length} olika vårdgivare, oftast ${kedjor[0][0]}.` : ""}`,
  kommunBesk: ({ k }) => TEST_KOMMUNER.has(k.slug) ? kommunBeskVag1(k) : ny(k) ? U.kommunBesk(k) : ["Öppettider, vårdgivare och närmaste alternativ i grannkommunerna.", "Du får lista dig var du vill.", "Vid akut sjukdom: ring 112."],
  lanTitel: ({ l }) => [`Vårdcentraler i ${l.namn} | ${l.antal} st`, `Vårdcentraler i ${l.kortnamn}`],
  lanSvar: ({ l, perLan, talText: tt }) => `${l.namn} har ${l.antal} vårdcentraler i ${l.kommuner.length} kommuner${perLan ? `, i snitt en per ${tt(perLan)} invånare` : ""}. Region och privata vårdgivare driver dem sida vid sida.`,
  lanBesk: () => ["Antal per kommun och invånare per vårdcentral.", "Jämför täckningen mellan kommunerna i länet.", "Regionens och de privata vårdgivarnas mottagningar."],
  rubrik: {
    tider: (e) => (ny(e) && !arTest(e) ? "Öppettider" : `När har ${e.namn} öppet?`),
    kontakt: () => "Hitta dit och kontakta mottagningen",
    nara: () => "Andra vårdcentraler i närheten",
    fler: (k) => `Fler mottagningar i ${k.namn}`,
    alla: (k) => `Alla vårdcentraler i ${k.namn}`,
    ort: (ort) => `Vårdcentraler i ${ort}`,
    tidtabell: (k) => `Mottagningstider i ${k.namn}`,
    tathet: () => "Invånare per vårdcentral",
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
  // Mallmeningen om telefontider (på 1 568 sidor) är borttagen 2026-12-02; testsidorna visar i stället
  // mottagningens verkliga telefontider från 1177.
  tidNot: null,
  lage: ({ nara }) => nara[0] ? `Närmaste andra vårdcentral är ${nara[0].enhet.namn}, ${kmText(nara[0].km)} bort.` : null,
  tathet: ({ t, k }) => `På varje vårdcentral i ${k.namn} går det ${talText(t.per)} invånare. Riksgenomsnittet är ${talText(t.perRiket)}${t.perLan ? `, och i ${t.lan.namn} ${talText(t.perLan)}` : ""}. Bland ${t.antal} kommuner är ${k.namn} nummer ${t.plats} räknat per invånare.`,
  utanforIntro: () => null,
  lanTathet: ({ l, perLan, perRiket, tatast, glesast, talText: tt }) => `I ${l.namn} delar ${tt(perLan)} invånare på varje vårdcentral, mot ${tt(perRiket)} i hela landet.${tatast && glesast ? ` Bäst täckning har ${tatast.k.namn} (${tt(tatast.per)} per vårdcentral), sämst ${glesast.k.namn} (${tt(glesast.per)}).` : ""}`,
  fel: { text: "Fel uppgift?", lank: "Meddela oss" },
  faq: {
    // Enhetssidornas frågelista upprepade bara adress, tider, telefon och närmaste alternativ som redan står
    // i faktarutan, med samma fråga på upp till 682 sidor (kvalitetsspärren 2026-12-02). Borttagen; svaren
    // står kvar i sidans brödtext.
    enhet: () => [],
    kommun: ({ k, lordag }) => [
      lordag.length > 0 && { fraga: `Vilka vårdcentraler i ${k.namn} har lördagsöppet?`, svar: lordag.map((x) => x.namn).join(", ") + "." },
    ],
  },
  lage: ({ e, iKommunen, kommun, nara, perInv }) => iKommunen === 1 ? `${e.namn} är den enda vårdcentralen i ${kommun.namn}.${nara[0] ? ` Närmaste alternativ är ${nara[0].enhet.namn}, ${km2(nara[0].km)} bort.` : ""}` : `${kommun.namn} har ${iKommunen} vårdcentraler${perInv ? ` på ${tt2(kommun.folk)} invånare, i snitt ${tt2(perInv)} per mottagning` : ""}.${nara[0] ? ` Närmaste andra vårdcentral är ${nara[0].enhet.namn}, ${km2(nara[0].km)} bort.` : ""}`,
};
