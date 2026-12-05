import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { SAJT_URL } from "./src/konfig.js";

export default defineConfig({
  site: SAJT_URL,
  trailingSlash: "always",
  compressHTML: false,
  build: { format: "directory" },
  integrations: [sitemap({ filter: (url) => !url.includes("/integritet/") && !url.endsWith(".json") && !url.includes("/404") })],
});
