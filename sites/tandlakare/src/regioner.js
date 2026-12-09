// Folktandvårdens prislistor per region (data/ftv-prislistor.json) och privata klinikers publicerade priser
// (data/kliniker.json), sammanställda per åtgärd. Används av behandlings-, stöd- och kliniksidorna.
// Allt räknas vid bygget ur samma filer, så en siffra är densamma på alla sidor.
import { ref, LAN, median, slug } from "./priser.js";
import { betala } from "./rakna.js";
import { FTV_LAN, KLINIKER } from "./kliniker.js";

// Regionnamn som de skrivs i löptext ("Region Skåne" heter Folktandvården Skåne osv.).
const LANSNAMN = Object.fromEntries(LAN.map((l) => [l.kort, l]));

/** Alla regioner med en publicerad prislista: { kort, namn, href, url, galler, hamtad, priser }. */
export const REGIONER = Object.entries(FTV_LAN)
  .filter(([, v]) => v.priser && Object.keys(v.priser).length)
  .map(([kort, v]) => ({
    kort,
    namn: LANSNAMN[kort]?.namn ?? (kort === "Gotland" ? "Gotlands län" : kort),
    href: LANSNAMN[kort]?.href ? `${LANSNAMN[kort].href}#folktandvarden` : null,
    url: v.url, galler: v.galler_fran, hamtad: v.hamtad, priser: v.priser,
  }))
  .sort((a, b) => a.kort.localeCompare(b.kort, "sv"));

/** Regioner utan publicerad prislista (Jämtland). */
export const UTAN_LISTA = LAN.filter((l) => !REGIONER.some((r) => r.kort === l.kort)).map((l) => l.kort);

/**
 * Folktandvårdens pris för en eller flera åtgärder i varje region (bara regioner där alla koder finns).
 * Returnerar { rader: [{ region, pris, delar, ref, over, du, du67 }], min, max, med, overAntal, antal, refSumma }.
 * du = vad en 40-åring betalar som periodens första behandling, du67 = 70-åring före tandvårdsbidraget, med särskild ersättning där den kan gälla.
 */
export function regionPris(koder) {
  const refSumma = koder.reduce((s, nr) => s + (ref(nr)?.allman ?? 0), 0);
  const rader = REGIONER.filter((r) => koder.every((nr) => r.priser[nr])).map((r) => {
    const delar = Object.fromEntries(koder.map((nr) => [nr, r.priser[nr]]));
    const pris = koder.reduce((s, nr) => s + delar[nr], 0);
    return {
      region: r, pris, delar, ref: refSumma, over: pris - refSumma,
      du: betala({ koder, alder: 40, pris: delar, ste: "ingen" }),
      du67: betala({ koder, alder: 70, pris: delar, ste: "alla", bidrag: 0 }),
    };
  }).sort((a, b) => a.pris - b.pris || a.region.kort.localeCompare(b.region.kort, "sv"));
  if (!rader.length) return null;
  return {
    rader, antal: rader.length, refSumma,
    min: rader[0], max: rader.at(-1), med: median(rader.map((x) => x.pris)),
    overAntal: rader.filter((x) => x.over > 0).length, likaAntal: rader.filter((x) => x.over === 0).length,
  };
}

/** Privata kliniker (egen eller kedjans prislista) med pris för någon av koderna. */
export function privataPriser(koder) {
  const ut = [];
  for (const k of KLINIKER) {
    if (!k.priser || k.prisTyp === "ftv") continue;
    for (const nr of koder) {
      const p = k.priser[nr];
      if (p && !p.benamning && ref(nr)?.allman) ut.push({ k, nr, pris: p.pris, url: p.url, hamtad: p.hamtad, ref: ref(nr).allman, diff: Math.round(((p.pris - ref(nr).allman) / ref(nr).allman) * 100) });
    }
  }
  return ut.sort((a, b) => a.nr.localeCompare(b.nr) || a.pris - b.pris);
}

/** Folktandvårdens pris i klinikens region för samma kod, eller null. */
export const ftvPris = (lan, nr) => FTV_LAN[lan]?.priser?.[nr] ?? null;
/** "i Skåne", men "på Gotland". */
export const iReg = (kort) => (kort === "Gotland" ? "på Gotland" : `i ${kort}`);
export const regionAnkare = (kort) => `region-${slug(kort)}`;
