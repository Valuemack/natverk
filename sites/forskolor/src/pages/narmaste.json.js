// Underlag för hjälpknappen "Närmaste förskola": varje förskolas position och sidan där den står (med ankare).
import { data } from "../data.js";

export function GET() {
  const sidor = [], index = new Map(), f = [];
  for (const k of data().kommuner) {
    const sida = k.egenSida ? `/kommun/${k.slug}/` : `/lan/${k.lanSlug}/`;
    if (!index.has(sida)) { index.set(sida, sidor.length); sidor.push(sida); }
    for (const x of k.forskolor) if (x.lat != null) f.push([+x.lat.toFixed(4), +x.lon.toFixed(4), index.get(sida), x.slug]);
  }
  return new Response(JSON.stringify({ sidor, f }), { headers: { "Content-Type": "application/json; charset=utf-8" } });
}
