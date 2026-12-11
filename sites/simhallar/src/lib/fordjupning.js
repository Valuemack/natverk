// Fördjupning per sida (våg 1 av SEO-planen): handinsamlade fakta med källa och hämtdatum i
// src/data/fordjupning/<kommun>--<bad>.json eller <kommun>.json. Bara sidor med en fil får avsnitten,
// den egna titeln och svaret först – övriga sidor är oförändrade (kontrollgruppen).
//
// Skribentomgång 1 (2026-12-11):
// - En fil med "omgang" är ny i omgången. På test- och kontrollsidor (seo-test.json) används den först när mätperioden
//   är slut (src/lib/frys.js); till dess byggs sidan som förut.
// - "tillagg" i en befintlig fil: nya avsnitt och frågor (läggs sist), nya rubriker för befintliga avsnitt
//   ("rubriker": { id: rubrik }) och, bara på oskyddade sidor, ny titel/h1/beskrivning/ingress. Används på samma villkor.
// - Fält som är null (titel, h1, beskrivning, ingress) betyder att sidan behåller kärnans text. Så byggs skyddade sidor
//   ut längre ned utan att titel, H1, meta eller svaret högst upp ändras.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { fryst } from "./frys.js";
import { borta } from "./sammanslagning.js";
import { idagStockholm, iso } from "@natverk/core/datum.js";

// Skribentomgång 2: ett textstycke kan vara { text, till } och visas då bara till och med "till" (byggdatum), t.ex.
// julkalenderns datum. Nattbygget tar bort det av sig självt.
const IDAG = iso(idagStockholm());
const aktuell = (a) => (a.text ? { ...a, text: a.text.filter((t) => typeof t === "string" || t.till >= IDAG).map((t) => (typeof t === "string" ? t : t.text)) } : a);

const MAPP = resolve(process.cwd(), "src/data/fordjupning");
const FILER = existsSync(MAPP) ? readdirSync(MAPP).filter((f) => f.endsWith(".json")) : [];

/** Lägger ihop filen med omgångens tillägg. _ny = sidan har ny titel/meta från omgången (scripts/meta-fordjupning.mjs). */
function sammanfoga(j, sida) {
  if (j.omgang && fryst(sida)) return null;
  const t = j.tillagg;
  const x = { ...j, _ny: !!j.omgang && j.beskrivning != null };
  if (!t || fryst(sida)) return x;
  const rub = t.rubriker ?? {};
  const avsnitt = [...(j.avsnitt ?? []).map((a) => (rub[a.id] ? { ...a, rubrik: rub[a.id] } : a)), ...(t.avsnitt ?? [])];
  const fragor = [...(j.fragor ?? []), ...(t.fragor ?? [])];
  const topp = Object.fromEntries(["titel", "h1", "beskrivning", "ingress", "ingressForst"].filter((k) => t[k] != null).map((k) => [k, t[k]]));
  return { ...x, ...topp, avsnitt, fragor, _ny: x._ny || topp.beskrivning != null };
}

const ALLA = new Map(FILER.map((f) => {
  const j = JSON.parse(readFileSync(resolve(MAPP, f), "utf8"));
  const sida = j.sida ?? `/${f.replace(/\.json$/, "").split("--").join("/")}/`;
  const x = sammanfoga(j, sida);
  return [sida, x && { ...x, avsnitt: (x.avsnitt ?? []).map(aktuell) }];
}).filter(([, j]) => j));

/** Fördjupningen för en sökväg ("/stockholm/gih-badet/"), eller null. */
export const fordjupning = (sokvag) => ALLA.get(sokvag) ?? null;
// Sammanslagna sidor (src/lib/sammanslagning.js) byggs inte; deras fördjupning visas som avsnitt på målsidan.
export const FORDJUPADE = [...ALLA.keys()].filter((p) => !borta(p));

/** Delar en metabeskrivning i meningar så att core:s besk() kan ta med så många som ryms. */
export const beskDelar = (t) => String(t ?? "").split(/(?<=[.!?])\s+/).filter(Boolean);

/** Alla unika källor i en fördjupning (för källistan längst ned). */
export const allaKallor = (f) => {
  const m = new Map();
  for (const k of [...(f.avsnitt ?? []).flatMap((a) => a.kallor ?? []), ...(f.fragor ?? []).flatMap((q) => q.kallor ?? [])]) if (k?.url && !m.has(k.url)) m.set(k.url, k);
  return [...m.values()];
};
