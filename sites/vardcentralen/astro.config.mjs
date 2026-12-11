import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import unikaKlasser from "@natverk/core/unika-klasser.mjs";
import { existsSync, readFileSync, writeFileSync, readdirSync } from "node:fs";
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

// Granskning omgång 2 (2026-12-11): kärnmallen skriver "Den enda vårdcentral i X" i meta och "Vårdcentraler i X" i
// H1 även när kommunen bara har en vårdcentral. packages/core ändras inte; i stället rättas de färdiga sidorna här,
// utom de skyddade (src/data/skyddade.json och topp-skyddade.json), som behåller live-versionen.
function enVardcentral() {
  return {
    name: "vardcentralen-en-vardcentral",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const rot = fileURLToPath(dir);
        const las = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8"));
        const skydd = new Set([...Object.keys(las("./src/data/skyddade.json").sidor), ...las("./src/data/topp-skyddade.json").sidor]);
        let n = 0;
        for (const d of readdirSync(rot, { withFileTypes: true })) {
          const fil = join(rot, d.name, "index.html");
          if (!d.isDirectory() || skydd.has(`/${d.name}/`) || !existsSync(fil)) continue;
          const html = readFileSync(fil, "utf8");
          if (!html.includes('content="Den enda vårdcentral i ')) continue;
          writeFileSync(fil, html.replaceAll('content="Den enda vårdcentral i ', 'content="Den enda vårdcentralen i ').replace('<h1 id="alla">Vårdcentraler i ', '<h1 id="alla">Vårdcentral i '));
          n++;
        }
        logger.info(`${n} kommunsidor med en vårdcentral: meta och H1 i singular`);
      },
    },
  };
}

export default defineConfig({
  site: "https://xn--vrdcentralen-tcb.nu",
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [unikaKlasser(), sammanslagningar(), enVardcentral(), sitemap({ filter: (url) => !url.includes("/integritet/") })],
});
