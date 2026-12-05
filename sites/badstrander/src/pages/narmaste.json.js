// Underlag för den klistrade knappen: [lat, lon, länk till badplatsens avsnitt] för varje badplats.
import { BADPLATSER } from "../lib/data.js";

export const GET = () => new Response(JSON.stringify(BADPLATSER.map((b) => [b.lat, b.lon, b.href])), { headers: { "Content-Type": "application/json" } });
