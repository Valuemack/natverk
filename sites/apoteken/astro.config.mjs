import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { SAJT_URL } from "./src/konfig.js";

// SAJT_URL är sajtens enda adresskonstant (src/konfig.js) – byt den när domänen är köpt.
export default defineConfig({
  site: SAJT_URL,
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [sitemap({ filter: (url) => !url.includes("/integritet/") })],
});
