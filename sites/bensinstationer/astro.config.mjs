import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import unikaKlasser from "@natverk/core/unika-klasser.mjs";

export default defineConfig({
  site: "https://bensinstationer.nu",
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [unikaKlasser(), sitemap({ filter: (url) => !url.includes("/integritet/") && !url.includes("/datakallor/") })],
});
