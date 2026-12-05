import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { SAJT_URL } from "./src/sajt.js";

// Adressen kommer från src/sajt.js (SAJT_URL) – byts där när den nya domänen är köpt.
export default defineConfig({
  site: SAJT_URL,
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [sitemap({ filter: (url) => !url.includes("/integritet/") })],
});
