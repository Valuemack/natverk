// Kort innehållsförteckning för språkmodellers sökverktyg.
import { SAJTNAMN, UNDERTITEL, absolut, KOMMUNSIDOR, ENHETER, BYGGDAG } from "../grund.js";
import { KAPITEL } from "../kapitel.js";

export function GET() {
  const rader = [
    `# ${SAJTNAMN}`, "", `> ${UNDERTITEL}. Regler om komvux, sfi, yrkesvux och studiemedel med källa i skollagen, förordningen om vuxenutbildning, CSN och Skolverket, samt Skolverkets register över ${ENHETER.length} skolenheter.`, "",
    `Byggd ${BYGGDAG}.`, "",
    "## Kapitel", ...KAPITEL.map((k) => `- [${k.namn}](${absolut(k.href)}): ${k.kort}`), "",
    "## Kommuner", `- [Alla kommuner](${absolut("/kommunerna/")})`, ...KOMMUNSIDOR.map((k) => `- [Komvux i ${k.namn}](${absolut(k.href)})`), "",
    `- [Om sajten, källor och metod](${absolut("/om/")})`,
  ];
  return new Response(rader.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
