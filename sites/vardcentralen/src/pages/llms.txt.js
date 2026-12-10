import { SITE, KAT, ORD, UPPDATERAD, KALLA_LANG as KALLA } from "../site.js";
import { harOppettider, oppetHelg, talText } from "@natverk/core/katalog.js";
import { RIKET, NPE_PERIOD } from "../lib/kommun.js";

// Fakta som går att citera, räknade ur samma data som sidorna (2026-12-08), plus länkar till hubbarna.
export function GET() {
  const E = KAT.enheter;
  const T = E.filter(harOppettider);
  const komma = (x) => x.toFixed(1).replace(".", ",");
  const storst = [...KAT.kommuner].sort((a, b) => b.enheter.length - a.enheter.length).slice(0, 25);
  const guider = [
    ["/byta-vardcentral/", "Byta vårdcentral"], ["/drop-in/", "Vårdcentraler med drop-in"], ["/akut-narakut-jourcentral/", "Akut, närakut eller jourcentral"],
    ["/vardcentral-betyg/", "Patienternas betyg (Nationell patientenkät)"], ["/hogkostnadsskydd-frikort/", "Högkostnadsskydd och frikort"], ["/guider/", "Alla guider"],
  ];
  const rader = [
    `# ${SITE.visningsnamn}`, "", `> ${SITE.beskrivning}`, "",
    `Uppdaterad: ${UPPDATERAD}. ${KALLA}`, "",
    "## Fakta",
    `- I katalogen finns ${talText(E.length)} ${ORD.plur} (vårdcentraler och hälsocentraler) i ${KAT.kommuner.length} kommuner, enligt 1177 Hitta vård.`,
    `- ${talText(E.filter((e) => e.extra?.dropin === true && e.extra?.dropin_strikt).length)} av dem har drop-in uttryckligen till läkare eller sjuksköterska enligt 1177, ytterligare ${talText(E.filter((e) => e.extra?.dropin_okand).length)} har drop-in-tider utan angiven inriktning. ${talText(E.filter((e) => e.extra?.dropin_endast_provtagning).length)} har drop-in bara för provtagning och räknas inte.`,
    `- ${talText(T.filter((e) => oppetHelg(e, "sat") === true).length)} har öppet på lördagar och ${talText(T.filter((e) => oppetHelg(e, "sun") === true).length)} på söndagar, av ${talText(T.length)} med kända öppettider.`,
    `- ${RIKET.privatAndel} procent drivs av privata vårdgivare på uppdrag av regionerna.`,
    `- Snittbetyget för tillgänglighet i Nationell patientenkät ${NPE_PERIOD} är ${komma(RIKET.till)} av 100 (Vårdbetyg, CC BY 4.0).`, "",
    "## Guider", ...guider.map(([h, t]) => `- [${t}](${SITE.url}${h})`), "",
    "## Län", ...KAT.lan.map((l) => `- [${l.namn}](${SITE.url}${l.href}): ${l.antal} ${ORD.plur}`), "",
    "## Största kommunerna", ...storst.map((k) => `- [${k.namn}](${SITE.url}${k.href}): ${k.enheter.length} ${ORD.plur}`), "",
    `- [Om och källor](${SITE.url}/om/)`,
  ];
  return new Response(rader.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
