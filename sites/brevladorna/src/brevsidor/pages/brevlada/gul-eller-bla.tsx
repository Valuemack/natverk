// /brevlada/gul-eller-bla – ombyggd med kontrollerade uppgifter (Postmuseum, Sveriges Radio) och tydligt vad vi inte vet.
import type { Route } from "../../routes";
import { articleLd, breadcrumbLd } from "../../lib/seo";
import { BK } from "../../components/brevlada/kallor";
import { BREVLADA, Kallor, Kl, MerOmBrevlador, Ram, START, Sidhuvud, Svar } from "../../components/brevlada/ui";

const PATH = "/brevlada/gul-eller-bla";
const UPPDATERAD = "2026-11-26";
const H1 = "Gul eller blå brevlåda – vilken gäller ditt brev?";
const DESC = "Gul eller blå brevlåda? Den gula tar alla frankerade brev, till Sverige och utlandet. Den blå kom till för lokalpost. Färgernas historia och läget i dag.";

function Sida() {
  return (
    <article className="max-w-3xl">
      <Sidhuvud smulor={[START, BREVLADA, { namn: "Gul eller blå", href: PATH }]} h1={H1} />
      <Svar datum={UPPDATERAD} kalla="Postmuseum, PTS och Sveriges Radio, se källistan">
        <p>
          Ta den gula. PostNords gula brevlåda tar emot alla frankerade brev, oavsett om de ska inom Sverige eller utomlands. Den blå lådan
          sattes upp för lokalpost, brev till mottagare i samma ort och kringliggande postnummer, så att sorteringen skulle gå fortare. Hur
          PostNord använder blå lådor i dag har vi inte hittat något aktuellt besked om.
        </p>
      </Svar>

      <div className="prosa">
        <h2>Gul mot blå på en rad</h2>
      </div>
      <Ram rubrik="Gul och blå brevlåda jämförda">
        <thead><tr><th scope="col"></th><th scope="col">Gul låda</th><th scope="col">Blå låda</th></tr></thead>
        <tbody>
          <tr><th scope="row">Tar emot</th><td>Brev inom Sverige och till utlandet</td><td>Lokalpost: brev inom orten och närliggande postnummer</td></tr>
          <tr><th scope="row">Infördes</th><td>Gul färg från 1912</td><td>Provades i Stockholm 1988</td></tr>
          <tr><th scope="row">Skäl</th><td>Postens färg, ersatte svart</td><td>Förhandssorterad post gick fortare</td></tr>
          <tr><th scope="row">Läget nu</th><td>Den vanliga lådan i hela landet</td><td>Antalet kvar är okänt</td></tr>
        </tbody>
      </Ram>

      <div className="prosa">
        <h2>Varför är brevlådan gul?</h2>
        <p>
          Sveriges första brevlådor var svarta, i Postverkets färg. År 1912 bytte Postverket till gult och målade om de gamla lådorna
          (<Kl k={BK.pmBrevlador}>Postmuseum</Kl>). Spårvagnarnas brevlådor, som kom 1906, höll länge kvar egna färger. Stockholms var röda,
          Malmös bruna, Göteborgs ljusblå och Uppsalas gula. År 1923 blev även de gula.
        </p>

        <h2>Röda brevlådor</h2>
        <p>
          Sådana har funnits, men bara för särskild post. Exempel är luftpost på 1930-talet och julkort under ett försök i Stockholm 1990
          (<Kl k={BK.pmBrevlador}>Postmuseum</Kl>).
        </p>

        <h2>Därför blev vissa lådor blå</h2>
        <p>
          Målet var att varje brev skulle nå fram över natten. Var breven redan uppdelade efter område gick sorteringen snabbare, så 1988
          provades särskilda lokalbrevlådor i Stockholm (<Kl k={BK.pmLokalpost}>Postmuseum, Brevlåda 42</Kl>). Sex år senare, 1994, döptes
          lokalbrev om till regionalbrev (<Kl k={BK.pmRegional}>Postmuseum, Brevlåda 45</Kl>).
        </p>
        <p>
          Lokalpostens lådor var blå. Postgirot hade redan blå lådor, och de målades vita för att inte förväxlas med de nya
          (<Kl k={BK.pmTjuvar}>Postmuseum, Brevlåda 39</Kl>). År 2009 fanns nära 30 000 gula och blå lådor. Posten beskrev då de blå som
          lådor för brev till samma ort och närliggande postnummer, och de skulle framöver täcka mindre områden (<Kl k={BK.sr2009}>Sveriges Radio</Kl>).
        </p>

        <h2>Står det blå lådor kvar i dag?</h2>
        <p>
          Säkert svar saknas. Postmuseum skrev 2021 att lokalpostlådorna hade fått en ljusare blå nyans, så då fanns det åtminstone blå lådor
          (<Kl k={BK.pmVanliga}>Postmuseum, Brevlåda 47</Kl>). Därefter har tusentals lådor försvunnit, och PTS räknade drygt 15 500 i början av
          2026 (<Kl k={BK.pts2026}>PTS</Kl>), utan att skilja på färg. PostNords brevlådelista, som kartan här bygger på, skiljer inte heller på färg.
        </p>
        <p>
          Hittar du en blå låda, läs skylten. Den talar om vad lådan tar emot och när den töms.
        </p>

        <h2>Om brevet hamnar i fel låda</h2>
        <p>
          Hur PostNord i dag hanterar ett brev till en annan ort som lagts i en blå låda har vi inte fått något aktuellt besked om. Om brevet då
          blir försenat eller kommer fram i samma takt kan vi därför inte säga. Den gula lådan tar alla brev och är det säkra valet.
        </p>

        <h2>Så ser PostNords låda ut</h2>
        <ul>
          <li>Gul, med PostNords eller Postens logotyp.</li>
          <li>På luckan står tömningstiden för vardagar och, om lådan töms då, lördagar.</li>
          <li>Tejpat eller övertäckt inkast betyder att lådan är ur bruk. Hitta en annan via <a href="/brevlada/nara-mig">brevlåda nära mig</a>.</li>
        </ul>
        <p>
          Har din vanliga låda tagits bort? Guiden <a href="/guider/brevlada-borttagen">brevlådan borttagen</a> visar vad du kan göra. Hur
          tömningen fungerar står under <a href="/brevlada/tomningstider">tömningstider</a>.
        </p>
      </div>

      <MerOmBrevlador utan={[PATH]} />
      <Kallor lista={[BK.pmBrevlador, BK.pmLokalpost, BK.pmRegional, BK.pmTjuvar, BK.pmVanliga, BK.sr2009, BK.pts2026]} />
    </article>
  );
}

export const gulEllerBlaRoute = (): Route => ({
  path: PATH,
  head: {
    title: "Gul eller blå brevlåda? Färgerna och vad de betyder",
    description: DESC,
    path: PATH,
    lastmod: UPPDATERAD,
    jsonld: [
      breadcrumbLd([START, BREVLADA, { namn: "Gul eller blå", href: PATH }]),
      articleLd({ rubrik: H1, beskrivning: DESC, path: PATH, publicerad: "2026-11-26", uppdaterad: UPPDATERAD }),
    ],
  },
  render: () => <Sida />,
});
