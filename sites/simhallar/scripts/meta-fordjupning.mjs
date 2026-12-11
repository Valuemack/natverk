// Astro-integration: metabeskrivningen från fördjupningen (src/data/fordjupning/*.json).
// Core bygger beskrivningen som "<namn> på <adress>, <län>." och lägger bara till fördjupningens text om den ryms
// inom 160 tecken. På 21 enhets- och kommunsidor i testerna v1–v3 (bl.a. GIH-badet, Eriksdalsbadet, Hylliebadet,
// Täby simhall, Huddinge, Linköping) rymdes den inte, och sökresultatet visade bara adressraden eller standardtext.
//
// Regel (2026-12-08, granskning):
// - Sidor i test- eller kontrollgrupperna simhallar-v1–v3 (seo-test.json) behåller kärnans beskrivning så länge den är
//   rätt och innehåller fördjupningens första mening, så att de byggs som live tills testen är utvärderade. Bara när
//   kärnans text är fel eller tunn (saknar fördjupningens text, har versalort, "i i", mjukt bindestreck) byts den.
// - Övriga sidor med fördjupning (våg 4 och senare) får alltid fördjupningens beskrivning.
// Core ändras inte; ersättningen sker i den byggda HTML:en.
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const avEsc = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const META = /<meta name="description" content="([^"]*)"/;

/** Varför kärnans beskrivning ska bytas, eller null om den är rätt och har fördjupningens text. */
export function fel(karna, f) {
  const forsta = String(f.beskrivning).split(/(?<=[.!?])\s+/)[0];
  if (/­/.test(karna)) return "mjukt bindestreck";
  if (/\bi i\b/.test(karna)) return "\"i i\"";
  if (/\b[A-ZÅÄÖ]{4,}\b/.test(karna)) return "versaler";
  if (!karna.includes(forsta.slice(0, 30)) && !karna.includes(forsta.slice(-30))) return "saknar fördjupningens text";
  return null;
}

export default function metaFordjupning() {
  return {
    name: "simhallar-meta-fordjupning",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const ut = fileURLToPath(dir);
        // Fördjupningen som sidorna faktiskt byggs med (frysning och skribentomgångens tillägg, src/lib/fordjupning.js).
        const { fordjupning, FORDJUPADE } = await import(pathToFileURL(join(process.cwd(), "src/lib/fordjupning.js")).href);
        const tester = JSON.parse(readFileSync(join(process.cwd(), "seo-test.json"), "utf8"));
        const matta = new Set(tester.filter((t) => /^simhallar-v[123]$/.test(t.namn)).flatMap((t) => [...t.test, ...t.kontroll]).map((u) => new URL(u).pathname));
        const bytta = [], orora = [];
        for (const sida of FORDJUPADE) {
          const j = fordjupning(sida), f = sida;
          const fil = join(ut, sida, "index.html");
          if (!existsSync(fil)) { logger.warn(`${f}: ${sida} finns inte i bygget`); continue; }
          // Egen H1 från fördjupningen (kommunsidor: core:s KatalogKommun tar ingen H1). Skribentomgång 2026-12-11.
          if (j.h1) { const h0 = readFileSync(fil, "utf8"); const h1 = h0.replace(/(<h1[^>]*>)[^<]*(<\/h1>)/, (m, a, c) => a + esc(j.h1) + c); if (h1 !== h0) writeFileSync(fil, h1); }
          // null = skyddad sida som bara byggs ut längre ned: kärnans metabeskrivning behålls.
          if (j.beskrivning == null) continue;
          const b = String(j.beskrivning ?? "").replace(/\s+/g, " ").trim();
          if (b.length < 70 || b.length > 160) { logger.warn(`${f}: beskrivningen har ${b.length} tecken och används inte`); continue; }
          const h = readFileSync(fil, "utf8");
          const karna = avEsc((h.match(META) ?? [])[1] ?? "");
          // _ny: titel/meta från skribentomgången (sidan är inte fryst längre) – fördjupningens beskrivning gäller alltid.
          const skal = j._ny ? "skribentomgång" : matta.has(sida) ? fel(karna, j) : "våg 4";
          if (!skal) { orora.push(sida); continue; }
          const ny = h
            .replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(b)}$2`)
            .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${esc(b)}$2`)
            .replace(/(<meta name="twitter:description" content=")[^"]*(")/, `$1${esc(b)}$2`);
          if (ny !== h) { writeFileSync(fil, ny); bytta.push(`${sida} (${skal})`); }
        }
        // Frysta test-/kontrollsidor (data/frysta-sidor.json): titel och metabeskrivning som live (granskning 2026-12-09).
        const frysFil = join(process.cwd(), "data/frysta-sidor.json");
        const frysta = existsSync(frysFil) ? JSON.parse(readFileSync(frysFil, "utf8")) : {};
        for (const [sida, v] of Object.entries(frysta)) {
          if (sida.startsWith("_")) continue;
          const fil = join(ut, sida, "index.html");
          if (!existsSync(fil)) { logger.warn(`frysta-sidor: ${sida} finns inte i bygget`); continue; }
          const h = readFileSync(fil, "utf8");
          const ny = h
            .replace(/<title>[^<]*<\/title>/,`<title>${esc(v.titel)}</title>`)
            .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${esc(v.titel)}$2`)
            .replace(/(<meta name="twitter:title" content=")[^"]*(")/, `$1${esc(v.titel)}$2`)
            .replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(v.meta)}$2`)
            .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${esc(v.meta)}$2`)
            .replace(/(<meta name="twitter:description" content=")[^"]*(")/, `$1${esc(v.meta)}$2`)
            .replace(/(<h1[^>]*>)[^<]*(<\/h1>)/, (m, a, b) => (v.h1 ? a + esc(v.h1) + b : m));
          if (ny !== h) writeFileSync(fil, ny);
        }
        // Postort i versaler (t.ex. "591 35 MOTALA" från badens egna adressrader) skrivs normalt ("591 35 Motala") på alla
        // sidor utom de frysta test- och kontrollsidorna i v1–v3, som byggs som live tills testen är utvärderade
        // (se BEHALL_ORT i src/site.js och anteckningen i seo-test.json). Granskning 3, 2026-12-08.
        const normal = (o) => o.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (m, a, c) => a + c.toUpperCase());
        const VERSAL = /(\d{3} \d{2} )([A-ZÅÄÖ]{3,}(?:[ -][A-ZÅÄÖ]{2,})*)(?![\p{L}])/gu;
        const LOKAL = /("addressLocality":")([A-ZÅÄÖ]{3,}(?:[ -][A-ZÅÄÖ]{2,})*)(")/gu;
        const ortSidor = [], ortFrysta = [];
        const gaIgenom = (rel) => {
          for (const d of readdirSync(join(ut, rel), { withFileTypes: true })) {
            const r = rel ? `${rel}/${d.name}` : d.name;
            if (d.isDirectory()) { gaIgenom(r); continue; }
            if (!/\.html$|^narmaste\.json$/.test(d.name)) continue;
            const fil = join(ut, r), h = readFileSync(fil, "utf8");
            if (!VERSAL.test(h)) continue;
            VERSAL.lastIndex = 0;
            const sida = `/${r.replace(/index\.html$/, "")}`;
            if (matta.has(sida)) { ortFrysta.push(sida); continue; }
            writeFileSync(fil, h.replace(VERSAL, (m, a, o) => a + normal(o)).replace(LOKAL, (m, a, o, c) => a + normal(o) + c));
            ortSidor.push(sida);
          }
        };
        gaIgenom("");
        logger.info(`postort i normal skrivning på ${ortSidor.length} sidor; versaler kvar på ${ortFrysta.length} frysta testsidor: ${ortFrysta.join(", ")}`);
        logger.info(`fördjupningens metabeskrivning på ${bytta.length} sidor, kärnans behållen på ${orora.length} testsidor`);
        writeFileSync(join(process.cwd(), "data/raw/meta-fordjupning.txt"), ["Bytta:", ...bytta, "", "Kärnans behållen (v1–v3):", ...orora].join("\n") + "\n");
      },
    },
  };
}
