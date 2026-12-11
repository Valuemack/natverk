// Kommuner som saknas i grunddatan (inget bad i OpenStreetMap/kommunlistan) men där folk söker på simhallen
// (sökordskartan 2026-12-11: "badhus karlskoga" 1 300/mån, "simhall säffle" 1 300, "simhall vadstena" 1 000,
// "simhall bromölla" 590, "simhall örkelljunga" 480). Varje sida bygger enbart på fördjupningen
// src/data/fordjupning/<slug>.json med kommunens/badets egna uppgifter (hämtade 2026-12-11) och når 1 000 ord belagd fakta.
// Sidorna räknas inte in i sajtens antal bad (de är inte en del av grunddatan) och länkas från sin länssida.
// lat/lon (skribentomgång 2): ortens centrum, ungefärligt, bara för att välja vilka grannkommuner som länkar hit
// (kommunsidornas "Simhall i grannkommunen"). Visas aldrig som badets läge. Karlskoga: Strandbadets läge (fördjupningen).
export const LUCKOR = [
  { slug: "karlskoga", namn: "Karlskoga", lan: "Örebro län", lat: 59.3223, lon: 14.5251 },
  { slug: "saffle", namn: "Säffle", lan: "Värmlands län", lat: 59.132, lon: 12.93 },
  { slug: "vadstena", namn: "Vadstena", lan: "Östergötlands län", lat: 58.448, lon: 14.89 },
  { slug: "bromolla", namn: "Bromölla", lan: "Skåne län", lat: 56.073, lon: 14.467 },
  { slug: "orkelljunga", namn: "Örkelljunga", lan: "Skåne län", lat: 56.283, lon: 13.279 },
];
/** Luckkommuner inom km från en punkt (kommunsidans grannlänkar). */
export const luckorNara = (p, km = 45) => (p?.lat == null ? [] : LUCKOR.map((l) => ({ ...l, km: Math.hypot((l.lat - p.lat) * 111.2, (l.lon - p.lon) * 111.2 * Math.cos((p.lat * Math.PI) / 180)) })).filter((l) => l.km <= km).sort((a, b) => a.km - b.km));
export const luckorI = (lanNamn) => LUCKOR.filter((l) => l.lan === lanNamn);
