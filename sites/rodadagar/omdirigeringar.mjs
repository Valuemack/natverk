// Astro-integration: skriver dist/_redirects (äkta 301 på Cloudflare Pages) efter varje bygge, oavsett om bygget körs
// med "npm run build" eller "npx astro build" (scripts/uppdatera.mjs). Reglerna kommer från src/lib/sammanslagning.js.
// Bygget stoppas hellre än att en gammal URL ger 404 eller en kedja:
//   - källan får inte finnas som sida (Cloudflare följer en regel även när filen finns),
//   - målet måste finnas, och ankaret (#ar-2027) måste finnas som id på målsidan,
//   - målet får inte självt vara en omdirigerad URL (inga kedjor),
//   - ingen byggd sida får länka till en omdirigerad URL (interna länkar ska gå direkt till målet),
//   - högst 2 000 statiska regler (Cloudflare Pages gräns).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const MAX_STATISKA = 2000;

export default function omdirigeringar() {
  return {
    name: "rodadagar-omdirigeringar",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const dist = fileURLToPath(dir);
        const { omdirigeringar: regler } = await import("./src/lib/sammanslagning.js");
        const lista = regler();
        const sida = (u) => path.join(dist, decodeURIComponent(u.split("#")[0]), "index.html");
        const fel = [];
        const kallor = new Set(lista.map((r) => r.fran));
        for (const r of lista) {
          if (fs.existsSync(sida(r.fran))) fel.push(`Källan finns fortfarande som sida: ${r.fran}`);
          if (!fs.existsSync(sida(r.till))) { fel.push(`Målet finns inte: ${r.fran} → ${r.till}`); continue; }
          const ankare = r.till.split("#")[1];
          if (ankare && !fs.readFileSync(sida(r.till), "utf8").includes(`id="${ankare}"`)) fel.push(`Ankaret saknas på målsidan: ${r.till}`);
          if (kallor.has(r.till.split("#")[0])) fel.push(`Kedja: ${r.fran} → ${r.till}`);
        }
        // Interna länkar till omdirigerade URL:er
        const html = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
          const p = path.join(d, e.name);
          return e.isDirectory() ? html(p) : e.name.endsWith(".html") ? [p] : [];
        });
        const lankRe = /href="(?:https:\/\/xn--rdadagar-n4a\.nu)?(\/[^"#?]*)/g;
        for (const f of html(dist)) {
          const t = fs.readFileSync(f, "utf8");
          for (const m of t.matchAll(lankRe)) {
            const u = m[1].endsWith("/") ? m[1] : m[1] + "/";
            if (kallor.has(u)) fel.push(`Länk till omdirigerad URL ${m[1]} i ${path.relative(dist, f)}`);
          }
        }
        if (fel.length) throw new Error(`Omdirigeringarna stoppar bygget (${fel.length} fel):\n  ${[...new Set(fel)].slice(0, 40).join("\n  ")}`);

        const rader = lista.flatMap((r) => [`${r.fran} ${r.till} 301`, `${r.fran.slice(0, -1)} ${r.till} 301`]);
        if (rader.length > MAX_STATISKA) throw new Error(`${rader.length} regler – Cloudflare Pages tillåter ${MAX_STATISKA} statiska.`);
        fs.writeFileSync(path.join(dist, "_redirects"), [
          "# Genereras av omdirigeringar.mjs vid varje bygge från src/lib/sammanslagning.js – ändra inte för hand.",
          `# ${lista.length} sammanslagna URL:er (2026-12-03), med och utan avslutande snedstreck: ${rader.length} statiska regler (gräns ${MAX_STATISKA}).`,
          ...rader,
        ].join("\n") + "\n");
        logger.info(`_redirects: ${lista.length} URL:er, ${rader.length} regler, alla mål och ankare finns, inga kedjor, inga interna länkar till dem.`);
      },
    },
  };
}
