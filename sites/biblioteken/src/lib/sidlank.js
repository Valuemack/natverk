// Tydliga länkar mellan kommunsida och huvudbibliotekets sida där båda konkurrerar om samma sökning
// (granskning 2026-12-11, kannibalisering). Kommunsidan är listan och jämförelsen av alla bibliotek, enhetssidan har
// öppettider, adress och huset. Visas först när sidans frysning (src/lib/frys.js) har släppt.
// 301 är bara ett förslag (seo/sammanslagning-forslag.csv, internt) och kräver ägarens beslut.
export const SIDLANK = {
  "/taby/": { fore: "Öppettider, adress och mer om huvudbiblioteket står på en egen sida: ", href: "/taby/taby-bibliotek/", text: "Täby bibliotek (huvudbiblioteket på Biblioteksgången) – öppettider", efter: "." },
  "/taby/taby-bibliotek/": { fore: "Jämför med Täbys övriga bibliotek: ", href: "/taby/", text: "alla sex bibliotek i Täby med öppettider sida vid sida", efter: "." },
};
