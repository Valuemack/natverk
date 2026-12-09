// Kör hela datakedjan: OSM -> 1177-lista -> 1177-kort -> bygg data/tandlakare.json.
// Pris-PDF:erna och TLV:s Excelfil tolkas separat (python scripts/tolka_*.py) när TLV publicerar nya.
//   node scripts/run-all.mjs [--hoppa-hamtning]
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const steg = process.argv.includes("--hoppa-hamtning") ? ["10-bygg.mjs"] : ["01-hamta-osm.mjs", "02-hamta-1177-lista.mjs", "03-hamta-1177-kort.mjs", "10-bygg.mjs"];
for (const s of steg) {
  console.log(`\n== ${s}`);
  const r = spawnSync(process.execPath, [path.join(dir, s)], { stdio: "inherit" });
  // Hämtningsfel stoppar inte bygget: cachen från förra körningen används då.
  if (r.status !== 0 && s === "10-bygg.mjs") process.exit(r.status ?? 1);
  if (r.status !== 0) console.warn(`  ${s} misslyckades (status ${r.status}) – fortsätter med befintlig cache.`);
}
