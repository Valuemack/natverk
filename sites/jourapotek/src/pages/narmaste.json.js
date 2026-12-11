// Underlag för den klistrade CTA:n "Apotek öppet nu nära mig": varje apotek med öppettider och koordinater,
// med länk till sidan där det står (stadsdelssidan i Stockholm, Göteborg och Malmö, annars kommunsidan).
// Webbläsaren väljer det närmaste; positionen lämnar aldrig webbläsaren.
import { MED_TIDER, OMRADEN } from "../site.js";
import { malFor } from "../lib/sammanslagning.js";

const sida = (a) => {
  const o = OMRADEN.find((x) => x.kommun.slug === a.kommunSlug && x.apotek.includes(a));
  // Sammanslagna sidor (lib/sammanslagning.js): direkt till avsnittet på målsidan.
  return malFor(o ? `/${a.kommunSlug}/${o.slug}/` : `/${a.kommunSlug}/`);
};

export const GET = () => new Response(JSON.stringify(MED_TIDER.filter((a) => a.lat != null).map((a) => ({
  namn: a.namn, href: sida(a), lat: +a.lat.toFixed(5), lon: +a.lon.toFixed(5),
}))), { headers: { "Content-Type": "application/json" } });
