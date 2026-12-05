// Skolenheter med koordinat för genvägen "Komvux nära mig". Varje post pekar på enhetens ankare.
import { ENHETER, enhetHref } from "../grund.js";

export const GET = () => new Response(JSON.stringify(ENHETER.filter((e) => e.lat != null)
  .map((e) => ({ href: enhetHref(e), lat: +e.lat.toFixed(4), lon: +e.lon.toFixed(4) }))), { headers: { "Content-Type": "application/json" } });
