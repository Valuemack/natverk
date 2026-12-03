// badstränder.se:s egen röst för katalogmallarna (se packages/core/src/rost.js).
// Vinkel: vattnet – provtagning, klassning och var man kan bada i kommunen.
// Kommunsidornas egna avsnitt finns i components/KommunBad.astro och BadplatsAvsnitt.astro; siffrorna räknas i
// lib/kommunstat.js. Svaret först är korta meningar med kommunens egna siffror och namn – inga mallmeningar som blir
// likadana på 290 sidor. Kommunsidorna har ingen FAQ: frågorna besvaras av avsnitten (2026-12-03).
import { kommunData, grad, datumKort } from "./lib/kommunstat.js";

const lista = (v, max = 3) => {
  const a = v.slice(0, max).map((e) => e.namn), r = v.length - a.length, sep = a.some((x) => x.includes(",")) ? "; " : ", ";
  return a.length === 1 ? (r > 0 ? `${a[0]} och ${r} till` : a[0]) : `${a.slice(0, -1).join(sep)}${r > 0 ? `${sep}${a.at(-1)} och ${r} till` : ` och ${a.at(-1)}`}`;
};

export const ROST = {
  kommunTitel: ({ k, n }) => [`Badplatser i ${k.namn} – vattenprov och badtemperatur`, `Bada i ${k.namn} – ${n} badplatser och vattenprov`, `Bada i ${k.namn}: ${n} badplatser`],
  kommunSvar: ({ k, n }) => {
    const d = kommunData(k);
    const del = [n === 1 ? `${k.namn} har en badplats: ${k.enheter[0].namn}.` : `${k.namn} har ${n} badplatser.`];
    if (n > 1) del.push(d.eu.length === n ? "Alla är EU-bad." : d.eu.length ? `${d.eu.length} är EU-bad.` : "Ingen är EU-bad.");
    else del.push(d.eu.length ? "Den är EU-bad." : "Den är inget EU-bad.");
    if (d.u.n) del.push(d.u.utm === d.u.n ? `Utmärkt vatten ${d.ar}: alla klassade.` : `Utmärkt vatten ${d.ar}: ${d.u.utm} av ${d.u.n}.`);
    if (d.utmTre.length && n > 1) del.push(`Toppvatten: ${lista(d.utmTre.map((r) => r.e), 2)}.`);
    if (d.juli != null) del.push(`Juli i vattnet: ${grad(d.juli)}.`);
    if (d.prognos.length) del.push(`Prognos ${datumKort(d.prognos[0].hamtad)}: ${grad(d.prognos[0].grader)}.`);
    else if (!d.sistaAr) del.push("Inga vattenprov finns.");
    return del.join(" ");
  },
  kommunBesk: ({ k }) => ["Vattenprov, klassning och var du hittar badplatserna.", `Bada i grannkommunerna till ${k.namn}.`, "Källa: Havs- och vattenmyndigheten."],
  lanTitel: ({ l }) => [`Bada i ${l.namn}: ${l.antal} badplatser`, `Badplatser i ${l.kortnamn}`],
  lanSvar: ({ l, storst }) => `${l.antal} badplatser i ${l.namn}. ${storst[0].namn} har flest med ${storst[0].enheter.length}.`,
  lanBesk: () => ["Badplatser och provtagning i varje kommun.", "EU-baden provtas varje sommar.", "Källa: Havs- och vattenmyndigheten."],
  rubrik: {
    alla: (k) => `Badplatserna i ${k.namn}`,
    ort: (ort) => `Bada i ${ort}`,
    grannar: () => "Bada i en grannkommun",
    lanStorst: () => "Flest badplatser",
  },
  faq: { kommun: () => [] },
  ordning: {
    // Badplatserna står som egna avsnitt med ankare i sloten (components/BadplatsAvsnitt.astro), inte som core-listan.
    kommun: ["slot", "grannar"],
    lan: ["tabell", "storst"],
  },
};
