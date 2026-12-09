// Nattlig körning: rådata (Overpass, annars PBF) → data/*.json.
//   node scripts/run-all.mjs
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const dir = path.dirname(fileURLToPath(import.meta.url));
const kor = (fil, ...args) => spawnSync(process.execPath, ["--max-old-space-size=6144", path.join(dir, fil), ...args], { stdio: "inherit" }).status;

if (kor("01-hamta.mjs") !== 0) {
  console.log("Overpass svarade inte – använder PBF-filen.");
  if (kor("01-pbf.mjs") !== 0) process.exit(1);
}
process.exit(kor("10-bygg.mjs"));
