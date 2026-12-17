// /brevlada (sajtens startsida /) – ingången för "brevlåda", "närmaste brevlåda", "postlåda nära mig" och "när töms brevlådan".
// Ordning: hitta lådan (nära mig, karta, sök kommun, län), sedan tiden, sedan korta svar med källa.
// Hit är tre tunnare sidor sammanslagna (301, se SAMMANSLAGNA i fas.ts): /nara-mig (sökningen och kartan över hela landet),
// /gul-eller-bla (avsnittet om färgerna) och /guider/brevlada-borttagen (avsnittet om borttagna lådor).
import type { Route } from "../../routes";
import { O } from "../../components/O";
import { breadcrumbLd } from "../../lib/seo";
import { DATALAGE, harSida, KOMMUNER, LAN, META, NATIONELL, SEN_KOMMUNER, SEN_ALLA, kommunPerKod, senastTommda, ALLA, ladorI, statistik, grannavstand, grannStat, type Stat } from "../../components/brevlada/data";
import { avstandText } from "../../components/brevlada/tid";
import { RAKNING_ALLA, natverkTyp, BRING_DATUM, DATALAGE as OMBUD_DATALAGE } from "../../components/postombud/data";
import { BK } from "../../components/brevlada/kallor";
import { sidLista } from "../../components/brevlada/ld";
import { BREVLADA, datumSv, Fragor, Ram, Staplar, Kallor, Kl, START, SenastLista, Sidhuvud, Siffror, Svar, procent, tal } from "../../components/brevlada/ui";
import { KartaRuta } from "../../components/KartaRuta";
import { kommunHref } from "./kommun";
import { lanPath } from "./lan";
import { GUIDER } from "../guider/routes";
import { Ingress, Artikel, Tidsbild, Jamfor, Avsandare, textFor } from "../../components/tidning/Tidning";
import { lanMatt, riketMatt, perHalvtimme, dec1, pctTal, helTal, AREAL } from "../../components/tidning/nyckeltal";

const PATH = "/brevlada";
const lanStat = new Map<string, Stat>(LAN.map((l) => [l.slug, statistik(l.kommuner.flatMap((kod) => ladorI(kod)))]));

// Hur tätt lådorna står: avståndet från varje låda till närmaste annan låda i samma kommun (fågelvägen), ur koordinaterna i PostNords lista.
function Avstand() {
  const alla = grannStat(KOMMUNER.flatMap((k) => grannavstand(k.kommunkod)));
  if (!alla) return null;
  const per = KOMMUNER.map((k) => ({ k, g: grannStat(grannavstand(k.kommunkod)) })).filter((x): x is { k: (typeof KOMMUNER)[number]; g: NonNullable<ReturnType<typeof grannStat>> } => !!x.g);
  const jamfor = per.filter((x) => x.g.antal >= 20).sort((a, b) => a.g.median - b.g.median);
  const tatast = jamfor.slice(0, 2), glesast = jamfor[jamfor.length - 1];
  const topp = [...per].sort((a, b) => b.g.antal - a.g.antal).slice(0, 15);
  const lank = (x: { k: (typeof KOMMUNER)[number] }) => <a href={kommunHref(x.k)}>{x.k.namn}</a>;
  return (
    <section aria-labelledby="avstand" className="prosa">
      <h2 id="avstand">Hur långt är det till närmaste PostNord-brevlåda?</h2>
      <p>
        Mät från varje låda till den närmaste andra lådan i samma kommun, fågelvägen, så blir mittvärdet {avstandText(alla.median)} i hela
        landet. {procent(alla.inom500, alla.antal)} procent av lådorna har en granne inom 500 meter och {procent(alla.inom1000, alla.antal)} procent
        inom en kilometer. Det mäter hur tätt lådorna står, inte hur långt du själv har. Din egen sträcka räknar <a href="#hitta">knappen högst upp</a> fram.
      </p>
      {tatast.length === 2 && glesast && (
        <p>
          Tätast står de i {lank(tatast[0])} ({avstandText(tatast[0].g.median)}) och {lank(tatast[1])} ({avstandText(tatast[1].g.median)}).
          Glesast bland kommuner med minst 20 lådor är {lank(glesast)}, där mittvärdet är {avstandText(glesast.g.median)}. Där kan
          närmaste brevlåda alltså ligga flera kilometer bort, och då lönar det sig att läsa tiden på kommunsidan innan du åker.
        </p>
      )}
      <Ram rubrik="Avstånd mellan lådorna i de 15 kommuner som har flest">
        <thead>
          <tr>
            <th scope="col">Kommun</th>
            <th scope="col" className="text-right">Till närmaste annan låda</th>
            <th scope="col" className="text-right">Inom 500 m</th>
            <th scope="col" className="text-right">Inom 1 km</th>
            <th scope="col" className="text-right">Sist</th>
          </tr>
        </thead>
        <tbody data-lista="platser">
          {topp.map((x) => (
            <tr key={x.k.slug}>
              <td><a href={kommunHref(x.k)}>Brevlådor i {x.k.namn}</a></td>
              <td className="text-right tabular-nums">{avstandText(x.g.median)}</td>
              <td className="text-right tabular-nums">{procent(x.g.inom500, x.g.antal)} %</td>
              <td className="text-right tabular-nums">{procent(x.g.inom1000, x.g.antal)} %</td>
              <td className="text-right tabular-nums">{x.k.senasteTomning ?? "–"}</td>
            </tr>
          ))}
        </tbody>
      </Ram>
      <p className="text-sm text-muted-foreground">Mittvärde: hälften av lådorna har närmare än så till nästa låda. Räknat ur koordinaterna i PostNords brevlådelista, januari 2026.</p>
    </section>
  );
}

// Julkort: inget eget slags låda. Inga datum här: PostNords egna sista dagar kan vi inte läsa i förstahandskällan, och kravet
// på befordringstid står redan i avsnittet "Hur fort kommer brevet fram?".
function Julkort() {
  return (
    <section aria-labelledby="julkort" className="prosa">
      <h2 id="julkort">Kan man posta julkort i en vanlig brevlåda?</h2>
      <p>
        Ja. Julkort med frimärke går ner i den vanliga gula lådan, eller lämnas hos ett postombud som tar emot brev. Det som avgör när
        kortet kommer i väg är tömningen: tiden på luckan och om lådan töms varje vardag. {tal(NATIONELL.dagliga)} av lådorna gör det, och
        kommunsidorna listar dem för sig. Töms din låda bara varannan vardag, välj hellre en daglig låda när det är bråttom. Hur lång tid
        brevet sedan får ta står i avsnittet om hur fort brevet kommer fram.
      </p>
    </section>
  );
}

function Sida() {
  const n = META?.antalBrevlador ?? ALLA.length;
  const medTid = META?.medTid ?? NATIONELL.medTid;
  const topp = senastTommda(ALLA, 5);
  const storst = [...KOMMUNER].sort((a, b) => b.antalBrevlador - a.antalBrevlador).filter(harSida).slice(0, 30);
  // Alla övriga kommuner med egen sida, så att även de nyaste sidorna får en länk från startsidan.
  const ovrigaEgna = KOMMUNER.filter((k) => harSida(k) && !storst.includes(k));
  const utan = Object.fromEntries(KOMMUNER.filter((k) => !harSida(k)).map((k) => [k.slug, k.lanSlug]));
  const sokLista = KOMMUNER.map((k) => [k.namn, kommunHref(k), k.antalBrevlador]);
  const vanl = NATIONELL.vanligaste[0];
  // Län och kommuner i siffror, räknat ur PostNords lista.
  const lanRader = LAN.map((l) => ({ l, s: lanStat.get(l.slug)! })).sort((a, b) => b.s.antal - a.s.antal);
  const andel = (x: { s: Stat }) => x.s.dagliga / Math.max(1, x.s.antal);
  const dagligast = [...lanRader].sort((a, b) => andel(b) - andel(a))[0];
  const glesast = [...lanRader].sort((a, b) => andel(a) - andel(b))[0];
  const storstaKommuner = [...KOMMUNER].sort((a, b) => b.antalBrevlador - a.antalBrevlador).slice(0, 3);
  const fa = KOMMUNER.filter((k) => k.antalBrevlador < 10);
  const utanDaglig = KOMMUNER.filter((k) => !ladorI(k.kommunkod).some((b) => b.daglig)).length;
  const text = textFor("/");
  const R = riketMatt();
  const lanTat = LAN.map((l) => ({ l, m: lanMatt(l.namn) })).filter((x) => x.m.invanare).sort((a, b) => b.m.perInv - a.m.perInv);
  return (
    <div className="max-w-4xl">
      <Sidhuvud etikett="Hela Sverige · 290 kommuner" smulor={[START, BREVLADA]} h1="Brevlåda nära mig – hitta närmaste postlåda och tömningstid" />
      <Svar datum={DATALAGE}>
        <p>
          Närmaste brevlåda får du fram med knappen här under. Dela din position, så listas de tio postlådor som står närmast dig, med gata,
          avstånd och en nedräkning mot nästa tömning. Vill du inte dela positionen går det att skriva en gata eller ort. Alla{" "}
          {tal(n)} lådor i PostNords lista finns med, i samtliga 290 kommuner.
        </p>
      </Svar>

      <section aria-labelledby="hitta" id="hitta-avsnitt" className="mt-4 scroll-mt-4">
        <h2 id="hitta" className="sr-only">Sök med position eller adress</h2>
        <O namn="BrevladaNaraMig" props={{ utan }} />
        <p className="mt-3 text-sm text-muted-foreground">
          Positionen används bara i din webbläsare för att räkna avståndet, och avståndet mäts fågelvägen. Säger du postlåda menar vi samma sak: den gula lådan för frankerade brev.
        </p>
      </section>

      <KartaRuta sida={PATH} typ="brevlada" alla />

      <div className="mt-6 rounded-xl border border-border bg-card p-5 shadow-sm">
        <h2 className="mt-0!">Brevlådor i din kommun</h2>
        <O namn="BrevladaSok" props={{ k: sokLista }} />
      </div>

      <nav aria-labelledby="vilken" className="mt-6 rounded-xl border border-border bg-secondary/40 p-5">
        <h2 id="vilken" className="mt-0! text-lg">Genvägar</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          <li><a className="inline-flex min-h-11 items-center underline underline-offset-2" href="/brevlada/tomningstider">När töms brevlådan?</a></li>
          <li><a className="inline-flex min-h-11 items-center underline underline-offset-2" href="/brevlada/tomningstider#sena">Lådor som töms sent på dagen</a></li>
          <li><a className="inline-flex min-h-11 items-center underline underline-offset-2" href="#gul-eller-bla">Gul eller blå låda</a></li>
          <li><a className="inline-flex min-h-11 items-center underline underline-offset-2" href="#borttagen">Brevlådan borttagen</a></li>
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

      <Ingress text={text} kalla="Källor: PostNord och SCB" />
      <section aria-labelledby="guider" id="guider" className="scroll-mt-4">
        <h2 id="guider">Guider</h2>
        <ul className="bl-guidekort">
          {GUIDER.map((g) => <li key={g.path}><a href={g.path}><small>Guide</small><strong>{g.h1}</strong><span>{g.kort}</span></a></li>)}
        </ul>
      </section>
      <Artikel text={text} id="ledare">
        <Tidsbild rubrik="Tömningstider i hela landet, vardagar" rader={perHalvtimme(ALLA)} id="tidsbild-riket" />
      </Artikel>
      {!text && <Tidsbild rubrik="Tömningstider i hela landet, vardagar" rader={perHalvtimme(ALLA)} id="tidsbild-riket" />}
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Jamfor id="jf-lan-inv" rubrik="Lådor per 10 000 invånare, per län" rader={lanTat.map((x) => ({ namn: x.l.namn, v: x.m.perInv, text: dec1(x.m.perInv) }))} fot={`Riket ${dec1(R.perInv)}.`} />
        <Jamfor id="jf-lan-sen" rubrik="Andel lådor som töms från kl. 16, per län" rader={[...lanTat].sort((a, b) => b.m.andelSen - a.m.andelSen).map((x) => ({ namn: x.l.namn, v: x.m.andelSen, text: pctTal(x.m.andelSen) }))} fot={`Riket ${pctTal(R.andelSen)}.`} />
      </div>

      <section aria-labelledby="lan">
        <h2 id="lan">Brevlådor län för län</h2>
        <p className="mt-2">
          Flest lådor har {lanRader[0].l.namn} med {tal(lanRader[0].s.antal)} och {lanRader[1].l.namn} med {tal(lanRader[1].s.antal)}. Minst
          är {lanRader[lanRader.length - 1].l.namn}, {tal(lanRader[lanRader.length - 1].s.antal)} lådor. Störst andel som töms varje vardag har{" "}
          {dagligast.l.namn} ({procent(dagligast.s.dagliga, dagligast.s.antal)} %), minst {glesast.l.namn} ({procent(glesast.s.dagliga, glesast.s.antal)} %).
          Varje länssida har kartan, en tabell över kommunerna och de lådor som töms sist.
        </p>
        <Ram rubrik="Brevlådor per län (vardagar)">
          <thead>
            <tr>
              <th scope="col">Län</th>
              <th scope="col" className="text-right">Lådor</th>
              <th scope="col" className="text-right">Varje vardag</th>
              <th scope="col" className="text-right">Före kl. 12</th>
              <th scope="col" className="text-right">Sist</th>
            </tr>
          </thead>
          <tbody data-lista="platser">
            {LAN.map((l) => { const s = lanStat.get(l.slug)!; return (
              <tr key={l.slug}>
                <td><a className="underline underline-offset-2" href={lanPath(l)}>{l.namn}</a></td>
                <td className="text-right tabular-nums">{tal(s.antal)}</td>
                <td className="text-right tabular-nums">{tal(s.dagliga)}</td>
                <td className="text-right tabular-nums">{procent(s.fore12, s.medVardag)} %</td>
                <td className="text-right tabular-nums">{s.senaste ?? "ingen känd tid"}</td>
              </tr>
            ); })}
          </tbody>
        </Ram>
      </section>

      <section aria-labelledby="storst">
        <h2 id="storst">Kommuner med flest lådor på kartan</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {storst.map((k) => (
            <li key={k.slug}><a href={kommunHref(k)} className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-4 hover:bg-secondary">{k.namn} <span className="ml-2 text-sm text-muted-foreground">{tal(k.antalBrevlador)}</span></a></li>
          ))}
        </ul>
      </section>

      {ovrigaEgna.length > 0 && (
        <section aria-labelledby="fler-kommuner">
          <h2 id="fler-kommuner">Fler kommuner med egen sida ({tal(ovrigaEgna.length)})</h2>
          <ul data-lista="platser" className="mt-3 grid gap-x-6 gap-y-1 sm:grid-cols-2">
            {ovrigaEgna.map((k) => (
              <li key={k.slug}><a className="underline underline-offset-2" href={kommunHref(k)}>{k.namn}</a>: {tal(k.antalBrevlador)} lådor{k.senasteTomning ? `, sist kl. ${k.senasteTomning}` : ""} ({k.lan})</li>
            ))}
          </ul>
        </section>
      )}

      {topp.length > 0 && (
        <section aria-labelledby="senast">
          <h2 id="senast">Sist tömda lådorna i landet</h2>
          <SenastLista lador={topp} kommunLank={(b) => { const k = kommunPerKod.get(b.kommunkod); return k ? { namn: k.namn, href: kommunHref(k) } : null; }} />
          <p className="mt-3"><a className="underline underline-offset-2" href="/brevlada/tomningstider#sena">{SEN_ALLA.length} kommuner med många sena lådor</a></p>
        </section>
      )}

      <section aria-labelledby="tomning" className="prosa">
        <h2 id="tomning">När töms brevlådan?</h2>
        <p>
          Klockslaget på luckan är när PostNord tar ut breven. Hinner du inte dit före det, åker brevet med vid nästa tömning i stället.
          I PostNords lista är {tal(NATIONELL.dagliga)} av de {tal(n)} lådorna markerade som strategiska, vilket betyder att de töms varje
          vardag. Övriga {tal(n - NATIONELL.dagliga)} töms när brevbäraren ändå delar ut post i området.
        </p>
        <p>
          I maj 2024 gick PostNord över till att tömma de flesta lådor varannan arbetsdag (<Kl k={BK.dpsVarannan}>Dagens PS</Kl>). Söndagar har
          inte haft någon tömning sedan juli 2019 (<Kl k={BK.svtSondag}>SVT</Kl>). På kartan töms {procent(NATIONELL.fore12, NATIONELL.medVardag)} %
          av lådorna med vardagstid före lunch, alltså före kl. 12{vanl ? `, och kl. ${vanl.tid} är vanligast` : ""}. {tal(NATIONELL.fran16)} lådor
          töms kl. 16 eller senare. Lördag, röda dagar och tabeller finns under <a href="/brevlada/tomningstider">tömningstider</a>.
        </p>
        <p>
          Nedräkningen i listan ovan följer svensk tid och vet vilken veckodag det är. Söndagar och röda dagar räknas som dagar utan tömning,
          och inför påskafton, midsommarafton, julafton och nyårsafton varnar den för att tiden kan avvika. Lådor som inte töms varje vardag
          räknas bara på sina egna dagar.
        </p>

        <h2>Hur många brevlådor finns det i Sverige?</h2>
        <p>
          PostNords brevlådelista, utlämnad den 8 januari 2026, har {tal(n)} lådor. Alla står på kartan här. Flest i en enskild kommun har{" "}
          {storstaKommuner.map((k, i) => <span key={k.slug}>{i ? (i === storstaKommuner.length - 1 ? " och " : ", ") : ""}<a href={kommunHref(k)}>{k.namn}</a> ({tal(k.antalBrevlador)})</span>)}.
          {" "}I {tal(fa.length)} kommuner står färre än tio lådor{utanDaglig
            ? `, och ${tal(utanDaglig)} kommuner saknar helt en låda som töms varje vardag.`
            : `. Ändå har varje kommun minst en låda som töms varje vardag.`}
        </p>
        <p>
          Fem lådor är dessutom märkta som extra prioriterade i listan. De står i Gällivare, Haparanda, Kalix, Kiruna och Överkalix, och alla
          fem töms varje vardag (PostNords brevlådelista, januari 2026).
        </p>
      </section>
      <Staplar rubrik="Sista vardagstömning per timme" rader={NATIONELL.perTimme.map((x) => ({ etikett: `kl. ${String(x.timme).padStart(2, "0")}`, antal: x.antal }))} />
      <Avstand />
      <section className="prosa">
        <h2>Hur fort kommer brevet fram?</h2>
        <p>
          Postförordningen ändrades den 16 juni 2026. Nu ska 85 procent av inrikesbreven vara utdelade senast tredje arbetsdagen efter
          senaste inlämningstid, och 97 procent senast femte arbetsdagen (<Kl k={BK.postforordningen}>postförordningen 6 §</Kl>). För ett
          brev i lådan börjar klockan när lådan töms, så räkna med upp till tre arbetsdagar därifrån. I några områden provar PostNord två
          fasta utdelningsdagar i veckan (<Kl k={BK.pnFastaDagar}>PostNord</Kl>). Något datum för hela landet har bolaget inte gett.
        </p>
        <p>
          Vilken dag ett brev postat i dag senast ska vara framme, och vad som gäller före jul och andra helger, räknar vi ut på sidan{" "}
          <a href="/nar-kommer-posten">När kommer posten?</a>
        </p>
        <h3>Töms lådorna i ditt postnummer varje dag?</h3>
        <p>
          Vilka dagar posten delas ut på en viss adress vet bara PostNord. Det vi kan visa är hur brevlådorna i ditt postnummer töms: skriv
          postnumret på sidan om <a href="/nar-kommer-posten">när kommer posten</a>, så ser du om lådorna där töms varje vardag, varannan
          vardag eller två fasta dagar.
        </p>
      </section>

      <Julkort />

      <section aria-labelledby="gul-eller-bla" className="prosa">
        <h2 id="gul-eller-bla" className="scroll-mt-4">Gul eller blå brevlåda?</h2>
        <p>
          Ta den gula. Den tar emot alla frankerade brev, oavsett om de ska inom Sverige eller utomlands. Den blå lådan sattes upp för
          lokalpost, brev till mottagare i samma ort och kringliggande postnummer, så att sorteringen skulle gå fortare. Hur PostNord
          använder blå lådor i dag har vi inte hittat något aktuellt besked om.
        </p>
      </section>
      <Ram rubrik="Gul och blå låda jämförda">
        <thead><tr><th scope="col"></th><th scope="col">Gul låda</th><th scope="col">Blå låda</th></tr></thead>
        <tbody>
          <tr><th scope="row">Tar emot</th><td>Brev inom Sverige och till utlandet</td><td>Lokalpost: brev inom orten och närliggande postnummer</td></tr>
          <tr><th scope="row">Infördes</th><td>Gul färg från 1912</td><td>Provades i Stockholm 1988</td></tr>
          <tr><th scope="row">Skäl</th><td>Postens färg, ersatte svart</td><td>Förhandssorterad post gick fortare</td></tr>
          <tr><th scope="row">Läget nu</th><td>Den vanliga lådan i hela landet</td><td>Antalet kvar är okänt</td></tr>
        </tbody>
      </Ram>
      <section className="prosa">
        <h3>Från svart till gul</h3>
        <p>
          Sverige fick frimärken och brevlådor 1855. De första lådorna var svarta, i Postverkets färg. År 1912 bytte Postverket till gult och
          målade om de gamla lådorna (<Kl k={BK.pmBrevlador}>Postmuseum</Kl>). Spårvagnarnas brevlådor, som kom 1906, höll länge kvar egna
          färger: Stockholms var röda, Malmös bruna, Göteborgs ljusblå och Uppsalas gula. År 1923 blev även de gula. Röda lådor har funnits
          för särskild post, till exempel luftpost på 1930-talet och julkort under ett försök i Stockholm 1990.
        </p>
        <h3>Därför blev vissa lådor blå</h3>
        <p>
          Målet var att varje brev skulle nå fram över natten. Var breven redan uppdelade efter område gick sorteringen snabbare, så 1988
          provades särskilda lokalbrevlådor i Stockholm (<Kl k={BK.pmLokalpost}>Postmuseum, Brevlåda 42</Kl>). Sex år senare, 1994, döptes
          lokalbrev om till regionalbrev (<Kl k={BK.pmRegional}>Postmuseum, Brevlåda 45</Kl>). Postgirot hade redan blå lådor, och de målades
          vita för att inte förväxlas med de nya (<Kl k={BK.pmTjuvar}>Postmuseum, Brevlåda 39</Kl>). År 2009 fanns nära 30 000 gula och blå
          lådor, och Posten beskrev de blå som lådor för brev till samma ort och närliggande postnummer (<Kl k={BK.sr2009}>Sveriges Radio</Kl>).
        </p>
        <h3>Står det blå lådor kvar i dag?</h3>
        <p>
          Säkert svar saknas. Postmuseum skrev 2021 att lokalpostlådorna hade fått en ljusare blå nyans, så då fanns det åtminstone blå lådor
          (<Kl k={BK.pmVanliga}>Postmuseum, Brevlåda 47</Kl>). PostNords brevlådelista från januari 2026 anger inte vilken färg lådorna har.
          Hur ett brev till en annan ort hanteras om det läggs i en blå låda har vi inte fått något aktuellt besked om, så den gula är det
          säkra valet. Hittar du en blå låda, läs skylten: den talar om vad lådan tar emot och när den töms.
        </p>
        <h3>Så känner du igen PostNords låda</h3>
        <ul>
          <li>Gul, med PostNords eller Postens logotyp.</li>
          <li>På luckan står tömningstiden för vardagar och, om lådan töms då, för lördagar.</li>
          <li>Tejpat eller övertäckt inkast betyder att lådan är ur bruk.</li>
        </ul>
      </section>

      <section aria-labelledby="borttagen" className="prosa">
        <h2 id="borttagen" className="scroll-mt-4">Är din brevlåda borttagen?</h2>
        <p>
          I maj 2024 meddelade PostNord att 2 900 gula lådor skulle tas bort, med beskedet att för få brev postas
          (<Kl k={BK.srBort2024}>Sveriges Radio</Kl>). PostNords lista från januari 2026 har {tal(n)} lådor. En låda som har tagits bort
          efter januari kan fortfarande stå på kartan här tills listan uppdateras, och en låda som satts upp senare saknas tills dess.
        </p>
        <ol>
          <li><strong>Sök upp närmaste låda</strong> med <a href="#hitta">knappen högst upp</a>. Du får tio lådor runt dig med tid och nedräkning.</li>
          <li><strong>Läs skylten innan du går dit.</strong> Den nya lådan kan sitta längs en brevbärarslinga och tömmas tidigare på dagen än den du brukade använda.</li>
          <li><strong>Välj en strategisk låda</strong> om brevet måste i väg i dag. De {tal(NATIONELL.dagliga)} strategiska lådorna töms varje vardag och listas för sig på varje kommunsida.</li>
          <li><strong>Gå till ett postombud.</strong> Många <a href="/postombud">postombud</a> tar emot brev som redan har frimärke.</li>
        </ol>
        <p>
          Trasiga lådor och lådor som inte har tömts anmäler du till <a href="https://www.postnord.se/en/contact-us/" rel="noopener">PostNords kundservice</a>. Gäller det lådan där du själv får din post hemma
          gäller andra regler, som står i guiden <a href="/guider/regler-for-egen-postlada">regler för din egen postlåda</a>.
        </p>

        <h2>Brevlåda, postlåda eller postanordning?</h2>
        <p>
          I vardagligt tal betyder brevlåda och postlåda samma sak. På den här sajten är det PostNords lådor där du lämnar brev. Lådan där du
          själv får post heter postanordning i reglerna och har egna krav, se <a href="/guider/regler-for-egen-postlada">regler för din egen postlåda</a>.
        </p>
      </section>

      <section aria-labelledby="paket" className="prosa">
        <h2 id="paket">Paketbox och postombud nära mig</h2>
        <p>
          Paket går inte i brevlådan. De hämtas och lämnas hos ombud och i paketskåp, och vår ombudskarta har {tal(RAKNING_ALLA.paketbox)} skåp
          och {tal(RAKNING_ALLA.ombud)} ombud i butik. {tal(natverkTyp("PostNord", "paketbox"))} av skåpen är PostNords paketboxar. Sök fram
          dem på <a href="/postombud#nara-mig">postombud nära mig</a> (OpenStreetMap, hämtad {datumSv(OMBUD_DATALAGE)}{BRING_DATUM ? `, och Brings lista, hämtad ${datumSv(BRING_DATUM)}` : ""}).
        </p>
      </section>

      <Fragor rubrik="Korta svar om brevlådor" fragor={[
        { f: "Var är närmaste brevlåda?", s: <>Tryck på knappen <a href="#hitta">högst upp på sidan</a> och dela din position, eller skriv en gata. Du får tio lådor sorterade efter avstånd, med tid och nedräkning. Kartan under knappen visar alla lådor i landet.</> },
        { f: "Är brevlåda och postlåda samma sak?", s: <>Ja, om du menar PostNords gula insamlingslåda. Postlåda kan också betyda lådan hemma där du får post, och den har <a href="/guider/regler-for-egen-postlada">egna regler</a>.</> },
        { f: "När töms brevlådan?", s: <>Det står på luckan. På kartan är kl. {vanl?.tid} den vanligaste tiden, och den senaste är kl. {NATIONELL.senaste}. Mer under <a href="/brevlada/tomningstider">tömningstider</a>.</> },
        { f: "Töms brevlådan på helgen?", s: <>Bara om luckan anger en lördagstid. PostNords lista, som kartan bygger på, anger bara vardagstiden. På söndagar töms ingen låda sedan den 1 juli 2019 (<Kl k={BK.svtSondag}>SVT</Kl>).</> },
        { f: "Var töms lådorna sent?", s: <>{SEN_ALLA.length} kommuner har minst tio lådor som töms kl. 16 eller senare. {SEN_ALLA.length > SEN_KOMMUNER.length ? `${SEN_KOMMUNER.length} av dem har egen sida och finns` : "De finns"} under <a href="/brevlada/tomningstider#sena">sen tömning</a>.</> },
        { f: "Varför är brevlådan gul?", s: <>Postverket gick från svart till gult 1912 (<Kl k={BK.pmBrevlador}>Postmuseum</Kl>). Färghistorien står <a href="#gul-eller-bla">ovan</a>.</> },
        { f: "Kan jag lämna brevet på annat ställe än i en låda?", s: <>Ja, många <a href="/postombud">postombud</a> tar emot frankerade brev.</> },
      ]} />

      <Kallor lista={[BK.postforordningen, BK.pnFastaDagar, BK.dpsVarannan, BK.svtSondag, BK.srBort2024, BK.pmBrevlador, BK.pmLokalpost, BK.pmRegional, BK.pmTjuvar, BK.pmVanliga, BK.sr2009]} />
      <Avsandare
        kallor={[`PostNords brevlådelista (januari 2026, sammanställd ${datumSv(DATALAGE)}; 442 tömningstider uppdaterade hösten 2026 enligt brevlådor.nu)`, "SCB folkmängd 31 december 2024", `SCB landareal ${AREAL.ar}`]}
        rakning={[`${helTal(R.antal)} lådor`, `${helTal(R.invanare)} invånare`, `${helTal(R.areal)} km² land`]}
      />
    </div>
  );
}

export const hubRoute = (): Route => ({
  path: PATH,
  head: {
    title: "Brevlåda nära mig – närmaste postlåda och tömningstid",
    description: `Närmaste brevlåda på ett tryck: se postlådorna närmast dig, med gata, avstånd och nästa tömningstid. Alla ${tal(META?.antalBrevlador ?? ALLA.length)} lådor i PostNords lista, i 290 kommuner.`,
    path: PATH,
    lastmod: DATALAGE,
    jsonld: [
      breadcrumbLd([START, BREVLADA]),
      sidLista("Brevlådor per län", LAN.map((l) => ({ namn: `Brevlådor i ${l.namn}`, href: lanPath(l) }))),
    ],
  },
  render: () => <Sida />,
});
