import { SITE, KAT, UPPDATERAD, KALLA, MED_SIDA, SAMLINGAR } from "../site.js";
import { GUIDER } from "../guider.js";

export function GET() {
  const storst = [...MED_SIDA].sort((a, b) => b.enheter.length - a.enheter.length).slice(0, 30);
  // Kommunernas gatutaxa, en citerbar rad per kommun med källa och datum (data/kommuntaxor.json).
  const taxa = MED_SIDA.filter((k) => k.taxa).map((k) => {
    const z = k.taxa.zoner.filter((x) => x.timpris).map((x) => x.timpris);
    const kort = k.taxa.svar ?? (z.length ? `På gatan kostar det ${Math.min(...z)}–${Math.max(...z)} kr i timmen beroende på zon.` : null);
    const kalla = k.taxa.kallor?.[0];
    return kort && `- [Parkering i ${k.namn}](${SITE.url}${k.href}): ${kort}${kalla ? ` Källa: ${kalla.namn}, kontrollerad ${kalla.hamtad}.` : ""}`;
  }).filter(Boolean);
  const rader = [
    `# ${SITE.visningsnamn}`, "", `> ${SITE.beskrivning}`, "",
    `Uppdaterad: ${UPPDATERAD}. ${KAT.enheter.length} parkeringar i ${KAT.kommuner.length} kommuner. ${KALLA}`, "",
    "## Urval", `- [Gratis parkering](${SITE.url}/gratis-parkering/)`, `- [Parkeringshus och garage](${SITE.url}/parkeringshus/)`, `- [Pendlarparkering](${SITE.url}/pendlarparkering/)`, `- [Parkering med laddning](${SITE.url}/laddning/)`, `- [Flygplatsparkering](${SITE.url}/flygplatsparkering/)`, "",
    "## Samlingssidor", ...SAMLINGAR.map((x) => `- [${x.namn}](${SITE.url}${x.href}): ${x.enheter.length} parkeringar med avstånd till ${x.plats}`), "",
    "## Gatuparkering per kommun (kommunens egen taxa)", ...taxa, "",
    "## Guider", ...GUIDER.map((g) => `- [${g.namn}](${SITE.url}/guider/${g.slug}/): ${g.text}`), "",
    "## Län", ...KAT.lan.map((l) => `- [${l.namn}](${SITE.url}${l.href}): ${l.antal} parkeringar`), "",
    "## Största kommunerna", ...storst.map((k) => `- [Parkering i ${k.namn}](${SITE.url}${k.href}): ${k.enheter.length} parkeringar`), "",
    `- [Om, källor och metod](${SITE.url}/om/)`,
  ];
  return new Response(rader.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
