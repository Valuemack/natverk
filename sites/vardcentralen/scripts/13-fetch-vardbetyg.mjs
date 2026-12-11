// Vårdbetygs öppna data (CC BY 4.0, https://vardbetyg.se/data/, ägarens ja 2026-12-11): patientenkäten fråga för
// fråga, historik 2015–2025, avstånd till vårdcentral per kommun och väntetider per kommun. Filerna sparas i
// ../../radata/vardbetyg/ (gitignorerad) och hämtas bara om de är äldre än 7 dagar. Ett anrop åt gången.
//   node scripts/13-fetch-vardbetyg.mjs [--tvinga]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const ROT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const UT = path.join(ROT, "..", "..", "radata", "vardbetyg");
fs.mkdirSync(UT, { recursive: true });
const FILER = ["fragor.csv", "vardcentraler-historik.csv", "avstand-till-vardcentral.csv", "vantetider-kommun.csv", "fotnoter.csv"];
const tvinga = process.argv.includes("--tvinga");
for (const f of FILER) {
  const p = path.join(UT, f);
  if (!tvinga && fs.existsSync(p) && Date.now() - fs.statSync(p).mtimeMs < 7 * 864e5) { console.log(`${f}: färsk, hoppar över`); continue; }
  const r = await fetch(`https://vardbetyg.se/data/${f}`, { headers: { "user-agent": "vardcentralen.nu datahamtning" } });
  if (!r.ok) { console.error(`${f}: HTTP ${r.status}`); process.exitCode = 1; continue; }
  const t = await r.text();
  if (t.split("\n").length < 10) { console.error(`${f}: för få rader`); process.exitCode = 1; continue; }
  fs.writeFileSync(p, t);
  fs.writeFileSync(p + ".hamtad", new Date().toISOString().slice(0, 10));
  console.log(`${f}: ${t.split("\n").length} rader`);
  await new Promise((x) => setTimeout(x, 2000));
}
