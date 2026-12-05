// Kompakt lista för knappen "Närmaste apotek" (components/NarmasteApotek.astro).
import { narmasteJson } from "../data.js";
export const GET = () => new Response(narmasteJson(), { headers: { "Content-Type": "application/json" } });
