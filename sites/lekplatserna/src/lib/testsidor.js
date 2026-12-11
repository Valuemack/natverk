// Sidor i pågående SEO-test (lekplatserna-v1 och -v3, publicerade 2026-12-09). De ska byggas exakt som när testet
// startade: nya avsnitt och nya länkar till dem läggs bara på sidor utanför testerna. Gäller både test- och kontrollsidor.
//
// 2026-12-10 (fixare efter granskning 1–3): länssidorna (/lan/x/) och lekplatssidorna (/kommun/x/) i v1 tas ur
// frysningen. Granskare 1 gav sajten betyg 3/10 för just de tunna sidorna (länssidor 78–102 ord, kontrollsidorna
// för lekplatser median 176 ord) och bad om utbyggnad direkt. Testet fortsätter bara för kommun- och hubbsidorna
// (en nivå, t.ex. /goteborg/ och /temalekplatser/), där test- och kontrollgrupp fortfarande byggs som förut.
// Rättelser som görs lika på alla sidor (mellanslag, grammatik, källrader) gäller också testsidorna.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const grupper = JSON.parse(readFileSync(resolve(process.cwd(), "seo-test.json"), "utf8"));
// 2026-12-11: ägaren avslutade alla tester – inga sidor är längre i pågående test.
const PAGAENDE = [];
const enNiva = (p) => /^\/[^/]+\/$/.test(p);
export const TESTSIDOR = new Set(grupper.filter((g) => PAGAENDE.includes(g.namn))
  .flatMap((g) => [...g.test, ...g.kontroll]).map((u) => new URL(u).pathname).filter(enNiva));

/** Sant om sökvägen (t.ex. "/goteborg/") ingår i ett pågående test. */
export const iTest = (sokvag) => TESTSIDOR.has(sokvag);
/** Länkmål som får användas från nya avsnitt: null för sidor i pågående test (då skrivs bara texten). */
export const friLank = (href) => (href && !iTest(href) ? href : null);
