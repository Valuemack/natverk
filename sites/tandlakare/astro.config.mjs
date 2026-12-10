import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import unikaKlasser from "@natverk/core/unika-klasser.mjs";
import { readFileSync } from "node:fs";

// Kliniksidor med färre än 20 egna priser hålls utanför sitemap (granskning 2026-12-09): sidorna finns kvar och
// länkas internt, men har för lite egen data för att räknas som tjocka. Tas med igen när fler priser samlats in.
const { kliniker } = JSON.parse(readFileSync(new URL("./data/kliniker.json", import.meta.url), "utf8"));
const tunnaKliniker = kliniker.filter((k) => k.egenSida && Object.keys(k.priser ?? {}).length < 20).map((k) => `/klinik/${k.slug}/`);

export default defineConfig({
  site: "https://xn--tandlkarpriser-9hb.se",
  trailingSlash: "always",
  build: { format: "directory" },
  // unikaKlasser: sajtegna klassnamn i bygget (granskning 2026-12-10: 30–31 % gemensamma klasser med laddstationerna och närmasteskyddsrum).
  integrations: [unikaKlasser(), sitemap({ filter: (url) => !url.includes("/integritet/") && !tunnaKliniker.some((p) => url.endsWith(p)) })],
});
