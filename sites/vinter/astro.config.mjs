import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { SAJT_URL } from "./src/konfig.js";
import { readFileSync, appendFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

// Sammanslagna orter (src/data/sammanslagningar.json): 301 till länssidans ankare, med och utan avslutande snedstreck.
// Läggs sist i dist/_redirects vid bygget (finns filen redan, t.ex. från public/, läggs raderna till – inget skrivs över).
const sammanslagningar = {
  name: "sammanslagningar-301",
  hooks: {
    "astro:build:done": ({ dir }) => {
      const lista = JSON.parse(readFileSync(new URL("./src/data/sammanslagningar.json", import.meta.url), "utf8"));
      const rader = lista.flatMap(({ fran, till }) => [`${fran} ${till} 301`, `${fran.replace(/\/$/, "")} ${till} 301`]);
      const fil = fileURLToPath(new URL("_redirects", dir));
      const NL = String.fromCharCode(10);
      appendFileSync(fil, (existsSync(fil) ? NL : "") + rader.join(NL) + NL);
    },
  },
};

// snödjupet.se (punycode xn--sndjupet-o4a.se). Datan måste hämtas dagligen efter kl 07 (SMHI mäter kl 06).
export default defineConfig({
  site: SAJT_URL,
  trailingSlash: "always",
  compressHTML: false,
  build: { format: "directory" },
  integrations: [
    // lastmod sätts efter bygget av packages/core/scripts/indexnow.mjs (verklig ändringsdag per sida).
    sammanslagningar,
    sitemap({ filter: (url) => !url.includes("/integritet/") && !url.endsWith(".json") && !url.includes("/404") }),
  ],
});
