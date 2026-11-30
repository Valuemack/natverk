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
  kommunSvar: ({ k, n, orter }) => {
    const E = k.enheter, e0 = E[0];
    const pr = E.map((e) => e.extra?.priser?.vuxen).filter((x) => x != null);
    const av = E.filter((e) => e.typ === "äventyrsbad").length;
    const lang = E.filter((e) => (e.extra?.bassanger ?? []).some((b) => /50-meter/i.test(b.namn ?? ""))).map((e) => e.namn);
    const t = [n === 1
      ? `${k.namn} har ett badhus, ${e0.namn}${e0.ort && e0.ort !== k.namn ? ` i ${e0.ort}` : ""}.`
      : `I ${k.namn} finns ${n} bad${orter.length > 1 ? ` på ${orter.length} orter` : ""}${av ? `, ${av === 1 ? "ett" : av} av dem äventyrsbad` : ""}.`];
    t.push(!pr.length ? "Inget av dem visar entrépris på sin webbplats." : pr.length === 1 ? `En vuxen betalar ${pr[0]} kr i entré${n > 1 ? " på det bad som visar sitt pris" : ""}.` : Math.min(...pr) === Math.max(...pr) ? `Vuxenentrén är ${pr[0]} kr.` : `Vuxenentrén kostar mellan ${Math.min(...pr)} och ${Math.max(...pr)} kr.`);
    if (lang.length) t.push(`Långbana på 50 meter finns på ${lang.join(" och ")}.`);
    return t.join(" ");
  },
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
    tathet: (k) => `Hur många bad har ${k.namn}?`,
    utanfor: () => "Närmaste bad i andra kommuner",
    grannar: () => "Badhus i kommunerna runt omkring",
    lanStorst: () => "Kommuner med flest bad",
  },
  ordning: {
    enhet: ["slot", "tider", "helg", "kontakt", "nara"],
    kommun: ["lista", "slot", "tidtabell", "tathet", "grannar"],
    lan: ["tabell", "storst"],
  },
  tathet: ({ t, k }) => `${k.namn} har ${talText(t.folk)} invånare och ${t.n === 1 ? "ett bad" : `${t.n} bad`}${t.n > 1 ? `, alltså ett på ${talText(t.per)}` : ""}. Snittet för Sverige är ett bad per ${talText(t.perRiket)} invånare${t.perLan ? ` och för ${t.lan.namn} ett per ${talText(t.perLan)}` : ""}. Räknat per invånare hamnar ${k.namn} på plats ${t.plats} bland de ${t.antal} kommuner som har ett bad, där plats 1 har flest per person.`,
  utanforIntro: ({ t, k }) => t.utanfor[0] ? `Bor du i utkanten av ${k.namn} kan ett bad i grannkommunen ligga närmare. Närmast är ${t.utanfor[0].enhet.namn} i ${t.utanfor[0].enhet.kommun}, ungefär ${Math.round(t.utanfor[0].km)} km från kommunens mitt.` : null,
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
  // ---------- Kommunsidans egna avsnitt (components/KommunBad.astro). Varje mening bygger på kommunens data. ----------
  sim: {
    rubrik: {
      entre: (k) => `Vad kostar det att bada i ${k.namn}?`,
      bassanger: (k, n) => (n === 1 ? "Bassängerna" : `Bassängerna i ${k.namn}s bad`),
      fac: () => "Rutschkana, hopptorn eller bastu?",
      simskola: (k) => `Simskola i ${k.namn} – kursavgifter`,
      utanPris: () => "Entré i trakten",
    },
    entre: ({ k, rader, riks, lan, grannar, gratisBarn }) => {
      const p = rader.map((r) => r.vuxen).filter((x) => x != null);
      const min = Math.min(...p), max = Math.max(...p);
      const billig = rader.find((r) => r.vuxen === min), dyr = rader.find((r) => r.vuxen === max);
      const jmf = (x, m) => (x === m ? `precis som mittvärdet för landet (${m} kr)` : x < m ? `${m - x} kr under mittvärdet i landet, ${m} kr` : `${x - m} kr över landets mittvärde på ${m} kr`);
      const t = [];
      if (p.length === 1) t.push(`En vuxenbiljett på ${billig.e.namn} kostar ${min} kr – ${jmf(min, riks.vuxen)}.`);
      else if (min === max) t.push(`Alla ${p.length} bad i ${k.namn} som visar sitt pris tar ${min} kr för en vuxen.`);
      else t.push(`Lägst vuxenpris i ${k.namn} har ${billig.e.namn} med ${min} kr, och ${dyr.e.namn} är dyrast med ${max} kr. Det billigaste alternativet ligger ${jmf(min, riks.vuxen).replace(/^precis som/, "lika med")}.`);
      if (lan.median != null && lan.antal >= 3) t.push(`I ${lan.namn} är mittvärdet ${lan.median} kr, räknat på ${lan.antal} bad.`);
      const g = grannar.slice(0, 3);
      if (g.length) t.push(`Grannkommunerna: ${g.map((x) => `${x.k.namn} från ${x.p} kr`).join(", ")}.`);
      if (gratisBarn.length) t.push(`Barn badar gratis på ${gratisBarn.map((e) => e.namn).join(" och ")}.`);
      return t.join(" ");
    },
    utanPris: ({ k, n, nara }) => `${n === 1 ? "Badet" : `Inget av de ${n} baden`} i ${k.namn} ${n === 1 ? "visar inte" : "visar"} något entrépris som vi har kunnat läsa av.${nara.length ? ` Närmaste bad med publicerat pris är ${nara.map((x) => `${x.e.namn} i ${x.e.kommun} (${x.e.extra.priser.vuxen} kr för vuxen, ${Math.round(x.km)} km)`).join(" och ")}.` : ""}`,
    bassanger: ({ k, n50, n25, antal, varm, utan }) => {
      const t = [];
      if (n50) t.push(n50 === 1 ? `${k.namn} har en långbana, alltså en 50-metersbassäng.` : `Hela ${n50} av baden har 50-metersbassäng.`);
      else if (n25) t.push(`Längsta bassängen i ${k.namn} är ${n25 === 1 ? "en 25-metersbassäng" : `25 meter, på ${n25} bad`} – för långbana får du åka till en annan kommun.`);
      if (utan) t.push(`${utan === 1 ? "Ett av baden" : `${utan} av baden`} beskriver inte sina bassänger på webben.`);
      if (varm) t.push(`Varmast är ${varm.b.namn.toLowerCase()} på ${varm.e.namn} med ${String(varm.b.temp_c).replace(".", ",")} grader.`);
      return t.join(" ");
    },
    fac: ({ rader, kolumner }) => {
      const finns = kolumner.map(([key, namn]) => ({ namn, bad: rader.filter((r) => r.fac[key]).map((r) => r.e.namn) })).filter((x) => x.bad.length);
      const saknas = kolumner.filter(([key]) => !rader.some((r) => r.fac[key])).map(([, n]) => n.toLowerCase());
      const t = [];
      const unik = finns.filter((x) => x.bad.length === 1 && rader.length > 1);
      if (unik.length) t.push(unik.slice(0, 3).map((x) => `${x.namn} finns bara på ${x.bad[0]}`).join(", ") + ".");
      if (saknas.length && saknas.length < kolumner.length) t.push(`Enligt badens egna sidor saknas ${saknas.slice(0, 3).join(", ")}${saknas.length > 3 ? " med mera" : ""}.`);
      return t.join(" ");
    },
    // Enhetssidans jämförelseruta (components/BadJamfor.astro).
    enhetRubrik: (e) => `${e.namn} jämfört med andra bad`,
    enhetPris: ({ e, p, riks, lan, kommunMin, nKommun }) => {
      const d = p - riks.vuxen;
      const t = [`Vuxenbiljetten här kostar ${p} kr, ${d === 0 ? "exakt landets mittvärde" : d < 0 ? `${-d} kr mindre än mittvärdet för Sverige (${riks.vuxen} kr)` : `${d} kr mer än mittvärdet för Sverige (${riks.vuxen} kr)`}.`];
      if (lan.median != null && lan.antal >= 3) t.push(`Bland ${lan.antal} bad med pris i ${lan.namn} ligger mitten på ${lan.median} kr.`);
      if (nKommun > 1 && kommunMin != null && kommunMin < p) t.push(`Det finns ett billigare bad i ${e.kommun}, från ${kommunMin} kr.`);
      else if (nKommun > 1) t.push(`Inget annat bad i ${e.kommun} är billigare.`);
      return t.join(" ");
    },
    enhetUtanPris: ({ e, nara }) => nara ? `${e.namn} visar inget entrépris som vi kan läsa av. ${nara.e.namn}, ${Math.round(nara.km)} km bort, tar ${nara.e.extra.priser.vuxen} kr för en vuxen.` : null,
    enhetBass: ({ n50, n25, antal, lang }) => !antal ? null : n50 ? "Här finns långbana, en bassäng på 50 meter. Det har bara en liten del av landets bad." : n25 ? `Längsta bassängen är 25 meter.${lang ? ` Vill du simma långbana ligger ${lang.e.namn} i ${lang.e.kommun} närmast, cirka ${Math.round(lang.km)} km bort.` : ""}` : null,
    simskola: ({ k, barn, riks, antal }) => barn
      ? `En simskolekurs för barn kostar från ${barn.pris} kr i ${k.namn}. Bland de ${antal} kommuner där vi hittat kursavgiften är mittvärdet ${riks} kr, så det är ${barn.pris === riks ? "precis i mitten" : barn.pris < riks ? `${riks - barn.pris} kr billigare` : `${barn.pris - riks} kr dyrare`} här.`
      : `Kommunen anger avgifter för de här kurserna. Antal tillfällen per kurs skiljer sig, så jämför priset per gång.`,
  },
  lage: ({ e, iKommunen, kommun, nara }) => `${iKommunen === 1 ? `${e.namn} är det enda badhuset i ${kommun.namn}.` : `${kommun.namn} har ${iKommunen} bad, och ${e.namn} är ett av dem.`}${nara[0] ? ` Närmaste andra bad är ${nara[0].enhet.namn} (${km2(nara[0].km)}).` : ""}`,
};
