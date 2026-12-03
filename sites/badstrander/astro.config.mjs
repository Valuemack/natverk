import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import unikaKlasser from "@natverk/core/unika-klasser.mjs";
import { fileURLToPath } from "node:url";
import { skrivOmdirigeringar } from "./scripts/omdirigeringar.mjs";

// 301 för sammanslagna badplatssidor (dist/_redirects) skrivs efter varje bygge, även med "npx astro build".
const omdirigeringar = {
  name: "badstrander-omdirigeringar",
  hooks: { "astro:build:done": ({ dir }) => { skrivOmdirigeringar(fileURLToPath(dir)); } },
};

export default defineConfig({
  site: "https://xn--badstrnder-v5a.se",
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [unikaKlasser(), sitemap({ filter: (url) => !url.includes("/integritet/") }), omdirigeringar],
});
