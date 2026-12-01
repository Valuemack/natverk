import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import unikaKlasser from "@natverk/core/unika-klasser.mjs";

export default defineConfig({
  site: "https://namnsdagaridag.se",
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [unikaKlasser(), 
    // lastmod sätts efter bygget av packages/core/scripts/indexnow.mjs (verklig ändringsdag per sida).
    sitemap({ filter: (url) => !url.includes("/widget/idag/") && !/\.(ics|json|txt|png)$/.test(url) }),
  ],
});
