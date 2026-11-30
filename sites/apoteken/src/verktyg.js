// Startsidans sökverktyg: sajtens egna filter, extra rad i träfflistan och nyckeltal.
// Testerna körs vid bygget och skrivs som id:n i /narmaste.json (se @natverk/core/katalog/Sokverktyg.astro).
// apoteken.nu är registret: filtren och siffrorna handlar om kedja och tillståndshavare. Tider (söndag,
// kväll, helgdag) hör till jourapotek.se.
import { invanarePer, talText, FOLK_SVERIGE } from "@natverk/core/katalog.js";
import { KAT } from "./site.js";
const E = KAT.enheter;
const t = (n) => talText(n);
const kedja = (namn) => (e) => e.kedja === namn;
export const VERKTYG = {
  rubrik: "Hitta apotek nära dig",
  oppetNu: true,
  filter: [
    { id: "kronans", namn: "Kronans Apotek", test: kedja("Kronans Apotek") },
    { id: "apoteket", namn: "Apoteket", test: kedja("Apoteket") },
    { id: "hjartat", namn: "Apotek Hjärtat", test: kedja("Apotek Hjärtat") },
    { id: "doz", namn: "DOZ Apotek", test: kedja("DOZ Apotek") },
  ],
  rad: (e) => [e.kedja, e.tillstandshavare && !(e.kedja && e.tillstandshavare.startsWith(e.kedja)) ? e.tillstandshavare : null].filter(Boolean).join(" · ") || null,
  siffror: [
    { varde: t(E.length), text: "apotek i registret" },
    { varde: t(new Set(E.map((e) => e.tillstandshavare)).size), text: "tillståndshavare", href: "/guider/apotekskedjor/" },
    { varde: t(new Set(E.map((e) => e.kommun)).size), text: "kommuner med apotek" },
    { varde: t(invanarePer(FOLK_SVERIGE, E.length)), text: "invånare per apotek" },
  ],
};
