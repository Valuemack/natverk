// Meningsvarianter med sajttäckande tak (2026-12-11, granskning omg 2). En mening som står på många sidor ska ha
// flera formuleringar, och varje formulering ska bära det som sticker ut på just den sidan (närmast, glesast,
// hållplats, storlek, tema …). Samma formulering får stå på högst TAK sidor, alltså cirka 3 % av sajtens
// indexerbara sidor (SIDSTANDARD avsnitt 3). Fördelningen är deterministisk: samma data ger samma utfall.
//
//   const plan = fordela(poster)
//     poster: [{ id, kand: [{ typ, vikt, text }] }]  – kandidaterna för en sida, bara de vars villkor är uppfyllda
//     plan.get(id) -> { typ, text } (den valda kandidaten)
// Sidor med få möjliga formuleringar väljs först. Bland kandidater under taket väljs den med högst vikt, vid lika
// vikt den som använts minst. Är alla kandidater fulla väljs den minst använda (rapporteras i plan.over).
import { KAT } from "../site.js";

// Indexerbara sidor ≈ kommuner + lekplatser med egen sida + län + ett 20-tal hubbar.
const ANTAL_SIDOR = KAT.kommuner.filter((k) => !k.sammanslagen).length + KAT.enheter.filter((e) => e.egenSida && !e.sammanslagen).length + KAT.lan.length + 20;
export const TAK = Math.max(3, Math.floor(0.03 * ANTAL_SIDOR));

const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

export function fordela(poster, { tak = TAK, utelamna = false } = {}) {
  const anv = new Map();
  const plan = new Map();
  plan.over = [];
  plan.utelamnad = [];
  // Kommuner som är avsnitt på en länssida (fri) får ingen mening: avsnittet visar siffrorna i tabeller.
  // Låsta poster (skyddade sidor med en enda kandidat) räknas först, sedan sidor med få möjliga formuleringar.
  const ordning = [...poster].filter((p) => p.kand.length && !p.fri).sort((a, b) => (!!b.last - !!a.last) || a.kand.length - b.kand.length || cmp(String(a.nyckel ?? a.id), String(b.nyckel ?? b.id)));
  for (const p of ordning) {
    const under = p.last ? p.kand : p.kand.filter((c) => (anv.get(c.typ) ?? 0) < tak);
    // Tröskel (2026-12-11): med utelamna står meningen bara där en formulering ryms under taket; annars visar
    // sidan samma siffror i tabellen. Kandidaterna med högst vikt (det som sticker ut mest) väljs först.
    if (!under.length && utelamna) { plan.utelamnad.push(p.id); continue; }
    const val = (under.length ? under : p.kand).slice().sort((a, b) => b.vikt - a.vikt || (anv.get(a.typ) ?? 0) - (anv.get(b.typ) ?? 0) || cmp(a.typ, b.typ))[0];
    if (!under.length) plan.over.push(p.id);
    anv.set(val.typ, (anv.get(val.typ) ?? 0) + 1);
    plan.set(p.id, val);
  }
  plan.anv = anv;
  return plan;
}
