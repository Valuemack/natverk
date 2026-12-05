// Underlag för knappen "Visa närmaste butik": namn, adress på sajten (h), koordinater (a, o) och kedja (k).
import { BUTIKER } from "../data.js";

export const GET = () => new Response(JSON.stringify(
  BUTIKER.filter((e) => e.lat != null).map((e) => ({ n: e.namn, h: e.href, a: +e.lat.toFixed(5), o: +e.lon.toFixed(5), k: e.kedjaInfo?.slug ?? "" })),
), { headers: { "Content-Type": "application/json" } });
