// /brevlada/nara-mig – verktyget. Datan (/data/brevlador-min.json) hämtas först när besökaren klickar.
// Runt ön finns statiskt innehåll så att sidan är användbar även utan JavaScript.
import type { Route } from "../../routes";
import { O } from "../../components/O";
import { breadcrumbLd } from "../../lib/seo";
import { DATALAGE, harSida, KOMMUNER, LAN, META, NATIONELL, ALLA } from "../../components/brevlada/data";
import { BK } from "../../components/brevlada/kallor";
import { Attribution, Metod, BREVLADA, Kallor, Kl, MerOmBrevlador, START, Sidhuvud, Svar, procent, tal } from "../../components/brevlada/ui";
import { kommunHref } from "./kommun";
import { lanPath } from "./lan";
import { KartaRuta } from "../../components/KartaRuta";

const PATH = "/brevlada/nara-mig";

function Sida() {
  const n = META?.antalBrevlador ?? ALLA.length;
  const storst = [...KOMMUNER].sort((a, b) => b.antalBrevlador - a.antalBrevlador).slice(0, 20);
  return (
    <div className="max-w-4xl">
      <Sidhuvud smulor={[START, BREVLADA, { namn: "Nära mig", href: PATH }]} h1="Brevlåda nära mig" />
      <Svar datum={DATALAGE}>
        <p>
          Närmaste brevlåda på ett tryck: knappen nedan tar fram de tio postlådor som står närmast dig, med gata, avstånd, tömningstid, tömningsdagar
          och hur länge det är kvar till nästa tömning. Vill du inte dela positionen går det lika bra att skriva en gata
          eller ort. Positionen används bara i din webbläsare, för att räkna ut avstånden.
        </p>
      </Svar>

      <div className="mt-6">
        <O namn="BrevladaNaraMig" props={{ utan: Object.fromEntries(KOMMUNER.filter((k) => !harSida(k)).map((k) => [k.slug, k.lanSlug])) }} />
      </div>

      <KartaRuta sida={PATH} typ="brevlada" alla />

      <section aria-labelledby="sa-fungerar" className="prosa">
        <h2 id="sa-fungerar">Hur listan räknas fram</h2>
        <p>
          Sökningen går igenom alla {tal(n)} brevlådor på kartan, i hela Sverige. Tömningstid finns för {procent(NATIONELL.medTid, n)} procent av
          dem. Nedräkningen följer svensk tid och vet om veckodagen: söndagar och röda dagar räknas som dagar utan tömning. Inför påskafton,
          midsommarafton, julafton och nyårsafton varnar listan för att tiden kan avvika. Lådor som inte töms varje vardag räknas bara på sina egna dagar.
        </p>
        <p>
          Avståndet mäts fågelvägen, så den verkliga promenaden kan bli längre. Tryck på Karta vid lådan för att se vägen dit. Kartan nedanför
          listan visar varje låda i landet och laddas först när du scrollar ner till den, vilket håller sidan lätt på mobilen.
        </p>

        <h2>Hinner jag till lådan i dag?</h2>
        <p>
          Det beror på lådan. Av PostNords lådor är drygt 3 000 prioriterade och töms varje dag. De andra töms i samband med brevbärarens
          utdelning (<Kl k={BK.pts2026}>PTS</Kl>), och sedan maj 2024 är det för de flesta varannan arbetsdag (<Kl k={BK.dpsVarannan}>Dagens PS</Kl>).
          Tiden i listan är den som står på skylten. Har du bråttom, välj en låda i en större ort som töms sent, till exempel bland{" "}
          <a href="/brevlada/sen-tomning">lådorna med sen tömning</a>.
        </p>

        <h2>Stämmer inte lådan?</h2>
        <p>
          Lådorna och tiderna kommer från PostNords brevlådelista och kan ha hunnit ändras, så skylten på luckan gäller. Har lådan tagits bort helt finns råd i guiden{" "}
          <a href="/guider/brevlada-borttagen">brevlådan borttagen</a>.
        </p>
      </section>

      <section aria-labelledby="utan-position">
        <h2 id="utan-position">Postlåda nära mig, utan position</h2>
        <p className="mt-2 text-muted-foreground">Välj din kommun i stället. Där står varje känd låda med adress och tid.</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {storst.map((k) => (
            <li key={k.slug}><a href={kommunHref(k)} className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-4 hover:bg-secondary">{k.namn}</a></li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-muted-foreground">
          Län:{" "}
          {LAN.map((l, i) => <span key={l.slug}>{i ? ", " : ""}<a className="underline underline-offset-2" href={lanPath(l)}>{l.namn}</a></span>)}
        </p>
      </section>

      <Metod antal={n} medTid={NATIONELL.medTid} datum={DATALAGE} />
      <MerOmBrevlador utan={[PATH]} />
      <Kallor lista={[BK.pts2026, BK.dpsVarannan, BK.svtSondag]} />
      <Attribution datum={DATALAGE} />
    </div>
  );
}

export const naraMigRoute = (): Route => ({
  path: PATH,
  head: {
    title: "Brevlåda nära mig – de 10 närmaste postlådorna",
    description: "Brevlåda nära mig: se de tio närmaste postlådorna på kartan, med gata, avstånd, tömningstid och vilka dagar de töms. Med position eller adress.",
    path: PATH,
    lastmod: DATALAGE,
    jsonld: [breadcrumbLd([START, BREVLADA, { namn: "Nära mig", href: PATH }])],
  },
  render: () => <Sida />,
});
