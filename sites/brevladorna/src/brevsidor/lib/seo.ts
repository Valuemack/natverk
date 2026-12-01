// brevladorna.se: sajtens identitet och SEO-hjälpare. Alla absoluta URL:er byggs härifrån.
// Mallarna skriver interna sökvägar i den gamla formen (/brevlada/<kommun>); generatorn översätter dem till
// brevladorna.se:s egna adresser med `url()` nedan (/<kommun>, /lan/<län>, /postombud/...).
export const SITE = "https://brevladorna.se";
export const NAMN = "Brevlådorna";
export const ORG = { "@type": "Organization", "@id": `${SITE}/#org`, name: NAMN, url: `${SITE}/` };

export type Head = { title: string; description: string; path: string; jsonld?: object[]; noindex?: boolean; ogImage?: string; lastmod?: string };

/** Mallens sökväg -> brevladorna.se:s sökväg. "/brevlada" -> "/", "/brevlada/lan/x" -> "/lan/x", "/brevlada/x" -> "/x". */
export function url(p: string): string {
  if (p === "/brevlada") return "/";
  if (p.startsWith("/brevlada#")) return "/" + p.slice("/brevlada".length);
  if (p.startsWith("/brevlada/")) return p.slice("/brevlada".length);
  return p;
}

export const breadcrumbLd = (smulor: { namn: string; href: string }[]) => ({
  "@type": "BreadcrumbList",
  itemListElement: smulor.map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.namn, item: SITE + s.href })),
});

export const articleLd = (a: { rubrik: string; beskrivning: string; path: string; publicerad: string; uppdaterad: string }) => ({
  "@type": "Article", headline: a.rubrik, description: a.beskrivning, mainEntityOfPage: SITE + a.path,
  datePublished: a.publicerad, dateModified: a.uppdaterad, author: { "@id": `${SITE}/#org` }, publisher: { "@id": `${SITE}/#org` }, inLanguage: "sv-SE",
});

/** URL-slug i ASCII: "Malmö" -> "malmo", "Upplands Väsby" -> "upplands-vasby". */
export const slug = (s: string) => s.toLowerCase().replace(/å|ä/g, "a").replace(/ö/g, "o").replace(/é/g, "e").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
