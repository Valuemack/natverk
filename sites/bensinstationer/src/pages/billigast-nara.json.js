// "Billigast nära mig" (klistrad CTA på /bensinpris/ och /dieselpris/): kommunernas mittpunkter.
// Webbläsaren väljer den närmaste kommunen och öppnar dess prisavsnitt (#pris), där kedjornas listpriser i kommunen
// står med det lägsta i fetstil. Mittpunkt = medel av stationernas lägen, samma som kommunsidans avståndsberäkning.
import { KAT } from "../site.js";

export const GET = () => new Response(JSON.stringify(KAT.kommuner.map((k) => {
  const p = k.enheter.filter((e) => e.lat != null && e.lon != null);
  if (!p.length) return null;
  const lat = p.reduce((s, e) => s + e.lat, 0) / p.length, lon = p.reduce((s, e) => s + e.lon, 0) / p.length;
  return { namn: k.namn, href: `${k.href}#pris`, lat: +lat.toFixed(4), lon: +lon.toFixed(4) };
}).filter(Boolean)), { headers: { "Content-Type": "application/json" } });
