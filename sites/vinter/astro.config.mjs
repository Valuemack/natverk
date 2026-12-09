import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { SAJT_URL } from "./src/konfig.js";

// snödjupet.se (punycode xn--sndjupet-o4a.se). Datan måste hämtas dagligen efter kl 07 (SMHI mäter kl 06).
export default defineConfig({
  site: SAJT_URL,
  trailingSlash: "always",
  compressHTML: false,
  build: { format: "directory" },
  integrations: [
    // lastmod sätts efter bygget av packages/core/scripts/indexnow.mjs (verklig ändringsdag per sida).
    sitemap({ filter: (url) => !url.includes("/integritet/") && !url.endsWith(".json") && !url.includes("/404") }),
  ],
});
