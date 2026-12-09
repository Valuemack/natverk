import { GUIDER } from "../lib/guider-lista.js";
import { RANKING, varstaManad, ortSnittAr } from "../lib/fakta.js";
import { SITE, REGIONER, TYPER, SVERIGE, prognosFor, KALENDER_AR, kalenderFor, kalenderFullFor, MIN_AR_SUMMA, mmdd, UPPDATERAD } from "../site.js";

export function GET() {
  const bjork = TYPER.find((t) => t.slug === "bjork");
  const riks = SVERIGE ? prognosFor(SVERIGE) : null;
  const rader = [
    `# ${SITE.visningsnamn}`,
    "",
    `> ${SITE.beskrivning}`,
    "",
    `Uppdaterad: ${UPPDATERAD}. Prognoser och mätdata: Palynologiska laboratoriet, Naturhistoriska riksmuseet (prognoser CC BY-ND 4.0, mätdata CC BY-SA 4.0).`,
    riks ? `Senaste riskprognos för hela landet gäller ${riks.start} till ${riks.slut}.` : "",
    "",
    "## Viktiga sidor",
    `- [Pollenkalender](${SITE.url}/pollenkalender/)`,
    ...TYPER.map((t) => `- [${t.namn}](${SITE.url}/pollen/${t.slug}/)`),
    "",
    "## Guider",
    ...GUIDER.map((g) => `- [${g.namn}](${SITE.url}${g.href}): ${g.text}`),
    "",
    "## Orter",
    ...REGIONER.map((r) => { const x = RANKING.find((y) => y.r === r); const vm = varstaManad(r); return `- [Pollenprognos ${r.namn}](${SITE.url}/${r.slug}/)${bjork && kalenderFullFor(r, bjork) ? `: björkpollen brukar börja runt ${mmdd(kalenderFullFor(r, bjork).typisk_start)} (median ${(() => { const y = kalenderFullFor(r, bjork).ar.filter((z) => z.summa >= (MIN_AR_SUMMA.bjork ?? 0)).map((z) => z.ar); return y[0] === y.at(-1) ? y[0] : `${y[0]}–${y.at(-1)}`; })()})` : ""}${x ? `; i snitt ${x.hoga} dagar per år med höga pollenhalter (${x.delad ? "delad " : ""}plats ${x.plats} av ${RANKING.length}, ${ortSnittAr(r)})` : ""}${vm ? `; värsta månaden ${vm.namn}` : ""}`; }),
  ].filter((x) => x !== null);
  return new Response(rader.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
