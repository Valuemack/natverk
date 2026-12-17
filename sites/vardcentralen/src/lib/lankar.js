// Interna länkar från sidor med visningar till sidor som Google inte visar (granskning 2026-12-10: bara 35 % av
// sidorna utan visningar fick en länk från någon av de 50 starkaste sidorna). Varje mottagningssida med visningar
// länkar till närliggande mottagningar utan visningar som inte redan står i listan över de fem närmaste, och
// varje kommunsida med visningar till närliggande kommuner utan visningar. Fördelningen räknas en gång per bygge:
// sidorna tas i ordning efter visningar, de starkaste får flest länkar, och sidor som ännu saknar länk går först.
// Till sist får varje sida som fortfarande saknar länk en från närmaste sida med visningar.
import * as SAJT from "../site.js";
import V from "../data/visningar.json";
import { avstandKm, narmaste } from "@natverk/core/katalog.js";
import { kommunMitt } from "./unik.js";
import { allaUpptinade } from "./frys.js";

const visn = (href) => V.sidor[href] ?? 0;
export const harVisningar = (x) => visn(x.href) > 0;
const TOPP = 50;
const MAX_TOPP = 24, MAX_OVR = 8, MAX_KM = 80;

let _E, _K;
function rakna() {
  if (_E) return;
  const KAT = SAJT.KAT;
  // Sammanslagna mottagningar (lib/sammanslagning.js) räknas med så länge någon sida är fryst, så att fördelningen
  // och länkarna på de frysta sidorna inte ändras; därefter får de inga egna länkar (de är avsnitt på kommunsidan).
  // Ombyggnaden 2026-12-17: sammanslagna mottagningar står kvar i listan (namn, ort, avstånd, tider) men länkas till
  // sitt avsnitt på kommunsidan (e.href = mål#ankare); bara egna sidor kan vara starka.
  const sidor = KAT.enheter.filter((e) => e.egenSida && e.lat != null);
  const starka = sidor.filter((e) => !(e.sammanslagen && allaUpptinade()) && harVisningar(e)).sort((a, b) => visn(b.href) - visn(a.href));
  const svaga = sidor.filter((e) => !starka.includes(e));
  const toppGrans = Object.values(V.sidor).sort((a, b) => b - a)[TOPP - 1] ?? Infinity;
  const tackt = new Set();
  _E = new Map(starka.map((s) => [s, []]));
  // De fem närmaste visas redan på sidan (Andra vårdcentraler i närheten) och räknas som länkade.
  for (const s of starka) for (const n of narmaste(s, KAT.enheter, 5)) if (n.enhet.egenSida) tackt.add(n.enhet);
  for (const s of starka) {
    const redan = new Set(narmaste(s, KAT.enheter, 5).map((n) => n.enhet));
    const max = visn(s.href) >= toppGrans ? MAX_TOPP : MAX_OVR;
    const kand = svaga.filter((x) => !redan.has(x)).map((x) => ({ x, km: avstandKm(s, x) })).filter((r) => r.km <= MAX_KM)
      .sort((a, b) => (tackt.has(a.x) - tackt.has(b.x)) || a.km - b.km).slice(0, max).sort((a, b) => a.km - b.km);
    for (const r of kand) tackt.add(r.x);
    _E.get(s).push(...kand);
  }
  // Bara inom 150 km: längre bort hjälper listan inte läsaren (de sidorna länkas från kommun- och länssidorna).
  for (const x of svaga) if (!tackt.has(x)) {
    const s = starka.map((s) => ({ s, km: avstandKm(s, x) })).sort((a, b) => a.km - b.km)[0];
    if (s && s.km <= 150) { _E.get(s.s).push({ x, km: s.km }); tackt.add(x); }
  }
  for (const l of _E.values()) l.sort((a, b) => a.km - b.km);
  // Kommunerna.
  const km = KAT.kommuner.map((k) => ({ k, m: kommunMitt(k) })).filter((r) => r.m);
  const kStarka = km.filter((r) => harVisningar(r.k)).sort((a, b) => visn(b.k.href) - visn(a.k.href));
  const kSvaga = km.filter((r) => !harVisningar(r.k));
  const kTackt = new Set();
  _K = new Map(kStarka.map((r) => [r.k, []]));
  for (const s of kStarka) {
    const kand = kSvaga.map((r) => ({ k: r.k, km: avstandKm(s.m, r.m) })).filter((r) => r.km <= 120)
      .sort((a, b) => (kTackt.has(a.k) - kTackt.has(b.k)) || a.km - b.km).slice(0, 8).sort((a, b) => a.km - b.km);
    for (const r of kand) kTackt.add(r.k);
    _K.get(s.k).push(...kand);
  }
  for (const r of kSvaga) if (!kTackt.has(r.k)) {
    const s = kStarka.map((s) => ({ s, km: avstandKm(s.m, r.m) })).sort((a, b) => a.km - b.km)[0];
    if (s) { _K.get(s.s.k).push({ k: r.k, km: s.km }); kTackt.add(r.k); }
  }
}
/** Mottagningar utan visningar som den här mottagningssidan länkar till: [{ x, km }]. */
export const enhetLankar = (e) => { rakna(); return _E.get(e) ?? []; };
/** Kommuner utan visningar som den här kommunsidan länkar till: [{ k, km }]. */
export const kommunLankar = (k) => { rakna(); return _K.get(k) ?? []; };
