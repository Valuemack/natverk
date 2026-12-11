import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import unikaKlasser from "@natverk/core/unika-klasser.mjs";
import metaFordjupning from "./scripts/meta-fordjupning.mjs";
import sammanslagning from "./scripts/sammanslagning-bygg.mjs";
import { borta } from "./src/lib/sammanslagning.js";

const SAJT = "https://simhallar.se";
export default defineConfig({
  site: SAJT,
  trailingSlash: "always",
  build: { format: "directory" },
  // Sammanslagna sidor (src/data/sammanslagningar.json) står inte i sitemapen; 301-raderna skrivs vid bygget.
  integrations: [unikaKlasser(), metaFordjupning(), sammanslagning({ site: SAJT }),
    sitemap({ filter: (url) => !url.includes("/integritet/") && !url.includes("/datakallor/") && !borta(new URL(url).pathname) })],
});
