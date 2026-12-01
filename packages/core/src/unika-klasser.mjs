// Astro-integration: ger varje sajt egna CSS-klassnamn i det färdiga bygget.
// Alla sajter delar komponenter och bas.css, så utan detta skulle varje sida bära exakt
// samma klassnamn (.svar, .enheter, .fakta …). Efter bygget döps klasserna om till korta,
// sajtunika namn i HTML och CSS. Klasser som något skript använder (querySelector, classList,
// innerHTML-mallar) lämnas orörda, så att inget beteende ändras.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

async function* filer(dir) {
  for (const d of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, d.name);
    if (d.isDirectory()) yield* filer(p);
    else yield p;
  }
}

const KLASS_ATTR = /(\sclass=")([^"]*)(")/g;
const SKRIPT = /<script(?![^>]*application\/ld\+json)[^>]*>([\s\S]*?)<\/script>/g;
const STIL = /(<style[^>]*>)([\s\S]*?)(<\/style>)/g;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function skrivOmCss(css, karta) {
  // Byt bara i selektorer (texten före varje "{"), aldrig i deklarationer.
  return css.replace(/([^{}]+)\{/g, (hel, pre) => pre.trimStart().startsWith("@") ? hel
    : pre.replace(/\.(-?[_a-zA-Z][\w-]*)/g, (m, namn) => (karta.has(namn) ? `.${karta.get(namn)}` : m)) + "{");
}

export default function unikaKlasser({ salt } = {}) {
  let sajt = "";
  return {
    name: "natverk-unika-klasser",
    hooks: {
      "astro:config:done": ({ config }) => { sajt = String(config.site ?? ""); },
      "astro:build:done": async ({ dir, logger }) => {
        const rot = fileURLToPath(dir);
        const html = [], css = [], js = [];
        for await (const p of filer(rot)) {
          if (p.endsWith(".html")) html.push(p);
          else if (p.endsWith(".css")) css.push(p);
          else if (p.endsWith(".js") || p.endsWith(".mjs")) js.push(p);
        }
        const texter = new Map();
        for (const p of [...html, ...css, ...js]) texter.set(p, await readFile(p, "utf8"));

        // 1. Alla klasser i HTML.
        const klasser = new Set();
        for (const p of html) for (const [, , v] of texter.get(p).matchAll(KLASS_ATTR)) for (const k of v.split(/\s+/)) if (k) klasser.add(k);
        // 2. Skriptkorpus: externa .js och inline-skript (unika).
        const korpus = new Set(js.map((p) => texter.get(p)));
        for (const p of html) for (const [, s] of texter.get(p).matchAll(SKRIPT)) if (s.trim()) korpus.add(s);
        const allJs = [...korpus].join("\n");
        const iSkript = (k) => new RegExp(`(?<![\\w-])${esc(k)}(?![\\w-])`).test(allJs);
        // 3. Karta: klass -> sajtunikt kort namn.
        const fro = salt ?? sajt;
        const karta = new Map(), tagna = new Set();
        for (const k of [...klasser].sort()) {
          if (k.startsWith("astro-") || iSkript(k)) continue;
          const h = createHash("sha1").update(`${fro}:${k}`).digest();
          let n = 4, namn;
          do { namn = String.fromCharCode(97 + (h[0] % 26)) + h.toString("base64url").replace(/[^a-zA-Z0-9]/g, "").slice(1, n++).toLowerCase(); } while (tagna.has(namn) || klasser.has(namn));
          tagna.add(namn); karta.set(k, namn);
        }
        // 4. Skriv om HTML (class-attribut och inline-<style>) och CSS-filer.
        const byt = (v) => v.split(/(\s+)/).map((k) => karta.get(k) ?? k).join("");
        for (const p of html) {
          const ut = texter.get(p).replace(KLASS_ATTR, (m, a, v, b) => a + byt(v) + b).replace(STIL, (m, a, c, b) => a + skrivOmCss(c, karta) + b);
          await writeFile(p, ut);
        }
        for (const p of css) await writeFile(p, skrivOmCss(texter.get(p), karta));
        logger.info(`${karta.size} klasser fick sajtegna namn (${klasser.size - karta.size} lämnades för skripten)`);
      },
    },
  };
}
