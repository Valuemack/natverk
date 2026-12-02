// Klistrade CTA:er (SEO-plan 4.2) för sidor utan egen enhet: närmaste apotek från besökarens position.
// Positionen frågas efter först vid klick och lämnar aldrig webbläsaren (se @natverk/core/StickyCta.astro).
export const NARMAST = (status = null, sekundar = null) => ({ huvud: { text: "Närmaste apotek", geo: true }, ...(sekundar && { sekundar }), ...(status && { status }) });