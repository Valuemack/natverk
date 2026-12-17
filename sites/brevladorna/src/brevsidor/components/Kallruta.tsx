// En samlad källruta sist på sidan (granskningen 2026-12-10: högst en källrad per sida, med länk till /om#kallor).
// Ersätter de separata raderna för PostNords brevlådelista och Brings/OpenStreetMaps ombudsdata, och raden "En uppgift ur …"
// i det lokala avsnittet. Källan för en enskild lokal uppgift står kvar vid uppgiften. Test- och kontrollsidorna behåller
// de gamla raderna under mätperioden (frys.ts).
import { datumSv, medKallLank, TIDER_UPPD } from "./brevlada/ui";
import { BRING_DATUM, DATALAGE as OMBUD_DATALAGE } from "./postombud/data";

const lista = (x: string[]) => (x.length <= 1 ? x.join("") : `${x.slice(0, -1).join(", ")} och ${x[x.length - 1]}`);

export function Kallruta({ ladDatum, ombud = false, lokala = [], tatorter = false }: { ladDatum: string; ombud?: boolean; lokala?: string[]; tatorter?: boolean }) {
  const delar: string[] = [`PostNords brevlådelista (januari 2026, sammanställd ${datumSv(ladDatum)}; ${TIDER_UPPD}) för lådornas plats och tömningstider`];
  if (tatorter) delar.push("SCB:s tätorter för invånare och tätortsgränser");
  if (ombud) delar.push(`Brings lista över utlämningsställen${BRING_DATUM ? ` (hämtad ${datumSv(BRING_DATUM)})` : ""} och, för övriga nätverk, © OpenStreetMap-bidragsgivare (ODbL, hämtad ${datumSv(OMBUD_DATALAGE)}) för postombuden`);
  const lok = [...new Set(lokala)].sort((a, b) => a.localeCompare(b, "sv"));
  if (lok.length) delar.push(`${lista(lok)} för de lokala uppgifterna, med datum vid varje uppgift`);
  return (
    <p data-mall="gemensam" className="mt-6 text-sm text-muted-foreground">
      Källor: {medKallLank(lista(delar))}. <a className="underline underline-offset-2" href="/om#kallor">Så tas uppgifterna fram</a>
    </p>
  );
}
