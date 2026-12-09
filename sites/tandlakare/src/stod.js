// Det statliga tandvårdsstödet enligt Försäkringskassan (regler 2026). Rena funktioner utan data,
// så att samma kod räknar både på servern (exempel i guiderna) och i webbläsaren (kalkylatorn).
export const STOD = {
  karens: 3000,       // upp till 3 000 kr betalar du allt själv
  tak: 15000,         // 50 % ersättning mellan 3 000 och 15 000 kr, 85 % över 15 000 kr
  avgiftsfriTill: 19, // avgiftsfri tandvård till och med det år du fyller 19
  steFran: 67,        // särskild tandvårdsersättning från det år du fyller 67
  steAndel: 0.1,      // du betalar 10 % av referenspriset (eller lägre pris)
  stbBelopp: 1000,    // särskilt tandvårdsbidrag per halvår
};

/** Allmänt tandvårdsbidrag (ATB) för den ålder man fyller under året. */
export function atbBelopp(alder, ar = 2026) {
  if (alder < 20) return 0;
  if (alder <= 23) return 600;
  if (alder <= 65) return 300;
  if (alder === 66) return ar === 2026 ? 600 : 300; // 600 kr för 66-åringar är en tillfällig regel 2026
  return 600;
}

/** Statens ersättning i högkostnadsskyddet för ett ersättningsgrundande belopp ovanpå det som redan räknats in. */
export function hksErsattning(belopp, redan = 0) {
  const F = (x) => 0.5 * Math.min(Math.max(x - STOD.karens, 0), STOD.tak - STOD.karens) + 0.85 * Math.max(x - STOD.tak, 0);
  return F(redan + belopp) - F(redan);
}

/**
 * Kan åtgärden ingå i särskild tandvårdsersättning (67+)? Enligt TLV:s föreskrift HSLF-FS 2025:68 bilaga 1 avgör
 * tillståndet: undersökning, röntgen och förebyggande (A, B) ger bara allmän ersättning; sjukdomsbehandling,
 * kirurgi, rotbehandling, fyllningar och avtagbara proteser kan ge STE; tandstödda kronor/broar och implantat med
 * krona bara inom tandposition 1–5. Returnerar "ja", "framtand" (bara tandposition 1–5) eller "nej".
 * Tandläkaren gör den slutliga bedömningen.
 */
export function steKod(nr) {
  const n = Number(nr);
  if (n < 300) return "nej";
  if ((n >= 420 && n <= 433) || (n >= 800 && n <= 810) || (n >= 850 && n <= 859)) return "framtand";
  if (n >= 900) return "nej";
  return "ja";
}

/**
 * Räknar patientens kostnad.
 * rader: [{ pris, ref, antal, ste }] – pris = klinikens pris, ref = referenspris, ste = ingår i särskild tandvårdsersättning.
 * alder: den ålder du fyller under året. redan: belopp som redan räknats in i högkostnadsskyddet under perioden.
 * bidrag: tillgängligt tandvårdsbidrag i kronor (ATB, ev. sparat från förra året, och särskilt tandvårdsbidrag).
 */
export function beraknaKostnad({ rader, alder, redan = 0, bidrag = 0 }) {
  const tot = rader.reduce((s, r) => s + r.pris * r.antal, 0);
  if (alder <= STOD.avgiftsfriTill) return { pris: tot, bidrag: 0, hks: 0, ste: 0, betala: 0, avgiftsfri: true, ovanRef: 0 };
  const ste = alder >= STOD.steFran ? rader.filter((r) => r.ste) : [];
  const vanlig = rader.filter((r) => !ste.includes(r));
  const prisV = vanlig.reduce((s, r) => s + r.pris * r.antal, 0);
  const grundV = vanlig.reduce((s, r) => s + Math.min(r.pris, r.ref ?? r.pris) * r.antal, 0);
  // Inom särskild tandvårdsersättning får kliniken inte ta mer än referenspriset.
  const prisS = ste.reduce((s, r) => s + Math.min(r.pris, r.ref ?? r.pris) * r.antal, 0);
  // Bidraget dras av innan högkostnadsskyddet beräknas.
  const bidragV = Math.min(bidrag, prisV);
  const hks = hksErsattning(Math.max(0, grundV - bidragV), redan);
  const egenS = prisS * STOD.steAndel;
  const bidragS = Math.min(bidrag - bidragV, egenS);
  const betala = prisV - bidragV - hks + egenS - bidragS;
  return {
    pris: prisV + prisS, prisFore: tot, bidrag: bidragV + bidragS, hks, ste: prisS - egenS, betala,
    ovanRef: prisV - grundV, avgiftsfri: false,
  };
}
