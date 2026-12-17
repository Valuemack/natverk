// /brevlada/tomningstider – reglerna och vad datan visar.
import type { Route } from "../../routes";
import { articleLd, breadcrumbLd } from "../../lib/seo";
import { KOMMUNER, harSida } from "../../components/brevlada/data";
import { nytt } from "../../frys";
import { ALLA, DATALAGE, LAN, NATIONELL, SEN_KOMMUNER, SEN_ALLA, SEN_MIN_ANTAL, kommunPerKod, ladorI, lanUrl, senastTommda, sistaVardag, statistik } from "../../components/brevlada/data";
import { BK } from "../../components/brevlada/kallor";
import { BREVLADA, Fakta, Fragor, Kallor, Kl, MerOmBrevlador, Ram, START, SenastLista, Sidhuvud, Siffror, Staplar, Svar, lador, procent, tal } from "../../components/brevlada/ui";
import { SenaKommuner, TIMME } from "./sen-tomning";
import { kommunHref } from "./kommun";
import { Ingress, Artikel, Tidsbild, Jamfor, Avsandare, textFor } from "../../components/tidning/Tidning";
import { lanMatt, riketMatt, perHalvtimme, pctTal, helTal } from "../../components/tidning/nyckeltal";
import { datumSv } from "../../components/brevlada/ui";

const PATH = "/brevlada/tomningstider";
const PUBLICERAD = "2026-11-26";
const H1 = "När töms brevlådan? Tider på vardag, lördag och helg";
const DESC = "När töms brevlådan? Läs tiden på luckan rätt, se vilka klockslag som är vanligast och vad som gäller på lördag, söndag och röda dagar för PostNords lådor.";

function Sida() {
  const s = NATIONELL;
  const topp = senastTommda(ALLA, 15);
  const senaTotalt = SEN_ALLA.reduce((n, x) => n + x.lador.length, 0);
  const vanl = s.vanligaste.slice(0, 6);
  const perLan = LAN.map((l) => ({ l, x: statistik(l.kommuner.flatMap((kod) => ladorI(kod))) })).filter((r) => r.x.antal);
  const kommunLank = (b: { kommunkod: string }) => { const k = kommunPerKod.get(b.kommunkod); return k ? { namn: k.namn, href: kommunHref(k) } : null; };
  const text = textFor(PATH);
  const R = riketMatt();
  const lanF = LAN.map((l) => ({ l, m: lanMatt(l.namn) })).filter((x) => x.m.antal).sort((a, b) => b.m.andelFore12 - a.m.andelFore12);
  return (
    <div className="max-w-3xl">
      <Sidhuvud etikett="Guide · tömning" smulor={[START, BREVLADA, { namn: "Tömningstider", href: PATH }]} h1={H1} />
      <Svar datum={DATALAGE} kalla="PostNords brevlådelista (januari 2026; 442 tömningstider uppdaterade hösten 2026 enligt brevlådor.nu), SVT och Dagens PS">
        <p>
          Brevlådan töms vid klockslaget som står på luckan, och bara de dagar luckan anger: vardagar, ibland lördag, aldrig söndag. Bland
          lådorna på kartan sker sista vardagstömningen före kl. 12 för {procent(s.fore12, s.medVardag)} procent, och kl. {vanl[0]?.tid} är
          den vanligaste tiden. Varje vardag töms {procent(s.dagliga, s.antal)} procent av lådorna. Sent ute? Senast i landet töms en låda kl. {s.senaste} på vardagar.
        </p>
      </Svar>
      <Ingress text={text} kalla="Källor: PostNord och SVT" />
      <Artikel text={text} id="tomning-text">
        <Tidsbild rubrik="Sista tömning på vardagar, alla lådor i landet" rader={perHalvtimme(ALLA)} id="tidsbild-tomning" />
      </Artikel>
      {!text && <Tidsbild rubrik="Sista tömning på vardagar, alla lådor i landet" rader={perHalvtimme(ALLA)} id="tidsbild-tomning" />}
      <Jamfor id="jf-fore12" rubrik="Andel lådor med sista tömning före kl. 12, per län" rader={lanF.map((x) => ({ namn: x.l.namn, v: x.m.andelFore12, text: pctTal(x.m.andelFore12) }))}
        fot={`Andel av lådorna med känd vardagstid. Riket ${pctTal(R.andelFore12)}. Ingen av de ${helTal(R.antal)} lådorna har en lördagstid i PostNords lista.`} />

      <Siffror rader={[
        { etikett: "Före kl. 12", varde: `${procent(s.fore12, s.medVardag)} %`, not: `${tal(s.fore12)} lådor` },
        { etikett: "Kl. 12–15", varde: `${procent(s.mellan12och15, s.medVardag)} %`, not: `${tal(s.mellan12och15)} lådor` },
        { etikett: "Kl. 15 och senare", varde: `${procent(s.efter15, s.medVardag)} %`, not: `${tal(s.efter15)} lådor` },
        { etikett: "Töms varje vardag", varde: `${procent(s.dagliga, s.antal)} %`, not: `${tal(s.dagliga)} lådor` },
      ]} />
      <p className="mt-2 text-sm text-muted-foreground">
        Grunden är de {tal(s.medVardag)} lådor som har en vardagstid, och för varje låda räknas dagens sista tömning. Lördagsandelen räknas
        på samtliga {tal(s.medTid)} lådor som har någon tid alls.
      </p>

      <div className="prosa">
        <h2>Tiden på luckan</h2>
        <p>
          Skylten anger klockslaget för vardagar och, för de lådor som töms då, för lördag. Brev som ligger i lådan före det klockslaget tas med
          samma dag. Kommer du efter, får brevet vänta till nästa tömning, som kan dröja en eller flera vardagar. Två klockslag betyder två
          tömningar per dag.
        </p>

        <h2>Töms alla brevlådor varje dag?</h2>
        <p>
          Nej. PostNords lista från januari 2026 har {tal(s.antal)} lådor. {tal(s.dagliga)} av dem är strategiska och töms varje vardag.
          De {tal(s.antal - s.dagliga)} andra töms när brevbäraren ändå är på plats för utdelningen. Den 6 maj 2024 gick de flesta lådor över från tömning varje arbetsdag till
          varannan. PostNord motiverade det med att brevmängden fallit med 65 procent sedan 2010, medan lådorna bara blivit 16 procent färre
          (<Kl k={BK.dpsVarannan}>Dagens PS</Kl>, <Kl k={BK.tv4Varannan}>TV4</Kl>).
        </p>
        <p>
          Listan speglar det. Kl. {vanl[0]?.tid} toppar med {lador(vanl[0]?.antal ?? 0)}, långt före alla andra tider. Skylten
          berättar när på dagen lådan töms, inte att den töms varje dag. Ska brevet iväg snabbt är en sen låda i en större ort det säkraste.
        </p>
      </div>

      <Staplar rubrik="Sista vardagstömningen per klockslag (antal lådor)" rader={s.perTimme.map((t) => ({ etikett: `kl. ${String(t.timme).padStart(2, "0")}`, antal: t.antal }))} />

      <Ram rubrik="Vanligaste tömningstiderna, vardagar">
        <thead><tr><th scope="col">Klockslag</th><th scope="col">Lådor</th><th scope="col">Andel</th></tr></thead>
        <tbody>
          {vanl.map((v) => <tr key={v.tid}><td className="tabular-nums">{v.tid}</td><td className="tabular-nums">{tal(v.antal)}</td><td className="tabular-nums">{procent(v.antal, s.medVardag)} %</td></tr>)}
        </tbody>
      </Ram>

      <section aria-labelledby="dagar">
        <h2 id="dagar">Vilka dagar lådorna töms</h2>
        <Fakta rubrik="Tömningsdagar i hela landet" rader={[
          ["Varje vardag", `${lador(s.dagliga)} (${procent(s.dagliga, s.antal)} %)`],
          ["Varannan vardag", `${lador(s.varannan)} (${procent(s.varannan, s.antal)} %)`],
          s.fasta ? ["Två fasta dagar", lador(s.fasta)] : null,
          s.okandaDagar ? ["Dagar okända", lador(s.okandaDagar)] : null,
        ]} />
        <p className="mt-2 text-sm"><a className="underline underline-offset-2" href="/om#dagar">Om omgångarna och de fasta dagarna</a></p>
      </section>

      <section aria-labelledby="per-lan">
        <h2 id="per-lan">Tömningstider län för län</h2>
        <Ram rubrik="Sista vardagstömning per län">
          <thead><tr><th scope="col">Län</th><th scope="col">Lådor</th><th scope="col">Varje vardag</th><th scope="col">Före kl. 12</th><th scope="col">Från kl. 15</th><th scope="col">Senast</th></tr></thead>
          <tbody>
            {perLan.map(({ l, x }) => (
              <tr key={l.slug}>
                <th scope="row"><a className="underline underline-offset-2" href={lanUrl(l.slug)}>{l.namn}</a></th>
                <td className="tabular-nums">{tal(x.antal)}</td>
                <td className="tabular-nums">{procent(x.dagliga, x.antal)} %</td>
                <td className="tabular-nums">{procent(x.fore12, x.medVardag)} %</td>
                <td className="tabular-nums">{procent(x.efter15, x.medVardag)} %</td>
                <td className="tabular-nums">{x.senaste ?? "ingen känd tid"}</td>
              </tr>
            ))}
          </tbody>
        </Ram>
      </section>

      <div className="prosa">
        <h2>Lördagstömning</h2>
        <p>
          PostNords lista anger bara tiden för vardagar, så lördagstider finns inte på kartan. Står en lördagstid på luckan gäller den.
          Står ingen lördagstid där blir måndag nästa chans, eller nästa tömningsdag om lådan inte töms varje vardag.
        </p>

        <h2>Söndag</h2>
        <p>
          Den 1 juli 2019 slutade PostNord tömma lådor på söndagar. Bolaget pekade på att lagen bara kräver att post samlas in fem dagar per
          vecka (<Kl k={BK.svtSondag}>SVT</Kl>). Nedräkningen på <a href="/brevlada#hitta">brevlåda nära mig</a> räknar därför aldrig med en söndagstömning.
        </p>

        <h2>Röda dagar</h2>
        <p>
          PostNords lista anger bara vardagstiden. På allmänna helgdagar räknar nedräkningen här därför med att lådan inte töms, som en söndag,
          och på aftnar varnar den för att tiden kan avvika. Står något annat på skylten är det skylten som gäller.
        </p>
        <p>
          Därför utgår vi från att ingen låda töms på allmänna helgdagar: första maj, nationaldagen, midsommardagen, Kristi himmelsfärdsdag,
          långfredagen, annandag påsk, juldagen, annandag jul och nyårsdagen. För julafton, nyårsafton, midsommarafton och påskafton har
          vi inget besked från PostNord, så där markeras tömningen som osäker. Titta alltid på skylten och PostNords information före storhelger.
        </p>

        <h2>Från tömning till brevlåda hos mottagaren</h2>
        <p>
          Postförordningens krav sedan 16 juni 2026: av alla inrikesbrev ska 85 procent vara framme på tre arbetsdagar och 97 procent på fem,
          med start vid senaste inlämningstid (<Kl k={BK.postforordningen}>postförordningen 6 §</Kl>). Postar du i en låda börjar räkningen
          när lådan töms. På vissa håll provar PostNord att dela ut brev på två bestämda dagar i veckan
          (<Kl k={BK.pnFastaDagar}>PostNord</Kl>), men något datum för resten av landet har bolaget inte bekräftat.
        </p>
        <p>
          Hur lådornas schema skiljer sig mellan länen, och sista dag att posta inför helgerna, finns samlat under{" "}
          <a href="/nar-kommer-posten">utdelningsdagar och leveranstid</a>.
        </p>

        <h2>Jul och nyår</h2>
        <p>
          Något särskilt besked från PostNord om tömningen runt jul och nyår 2026 har vi inte hittat. Utgå från att juldagen, annandag jul och
          nyårsdagen är utan tömning, och lägg på extra dagar eftersom de flesta lådor töms varannan arbetsdag. Julkort som måste fram i tid
          postar du säkrast i en större ort, i en låda som töms dagligen.
        </p>
      </div>

      <section aria-labelledby="sena" id="sena-avsnitt" className="scroll-mt-4">
        <h2 id="sena" className="scroll-mt-4">Brevlåda med sen tömning, från kl. {TIMME}</h2>
        <p className="mt-2">
          Hinner du inte till en låda förrän efter jobbet, leta efter en som töms sent. I {tal(SEN_ALLA.length)} kommuner töms minst {SEN_MIN_ANTAL} lådor
          kl. {TIMME} eller senare på vardagar, sammanlagt {lador(senaTotalt)}.{SEN_ALLA[0] ? ` Flest sena lådor har ${SEN_ALLA[0].k.namn}, med ${tal(SEN_ALLA[0].lador.length)}.` : ""}
          {topp[0] ? ` Sist i landet töms en låda kl. ${sistaVardag(topp[0])}.` : ""} {SEN_ALLA.length > SEN_KOMMUNER.length ? `${tal(SEN_KOMMUNER.length)} av dem har egen sida med ett avsnitt om sena lådor och står i listan nedan.` : "Varje kommun i listan har ett avsnitt om sena lådor på sin sida."}
        </p>
        <SenaKommuner />
        <h3 id="senast">De {tal(topp.length)} sista tömningarna i Sverige</h3>
        <SenastLista lador={topp} kommunLank={kommunLank} />
      </section>

      {/* Kommunerna med egen sida (granskningen 2026-12-10: flera kommunsidor har få interna länkar). Siffrorna räknas ur PostNords lista. */}
      {nytt() && (() => {
        const ks = KOMMUNER.filter(harSida).map((k) => ({ k, x: statistik(ladorI(k.kommunkod)) })).filter((r) => r.x.antal).sort((a, b) => a.k.namn.localeCompare(b.k.namn, "sv"));
        return (
          <section aria-labelledby="kommuner">
            <h2 id="kommuner">Tömningstider i {tal(ks.length)} kommuner</h2>
            <Ram rubrik="Sista och vanligaste tömning per kommun, vardag">
              <thead><tr><th scope="col">Kommun</th><th scope="col" className="text-right">Lådor</th><th scope="col" className="text-right">Varje vardag</th><th scope="col" className="text-right">Vanligast</th><th scope="col" className="text-right">Sist</th></tr></thead>
              <tbody>
                {ks.map(({ k, x }) => (
                  <tr key={k.slug}><td><a className="underline underline-offset-2" href={kommunHref(k)}>{k.namn}</a></td><td className="text-right tabular-nums">{tal(x.antal)}</td><td className="text-right tabular-nums">{tal(x.dagliga)}</td><td className="text-right tabular-nums">{x.vanligaste[0]?.tid ?? "ingen känd tid"}</td><td className="text-right tabular-nums">{x.senaste ?? "ingen känd tid"}</td></tr>
                ))}
              </tbody>
            </Ram>
          </section>
        );
      })()}

      <Fragor rubrik="Frågor om tömningstider" fragor={[
        { f: "Vilken tid töms brevlådan?", s: <>Tiderna skiljer sig mellan lådorna och står på luckan. Vanligast på kartan är kl. {vanl[0]?.tid}. Före lunch töms {procent(s.fore12, s.medVardag)} procent, och sist ut är en låda som töms kl. {s.senaste}. Din kommun hittar du på <a href="/brevlada">startsidan</a>.</> },
        { f: "Töms brevlådan varje dag?", s: <>Bara de {tal(s.dagliga)} lådor som PostNords lista märker som strategiska. De flesta andra töms varannan arbetsdag sedan maj 2024 (<Kl k={BK.dpsVarannan}>Dagens PS</Kl>).</> },
        { f: "Töms brevlådan på lördag?", s: <>Bara om luckan anger en lördagstid. Kartan här visar vardagstiderna från PostNords lista. Saknar luckan lördagstid sker nästa tömning en vardag.</> },
        { f: "Töms brevlådan på söndag?", s: <>Nej, inte sedan den 1 juli 2019 (<Kl k={BK.svtSondag}>SVT</Kl>).</> },
        { f: "Gäller tömningen på röda dagar?", s: <>Utgå från att den inte gör det. Enligt PostNord 2019 kräver lagen insamling bara fem dagar per vecka, och på söndagar töms inget. På helgdagar och aftnar bör du räkna med att lådan står orörd och läsa skylten.</> },
        { f: "Var ser jag när min postlåda töms?", s: <>På luckan. PostNord uppgav 2024 att appen och webbplatsen också visar vilka dagar lådan töms (<Kl k={BK.dpsVarannan}>Dagens PS</Kl>). Här ser du tiderna från PostNords lista per kommun och en nedräkning på <a href="/brevlada#hitta">brevlåda nära mig</a>.</> },
        { f: "Om jag postar efter tömningen?", s: <>Då ligger brevet kvar till nästa tömning, nästa arbetsdag eller ännu senare om lådan töms varannan arbetsdag. Ska det fram fort, leta upp en låda med <a href="#sena">sen tömning</a>.</> },
      ]} />

      <MerOmBrevlador utan={[PATH]} />
      <Kallor lista={[BK.postforordningen, BK.pnFastaDagar, BK.dpsVarannan, BK.tv4Varannan, BK.svtSondag]} />
      <Avsandare kallor={[`PostNords brevlådelista (januari 2026, sammanställd ${datumSv(DATALAGE)}; 442 tömningstider uppdaterade hösten 2026 enligt brevlådor.nu)`, "SVT och Dagens PS om tömningsdagar"]}
        rakning={`${helTal(R.antal)} lådor`} />
    </div>
  );
}

export const tomningstiderRoute = (): Route => ({
  path: PATH,
  head: {
    title: "När töms brevlådan? Tömning vardag, lördag och helg",
    description: DESC,
    path: PATH,
    lastmod: DATALAGE,
    jsonld: [
      breadcrumbLd([START, BREVLADA, { namn: "Tömningstider", href: PATH }]),
      articleLd({ rubrik: H1, beskrivning: DESC, path: PATH, publicerad: PUBLICERAD, uppdaterad: DATALAGE }),
    ],
  },
  render: () => <Sida />,
});
