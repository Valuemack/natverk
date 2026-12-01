import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import unikaKlasser from "@natverk/core/unika-klasser.mjs";

export default defineConfig({
  site: "https://xn--pollenlget-w5a.se",
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [unikaKlasser(), 
    // lastmod sätts efter bygget av packages/core/scripts/indexnow.mjs (verklig ändringsdag per sida).
    sitemap({ filter: (url) => !url.includes("/integritet/") }),
  ],
});
