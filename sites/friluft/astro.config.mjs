import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import unikaKlasser from "@natverk/core/unika-klasser.mjs";

// vindskydden.se (mapp sites/friluft)
export default defineConfig({
  site: "https://vindskydden.se",
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [unikaKlasser(), sitemap({ filter: (url) => !url.includes("/integritet/") })],
});
