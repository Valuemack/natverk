// Belagda fakta per kedja för kedjesidorna (/kedja/<kedja>/). Varje uppgift kommer från organisationens egna sidor
// eller rapporter och har sin källa i listan `kallor`. Hämtat 2026-11-27 (rapporter, gåvoregler) och 2026-12-03
// (om-sidorna). Skrivet med egna ord. Saknas en uppgift skrivs inget – sidan visar då bara vår egen butiksdata.
// Texterna här står bara på kedjans egen sida (guiderna formulerar samma fakta på annat sätt).
//
// Fält:
//   titel / h1      – sökordet först (det namn folk söker på), titeln högst ~60 tecken
//   egnaButiker     – vad organisationen själv anger om antalet butiker
//   om              – stycken om vem som driver butikerna (historik, form)
//   pengar          – stycken om vart överskottet går
//   tabell          – valfri sifferuppställning { rubrik, kolumner, rader, kalla }
//   lamna           – stycken om inlämning och hämtning utöver ORG (organisationer.js)
//   orgNycklar      – nycklar i ORG vars gåvoregler visas (flera för Stadsmissionen och Emmaus)
//   kallor          – [{ namn, url, datum }]

export const KEDJOR = {
  "Erikshjälpen Second Hand": {
    sokord: "Erikshjälpen",
    titel: (n) => `Erikshjälpen second hand – alla ${n} butiker & öppettider`,
    h1: "Erikshjälpen Second Hand – butiker och öppettider",
    egnaButiker: "ett 50-tal butiker i Sverige och Norge",
    om: [
      "Erikshjälpen är en insamlingsstiftelse som arbetar för barns rättigheter. Butikerna drivs av Erikshjälpen Second Hand, en ideell förening med egen styrelse och egen verkställande chef. Stiftelsen och föreningen har olika organisationsnummer (827500-4789 respektive 827501-1131).",
      "Föreningen beskriver sitt uppdrag som att ge så stort överskott som möjligt till Erikshjälpen. År 2026 skriver Erikshjälpen att organisationen har funnits i 80 år.",
      "I butikerna arbetar anställda, praktikanter och volontärer. I oktober 2025 hade butiksföreningen 604 anställda, 1 565 praktikanter och 1 961 volontärer.",
    ],
    pengar: [
      "Butikernas överskott går till Erikshjälpens arbete för barns rättigheter. År 2025 stod second hand för 28 procent av Erikshjälpens finansiering.",
      "Butiker som Erikshjälpen äger helt lämnar hela överskottet till Erikshjälpen. Butiker som drivs tillsammans med en lokal förening eller församling delar överskottet mellan Erikshjälpens projekt och partnerns. Vilken modell en butik har står sällan på skylten, så fråga i butiken om du vill veta.",
      "Av Erikshjälpens intäkter 2025 gick 86,2 procent till insatser för barns rättigheter, 7,0 procent till insamlingskostnader och 5,1 procent till administration. Givarna stödde 84 projekt, och organisationen arbetade långsiktigt i 16 länder.",
    ],
    tabell: {
      rubrik: "Erikshjälpen Second Hand i siffror",
      kolumner: ["", "2023", "2024", "2025"],
      rader: [
        ["Omsättning", "506 mnkr", "475 mnkr", "497 mnkr"],
        ["Överskott", "75,1 mnkr", "84,3 mnkr", "105,7 mnkr"],
        ["Anställda (oktober)", "604", "603", "604"],
        ["Volontärer (oktober)", "1 990", "1 946", "1 961"],
      ],
      kalla: "Källa: Erikshjälpen Second Hand – Människor, miljö och barnrätt 2025, hämtad 2026-11-27. Överskottet ökade med 25 procent från 2024 till 2025 medan omsättningen ökade med 5 procent (vår uträkning).",
    },
    lamna: [],
    orgNycklar: ["Erikshjälpen Second Hand"],
    kallor: [
      { namn: "Erikshjälpen – Om Erikshjälpen", url: "https://erikshjalpen.se/om-erikshjalpen/", datum: "2026-12-03" },
      { namn: "Erikshjälpen – Om Erikshjälpen Second Hand", url: "https://erikshjalpen.se/om-erikshjalpen-second-hand/", datum: "2026-12-03" },
      { namn: "Erikshjälpen Second Hand – Människor, miljö och barnrätt 2025", url: "https://erikshjalpen.se/app/uploads/2026/05/ESH-Manniskor-miljo-och-barnratt-2025.pdf", datum: "2026-11-27" },
      { namn: "Erikshjälpen – Hit går pengarna", url: "https://erikshjalpen.se/transparens/hit-gar-pengarna/", datum: "2026-11-30" },
      { namn: "Erikshjälpen – Vårt överskottsuppdrag", url: "https://erikshjalpen.se/om-erikshjalpen-second-hand/vart-overskottsuppdrag/", datum: "2026-11-30" },
      { namn: "Erikshjälpen – Skänk till second hand", url: "https://erikshjalpen.se/vara-butiker/skank-till-second-hand/", datum: "2026-11-27" },
      { namn: "Erikshjälpen – Butiker (butikslistan)", url: "https://erikshjalpen.se/butiker/", datum: "2026-11-19" },
    ],
  },

  Myrorna: {
    sokord: "Myrorna",
    titel: (n) => `Myrorna – öppettider och adress för alla ${n} butiker`,
    h1: "Myrorna – butiker, öppettider och inlämning",
    egnaButiker: "32 butiker i Sverige",
    om: [
      "Myrorna har sålt second hand sedan 1896 och ägs av Frälsningsarmén. Kedjan har ungefär 450 medarbetare med kollektivavtal och drivs utan statliga bidrag.",
      "Gåvorna sorteras på tre stora anläggningar i Stockholm, Göteborg och Norrköping. Enligt Myrorna tar kedjan i genomsnitt emot 30 ton textil och inredning varje dag.",
    ],
    pengar: [
      "Hela det ekonomiska överskottet går till Frälsningsarméns arbete för människor i utsatthet i Sverige. För 2025 var överskottet 16 miljoner kronor. Kunderna lade dessutom knappt 450 000 kronor extra i kassorna som gåva.",
    ],
    tabell: null,
    lamna: [
      "Myrorna har över 300 inlämningsplatser: alla butiker, insamlingsboxar och utvalda återvinningscentraler. Kläder kan också skickas med posten via tjänsten Skänk & skicka, där Myrorna betalar frakten.",
      "Myrornabilen hämtar gratis hemma hos privatpersoner och företag efter bokning, även dödsbon. Möbler tas bara emot i de större butikerna, så ring först.",
    ],
    orgNycklar: ["Myrorna"],
    kallor: [
      { namn: "Myrorna – Om Myrorna", url: "https://www.myrorna.se/om-myrorna/", datum: "2026-12-03" },
      { namn: "Myrorna – Lämna in", url: "https://www.myrorna.se/lamna-in/", datum: "2026-12-03" },
      { namn: "Myrorna – Hållbarhetsrapport 2025", url: "https://www.myrorna.se/app/uploads/hallbarhetsrapport-2025.pdf", datum: "2026-11-27" },
      { namn: "Myrorna – Butiker (butikslistan)", url: "https://www.myrorna.se/butiker/", datum: "2026-11-19" },
    ],
  },

  "Röda Korset": {
    sokord: "Röda Korset second hand",
    titel: (n) => `Röda Korset second hand – ${n} butiker & öppettider`,
    h1: "Röda Korset second hand – butiker och öppettider",
    egnaButiker: "cirka 260 butiker i landet, och försäljning online",
    om: [
      "Svenska Röda Korset är en ideell förening som grundades 1865. Second hand-butikerna drivs av de lokala Röda Korset-föreningarna, och det är volontärer som står i butikerna. Enligt årsberättelsen för 2025 arbetade 5 572 volontärer i butikerna.",
      "Eftersom varje butik drivs av en lokalförening skiljer sig öppettider, sortiment och regler för gåvor mellan butikerna.",
    ],
    pengar: [
      "Överskottet går till Röda Korsets hjälpverksamhet i Sverige och utomlands. Förbundet redovisar ingen egen siffra för butikerna, men 30 procent av intäkterna på 1 198 miljoner kronor 2025 kom via lokalföreningarna, från insamling och second hand.",
      "För organisationen som helhet anger Röda Korset att 48 procent av pengarna går till internationellt arbete, 37 procent till nationellt arbete, 11 procent till insamling och 4 procent till administration. Fördelningen gäller hela Röda Korset, inte bara butikerna.",
    ],
    tabell: null,
    lamna: [
      "Röda Korset skriver att gåvor lämnas i butiken under dess öppettider, och att det är klokt att fråga butiken först om möbler.",
    ],
    orgNycklar: ["Röda Korset"],
    kallor: [
      { namn: "Röda Korset – Second hand", url: "https://www.rodakorset.se/second-hand/", datum: "2026-12-03" },
      { namn: "Röda Korset – Skänk till second hand", url: "https://www.rodakorset.se/second-hand/skank-till-second-hand/", datum: "2026-11-27" },
      { namn: "Röda Korset – Årsberättelse 2025", url: "https://www.rodakorset.se/siteassets/bilder/om-oss/seminarier/260428_rk_ab_2025_webb2.pdf", datum: "2026-11-27" },
      { namn: "Röda Korset – Butiker (butikssök)", url: "https://www.rodakorset.se/second-hand/butiker/", datum: "2026-11-19" },
    ],
  },

  Stadsmissionen: {
    sokord: "Stadsmissionen second hand",
    titel: (n) => `Stadsmissionen second hand – ${n} butiker & öppettider`,
    h1: "Stadsmissionen second hand – alla butiker och öppettider",
    egnaButiker: "Stockholms Stadsmission anger 26 butiker; övriga stadsmissioner anger inget samlat antal",
    om: [
      "Det finns ingen gemensam Stadsmissions-kedja. Butikerna drivs av flera fristående stadsmissioner: Stockholms, Göteborgs, Skåne, Uppsala, Kalmar och Västerås stadsmission. Var och en har egna regler för gåvor och eget ändamål, så tabellen nedan visar vilken stadsmission som driver vilken butik.",
      "Stockholms Stadsmission är en idéburen organisation från 1853, fristående från stat, kommun och kyrka. Butikerna används också för arbetsträning för personer som står utanför arbetsmarknaden. I verksamheten ingår varumärket Remake Sthlm, som startade 2002, och outletbutiker i Kungens Kurva, Hallunda och Västerhaninge.",
      "Göteborgs Stadsmission har second hand-butiker i Göteborg, Borås och Alingsås.",
    ],
    pengar: [
      "Överskottet stannar i respektive stadsmissions sociala arbete på orten. Stockholms Stadsmissions sociala företag – second hand-butikerna, nätbutiken, Remake och Matmissionens butiker – sålde för 276,9 miljoner kronor 2025, mot 275,3 miljoner året innan. Organisationen hade 501 volontärer 2025.",
      "Hos Göteborgs Stadsmission kan osåld textil bli nya produkter eller delas ut i den sociala verksamheten.",
    ],
    tabell: null,
    lamna: [
      "Stockholms Stadsmission sorterar gåvorna på lagret i Västerhaninge. Kläder, prylar och små möbler tas emot i alla butiker, och större möbler på återvinningscentralerna Lövsta, Roslagstull, Vantör och Salmunge.",
      "Göteborgs Stadsmission tar emot kläder och prylar i butikerna och på insamlingscentralen på Korpralsgatan 2. Möbler tas emot i Alingsås och på Alelyckan, men inte isärplockade.",
    ],
    orgNycklar: ["Stockholms Stadsmission", "Göteborgs Stadsmission"],
    kallor: [
      { namn: "Stockholms Stadsmission – Second hand", url: "https://www.stadsmissionen.se/second-hand", datum: "2026-12-03" },
      { namn: "Stockholms Stadsmission – Årsredovisning 2025", url: "https://www.stadsmissionen.se/sites/default/files/2026-06/AR_2025_260508_low%20res.pdf", datum: "2026-11-27" },
      { namn: "Stockholms Stadsmission – Skänk kläder och prylar", url: "https://www.stadsmissionen.se/ge-stod/skank-klader-och-prylar", datum: "2026-11-27" },
      { namn: "Göteborgs Stadsmission – Second hand", url: "https://www.stadsmissionen.org/second-hand/", datum: "2026-12-03" },
      { namn: "Göteborgs Stadsmission – Att skänka", url: "https://www.stadsmissionen.org/second-hand/att-skanka/", datum: "2026-11-27" },
      { namn: "Stockholms Stadsmission – Hitta butik (butikslistan)", url: "https://www.stadsmissionen.se/second-hand/hitta-butik", datum: "2026-11-19" },
    ],
  },

  "PMU Second Hand": {
    sokord: "PMU",
    titel: (n) => `PMU second hand – öppettider för alla ${n} butiker`,
    h1: "PMU Second Hand – butiker och öppettider",
    egnaButiker: "57 butiker i hela Sverige",
    om: [
      "PMU står för Pingstmissionens Utvecklingssamarbete och har funnits sedan 1965. Organisationen är en del av Pingströrelsen (Pingst – fria församlingar i samverkan). De flesta butiker drivs tillsammans med en lokal pingstförsamling, och arbetet görs till stor del av volontärer.",
    ],
    pengar: [
      "Överskottet går till det PMU kallar kvalitetssäkrat bistånd, och till lokala sociala projekt där butiken finns.",
    ],
    tabell: null,
    lamna: [
      "Gåvor lämnas när butiken har öppet, och PMU ber att ingen ställer saker utanför. De flesta butiker hämtar gratis när det gäller större mängder, till exempel dödsbon.",
    ],
    orgNycklar: ["PMU Second Hand"],
    kallor: [
      { namn: "PMU – Second hand", url: "https://pmu.se/secondhand/", datum: "2026-12-03" },
      { namn: "PMU – Om oss", url: "https://pmu.se/om-oss/", datum: "2026-11-27" },
      { namn: "PMU – Gåvomottagning", url: "https://pmu.se/secondhand/gavomottagning/", datum: "2026-11-27" },
      { namn: "PMU – Hitta butik (butikslistan)", url: "https://pmu.se/hitta-butik/", datum: "2026-11-19" },
    ],
  },

  "Hela Människan": {
    sokord: "Hela Människan",
    titel: (n) => `Hela Människan second hand – ${n} butiker & öppettider`,
    h1: "Hela Människan second hand – butiker och öppettider",
    egnaButiker: "15 butiker",
    om: [
      "Hela Människan är kyrkornas gemensamma sociala arbete. Tolv kyrkor och kyrkliga organisationer är huvudmän, och verksamheten finns på 45 orter.",
    ],
    pengar: ["Överskottet från butikerna går till det lokala sociala arbetet på orten."],
    tabell: null,
    lamna: [],
    orgNycklar: ["Hela Människan"],
    kallor: [
      { namn: "Hela Människan – Second hand", url: "https://helamanniskan.se/second-hand/", datum: "2026-11-27" },
      { namn: "Hela Människan – Om oss", url: "https://helamanniskan.se/om-oss/", datum: "2026-11-27" },
    ],
  },

  Emmaus: {
    sokord: "Emmaus",
    titel: (n) => `Emmaus second hand – ${n} butiker & öppettider`,
    h1: "Emmaus second hand – Artikel2, Björkåfrihet och övriga butiker",
    egnaButiker: "Artikel2 anger 6 butiker och Björkåfrihet 3 egna butiker",
    om: [
      "Emmaus är inte en kedja. De största svenska Emmaus-föreningarna har bytt namn: Emmaus Stockholm heter Artikel2 sedan 2023, och Emmaus Björkå heter Björkåfrihet sedan 2019. Båda är ideella föreningar.",
    ],
    pengar: [
      "Artikel2 använder överskottet till utvecklingsprojekt, främst utomlands. Björkåfrihet använder det till solidaritetsprojekt, bland annat för asylrätt och mot rasism.",
    ],
    tabell: null,
    lamna: [],
    orgNycklar: ["Artikel2", "Björkåfrihet"],
    kallor: [
      { namn: "Artikel2 – Om oss", url: "https://artikel2.se/om-oss/", datum: "2026-11-27" },
      { namn: "Artikel2 – Vad du kan skänka", url: "https://artikel2.se/skank/vad-du-kan-skanka/", datum: "2026-11-27" },
      { namn: "Björkåfrihet – Vår historia", url: "https://bjorkafrihet.se/var-historia/", datum: "2026-11-27" },
      { namn: "Björkåfrihet – Vad vi ej tar emot", url: "https://bjorkafrihet.se/vad-vi-ej-tar-emot/", datum: "2026-11-27" },
    ],
  },

  "Lindra Second Hand": {
    sokord: "Lindra",
    titel: (n) => `Lindra second hand – ${n} butiker & öppettider`,
    h1: "Lindra Second Hand – butiker och öppettider",
    egnaButiker: "10–12 butiker",
    om: ["Lindra är en ideell förening som stöder Human Bridge, en stiftelse som samlar in och renoverar sjukvårdsutrustning och skickar den till andra länder."],
    pengar: ["Överskottet från butikerna går till Human Bridge."],
    tabell: null,
    lamna: [],
    orgNycklar: [],
    kallor: [{ namn: "Lindra – Om Lindra Second Hand", url: "https://lindra.se/om-lindra-second-hand/", datum: "2026-11-27" }],
  },
};
