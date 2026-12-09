// Mätorterna med koordinater, för genvägen "Pollen närmast dig" (positionen stannar i webbläsaren).
import { REGIONER } from "../site.js";

export function GET() {
  const lista = REGIONER.filter((r) => r.lat != null).map((r) => ({ namn: r.namn, href: `/${r.slug}/`, lat: +r.lat.toFixed(3), lon: +r.lon.toFixed(3) }));
  return new Response(JSON.stringify(lista), { headers: { "Content-Type": "application/json; charset=utf-8" } });
}
