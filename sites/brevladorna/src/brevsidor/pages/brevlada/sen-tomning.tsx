// Avsnittet "sen tömning" på kommunsidorna och översikten över sena lådor på /brevlada/tomningstider.
// Bara kommuner med minst 10 lådor som töms kl. 16 eller senare på vardagar får avsnittet (SEN_KOMMUNER i data.ts).
// Den tidigare sidan /brevlada/sen-tomning är sammanslagen med tömningstider (301, se SAMMANSLAGNA i fas.ts).
import type { Brevlada, Kommun } from "../../data/types";
import { SEN_GRANS, SEN_KOMMUNER, ladorI, statistik, sistaVardag, vidText } from "../../components/brevlada/data";
import { Fakta, LadTabell, SenastLista, lador, procent, tal } from "../../components/brevlada/ui";
import { kommunHref } from "./kommun";

export const senPath = (k: Kommun) => `${kommunHref(k)}#sen-tomning`;
export const TIMME = SEN_GRANS.slice(0, 2);

/** Vanligaste sena tid bland lådorna (vid lika: den senare). */
function vanligastSen(sen: Brevlada[]): string | null {
  const per = new Map<string, number>();
  for (const b of sen) per.set(sistaVardag(b)!, (per.get(sistaVardag(b)!) ?? 0) + 1);
  if (per.size < 2) return null;
  return [...per].sort((a, b) => b[1] - a[1] || b[0].localeCompare(a[0]))[0][0];
}

/** Sen tömning som avsnitt på kommunsidan (de tidigare sidorna /brevlada/sen-tomning/<stad> är sammanslagna hit, 301). */
export function SenTomningAvsnitt({ k, sen }: { k: Kommun; sen: Brevlada[] }) {
  const s = statistik(ladorI(k.kommunkod));
  const forstaLada = sen[0];
  const vanligast = vanligastSen(sen);
  const d = sen.filter((b) => b.daglig).length;
  return (
    <section aria-labelledby="sen-tomning" id="sen-tomning-avsnitt" className="scroll-mt-4">
      <h2 id="sen-tomning" className="scroll-mt-4">Sen tömning: brevlådor i {k.namn}</h2>
      <Fakta rubrik={`Sen tömning i ${k.namn}`} rader={[
        [`Från ${TIMME}`, `${lador(sen.length)} (${procent(sen.length, s.medVardag)} %)`],
        ["Senast", `kl. ${sistaVardag(forstaLada)}, ${vidText(forstaLada)}${forstaLada.ort && forstaLada.ort !== k.namn ? ` i ${forstaLada.ort}` : ""}`],
        ["Av dem varje vardag", d === sen.length ? "alla" : d ? tal(d) : "ingen"],
        vanligast ? ["Vanligast sena tid", `kl. ${vanligast}`] : null,
      ]} />
      <LadTabell lador={sen} rubrik={`Från kl. ${TIMME}, ${k.namn}`} visaOrt />
      <p className="mt-3 text-sm"><a className="underline underline-offset-2" href="/brevlada/tomningstider#sena">Fler kommuner med sena lådor</a></p>
    </section>
  );
}

/** Översikten på /brevlada/tomningstider: kommunerna med flest sena lådor och de tre som töms sist i var och en. */
export function SenaKommuner() {
  return (
    <>
      <ul data-lista="platser" className="mt-3 grid gap-2 sm:grid-cols-2">
        {SEN_KOMMUNER.map((x) => (
          <li key={x.k.slug}>
            <a href={senPath(x.k)} className="flex min-h-11 items-center justify-between rounded-lg border border-border bg-card px-4 py-2 hover:bg-secondary">
              <div className="font-medium">{x.k.namn}</div>
              <div className="text-sm text-muted-foreground">{lador(x.lador.length)}, sist kl. {sistaVardag(x.lador[0])}</div>
            </a>
          </li>
        ))}
      </ul>
      {SEN_KOMMUNER.slice(0, 12).map((x) => {
        const dagl = x.lador.filter((b) => b.daglig).length;
        return (
          <section key={x.k.slug} aria-labelledby={`sen-${x.k.slug}`}>
            <h3 id={`sen-${x.k.slug}`}>{x.k.namn}: {lador(x.lador.length)}, sist kl. {sistaVardag(x.lador[0])}</h3>
            <p className="mt-1 text-sm text-muted-foreground">Varje vardag: {dagl === x.lador.length ? "alla" : dagl ? `${tal(dagl)} av ${tal(x.lador.length)}` : "ingen"}</p>
            <SenastLista lador={x.lador.slice(0, 3)} />
          </section>
        );
      })}
    </>
  );
}
