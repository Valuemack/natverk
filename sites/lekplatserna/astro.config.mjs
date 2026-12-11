import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import unikaKlasser from "@natverk/core/unika-klasser.mjs";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// Sammanslagningar med 301 (ägarens beslut 2026-12-11, src/lib/sammanslagning.js): de aktiva raderna läggs sist i
// dist/_redirects (finns filen redan läggs de till, inget skrivs över). Länkarna pekas om i katalogen (site.js), så
// ingen sida behöver ändras i efterhand. En sammanslagning blir aktiv först när varken lekplatssidan eller kommunsidan
// är fryst (src/lib/frys.js), så raderna kommer av sig själva i första nattbygget efter mätperioden.
function sammanslagningar() {
  return {
    name: "lekplatserna-sammanslagningar",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const { AKTIVA, redirectRader } = await import("./src/lib/sammanslagning.js");
        const rader = redirectRader();
        if (rader.length) {
          const f = join(fileURLToPath(dir), "_redirects");
          const fore = existsSync(f) ? readFileSync(f, "utf8") : "";
          const sep = fore && !fore.endsWith("\n") ? "\n" : "";
          writeFileSync(f, `${fore}${sep}# Sammanslagna sidor (src/data/sammanslagningar.json)\n${rader.join("\n")}\n`);
        }
        logger.info(`${AKTIVA.length} sammanslagningar aktiva, ${rader.length} rader i _redirects`);
      },
    },
  };
}

export default defineConfig({
  site: "https://lekplatserna.nu",
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [unikaKlasser(), sammanslagningar(), sitemap({ filter: (url) => !url.includes("/integritet/") && !url.includes("/datakallor/") })],
});
