// Klistrad CTA för jourapotek.se (SEO-plan tabell 4.2, rad "Jourapotek").
// Huvud: "Apotek öppet nu nära mig" – positionsbaserat via /narmaste.json (sidan för närmaste apotek).
// Sekundär: Ring 1177 (sjukvårdsrådgivning dygnet runt, 1177.se).
// Status: öppettider när sidan gäller ett enda apotek (räknas i webbläsaren), annars en kort fast rad.

export const HUVUD = { text: "Apotek öppet nu nära mig", geo: true };
export const RING_1177 = { text: "Ring 1177", href: "tel:1177" };

/** cta-objekt till Layout. { tider } för ett apotek, { status } för en fast rad, eller inget. */
export function cta({ tider = null, status = null, huvud = HUVUD } = {}) {
  return { huvud, sekundar: RING_1177, ...(tider ? { tider } : status ? { status } : {}) };
}
