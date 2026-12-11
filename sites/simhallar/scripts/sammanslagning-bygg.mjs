// Astro-integration för sammanslagningarna (src/lib/sammanslagning.js, ägarens beslut 2026-12-11).
// Efter bygget, bara för aktiva rader (frysningen av både från- och målsidan har släppt):
// 1. frånsidan tas bort ur dist om den ändå byggts (statiska sidor som pages/danderyd/badhus-och-bassangbad),
// 2. varje intern länk till frånsidan (även brödsmulor och listor från core) pekar direkt på mål#ankare,
// 3. 301-raderna (med och utan snedstreck) läggs sist i dist/_redirects – finns filen redan läggs de till, den skrivs aldrig över.
// Raderna skrivs vid bygget och inte i public/_redirects, så att de slås på av sig själva i första nattbygget efter frysningen.
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync, rmSync, appendFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export default function sammanslagningBygg({ site }) {
  return {
    name: "sammanslagning",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const { AKTIVA, VANTAR, redirectRader } = await import(pathToFileURL(join(process.cwd(), "src/lib/sammanslagning.js")).href);
        const rot = fileURLToPath(dir);
        for (const r of AKTIVA) {
          const d = join(rot, ...r.fran.split("/").filter(Boolean));
          if (existsSync(join(d, "index.html"))) rmSync(join(d, "index.html"));
          if (existsSync(d) && !readdirSync(d).length) rmSync(d, { recursive: true });
        }
        let lankar = 0;
        if (AKTIVA.length) {
          const byten = AKTIVA.map((r) => [new RegExp(`href="(?:${esc(site)})?${esc(r.fran)}(?:#[^"]*)?"`, "g"), `href="${r.till}"`]);
          const ga = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) ga(p); else if (f.endsWith(".html")) {
            const h = readFileSync(p, "utf8");
            let ny = h;
            for (const [re, till] of byten) ny = ny.replace(re, () => { lankar++; return till; });
            if (ny !== h) writeFileSync(p, ny);
          } } };
          ga(rot);
          const red = join(rot, "_redirects");
          const fore = existsSync(red) ? readFileSync(red, "utf8") : "";
          appendFileSync(red, `${fore && !fore.endsWith("\n") ? "\n" : ""}# Sammanslagningar (src/data/sammanslagningar.json)\n${redirectRader().join("\n")}\n`);
        }
        logger.info(`${AKTIVA.length} aktiva (${lankar} länkar pekade om), ${VANTAR.length} väntar på frysningen: ${VANTAR.map((r) => `${r.fran} från ${r.fran_datum}`).join(", ") || "inga"}`);
      },
    },
  };
}
