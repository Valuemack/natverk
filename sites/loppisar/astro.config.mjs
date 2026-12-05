import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { SAJT_URL } from "./src/sajt.js";

// Adressen kommer från src/sajt.js (en enda konstant). Inga omdirigeringar: den gamla domänen svarar 410 och
// pekas aldrig hit.
export default defineConfig({
  site: SAJT_URL,
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [sitemap({ filter: (url) => !url.includes("/integritet/") })],
});
