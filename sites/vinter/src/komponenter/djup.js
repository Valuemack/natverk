// Färgklasser för snödjup (cm). Samma klasser i kartan, tabellerna och verktyget.
export const KLASSER = [
  { klass: "d0", text: "ingen snö", max: 0 },
  { klass: "d1", text: "1–4 cm", max: 4 },
  { klass: "d2", text: "5–19 cm", max: 19 },
  { klass: "d3", text: "20–49 cm", max: 49 },
  { klass: "d4", text: "50–99 cm", max: 99 },
  { klass: "d5", text: "100 cm eller mer", max: Infinity },
];
export const djupKlass = (cm) => (cm == null || cm < 1 ? "d0" : KLASSER.find((k) => cm <= k.max).klass);
