// Kompakt data för verktyget "Snö nära mig" (hämtas av webbläsaren först när verktyget används).
import { AKTUELLA, PLATSER, SAMMANSLAGNA, KOMMUNER, SKIDORTER, platsHref, normalNu, datumKort } from "../../site.js";

export function GET() {
  const s = AKTUELLA.map((x) => ({ n: x.namn, h: platsHref(x), la: x.lat, lo: x.lon, cm: x.senaste.cm, d: datumKort(x.senaste.datum), no: normalNu(x)?.medianCm ?? null, m: x.hojd }));
  // Sökbara namn: orter med sida (alla orter som mäts där), kommuner och skidanläggningar.
  const o = [];
  for (const p of PLATSER) for (const x of p.orter) o.push({ n: x.namn, la: x.lat ?? p.s.lat, lo: x.lon ?? p.s.lon, h: `/${p.slug}/` });
  for (const p of SAMMANSLAGNA) for (const x of p.orter) if (!o.some((y) => y.n === x.namn)) o.push({ n: x.namn, la: x.lat ?? p.s.lat, lo: x.lon ?? p.s.lon, h: p.till });
  for (const k of KOMMUNER) if (k.centrum && !o.some((x) => x.n === k.namn)) o.push({ n: k.namn, la: k.centrum.lat, lo: k.centrum.lon, h: null });
  for (const a of SKIDORTER) if (!o.some((x) => x.n === a.namn)) o.push({ n: a.namn, la: a.lat, lo: a.lon, h: null });
  const t = KOMMUNER.flatMap((k) => k.spar.filter((x) => x.km >= 2).map((x) => ({ n: x.namn, la: x.lat, lo: x.lon, km: x.km, e: x.elljus ? 1 : 0 })));
  const a = SKIDORTER.map((x) => ({ n: x.namn, la: x.lat, lo: x.lon, l: x.liftar }));
  return new Response(JSON.stringify({ s, o, t, a }), { headers: { "Content-Type": "application/json; charset=utf-8" } });
}
