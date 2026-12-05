// Maxtaxan för förskola. Inga sidor räknar själva fram procentsatser eller tak – allt står här, med källa.
//
// Förordning (2001:160) om statsbidrag till kommuner som tillämpar maxtaxa:
//   3 §   förskola högst 3, 2 och 1 procent av hushållets avgiftsgrundande inkomst för barn 1, 2 och 3
//         (yngsta barnet räknas som barn 1); från och med fjärde barnet ingen avgift.
//   4 §   hushåll = ensamstående, makar, sambor med gemensamma barn eller samma folkbokföringsadress.
//   5 §   avgiftsgrundande inkomst = lön före skatt och andra skattepliktiga inkomster i tjänst + överskott
//         i näringsverksamhet; den del som understiger 10 001 kr räknas inte (SFS 2026:3, från 1 juli 2026).
//   5 a § Skolverket anger senast 1 december året före den högsta avgiftsgrundande inkomsten och högsta avgifterna.
// Skolverket, "Statsbidrag för maxtaxa 2027" (uppdaterad 23 november 2026): högsta avgiftsgrundande inkomst
// 53 920 kr; förskola högst 1 618, 1 078 och 539 kr i månaden för barn 1–3.
// Skollagen 8 kap. 16 och 20 §§: från höstterminen det år barnet fyller tre år avser avgiften bara tid utöver
// 525 timmar om året (allmän förskola).

export const AVGIFTSAR = 2027;
export const GALLER_FRAN = "1 januari 2027";
export const FRIBELOPP = 10000;
export const HOGSTA_GRUNDANDE = 53920;
export const PROCENT = [3, 2, 1];
export const SKOLVERKET_UPPDATERAD = "23 november 2026";
export const KALLA_SKOLVERKET = "https://www.skolverket.se/styrning-och-ansvar/statsbidrag/hitta-statsbidrag/statsbidrag-for-maxtaxa-2027";
export const KALLA_AVGIFTER = "https://www.skolverket.se/styrning-och-ansvar/regler-och-ansvar/ansvar-i-skolfragor/avgifter";
export const KALLA_FORORDNING = "https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/forordning-2001160-om-statsbidrag-till_sfs-2001-160/";
export const KALLA_SKOLLAG = "https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/skollag-2010800_sfs-2010-800/";

/** Skolverkets publicerade högsta avgifter (kr/mån) för barn 1, 2 och 3. Barn 4 och fler: 0. */
export const HOGSTA_AVGIFT = [1618, 1078, 539];

/** Hushållsinkomst (kr/mån före skatt) där avgiften når taket: fribeloppet plus högsta avgiftsgrundande inkomst. */
export const TAKINKOMST = FRIBELOPP + HOGSTA_GRUNDANDE;

/** Avgift i kr/mån för barn nr (1 = yngsta) vid en viss hushållsinkomst före skatt per månad. */
export function avgiftFor(inkomst, nr) {
  if (nr > 3 || nr < 1) return 0;
  const grund = Math.min(Math.max(0, inkomst - FRIBELOPP), HOGSTA_GRUNDANDE);
  return Math.min(Math.round((grund * PROCENT[nr - 1]) / 100), HOGSTA_AVGIFT[nr - 1]);
}
