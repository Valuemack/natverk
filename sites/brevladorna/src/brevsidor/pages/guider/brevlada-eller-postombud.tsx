// /guider/brevlada-eller-postombud – vad som läggs i brevlådan och vad som lämnas hos ett ombud, ett paketskåp eller ett
// företagscenter. Regler bara ur förstahandskällor (postlagen, PTS, PostNords publicerade villkor). Sajtens egna siffror
// räknas ur datan vid varje bygge och skrivs aldrig in för hand.
import { Faktaruta, Tabell, type Guide } from "../../components/guider/GuideMall";
import { KALLOR } from "../../components/guider/kallor";
import { NATIONELL } from "../../components/brevlada/data";
import { RAKNING_ALLA, natverkTyp } from "../../components/postombud/data";

const tal = (n: number) => n.toLocaleString("sv-SE");
const procent = (del: number, hel: number) => (hel ? Math.round((100 * del) / hel) : 0);

/** PTS, Svensk postmarknad 2026, avsnitt 3.10.2: unika servicepunkter för in- och utlämning i början av 2026 (källans siffra). */
const PTS_SERVICEPUNKTER = 8953;

const LADOR = NATIONELL.antal;
const DAGLIGA = NATIONELL.dagliga;
const ANDEL_DAGLIGA = procent(DAGLIGA, LADOR);
const PN_OMBUD = natverkTyp("PostNord", "postombud") + natverkTyp("PostNord", "brevlada_ombud");
const PN_BOX = natverkTyp("PostNord", "paketbox");
const PN_FC = natverkTyp("PostNord", "foretagscenter");

function SajtensSiffror() {
  return (
    <Faktaruta rubrik="Så ser det ut på kartan just nu">
      <ul>
        <li><strong>{tal(LADOR)}</strong> brevlådor från PostNords lista, varav <strong>{tal(DAGLIGA)}</strong> ({ANDEL_DAGLIGA} procent) töms varje vardag.</li>
        <li><strong>{tal(RAKNING_ALLA.totalt)}</strong> ställen för paket och post från flera bolag: {tal(RAKNING_ALLA.ombud)} ombud, {tal(RAKNING_ALLA.paketbox)} paketskåp och {tal(RAKNING_ALLA.foretagscenter)} företagscenter.</li>
        <li>Av dem hör {tal(PN_OMBUD)} ombud, {tal(PN_BOX)} paketboxar och {tal(PN_FC)} företagscenter till PostNord.</li>
        <li>{tal(RAKNING_ALLA.medTider)} av ställena har öppettider i datan.</li>
      </ul>
      <p>
        Siffrorna räknas om vid varje bygge. Brevlådorna är i stort sett kompletta, medan ombuden inte är det: PTS räknade till{" "}
        {tal(PTS_SERVICEPUNKTER)} unika servicepunkter i början av 2026, fler än kartan visar.
      </p>
    </Faktaruta>
  );
}

export const brevladaEllerOmbud: Guide = {
  path: "/guider/brevlada-eller-postombud",
  title: "Brevlåda eller postombud? Brev, rek och paket – vad går var",
  description: "Brevlåda eller postombud? Frimärkta brev går i lådan eller till ombudet, rek lämnas hos ombud och paket även i paketskåp. Se gränser och sista tider.",
  h1: "Brevlåda eller postombud – vad lämnar du var?",
  kort: "Vilka brev som får läggas i brevlådan och vad som måste lämnas hos ett ombud, i ett paketskåp eller på ett företagscenter.",
  publicerad: "2026-12-17",
  uppdaterad: "2026-12-17",
  vinkel: "ombud",
  svar: (
    <p>
      Brevlåda eller postombud: ett frimärkt brev kan du lägga i brevlådan eller lämna hos ett ombud, enligt PTS. Rekommenderade brev och
      paket ska däremot lämnas in hos ett ombud eller ett annat inlämningsställe, och paket även i en paketbox. Värdeförsändelser tar bara
      PostNords företagscenter emot. Brevlådan töms vid tiden på luckan, medan ombudet har en egen sista inlämningstid.
    </p>
  ),
  avsnitt: [
    {
      id: "i-brevladan",
      rubrik: "Vad får du lägga i brevlådan?",
      innehall: (
        <>
          <p>
            Den gula lådan är till för enstaka brev. PTS beskriver brevlådepost som brev som postas i en brevlåda och skickas ett och ett, till
            exempel frimärkta brev. I rapporten Svensk postmarknad 2026 står också att ett frimärkt brev kan skickas av vem som helst och
            lämnas i en brevlåda eller hos ett ombud.
          </p>
          <h3>Gränser för storlek och vikt</h3>
          <p>
            Postlagen (1 kap. 2 §) räknar en adresserad försändelse i kuvert eller omslag som ett brev om den väger högst 2 kilo. Väger den
            mer är den inte längre ett brev i lagens mening. PostNords villkor för 1:a-klassbrev inrikes anger dessutom mått:
          </p>
          <ul>
            <li>längst 600 millimeter, och längd, bredd och tjocklek tillsammans högst 900 millimeter,</li>
            <li>minst 140 × 90 millimeter,</li>
            <li>högst 2 kilo, och för rullar gäller egna mått.</li>
          </ul>
          <p>
            Brevet ska ligga i ett kuvert eller ett annat omslag som skyddar innehållet. Kort i styvt papper, minst 150 gram per
            kvadratmeter, klarar sig utan kuvert. Villkoren säger också att ett brev inte får ha något ekonomiskt värdefullt innehåll.
          </p>
          <p>
            Hur stort inkastet på en brevlåda är står inte i någon av källorna. Ett tjockt kuvert kan alltså vara ett giltigt brev men ändå
            inte gå ner i lådan. Då är ombudet alternativet, eftersom även frimärkta brev får lämnas där.
          </p>
          <h3>Det här hör inte hemma i lådan</h3>
          <ul>
            <li>rekommenderade brev, som får ett eget inlämningsnummer,</li>
            <li>värdeförsändelser, som bara tas emot över disk på ett företagscenter,</li>
            <li>paket, och allt som väger över 2 kilo,</li>
            <li>pengar och andra värdesaker i ett vanligt brev.</li>
          </ul>
        </>
      ),
    },
    {
      id: "hos-ombudet",
      rubrik: "Det här lämnar du hos ett postombud",
      innehall: (
        <>
          <p>
            Ett postombud är i regel en butik som sköter in- och utlämning åt ett eller flera postbolag. PTS skriver att ombuden oftast är
            livsmedelsbutiker, och att vissa av PostNords brevtjänster finns hos de ombud som PostNord använder. PostNord kallar sina ställen
            för serviceställen.
          </p>
          <h3>Rekommenderat brev</h3>
          <p>
            Enligt PostNords villkor för Rek, som gäller från 1 januari 2026, ska försändelsen lämnas på en brevterminal, ett serviceställe
            eller ett annat inlämningsställe som PostNord anvisar. Brevlådan finns inte med bland platserna. Varje rekommenderat brev får ett
            eget inlämningsnummer och kan spåras inom Sverige, där det syns när det lämnades in och när det lämnades ut.
          </p>
          <p>
            Mottagaren får brevet först efter att ha kvitterat det, själv eller genom ett ombud med fullmakt. Brevet ligger kvar för
            avhämtning i 14 dagar och går sedan tillbaka till avsändaren. Ett vanligt Rek får väga högst 2 kilo, och innehållet får vara värt
            högst 10 000 kronor, men bara 5 000 kronor om det är kontanter.
          </p>
          <h3>Paket inom Sverige</h3>
          <p>
            Villkoren för PostNord Service Point säger att ett paket som inte hämtas av PostNord kan lämnas in på ett serviceställe eller i en
            paketbox. Ett paket får väga högst 20 kilo och minst 150 gram. På ett och samma serviceställe får du lämna högst 20 paket per
            dag. Postlagen sätter samma övre gräns: en postförsändelse väger högst 20 kilo.
          </p>
          <h3>Paket till andra länder</h3>
          <p>
            Samma tjänst går till mottagare i Norden och i de europeiska länder som PostNords prislista räknar upp. Inom Norden får paketet
            vara 1,5 meter långt och 3 meter i längd plus omkrets. Till länder utanför Norden är gränsen 1 meter och 2,5 meter. Ska paketet
            ut ur EU ska en handelsfaktura på engelska följa med, i minst två exemplar.
          </p>
          <h3>Värdeförsändelser: inte hos ombudet</h3>
          <p>
            Värde är PostNords tjänst för värdeförsändelser. Enligt villkoren ska de försändelserna lämnas in på ett
            företagscenter, där PostNord kvitterar varje försändelse. Det räcker alltså inte att gå till ett vanligt ombud i butiken.
          </p>
        </>
      ),
    },
    {
      id: "brev-hos-ombud",
      rubrik: "Kan man lämna brev på ombud?",
      innehall: (
        <>
          <p>
            Ja, enligt PTS. Rapporten Svensk postmarknad 2026 delar in enstaka brev i dem som postas i brevlåda och dem som lämnas hos ett
            ombud, och skriver uttryckligen att det frimärkta brevet kan lämnas på båda ställena. Det är praktiskt när du ändå står i butiken,
            när brevet är för tjockt för inkastet eller när närmaste låda redan är tömd för dagen.
          </p>
          <p>
            Att ombudet tar emot brev betyder däremot inte att brevet går i väg tidigare. Ombudet har sin egen sista inlämningstid, och
            hinner du inte till den räknas brevet som inlämnat nästa vardag, precis som i lådan. Om ett visst ombud tar emot brev beror på
            vilka tjänster det har: PTS skriver att PostNords brevtjänster finns hos vissa av de ombud som PostNord använder.
          </p>
        </>
      ),
    },
    {
      id: "tider",
      rubrik: "Tömningstiden på luckan och ombudets sista inlämningstid",
      innehall: (
        <>
          <p>
            Brevlådan töms vid den tid som står på luckan. Lägger du i brevet efter den tiden följer det med vid nästa tömning. Hur ofta det
            sker beror på lådan. PTS räknade i början av 2026 med drygt 15 500 brevlådor. Drygt 3 000 av dem är prioriterade lådor som töms
            varje dag och står där många människor rör sig. De övriga, omkring 12 500, sitter längs brevbärarnas slingor och töms när posten
            delas ut. Tider för varje låda finns på sidan om{" "}
            <a href="/brevlada/tomningstider">tömningstider</a>.
          </p>
          <p>
            Hos ombudet styr öppettiderna när du kan lämna något, men inte när det går i väg. PostNords villkor skiljer på öppettid och
            sista inlämningstid. Den sista inlämningstiden är den tidpunkt på dagen då försändelsen senast måste vara inlämnad för att följa
            med vid tömning eller hämtning. Lämnar du den senare räknas inlämningsdagen som nästa vardag. Med vardag menas helgfri måndag
            till fredag, men inte midsommarafton, julafton eller nyårsafton.
          </p>
          <p>
            Ett ombud som har öppet till klockan 20 kan alltså ha en tidigare sista inlämningstid. Fråga i kassan om tiden är
            viktig. Hur lång tid brevet sedan tar, och vilka dagar posten delas ut, beskrivs i guiden{" "}
            <a href="/nar-kommer-posten">när kommer posten</a>. Kort sagt: sedan 16 juni 2026 ska minst 85 procent av breven vara framme inom
            tre arbetsdagar och minst 97 procent inom fem.
          </p>
        </>
      ),
    },
    {
      id: "paketskap",
      rubrik: "Vad kan du skicka från ett paketskåp?",
      innehall: (
        <>
          <p>
            PTS beskriver paketboxar, som också kallas skåp eller automater, som enheter inomhus eller utomhus där avsändare och mottagare
            själva lämnar eller hämtar ut paket. Det är alltså självbetjäning, utan personal som tar emot försändelsen.
          </p>
          <p>
            För PostNords paketboxar anger villkoren ett största mått vid inlämning: 60 centimeter långt, 42 centimeter brett och 49
            centimeter högt. Det är mindre än vad ett serviceställe tar emot, så ett stort paket kan behöva gå via ombudet. PostNords ansvar
            för paketet börjar när du har fått en bekräftelse på att det är inlämnat. Spara den.
          </p>
          <p>
            Ingen av de källor som guiden bygger på nämner brev i paketskåp. Ett frimärkt brev går därför till brevlådan eller till ett
            ombud. Andra bolags skåp har egna regler, och dem har vi inte kunnat läsa.
          </p>
        </>
      ),
    },
    {
      id: "jamforelse",
      rubrik: "Brevlåda och ombud sida vid sida",
      innehall: (
        <>
          <p>Tabellen sammanfattar reglerna ovan. Uppgifterna kommer från PTS, postlagen och PostNords villkor i källistan.</p>
          <Tabell rubrik="Brevlåda jämfört med postombud">
            <thead>
              <tr><th scope="col">Fråga</th><th scope="col">Brevlåda</th><th scope="col">Postombud</th></tr>
            </thead>
            <tbody>
              <tr><td>Frimärkt brev inrikes, upp till 2 kilo</td><td>Ja, om det går ner i inkastet</td><td>Ja</td></tr>
              <tr><td>Rekommenderat brev</td><td>Nej</td><td>Ja, på ett serviceställe</td></tr>
              <tr><td>Paket upp till 20 kilo</td><td>Nej</td><td>Ja, eller i en paketbox</td></tr>
              <tr><td>Värdeförsändelse</td><td>Nej</td><td>Nej, bara på företagscenter</td></tr>
              <tr><td>När det går i väg</td><td>Vid tömningstiden på luckan</td><td>Vid ombudets sista inlämningstid</td></tr>
              <tr><td>När du kan lämna</td><td>Vid lådan, men tiden på luckan avgör dagen</td><td>Under butikens öppettider</td></tr>
            </tbody>
          </Tabell>
        </>
      ),
    },
    {
      id: "kartan",
      rubrik: "Brevlådor och ombud på kartan",
      innehall: (
        <>
          <p>
            Kartan visar både brevlådorna och ombuden, så att du kan välja det som ligger närmast för det du ska skicka. Brevlådorna kommer
            från PostNords lista. Ombuden och paketskåpen kommer från flera bolag, och därför står det vilket nätverk varje ställe hör till.
            PostNords villkor säger att Rek och paket ska lämnas där PostNord anvisar, så titta på vilket nätverk
            stället hör till innan du går dit.
          </p>
          <SajtensSiffror />
          <p>
            Börja på <a href="/">kartan över brevlådor</a> om du har ett vanligt brev, och på{" "}
            <a href="/postombud">postombud</a> om du har ett paket eller ett Rek.
          </p>
        </>
      ),
    },
    {
      id: "andra-hallet",
      rubrik: "När din egen post hänvisas till ombudet",
      innehall: (
        <>
          <p>
            Ombudet fungerar också åt andra hållet. PTS föreskrifter om utdelning (PTSFS 2022:20, 11 §) låter postbolaget lämna en
            försändelse till ett expeditionsställe i stället för i din postlåda i tre fall:
          </p>
          <ol>
            <li>försändelsen ska kvitteras av mottagaren,</li>
            <li>den är för stor för postlådan eller kan av något annat skäl inte läggas där, eller</li>
            <li>det finns ett varaktigt hinder för utdelning som bolaget inte rår över, och ingen annan lösning har gått att komma överens om.</li>
          </ol>
          <p>
            När bolaget väljer ställe ska det enligt de allmänna råden ta hänsyn till att mottagaren vill ha nära till service. Det
            rekommenderade brev du skickar hamnar alltså hos mottagarens ombud, på samma sätt som ett Rek till dig hamnar hos ditt.
          </p>
        </>
      ),
    },
    {
      id: "oklart",
      rubrik: "Det här säger källorna inte",
      innehall: (
        <>
          <p>
            PostNords webbplats tar inte emot automatiska besök, så sidorna för privatpersoner har inte gått att läsa. Reglerna här kommer
            från postlagen, PTS och de villkor PostNord har publicerat för avtalskunder. Följande har inte gått att belägga:
          </p>
          <ul>
            <li>hur stort inkastet på en brevlåda är,</li>
            <li>om frimärkta brev till utlandet ska behandlas annorlunda än inrikes brev vid lådan,</li>
            <li>var varubrev ska lämnas in; PTS nämner bara att Varubrev är PostNords namn på brev med varor upp till 2 kilo,</li>
            <li>vilka sista inlämningstider enskilda ombud har.</li>
          </ul>
        </>
      ),
    },
  ],
  fragor: [
    {
      fraga: "Kan man lämna brev på ett postombud?",
      svar: <p>Ja. PTS skriver att ett frimärkt brev kan lämnas i en brevlåda eller hos ett ombud. Brevtjänsterna finns hos ombud som PostNord använder.</p>,
    },
    {
      fraga: "Går ett rekommenderat brev att lägga i brevlådan?",
      svar: <p>Nej. PostNords villkor för Rek anger brevterminal, serviceställe eller annat anvisat inlämningsställe. Där registreras brevet så att det kan spåras.</p>,
    },
    {
      fraga: "Hur tungt får ett brev i brevlådan vara?",
      svar: <p>Högst 2 kilo, enligt postlagen och PostNords villkor. Det måste också få plats i inkastet. Annars kan du lämna det hos ett ombud.</p>,
    },
    {
      fraga: "Kan jag skicka ett paket från en paketbox?",
      svar: <p>Ja, från PostNords paketboxar om paketet är högst 60 × 42 × 49 centimeter. Ansvaret börjar när du fått bekräftelse på inlämningen.</p>,
    },
    {
      fraga: "Går brevet fortare om jag lämnar det hos ombudet?",
      svar: <p>Inte i sig. Det som avgör är ombudets sista inlämningstid, på samma sätt som tömningstiden avgör för brevlådan.</p>,
    },
  ],
  relaterat: [
    { href: "/", namn: "Brevlåda nära mig", text: "kartan med tömningstider" },
    { href: "/postombud", namn: "Postombud och paketskåp", text: "alla ombud på kartan, per kommun" },
    { href: "/postombud#nara-mig", namn: "Postombud nära mig" },
    { href: "/brevlada/tomningstider", namn: "Tömningstider", text: "när lådorna töms i hela landet" },
    { href: "/nar-kommer-posten", namn: "När kommer posten?", text: "utdelningsdagar och hur lång tid ett brev får ta" },
  ],
  kallor: [
    KALLOR.ptsMarknad2026,
    KALLOR.postlagen,
    KALLOR.pnVillkor1aKlass,
    KALLOR.pnVillkorRek,
    KALLOR.pnVillkorServicePoint,
    KALLOR.pnVillkorVarde,
    KALLOR.ptsfs,
    KALLOR.ptsVillkor2026,
  ],
};
