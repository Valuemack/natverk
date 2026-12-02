// /postombud – navet för "postombud", "postnord ombud", "närmaste postombud", "dhl ombud" och "schenker ombud".
// Hit är /postombud/nara-mig och fraktbolagssidorna sammanslagna (301, SAMMANSLAGNA i fas.ts).
import type { Route } from "../../routes";
import type { Ombud } from "../../data/types";
import { Brodsmulor } from "../../components/Brodsmulor";
import { O } from "../../components/O";
import { breadcrumbLd } from "../../lib/seo";
import { ALLA, DATALAGE, KOMMUNER, LAN, RAKNING_ALLA, harSida, kommunPath, kommunUrl, kommunerI, lanPath, natverkTyp, ombudI } from "../../components/postombud/data";
import { arPublicerad } from "../../fas";
import { KartaRuta } from "../../components/KartaRuta";
import { KommunAvsnitt } from "./lan";
import { NatverkAvsnitt, NATVERK_KALLOR } from "./natverk";
import { LiggetidTabell } from "../../components/postombud/fakta";
import { OK } from "../../components/postombud/kallor";
import { DAGAR, intervall } from "../../components/postombud/tid";
import { HittaOmbudSteg } from "./kommun";
import { K, Kallista, Lankar, POSTOMBUD, PTS, START, Sidhuvud, Uppdaterad, Svar, Tabell, sidLista, tal } from "../../components/postombud/ui";
import { beskr } from "./text";

const PATH = "/postombud";

const dygnetRunt = (o: Ombud) => !!o.oppettider && DAGAR.every((d) => o.oppettider![d].trim() === "00:00-24:00");
const harOppet = (v: string | null | undefined) => { const i = intervall(v); return !!i && i.length > 0; };

function Natverk() {
  const pn = { ombud: natverkTyp("PostNord", "postombud"), box: natverkTyp("PostNord", "paketbox"), fc: natverkTyp("PostNord", "foretagscenter") };
  return (
    <section aria-labelledby="natverken" className="prosa">
      <h2 id="natverken">Vilket fraktbolag har ditt paket?</h2>
      <p>
        Butiken eller avsändaren bestämmer fraktbolaget, inte du som hämtar. Därför står det i aviseringen vart paketet har gått <K k="pts2026">PTS</K>.
        Ombudet sitter nästan alltid i en mataffär, kiosk eller mack. Paketskåpen, som också kallas paketboxar eller automater, öppnar du själv.
      </p>

      <h3 id="postnord-ombud">PostNord: ombud i butik</h3>
      <p>
        Inget fraktbolag har fler bemannade ställen. PTS räknade {tal(PTS.PostNord.ombud)} PostNord-ombud och dessutom {tal(PTS.PostNord.utlamning)} enklare utlämningsställen, spridda över samtliga 290 kommuner <K k="pts2026">PTS</K>.
        Vid disken kan du hämta paket och rekommenderade brev, lämna in paket och rek som redan är betalda, och köpa frimärken eller förpackningar <K k="pnForetagscenter">PostNord</K>.
        Vilket ombud dina paket ska till kan du själv bestämma i PostNord-appen <K k="pnValjOmbud">PostNord</K>. Frimärkta brev tar ombudet också emot, lika väl som brevlådan gör <K k="pts2026">PTS</K>.
        På vår karta finns {tal(pn.ombud)} PostNord-ombud. Paketboxen, DHL, DSV, Budbee och Instabox har egna avsnitt längre ner.
      </p>

      <h3 id="foretagscenter">PostNords inlämningsställen (förr företagscenter)</h3>
      <p>
        Den 1 april 2026 bytte företagscentren namn till PostNord Inlämning. Där lämnar du fortfarande in försändelser, men personalen säljer inte längre frakt, frimärken eller förpackningar.
        Frakten köper du i stället i lokalens automat, i PostNord-appen eller via postnord.se <K k="pnForetagscenter">PostNord</K>.
        PTS redovisade {tal(PTS.PostNord.egenRegi)} servicepunkter som PostNord driver själv <K k="pts2026">PTS</K>. Under det gamla namnet företagscenter ligger {tal(pn.fc)} punkter kvar på kartan.
      </p>

      <h3 id="bring">Bring</h3>
      <p>
        Med Bring kan paketet komma till en paketbox, ett paketombud eller hem till dörren <K k="bringOmbud">Bring</K>. Bolaget uppgav i oktober 2026 att det hade runt 2 400 boxar och 1 650 ombud i landet <K k="bringJul2026">Bring</K>.
        Hos ombudet väntar paketet oftast 7 dagar och i boxen 4 dagar <K k="bringVillkor">Bring</K>. Vi har {tal(natverkTyp("Bring"))} Bring-ställen på kartan.
      </p>

    </section>
  );
}

function Sida() {
  const k = KOMMUNER.map((x) => [x.namn, kommunUrl(x), ombudI(x.kommunkod).length] as [string, string, number]);
  const r = RAKNING_ALLA;
  const storst = KOMMUNER.filter(harSida).sort((a, b) => ombudI(b.kommunkod).length - ombudI(a.kommunkod).length);
  const smulor = [START, POSTOMBUD];
  const boxar = ALLA.filter((o) => o.typ === "paketbox");
  const dygnBox = boxar.filter(dygnetRunt).length;
  const ombudMedTider = ALLA.filter((o) => o.typ !== "paketbox" && o.oppettider);
  const lor = ombudMedTider.filter((o) => harOppet(o.oppettider!.sat)).length;
  const son = ombudMedTider.filter((o) => harOppet(o.oppettider!.sun)).length;
  const s = KOMMUNER.filter(harSida).map((x) => x.slug);
  const u = KOMMUNER.filter((x) => !harSida(x) && arPublicerad(lanPath({ slug: x.lanSlug }))).map((x) => [x.slug, x.lanSlug] as [string, string]);
  const ejPubl = LAN.filter((l) => !arPublicerad(lanPath(l)) && kommunerI(l).some((x) => !harSida(x)));
  const lanTal = LAN.map((l) => ({ l, n: l.kommuner.reduce((s, kod) => s + ombudI(kod).length, 0) })).sort((a, b) => b.n - a.n);
  return (
    <div className="max-w-3xl">
      <Brodsmulor smulor={smulor} />
      <Sidhuvud h1="Postombud i Sverige: hitta närmaste ombud och paketskåp" />
      <Svar>
        <p>
          Postombud finns i varenda kommun. PostNord ensamt hade {tal(PTS.PostNord.ombud)} ombud i butik och {tal(PTS.PostNord.paketbox)} paketboxar, och alla fraktbolag tillsammans {tal(PTS.totalt)} servicepunkter
          på {tal(PTS.unika)} olika adresser, enligt PTS rapport från april 2026. På vår karta ligger {tal(r.totalt)} av dem med adress och öppettider där de är kända. Skriv din kommun nedan, eller låt telefonen visa de närmaste.
        </p>
      </Svar>
      <Uppdaterad datum={DATALAGE} />

      <div className="mt-6 rounded-xl border border-border bg-card p-5 shadow-sm">
        <h2 className="mt-0! text-xl">Sök postombud i din kommun</h2>
        <O namn="OmbudSok" props={{ k }} />
        <p className="mt-4">
          <a href="#nara-mig" className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-semibold text-primary-foreground hover:opacity-90">Närmaste postombud från min position</a>
        </p>
      </div>

      <section aria-labelledby="nara-mig" id="nara-mig-avsnitt" className="scroll-mt-4">
        <h2 id="nara-mig" className="scroll-mt-4">Postombud nära mig</h2>
        <p className="mt-2">
          Knappen listar de tio ställen som ligger närmast dig, med avstånd, fraktbolag och om det är öppet just nu. Utan position går det att skriva en ort eller gatuadress.
          Avståndet räknas ut i din egen webbläsare, och positionen lämnar aldrig din enhet.
        </p>
        <div className="mt-4"><O namn="OmbudNaraMig" props={{ s, u }} /></div>
        <KartaRuta sida={PATH} typ="ombud" alla />
      </section>

      <section aria-labelledby="tips" className="prosa">
        <h2 id="tips">Fyra saker att kolla före besöket</h2>
        <ul>
          <li><strong>Vart paketet faktiskt gick.</strong> Fraktbolaget väljer ställe, och det är inte alltid det som ligger närmast dig. PostNord-kunder kan välja ombud själva i appen <K k="pnValjOmbud">PostNord</K>.</li>
          <li><strong>Legitimation.</strong> Hos ombud lämnas de flesta paket ut först när du visat id, och namnet måste vara mottagarens <K k="pnLeg">PostNord</K>. PostNords ombud godtar också digitalt id i Mobilt BankID eller Freja eID <K k="pnBankId">PostNord</K> <K k="pnFreja">PostNord</K>.</li>
          <li><strong>Appen för skåpet.</strong> PostNords paketbox låser du upp i PostNord-appen med Mobilt BankID <K k="pnBoxFaq">PostNord</K>, och DSV:s skåp i appen iBoxen <K k="dsvLeg">DSV</K>.</li>
          <li><strong>Butikens tider.</strong> Tiderna på kartan är inlagda av frivilliga och kan vara gamla. Det är butiken som bestämmer.</li>
        </ul>
      </section>
      <section aria-labelledby="var" className="prosa">
        <h2 id="var">Var ligger ombuden?</h2>
        <p>
          Kartan har {tal(r.ombud)} bemannade ombud, {tal(r.paketbox)} paketskåp och {tal(r.foretagscenter)} punkter för PostNord Inlämning. Gatuadress finns för {tal(r.medAdress)} av dem.
          Flest punkter har {lanTal[0].l.namn} ({tal(lanTal[0].n)}), {lanTal[1].l.namn} ({tal(lanTal[1].n)}) och {lanTal[2].l.namn} ({tal(lanTal[2].n)}).
          Det motsvarar runt {Math.round((r.totalt / PTS.totalt) * 100)} procent av landets servicepunkter, så använd kartan för att orientera dig och lita på aviseringen för exakt plats.
        </p>
      </section>

      <section aria-labelledby="oppet" className="prosa">
        <h2 id="oppet">När har postombuden öppet?</h2>
        <p>
          Ett ombud har samma tider som butiken det sitter i. Kartan har öppettider för {tal(r.medTider)} punkter. Av de {tal(ombudMedTider.length)} bemannade ställena med kända tider har {tal(lor)} lördagsöppet
          och {tal(son)} söndagsöppet. {tal(dygnBox)} av {tal(boxar.length)} paketskåp är inlagda som öppna dygnet runt.
          I PTS mätning var 83 procent nöjda med ombudens öppettider <K k="ptsAnv2025">PTS</K>.
        </p>
      </section>

      <section aria-labelledby="gora" className="prosa">
        <h2 id="gora">Vad kan du göra hos ett postombud?</h2>
        <ul>
          <li><strong>Hämta</strong> paket och rekommenderade brev mot legitimation <K k="pnForetagscenter">PostNord</K> <K k="pnLeg">PostNord</K>.</li>
          <li><strong>Lämna in</strong> paket och rek som är betalda i förväg <K k="pnForetagscenter">PostNord</K>.</li>
          <li><strong>Köpa</strong> frimärken och förpackningar hos PostNords ombud <K k="pnForetagscenter">PostNord</K>.</li>
          <li><strong>Posta brev</strong> med frimärke, precis som i en brevlåda <K k="pts2026">PTS</K>.</li>
        </ul>
      </section>

      <section aria-labelledby="antal" className="prosa">
        <h2 id="antal">Så många ombud och paketskåp har fraktbolagen</h2>
        <p>
          Fraktbolagen lämnar varje år sina siffror till PTS. Tabellen gäller 2025 och kom ut i april 2026. Ett ställe som tar emot paket åt tre fraktbolag räknas tre gånger,
          så raderna blir tillsammans fler än antalet adresser.
        </p>
        <Tabell rubrik="Servicepunkter per fraktbolag (PTS, Svensk postmarknad 2026)">
          <thead><tr><th scope="col">Fraktbolag</th><th scope="col">Ombud</th><th scope="col">Paketskåp</th><th scope="col">Summa</th></tr></thead>
          <tbody>
            <tr><th scope="row">PostNord</th><td>{tal(PTS.PostNord.ombud)} (+{tal(PTS.PostNord.utlamning)} utlämningsställen, {tal(PTS.PostNord.egenRegi)} i egen regi)</td><td>{tal(PTS.PostNord.paketbox)}</td><td>{tal(PTS.PostNord.totalt)}</td></tr>
            <tr><th scope="row">Instabee (Instabox, Budbee)</th><td>–</td><td>{tal(PTS.Instabee.paketbox)}</td><td>{tal(PTS.Instabee.totalt)}</td></tr>
            <tr><th scope="row">Bring</th><td>{tal(PTS.Bring.ombud)}</td><td>{tal(PTS.Bring.paketbox)}</td><td>{tal(PTS.Bring.totalt)}</td></tr>
            <tr><th scope="row">DHL</th><td>{tal(PTS.DHL.ombud)} (+{tal(PTS.DHL.egenRegi)} i egen regi)</td><td>{tal(PTS.DHL.paketbox)}</td><td>{tal(PTS.DHL.totalt)}</td></tr>
            <tr><th scope="row">Schenker (i dag DSV)</th><td>{tal(PTS.Schenker.ombud)}</td><td>–</td><td>{tal(PTS.Schenker.totalt)}</td></tr>
            <tr><th scope="row">Iboxen (skåp som flera fraktbolag delar)</th><td>–</td><td>{tal(PTS.Iboxen.paketbox)}</td><td>{tal(PTS.Iboxen.totalt)}</td></tr>
            <tr><th scope="row">UPS</th><td>{tal(PTS.UPS.totalt)}</td><td>–</td><td>{tal(PTS.UPS.totalt)}</td></tr>
            <tr><th scope="row">Bussgods</th><td colSpan={2}>ombud, ställen i egen regi och ett fåtal skåp</td><td>{tal(PTS.Bussgods.totalt)}</td></tr>
          </tbody>
        </Tabell>
        <p className="text-sm">Uppgifterna är hämtade ur <a href={OK.pts2026.url} rel="noopener">PTS rapport Svensk postmarknad 2026, tabell 9</a>.</p>
      </section>

      <section aria-labelledby="anvandning" className="prosa">
        <h2 id="anvandning">Hur ofta går folk till ombudet?</h2>
        <p>
          Hösten 2025 frågade PTS 1 391 personer mellan 18 och 85 år om deras postvanor. 92 procent gick till något av PostNords serviceställen minst en gång per år, och för 95 procent var
          det ett postombud de oftast besökte. Att hämta paket eller tjocka brev var vanligast (74 procent), och mer än 70 procent kom dit för att skicka rekommenderat.
          Med restiden och kötiden var 79 procent nöjda <K k="ptsAnv2025">PTS</K>.
        </p>
      </section>

      <Natverk />
      <NatverkAvsnitt />

      <HittaOmbudSteg />

      <section aria-labelledby="liggetid" className="prosa">
        <h2 id="liggetid">Hur länge får paketet ligga?</h2>
        <p>Tiden beror på fraktbolaget och på om paketet ligger hos ett ombud eller i ett skåp. Uppgifterna i tabellen kommer från bolagens egna sidor.</p>
        <LiggetidTabell />
      </section>

      <section aria-labelledby="fragor" className="prosa">
        <h2 id="fragor">Frågor och svar om postombud</h2>
        <h3>Vad räknas som ett postombud?</h3>
        <p>Det är en butik, kiosk eller mack som på uppdrag av PostNord eller ett annat fraktbolag tar emot och lämnar ut paket och brev. Vanligast är mataffären <K k="pts2026">PTS</K>.</p>
        <h3>Hur vet jag vilket PostNord-ombud som gäller för mig?</h3>
        <p>
          Titta i aviseringen. Till ditt postnummer är högst två paketställen knutna, och dem visar PostNords sökning på postnummer <K k="pnServicestalle">PostNord</K>.
          Vill du byta kan du välja ombud i PostNord-appen <K k="pnValjOmbud">PostNord</K>. Alla ställen runt dig ser du under <a href="#nara-mig">närmaste postombud</a>.
        </p>
        <h3>Vilka tider har postombuden?</h3>
        <p>Butikens tider gäller. Kartan visar dem där de är inlagda, och sökningen ovan markerar vilka som har öppet just nu. Många paketskåp går att öppna hela dygnet.</p>
        <h3>Ombud eller paketbox, vad är skillnaden?</h3>
        <p>Vid ombudets disk visar du legitimation för personalen. Skåpet låser du upp själv i fraktbolagets app, och hos PostNord krävs Mobilt BankID för det <K k="pnBoxFaq">PostNord</K>. I skåpet får paketet oftast ligga kortare tid.</p>
        <h3>Är paketbox och postbox samma sak?</h3>
        <p>Nej. I en paketbox hämtar du ett enskilt paket. En postbox hyr du för att all din post ska komma dit i stället för hem.</p>
        <h3>Var hittar jag DHL- och Schenker-ombud?</h3>
        <p>PTS räknade ungefär {tal(PTS.DHL.ombud)} DHL-ombud och {tal(PTS.Schenker.ombud)} ombud hos Schenker, som numera heter DSV <K k="pts2026">PTS</K>. Mer finns i avsnitten om <a href="#dhl">DHL ServicePoint</a> och <a href="#schenker">DSV-ombud</a>.</p>
        <h3>Tar ombudet emot brev?</h3>
        <p>Ja, frimärkta brev går att lämna där lika väl som i en brevlåda <K k="pts2026">PTS</K>. Rekommenderade brev lämnar du vid disken hos PostNords ombud.</p>
        <h3>Hur många dagar ligger paketet kvar?</h3>
        <p>Hos PostNords ombud 7 dagar för de flesta paket, i PostNords paketbox 3 dagar. Övriga fraktbolag finns i tabellen ovan.</p>
      </section>

      {ejPubl.length > 0 && (
        <section aria-labelledby="fler-kommuner">
          <h2 id="fler-kommuner">Fler kommuner, län för län</h2>
          {ejPubl.map((l) => (
            <section key={l.slug} aria-labelledby={`lan-${l.slug}`}>
              <h3 id={`lan-${l.slug}`} className="scroll-mt-4 mt-8 text-2xl">{l.namn}</h3>
              {kommunerI(l).filter((k) => !harSida(k)).map((k) => <KommunAvsnitt key={k.slug} k={k} />)}
            </section>
          ))}
        </section>
      )}
      <section aria-labelledby="lan" className="prosa">
        <h2 id="lan">Postombud län för län</h2>
        <ul className="sm:columns-2">
          {LAN.map((l) => {
            const n = l.kommuner.reduce((s, kod) => s + ombudI(kod).length, 0);
            return <li key={l.slug}><a href={arPublicerad(lanPath(l)) ? lanPath(l) : `#lan-${l.slug}`}>{l.namn}</a> ({tal(n)})</li>;
          })}
        </ul>
      </section>

      <section aria-labelledby="kommuner" className="prosa">
        <h2 id="kommuner">Kommuner med egen ombudssida</h2>
        <ul className="sm:columns-2">
          {storst.map((x) => <li key={x.slug}><a href={kommunPath(x)}>Postombud {x.namn}</a> ({ombudI(x.kommunkod).length})</li>)}
        </ul>
        <p>Kommuner med färre punkter på kartan finns samlade på länssidorna.</p>
      </section>

      <Lankar lankar={[{ href: "/brevlada", namn: "Brevlådor och tömning" }, { href: "/brevlada#hitta", namn: "Närmaste brevlåda" }, { href: "/om#ombud", namn: "Om uppgifterna" }]} />
      <Kallista
        nycklar={["pts2026", "ptsAnv2025", "pnForetagscenter", "pnValjOmbud", "pnBoxFaq", "pnLiggetidBox", "pnRetur", "pnHamta", "dhlPrivat", "dhlSparning", "dhlHamta", "dsvKlart", "dsvSverige", "dsvPrivat", "dsvLiggOmbud", "dsvLiggBox", "dsvLeg", "bringOmbud", "bringVillkor", "bringJul2026", "instaboxOm", "instabee", "instaboxTid", "instaboxVad", "instaboxEid", "budbeeKundtjanst", "pnBoxDela", "pnServicestalle", "pnSokOmbud", "pnLeg", "pnFreja", "pnBankId", "osm", ...NATVERK_KALLOR.filter((x) => !["pts2026", "osm"].includes(x))].filter((x, i, a) => a.indexOf(x) === i)}
        datalage={DATALAGE}
      />
    </div>
  );
}

export function hubRoute(): Route {
  const smulor = [START, POSTOMBUD];
  const storst = KOMMUNER.filter(harSida);
  return {
    path: PATH,
    head: {
      title: "Postombud – karta över ombud och paketskåp i Sverige",
      description: beskr(`Var ligger närmaste postombud? ${tal(RAKNING_ALLA.totalt)} ombud och paketskåp på karta med adress och öppettider, för PostNord, Bring, DHL, Instabox, Budbee och DSV.`),
      path: PATH,
      lastmod: DATALAGE,
      jsonld: [breadcrumbLd(smulor), sidLista("Postombud per kommun", storst.map((x) => ({ namn: `Postombud ${x.namn}`, href: kommunPath(x) })))],
    },
    render: () => <Sida />,
  };
}
