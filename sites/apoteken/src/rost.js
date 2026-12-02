// apoteken.nu:s egen röst för katalogmallarna (se packages/core/src/rost.js).
// Sedan 2026-12-02 använder enhets-, kommun- och länssidorna egna komponenter (src/components/*Sida.astro)
// utan mallmeningar. Rösten finns kvar för core-komponenter som fortfarande läser SITE.rost.
// Vinkel (likhetsgranskningen 2026-11-30): apoteken.nu är registret – vem som driver apoteket, tillstånd, kedja
// och kontakt. Allt tidsbaserat (öppet sent, söndag, helgdagar) är jourapotek.se:s uppgift och tas inte upp här.

import { talText, veckoSammanfattning, kmText as km2, talText as tt2 } from "@natverk/core/katalog.js";
const sonText = (e) => veckoSammanfattning({ sun: e.oppettider.sun }).replace(/^sön /, "");

export const ROST = {
  enhetTitel: ({ titelNamn: n, plats, harOrt }) => [
    `${n}${harOrt ? "" : ` ${plats}`} – adress, telefon och kedja`,
    `${n}${harOrt ? "" : ` ${plats}`} – adress och telefon`,
  ],
  enhetSvar: ({ e, adress, plats }) =>
    `${e.namn} är ett öppenvårdsapotek${e.kedja && e.kedja !== e.namn ? ` i ${e.kedja}-kedjan` : ""} på ${adress || plats}.${e.tillstand_fran ? ` Apoteket har haft tillstånd från Läkemedelsverket sedan ${String(e.tillstand_fran).slice(0, 4)}.` : ""}`,
  enhetBesk: ({ e, kommun }) => [
    e.kedja && `Kedja: ${e.kedja}.`,
    e.telefon && "Telefon och karta.",
    `Ett av ${kommun.enheter.length} apotek i Läkemedelsverkets register för ${kommun.namn}.`,
    "Tillståndshavare och tillståndsår.",
    "Registret stäms av varje natt.",
  ],
  kommunTitel: ({ k, n }) => [`Apotek i ${k.namn}: ${n} st, kedjor och adresser`, `Apotek i ${k.namn} (${n})`],
  kommunSvar: ({ k, n, kedjor, orter }) =>
    `Läkemedelsverkets register har ${n === 1 ? "ett öppenvårdsapotek" : `${n} öppenvårdsapotek`} i ${k.namn}${orter.length > 1 ? `, utspridda på ${orter.length} orter` : ""}.${kedjor.length > 1 ? ` ${kedjor.length} kedjor är representerade, flest ${kedjor[0][0]} med ${kedjor[0][1]}.` : kedjor.length === 1 ? ` Alla drivs av ${kedjor[0][0]}.` : ""}`,
  kommunBesk: ({ kedjor, k }) => [kedjor.length > 1 && `${kedjor.length} kedjor.`, "Adress, telefon och vem som driver varje apotek.", `Apotekstäthet i ${k.namn} jämfört med landet.`, "Källa: Läkemedelsverket."],
  lanTitel: ({ l }) => [`Apotek i ${l.namn}: ${l.antal} i ${l.kommuner.length} kommuner`, `Apotek i ${l.kortnamn}`],
  lanSvar: ({ l, storst }) => `I ${l.namn} finns ${l.antal} öppenvårdsapotek. ${storst[0].namn} har flest (${storst[0].enheter.length}), och ${l.kommuner.filter((k) => k.enheter.length === 1).length} av länets ${l.kommuner.length} kommuner har bara ett.`,
  lanBesk: () => ["Kommun för kommun, med kedjor och tillståndshavare.", "Se vilka kommuner som bara har ett apotek.", "Källa: Läkemedelsverkets register."],
  rubrik: {
    kontakt: (e) => `Om ${e.namn}`,
    tider: () => "Ordinarie öppettider",
    fler: (k) => `Andra apotek i ${k.namn}`,
    alla: (k) => `Apoteken i ${k.namn}`,
    ort: (ort) => `${ort}`,
    kedjor: (k) => `Vilka kedjor finns i ${k.namn}?`,
    tathet: (k) => `Apotekstäthet i ${k.namn}`,
    utanfor: (k) => `Apotek strax utanför ${k.namn}`,
    grannar: () => "Apotek i grannkommunerna",
    nara: () => "Närmaste apotek i registret",
    lanStorst: (l) => `Kommuner i ${l.kortnamn} med flest apotek`,
  },
  ordning: {
    enhet: ["kontakt", "slot", "tider", "nara", "fler"],
    kommun: ["lista", "kedjor", "tathet", "grannar"],
    lan: ["tabell", "storst"],
  },
  lage: ({ e, iKommunen, kommun, perInv, nara }) =>
    `${iKommunen === 1 ? `${e.namn} är det enda apoteket i ${kommun.namn} enligt Läkemedelsverket` : `Läkemedelsverket har ${iKommunen} apotek registrerade i ${kommun.namn}`}${perInv ? `, ett per ${tt2(perInv)} invånare` : ""}.${nara[0] ? ` Nästa apotek i registret är ${nara[0].enhet.namn}${nara[0].enhet.kedja ? ` (${nara[0].enhet.kedja})` : ""}, ${km2(nara[0].km)} härifrån.` : ""}`,
  tathet: ({ t, k }) => `${talText(t.folk)} personer bor i ${k.namn} och delar på ${t.n === 1 ? "ett apotek" : `${t.n} apotek`}. Snittet i landet är ett apotek per ${talText(t.perRiket)} invånare, här är det ett per ${talText(t.per)}.`,
  utanforIntro: ({ k }) => `Med få apotek i ${k.namn} kan det vara närmare till ett i grannkommunen.`,
  faq: {
    enhet: ({ e, kommun, nara }) => [
      e.gatuadress && { fraga: `Vilken adress har ${e.namn}?`, svar: `${e.gatuadress}${e.postnummer ? `, ${e.postnummer}` : ""}${e.ort ? ` ${e.ort}` : ""}.` },
      nara.length > 1 && { fraga: `Vilka apotek ligger närmast ${e.namn}?`, svar: nara.slice(0, 3).map((x) => `${x.enhet.namn}${x.enhet.kedja ? ` (${x.enhet.kedja})` : ""}, ${km2(x.km)}`).join("; ") + "." },
      (e.kedja || e.tillstandshavare) && { fraga: `Vem driver ${e.namn}?`, svar: `${e.namn} drivs av ${e.tillstandshavare ?? e.kedja}${e.tillstand_fran ? `, som fick Läkemedelsverkets tillstånd ${String(e.tillstand_fran).slice(0, 4)}` : ""}.` },
      e.telefon && { fraga: `Hur kontaktar jag ${e.namn}?`, svar: e.telefon_typ === "kundservice" ? `${e.kedja ?? "Kedjans"} kundtjänst: ${e.telefon}.` : `Ring apoteket direkt på ${e.telefon}.` },
      { fraga: `Hur många apotek finns i ${kommun.namn}?`, svar: kommun.enheter.length === 1 ? `${e.namn} är det enda.` : `${kommun.enheter.length} st. Övriga: ${kommun.enheter.filter((x) => x !== e).slice(0, 4).map((x) => x.namn).join(", ")}${kommun.enheter.length > 5 ? " med flera" : ""}.` },
    ],
    kommun: ({ k, kedjor, n }) => [
      kedjor.length > 0 && { fraga: `Vilka apotekskedjor finns i ${k.namn}?`, svar: kedjor.map(([x, c]) => `${x} (${c})`).join(", ") + "." },
      { fraga: `Hur många apotek har ${k.namn}?`, svar: `Läkemedelsverkets register listar ${n} öppenvårdsapotek i kommunen.` },
    ],
  },
};
