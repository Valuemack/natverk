// Strukturerad data (schema.org). Bara det som står synligt på sidan. Ingen FAQPage.
import { openingHoursSpec } from "@natverk/core/katalog.js";
import { SAJT_URL, SAJT_NAMN } from "./sajt.js";

const abs = (p) => new URL(p, SAJT_URL).href;

export const butikLd = (e, sokvag) => ({
  "@type": "Store",
  name: e.namn,
  url: abs(`${sokvag}#${e.id}`),
  ...(e.gatuadress && { address: { "@type": "PostalAddress", streetAddress: e.gatuadress, postalCode: e.postnummer ?? undefined, addressLocality: e.ort ?? e.kommun, addressCountry: "SE" } }),
  ...(e.lat != null && { geo: { "@type": "GeoCoordinates", latitude: e.lat, longitude: e.lon } }),
  ...(e.telefon && { telephone: e.telefon }),
  ...(e.tider && { openingHoursSpecification: openingHoursSpec(e.oppettider) }),
});

export const listaLd = (namn, sokvag, butiker) => ({
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: namn,
  url: abs(sokvag),
  numberOfItems: butiker.length,
  itemListElement: butiker.map((e, i) => ({ "@type": "ListItem", position: i + 1, item: butikLd(e, sokvag) })),
});

export const webbplatsLd = () => ({ "@context": "https://schema.org", "@type": "WebSite", name: SAJT_NAMN, url: abs("/"), inLanguage: "sv-SE" });
