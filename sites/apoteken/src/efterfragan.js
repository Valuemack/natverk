// Search Console-efterfrågan per sida före fallet 28 nov 2026 (data/gsc-efterfragan.json, hämtas med
// scripts/gsc-efterfragan.mjs). Används för spårindelningen (SEO-plan 10.1) och för att titeln ska börja
// med det folk faktiskt söker på (t.ex. "Rotebro" för Apoteket Tigern på Rotebro Handelsplats).
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const fil = resolve(process.cwd(), "data/gsc-efterfragan.json");
const DATA = existsSync(fil) ? JSON.parse(readFileSync(fil, "utf8")) : { sidor: {} };
export const PERIOD = DATA.period ?? null;
export const sida = (href) => DATA.sidor[href] ?? null;

// Ord som inte pekar ut ett visst apotek.
const ALLMANNA = new Set(("apotek apoteket apoteks apoteken öppettider öppetider oppettider öppet öppna öppen nu idag i på vid nära mig near me " +
  "telefon telefonnummer nummer adress söndag lördag kväll kvällsöppet dygnet runt när stänger stänger jour jourapotek " +
  "kronans kronan hjärtat hjartat doz ica maxi kvantum supermarket the och till med").split(" "));
const ord = (s) => s.toLowerCase().split(/[^a-zåäöéü0-9]+/).filter((w) => w.length >= 3 && !ALLMANNA.has(w));

/** Visningar före fallet på frågor som innehåller ett ord ur apotekets namn, adress eller ort. */
export function egenEfterfragan(e) {
  const s = sida(e.href);
  if (!s) return 0;
  const egna = new Set(ord(`${e.namn} ${e.gatuadress ?? ""} ${e.ort ?? ""} ${e.kommun ?? ""}`));
  return s.fragor.filter(([q]) => ord(q).some((w) => egna.has(w))).reduce((t, [, v]) => t + v, 0);
}

/**
 * Platsord som folk sökte på och som står i apotekets adress men inte i namnet, med minst 5 visningar.
 * Returnerar ordet som det skrivs i adressen ("Rotebro"), annars null.
 */
export function sokPlats(e) {
  const s = sida(e.href);
  if (!s || !e.gatuadress) return null;
  const inNamn = new Set(ord(e.namn));
  const adressOrd = new Map(e.gatuadress.split(/[\s,]+/).filter((w) => /^[A-ZÅÄÖ]/.test(w)).map((w) => [w.toLowerCase().replace(/[^a-zåäöéü]/g, ""), w.replace(/[^A-Za-zÅÄÖåäöéü-]/g, "")]));
  const poang = new Map();
  for (const [q, v] of s.fragor) for (const w of ord(q)) if (!inNamn.has(w) && adressOrd.has(w) && !/(gatan|vägen|torget|torg|plan|gränd|allén)$/.test(w)) poang.set(w, (poang.get(w) ?? 0) + v);
  const bast = [...poang].sort((a, b) => b[1] - a[1])[0];
  return bast && bast[1] >= 5 ? adressOrd.get(bast[0]) : null;
}
