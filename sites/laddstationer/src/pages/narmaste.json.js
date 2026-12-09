// Kompakt lista för "Hitta närmaste" (läses i webbläsaren, positionen lämnar aldrig enheten).
import { ST } from "../site.js";

export function GET() {
  const ut = ST.map((e) => ({
    namn: e.namn,
    href: e.href,
    lat: Math.round(e.lat * 1e5) / 1e5,
    lon: Math.round(e.lon * 1e5) / 1e5,
    kw: e.extra.maxKw ?? null,
    dc: !!e.extra.dc,
    k: Object.keys(e.extra.kontakter),
    op: e.kedja ?? null,
    ort: e.ort ?? e.kommun,
  }));
  return new Response(JSON.stringify(ut), { headers: { "Content-Type": "application/json; charset=utf-8" } });
}
