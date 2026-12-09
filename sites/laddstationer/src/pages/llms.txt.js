import { SITE, ST, DC, HPC, KAT, VAGAR, OPERATORER, DATA_DATUM, kontaktAntal, tal } from "../site.js";

export function GET() {
  const lan = [...KAT.lan].sort((a, b) => b.enheter.length - a.enheter.length);
  const rader = [
    `# ${SITE.visningsnamn}`,
    "",
    `> ${SITE.beskrivning}`,
    "",
    `- ${tal(ST.length)} laddstationer för elbil i ${KAT.kommuner.length} kommuner (OpenStreetMap, © OpenStreetMap-bidragsgivare, ODbL; data per ${DATA_DATUM}).`,
    `- Snabbladdare (DC): ${tal(DC.length)}. Med 150 kW eller mer: ${HPC.length}. Med CCS: ${kontaktAntal(ST, "ccs")}. Med Typ 2: ${kontaktAntal(ST, "typ2")}. Med CHAdeMO: ${kontaktAntal(ST, "chademo")}.`,
    `- Flest laddstationer per län: ${lan.slice(0, 3).map((l) => `${l.namn} ${l.enheter.length}`).join(", ")}.`,
    `- Största operatörer: ${OPERATORER.slice(0, 5).map((o) => `${o.namn} ${o.antal}`).join(", ")}.`,
    ...VAGAR.filter((v) => v.stopp.length > 1).map((v) => `- ${v.namn} (${v.strack}): ${v.stopp.length} laddstopp med snabbladdare, i snitt ett var ${Math.round(v.snitt)} km, längsta glapp ${v.storstaGlapp ? Math.round(v.storstaGlapp.tillNasta) : "–"} km.`),
    "- Sajten visar inte realtidsstatus; operatörernas listpriser finns på /laddkostnad/ med källa och datum. Sajten är oberoende av alla laddoperatörer.",
    "",
    "## Viktiga sidor",
    `- [Snabbladdare i Sverige](${SITE.url}/snabbladdare/)`,
    `- [Kontakter: CCS, Typ 2 och CHAdeMO](${SITE.url}/kontakter/)`,
    `- [Laddstopp längs E-vägarna](${SITE.url}/vagar/)`,
    `- [Laddoperatörer](${SITE.url}/operatorer/)`,
    `- [Laddtid för elbil](${SITE.url}/laddtid/)`,
    `- [Laddkostnad för elbil](${SITE.url}/laddkostnad/)`,
    `- [Källor och metod](${SITE.url}/om/)`,
    "",
    "## Operatörer",
    ...OPERATORER.filter((o) => o.sida).map((o) => `- [${o.namn}](${SITE.url}${o.href})`),
    "",
    "## Län",
    ...KAT.lan.map((l) => `- [Laddstationer i ${l.namn}](${SITE.url}${l.href})`),
  ];
  return new Response(rader.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
