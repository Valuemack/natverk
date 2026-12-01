// badstränder.se:s egen röst för katalogmallarna (se packages/core/src/rost.js).
// Vinkel: vattnet – provtagning, klassning och var man kan bada i kommunen.
// Kommunsidornas egna avsnitt finns i components/KommunBad.astro; siffrorna räknas i lib/kommunstat.js.
import { kommunData, pct, grad, datumKort } from "./lib/kommunstat.js";

const lista = (v, max = 4) => {
  const a = v.slice(0, max).map((e) => e.namn), r = v.length - a.length, sep = a.some((x) => x.includes(",")) ? "; " : ", ";
  return a.length === 1 ? (r > 0 ? `${a[0]} och ${r} till` : a[0]) : `${a.slice(0, -1).join(sep)}${r > 0 ? `${sep}${a.at(-1)} och ${r} till` : ` och ${a.at(-1)}`}`;
};

function kommunFragor({ k }) {
  const d = kommunData(k);
  const f = [];
  if (d.u.utm > 0) f.push({
    fraga: `Vilka badplatser i ${k.namn} har bäst vatten?`,
    svar: d.utmTre.length > 0
      ? `${lista(d.utmTre.map((r) => r.e))} har haft utmärkt vattenkvalitet i alla klassningar ${d.tre.at(-1)}–${d.tre[0]}. Totalt fick ${d.u.utm} av ${d.u.n} klassade badplatser i kommunen utmärkt kvalitet ${d.ar}.`
      : `I klassningen ${d.ar} fick ${d.u.utm} av ${d.u.n} badplatser utmärkt kvalitet, men ingen har haft det alla tre senaste åren.`,
  });
  if (d.juli != null) f.push({
    fraga: `Hur varmt är vattnet i ${k.namn}?`,
    svar: `I kommunens mätningar var mittvärdet ${grad(d.juli)} i juli${d.aug != null ? ` och ${grad(d.aug)} i augusti` : ""}. Den högsta uppmätta temperaturen är ${grad(d.max.vattentemp)} vid ${d.max.e.namn}.${d.prognos.length ? ` Utanför säsongen visar HaV:s prognos ${grad(d.prognos[0].grader)} vid ${d.prognos[0].e.namn} (${datumKort(d.prognos[0].hamtad)}).` : ""}`,
  });
  f.push({
    fraga: `Finns det hundbad i ${k.namn}?`,
    svar: d.hundbad.length
      ? `Ja, kommunen nämner hundbad eller en strand för hundar vid ${lista(d.hundbad)}.${d.hundforbud.length ? ` Vid ${d.hundforbud.length} andra badplatser gäller hundförbud enligt kommunen.` : ""}`
      : d.hundforbud.length
        ? `Inget hundbad nämns i HaV:s register för ${k.namn}, men hundförbud anges vid ${d.hundforbud.length} ${d.hundforbud.length === 1 ? "badplats" : "badplatser"}. Fråga kommunen om det finns hundbad som inte är registrerade badplatser.`
        : `Kommunen nämner inget hundbad i HaV:s register, men det kan finnas platser för hundar som inte är registrerade badplatser. Kommunens lokala ordningsföreskrifter avgör var hundar får vara.`,
  });
  if (d.sistaAr) f.push({
    fraga: `När tas vattenprov vid badplatserna i ${k.namn}?`,
    svar: `Proven tas under badsäsongen${d.sasong ? `, som här räknas från ${datumKort(d.sasong.start)} till ${datumKort(d.sasong.slut)}` : ""}. ${d.sistaAr.y} togs ${d.sistaAr.n} prov vid ${d.sistaAr.platser} ${d.sistaAr.platser === 1 ? "badplats" : "badplatser"}, det första ${datumKort(d.iAr[0].datum)} och det sista ${datumKort(d.iAr.at(-1).datum)}. ${d.sistaAr.otj ? `${d.sistaAr.otj} av dem var otjänliga.` : "Inget av dem var otjänligt."}`,
  });
  return f;
}

export const ROST = {
  kommunTitel: ({ k, n }) => [`Badplatser i ${k.namn} – vattenprov och badtemperatur`, `Bada i ${k.namn} – ${n} badplatser och vattenprov`, `Bada i ${k.namn}: ${n} badplatser`],
  kommunSvar: ({ k, n }) => {
    const d = kommunData(k);
    const del = [`${n === 1 ? `${k.namn} har en badplats` : `${n} badplatser i ${k.namn}`} finns i HaV:s register${d.eu.length ? `, ${d.eu.length === n ? (n === 1 ? "och den är EU-bad" : "alla EU-bad") : `varav ${d.eu.length} EU-bad`}` : ""}.`];
    if (d.u.n) del.push(d.u.utm === d.u.n ? `Alla klassade fick utmärkt vattenkvalitet ${d.ar}.` : `${d.u.utm} av ${d.u.n} klassade fick utmärkt vattenkvalitet ${d.ar} (${pct(d.u.utm, d.u.n)}).`);
    if (d.juli != null) del.push(`Vattnet höll ${grad(d.juli)} i juli, räknat som mittvärde.`);
    else if (!d.sistaAr) del.push("Det finns inga vattenprov från de senaste somrarna.");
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
  faq: { kommun: kommunFragor },
  ordning: {
    kommun: ["lista", "slot", "grannar"],
    lan: ["tabell", "storst"],
  },
};
