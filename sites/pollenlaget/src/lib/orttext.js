// Egna texter per mätort (src/data/orttexter.js) med siffror som hämtas ur samma data som tabellerna.
// Texterna är skrivna för hand utifrån vad som sticker ut på orten (jämförelser mot landsdelen, riket och grannorterna),
// men varje siffra och varje datum står som en token som slås upp här. Saknas uppgiften stoppas bygget, så att text och
// tabeller aldrig kan visa olika siffror (REGLER-AGENTER: "Siffror ska stämma mellan sidor").
//
// Tokens ({...}, valfritt @ort för en annan mätort, t.ex. {start:bjork:2026@gavle}):
//   start|topp|slut:slag:år   säsongens start, topp och slut (5–95-procentsregeln), "3 maj"
//   toppv|summa|hoga|mattl:slag:år   toppvärde, säsongssumma (korn/m³), dagar med höga resp. minst måttliga halter
//   max:slag / maxd:slag      ortens högsta dygnsvärde för slaget alla år, och dess datum ("14 maj 2024")
//   fm:slag:år                första dagen med minst måttliga halter
//   m.hoga|m.mattliga|m.matdagar:år   dagar med höga / minst måttliga halter av allergipollen, mätdagar
//   m.sistahog:år             sista dagen med höga halter av allergipollen ("9 juli")
//   mp.forsta|mp.sista:år     mätperiodens första och sista dag
//   p.antal|p.forsta|p.sista|p.slut:år   prognosarkivet: antal prognoser, första och sista prognosens startdag, sista giltighetsdag
//   p.fh:slag:år / p.hd:slag:år   första prognosdag med höga halter av slaget / antal sådana prognosdagar
//   p.hdsum:slag              prognosdagar med höga halter av slaget, alla år i arkivet sammanlagt
//   vs:hassel|al:år           första dagen med minst ett pollenkorn av hassel eller al
//   sp.over|sp.med:svamp:år / sp.topp:svamp / sp.toppd:svamp   mögelsporer
import { REGIONER, TYPER, kalenderFor, datumText } from "../site.js";
import { fakta, MANADER, tal } from "./fakta.js";
import PROG from "../data/prognosarkiv.json";

export const PROGNOS_AR = PROG._meta.ar;
export const prognosAr = (r) => PROG.orter[r.slug] ?? {};
/** Säsongens sista ortsprognos (senaste året i arkivet): den sista giltighetsdagen för någon ort, räknad på ett ställe
 *  och använd på alla sidor (startsidan, ortsidorna, pollenkalendern). Den nationella riskprognosen räknas inte här. */
export const SISTA_ORTPROGNOS = (() => {
  const ar = PROG._meta.ar.at(-1);
  const l = Object.values(PROG.orter).map((a) => a[ar]).filter(Boolean);
  return { ar, slut: l.map((x) => x.slut).sort().at(-1), start: l.map((x) => x.sista).sort().at(-1) };
})();
/** Första meddelandet (utan nivåer) och första prognosen med nivåer för det senaste året, för alla orter sammantaget. */
export const FORSTA_PROGNOS = (() => {
  const ar = PROG._meta.ar.at(-1);
  const l = Object.values(PROG.orter).map((a) => a[ar]).filter(Boolean);
  return { ar, meddelande: l.map((x) => x.forstaMeddelande).filter(Boolean).sort()[0] ?? null, forsta: l.map((x) => x.forsta).sort()[0] };
})();
/** Månaden eller månaderna då ortens första prognos har kommit de år som finns i arkivet ("februari", "februari eller mars"). */
export const nastaPrognosManad = (r) => {
  const m = [...new Set(Object.values(PROG.orter[r.slug] ?? {}).map((x) => +x.forsta.slice(5, 7)))].sort((a, b) => a - b);
  if (!m.length) return null;
  return m.length === 1 ? MANADER[m[0] - 1] : `${MANADER[m[0] - 1]} eller ${MANADER[m.at(-1) - 1]}`;
};

const dag = (d) => `${+d.slice(8, 10)} ${MANADER[+d.slice(5, 7) - 1]}`;
const ortAv = (slug) => REGIONER.find((r) => r.slug === slug);
const typAv = (slug) => TYPER.find((t) => t.slug === slug);

function slaUpp(token, hem) {
  const [kropp, annan] = token.split("@");
  const r = annan ? ortAv(annan) : hem;
  if (!r) throw new Error(`okänd ort i {${token}}`);
  const [nyckel, a, b] = kropp.split(":");
  const f = fakta(r);
  const kal = (slug, ar) => {
    const t = typAv(slug); const k = t && kalenderFor(r, t);
    const x = k?.arAlla?.find((y) => String(y.ar) === ar) ?? k?.ar?.find((y) => String(y.ar) === ar);
    if (!x || x.bortfall) throw new Error(`saknar ${slug} ${ar} för ${r.slug}`);
    return x;
  };
  const p = (ar) => { const x = PROG.orter[r.slug]?.[ar]; if (!x) throw new Error(`saknar prognosår ${ar} för ${r.slug}`); return x; };
  switch (nyckel) {
    case "start": return dag(kal(a, b).start);
    case "topp": return dag(kal(a, b).topp_datum);
    case "slut": return dag(kal(a, b).slut);
    case "toppv": return tal(kal(a, b).topp_varde);
    case "summa": return tal(kal(a, b).summa);
    case "hoga": return tal(kal(a, b).dagar_over_mattlig);
    case "mattl": return tal(kal(a, b).dagar_over_lag);
    case "max": { const x = f?.slagTopp?.[a]; if (!x) throw new Error(`saknar max ${a}`); return tal(x.varde); }
    case "maxd": { const x = f?.slagTopp?.[a]; if (!x) throw new Error(`saknar max ${a}`); return datumText(x.datum); }
    case "fm": { const x = f?.forstaMattlig?.[a]?.[b]; if (!x) throw new Error(`saknar fm ${a} ${b}`); return dag(x); }
    case "m.hoga": case "m.mattliga": case "m.matdagar": { const x = f?.ar?.[a]; if (!x) throw new Error(`saknar år ${a}`); return tal(x[nyckel.slice(2)]); }
    case "m.sistahog": { const x = f?.ar?.[a]?.sistaHog; if (!x) throw new Error(`saknar sistaHog ${a}`); return dag(x); }
    case "mp.forsta": case "mp.sista": { const x = f?.matperiod?.[a]?.[nyckel.slice(3)]; if (!x) throw new Error(`saknar mätperiod ${a}`); return dag(x); }
    case "p.antal": return tal(p(a).antal);
    case "p.forsta": return dag(p(a).forsta);
    case "p.sista": return dag(p(a).sista);
    case "p.slut": return dag(p(a).slut);
    case "p.fh": { const x = p(b).forstaHog[a]; if (!x) throw new Error(`saknar p.fh ${a} ${b}`); return dag(x); }
    case "p.hd": return tal(p(b).dagarHog[a] ?? 0);
    case "p.hdsum": return tal(Object.values(PROG.orter[r.slug] ?? {}).reduce((n, x) => n + (x.dagarHog?.[a] ?? 0), 0));
    case "vs": { const x = f?.varStart?.[b]?.[a]?.forsta; if (!x) throw new Error(`saknar vs ${a} ${b}`); return dag(x); }
    case "sp.over": case "sp.med": { const x = f?.sporer?.[a]?.ar?.[b]; if (!x) throw new Error(`saknar spor ${a} ${b}`); return tal(x[nyckel.slice(3)]); }
    case "sp.topp": { const x = f?.sporer?.[a]?.topp; if (!x) throw new Error(`saknar spor ${a}`); return tal(x.varde); }
    case "sp.toppd": { const x = f?.sporer?.[a]?.topp; if (!x) throw new Error(`saknar spor ${a}`); return datumText(x.datum); }
    default: throw new Error(`okänd token {${token}}`);
  }
}

/** Fyller i tokens i en text för en ort (r = null på typsidorna: där har varje token @ort). Kastar fel (stoppar bygget) om en uppgift saknas. */
export function fyll(text, r) {
  return text.replace(/\{([^{}]+)\}/g, (_, t) => {
    try { return slaUpp(t, r); } catch (e) { throw new Error(`orttexter.js/typtexter.js, ${r?.slug ?? "typsida"}: ${e.message}`); }
  });
}

/** Kontrollerar ett påstående i en orttext (t.ex. "dubbelt så mycket") mot datan. Tokens blir tal; uttrycket måste vara
 *  sant, annars stoppas bygget. Så kan jämförelseord i texten inte bli fel om datan rättas (granskning omg 2, unikhet). */
export function kontrollera(uttryck, r) {
  const js = uttryck.replace(/\{([^{}]+)\}/g, (_, t) => {
    const v = Number(String(slaUpp(t, r)).replace(/[\s  ]/g, "").replace(",", "."));
    if (!Number.isFinite(v)) throw new Error(`orttexter.js, ${r.slug}: {${t}} är inget tal i kontrollen "${uttryck}"`);
    return String(v);
  });
  if (!/^[\d\s.+\-*/()<>=!&|]+$/.test(js)) throw new Error(`orttexter.js, ${r.slug}: otillåtet uttryck "${uttryck}"`);
  if (!Function(`"use strict"; return (${js});`)()) throw new Error(`orttexter.js, ${r.slug}: påståendet stämmer inte längre med datan: "${uttryck}" (${js})`);
}
