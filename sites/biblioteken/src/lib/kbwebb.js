// Bibliotekens webbadresser direkt ur KB:s biblioteksdatabas (dumpen i data/raw/bibdb-se.json), id → värdnamn.
// Läses en gång per bygge. Används av GemensamWebb så att antalet kommuner stämmer med "enligt KB:s databas".
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
const KB = new Map(JSON.parse(readFileSync(resolve(process.cwd(), "data/raw/bibdb-se.json"), "utf8")).libraries
  .map((l) => ["bibdb-" + l.sigel, l.url ? l.url.replace(/^https?:\/\/(www\.)?/i, "").split(/[/?#]/)[0].toLowerCase() || null : null]));
export const kbVard = (e) => KB.get(e.id) ?? null;
