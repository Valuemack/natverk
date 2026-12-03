import { lang, isoVecka } from "@natverk/core/datum.js";
import { helgdagarAr, nastaHelgdag, klamdagarAr } from "../lib/helgdagar.js";
import { arbetsdagarDetalj, GRUPPER } from "../lib/ledighet.js";
import { SITE, IDAG, AR } from "../site.js";
import { klamHref, helgArMal } from "../lib/sammanslagning.js";

export function GET() {
  const n = nastaHelgdag(IDAG, "rod");
  const rader = [
    `# ${SITE.visningsnamn}`,
    "",
    `> ${SITE.beskrivning}`,
    "",
    `Uppdaterad: ${IDAG.toISOString().slice(0, 10)}. Idag är det vecka ${isoVecka(IDAG).vecka}. Nästa röda dag: ${n.namn}, ${lang(n.datum)}.`,
    "",
    "## Viktiga sidor",
    `- [Röda dagar ${AR}](${SITE.url}/${AR}/)`,
    `- [Röda dagar ${AR + 1}](${SITE.url}/${AR + 1}/)`,
    `- [Klämdagar ${AR + 1}](${SITE.url}${klamHref(AR + 1)})`,
    `- [Arbetsdagar ${AR + 1}](${SITE.url}/arbetsdagar/#ar-${AR + 1}): ${arbetsdagarDetalj(AR + 1).totalt.arbetsdagar} arbetsdagar`,
    ...GRUPPER.map((g) => `- [${g.namn} ${AR + 1}](${SITE.url}${helgArMal(g.slug, AR + 1)})`),
    `- [Vilken vecka är det?](${SITE.url}/vecka/)`,
    `- [Kalender ${AR + 1} med veckonummer](${SITE.url}/vecka/${AR + 1}/)`,
    `- [Lönedagar och bankdagar](${SITE.url}/lonedag/)`,
    `- [Skollov: sportlov, påsklov och sommarlov](${SITE.url}/skollov/)`,
    `- [Valborg](${SITE.url}/valborg/)`,
    `- [Mors dag](${SITE.url}/mors-dag/)`,
    `- [Fars dag](${SITE.url}/fars-dag/)`,
    `- [Alla guider](${SITE.url}/guider/)`,
    `- [Flaggdagar ${AR + 1}](${SITE.url}/flaggdagar/#ar-${AR + 1})`,
    `- [Alla helgdagar](${SITE.url}/helgdagar/)`,
    `- [Källor och metod](${SITE.url}/om/)`,
    "",
    `## Röda dagar och helgaftnar ${AR + 1}`,
    ...helgdagarAr(AR + 1).map((h) => `- ${h.namn}: ${lang(h.datum)}${h.typ === "afton" ? " (helgafton)" : ""}`),
    "",
    `## Klämdagar ${AR + 1}`,
    ...klamdagarAr(AR + 1).map((k) => `- ${lang(k.datum)} (${k.orsak.namn})`),
  ];
  return new Response(rader.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
