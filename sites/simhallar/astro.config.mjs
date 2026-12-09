import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import unikaKlasser from "@natverk/core/unika-klasser.mjs";
import metaFordjupning from "./scripts/meta-fordjupning.mjs";

export default defineConfig({
  site: "https://simhallar.se",
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [unikaKlasser(), metaFordjupning(), sitemap({ filter: (url) => !url.includes("/integritet/") && !url.includes("/datakallor/") })],
});
