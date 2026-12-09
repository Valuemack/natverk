// Beräkningar för sidorna /helgdagar/<helgdag>/ (våg 3, 2026-12-08, rättad efter granskning).
// Allt räknas ur kedjornas publicerade helgtider (avvikande öppettider och sparad historik) och apotekens ordinarie tider.
// Meningarna tas bara med när de skiljer just den här helgdagen från de andra (värde ≥ TROSKEL, högst tre), med
// övriga helgdagar och riket som jämförelse (mönster: brevladorna postombud/oppet.tsx). Har för få apotek
// publicerat (FA_GRANS) påstås inga andelar alls.
import { APOTEK, MED_TIDER, LAN, KOMMUNER, HELGDAGAR, UPPDATERAD, helgStatus, oppetDag, st, lista, fras } from "../site.js";
import { franIso, iso } from "@natverk/core/datum.js";
import { sistGrupp } from "./lika.js";

const kedjaAv = (a) => a.kedja ?? "Fristående";
export const FA_GRANS = 100; // färre publicerade apotek än så: inga andelar
const TROSKEL = 1.8;

/**
 * Apoteket och Apotek Hjärtat visar bara de närmaste dagarnas öppettider i sina apotekssök (Apoteket 7, Hjärtat 8 dagar
 * enligt apoteken/scripts/fetch-chains.mjs), så deras helgtider syns ungefär en vecka innan.
 */
export const VECKAN_INNAN = new Set(["Apoteket", "Apotek Hjärtat"]);
const minus = (datumIso, n) => iso(new Date(franIso(datumIso).getTime() - n * 86400000));
const mitten = (xs) => { const v = [...xs].sort((a, b) => a - b); return v.length ? v[v.length >> 1] : null; };
const timmar = (m) => { const t = Math.round(m / 30) / 2; return `${String(t).replace(".", ",")} ${t === 1 ? "timme" : "timmar"}`; };
const pct = (x) => `${Math.round(x * 100)} procent`;
const andel = (xs, f) => (xs.length ? xs.filter(f).length / xs.length : 0);
const HAR_SCHEMA = new Set(APOTEK.filter((a) => Object.keys(a.avvikande).length).map(kedjaAv));
const STORSTAD = new Set(["Stockholm", "Göteborg", "Malmö"]);

// Andel öppna per helgdag (bara helgdagar där minst FA_GRANS apotek har publicerat), för jämförelsen mellan dagarna.
const DAG = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
/** Hur mycket tidigare de öppna stänger än en vanlig samma veckodag (mittenvärde, minuter). */
const kortareDag = (s, d) => mitten(s.filter((x) => x.oppet && oppetDag(x.a, d)).map((x) => (x.a.stanger[d] ?? 0) - x.stanger).filter((m) => m > 0));
const ANDELAR = HELGDAGAR.map((h) => {
  const s = helgStatus(h.nasta);
  return { slug: h.slug, n: s.length, a: andel(s, (x) => x.oppet), kort: kortareDag(s, DAG[franIso(h.nasta).getUTCDay()]) };
}).filter((x) => x.n >= FA_GRANS);

export function helgLage(h) {
  const d = h.nasta;
  const vd = ({ 0: "söndag", 1: "måndag", 2: "tisdag", 3: "onsdag", 4: "torsdag", 5: "fredag", 6: "lördag" })[franIso(d).getUTCDay()];
  const dagNyckel = { måndag: "mon", tisdag: "tue", onsdag: "wed", torsdag: "thu", fredag: "fri", lördag: "sat", söndag: "sun" }[vd];
  const s = helgStatus(d);
  const oppna = s.filter((x) => x.oppet);
  const fa = s.length < FA_GRANS;
  const dagarKvar = Math.round((Date.parse(d) - Date.parse(UPPDATERAD)) / 86400000);
  const sist = sistGrupp(oppna, (x) => x.stanger);

  const kedjor = [...new Set(MED_TIDER.map(kedjaAv))].map((k) => {
    const kanda = s.filter((x) => kedjaAv(x.a) === k);
    return { k, antal: MED_TIDER.filter((a) => kedjaAv(a) === k).length, kanda: kanda.length, oppna: kanda.filter((x) => x.oppet).length,
      veckan: VECKAN_INNAN.has(k), runt: VECKAN_INNAN.has(k) ? minus(d, 7) : null };
  }).filter((x) => x.antal >= 5).sort((x, y) => y.antal - x.antal);
  const vantar = kedjor.filter((x) => x.veckan && x.kanda === 0 && dagarKvar > 7);
  const utanKalla = kedjor.filter((x) => !x.veckan && !HAR_SCHEMA.has(x.k));

  const lan = LAN.map((l) => {
    const x = s.filter((y) => y.a.lan === l.namn);
    const o = x.filter((y) => y.oppet);
    return { l, kanda: x.length, oppna: o.length, sist: sistGrupp(o, (y) => y.stanger) };
  }).filter((r) => r.kanda > 0);

  const kand = [];
  if (!fa) {
    const a = oppna.length / s.length;
    // A. Jämfört med övriga helgdagar med publicerade tider.
    const ovr = ANDELAR.filter((x) => x.slug !== h.slug);
    if (ovr.length >= 2) {
      const snitt = ovr.reduce((p, x) => p + x.a, 0) / ovr.length;
      const lagst = ovr.every((x) => x.a > a), hogst = ovr.every((x) => x.a < a);
      // Jämförelsen gäller bara dagar där minst FA_GRANS apotek har publicerat; säg det.
      const JUL = new Set(["julafton", "juldagen", "annandag-jul", "nyarsafton", "nyarsdagen", "trettondedag-jul"]);
      const krets = [...ovr, { slug: h.slug }].every((x) => JUL.has(x.slug)) ? "bland jul- och nyårshelgerna" : `av de helgdagar där minst ${FA_GRANS} apotek har publicerat tider`;
      const Krets = krets.charAt(0).toUpperCase() + krets.slice(1);
      const dagarna = lista(ovr.map((x) => fras(HELGDAGAR.find((y) => y.slug === x.slug).namn)));
      kand.push({ v: 1 + Math.abs(a - snitt) * 6 + (lagst || hogst ? 0.5 : 0), m: lagst
        ? `${Krets} har ${h.ord} lägst andel öppna apotek: ${pct(a)}, mot i snitt ${pct(snitt)} för ${dagarna}.`
        : hogst ? `${Krets} har ${h.ord} störst andel öppna apotek: ${pct(a)}, mot i snitt ${pct(snitt)} för ${dagarna}.`
        : `${pct(a)} av de publicerade apoteken har öppet ${h.ord}, mot i snitt ${pct(snitt)} för ${dagarna}.` });
    }
    // B. Kortare dag än vanligt.
    // Bara när dagen är tydligt kortare (minst en timme) än vad som är vanligt på övriga helgdagar.
    const tidigare = kortareDag(s, dagNyckel);
    const ovrKort = mitten(ANDELAR.filter((x) => x.slug !== h.slug && x.kort != null).map((x) => x.kort));
    if (tidigare != null && oppna.length >= 10 && ovrKort != null) kand.push({ v: 1 + (tidigare - ovrKort) / 60, m: `De som har öppet stänger i mittenfallet ${timmar(tidigare)} tidigare än en vanlig ${vd}.` });
    // C. En tid dominerar.
    const tider = new Map(); for (const x of oppna) tider.set(x.tid, (tider.get(x.tid) ?? 0) + 1);
    const [vt, vn] = [...tider].sort((p, q) => q[1] - p[1])[0] ?? [null, 0];
    if (vt && oppna.length >= 10) kand.push({ v: 1 + (vn / oppna.length) * 2, m: `${vn} av de ${oppna.length} öppna apoteken har samma tider, ${vt.toLowerCase()}.` });
    // D. Hela kommuner stängda (kräver att varje apotek i kommunen har publicerat).
    const helaStangda = KOMMUNER.filter((k) => k.medTider.length >= 2 && k.medTider.every((ap) => s.some((x) => x.a === ap && !x.oppet)));
    if (helaStangda.length) kand.push({ v: 1 + helaStangda.length / 8, m: `I ${helaStangda.length === 1 ? helaStangda[0].namn : `${helaStangda.length} kommuner, bland annat ${lista(helaStangda.slice(0, 3).map((k) => k.namn))},`} har varje apotek meddelat att det håller stängt.` });
    // E. De öppna samlas i storstäderna.
    if (oppna.filter((x) => STORSTAD.has(x.a.kommun)).length >= 3) {
      const aO = andel(oppna, (x) => STORSTAD.has(x.a.kommun)), aS = andel(s, (x) => STORSTAD.has(x.a.kommun));
      if (aS > 0) kand.push({ v: 0.5 + aO / aS / 2, m: `${oppna.filter((x) => STORSTAD.has(x.a.kommun)).length} av de ${oppna.length} öppna ligger i Stockholm, Göteborg eller Malmö, som bara står för ${pct(aS)} av de publicerade apoteken.` });
    }
    // F. Ett län sticker ut.
    const lanA = lan.filter((r) => r.kanda >= 10).map((r) => ({ ...r, a: r.oppna / r.kanda })).sort((x, y) => y.a - x.a)[0];
    if (lanA && a > 0) kand.push({ v: 0.5 + lanA.a / a / 2, m: `Störst andel öppna har ${lanA.l.namn}: ${lanA.oppna} av ${lanA.kanda} publicerade.` });
  }
  const meningar = kand.filter((x) => x.v >= TROSKEL).sort((x, y) => y.v - x.v).slice(0, 3).map((x) => x.m);

  return { s, oppna, sist, fa, dagarKvar, kedjor, vantar, utanKalla, lan, meningar, andelKand: s.length / MED_TIDER.length };
}

export { st };
