// Namnen som sajten visar: almanackans namn och varianter (namnlangd.json) plus namnen som har en egen namnsida
// (mappnamnen i dist/namn/, matchade mot SCB:s och Wikipedias namn). Används av hämtskripten 20–22.
import { readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { lasJson, ROT } from "./lib.mjs";

export const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function sidnamn() {
  const nl = lasJson("namnlangd.json");
  const alm = nl.namn.flatMap((n) => [n.namn, ...(n.varianter ?? [])]);
  const dist = join(ROT, "dist", "namn");
  const mappar = existsSync(dist) ? new Set(readdirSync(dist)) : new Set();
  const kandidater = new Set([...Object.keys(lasJson("scb-alla.json").namn), ...Object.keys(lasJson("wikipedia-namn.json", { namn: {} }).namn)]);
  const sidor = [];
  for (const n of kandidater) if (mappar.has(slug(n)) && existsSync(join(dist, slug(n), "index.html"))) sidor.push(n);
  // Flera stavningar kan ge samma mapp (Lovis/Lovís): behåll den som finns i SCB med flest bärare.
  const perMapp = new Map();
  const scb = lasJson("scb-alla.json").namn;
  const antal = (n) => (scb[n] ? scb[n][0] + scb[n][1] + scb[n][2] + scb[n][3] : 0);
  for (const n of sidor) { const s = slug(n); if (!perMapp.has(s) || antal(n) > antal(perMapp.get(s))) perMapp.set(s, n); }
  return { almanacka: [...new Set(alm)], sidor: [...perMapp.values()], alla: [...new Set([...alm, ...perMapp.values()])] };
}
