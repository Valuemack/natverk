// Skolenheter med sfi, för knappen "Sfi nära mig" på sfi-guiden (samma format som /narmaste.json).
import { KAT } from "../site.js";

export const GET = () => new Response(JSON.stringify(KAT.enheter
  .filter((e) => e.lat != null && e.extra?.nivaer?.includes("sfi"))
  .map((e) => ({ namn: e.namn, href: e.href, lat: +e.lat.toFixed(5), lon: +e.lon.toFixed(5) }))), { headers: { "Content-Type": "application/json" } });
