// Kör hela datakedjan: OSM-uttag (PBF) → Naturvårdsregistret → data/friluft.json.
// Flaggor: --utan-pbf (hoppa över 01, använd befintlig data/raw/poi.json), --utan-nvr (använd NV-cachen).
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const arg = new Set(process.argv.slice(2));
const steg = [
  !arg.has("--utan-pbf") && ["01-extract-pbf.mjs", ["--max-old-space-size=8192"]],
  ["02-naturvardsregistret.mjs", [], arg.has("--utan-nvr") ? ["--utan-extent"] : []],
  ["10-build.mjs", ["--max-old-space-size=6144"]],
].filter(Boolean);

for (const [fil, nodeFlaggor, args = []] of steg) {
  console.log(`\n=== ${fil} ${args.join(" ")}`);
  const r = spawnSync(process.execPath, [...nodeFlaggor, path.join(DIR, fil), ...args], { stdio: "inherit" });
  if (r.status !== 0) { console.error(`${fil} misslyckades (${r.status})`); process.exit(r.status ?? 1); }
}
