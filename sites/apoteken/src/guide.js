// Gemensam data för apoteken.nu:s guider. Allt räknas fram ur Läkemedelsverkets register (data/apotek.json)
// som stäms av varje natt – siffrorna i guiderna följer alltså registret.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { talText } from "@natverk/core/katalog.js";
import { KAT } from "./site.js";

export const PUBLICERAD = "2026-11-30";
export const tal = (n) => talText(n);
export const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);

/** Hela registret, även enheter som inte tar emot kunder (e-handel, dos, sjukhus, stängda för allmänheten). */
export const REGISTER = JSON.parse(readFileSync(resolve(process.cwd(), "data/apotek.json"), "utf8"));
export const BUTIKER = KAT.enheter;
export const EJ_BUTIK = REGISTER.filter((e) => e.typ !== "butik" && e.typ !== "okänd");
export const DISTANS = REGISTER.filter((e) => e.typ === "e-handel/dos/distans");
export const STANGDA = REGISTER.filter((e) => e.typ === "ej öppet för allmänheten");

export const STORA = ["Kronans Apotek", "Apoteket", "Apotek Hjärtat", "DOZ Apotek"];

/** Kedjor med antal apotek, kommuner, län och tillståndshavare. */
export const KEDJESTATS = (() => {
  const m = new Map();
  for (const e of BUTIKER) {
    const k = e.kedja ?? "Fristående";
    if (!m.has(k)) m.set(k, { namn: k, enheter: [], kommuner: new Set(), lan: new Set(), th: new Map() });
    const s = m.get(k);
    s.enheter.push(e); s.kommuner.add(e.kommun); s.lan.add(e.lan);
    s.th.set(e.tillstandshavare, (s.th.get(e.tillstandshavare) ?? 0) + 1);
  }
  return [...m.values()].map((s) => ({ ...s, n: s.enheter.length })).sort((a, b) => b.n - a.n);
})();
export const kedja = (namn) => KEDJESTATS.find((k) => k.namn === namn);

/** Tillståndshavare (juridiska personer) i butiksregistret, flest apotek först. */
export const TILLSTANDSHAVARE = (() => {
  const m = new Map();
  for (const e of BUTIKER) m.set(e.tillstandshavare, (m.get(e.tillstandshavare) ?? 0) + 1);
  return [...m].map(([namn, n]) => ({ namn, n })).sort((a, b) => b.n - a.n);
})();

/** Tillstånd per år (år då det nu gällande tillståndet beviljades). */
export const TILLSTAND_AR = (() => {
  const m = new Map();
  for (const e of BUTIKER) { const ar = e.tillstand_fran?.slice(0, 4); if (ar) m.set(ar, (m.get(ar) ?? 0) + 1); }
  return [...m].sort((a, b) => a[0].localeCompare(b[0]));
})();

/** Per kommun: antal apotek och antal kedjor. */
export const KOMMUNLAGE = KAT.kommuner.map((k) => ({
  k, n: k.enheter.length, kedjor: new Set(k.enheter.map((e) => e.kedja ?? "Fristående")),
}));
