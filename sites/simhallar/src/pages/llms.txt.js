import { SITE, KAT, ORD, UPPDATERAD, KALLA } from "../site.js";
import { GUIDER } from "../lib/guider.js";
import { FORDJUPADE, fordjupning } from "../lib/fordjupning.js";

export function GET() {
  const storst = [...KAT.kommuner].sort((a, b) => b.enheter.length - a.enheter.length).slice(0, 25);
  const rader = [
    `# ${SITE.visningsnamn}`, "", `> ${SITE.beskrivning}`, "",
    `Uppdaterad: ${UPPDATERAD}. ${KAT.enheter.length} ${ORD.plur} i ${KAT.kommuner.length} kommuner. ${KALLA}`, "",
    "## Guider", ...GUIDER.map((g) => `- [${g.namn}](${SITE.url}${g.href}): ${g.text}`), `- [Alla guider](${SITE.url}/guider/)`, "",
    "## Län", ...KAT.lan.map((l) => `- [${l.namn}](${SITE.url}${l.href}): ${l.antal} ${ORD.plur}`), "",
    // Sidor med handinsamlade fakta (kommunens eller badets egen sida som källa, med hämtdatum på sidan).
    "## Bad och kommuner med fördjupade fakta", ...[...FORDJUPADE].sort().filter((p) => fordjupning(p).titel && fordjupning(p).beskrivning).map((p) => { const F = fordjupning(p); return `- [${F.titel}](${SITE.url}${p}): ${F.beskrivning} (fakta hämtade ${F.hamtad})`; }), "",
    "## Största kommunerna", ...storst.map((k) => `- [${k.namn}](${SITE.url}${k.href}): ${k.enheter.length} ${ORD.plur}`), "",
    `- [Om och källor](${SITE.url}/om/)`,
  ];
  return new Response(rader.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
