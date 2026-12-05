// Hela provhistoriken för ett län, per badplatsankare: [[datum, E. coli, enterokocker, bedömning, °C, alger]].
// Läses av länssidan först när en läsare öppnar "Alla prov".
import { LAN } from "../../lib/data.js";

export const getStaticPaths = () => LAN.map((l) => ({ params: { lan: l.slug }, props: { l } }));
export const GET = ({ props: { l } }) => new Response(JSON.stringify(Object.fromEntries(
  l.badplatser.map((b) => [b.ankare, b.prov.map((p) => [p.d, p.e, p.n, p.b, p.t, p.a])]),
)), { headers: { "Content-Type": "application/json" } });
