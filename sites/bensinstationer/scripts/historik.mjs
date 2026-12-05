// Bygger på den dagliga prishistoriken ur kedjornas listpriser -> data/dagspriser.json.
// Historiken publiceras med sajten (/data/dagspriser.json). Nästa körning läser den publicerade filen, lägger till dagens
// priser och publicerar igen. Svarar sajten inte (eller saknas domänen ännu) används den lokala filen.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SAJT_URL } from "../src/konfig.js";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FIL = path.join(ROT, "data", "dagspriser.json");
const SORTER = ["bensin95", "bensin98", "diesel", "e85", "hvo100", "biogas"];
const las = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null);

let hist = null;
if (!SAJT_URL.endsWith(".invalid")) {
  try {
    const r = await fetch(new URL("/data/dagspriser.json", SAJT_URL), { signal: AbortSignal.timeout(20000) });
    if (r.ok) hist = await r.json();
  } catch { /* sajten nås inte – lokal fil används */ }
}
const lokal = las(FIL);
if (!hist?.dagar || (lokal && lokal.dagar?.length > hist.dagar.length)) hist = lokal;
hist ??= { not: "Kedjornas publicerade listpriser inkl. moms, en rad per dag.", dagar: [] };

const lp = las(path.join(ROT, "data", "listpriser.json"));
if (lp?.datum) {
  const aktiva = lp.kedjor.filter((c) => !c.inaktuell);
  const rad = {
    datum: lp.datum,
    snitt: Object.fromEntries(SORTER.filter((k) => lp.snitt?.[k]).map((k) => [k, lp.snitt[k].pris])),
    kedjor: Object.fromEntries(aktiva.map((c) => [c.kedja, Object.fromEntries(SORTER.filter((k) => c.priser?.[k]).map((k) => [k, c.priser[k].pris]))])),
  };
  hist.dagar = hist.dagar.filter((d) => d.datum !== rad.datum);
  hist.dagar.push(rad);
  hist.dagar.sort((a, b) => a.datum.localeCompare(b.datum));
}
fs.writeFileSync(FIL, JSON.stringify(hist));
console.log(`  -> data/dagspriser.json: ${hist.dagar.length} dagar (${hist.dagar[0]?.datum} – ${hist.dagar.at(-1)?.datum})`);
