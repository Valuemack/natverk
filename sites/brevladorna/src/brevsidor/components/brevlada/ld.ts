// JSON-LD för listsidor: ItemList av Place med PostalAddress och GeoCoordinates. Inget annat schema.
import type { Brevlada } from "../../data/types";
import { SITE } from "../../lib/seo";

export const MAX_LD = 200;

export function placeLista(namn: string, path: string, lador: Brevlada[]) {
  // Lådor med känd tid och adress först, så att de mest användbara hamnar i de första 200.
  const vikt = (b: Brevlada) => (b.tomning.vardag ? 2 : 0) + (b.adress ? 1 : 0);
  const urval = [...lador].sort((a, b) => vikt(b) - vikt(a)).slice(0, MAX_LD);
  return {
    "@type": "ItemList",
    name: namn,
    url: SITE + path,
    numberOfItems: lador.length,
    itemListElement: urval.map((b, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Place",
        name: `Brevlåda, ${[b.adress, b.plats].filter(Boolean).join(", ") || b.ort || b.kommun}`,
        address: {
          "@type": "PostalAddress",
          ...(b.adress ? { streetAddress: b.adress } : {}),
          ...(b.postnummer ? { postalCode: b.postnummer } : {}),
          addressLocality: b.ort ?? b.kommun,
          addressRegion: b.lan,
          addressCountry: "SE",
        },
        geo: { "@type": "GeoCoordinates", latitude: b.lat, longitude: b.lon },
      },
    })),
  };
}

export const sidLista = (namn: string, sidor: { namn: string; href: string }[]) => ({
  "@type": "ItemList",
  name: namn,
  itemListElement: sidor.map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.namn, url: SITE + s.href })),
});
