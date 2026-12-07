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
    // skydda_topp: sidan rankar redan (plats 1–10). Fördjupningen får bara lägga till innehåll under det befintliga,
    // aldrig byta titel, beskrivning eller svaret högst upp.
    if (d.skydda_topp && (d.titel || d.beskrivning || d.svar)) throw new Error(`[fordjupning] ${fil}: skydda_topp men titel/beskrivning/svar är satta`);
    FD.set(href, d);
  }
  // Mallkontroll: samma text på flera sidor är mallinnehåll. En lång mening (12+ ord) får bara stå i en fördjupning;
  // en kortare (8–11 ord, t.ex. "Lånekortet är gratis och gäller på alla bibliotek i kommunen.") i högst tre.
  const sett = new Map();
  for (const [href, d] of FD) {
    const texter = [...(d.avsnitt ?? []).flatMap((a) => [...(a.stycken ?? []), ...(a.punkter ?? [])]), ...(d.fragor ?? []).map((f) => f.svar), d.svar ?? ""];
    for (const m of new Set(texter.flatMap((t) => String(t).split(/(?<=[.!?])\s+/)).map((m) => m.trim().toLowerCase()).filter((m) => m.split(/\s+/).length >= 8))) {
      const sidor = (sett.get(m) ?? sett.set(m, []).get(m));
      sidor.push(href);
      if (sidor.length > (m.split(/\s+/).length >= 12 ? 1 : 3)) throw new Error(`[fordjupning] mallmening på ${sidor.join(", ")}: "${m.slice(0, 90)}"`);
    }
  }
}

/** Fördjupningen för en sida (href som "/lomma/lomma-bibliotek/") eller null. */
export const fordjupning = (href) => FD.get(href) ?? null;
export const allaFordjupningar = () => [...FD.values()];

/** Meningarna i en text, för meta description (besk lägger till så många som ryms). */
export const meningarAv = (t) => String(t ?? "").split(/(?<=[.!?])\s+/).filter(Boolean);

/** Ankare för en rubrik. */
export const ankare = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
