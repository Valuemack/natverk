import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import unikaKlasser from "@natverk/core/unika-klasser.mjs";
import omdirigeringar from "./omdirigeringar.mjs";

export default defineConfig({
  site: "https://xn--rdadagar-n4a.nu",
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [unikaKlasser(), 
    // lastmod sätts efter bygget av packages/core/scripts/indexnow.mjs (verklig ändringsdag per sida).
    sitemap({ filter: (url) => !url.includes("/integritet/") }),
    // 301 för sammanslagna sidor (src/lib/sammanslagning.js); stoppar bygget vid saknat mål, kedja eller länk dit.
    omdirigeringar(),
  ],
});
