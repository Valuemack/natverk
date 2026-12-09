// Sidor i pågående SEO-test (lekplatserna-v1 och -v3, publicerade 2026-12-03). De ska byggas exakt som när testet
// startade: nya avsnitt och nya länkar till dem läggs bara på sidor utanför testerna. Gäller både test- och kontrollsidor.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const grupper = JSON.parse(readFileSync(resolve(process.cwd(), "seo-test.json"), "utf8"));
const PAGAENDE = ["lekplatserna-v1", "lekplatserna-v3"];
export const TESTSIDOR = new Set(grupper.filter((g) => PAGAENDE.includes(g.namn))
  .flatMap((g) => [...g.test, ...g.kontroll]).map((u) => new URL(u).pathname));

/** Sant om sökvägen (t.ex. "/goteborg/") ingår i ett pågående test. */
export const iTest = (sokvag) => TESTSIDOR.has(sokvag);
/** Länkmål som får användas från nya avsnitt: null för sidor i pågående test (då skrivs bara texten). */
export const friLank = (href) => (href && !iTest(href) ? href : null);
