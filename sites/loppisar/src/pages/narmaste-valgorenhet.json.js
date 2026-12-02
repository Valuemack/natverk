// Välgörenhetsbutikerna med koordinater, för knappen "Närmaste välgörenhetsbutik" i guiderna om att skänka.
import { narmasteJson } from "@natverk/core/katalog.js";
import { KAT } from "../site.js";

export const GET = () => new Response(narmasteJson({ enheter: KAT.enheter.filter((e) => e.valgorenhet) }), { headers: { "Content-Type": "application/json" } });
