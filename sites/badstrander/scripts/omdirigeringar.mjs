// Skriver dist/_redirects efter bygget: äkta 301 för varje gammal URL som inte längre finns.
// Körs av astro.config.mjs (astro:build:done), så filen skrivs både med "npm run build" och "npx astro build"
// (nattbygget). Kan också köras för hand: node scripts/omdirigeringar.mjs
//
// Underlag: data/gamla-url.txt = alla URL:er i sitemapen före sammanslagningen (2026-12-03, 2 848 st, fryst)
// plus sammanslagning-utford.csv. Mål: /<kommun>/<badplats>/ → /<kommun>/ (badplatsen är ett avsnitt med id där),
// övrigt → närmaste befintliga föräldersida, annars startsidan.
// Cloudflare Pages: högst 2 000 statiska + 100 dynamiska regler, och en regel följs ALLTID även om filen finns. Därför:
//   - aldrig en regel vars källa är en sida som finns,
//   - en dynamisk regel "/<kommun>/:badplats/ /<kommun>/ 301" för de kommuner (flest borttagna först) där ingen
//     badplatssida finns kvar,
//   - resten statiska. Blir det för många stoppas bygget (hellre ett stoppat bygge än tysta 404:or).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MAX_STATISKA = 2000, MAX_DYNAMISKA = 100;
const SKYDDADE = new Set(["lan", "guider", "_astro"]);

export function skrivOmdirigeringar(DIST = path.join(ROT, "dist")) {
  const finns = (u) => fs.existsSync(path.join(DIST, u, "index.html"));
  const lasRader = (f) => (fs.existsSync(path.join(ROT, f)) ? fs.readFileSync(path.join(ROT, f), "utf8").split(/\r?\n/).filter(Boolean) : []);
  const sammanslagna = lasRader("sammanslagning-utford.csv").slice(1).map((r) => r.split(";"));
  for (const [fran, till] of sammanslagna) {
    if (finns(fran)) throw new Error(`Sammanslagen sida byggs fortfarande: ${fran} (slug ändrad? se src/site.js)`);
    if (!finns(till)) throw new Error(`Sammanslagningens mål finns inte: ${fran} → ${till}`);
  }
  const gamla = [...new Set([...lasRader("data/gamla-url.txt"), ...sammanslagna.map(([f]) => f)])];
  const malFor = (u) => {
    const d = u.split("/").filter(Boolean);
    for (let i = d.length - 1; i >= 1; i--) { const f = `/${d.slice(0, i).join("/")}/`; if (finns(f)) return f; }
    return "/";
  };
  const regler = gamla.filter((u) => !finns(u)).map((u) => ({ fran: u, till: malFor(u) }));

  const perKommun = new Map();
  for (const r of regler) {
    const d = r.fran.split("/").filter(Boolean);
    if (d.length !== 2 || SKYDDADE.has(d[0]) || r.till !== `/${d[0]}/`) continue;
    if (!perKommun.has(d[0])) perKommun.set(d[0], []);
    perKommun.get(d[0]).push(r);
  }
  const utanUndersidor = (k) => !fs.readdirSync(path.join(DIST, k), { withFileTypes: true }).some((x) => x.isDirectory());
  const dynamiska = [...perKommun.entries()].filter(([k, rs]) => rs.length >= 2 && utanUndersidor(k))
    .sort((a, b) => b[1].length - a[1].length).slice(0, MAX_DYNAMISKA);
  const tackta = new Set(dynamiska.flatMap(([, rs]) => rs.map((r) => r.fran)));
  const statiska = regler.filter((r) => !tackta.has(r.fran));

  for (const r of regler) {
    if (!finns(r.till)) throw new Error(`Målet finns inte: ${r.fran} → ${r.till}`);
    if (finns(r.fran)) throw new Error(`Källan finns som sida: ${r.fran}`);
  }
  if (statiska.length > MAX_STATISKA) throw new Error(`${statiska.length} statiska regler – Cloudflare Pages tillåter ${MAX_STATISKA}.`);

  // Alla slugs är ASCII (a–z, 0–9, -), så sökvägarna skrivs som de är.
  if (regler.some((r) => /[^\x21-\x7e]/.test(r.fran + r.till))) throw new Error("Sökväg med tecken utanför ASCII i _redirects.");
  const k = (u) => u;
  const rader = [
    "# Genereras av scripts/omdirigeringar.mjs vid varje bygge – ändra inte för hand.",
    `# ${regler.length} borttagna URL:er: ${statiska.length} statiska regler + ${dynamiska.length} dynamiska (kommuner utan badplatssidor).`,
    ...statiska.map((r) => `${k(r.fran)} ${k(r.till)} 301`),
    ...dynamiska.map(([kom]) => `/${k(kom)}/:badplats/ /${k(kom)}/ 301`),
  ];
  fs.writeFileSync(path.join(DIST, "_redirects"), rader.join("\n") + "\n");
  console.log(`_redirects: ${regler.length} borttagna URL:er → ${statiska.length} statiska + ${dynamiska.length} dynamiska regler (gräns ${MAX_STATISKA} + ${MAX_DYNAMISKA}).`);
  return { regler: regler.length, statiska: statiska.length, dynamiska: dynamiska.length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) skrivOmdirigeringar();
