// brevladorna.se: sajtens identitet och SEO-hjälpare. Alla absoluta URL:er byggs härifrån.
// Mallarna skriver interna sökvägar i den gamla formen (/brevlada/<kommun>); generatorn översätter dem till
// brevladorna.se:s egna adresser med `url()` nedan (/<kommun>, /lan/<län>, /postombud/...).
export const SITE = "https://brevladorna.se";
export const NAMN = "Brevlådorna";
export const KONTAKT = "info@brevladorna.se";
export const ORG = { "@type": "Organization", "@id": `${SITE}/#org`, name: NAMN, url: `${SITE}/`, email: KONTAKT };
/** Ansvarig för innehållet (ägarens beslut 2026-12-17): bara förnamnet, som "Christofer från brevladorna.se". */
export const ANSVARIG = "Christofer";
export const PERSON = { "@type": "Person", "@id": `${SITE}/om#christofer`, name: ANSVARIG, url: `${SITE}/om`, worksFor: { "@id": `${SITE}/#org` } };

/** Klistrad snabbknapp (islands/StickyCta.tsx): en bestämd låda som sidan handlar om och en kort status att visa direkt. */
export type Cta = { lada?: [number, number, string, string | null, string | null, ("X" | "Y" | "1" | "2" | "3" | "4" | "5" | "U" | null)?] | null; status?: string | null };
export type Head = { title: string; description: string; path: string; jsonld?: object[]; noindex?: boolean; ogImage?: string; lastmod?: string; cta?: Cta };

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
  datePublished: a.publicerad, dateModified: a.uppdaterad, author: PERSON, publisher: { "@id": `${SITE}/#org` }, inLanguage: "sv-SE",
});

/** URL-slug i ASCII: "Malmö" -> "malmo", "Upplands Väsby" -> "upplands-vasby". */
export const slug = (s: string) => s.toLowerCase().replace(/å|ä/g, "a").replace(/ö/g, "o").replace(/é/g, "e").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
