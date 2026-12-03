// Skriver sammanslagning-utford.csv (fran;till;skal) ur sammanslagning-forslag.csv.
// Beslut 2026-12-03 (ägaren: "testa på 1–2 kommuner, sedan skala upp direkt"):
//   "slå ihop" och "granska" (färre än 10 visningar, inga klick) → kommunsidan med ankare #<slug>
//   "behåll" → egen sida kvar, förstärks
// src/site.js läser den skrivna filen (ingen egen sida för de här badplatserna) och scripts/omdirigeringar.mjs ger dem 301.
// Användning: node scripts/sammanslagning.mjs [--kommuner uppsala,orebro]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [huvud, ...rader] = fs.readFileSync(path.join(ROT, "sammanslagning-forslag.csv"), "utf8").replace(/^﻿/, "")
  .split(/\r?\n/).filter(Boolean).map((r) => r.split(";"));
const kol = (namn) => huvud.findIndex((h) => h.startsWith(namn));
const arg = process.argv.indexOf("--kommuner");
const bara = arg > 0 ? new Set(process.argv[arg + 1].split(",")) : null;
const period = huvud[kol("visningar")].replace("visningar_", "").replace("_", "–");

const ut = [];
for (const r of rader) {
  const fran = r[kol("kalla")], till = r[kol("mal")], forslag = r[kol("forslag")];
  const vis = Number(r[kol("visningar")]), klick = Number(r[kol("klick")]);
  if (bara && !bara.has(fran.split("/")[1])) continue;
  if (forslag === "slå ihop") ut.push([fran, till, `inga visningar i Search Console ${period}`]);
  else if (forslag === "granska" && klick === 0) ut.push([fran, till, `${vis} visningar och inga klick i Search Console ${period}; tunn badplatssida utan egen efterfrågan`]);
}
fs.writeFileSync(path.join(ROT, "sammanslagning-utford.csv"), ["fran;till;skal", ...ut.map((x) => x.join(";"))].join("\n") + "\n");
console.log(`sammanslagning-utford.csv: ${ut.length} badplatssidor slås ihop med kommunsidan${bara ? ` (bara ${[...bara].join(", ")})` : ""}.`);
