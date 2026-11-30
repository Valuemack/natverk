// badstränder.se:s egen röst för katalogmallarna (se packages/core/src/rost.js).
// Vinkel: vattnet – provtagning, klassning och var man kan bada i kommunen.
export const ROST = {
  kommunTitel: ({ k, n }) => [`Bada i ${k.namn} – ${n} badplatser och vattenprov`, `Bada i ${k.namn}: ${n} badplatser`],
  kommunSvar: ({ k, n }) => `${n === 1 ? `${k.namn} har en badplats` : `${n} badplatser i ${k.namn}`} finns i HaV:s register. För EU-baden tar kommunen vattenprov under sommaren och klassar vattnet efter fyra säsonger.`,
  kommunBesk: ({ k }) => ["Vattenprov, klassning och var du hittar badplatserna.", `Bada i grannkommunerna till ${k.namn}.`, "Källa: Havs- och vattenmyndigheten."],
  lanTitel: ({ l }) => [`Bada i ${l.namn}: ${l.antal} badplatser`, `Badplatser i ${l.kortnamn}`],
  lanSvar: ({ l, storst }) => `${l.antal} badplatser i ${l.namn}. ${storst[0].namn} har flest med ${storst[0].enheter.length}.`,
  lanBesk: () => ["Badplatser och provtagning i varje kommun.", "EU-baden provtas varje sommar.", "Källa: Havs- och vattenmyndigheten."],
  rubrik: {
    alla: (k) => `Badplatserna i ${k.namn}`,
    ort: (ort) => `Bada i ${ort}`,
    grannar: () => "Bada i en grannkommun",
    lanStorst: () => "Flest badplatser",
  },
  ordning: {
    kommun: ["lista", "slot", "grannar"],
    lan: ["tabell", "storst"],
  },
};
