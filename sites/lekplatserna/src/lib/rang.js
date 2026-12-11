// Rangordning av ett mått bland länets kommuner och landets kommuner (2026-12-11). Används för meningstyper med
// trösklar: en kommun får en rangmening bara när den hamnar först, sist eller i en tydlig fjärdedel.
import { KAT } from "../site.js";

const cache = new Map();
const median = (l) => { const s = [...l].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : null; };

/** rang(namn, k, fn): fn(kommun) -> tal eller null. Rang 1 = högst värde. */
export function rang(namn, k, fn) {
  if (!cache.has(namn)) {
    const v = new Map();
    for (const x of KAT.kommuner) { const y = fn(x); if (y != null && Number.isFinite(y)) v.set(x, y); }
    cache.set(namn, v);
  }
  const v = cache.get(namn), y = v.get(k);
  if (y == null) return null;
  const lan = [...v].filter(([x]) => x.lanSlug === k.lanSlug).map(([, z]) => z);
  const alla = [...v.values()];
  const over = (l) => l.filter((z) => z > y).length;
  const lanR = over(lan) + 1, rikR = over(alla) + 1;
  return { v: y, lanR, lanN: lan.length, rikR, rikN: alla.length, lanMed: median(lan), rikMed: median(alla),
    lanSist: lan.filter((z) => z < y).length === 0, rikSist: alla.filter((z) => z < y).length === 0,
    rikAndel: (rikR - 1) / Math.max(1, alla.length - 1) };
}
