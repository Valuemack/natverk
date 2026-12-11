// simhallar.se:s egen röst för katalogmallarna (se packages/core/src/rost.js).
// Vinkel: badet som utflyktsmål – bassänger, entré och vad som finns i kommunen och runt omkring.
//
// Kvalitetsspärren (scripts/seo/kvalitet.mjs) flaggar meningar som står på mer än 5 % av sidorna när namn och
// siffror tagits bort. Därför: jämförelser som bara byter namn och tal visas som tabellrader (data), inte som
// mallmeningar, och meningar skrivs bara där de bär något som skiljer sidorna åt (vilka bassänger och
// faciliteter som finns). Generiska frågor som sidan redan svarar på i tabellerna är borttagna.

import { talText } from "@natverk/core/katalog.js";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fryst } from "./lib/frys.js";

// Skribentomgång 2 (2026-12-11): på oskyddade badsidor som inte är frysta heter tidsrubriken "{namn} öppettider", och
// en sida utan öppettider får en metabeskrivning som inte lovar några (granskning omgång 1, SEO).
const OSKYDDADE = new Set(JSON.parse(readFileSync(resolve(process.cwd(), "data/oskyddade-badsidor.json"), "utf8")).sidor);
const fri = (e) => !!e?.href && OSKYDDADE.has(e.href) && !fryst(e.href);

// "25-metersbassäng, bastu och simskola" – listan styrs av badets data och skiljer sig därför mellan sidorna.
const ochLista = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} och ${xs.at(-1)}`);
const FAC_ORD = { rutschkana: "rutschkana", hopptorn: "hopptorn", varmbassang: "varmvattenbassäng", babysim: "babysim", simskola: "simskola", bastu: "bastu", relax: "relaxavdelning", gym: "gym", utomhusbassang: "utomhusbassäng", vattengympa: "vattengympa", cafe: "café" };
const badetHar = (e) => {
  const b = (e.extra?.bassanger ?? []).filter((x) => x.namn);
  const lang = b.some((x) => x.langd_m === 50 && !/bubbel|barn|plask|varm/i.test(x.namn)) ? "50-metersbassäng" : b.some((x) => x.langd_m === 25) ? "25-metersbassäng" : null;
  const fac = Object.entries(FAC_ORD).filter(([k]) => e.extra?.faciliteter?.[k] === true).map(([, v]) => v);
  return [lang, ...fac].filter(Boolean).slice(0, 5);
};

export const ROST = {
  // extra.status_text/status_titel (data/fakta-rattelser.json): badets läge enligt en daterad officiell källa
  // (tillfälligt stängt, ny ägare utan badtider). Det står då först i titel, svar och metabeskrivning.
  enhetTitel: ({ e, titelNamn: n, plats, harOrt, vs, titelOrd }) => [
    ...(e?.extra?.status_titel ? [e.extra.status_titel] : []),
    `${n}${harOrt ? "" : ` ${plats}`} · ${vs ? titelOrd : "adress"}`,
    `${n} · ${vs ? "öppettider" : "adress"}`,
  ],
  // extra.ligger_i: ortnamn utan gatuadress efter rättelse (Särna). Övriga svar orörda: många skyddade sidor säger "ligger på <ort>".
  enhetSvar: ({ e, adress, plats, kommun }) =>
    `${e.extra?.status_text ? `${e.extra.status_text} ` : ""}${e.namn} är ${kommun.enheter.length === 1 ? `badhuset i ${kommun.namn}` : `ett av ${kommun.enheter.length} bad i ${kommun.namn}`} och ligger ${e.extra?.ligger_i ? "i" : "på"} ${adress || plats}.`,
  // extra.fryst_besk: skyddade sidor som fick kartpunkt 2026-12-09 behåller metabeskrivningen (utan "Fler bad i närheten").
  // Med status_text lovar metan inga öppettider: bara statusmeningarna (så många som ryms).
  enhetBesk: ({ e, nara }) => (e?.extra?.status_text ? e.extra.status_text.split(/(?<=[.!?])\s+/)
    : fri(e) && !e.oppettider ? ["Adress, bassänger och entré där badet anger dem.", nara.length && "Fler bad i närheten.", "Badtiderna publiceras av badet självt."]
    : ["Bassänger, entré och öppettider för bad och motionssim.", nara.length && !e?.extra?.fryst_besk && "Fler bad i närheten.", "Kolla badtiderna innan du åker."]),
  kommunSvar: ({ k, n, orter }) => {
    const E = k.enheter, e0 = E[0];
    const pr = E.map((e) => e.extra?.priser?.vuxen).filter((x) => x != null);
    if (n === 1) {
      const har = badetHar(e0);
      return `${e0.namn}${e0.ort && e0.ort !== k.namn ? ` i ${e0.ort}` : ""} är badet i ${k.namn}${har.length ? `, med ${ochLista(har)}` : ""}.${pr.length ? ` Entré för vuxen: ${pr[0]} kr.` : ""}`;
    }
    // Stängda bad (extra.tillfalligt_stangd) nämns inte som äventyrsbad i svaret (Kiruna, granskning 2026-12-09).
    const av = E.filter((e) => e.typ === "äventyrsbad" && e.extra?.tillfalligt_stangd !== true).map((e) => e.namn);
    const t = [`${k.namn} har ${n} bad${orter.length > 1 ? ` på ${orter.length} orter` : ""}.`];
    if (av.length) t.push(`${ochLista(av)} ${av.length === 1 ? "är äventyrsbad" : "är äventyrsbad"}.`);
    if (pr.length > 1 && Math.min(...pr) !== Math.max(...pr)) t.push(`Vuxenentré ${Math.min(...pr)}–${Math.max(...pr)} kr.`);
    else if (pr.length) t.push(`Vuxenentré ${pr[0]} kr.`);
    return t.join(" ");
  },
  kommunBesk: ({ k }) => ["Bassänger, entré och öppettider för varje bad.", `Jämför baden i ${k.namn} och grannkommunerna.`, "Motionssim och äventyrsbad."],
  lanTitel: ({ l }) => [`Simhallar i ${l.namn} · ${l.antal} badhus`, `Simhallar i ${l.kortnamn}`],
  // Delar flera kommuner förstaplatsen nämns alla (granskning 2026-12-09, Uppsala län).
  lanSvar: ({ l, storst }) => { const max = storst[0].enheter.length, forst = storst.filter((k) => k.enheter.length === max).map((k) => k.namn);
    return `${l.antal} simhallar och badhus i ${l.namn}. Flest bad har ${forst.length > 1 ? `${forst.slice(0, -1).join(", ")} och ${forst.at(-1)}` : forst[0]} (${max}${forst.length > 1 ? " vardera" : ""}).`; },
  lanBesk: () => ["Alla kommuner i länet med antal bad.", "Hitta äventyrsbad, 50-metersbassänger och motionssim.", "Badtider och entré på varje badhus sida."],
  rubrik: {
    tider: (e) => (fri(e) ? `${e.namn} öppettider` : "Badtider"),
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
    // Badtiderna först (svaret), sedan jämförelser och de utbyggda avsnitten (2026-12-09).
    enhet: ["tider", "slot", "helg", "kontakt", "nara"],
    kommun: ["lista", "slot", "tidtabell", "tathet", "grannar"],
    lan: ["tabell", "storst"],
  },
  // Täthet per invånare visas som tabell i KommunBad (Bad per invånare), inte som mening.
  tathet: () => null,
  utanforIntro: () => null,
  faq: {
    enhet: () => [],
    kommun: () => [],
  },
  // ---------- Kommunsidans egna avsnitt (components/KommunBad.astro). Text bara där datan skiljer sidorna åt. ----------
  sim: {
    rubrik: {
      entre: (k) => `Entré i ${k.namn}`,
      bassanger: (k, n) => (n === 1 ? "Bassängerna" : `Bassänger i ${k.namn}`),
      fac: () => "Rutschkana, hopptorn eller bastu?",
      simskola: (k) => `Simskola i ${k.namn}`,
      utanPris: () => "Entré i trakten",
      jamfor: (k) => `${k.namn} jämfört`,
    },
    // Unika faciliteter i kommunen: vilka och var styrs helt av datan.
    fac: ({ rader, kolumner }) => {
      const unik = kolumner.map(([key, namn]) => ({ namn, bad: rader.filter((r) => r.fac[key]).map((r) => r.e.namn) })).filter((x) => x.bad.length === 1 && rader.length > 1);
      // Facilitetsdatan är bara true eller okänd, så texten säger vad badens uppgifter visar, aldrig att något saknas ("bara på" borttaget 2026-12-09).
      return unik.length ? unik.slice(0, 3).map((x) => `${x.namn} enligt badens uppgifter: ${x.bad[0]}.`).join(" ") : "";
    },
    // Enhetssidans jämförelseruta (components/BadJamfor.astro): rubrik; själva jämförelsen är en tabell.
    enhetRubrik: (e) => `${e.namn} jämfört med andra bad`,
  },
  lage: () => null,
  talText,
};
