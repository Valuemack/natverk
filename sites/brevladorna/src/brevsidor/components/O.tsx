// "Ö" = interaktiv ö. Sidan renderas statiskt; bara öarna hydreras i webbläsaren.
// Användning: <O namn="NaraMig" props={{ ... }} />. Komponenten måste ligga i src/islands/<namn>.tsx som default export.
// Props måste vara små och JSON-serialiserbara (stora dataset hämtas från /data/*.json i ön själv).
import type { ComponentType } from "react";

const oar = import.meta.glob<{ default: ComponentType<any> }>("../islands/*.tsx", { eager: true });
export function O({ namn, props = {} }: { namn: string; props?: Record<string, unknown> }) {
  const C = oar[`../islands/${namn}.tsx`]?.default;
  if (!C) throw new Error("Ön finns inte: " + namn);
  return <div data-o={namn} data-props={JSON.stringify(props)}><C {...props} /></div>;
}
