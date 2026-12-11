import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import unikaKlasser from "@natverk/core/unika-klasser.mjs";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// 301 för sammanslagna mottagningssidor (ägarens beslut 2026-12-11, src/lib/sammanslagning.js). Raderna skrivs vid
// bygget, inte statiskt, eftersom de slås på först när sidorna inte längre är frysta (src/lib/frys.js). Finns en
// _redirects från public/ läggs raderna till sist; inget skrivs över. Cloudflare Pages följer # i målet.
function sammanslagningar() {
  return {
    name: "vardcentralen-sammanslagningar",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const { redirectRader, AKTIVA, ALLA } = await import("./src/lib/sammanslagning.js");
        const { FRYS_SLUT, IDAG } = await import("./src/lib/frys.js");
        const fil = join(fileURLToPath(dir), "_redirects");
        const fore = existsSync(fil) ? readFileSync(fil, "utf8") : "";
        const rader = redirectRader();
        if (rader.length) {
          const block = ["", "# Sammanslagna mottagningssidor: avsnitt med ankare på kommunsidan (src/data/sammanslagningar.json).", ...rader, ""].join("\n");
          writeFileSync(fil, (fore && !fore.endsWith("\n") ? fore + "\n" : fore) + block);
        }
        logger.info(`${AKTIVA.length} av ${ALLA.length} sammanslagningar aktiva (dag ${IDAG}, frysningen slutar ${FRYS_SLUT}), ${rader.length} rader i _redirects`);
      },
    },
  };
}

export default defineConfig({
  site: "https://xn--vrdcentralen-tcb.nu",
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [unikaKlasser(), sammanslagningar(), sitemap({ filter: (url) => !url.includes("/integritet/") })],
});
