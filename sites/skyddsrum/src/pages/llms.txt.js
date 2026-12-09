import { SITE, TOTALT, KOMMUNER, UTAN, TACKNING_SVERIGE, REGISTERDATUM, FOLKMANGD_AR, kortDatum, provlarm, tal, pct, datumText } from "../site.js";

export function GET() {
  const r = [...KOMMUNER].sort((a, b) => a.rank - b.rank);
  const larm = provlarm()[0];
  const rader = [
    `# ${SITE.visningsnamn}`, "", `> ${SITE.beskrivning}`, "",
    `- Registret hos Myndigheten för civilt försvar (${datumText(REGISTERDATUM)}) har ${tal(TOTALT.antal)} skyddsrum med ${tal(TOTALT.platser)} platser, ${pct(TACKNING_SVERIGE)} av befolkningen (SCB ${FOLKMANGD_AR}).`,
    `- Flest platser per invånare: ${r.slice(0, 3).map((k) => `${k.namn} ${pct(k.tackning)}`).join(", ")}. ${UTAN.length} kommuner saknar skyddsrum.`,
    `- Nästa provlarm med Hesa Fredrik: ${kortDatum(larm)} ${larm.getUTCFullYear()} kl 15.00.`,
    "- Ingen har ett tilldelat skyddsrum; man går till närmaste. Skyddsrummen ska kunna ställas i ordning inom två dygn (SR 15). Inga djur får tas med (MCF).",
    "- Oberoende sajt. Officiell information: krisinformation.se, mcf.se och kommunen. Vid fara för liv: 112.",
    "", "## Viktiga sidor",
    `- [Närmaste skyddsrum](${SITE.url}/#narmaste)`,
    `- [Skyddsrum per kommun](${SITE.url}/kommuner/)`,
    `- [Hur många skyddsrum finns det i Sverige](${SITE.url}/skyddsrum-i-sverige/)`,
    `- [Hesa Fredrik och VMA](${SITE.url}/hesa-fredrik/)`,
    `- [Vad ska man ha med sig till skyddsrum](${SITE.url}/vad-ska-man-ha-med-sig-till-skyddsrum/)`,
    `- [Så fungerar ett skyddsrum](${SITE.url}/sa-fungerar-ett-skyddsrum/)`,
    `- [Ny skyddsrumslag 2026 för fastighetsägare](${SITE.url}/skyddsrum-ny-lag-fastighetsagare/)`,
    `- [Källor och metod](${SITE.url}/om/)`,
  ];
  return new Response(rader.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
