import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import unikaKlasser from "@natverk/core/unika-klasser.mjs";

// Skriver dist/_redirects (äkta 301 för sammanslagna sidor) efter varje bygge – även nattbyggets "npx astro build".
const omdirigeringar = {
  name: "forskolor-omdirigeringar",
  hooks: { "astro:build:done": async () => { (await import("./scripts/omdirigeringar.mjs")).skrivOmdirigeringar(); } },
};

export default defineConfig({
  site: "https://xn--frskolor-n4a.nu",
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [unikaKlasser(), sitemap({ filter: (url) => !url.includes("/integritet/") && !url.includes("/datakallor/") }), omdirigeringar],
});
