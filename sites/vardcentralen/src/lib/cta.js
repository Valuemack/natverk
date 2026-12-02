// Klistrade CTA:er för sidor utanför katalogmallarna (SEO-plan avsnitt 4.2). Skickas som cta-prop till
// core-Layout eller core-Guide (som vidarebefordrar den till Layout och StickyCta).
// Positionsknappen frågar efter plats först vid klick och leder till närmaste vårdcentralssida.
const RING_1177 = { text: "Ring 1177", href: "tel:1177" };

/** Startsida, guider, länssidor: närmaste vårdcentral + sjukvårdsrådgivning. */
export const CTA_1177 = { huvud: { text: "Närmaste vårdcentral", geo: true }, sekundar: RING_1177, status: "Rådgivning dygnet runt: 1177" };

export const ctaLan = (l) => ({ huvud: { text: "Närmaste vårdcentral", geo: true }, sekundar: RING_1177, status: `${l.antal} vårdcentraler i ${l.kortnamn}` });
export const ctaStart = (n) => ({ huvud: { text: "Närmaste vårdcentral", geo: true }, sekundar: RING_1177, status: `${n} vårdcentraler i Sverige` });
export const ctaDropin = (n) => ({ huvud: { text: "Närmaste vårdcentral", geo: true }, sekundar: RING_1177, status: `${n} vårdcentraler har drop-in` });
// Akutguiden: rådgivningen är själva verktyget.
export const CTA_AKUT = { huvud: { text: "Ring 1177 för råd", href: "tel:1177" }, sekundar: { text: "Närmaste vårdcentral", href: "/" }, status: "Livshotande: ring 112" };
export const CTA_BYTA = { huvud: { text: "Hitta vårdcentral nära dig", geo: true }, sekundar: { text: "Byt på 1177.se", href: "https://www.1177.se/" }, status: "Högst två byten per år" };
