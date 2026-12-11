// Hela datakedjan för vinter-sajten (snödjupet.se). Körs dagligen efter kl 07 (SMHI mäter kl 06).
//   node scripts/run-all.mjs            SMHI senaste + statistik (vid behov) + OSM (vid behov) + bygg data
//   node scripts/run-all.mjs --utan-osm hoppa över OSM-steget (PBF-läsningen tar ~15 min)
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const steg = [
  ["scripts/01-smhi-stationer.mjs"],
  ["scripts/02-smhi-senaste.mjs"],
  ["scripts/03-smhi-arkiv.mjs"], // räknar bara om stationer äldre än 30 dygn
  ...(process.argv.includes("--utan-osm") ? [] : [["--max-old-space-size=4096", "scripts/04-osm-pister.mjs"]]), // hoppar över om < 6 dygn
  ["scripts/05-smhi-klimat.mjs"], // temperatur och nederbörd runt ortssidornas stationer, räknas om var 30:e dag
  ["scripts/10-build.mjs"],
  ["scripts/11-platser.mjs"], // orter med efterfrågan och egen station → data/platser.json
];
for (const s of steg) {
  console.log(`\n▶ node ${s.join(" ")}`);
  const r = spawnSync(process.execPath, s, { cwd: ROT, stdio: "inherit" });
  if (r.status !== 0) { console.error(`✖ ${s.at(-1)} misslyckades (${r.status})`); process.exit(r.status ?? 1); }
}
console.log("\n✔ Klart. Bygg sajten: npx astro build");
