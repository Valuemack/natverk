// Punkt 5–6 i research-vardcentralen.md (2026-12-11): närområdet runt varje vårdcentral, egna beräkningar ur
// data/naromrade.json (scripts/12-naromrade.mjs): närmaste akutmottagning, BVC, barnmorskemottagning,
// ungdomsmottagning och provtagning (1177), apotek med söndags- och kvällsöppet (apotekens egna tider) och
// hållplatser inom 500 m (OpenStreetMap, ODbL). Det som sticker ut för just den mottagningen styr ordningen och
// den enda löptextmeningen; varje meningstyp får högst 3 % av mottagningssidorna.
import N from "./../data/naromrade.json";
import { avstandKm, kmText } from "@natverk/core/katalog.js";
import { KAT } from "../site.js";

export const NARA_HAMTAD = N.hamtad;
const AKUT_LAN = new Set(N.akut.map((x) => x.lan));
const narmast = (p, lista) => { let b = null; for (const x of lista) { const d = avstandKm(p, x); if (!b || d < b.km) b = { x, km: d }; } return b; };
const mText = (km) => (km < 1 ? `${Math.max(10, Math.round((km * 1000) / 10) * 10)} m` : kmText(km));
export { mText };

const _c = new Map();
export function nara(e) {
  if (e.lat == null) return null;
  if (_c.has(e)) return _c.get(e);
  const r = {
    akut: AKUT_LAN.has(e.lan) ? narmast(e, N.akut) : null,
    bvc: narmast(e, N.bvc), mvc: narmast(e, N.mvc), umo: narmast(e, N.umo), prov: narmast(e, N.prov),
    son: narmast(e, N.apotek.filter((a) => a.son)), kvall: narmast(e, N.apotek.filter((a) => a.kvall)),
  };
  const h = N.hall.map((x) => ({ x, km: avstandKm(e, x) })).filter((x) => x.km <= 0.5).sort((a, b) => a.km - b.km);
  const sett = new Set(); r.hall = [];
  for (const y of h) { const k = `${y.x.namn}|${y.x.typ}`; if (sett.has(k)) continue; sett.add(k); r.hall.push(y); if (r.hall.length === 4) break; }
  _c.set(e, r);
  return r;
}

// Percentiler bland alla mottagningssidor, för att se vad som sticker ut.
const SIDOR = KAT.enheter.filter((e) => e.egenSida && (!e.sammanslagen || e.ensamSammanslagen) && e.lat != null);
const fordelning = (f) => SIDOR.map((e) => f(nara(e))).filter((x) => x != null).sort((a, b) => a - b);
const D = {
  akut: fordelning((r) => r.akut?.km), bvc: fordelning((r) => r.bvc?.km), mvc: fordelning((r) => r.mvc?.km), umo: fordelning((r) => r.umo?.km),
  prov: fordelning((r) => r.prov?.km), son: fordelning((r) => r.son?.km), kvall: fordelning((r) => r.kvall?.km), hall: fordelning((r) => r.hall[0]?.km ?? 0.6),
};
/** Andel (0–1) av mottagningssidorna med kortare avstånd. */
export const andelUnder = (k, v) => { const l = D[k]; let i = 0; while (i < l.length && l[i] < v) i++; return l.length ? i / l.length : 0; };
const pct = (x) => Math.round(100 * x);

// Kandidatmeningar per sida; poäng = hur extremt värdet är.
function kandidater(e) {
  const r = nara(e); if (!r) return [];
  const n = e.namn.replace(/,.*$/, "");
  const k = [];
  const lang = (typ, nyckel, y, txt) => { if (!y) return; const a = andelUnder(nyckel, y.km); if (a >= 0.9 && y.km >= 5) k.push({ typ, v: a, m: txt(a) }); };
  lang("akutLangt", "akut", r.akut, (a) => `Till närmaste akutmottagning, ${r.akut.x.namn}, är det ${kmText(r.akut.km)} fågelvägen från ${n} – längre än för ${pct(a)} % av vårdcentralerna på den här sajten.`);
  if (r.akut && r.akut.km <= 1.5) k.push({ typ: "akutNara", v: 1 - andelUnder("akut", r.akut.km), m: `${n} ligger bara ${mText(r.akut.km)} från ${r.akut.x.namn}, så akuten är granne om det blir allvarligt.` });
  lang("bvcLangt", "bvc", r.bvc, (a) => `Barnfamiljer har långt till BVC härifrån: närmaste barnavårdscentral, ${r.bvc.x.namn}, ligger ${kmText(r.bvc.km)} bort.`);
  lang("mvcLangt", "mvc", r.mvc, () => `Närmaste barnmorskemottagning från ${n} är ${r.mvc.x.namn}, ${kmText(r.mvc.km)} bort – en av de längsta sträckorna i landet.`);
  lang("umoLangt", "umo", r.umo, () => `Unga i området har ${kmText(r.umo.km)} till närmaste ungdomsmottagning, ${r.umo.x.namn}.`);
  lang("sonLangt", "son", r.son, (a) => `Behöver du ett apotek på söndagen är ${r.son.x.namn} närmast, ${kmText(r.son.km)} bort, med öppet ${r.son.x.son}.`);
  lang("kvallLangt", "kvall", r.kvall, () => `Efter kl. 20 på vardagar är ${r.kvall.x.namn} närmaste öppna apotek, ${kmText(r.kvall.km)} från ${n}.`);
  if (r.son && r.son.km <= 0.3) k.push({ typ: "sonNara", v: 0.9 + (0.3 - r.son.km), m: `Söndagsöppet apotek finns ${mText(r.son.km)} bort: ${r.son.x.namn} har öppet ${r.son.x.son}.` });
  if (r.kvall && r.kvall.km <= 0.3) k.push({ typ: "kvallNara", v: 0.9 + (0.3 - r.kvall.km), m: `${r.kvall.x.namn}, ${mText(r.kvall.km)} från mottagningen, har öppet till kl. ${r.kvall.x.kvall} på vardagar.` });
  const rals = r.hall.find((h) => h.x.typ !== "buss");
  if (rals) k.push({ typ: "spar", v: 0.95 - rals.km, m: `Med ${rals.x.typ} kommer du nära: ${rals.x.namn} ligger ${mText(rals.km)} från ${n}.` });
  if (!r.hall.length) k.push({ typ: "ingenHall", v: 0.92, m: `Ingen hållplats i OpenStreetMap ligger inom 500 meter från ${n}, så räkna med en promenad eller bil.` });
  if (r.bvc && r.bvc.km <= 0.05 && r.mvc && r.mvc.km <= 0.05) k.push({ typ: "familj", v: 0.9, m: `BVC och barnmorskemottagning finns på samma adress som ${n}: ${r.bvc.x.namn} och ${r.mvc.x.namn}.` });
  return k;
}
let _t = null;
export function naraMening(e) {
  if (!_t) {
    _t = new Map();
    const tak = Math.floor(0.03 * SIDOR.length);
    const alla = SIDOR.flatMap((x) => kandidater(x).map((c) => ({ ...c, e: x }))).sort((a, b) => b.v - a.v);
    const antal = new Map();
    for (const c of alla) { if (_t.has(c.e)) continue; const n = antal.get(c.typ) ?? 0; if (n >= tak) continue; antal.set(c.typ, n + 1); _t.set(c.e, c); }
  }
  return _t.get(e) ?? null;
}
/** Rader i fallande "sticker ut"-ordning. */
export function naraRader(e) {
  const r = nara(e); if (!r) return [];
  const n0 = e.namn.replace(/,.*$/, "");
  const samma = (y) => y.km <= 0.05;
  const rad = (nyckel, vad, y, tid = "") => (y ? { vad, namn: samma(y) && y.x.namn.replace(/,.*$/, "") === n0 ? "mottagningen själv" : y.x.namn.replace(/,\s*[^,]*$/, (m) => (y.x.namn.split(",").length > 1 && m.length < 25 ? "" : m)), avst: samma(y) ? "samma adress" : mText(y.km), tid, v: Math.abs(andelUnder(nyckel, y.km) - 0.5) } : null);
  const rader = [
    rad("akut", "Akutmottagning", r.akut),
    rad("bvc", "BVC", r.bvc),
    rad("mvc", "Barnmorskemottagning", r.mvc),
    rad("umo", "Ungdomsmottagning", r.umo),
    rad("prov", "Provtagning", r.prov),
    rad("son", "Apotek, söndag", r.son, r.son && `sön ${r.son.x.son}`),
    rad("kvall", "Apotek, kväll", r.kvall, r.kvall && `vard. till ${r.kvall.x.kvall}`),
  ].filter(Boolean).sort((a, b) => b.v - a.v);
  return [...rader, ...r.hall.map((h) => ({ vad: `Hållplats (${h.x.typ})`, namn: h.x.namn, avst: mText(h.km), tid: "" }))];
}

// Kommunsidor: tätorternas avstånd till akutmottagning och kommunens apotek med kvälls- eller söndagsöppet.
import TAT from "../../data/ref/tatorter.json";
export function kommunNara(k) {
  const kod = k.enheter[0]?.extra?.kommunkod;
  const lan = k.enheter[0]?.lan;
  const tat = TAT.tatorter.filter((t) => t.kommunkod === kod).sort((a, b) => b.folk - a.folk).slice(0, 6);
  const akut = AKUT_LAN.has(lan) ? tat.map((t) => ({ t, ...narmast(t, N.akut) })) : [];
  const apo = N.apotek.filter((a) => a.kommunkod === kod);
  const mitt = tat[0] ?? k.enheter[0];
  const sonUt = apo.some((a) => a.son) || !mitt ? null : narmast(mitt, N.apotek.filter((a) => a.son));
  const kvallUt = apo.some((a) => a.kvall) || !mitt ? null : narmast(mitt, N.apotek.filter((a) => a.kvall));
  return { akut, apo: apo.slice(0, 8), sonUt, kvallUt, mitt };
}
