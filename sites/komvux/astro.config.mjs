import { defineConfig } from "astro/config";
import { fileURLToPath } from "node:url";
import sitemap from "@astrojs/sitemap";
import unikaKlasser from "@natverk/core/unika-klasser.mjs";
import { skrivOmdirigeringar } from "./scripts/omdirigeringar.mjs";

// 301 för sammanslagna sidor skrivs efter varje bygge (även "npx astro build" i scripts/uppdatera.mjs).
const omdirigeringar = { name: "komvux-omdirigeringar", hooks: { "astro:build:done": ({ dir }) => { skrivOmdirigeringar(fileURLToPath(dir)); } } };

export default defineConfig({
  site: "https://komvux.nu",
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [unikaKlasser(), sitemap({ filter: (url) => !url.includes("/integritet/") }), omdirigeringar],
});
