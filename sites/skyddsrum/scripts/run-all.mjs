// Nattlig körning: hämta registret och folkmängden, bygg datafilerna.
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const ROT = join(dirname(fileURLToPath(import.meta.url)), "..");
// 06-scb-harled.mjs räknar om data/scb.json bara där radata/scb finns (lokalt); annars behålls filen.
for (const s of ["01-hamta.mjs", "02-bygg.mjs", "03-orttyp.mjs", "04-tatorter.mjs", "06-scb-harled.mjs"]) execFileSync(process.execPath, ["--max-old-space-size=4096", join(ROT, "scripts", s)], { stdio: "inherit", cwd: ROT });
