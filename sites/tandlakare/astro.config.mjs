import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import unikaKlasser from "@natverk/core/unika-klasser.mjs";
import { readFileSync } from "node:fs";
import sammanslagning from "./scripts/sammanslagning-bygg.mjs";
import { borta } from "./src/lib/sammanslagning.js";

// Kliniksidor med färre än 20 egna priser hålls utanför sitemap (granskning 2026-12-09): sidorna finns kvar och
// länkas internt, men har för lite egen data för att räknas som tjocka. Tas med igen när fler priser samlats in.
const { kliniker } = JSON.parse(readFileSync(new URL("./data/kliniker.json", import.meta.url), "utf8"));
const tunnaKliniker = kliniker.filter((k) => k.egenSida && Object.keys(k.priser ?? {}).length < 20).map((k) => `/klinik/${k.slug}/`);

const SAJT = "https://xn--tandlkarpriser-9hb.se";
export default defineConfig({
  site: SAJT,
  trailingSlash: "always",
  build: { format: "directory" },
  // unikaKlasser: sajtegna klassnamn i bygget (granskning 2026-12-10: 30–31 % gemensamma klasser med laddstationerna och närmasteskyddsrum).
  // Sammanslagna kliniksidor (src/data/sammanslagningar.json, ägarens beslut 2026-12-11) byggs inte och står inte i sitemapen;
  // 301-raderna till länssidans avsnitt skrivs vid bygget (scripts/sammanslagning-bygg.mjs).
  integrations: [unikaKlasser(), sammanslagning({ site: SAJT }),
    sitemap({ filter: (url) => !url.includes("/integritet/") && !tunnaKliniker.some((p) => url.endsWith(p)) && !borta(new URL(url).pathname) })],
});
