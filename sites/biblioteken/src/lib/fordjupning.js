// Fördjupning per sida (SEO-plan våg 1, avsnitt 10.2): verkliga fakta med källa och hämtdatum, en JSON-fil per sida
// i src/data/fordjupning/. Filnamn: <kommun>.json för kommunsidan, <kommun>--<enhet>.json för en enhetssida.
// Fälten ej_verifierat och avvikelser är arbetsanteckningar och visas aldrig på sajten.
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const mapp = resolve(process.cwd(), "src/data/fordjupning");
const FD = new Map();
if (existsSync(mapp)) {
  for (const fil of readdirSync(mapp).filter((f) => f.endsWith(".json"))) {
    const d = JSON.parse(readFileSync(resolve(mapp, fil), "utf8").replace(/^﻿/, ""));
    const href = "/" + fil.replace(/\.json$/, "").split("--").join("/") + "/";
    if (d.sida !== href) throw new Error(`[fordjupning] ${fil}: "sida" är ${d.sida}, väntade ${href}`);
    const n = d.kallor?.length ?? 0;
    for (const del of [...(d.avsnitt ?? []), ...(d.fragor ?? [])]) {
      if (!del.kallor?.length || del.kallor.some((i) => !(i >= 0 && i < n))) throw new Error(`[fordjupning] ${fil}: avsnitt/fråga utan giltig källa`);
    }
    FD.set(href, d);
  }
}

/** Fördjupningen för en sida (href som "/lomma/lomma-bibliotek/") eller null. */
export const fordjupning = (href) => FD.get(href) ?? null;
export const allaFordjupningar = () => [...FD.values()];

/** Meningarna i en text, för meta description (besk lägger till så många som ryms). */
export const meningarAv = (t) => String(t ?? "").split(/(?<=[.!?])\s+/).filter(Boolean);

/** Ankare för en rubrik. */
export const ankare = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
