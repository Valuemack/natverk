import { SITE, KAT, ORD, UPPDATERAD, KALLA } from "../site.js";

export function GET() {
  const storst = [...KAT.kommuner].sort((a, b) => b.enheter.length - a.enheter.length).slice(0, 25);
  const rader = [
    `# ${SITE.visningsnamn}`, "", `> ${SITE.beskrivning}`, "",
    `Uppdaterad: ${UPPDATERAD}. ${KAT.enheter.length} ${ORD.plur} i ${KAT.kommuner.length} kommuner. ${KALLA}`, "",
    "## Län", ...KAT.lan.map((l) => `- [${l.namn}](${SITE.url}${l.href}): ${l.antal} ${ORD.plur}`), "",
    "## Största kommunerna", ...storst.map((k) => `- [${k.namn}](${SITE.url}${k.href}): ${k.enheter.length} ${ORD.plur}`), "",
    "## Guider",
    `- [Apotekskedjor i Sverige](${SITE.url}/guider/apotekskedjor/): antal apotek, län och tillståndshavare per kedja`,
    `- [Starta apotek](${SITE.url}/guider/starta-apotek/): tillstånd, krav, avgifter och handläggningstid`,
    `- [Receptfria läkemedel utanför apotek](${SITE.url}/guider/receptfria-lakemedel-utanfor-apotek/): anmälan, årsavgift och kontroll`,
    `- [Apotek på nätet, dosapotek och apoteksombud](${SITE.url}/guider/apotek-pa-natet-dos-och-ombud/): apotek utan disk`, "",
    `- [Om och källor](${SITE.url}/om/)`,
  ];
  return new Response(rader.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
