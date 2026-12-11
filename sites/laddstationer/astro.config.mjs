import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import unikaKlasser from "@natverk/core/unika-klasser.mjs";
import { readdirSync, readFileSync, writeFileSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// Sammanslagningar med 301 (ägarens beslut 2026-12-11, src/data/sammanslagningar.json). Frånsidan byggs inte
// (site.js/getStaticPaths). Här läggs 301-raderna, med och utan avslutande snedstreck, sist i dist/_redirects (inget
// skrivs över), och en sista kontroll pekar om interna länkar som ändå skulle gå till en frånsida. Sajten har
// inga frysta testsidor (ingen seo-test.json), så raderna är aktiva direkt.
const SAMMAN = JSON.parse(readFileSync(new URL("./src/data/sammanslagningar.json", import.meta.url), "utf8"));
function sammanslagningar() {
  return {
    name: "laddstationer-sammanslagningar",
    hooks: {
      "astro:build:done": ({ dir, logger }) => {
        const rot = fileURLToPath(dir);
        const rader = SAMMAN.flatMap((r) => [`${r.fran} ${r.till} 301`, `${r.fran.replace(/\/$/, "")} ${r.till} 301`]);
        if (rader.length) {
          const f = join(rot, "_redirects");
          const fore = existsSync(f) ? readFileSync(f, "utf8") : "";
          const sep = fore && !fore.endsWith("\n") ? "\n" : "";
          writeFileSync(f, `${fore}${sep}# Sammanslagna sidor (src/data/sammanslagningar.json)\n${rader.join("\n")}\n`);
        }
        let n = 0;
        const ga = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) ga(p); else if (/\.(html|txt|json)$/.test(f)) {
          const html = readFileSync(p, "utf8"); let ny = html;
          for (const r of SAMMAN) ny = ny.split(`href="${r.fran}`).join(`href="${r.till}`).split(`laddstationerna.se${r.fran}`).join(`laddstationerna.se${r.till}`);
          if (ny !== html) { writeFileSync(p, ny); n++; }
        } } };
        if (SAMMAN.length) ga(rot);
        logger.info(`${SAMMAN.length} sammanslagningar, ${rader.length} rader i _redirects, länkar ändrade i ${n} filer`);
      },
    },
  };
}

export default defineConfig({
  site: "https://laddstationerna.se",
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [unikaKlasser(), sammanslagningar(), sitemap({ filter: (url) => !url.includes("/integritet/") })],
});
