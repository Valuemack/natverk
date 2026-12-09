// Lista för knappen "Vindskydd nära mig": varje vindskydd/stuga med sitt korts adress.
import { SKYDD, hrefFor } from "../../site.js";
export const GET = () => new Response(JSON.stringify(SKYDD.filter((o) => hrefFor(o)).map((o) => ({ namn: o.namn, href: hrefFor(o), lat: o.lat, lon: o.lon }))), { headers: { "Content-Type": "application/json" } });
