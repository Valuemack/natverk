// /brevlada (sajtens startsida /) – ingången för "brevlåda", "närmaste brevlåda", "postlåda nära mig" och "när töms brevlådan".
// Ordning: hitta lådan (nära mig, sök kommun, län), sedan tiden, sedan korta svar med källa.
import type { Route } from "../../routes";
import { O } from "../../components/O";
import { breadcrumbLd } from "../../lib/seo";
import { DATALAGE, harSida, KOMMUNER, LAN, META, NATIONELL, SEN_KOMMUNER, kommunPerKod, senastTommda, ALLA } from "../../components/brevlada/data";
import { BK } from "../../components/brevlada/kallor";
import { sidLista } from "../../components/brevlada/ld";
import { Attribution, BREVLADA, Metod, Fragor, LaggTill, Staplar, Kallor, Kl, START, SenastLista, Sidhuvud, Siffror, Svar, procent, tal } from "../../components/brevlada/ui";
import { kommunHref } from "./kommun";
import { lanPath } from "./lan";

const PATH = "/brevlada";

function Sida() {
  const n = META?.antalBrevlador ?? ALLA.length;
  const medTid = META?.medTid ?? NATIONELL.medTid;
  const topp = senastTommda(ALLA, 5);
  const storst = [...KOMMUNER].sort((a, b) => b.antalBrevlador - a.antalBrevlador).filter(harSida).slice(0, 30);
  const utan = Object.fromEntries(KOMMUNER.filter((k) => !harSida(k)).map((k) => [k.slug, k.lanSlug]));
  const sokLista = KOMMUNER.map((k) => [k.namn, kommunHref(k), k.antalBrevlador]);
  const vanl = NATIONELL.vanligaste[0];
  return (
    <div className="max-w-4xl">
      <Sidhuvud smulor={[START, BREVLADA]} h1="Hitta närmaste brevlåda – karta, gata och tömningstid" />
      <Svar datum={DATALAGE} kalla="PostNords brevlådelista och PTS">
        <p>
          Tryck på knappen här under, så ser du de tio brevlådor som står närmast dig: gatan, avståndet och när de töms nästa gång. Kartan
          täcker {tal(n)} lådor i alla 290 kommuner, och för {tal(medTid)} av dem finns tömningstiden inlagd. Senast på vardagar töms en
          låda kl. {NATIONELL.senaste}. Säger du postlåda menar vi samma sak: PostNords gula låda för frankerade brev.
        </p>
      </Svar>

      <section aria-labelledby="hitta" className="mt-6">
        <h2 id="hitta" className="mt-0!">Brevlåda nära mig</h2>
        <p className="mt-2 text-muted-foreground">Använd din position eller skriv en gata. Listan räknar ner till nästa tömning för varje låda.</p>
        <div className="mt-3"><O namn="BrevladaNaraMig" props={{ utan }} /></div>
      </section>

      <div className="mt-6 rounded-xl border border-border bg-card p-5 shadow-sm">
        <h2 className="mt-0!">Brevlådor i din kommun</h2>
        <O namn="BrevladaSok" props={{ k: sokLista }} />
      </div>

      <nav aria-labelledby="vilken" className="mt-6 rounded-xl border border-border bg-secondary/40 p-5">
        <h2 id="vilken" className="mt-0! text-lg">Genvägar</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          <li><a className="inline-flex min-h-11 items-center underline underline-offset-2" href="/brevlada/nara-mig">Postlåda nära mig, med karta</a></li>
          <li><a className="inline-flex min-h-11 items-center underline underline-offset-2" href="/brevlada/tomningstider">När töms brevlådan?</a></li>
          <li><a className="inline-flex min-h-11 items-center underline underline-offset-2" href="/brevlada/sen-tomning">Lådor som töms sent på dagen</a></li>
          <li><a className="inline-flex min-h-11 items-center underline underline-offset-2" href="/brevlada/gul-eller-bla">Gul eller blå låda</a></li>
          <li><a className="inline-flex min-h-11 items-center underline underline-offset-2" href="/guider/regler-for-egen-postlada">Postlådan hemma: höjd, lås och placering</a></li>
          <li><a className="inline-flex min-h-11 items-center underline underline-offset-2" href="/postombud">Postombud på kartan</a></li>
        </ul>
      </nav>

      <Siffror rader={[
        { etikett: "Lådor på kartan", varde: tal(n), not: "hela PostNords lista" },
        { etikett: "Har tömningstid", varde: `${procent(medTid, n)} %`, not: `${tal(medTid)} lådor` },
        { etikett: "Sista tömning", varde: NATIONELL.senaste ?? "–", not: "mån–fre, hela Sverige" },
        { etikett: "Töms varje vardag", varde: tal(NATIONELL.dagliga), not: "lådor" },
      ]} />

      <section aria-labelledby="lan">
        <h2 id="lan">Brevlådor län för län</h2>
        <p className="mt-2 text-muted-foreground">Varje länssida har kartan, en tabell över kommunerna och de lådor som töms sist.</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {LAN.map((l) => (
            <li key={l.slug}>
              <a href={lanPath(l)} className="flex min-h-11 items-center justify-between gap-2 rounded-lg border border-border bg-card px-4 py-2 hover:bg-secondary">
                <span className="font-medium">{l.namn}</span>
                <span className="text-sm tabular-nums text-muted-foreground">{tal(l.antalBrevlador)}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="storst">
        <h2 id="storst">Kommuner med flest lådor på kartan</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {storst.map((k) => (
            <li key={k.slug}><a href={kommunHref(k)} className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-4 hover:bg-secondary">{k.namn} <span className="ml-2 text-sm text-muted-foreground">{tal(k.antalBrevlador)}</span></a></li>
          ))}
        </ul>
      </section>

      {topp.length > 0 && (
        <section aria-labelledby="senast">
          <h2 id="senast">Sist tömda lådorna i landet</h2>
          <SenastLista lador={topp} kommunLank={(b) => { const k = kommunPerKod.get(b.kommunkod); return k ? { namn: k.namn, href: kommunHref(k) } : null; }} />
          <p className="mt-3"><a className="underline underline-offset-2" href="/brevlada/sen-tomning">{SEN_KOMMUNER.length} kommuner med många sena lådor</a></p>
        </section>
      )}

      <section aria-labelledby="tomning" className="prosa">
        <h2 id="tomning">När töms brevlådan?</h2>
        <p>
          Klockslaget på luckan är när PostNord tar ut breven. Hinner du inte dit före det, åker brevet med vid nästa tömning i stället.
          Av PostNords drygt 15 500 lådor i början av 2026 räknas drygt 3 000 som prioriterade: de står där många passerar och töms
          varje dag. Resten sitter längs brevbärarnas rundor och töms när brevbäraren kommer förbi (<Kl k={BK.pts2026}>PTS, Svensk postmarknad 2026</Kl>).
        </p>
        <p>
          I maj 2024 gick PostNord över till att tömma de flesta lådor varannan arbetsdag (<Kl k={BK.dpsVarannan}>Dagens PS</Kl>). Söndagar har
          inte haft någon tömning sedan juli 2019 (<Kl k={BK.svtSondag}>SVT</Kl>). På kartan töms {procent(NATIONELL.fore12, NATIONELL.medVardag)} %
          av lådorna med vardagstid före lunch, alltså före kl. 12{vanl ? `, och kl. ${vanl.tid} är vanligast` : ""}. {tal(NATIONELL.fran16)} lådor
          töms kl. 16 eller senare. Lördag, röda dagar och tabeller finns under <a href="/brevlada/tomningstider">tömningstider</a>.
        </p>

        <h2>Gul eller blå?</h2>
        <p>
          Använd den gula. Den tar emot alla frankerade brev, både inom Sverige och till utlandet. De blå lådorna kom till för lokalpost, brev
          som skulle stanna i samma område, så att sorteringen gick fortare. Färgernas bakgrund: <a href="/brevlada/gul-eller-bla">gul eller blå brevlåda</a>.
        </p>

        <h2>Hur många brevlådor finns det i Sverige?</h2>
        <p>
          Färre för varje år. Posten hade nära 30 000 gula och blå lådor 2009 (<Kl k={BK.sr2009}>Sveriges Radio</Kl>). PTS räknade cirka 20 600
          insamlingslådor i januari 2024 och cirka 17 700 ett år senare, ett tapp på ungefär 14 procent (<Kl k={BK.pts2025}>PTS, Svensk postmarknad 2025</Kl>).
          I början av 2026 återstod drygt 15 500 (<Kl k={BK.pts2026}>PTS, Svensk postmarknad 2026</Kl>). PTS räknar platser, inte lådor: två
          lådor på samma ställe blir en i statistiken.
        </p>
        <p>
          Trafikanalys, som för den officiella statistiken, kommer fram till drygt 16 000 lådor under 2025 och en minskning på 12 procent på ett
          år (<Kl k={BK.trafa2025}>Trafikanalys, Postverksamhet 2025</Kl>). Skillnaden mot PTS beror på metoden. Trafikanalys frågar
          postoperatörerna och redovisar helåret, PTS räknar PostNords unika platser när året börjar. Enligt båda källorna försvann 12–14 procent
          av lådorna på ett år.
        </p>
        <p>
          Av de drygt 15 500 töms omkring 12 500 vid den vanliga utdelningen. Postflyget upphörde i september 2025. För att brev från
          norra Sverige ändå ska vinna en dag finns sedan dess fem nya prioriterade lådor i centrala Gällivare, Haparanda, Kalix, Kiruna
          och Överkalix (<Kl k={BK.pts2026}>PTS</Kl>).
        </p>
      </section>
      <Staplar rubrik="Insamlingslådor över tid, enligt Sveriges Radio och PTS" rader={[
        { etikett: "2009", antal: 30000 }, { etikett: "jan 2024", antal: 20600 }, { etikett: "jan 2025", antal: 17700 }, { etikett: "2026", antal: 15500 },
      ]} />
      <p className="mt-2 text-sm text-muted-foreground">Värdena är avrundade. Siffran för 2009 gäller gula och blå lådor enligt Posten, de senare PTS antal lådor för insamling.</p>
      <section className="prosa">
        <p>
          Kartan här har alla {tal(n)} lådor i PostNords brevlådelista från januari 2026, så den täcker hela landet och stämmer med de drygt
          15 500 som PTS räknar. Har en låda tillkommit senare, se <a href="#saknas">saknas en brevlåda</a>.
        </p>

        <h2>Hur fort kommer brevet fram?</h2>
        <p>
          Postförordningen ändrades den 16 juni 2026. Nu ska 85 procent av inrikesbreven vara utdelade senast tredje arbetsdagen efter
          senaste inlämningstid, och 97 procent senast femte arbetsdagen (<Kl k={BK.postforordningen}>postförordningen 6 §</Kl>). Förut gällde
          95 procent på två arbetsdagar, en nivå PostNord missade 2025 med 94,4 procent (<Kl k={BK.pts2026}>PTS</Kl>). För ett brev i lådan
          börjar klockan när lådan töms, så räkna med upp till tre arbetsdagar därifrån. I några områden provar PostNord två fasta
          utdelningsdagar i veckan (<Kl k={BK.pnFastaDagar}>PostNord</Kl>). Något datum för hela landet har bolaget inte gett.
        </p>

        <h2>Från svart till gul</h2>
        <p>
          Sverige fick frimärken och brevlådor 1855. Lådorna var först svarta i Postverkets färg och blev gula 1912. I början av 1900-talet hade
          spårvagnarna egna lådor i olika färger, men 1923 var även de gula. Blå lådor för lokalpost provades i Stockholm 1988 för att snabba
          upp sorteringen (<Kl k={BK.pmBrevlador}>Postmuseum</Kl>). Hela historien står i <a href="/brevlada/gul-eller-bla">gul eller blå brevlåda</a>.
        </p>

        <h2>Är din brevlåda borta?</h2>
        <p>
          Sedan 2024 har PostNord plockat ner tusentals lådor, eftersom allt färre skickar brev. I guiden <a href="/guider/brevlada-borttagen">brevlådan
          borttagen</a> står vad du kan göra. Står lådan kvar på kartan här fast den är borta, försvinner den när PostNords lista uppdateras.
        </p>

        <h2>Brevlåda, postlåda eller postanordning?</h2>
        <p>
          I vardagligt tal betyder brevlåda och postlåda samma sak. På den här sajten är det PostNords lådor där du lämnar brev. Lådan där du
          själv får post heter postanordning i reglerna och har egna krav, se <a href="/guider/regler-for-egen-postlada">regler för din egen postlåda</a>.
        </p>
      </section>

      <LaggTill />

      <Fragor rubrik="Korta svar om brevlådor" fragor={[
        { f: "Var är närmaste brevlåda?", s: <>Öppna <a href="/brevlada/nara-mig">brevlåda nära mig</a> och dela din position eller skriv en gata. Du får tio lådor sorterade efter avstånd, med tid och nedräkning.</> },
        { f: "Är brevlåda och postlåda samma sak?", s: <>Ja, om du menar PostNords gula insamlingslåda. Postlåda kan också betyda lådan hemma där du får post, och den har <a href="/guider/regler-for-egen-postlada">egna regler</a>.</> },
        { f: "När töms brevlådan?", s: <>Det står på luckan. På kartan är kl. {vanl?.tid} den vanligaste tiden, och den senaste är kl. {NATIONELL.senaste}. Mer under <a href="/brevlada/tomningstider">tömningstider</a>.</> },
        { f: "Töms brevlådan på helgen?", s: <>Bara om luckan anger en lördagstid. PostNords lista, som kartan bygger på, anger bara vardagstiden. På söndagar töms ingen låda sedan den 1 juli 2019 (<Kl k={BK.svtSondag}>SVT</Kl>).</> },
        { f: "Var töms lådorna sent?", s: <>{SEN_KOMMUNER.length} kommuner har minst tio lådor som töms kl. 16 eller senare. De finns under <a href="/brevlada/sen-tomning">sen tömning</a>.</> },
        { f: "Varför är brevlådan gul?", s: <>Postverket gick från svart till gult 1912 (<Kl k={BK.pmBrevlador}>Postmuseum</Kl>). Hela färghistorien finns under <a href="/brevlada/gul-eller-bla">gul eller blå</a>.</> },
        { f: "Varför försvinner brevlådor?", s: <>Brevvolymerna sjunker. Sedan 2024 töms de flesta lådor bara varannan arbetsdag, och tusentals har tagits bort. Se <a href="/guider/brevlada-borttagen">brevlådan borttagen</a>.</> },
        { f: "Kan jag lämna brevet på annat ställe än i en låda?", s: <>Ja, många <a href="/postombud">postombud</a> tar emot frankerade brev.</> },
      ]} />

      <Metod antal={n} medTid={medTid} datum={DATALAGE} />
      <Kallor lista={[BK.pts2026, BK.pts2025, BK.trafa2025, BK.postforordningen, BK.pnFastaDagar, BK.sr2009, BK.pmBrevlador, BK.dpsVarannan, BK.svtSondag]} />
      <Attribution datum={DATALAGE} />
    </div>
  );
}

export const hubRoute = (): Route => ({
  path: PATH,
  head: {
    title: "Brevlåda: närmaste postlåda på kartan och tömningstider",
    description: `Brevlåda nära dig: se närmaste postlåda på kartan, med gata, avstånd och när den töms. ${tal(META?.antalBrevlador ?? ALLA.length)} lådor i 290 kommuner, sorterade per län och ort.`,
    path: PATH,
    lastmod: DATALAGE,
    jsonld: [
      breadcrumbLd([START, BREVLADA]),
      sidLista("Brevlådor per län", LAN.map((l) => ({ namn: `Brevlådor i ${l.namn}`, href: lanPath(l) }))),
    ],
  },
  render: () => <Sida />,
});
