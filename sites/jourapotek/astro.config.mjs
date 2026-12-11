import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import unikaKlasser from "@natverk/core/unika-klasser.mjs";
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// "på Gotland", inte "i Gotland" (granskning 2026-12-11). Kommunnamnen sätts in i text på många ställen ("i ${k.namn}",
// "Apotek X i ${a.kommun}"), så rättelsen görs en gång på den färdiga HTML:en. "i Värmdö kommun" och "i Gotlands län"
// rörs inte. Frysta sidor (seo-test.json) hoppas över; på skyddade sidor rörs inget före första H2 (titel, meta, H1 och
// svaret högst upp). Frysningen släpper av sig själv när mätperioden är slut (lib/frys.js).
const OAR = ["Gotland", "Orust", "Tjörn", "Öckerö", "Värmdö", "Ekerö"];
const PREP = new RegExp(`(^|[\\s>(])([iI]) (${OAR.join("|")})(?![\\p{L}\\d-]| kommun| län)`, "gu");
const rattaPrep = (s) => s.replace(PREP, (_, fore, i, o) => `${fore}${i === "I" ? "På" : "på"} ${o}`);
function prepositioner() {
  return {
    name: "jourapotek-prepositioner",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const { fryst, skyddad } = await import("./src/lib/frys.js");
        const rot = fileURLToPath(dir);
        let n = 0;
        const ga = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) ga(p); else if (f === "index.html") {
          const sokvag = "/" + p.slice(rot.length).replace(/\\/g, "/").replace(/^\/+/, "").replace(/index\.html$/, "");
          if (fryst(sokvag)) continue;
          const html = readFileSync(p, "utf8");
          if (!PREP.test(html)) continue;
          PREP.lastIndex = 0;
          let ny;
          if (skyddad(sokvag)) { const i = html.indexOf("<h2"); ny = i < 0 ? html : html.slice(0, i) + rattaPrep(html.slice(i)); }
          else ny = rattaPrep(html);
          if (ny !== html) { writeFileSync(p, ny); n++; }
        } } };
        ga(rot);
        logger.info(`"på" före ${OAR.join(", ")} på ${n} sidor`);
      },
    },
  };
}

export default defineConfig({
  site: "https://jourapotek.se",
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [unikaKlasser(), prepositioner(),
    // lastmod sätts efter bygget av packages/core/scripts/indexnow.mjs (verklig ändringsdag per sida).
    sitemap({ filter: (url) => !url.includes("/integritet/") }),
  ],
});
