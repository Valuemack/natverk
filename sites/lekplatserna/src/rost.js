// lekplatserna.nu:s egen röst för katalogmallarna (se packages/core/src/rost.js).
// Vinkel: barnfamiljen – vad som finns på lekplatsen och vilka lekplatser som ligger nära varandra.
import { talText } from "@natverk/core/katalog.js";

export const ROST = {
  lanTitel: ({ l }) => [`Lekplatser i ${l.namn} – ${l.antal} st kommun för kommun`, `Lekplatser i ${l.kortnamn}`],
  lanSvar: ({ l, storst }) => `Kommunerna och öppna kartdata redovisar ${talText(l.antal)} lekplatser i ${l.namn}. ${storst[0].namn} har flest, ${talText(storst[0].enheter.length)}.`,
  lanBesk: () => ["Se hur många lekplatser varje kommun har och hitta temalekplatserna.", "Kommunernas register och öppna kartdata."],
  rubrik: {
    tathet: (k) => `Barn och lekplatser i ${k.namn}`,
    utanfor: () => "Lekplatser i en närliggande kommun",
    lanStorst: (l) => `Flest lekplatser i ${l.kortnamn}`,
  },
  ordning: { lan: ["storst", "tabell"] },
  tathet: ({ t, k }) => `${talText(t.n)} lekplatser på ${talText(t.folk)} invånare: en per ${talText(t.per)} i ${k.namn}, att jämföra med en per ${talText(t.perRiket)} i hela landet.`,
  utanforIntro: () => "Kommunen har få registrerade lekplatser, så här är de närmaste på andra sidan kommungränsen.",
};
