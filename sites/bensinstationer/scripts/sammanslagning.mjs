// Skriver sammanslagning-utford.csv (fran;till;skal) ur sammanslagning-forslag.csv (Search Console sep–dec 2026).
// Beslut 2026-12-03 (ägaren godkände: "testa på 1–2 kommuner, sedan skala upp direkt"):
//   - "slå ihop" (0 visningar)                         → kommunsidan med ankare
//   - "granska" (1–9 visningar) utan klick              → kommunsidan med ankare (tunn mallsida, ingen egen efterfrågan)
//   - "granska" med minst ett klick                     → behålls (någon har valt just den sidan i sökresultatet)
//   - "behåll" (minst 10 visningar)                     → behålls
// Stationen finns kvar som rad på kommunsidan med id = sluggen, så /<kommun>/<station>/ → /<kommun>/ (#<station> på sidan).
// src/site.js läser den skrivna filen (inga egna sidor för de här stationerna) och scripts/omdirigeringar.mjs ger dem 301.
// Användning: node scripts/sammanslagning.mjs [--kommuner ale,alingsas]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const las = (f) => fs.readFileSync(path.join(ROT, f), "utf8").replace(/^﻿/, "").split(/\r?\n/).filter(Boolean)
  .map((r) => r.split(";").map((x) => x.replace(/^"|"$/g, "")));
const [huvud, ...rader] = las("sammanslagning-forslag.csv");
const kol = (namn) => huvud.indexOf(namn);
const arg = process.argv.indexOf("--kommuner");
const bara = arg > 0 ? new Set(process.argv[arg + 1].split(",")) : null;

const ut = [];
for (const r of rader) {
  const fran = r[kol("kalla")], till = r[kol("mal")], forslag = r[kol("forslag")];
  const vis = Number(r[kol("visningar_sep_dec")]), klick = Number(r[kol("klick")]);
  if (bara && !bara.has(fran.split("/")[1])) continue;
  if (forslag === "slå ihop") ut.push([fran, till, "inga visningar i Search Console sep–dec 2026"]);
  else if (forslag === "granska" && klick === 0) ut.push([fran, till, `${vis} visningar och inga klick i Search Console sep–dec 2026; tunn stationssida utan egen efterfrågan`]);
}
fs.writeFileSync(path.join(ROT, "sammanslagning-utford.csv"), ["fran;till;skal", ...ut.map((x) => x.join(";"))].join("\n") + "\n");
console.log(`sammanslagning-utford.csv: ${ut.length} stationssidor slås ihop med kommunsidan${bara ? ` (bara ${[...bara].join(", ")})` : ""}.`);
