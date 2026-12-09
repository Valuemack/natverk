import { SITE, UPPDATERAD } from "../site.js";
import { ref, kr, RIKS, KOMMUNATGARDER, KP_PERIOD, REF_NASTA, LAN } from "../priser.js";
import { BEHANDLINGAR } from "../behandlingar.js";
import { STOD } from "../stod.js";

export function GET() {
  const r = ref("101");
  const rader = [
    `# ${SITE.visningsnamn}`, "", `> ${SITE.beskrivning}`, "",
    `Granskad: ${UPPDATERAD}. Källor: TLV (referenspriser, Tandpriskollens kommunstatistik ${KP_PERIOD}), Försäkringskassan.`, "",
    "## Nyckeltal",
    `- Referenspris basundersökning hos tandläkare: ${kr(r.allman)} (2026), ${kr(r.nasta)} från ${REF_NASTA}.`,
    ...KOMMUNATGARDER.map((a) => `- Mittkommunens medianpris (${KP_PERIOD}) för ${a.namn.toLowerCase()}: ${kr(RIKS[a.nr])}.`),
    `- Högkostnadsskydd: allt upp till ${kr(STOD.karens)} själv, 50 % mellan ${kr(STOD.karens)} och ${kr(STOD.tak)}, 15 % över (tolv månader, referenspris).`,
    "- Från det år man fyller 67: 10 % av referenspriset för behandlingar i särskild tandvårdsersättning (sedan 1 jan 2026).", "",
    "## Sidor",
    `- [Kalkylator](${SITE.url}/#kalkylator)`, `- [Alla referenspriser](${SITE.url}/priser/)`,
    ...BEHANDLINGAR.map((b) => `- [${b.h1}](${SITE.url}/priser/${b.slug}/)`),
    `- [Billigaste tandläkaren per kommun](${SITE.url}/billigast-tandlakare/)`,
    ...LAN.filter((l) => l.href).map((l) => `- [Tandläkarpriser i ${l.namn}](${SITE.url}${l.href})`),
    `- [Högkostnadsskydd](${SITE.url}/hogkostnadsskydd-tandvard/)`, `- [Tandvårdsbidrag](${SITE.url}/tandvardsbidrag/)`, `- [67 år och äldre](${SITE.url}/tandvard-67-ar/)`, `- [Om och källor](${SITE.url}/om/)`,
  ];
  return new Response(rader.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
