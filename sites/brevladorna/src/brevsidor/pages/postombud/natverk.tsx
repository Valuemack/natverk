// Nätverkssidor: /postombud/postnord-paketbox, /dhl, /schenker, /budbee, /instabox.
// Bara verifierade fakta från fraktbolagens egna hjälpsidor och PTS. Inga logotyper, och sidan säger tydligt att vi är fristående.
import type { ReactNode } from "react";
import type { Route } from "../../routes";
import type { Ombud } from "../../data/types";
import { Brodsmulor } from "../../components/Brodsmulor";
import { breadcrumbLd, articleLd } from "../../lib/seo";
import { ALLA, DATALAGE, KOMMUNER, kommunUrl, ombudI } from "../../components/postombud/data";
import { LiggetidTabell } from "../../components/postombud/fakta";
import type { KallNyckel } from "../../components/postombud/kallor";
import { K, Kallista, Lankar, NATVERKSSIDOR, Oberoende, POSTOMBUD, PTS, SOKSIDOR, START, Sidhuvud, Uppdaterad, Svar, tal } from "../../components/postombud/ui";

const PUBLICERAD = "2026-11-27";
const UPPDATERAD = "2026-11-27";

type Sida = {
  slug: string; title: string; description: string; h1: string; kort: string; smula: string;
  filter: (o: Ombud) => boolean; dataNamn: string;
  svar: ReactNode; avsnitt: { id: string; rubrik: string; innehall: ReactNode }[]; kallor: KallNyckel[];
};

const P = ({ children }: { children: ReactNode }) => <p>{children}</p>;

const SIDOR: Sida[] = [
  {
    slug: "postnord-paketbox",
    title: "PostNord paketbox: öppna, liggetid 3 dagar och retur",
    description: "PostNords paketbox öppnas i appen med Mobilt BankID. Paketet ligger 3 dagar sedan 2 november 2026 och kan förlängas till 7. Så hämtar och returnerar du.",
    h1: "PostNord paketbox – hämta, förlänga och lämna retur",
    smula: "PostNord paketbox",
    kort: "Appen, BankID och 3 dagars liggetid.",
    filter: (o) => o.natverk === "PostNord" && o.typ === "paketbox",
    dataNamn: "PostNord-boxar",
    svar: (
      <p>
        En PostNord paketbox är ett skåp som du låser upp själv i PostNord-appen, inloggad med Mobilt BankID. Från 2 november 2026 får paketet ligga 3 dagar,
        och i appen kan du utöka tiden till sammanlagt 7 dagar. Enligt PTS fanns {tal(PTS.PostNord.paketbox)} sådana boxar i landet.
      </p>
    ),
    avsnitt: [
      { id: "hamta", rubrik: "Hämta ur boxen", innehall: (<>
        <P>Du får en avisering när paketet ligger i boxen. Luckan öppnas från PostNord-appen, och appen ber dig legitimera dig med Mobilt BankID <K k="pnBoxFaq">PostNord</K>. Saknar du app eller BankID kommer du inte in i boxen, så välj hellre ett ombud vid köpet om butiken erbjuder det.</P>
        <P>Ska någon annan hämta åt dig? I appen kan du dela nyckeln till boxen med den personen <K k="pnBoxDela">PostNord</K>.</P>
      </>) },
      { id: "liggetid", rubrik: "Tre dagar i boxen", innehall: (<>
        <P>I Sverige gäller 3 dagars liggetid i PostNords boxar från 2 november 2026. Räcker det inte kan du förlänga i PostNord-appen till som mest 7 dagar <K k="pnLiggetidBox">PostNord</K>. Förut var tiden längre, så äldre beskrivningar på nätet kan ha fel siffra.</P>
        <P>Danmark fick samma regel 5 oktober och Norge 13 oktober 2026 <K k="pnLiggetidBox">PostNord</K>.</P>
        <P>Om ingen hämtar paketet i tid går det i retur till avsändaren, så står det i PostNords allmänna villkor <K k="pnPav">PostNord</K>. Vill du ändå ha varan får du vända dig till butiken.</P>
      </>) },
      { id: "returnera", rubrik: "Lämna en retur i boxen", innehall: (<>
        <P>Öppna PostNord-appen, gå till Skickar och sök efter en inlämningsplats. Skanna fraktsedeln på paketet med kameran, så reserveras en lucka. Inom 30 minuter ska paketet ligga i luckan, och sedan bekräftar du inlämningen i appen <K k="pnBoxRetur">PostNord</K>.</P>
        <P>En QR-kod från PostNord fungerar inte i boxen. Den används hos ett ombud, där personalen skriver ut fraktsedeln åt dig <K k="pnBoxRetur">PostNord</K>.</P>
      </>) },
      { id: "box-eller-ombud", rubrik: "Box eller ombud – vad passar dig?", innehall: (<>
        <P>Boxen kräver app och BankID men har inga butikstider att passa. Hos ett ombud räcker giltig legitimation där namnet stämmer med mottagaren <K k="pnLeg">PostNord</K>, och de flesta paket får ligga kvar där i 7 dagar <K k="pnRetur">PostNord</K>, mer än dubbelt så länge som i boxen.</P>
        <P>Boxarna fanns i {tal(263)} kommuner och ombuden i alla 290, med {tal(PTS.PostNord.paketbox)} boxar och {tal(PTS.PostNord.ombud)} ombud enligt PTS <K k="pts2026">PTS</K>.</P>
        <P>Blanda inte ihop paketbox och postbox. En postbox är en låst box med egen adress som du hyr, och dit går all din post i stället för hem.</P>
      </>) },
    ],
    kallor: ["pnBoxFaq", "pnBoxDela", "pnLiggetidBox", "pnPav", "pnBoxRetur", "pnLeg", "pnRetur", "pts2026", "osm"],
  },
  {
    slug: "dhl",
    title: "DHL-ombud: DHL ServicePoint, id och 7 dagars liggetid",
    description: "Hämta eller skicka paket hos DHL ServicePoint: vilket id som godtas, 7 dagars liggetid, förlängning, hämta åt någon annan och DHL:s paketskåp med iBoxen.",
    h1: "DHL-ombud – hämta och skicka hos DHL ServicePoint",
    smula: "DHL-ombud",
    kort: "Id, 7 dagar och förlängning.",
    filter: (o) => o.natverk === "DHL",
    dataNamn: "DHL-ställen",
    svar: (
      <p>
        DHL:s ombud kallas DHL ServicePoint och sköts av DHL Freight. När paketet har kommit får du sms eller mejl, och vid disken visar du försändelsenumret tillsammans med legitimation eller Mobilt BankID.
        Du har 7 dagar från aviseringen, och ett bemannat ombud kan ge dig 7 dagar till. Antalet DHL-ombud i landet var {tal(PTS.DHL.ombud)} enligt PTS.
      </p>
    ),
    avsnitt: [
      { id: "hamta", rubrik: "Hämta ett DHL-paket", innehall: (<>
        <P>Aviseringen kommer som sms eller mejl och innehåller försändelsenumret och namnet på ditt ServicePoint. Vid disken visar du numret och en giltig legitimation. Du kan också öppna länken i aviseringen och identifiera dig där med Mobilt BankID <K k="dhlHamta">DHL</K>.</P>
        <P>Som id fungerar bland annat pass (dock inte provisoriskt), svenskt körkort, id-kort från Skatteverket, SIS-märkta id-kort och nationella id-kort. Pass från andra länder godtas också, liksom körkort från övriga Norden och id-kort utfärdade i ett EU- eller Schengenland. Digitalt går Freja eID, det digitala id-kortet i BankID och BankID-länken bra. LMA-kortet godkänns inte <K k="dhlHamta">DHL</K>.</P>
      </>) },
      { id: "annan", rubrik: "Någon annan hämtar", innehall: (
        <P>För att hämta åt någon annan visar du både din egen och mottagarens legitimation. Mottagaren kan också legitimera sig digitalt och skicka en QR-kod till dig. Namnet på paketet måste stämma med mottagarens id <K k="dhlHamta">DHL</K>.</P>
      ) },
      { id: "liggetid", rubrik: "Sju dagar, sedan retur", innehall: (<>
        <P>Räknat från aviseringen ligger paketet kvar i 7 dagar. Efter tre påminnelser skickas det tillbaka till DHL och vidare till avsändaren <K k="dhlPrivat">DHL</K>.</P>
        <P>Ett bemannat ombud kan förlänga med 7 dagar från förlängningsdagen. I paketskåpen går det inte, och paket som blir kvar där returneras automatiskt <K k="dhlSparning">DHL</K>. Byte av ombud ordnar avsändaren, om det är ett företag. Har en privatperson skickat paketet vänder du dig i stället till DHL Freights kundtjänst <K k="dhlSparning">DHL</K>.</P>
      </>) },
      { id: "skicka", rubrik: "Skicka privat med DHL", innehall: (
        <P>Bokning och betalning sker på dhlpaket.se med Visa eller Mastercard, och hos ombudet kan du inte betala. Personalen läser av din QR-kod och skriver ut fraktsedeln, och den gäller i 30 dagar. Gränserna är 20 kg, högst 200 cm i längd plus bredd plus höjd inrikes och 150 cm utrikes, och ett innehåll värt högst 5 000 kr. Upphämtning hemma kan inte bokas <K k="dhlPrivat">DHL</K>.</P>
      ) },
      { id: "skap", rubrik: "DHL:s paketskåp", innehall: (
        <P>Sedan 2024 levererar DHL även till skåp, i samarbete med iBoxen <K k="dhlSkap2024">DHL</K>. I maj 2026 berättade DHL om planer på upp till 5 000 nya skåpplatser. Nätet skulle då växa till upp till 7 000 utlämningsställen, och bygget startar 2026 <K k="dhl2026">DHL</K>. Hur många nya skåp som redan står på plats har vi inte kunnat kontrollera. PTS räknade {tal(PTS.DHL.paketbox)} skåp som DHL äger själv, och enligt samma rapport får 485 av iBoxens anläggningar leveranser från DHL <K k="pts2026">PTS</K>.</P>
      ) },
    ],
    kallor: ["dhlHamta", "dhlPrivat", "dhlSparning", "dhlSok", "dhlSkap2024", "dhl2026", "pts2026", "osm"],
  },
  {
    slug: "schenker",
    title: "Schenker-ombud heter nu DSV: hämta paket och liggetid",
    description: "DB Schenker är numera DSV i Sverige. Hämta paket hos DSV-ombud med fyrsiffrigt nummer eller QR-kod, 14 dagars liggetid hos ombud och 4 dagar i paketbox.",
    h1: "Schenker-ombud – i dag DSV-ombud",
    smula: "Schenker-ombud",
    kort: "Schenker blev DSV. 14 dagars liggetid.",
    filter: (o) => o.natverk === "Schenker",
    dataNamn: "DSV- och Schenker-ställen",
    svar: (
      <p>
        Den som letar efter ett Schenker-ombud hittar i dag ett DSV-ombud. DSV köpte DB Schenker 2025, och sedan 1 februari 2026 är de svenska bolagen ett. Ombuden är kvar, nu under DSV:s namn.
        Vid hämtningen behövs det fyrsiffriga numret eller QR-koden, och legitimation. Hos ombudet får det oftast ligga 14 dagar, i en paketbox 4 dagar.
      </p>
    ),
    avsnitt: [
      { id: "namnet", rubrik: "Varför det står DSV i stället för Schenker", innehall: (<>
        <P>DSV:s köp av Schenker blev klart 30 april 2025 <K k="dsvKlart">DSV</K>. Den 1 februari 2026 slogs de svenska bolagen ihop juridiskt <K k="dsvSverige">DSV</K>, och adressen dbschenker.com/se-sv skickar dig nu vidare till dsv.com.</P>
        <P>En tid framöver hanteras en del sändningar fortfarande i Schenkers gamla system. Aviseringen kan därför säga DSV eller Schenker, och spårningen har ett fält för vardera <K k="dsvPrivat">DSV</K>. Orderbekräftelsen visar vad som gäller för ditt paket. DSV har inte sagt något datum för när Schenker-namnet slutar användas.</P>
      </>) },
      { id: "hamta", rubrik: "Hämta hos DSV-ombudet", innehall: (<>
        <P>Ett paket kan skickas till ett ombud, som oftast är en butik, mataffär eller mack, till en paketbox eller, när det gäller större gods, till en terminal. Paket som gått till ett ombud går inte att hämta på terminalen <K k="dsvPrivat">DSV</K> <K k="dsvLeg">DSV kundservice</K>.</P>
        <P>Vid disken uppger du det fyrsiffriga löpnumret i aviseringen eller visar QR-koden. Utan QR-kod behövs giltig legitimation. Pass, svenskt körkort, flera nationella id-kort, BankID och Freja eID hör till det som godtas <K k="dsvLeg">DSV</K>.</P>
        <P>Vilket ombud du får styrs av ditt postnummer. Ett byte måste avsändaren begära via mejl till DSV, och det kan kosta extra <K k="dsvPrivat">DSV</K>.</P>
      </>) },
      { id: "annan", rubrik: "Någon annan hämtar", innehall: (
        <P>Smidigast är en QR-kod: du skapar den med BankID och skickar den vidare. Med koden behöver hämtaren varken eget id eller vara myndig. Utan kod visar hämtaren både sin egen legitimation och din <K k="dsvPrivat">DSV</K> <K k="dsvLeg">DSV kundservice</K>.</P>
      ) },
      { id: "liggetid", rubrik: "Fjorton dagar hos ombud, fyra i box", innehall: (<>
        <P>Hos ombudet får paketet oftast ligga 14 dagar innan det går tillbaka till avsändaren. En del avsändare väljer en längre tid, och det är bara avsändaren som kan be om förlängning <K k="dsvLiggOmbud">DSV</K>.</P>
        <P>I paketboxen gäller 4 dagar, och den tiden går inte att förlänga <K k="dsvLiggBox">DSV</K>.</P>
      </>) },
      { id: "paketbox", rubrik: "DSV:s paketboxar", innehall: (
        <P>DSV:s boxar har minst 16 luckor och går att öppna dygnet runt, men paket levereras dit bara på vardagar. Ett sms talar om när paketet ligger där. Du öppnar med appen iBoxen och Mobilt BankID, och båda ska finnas på samma telefon <K k="dsvPrivat">DSV</K> <K k="dsvLeg">DSV kundservice</K>.</P>
      ) },
      { id: "skicka", rubrik: "Skicka som privatperson", innehall: (
        <P>Som privatperson bokar du frakten i DSV:s tjänst Skicka Enkelt och lämnar sedan paketet hos ett ombud. Hos ombud tas paket emot upp till 120 cm i längd <K k="dsvPrivat">DSV</K>. Ombuden går att söka fram hos DSV <K k="dsvSok">DSV</K>.</P>
      ) },
    ],
    kallor: ["dsvKlart", "dsvSverige", "dsvPrivat", "dsvLeg", "dsvLiggOmbud", "dsvLiggBox", "dsvSok", "pts2026", "osm"],
  },
  {
    slug: "budbee",
    title: "Budbee Box: kod i appen, 3 dagar att hämta och retur",
    description: "Budbee Box öppnas med koden i appen eller sms-länken. Paketet ligger 3 dagar och kan få 3 till. Vem som får hämta och hur en retur utan etikett går till.",
    h1: "Budbee Box – kod, liggetid och retur",
    smula: "Budbee Box",
    kort: "3 dagar plus 3 i appen.",
    filter: (o) => o.natverk === "Budbee",
    dataNamn: "Budbee-ställen",
    svar: (
      <p>
        Budbee Box är Budbees skåp för paket. Koden till din lucka visas i Budbee-appen och i sms-länken. Du har 3 dagar på dig och kan lägga till 3 dagar.
        Budbee och Instabox tillhör samma koncern, Instabee, men i Sverige används de som två skilda varumärken.
      </p>
    ),
    avsnitt: [
      { id: "hamta", rubrik: "Öppna luckan", innehall: (<>
        <P>Du hittar koden i Budbee-appen eller via länken i sms:et <K k="budbeeKundtjanst">Budbee</K>.</P>
        <P>För tobak och snus görs en ålderskontroll i flera steg: pinkod, en QR-kod att skanna, inloggning med BankID och till sist en ny QR-kod vid boxen <K k="budbeeKundtjanst">Budbee</K>.</P>
        <P>Det största facket mäter 40 × 60 × 30 cm <K k="budbeeKundtjanst">Budbee</K>.</P>
      </>) },
      { id: "annan", rubrik: "Kan någon annan hämta?", innehall: (
        <P>Ja, en partner eller någon i samma hushåll kan hämta, så länge leveransen inte kräver legitimation eller signatur. I så fall måste mottagaren komma själv och visa giltigt id <K k="budbeeKundtjanst">Budbee</K>.</P>
      ) },
      { id: "liggetid", rubrik: "Tre dagar och en påminnelse", innehall: (<>
        <P>I boxen får paketet ligga 3 dagar, där en helgdag räknas som en halv dag. Den fjärde dagen åker det tillbaka till lagret. Med appen eller spårningslänken kan du lägga till 3 dagar <K k="budbeeKundtjanst">Budbee</K>.</P>
        <P>Du påminns innan paketet tas ut. Har det redan åkt tillbaka kan du inom 10 dagar boka en ny leverans gratis, och efter det går paketet tillbaka till butiken <K k="budbeeKundtjanst">Budbee</K>.</P>
      </>) },
      { id: "retur", rubrik: "Skicka tillbaka", innehall: (
        <P>Returen bokar du i appen eller via länken, och någon etikett behöver inte skrivas ut. Paketet ska sedan ligga i en box inom 2 timmar <K k="budbeeKundtjanst">Budbee</K>.</P>
      ) },
      { id: "instabee", rubrik: "Hur Budbee och Instabox hänger ihop", innehall: (
        <P>Den 31 oktober 2022 gick Budbee och Instabox ihop i koncernen Instabee <K k="instaboxOm">Instabox</K>. Koncernens varumärken är Budbee, Instabox och Porterbuddy <K k="instabee">Instabee</K>. Budbees svenska webbplats erbjuder Budbee Home, Budbee Box och returer <K k="budbeeSe">Budbee</K>. Något besked om att de svenska Instabox-skåpen har döpts om till Budbee har vi inte sett. Instabee hade {tal(PTS.Instabee.paketbox)} paketskåp sammanlagt enligt PTS <K k="pts2026">PTS</K>. Hur stor del av dessa som är Budbee Box framgår inte, och vi har inte lyckats ta reda på det.</P>
      ) },
    ],
    kallor: ["budbeeKundtjanst", "budbeeSe", "instaboxOm", "instabee", "pts2026", "osm"],
  },
  {
    slug: "instabox",
    title: "Instabox: pinkod i sms, 3 dagars liggetid och retur",
    description: "Hämta i ett Instabox-skåp med pinkoden från sms eller appen. 3 dagars liggetid, förlängning, när BankID krävs, vem som får hämta och retur inom 60 minuter.",
    h1: "Instabox – hämta, förlänga och returnera",
    smula: "Instabox",
    kort: "Pinkod i sms, 3 dagar och retur inom 60 minuter.",
    filter: (o) => o.natverk === "Instabox",
    dataNamn: "Instabox-skåp",
    svar: (
      <p>
        Ett Instabox-skåp öppnar du med en pinkod som kommer per sms och också syns i appen. Någon app behövs inte, länken i sms:et räcker. Paketet ligger 3 dagar, och du förlänger själv vid behov.
        Koden räcker för att hämta, utom när butiken har krävt BankID. I januari 2026 hade Instabox mer än 350 000 skåpluckor.
      </p>
    ),
    avsnitt: [
      { id: "hamta", rubrik: "Öppna skåpet", innehall: (<>
        <P>Pinkoden skickas per sms när paketet har kommit fram. Du hittar den även i Instabox-appen, som du inte måste ha <K k="instaboxKod">Instabox</K>.</P>
        <P>Om BankID krävs avgörs av paketets vikt, varans pris och butiken. För tobak och snus krävs det alltid <K k="instaboxEid">Instabox</K>. Har du inte BankID kan butiken stänga av kravet.</P>
        <P>Största facket rymmer 40 × 40 × 60 cm <K k="instaboxStorlek">Instabox</K>.</P>
      </>) },
      { id: "annan", rubrik: "Kan någon annan hämta?", innehall: (
        <P>Ja, en vän, partner eller släkting kan hämta om de har koden <K k="instaboxVad">Instabox</K>. Har paketet krav på BankID måste mottagaren själv legitimera sig <K k="instaboxEid">Instabox</K>.</P>
      ) },
      { id: "liggetid", rubrik: "Tre dagar, sedan lagret", innehall: (<>
        <P>I skåpet får paketet ligga 3 dagar, och en helgdag räknas som en halv dag. Därefter går det tillbaka till lagret. Förlängning gör du själv via sms-länken eller appen <K k="instaboxTid">Instabox</K>. Hur många dagar du får till framgår inte av Instabox hjälpsida.</P>
        <P>Dagen innan paketet tas ut kommer en påminnelse. Har det redan lämnat skåpet kan du inom 10 dagar beställa en ny leverans som inte kostar extra <K k="instaboxTid">Instabox</K>.</P>
      </>) },
      { id: "retur", rubrik: "Lämna en retur", innehall: (
        <P>Du startar returen i appen, i sms-länken eller i Instabox returtjänst. Vid skåpet knappar du sedan in en pinkod på skärmen. Inom 60 minuter ska paketet vara inlämnat, annars avbryts returen av sig själv <K k="instaboxRetur">Instabox</K>.</P>
      ) },
      { id: "storlek", rubrik: "Hur många Instabox finns det?", innehall: (
        <P>I januari 2026 passerade Instabox 350 000 skåpluckor, alltså fack och inte hela skåp <K k="instabox350">Instabee</K>. PTS räknade {tal(PTS.Instabee.paketbox)} paketskåp hos Instabee, som även äger Budbee <K k="pts2026">PTS</K>. Skåpen står i Sverige, Danmark och Norge, medan systerbolaget Budbee kör hemleveranserna <K k="instabee">Instabee</K> <K k="instaboxEid">Instabox om BankID</K>.</P>
      ) },
    ],
    kallor: ["instaboxKod", "instaboxEid", "instaboxStorlek", "instaboxVad", "instaboxTid", "instaboxRetur", "instabox350", "instabee", "pts2026", "osm"],
  },
];

function IVarData({ s }: { s: Sida }) {
  const l = ALLA.filter(s.filter);
  if (!l.length) return null;
  const per = KOMMUNER.map((k) => ({ k, n: ombudI(k.kommunkod).filter(s.filter).length })).filter((x) => x.n).sort((a, b) => b.n - a.n);
  const tider = l.filter((o) => o.oppettider).length;
  return (
    <section aria-labelledby="i-var-data" className="prosa">
      <h2 id="i-var-data">Var finns {s.dataNamn}? {tal(l.length)} på kartan</h2>
      <p>
        Kartan har {tal(l.length)} {s.dataNamn} fördelade på {per.length} kommuner{tider ? `, och ${tal(tider)} av dem har inlagda öppettider` : ""}. Det är långt ifrån alla, så se dem som
        en fingervisning och stäm av i fraktbolagets app. Kommunerna med flest:
      </p>
      <ul className="sm:columns-2">
        {per.slice(0, 16).map(({ k, n }) => <li key={k.slug}><a href={kommunUrl(k)}>{k.namn}</a> ({n})</li>)}
      </ul>
      <p><a href="/postombud/nara-mig">Se vilka som ligger närmast dig</a>.</p>
    </section>
  );
}

function SidaVy({ s }: { s: Sida }) {
  const path = `/postombud/${s.slug}`;
  const smulor = [START, POSTOMBUD, { namn: s.smula, href: path }];
  return (
    <article className="max-w-3xl">
      <Brodsmulor smulor={smulor} />
      <Sidhuvud h1={s.h1} />
      <Svar>{s.svar}</Svar>
      <Uppdaterad datum={UPPDATERAD} />
      <nav aria-label="Innehåll" className="mt-6 rounded-xl border border-border bg-secondary/40 p-5">
        <p className="font-semibold">På den här sidan</p>
        <ol className="mt-2 list-decimal space-y-1 pl-6">
          {s.avsnitt.map((a) => <li key={a.id}><a className="inline-block py-1 underline-offset-2 hover:underline" href={`#${a.id}`}>{a.rubrik}</a></li>)}
          <li><a className="inline-block py-1 underline-offset-2 hover:underline" href="#jamfor">Liggetid hos övriga fraktbolag</a></li>
        </ol>
      </nav>
      {s.avsnitt.map((a) => (
        <div key={a.id}>
          <section aria-labelledby={a.id} className="prosa">
            <h2 id={a.id} className="scroll-mt-4">{a.rubrik}</h2>
            {a.innehall}
          </section>
        </div>
      ))}
      <IVarData s={s} />
      <section aria-labelledby="jamfor" className="prosa">
        <h2 id="jamfor" className="scroll-mt-4">Liggetid hos övriga fraktbolag</h2>
        <LiggetidTabell />
      </section>
      <Lankar lankar={[...NATVERKSSIDOR.filter((n) => n.href !== path), ...SOKSIDOR, { href: "/postombud", namn: "Postombud i hela Sverige" }]} />
      <Oberoende />
      <Kallista nycklar={s.kallor} datalage={DATALAGE} />
    </article>
  );
}

export function natverkRoutes(): Route[] {
  return SIDOR.map((s) => {
    const path = `/postombud/${s.slug}`;
    const smulor = [START, POSTOMBUD, { namn: s.smula, href: path }];
    return {
      path,
      head: {
        title: s.title, description: s.description, path, lastmod: UPPDATERAD,
        jsonld: [breadcrumbLd(smulor), articleLd({ rubrik: s.h1, beskrivning: s.description, path, publicerad: PUBLICERAD, uppdaterad: UPPDATERAD })],
      },
      render: () => <SidaVy s={s} />,
    };
  });
}
