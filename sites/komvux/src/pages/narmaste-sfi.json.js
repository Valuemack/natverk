// Samma som /narmaste.json men bara skolenheter där registret anger sfi (genvägen på sfi-kapitlet).
import { ENHETER, enhetHref } from "../grund.js";

export const GET = () => new Response(JSON.stringify(ENHETER.filter((e) => e.lat != null && e.nivaer.includes("sfi"))
  .map((e) => ({ href: enhetHref(e), lat: +e.lat.toFixed(4), lon: +e.lon.toFixed(4) }))), { headers: { "Content-Type": "application/json" } });
