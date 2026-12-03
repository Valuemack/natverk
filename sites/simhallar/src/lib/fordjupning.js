// Fördjupning per sida (våg 1 av SEO-planen): handinsamlade fakta med källa och hämtdatum i
// src/data/fordjupning/<kommun>--<bad>.json eller <kommun>.json. Bara sidor med en fil får avsnitten,
// den egna titeln och svaret först – övriga sidor är oförändrade (kontrollgruppen).
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const MAPP = resolve(process.cwd(), "src/data/fordjupning");
const FILER = existsSync(MAPP) ? readdirSync(MAPP).filter((f) => f.endsWith(".json")) : [];
const ALLA = new Map(FILER.map((f) => {
  const j = JSON.parse(readFileSync(resolve(MAPP, f), "utf8"));
  return [j.sida ?? `/${f.replace(/\.json$/, "").split("--").join("/")}/`, j];
}));

/** Fördjupningen för en sökväg ("/stockholm/gih-badet/"), eller null. */
export const fordjupning = (sokvag) => ALLA.get(sokvag) ?? null;
export const FORDJUPADE = [...ALLA.keys()];

/** Delar en metabeskrivning i meningar så att core:s besk() kan ta med så många som ryms. */
export const beskDelar = (t) => String(t ?? "").split(/(?<=[.!?])\s+/).filter(Boolean);

/** Alla unika källor i en fördjupning (för källistan längst ned). */
export const allaKallor = (f) => {
  const m = new Map();
  for (const k of [...(f.avsnitt ?? []).flatMap((a) => a.kallor ?? []), ...(f.fragor ?? []).flatMap((q) => q.kallor ?? [])]) if (k?.url && !m.has(k.url)) m.set(k.url, k);
  return [...m.values()];
};
