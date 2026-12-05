import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { SAJT_URL } from "./src/grund.js";

// Adressen styrs bara av SAJT_URL i src/grund.js (canonical, sitemap, robots.txt och llms.txt läser den).
export default defineConfig({
  site: SAJT_URL,
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [sitemap({ filter: (url) => !url.includes("/integritet/") })],
});
