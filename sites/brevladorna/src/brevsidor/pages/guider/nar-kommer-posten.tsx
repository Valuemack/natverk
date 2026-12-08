// /nar-kommer-posten – guiden om postutdelningen (ägarens beslut 2026-12-08: brevladorna.se äger "när kommer posten",
// utdelningsdagar och postutdelning). Regler: utdelningsdagen per adress gissas aldrig. Vi visar det som är belagt:
// lagen och PTS beslut, PostNords egen brevlådelista (strategiska lådor = töms varje vardag) och lådornas schema i vår data.
// Tabellerna räknas vid varje bygge (nattbygget), så datumen följer med.
import { Faktaruta, Tabell, type Guide } from "../../components/guider/GuideMall";
import { KALLOR } from "../../components/guider/kallor";
import { BK } from "../../components/brevlada/kallor";
import { ALLA, LAN, NATIONELL, kommunPerKod, kommunUrl } from "../../components/brevlada/data";
import { O } from "../../components/O";
import { arbetsdag, arbetsdagarEfter, dagText, helgdagar, idagISverige, plusDagar } from "../../components/postutdelning/helgdagar";

const tal = (n: number) => n.toLocaleString("sv-SE");
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)} %` : "–");

// ------------------------------------------------------------ data ur lådorna
const DAGLIGA = ALLA.filter((b) => b.daglig).length;
// En låda räknas bara en gång: strategiska (dagliga) först, även om de också har koden X eller Y.
const VARANNAN = ALLA.filter((b) => !b.daglig && (b.varannan === "X" || b.varannan === "Y")).length;
const FASTA = ALLA.filter((b) => !b.daglig && b.varannan && /^[1-5]$/.test(b.varannan)).length;
const ANTAL = ALLA.length;
const UTAN_DAG = ANTAL - DAGLIGA - VARANNAN - FASTA;

const PN = (() => {
  const m = new Map<string, { n: number; d: number }>();
  for (const b of ALLA) {
    if (!b.postnummer) continue;
    const k = b.postnummer.replace(/\s/g, "");
    const x = m.get(k) ?? { n: 0, d: 0 };
    x.n++;
    if (b.daglig) x.d++;
    m.set(k, x);
  }
  const alla = [...m.values()];
  return { antal: alla.length, medDaglig: alla.filter((x) => x.d > 0).length, enLada: alla.filter((x) => x.n === 1).length };
})();

const LAN_RADER = LAN.map((l) => {
  const lador = ALLA.filter((b) => b.lan === l.namn);
  const d = lador.filter((b) => b.daglig).length;
  const v = lador.filter((b) => !b.daglig && (b.varannan === "X" || b.varannan === "Y")).length;
  const f = lador.filter((b) => !b.daglig && b.varannan && /^[1-5]$/.test(b.varannan)).length;
  return { l, n: lador.length, d, v, f, andel: lador.length ? d / lador.length : 0 };
}).filter((r) => r.n > 0).sort((a, b) => b.andel - a.andel);
const HOGST = LAN_RADER[0];
const LAGST = LAN_RADER[LAN_RADER.length - 1];

const FASTA_KOMMUNER = (() => {
  const m = new Map<string, number>();
  for (const b of ALLA) if (b.varannan && /^[1-5]$/.test(b.varannan)) m.set(b.kommunkod, (m.get(b.kommunkod) ?? 0) + 1);
  return [...m].map(([kod, n]) => ({ k: kommunPerKod.get(kod)!, n })).filter((x) => x.k).sort((a, b) => b.n - a.n);
})();

// ------------------------------------------------------------ befordringstid
/** Nästa tio arbetsdagar från i dag: postat före lådans tömning den dagen -> senast framme enligt kraven. */
function PostatTabell() {
  const rader: string[] = [];
  let d = idagISverige();
  while (rader.length < 10) { if (arbetsdag(d)) rader.push(d); d = plusDagar(d, 1); }
  return (
    <Tabell rubrik="Postat en arbetsdag – senast framme enligt kraven">
      <thead><tr><th scope="col">Lådan töms</th><th scope="col">85 % av breven framme senast</th><th scope="col">97 % framme senast</th></tr></thead>
      <tbody>
        {rader.map((r) => <tr key={r}><td>{dagText(r)}</td><td>{dagText(arbetsdagarEfter(r, 3))}</td><td>{dagText(arbetsdagarEfter(r, 5))}</td></tr>)}
      </tbody>
    </Tabell>
  );
}

/** Senaste arbetsdag att posta för att n arbetsdagar räcker före ett datum (brevet ska vara framme dagen före målet). */
function senastFor(mal: string, n: number): string {
  let d = plusDagar(mal, -1);
  while (!(arbetsdag(d) && arbetsdagarEfter(d, n) < mal)) d = plusDagar(d, -1);
  return d;
}

/** Storhelger de närmaste fyra månaderna: när ett brev senast bör postas för att vara framme före dagen. */
function HelgTabell() {
  const idag = idagISverige();
  const ar = Number(idag.slice(0, 4));
  const mal = [...helgdagar(ar), ...helgdagar(ar + 1)]
    .filter((h) => h.iso > plusDagar(idag, 7) && h.iso <= plusDagar(idag, 120))
    .filter((h) => ["Julafton", "Nyårsafton", "Långfredagen", "Midsommarafton", "Kristi himmelsfärdsdag", "Första maj", "Trettondedag jul"].includes(h.namn));
  if (!mal.length) return null;
  return (
    <Tabell rubrik="Ska vara framme före en helgdag eller afton">
      <thead><tr><th scope="col">Framme före</th><th scope="col">Posta senast (85 %)</th><th scope="col">Posta senast (97 %)</th></tr></thead>
      <tbody>
        {mal.map((h) => <tr key={h.iso}><td>{h.namn}, {dagText(h.iso)}</td><td>{dagText(senastFor(h.iso, 3))}</td><td>{dagText(senastFor(h.iso, 5))}</td></tr>)}
      </tbody>
    </Tabell>
  );
}

function LanTabell() {
  return (
    <Tabell rubrik="Brevlådor per län och hur ofta de töms">
      <thead><tr><th scope="col">Län</th><th scope="col" className="text-right">Lådor</th><th scope="col" className="text-right">Varje vardag</th><th scope="col" className="text-right">Varannan vardag</th><th scope="col" className="text-right">Två fasta dagar</th><th scope="col" className="text-right">Andel dagliga</th></tr></thead>
      <tbody>
        {LAN_RADER.map((r) => (
          <tr key={r.l.slug}>
            <td><a href={`/brevlada/lan/${r.l.slug}`}>{r.l.namn}</a></td>
            <td className="text-right tabular-nums">{tal(r.n)}</td>
            <td className="text-right tabular-nums">{tal(r.d)}</td>
            <td className="text-right tabular-nums">{tal(r.v)}</td>
            <td className="text-right tabular-nums">{r.f ? tal(r.f) : "–"}</td>
            <td className="text-right tabular-nums">{pct(r.d, r.n)}</td>
          </tr>
        ))}
      </tbody>
    </Tabell>
  );
}

export const narKommerPosten: Guide = {
  path: "/nar-kommer-posten",
  title: "När kommer posten? Utdelning varannan dag och leveranstid",
  description: "Posten delas oftast ut varannan vardag. Se hur länge ett brev får ta enligt de nya kraven, sista dag att posta före helgerna och hur lådorna töms där du bor.",
  h1: "När kommer posten? Utdelningsdagar och hur länge ett brev får ta",
  kort: "Varför posten inte kommer varje dag, hur lång tid ett brev får ta sedan juni 2026 och hur lådorna töms i ditt postnummer.",
  publicerad: "2026-12-08",
  uppdaterad: "2026-12-08",
  vinkel: "utdelning",
  svar: (
    <p>
      PostNord delar ut de flesta brev varannan vardag, enligt PTS. Vilka dagar som gäller hos dig beror på var du bor, och den uppgiften
      har bara PostNord. Ett brev får ta längre tid än förr: sedan 16 juni 2026 räcker det att 85 av 100 brev delas ut inom tre
      arbetsdagar, och 97 av 100 inom fem.
    </p>
  ),
  avsnitt: [
    {
      id: "varannan-dag",
      rubrik: "Därför kommer posten inte varje dag",
      innehall: (
        <>
          <p>
            Postlagen säger att det varje arbetsdag, och minst fem dagar i veckan, ska göras minst en insamling och en utdelning inom den
            samhällsomfattande posttjänsten, om inte tillståndsmyndigheten har beviljat undantag. Samtidigt konstaterar Post- och
            telestyrelsen (PTS) i sin årliga rapport om postmarknaden att PostNord har övergått till varannandagsutdelning av de flesta
            tjänster. För dig som mottagare betyder det i praktiken att brevbäraren oftast kommer varannan vardag.
          </p>
          <p>
            Bakom förändringen ligger att vi skickar allt färre brev. Andelen som säger sig vara beroende av utdelning fem dagar i veckan har
            nästan halverats sedan 2014, enligt PTS undersökningar av hur befolkningen använder posten. Över 75 procent av de vuxna är
            anslutna till en digital brevlåda, och en majoritet säger att de inte skulle påverkas om ett brev tog en dag längre.
          </p>
          <h3>Hushåll som får post ännu mer sällan</h3>
          <p>
            Några hushåll har inte ens utdelning fem dagar i veckan på pappret. PostNord får göra undantag för till exempel öar utan fast
            förbindelse och reguljär färja, områden utan bilväg som går att köra året runt och särskilt glest befolkade trakter. Den 31
            december 2025 gällde undantagen 605 hushåll, 232 färre än året innan. På 1990-talet var de 1 600.
          </p>
        </>
      ),
    },
    {
      id: "leveranstid",
      rubrik: "Så lång tid får ett brev ta sedan juni 2026",
      innehall: (
        <>
          <p>
            Regeringen ändrade kravet på befordringstid i postförordningen, och PTS ändrade PostNords tillståndsvillkor så att de följer med.
            Båda ändringarna gäller från den 16 juni 2026. Före dess skulle 95 procent av inrikesbreven vara utdelade inom två arbetsdagar.
            Nu gäller två nivåer:
          </p>
          <ul>
            <li><strong>85 procent</strong> av breven ska vara utdelade inom tre arbetsdagar efter inlämningsdagen.</li>
            <li><strong>97 procent</strong> ska vara utdelade inom fem arbetsdagar.</li>
          </ul>
          <p>
            Kravet gäller brev som lämnas in före den senaste inlämningstiden. För en brevlåda tolkar vi det som att det är tömningen som
            räknas, inte när du släppte ner kuvertet. PostNord klarade inte det gamla kravet 2025. Då kom 94,4 procent av breven fram i tid,
            mot 94,9 procent året innan, och PTS pekar på att postflyget lades ned i september 2025 som en av orsakerna.
          </p>
          <PostatTabell />
          <p className="mt-3 text-sm">
            Tabellen räknar måndag–fredag som arbetsdagar och hoppar över helgdagar samt påsk-, midsommar-, jul- och nyårsafton, i likhet med
            lagen om beräkning av lagstadgad tid, som flyttar en sista dag som infaller på en sådan dag. Hur PostNord hanterar aftnarna har vi inte sett något besked om.
          </p>
          <Faktaruta rubrik="Tre procent kan ta ännu längre">
            <p>
              Kraven är ett golv för helheten, inte ett löfte för ditt brev. Upp till 15 av 100 brev får komma senare än tredje arbetsdagen,
              och 3 av 100 får ta mer än fem. Har brevet en sista dag, räkna med fem arbetsdagar och lägg till marginal.
            </p>
          </Faktaruta>
        </>
      ),
    },
    {
      id: "helger",
      rubrik: "Posta i tid före helgerna",
      innehall: (
        <>
          <p>
            Runt storhelgerna blir det färre arbetsdagar, och då räcker inte tre dagar till lika långt i kalendern. Tabellen visar sista
            dagen du kan posta för att brevet enligt kraven ska vara utdelat dagen före helgen. Den vänstra kolumnen gäller om brevet hör till
            de 85 procent som går fortast, den högra om du vill ha samma säkerhet som kravet på 97 procent.
          </p>
          <HelgTabell />
          <p className="mt-3">
            Räkna från tömningen, inte från när du går till lådan. En låda som töms klockan 9 har redan tömts om du postar på
            eftermiddagen, och då är det nästa tömning som gäller. Brevlådesidan för din kommun visar varje lådas tid och om den töms i
            dag.
          </p>
        </>
      ),
    },
    {
      id: "ladorna",
      rubrik: "Vad brevlådorna berättar om dagarna",
      innehall: (
        <>
          <p>
            PostNords egen förteckning över brevlådor, daterad 8 januari 2026, delar in lådorna i två slag. De strategiska töms varje
            vardag. Övriga lådor töms inte varje dag. I listan är {tal(NATIONELL.dagliga)} av {tal(ANTAL)} lådor strategiska, alltså {pct(DAGLIGA, ANTAL)}.
            Av de övriga töms {tal(VARANNAN)} varannan vardag och {tal(FASTA)} på två fasta dagar i veckan. För {tal(UTAN_DAG)} lådor anger
            listan inga dagar.
          </p>
          <p>
            Skillnaderna mellan länen är stora. Störst andel lådor som töms varje vardag har {HOGST.l.namn} med {pct(HOGST.d, HOGST.n)}.
            Lägst andel har {LAGST.l.namn} med {pct(LAGST.d, LAGST.n)}. Ju lägre andel, desto större är chansen att närmaste låda bara töms varannan
            vardag, och att du får leta upp en daglig låda för att få iväg brevet samma dag.
          </p>
          <LanTabell />
          <p className="mt-3">
            Lådornas schema säger inte vilka dagar brevbäraren kommer till din dörr. Utdelning och tömning sköts av samma organisation, men
            utdelningsdagen för en adress är PostNords uppgift att ange, och den kan vi inte räkna fram ur lådorna.
          </p>
          <p>
            Ett samband finns ändå. PTS beskriver de cirka 12 500 lådor som inte är strategiska som lådor längs brevbärarnas slingor, och
            de töms när brevbäraren går slingan. En varannandagslåda i ditt kvarter töms alltså normalt de dagar posten delas ut längs den
            slingan. Vilka dagar det blir vid just din dörr kan ändå bara PostNord svara på.
          </p>
          <p>
            När postflyget lades ned i september 2025 fick Gällivare, Haparanda, Kalix, Kiruna och Överkalix en extra låda var med
            tömning varje vardag, centralt placerad. Enligt PTS är syftet att ett brev därifrån till södra Sverige ska kunna komma fram en dag
            tidigare.
          </p>
        </>
      ),
    },
    {
      id: "postnummer",
      rubrik: "Så töms lådorna i ditt postnummer",
      innehall: (
        <>
          <p>
            Skriv ditt postnummer så ser du hur många brevlådor som står där, hur många som töms varje vardag och hur många som går
            varannan vardag eller på två fasta dagar. Det hjälper dig att välja låda när ett brev ska iväg samma dag. Det är inte en
            uppgift om när du själv får post.
          </p>
          <O namn="PostnummerDagar" props={{}} />
          <p className="mt-3">
            I {tal(PN.antal)} postnummer finns minst en brevlåda. Bara i {tal(PN.medDaglig)} av dem står någon låda som töms varje vardag,
            och i {tal(PN.enLada)} postnummer finns en enda låda.
          </p>
        </>
      ),
    },
    {
      id: "fasta-dagar",
      rubrik: "Två fasta dagar i veckan i stället för varannan dag",
      innehall: (
        <>
          <p>
            PostNord prövar att dela ut post på två bestämda veckodagar i stället för varannan vardag. Fördelen är att dagarna blir desamma
            varje vecka, så att du vet när posten kommer. I PTS enkät svarade en tredjedel att två fasta dagar skulle påverka dem positivt
            och en fjärdedel negativt. Den största gruppen, 44 procent, påverkades varken åt det ena eller andra hållet.
          </p>
          {FASTA_KOMMUNER.length > 0 && (
            <p>
              I vår data töms {tal(FASTA)} lådor redan på två fasta dagar. De finns i {FASTA_KOMMUNER.length === 1 ? "en kommun" : `${tal(FASTA_KOMMUNER.length)} kommuner`}:{" "}
              {FASTA_KOMMUNER.map((x, i) => (
                <span key={x.k.kommunkod}>{i > 0 ? (i === FASTA_KOMMUNER.length - 1 ? " och " : ", ") : ""}<a href={kommunUrl(x.k)}>{x.k.namn}</a> ({tal(x.n)})</span>
              ))}.
            </p>
          )}
          <p>
            Något datum för när fasta dagar ska gälla i hela landet har PostNord inte bekräftat i de källor vi har läst. PostNords tillstånd
            att bedriva postverksamhet löper till och med den 31 mars 2027. Vi uppdaterar sidan när besked finns.
          </p>
        </>
      ),
    },
  ],
  fragor: [
    {
      fraga: "Varför kom ingen post i dag?",
      svar: <p>Troligen är det inte din utdelningsdag. De flesta får post varannan vardag. Kom det inget två utdelningsdagar i rad kan det bero på en försening, och då kan du kontakta PostNord.</p>,
    },
    {
      fraga: "Hur ser jag vilka dagar jag får post?",
      svar: <p>Fråga PostNord. Vi visar inte utdelningsdagar per adress, eftersom den uppgiften bara kan komma från dem. Här ser du i stället hur lådorna i ditt postnummer töms.</p>,
    },
    {
      fraga: "Hur många dagar får ett inrikesbrev vara på väg?",
      svar: <p>Högst tre arbetsdagar för 85 av 100 brev, och högst fem för 97 av 100. Det gäller sedan 16 juni 2026, och lördag, söndag och helgdagar räknas inte in.</p>,
    },
    {
      fraga: "Kommer posten på lördagar?",
      svar: <p>Kravet i postlagen gäller arbetsdagar, och tidtabellen ovan räknar bara måndag till fredag. PostNords brevlådelista anger bara tider för vardagar, så om lördagstömning finns vid en viss låda står det på lådans skylt.</p>,
    },
    {
      fraga: "Töms brevlådan samma dagar som posten delas ut?",
      svar: <p>För de flesta lådor, ja. Enligt PTS töms lådorna längs brevbärarnas slingor vid den vanliga utdelningen. De strategiska lådorna, cirka 3 000 i landet, töms varje vardag oavsett utdelning. Vilka dagar en viss låda töms står på skylten.</p>,
    },
  ],
  relaterat: [
    { href: "/brevlada/tomningstider", namn: "När töms brevlådan?", text: "tider och dagar för lådorna i hela landet" },
    { href: "/brevlada", namn: "Brevlåda nära mig", text: "hitta närmaste låda och dess tömning" },
    { href: "/guider/skicka-brev-till-myndighet-i-tid", namn: "Skicka brev till en myndighet i tid", text: "när ankomstdagen avgör" },
    { href: "/postombud", namn: "Postombud", text: "lämna brev och hämta paket" },
  ],
  kallor: [KALLOR.ptsMarknad2026, KALLOR.ptsVillkor2026, BK.postforordningen, BK.pnFastaDagar],
};
