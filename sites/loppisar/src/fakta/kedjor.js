// Kedjorna och organisationerna bakom butikerna. Varje uppgift kommer från organisationens egna sidor eller
// rapporter (se `kallor`, med datum då sidan lästes). Texten är skriven för den här sajten och står bara på kedjans
// egen sida eller i kedjans avsnitt på kedjeöversikten. Saknas en uppgift skrivs ingenting.
//
//   nyckel    värdet i fältet `kedja` i data/butiker.json
//   egenSida  true = /kedjor/<slug>/, false = avsnitt på /kedjor/ (för få butiker för en egen sida)
//   anger     det antal butiker organisationen själv uppger
//   lead      ingressen (tidningens första stycke)
//   vem       vem som driver butikerna
//   pengar    vart överskottet går
//   siffror   valfri tabell ur organisationens rapporter
//   tar / tarInte / hamtning / inlamning   vad butikerna tar emot som gåva och hur
//   regler    för organisationer med flera fristående huvudmän: [{ namn, tar, tarInte, hamtning, kalla }]

export const KEDJOR = [
  {
    nyckel: "Röda Korset",
    slug: "roda-korset",
    namn: "Röda Korset",
    gen: "Röda Korsets",
    fullNamn: "Röda Korsets second hand",
    egenSida: true,
    titel: (n) => `Röda Korset second hand: öppettider i ${n} butiker`,
    h1: "Röda Korsets second hand-butiker",
    anger: "omkring 260 butiker samt försäljning på nätet",
    lead: "Röda Korset har landets största nät av second hand-butiker, och många av dem kallas fortfarande Kupan. Varje butik sköts av den lokala Röda Korset-föreningen. Därför skiljer sig dagarna, timmarna och reglerna för gåvor från ort till ort – en del butiker har öppet tre eftermiddagar i veckan, andra varje vardag.",
    vem: [
      "Svenska Röda Korset bildades 1865 och är en ideell förening. Butikerna ägs inte av en central kedja utan av lokalföreningarna, och personalen är volontärer. I årsberättelsen för 2025 anges 5 572 volontärer i butiksarbetet.",
    ],
    pengar: [
      "Pengarna från butikerna går till Röda Korsets hjälparbete, både i Sverige och utomlands. Förbundet särredovisar inte butikernas resultat. Det som redovisas är att lokalföreningarna – genom insamling och second hand tillsammans – svarade för 30 procent av förbundets intäkter, som 2025 var 1 198 miljoner kronor.",
      "För hela organisationen uppger Röda Korset fördelningen 48 procent internationellt arbete, 37 procent arbete i Sverige, 11 procent insamlingskostnad och 4 procent administration.",
    ],
    tar: "Kläder och textil som är hela och rena, glas och porslin, elektriska prylar som fungerar, böcker, sport- och fritidsutrustning samt mindre möbler.",
    tarInte: "Bilbarnstolar, cykelhjälmar och flytvästar, vitvaror, tv-apparater och skärmar av äldre typ, uppslagsverk, VHS-kassetter, farligt avfall och saker gjorda av hotade arter.",
    hamtning: "En del butiker kan hämta större gåvor. Det avgörs av varje lokalförening, så kontakta butiken.",
    inlamning: "Gåvor lämnas i butiken när den har öppet. Ring gärna innan om det gäller möbler.",
    kallor: [
      { namn: "Röda Korset: Second hand", url: "https://www.rodakorset.se/second-hand/", datum: "2026-12-03" },
      { namn: "Röda Korset: Skänk till second hand", url: "https://www.rodakorset.se/second-hand/skank-till-second-hand/", datum: "2026-11-27" },
      { namn: "Röda Korset: Årsberättelse 2025", url: "https://www.rodakorset.se/siteassets/bilder/om-oss/seminarier/260428_rk_ab_2025_webb2.pdf", datum: "2026-11-27" },
      { namn: "Röda Korset: butikssök", url: "https://www.rodakorset.se/second-hand/butiker/", datum: "2026-11-19" },
    ],
  },
  {
    nyckel: "Erikshjälpen Second Hand",
    slug: "erikshjalpen",
    namn: "Erikshjälpen",
    gen: "Erikshjälpens",
    fullNamn: "Erikshjälpen Second Hand",
    egenSida: true,
    titel: (n) => `Erikshjälpen second hand: ${n} butiker och öppettider`,
    h1: "Erikshjälpen Second Hand – butik för butik",
    anger: "ett femtiotal butiker i Sverige och Norge",
    lead: "Erikshjälpens butiker säljer möbler, husgeråd och kläder till förmån för barns rättigheter. Den som vill skänka något stort kan boka gratis hämtning hos butiken på orten. Här står varje butik med adress och de tider som Erikshjälpen själv anger, ordnade län för län.",
    vem: [
      "Bakom namnet finns två juridiska personer. Insamlingsstiftelsen Erikshjälpen (organisationsnummer 827500-4789) arbetar för barns rättigheter, och den ideella föreningen Erikshjälpen Second Hand (827501-1131) driver butikerna med egen styrelse och egen chef. Föreningens uppdrag är att lämna så stort överskott som möjligt till stiftelsen.",
      "I butikerna arbetar tre grupper: anställda, praktikanter och volontärer. Organisationen fyllde 80 år 2026.",
    ],
    pengar: [
      "Överskottet går till Erikshjälpens arbete för barns rättigheter, och 2025 kom 28 procent av stiftelsens finansiering från second hand. Av intäkterna det året gick 86,2 procent till insatser, 7,0 procent till insamling och 5,1 procent till administration. Pengarna räckte till 84 projekt, med långsiktigt arbete i 16 länder.",
      "Alla butiker är inte helägda. Där Erikshjälpen driver butiken ihop med en lokal förening eller församling delas överskottet mellan Erikshjälpens projekt och partnerns. Skylten visar sällan vilken modell som gäller – personalen kan svara.",
    ],
    siffror: {
      rubrik: "Butiksföreningen 2023–2025",
      kolumner: ["", "2023", "2024", "2025"],
      rader: [
        ["Omsättning", "506 mnkr", "475 mnkr", "497 mnkr"],
        ["Överskott", "75,1 mnkr", "84,3 mnkr", "105,7 mnkr"],
        ["Anställda i oktober", "604", "603", "604"],
        ["Volontärer i oktober", "1 990", "1 946", "1 961"],
      ],
      not: "Praktikanter i oktober 2025: 1 565. Mellan 2024 och 2025 växte överskottet med 25 procent och omsättningen med 5 procent (vår beräkning ur rapportens tal).",
      kalla: "Erikshjälpen Second Hand: Människor, miljö och barnrätt 2025",
    },
    tar: "Möbler, husgeråd, kläder och skor, böcker, elektronik, leksaker, sportsaker och hemtextil – allt helt, rent och möjligt att sälja. Sortera gärna gåvorna i påsar eller lådor per sort.",
    tarInte: "Bilbarnstolar, hjälmar, flytvästar, vitvaror, tv-apparater av äldre typ, lysrör, skrivare, pianon, uppslagsverk, mjuka plastleksaker tillverkade före 2013 och farligt avfall. Någon enstaka butik kan göra undantag.",
    hamtning: "Hämtningen är gratis och bokas direkt med butiken på orten. Någon måste vara hemma när bilen kommer.",
    inlamning: null,
    kallor: [
      { namn: "Erikshjälpen: Om Erikshjälpen", url: "https://erikshjalpen.se/om-erikshjalpen/", datum: "2026-12-03" },
      { namn: "Erikshjälpen: Om Erikshjälpen Second Hand", url: "https://erikshjalpen.se/om-erikshjalpen-second-hand/", datum: "2026-12-03" },
      { namn: "Erikshjälpen Second Hand: Människor, miljö och barnrätt 2025 (pdf)", url: "https://erikshjalpen.se/app/uploads/2026/05/ESH-Manniskor-miljo-och-barnratt-2025.pdf", datum: "2026-11-27" },
      { namn: "Erikshjälpen: Hit går pengarna", url: "https://erikshjalpen.se/transparens/hit-gar-pengarna/", datum: "2026-11-30" },
      { namn: "Erikshjälpen: Vårt överskottsuppdrag", url: "https://erikshjalpen.se/om-erikshjalpen-second-hand/vart-overskottsuppdrag/", datum: "2026-11-30" },
      { namn: "Erikshjälpen: Skänk till second hand", url: "https://erikshjalpen.se/vara-butiker/skank-till-second-hand/", datum: "2026-11-27" },
      { namn: "Erikshjälpen: butikslistan", url: "https://erikshjalpen.se/butiker/", datum: "2026-11-19" },
    ],
  },
  {
    nyckel: "PMU Second Hand",
    slug: "pmu",
    namn: "PMU",
    gen: "PMU:s",
    fullNamn: "PMU Second Hand",
    egenSida: true,
    titel: (n) => `PMU second hand: öppettider för ${n} butiker`,
    h1: "PMU Second Hand – öppettider och gåvor",
    anger: "57 butiker runt om i landet",
    lead: "De flesta av PMU:s butiker drivs ihop med pingstförsamlingen på orten, och volontärerna gör en stor del av jobbet. Det märks på tiderna: många butiker har öppet bara några dagar i veckan, och en del anger särskilda tider för jämna eller udda veckor. Butikens egen formulering står därför med under varje tidtabell.",
    vem: [
      "Förkortningen står för Pingstmissionens Utvecklingssamarbete. Organisationen bildades 1965 och hör till Pingst – fria församlingar i samverkan.",
    ],
    pengar: [
      "PMU skriver att överskottet går till bistånd som organisationen kvalitetssäkrar, och till sociala projekt på de orter där butikerna ligger.",
    ],
    tar: "Saker som är hela och rena, till exempel möbler, elektronik, böcker och media.",
    tarInte: "Bilbarnstolar, hjälmar, flytvästar, tv-apparater och skärmar av äldre typ, uppslagsverk, VHS-band, pianon, vävstolar, kontorsmöbler och plastleksaker som är mer än tio år gamla.",
    hamtning: "Vid större mängder, till exempel ett dödsbo, hämtar de flesta butiker utan kostnad.",
    inlamning: "Lämna gåvan när butiken är öppen. PMU ber uttryckligen att ingen ställer saker utanför dörren.",
    kallor: [
      { namn: "PMU: Second hand", url: "https://pmu.se/secondhand/", datum: "2026-12-03" },
      { namn: "PMU: Om oss", url: "https://pmu.se/om-oss/", datum: "2026-11-27" },
      { namn: "PMU: Gåvomottagning", url: "https://pmu.se/secondhand/gavomottagning/", datum: "2026-11-27" },
      { namn: "PMU: Hitta butik", url: "https://pmu.se/hitta-butik/", datum: "2026-11-19" },
    ],
  },
  {
    nyckel: "Stadsmissionen",
    slug: "stadsmissionen",
    namn: "Stadsmissionen",
    gen: "stadsmissionernas",
    fullNamn: "Stadsmissionernas second hand",
    egenSida: true,
    titel: (n) => `Stadsmissionen second hand: ${n} butiker, öppettider`,
    h1: "Stadsmissionernas second hand-butiker",
    anger: "26 butiker för Stockholms Stadsmission; de andra stadsmissionerna uppger inget samlat antal",
    lead: "Stadsmissionen är inte en kedja. Butikerna drivs av flera självständiga stadsmissioner – i Stockholm, Göteborg, Skåne, Uppsala, Kalmar och Västerås – och var och en har egna regler för vad den tar emot. Längre ned står vilken stadsmission som driver varje butik, så att du vet vilka regler som gäller.",
    vem: [
      "Stockholms Stadsmission grundades 1853 och står fri från stat, kommun och kyrka. Butikerna är också arbetsplatser för arbetsträning åt personer som står långt från arbetsmarknaden. Till verksamheten hör varumärket Remake Sthlm, som funnits sedan 2002, och outletbutiker i Kungens Kurva, Hallunda och Västerhaninge.",
      "Göteborgs Stadsmission har butiker i Göteborg, Borås och Alingsås.",
    ],
    pengar: [
      "Varje stadsmission använder överskottet i sitt eget sociala arbete på orten. Stockholms Stadsmissions sociala företag – butikerna, nätbutiken, Remake och Matmissionen – omsatte 276,9 miljoner kronor 2025, jämfört med 275,3 miljoner 2024. Samma år hade organisationen 501 volontärer.",
      "Hos Göteborgs Stadsmission kan textil som inte säljs sys om till nya produkter eller delas ut i den sociala verksamheten.",
    ],
    regler: [
      {
        namn: "Stockholms Stadsmission",
        tar: "Kläder, prylar och mindre möbler i alla butiker. Större möbler lämnas på återvinningscentralerna Lövsta, Roslagstull, Vantör och Salmunge. Allt sorteras sedan på lagret i Västerhaninge.",
        tarInte: "Sängar, madrasser och sänggavlar, soffor, garderober, möbler av spånskiva, vitvaror, äldre tv-apparater, bilbarnstolar och annan skyddsutrustning, barometrar och termometrar samt plastleksaker äldre än tio år.",
        hamtning: null,
        kalla: { namn: "Stockholms Stadsmission: Skänk kläder och prylar", url: "https://www.stadsmissionen.se/ge-stod/skank-klader-och-prylar", datum: "2026-11-27" },
      },
      {
        namn: "Göteborgs Stadsmission",
        tar: "Kläder och prylar i butikerna och på insamlingscentralen på Korpralsgatan 2. Möbler tas emot i Alingsås och på Alelyckan, men bara hela – inte isärtagna.",
        tarInte: "Stora soffor, hörnsoffor och bäddsoffor, begagnade madrasser, vitvaror, äldre tv-apparater, skrivare, kontorsmöbler, pianon och solarier.",
        hamtning: "Bara för större mängder, och då via insamlingscentralen.",
        kalla: { namn: "Göteborgs Stadsmission: Att skänka", url: "https://www.stadsmissionen.org/second-hand/att-skanka/", datum: "2026-11-27" },
      },
    ],
    kallor: [
      { namn: "Stockholms Stadsmission: Second hand", url: "https://www.stadsmissionen.se/second-hand", datum: "2026-12-03" },
      { namn: "Stockholms Stadsmission: Årsredovisning 2025 (pdf)", url: "https://www.stadsmissionen.se/sites/default/files/2026-06/AR_2025_260508_low%20res.pdf", datum: "2026-11-27" },
      { namn: "Göteborgs Stadsmission: Second hand", url: "https://www.stadsmissionen.org/second-hand/", datum: "2026-12-03" },
      { namn: "Stockholms Stadsmission: Hitta butik", url: "https://www.stadsmissionen.se/second-hand/hitta-butik", datum: "2026-11-19" },
    ],
  },
  {
    nyckel: "Myrorna",
    slug: "myrorna",
    namn: "Myrorna",
    gen: "Myrornas",
    fullNamn: "Myrorna",
    egenSida: true,
    titel: (n) => `Myrorna: öppettider och adresser för ${n} butiker`,
    h1: "Myrorna – butikerna, tiderna och möblerna",
    anger: "32 butiker i Sverige",
    lead: "Myrorna har sålt begagnat sedan 1896, och butikerna ligger i de större städerna. Alla butiker tar inte emot möbler. Myrornas egen butikslista anger det för varje butik, och vi visar uppgiften vid varje adress nedan.",
    vem: [
      "Frälsningsarmén äger Myrorna. Kedjan har omkring 450 anställda med kollektivavtal och tar inte emot statliga bidrag.",
      "Allt som skänks sorteras på tre stora anläggningar: i Stockholm, Göteborg och Norrköping. Enligt Myrorna kommer det i snitt in 30 ton textil och inredning per dag.",
    ],
    pengar: [
      "Hela överskottet går till Frälsningsarméns sociala arbete i Sverige. År 2025 var det 16 miljoner kronor. Därtill lade kunderna knappt 450 000 kronor i kassornas gåvoinsamling.",
    ],
    tar: "Kläder, skor och väskor som är hela och rena, leksaker, glas och porslin, elprylar, dödsbon och – i de butiker som har plats – möbler.",
    tarInte: "Äldre tv-apparater, uppslagsverk, stora mängder böcker, pianon och bildäck.",
    hamtning: "Myrornabilen hämtar gratis efter bokning, hos både privatpersoner och företag. Även dödsbon hämtas.",
    inlamning: "Det finns över 300 platser att lämna på: butikerna, insamlingsboxar och vissa återvinningscentraler. Kläder kan också skickas med posten genom tjänsten Skänk & skicka, där Myrorna står för frakten.",
    kallor: [
      { namn: "Myrorna: Om Myrorna", url: "https://www.myrorna.se/om-myrorna/", datum: "2026-12-03" },
      { namn: "Myrorna: Lämna in", url: "https://www.myrorna.se/lamna-in/", datum: "2026-12-03" },
      { namn: "Myrorna: Hållbarhetsrapport 2025 (pdf)", url: "https://www.myrorna.se/app/uploads/hallbarhetsrapport-2025.pdf", datum: "2026-11-27" },
      { namn: "Myrorna: butikslistan", url: "https://www.myrorna.se/butiker/", datum: "2026-11-19" },
    ],
  },
  {
    nyckel: "Hela Människan",
    slug: "hela-manniskan",
    namn: "Hela Människan",
    fullNamn: "Hela Människans second hand",
    egenSida: false,
    anger: "15 butiker",
    lead: "Hela Människan är kyrkornas gemensamma sociala arbete. Tolv kyrkor och kyrkliga organisationer står som huvudmän, och verksamheten finns på 45 orter. Vad butikerna säljer går till det sociala arbetet på samma ort.",
    kallor: [
      { namn: "Hela Människan: Second hand", url: "https://helamanniskan.se/second-hand/", datum: "2026-11-27" },
      { namn: "Hela Människan: Om oss", url: "https://helamanniskan.se/om-oss/", datum: "2026-11-27" },
    ],
  },
  {
    nyckel: "Emmaus",
    slug: "emmaus",
    namn: "Artikel2, Björkåfrihet och Emmaus",
    fullNamn: "Emmaus-föreningarna",
    egenSida: false,
    anger: "Artikel2 uppger 6 butiker och Björkåfrihet 3 egna",
    lead: "Emmaus är en rörelse, inte en kedja. De två största svenska föreningarna har bytt namn: Emmaus Stockholm heter Artikel2 sedan 2023 och Emmaus Björkå heter Björkåfrihet sedan 2019. Artikel2 lägger överskottet på utvecklingsprojekt, främst utomlands. Björkåfrihet stöder solidaritetsprojekt, bland annat för asylrätt och mot rasism.",
    regler: [
      {
        namn: "Artikel2",
        tar: "Kläder, textil, husgeråd, småelektronik som fungerar, tavlor och mattor. Möbler bara i butiken i Kista Galleria.",
        tarInte: "Studentlitteratur, uppslagsverk och textil som är fuktig eller möglig.",
        hamtning: null,
        kalla: { namn: "Artikel2: Vad du kan skänka", url: "https://artikel2.se/skank/vad-du-kan-skanka/", datum: "2026-11-27" },
      },
      {
        namn: "Björkåfrihet",
        tar: "Kläder, textil och prylar, som lämnas på insamlingsplatser och i boxar och sorteras i Göteborg.",
        tarInte: "Madrasser, sänggavlar och stora möbler, vitvaror, äldre tv-apparater, bilbarnstolar, flytvästar, routrar, skrivare, batterier, uppslagsverk, däck och byggmaterial.",
        hamtning: "Föreningen hämtar inte.",
        kalla: { namn: "Björkåfrihet: Vad vi ej tar emot", url: "https://bjorkafrihet.se/vad-vi-ej-tar-emot/", datum: "2026-11-27" },
      },
    ],
    kallor: [
      { namn: "Artikel2: Om oss", url: "https://artikel2.se/om-oss/", datum: "2026-11-27" },
      { namn: "Björkåfrihet: Vår historia", url: "https://bjorkafrihet.se/var-historia/", datum: "2026-11-27" },
    ],
  },
  {
    nyckel: "Lindra Second Hand",
    slug: "lindra",
    namn: "Lindra",
    fullNamn: "Lindra Second Hand",
    egenSida: false,
    anger: "10–12 butiker",
    lead: "Lindra är en ideell förening vars butiker samlar pengar till Human Bridge – en stiftelse som tar emot begagnad sjukvårdsutrustning, rustar upp den och skickar den till sjukhus i andra länder.",
    kallor: [{ namn: "Lindra: Om Lindra Second Hand", url: "https://lindra.se/om-lindra-second-hand/", datum: "2026-11-27" }],
  },
];

export const KEDJA = Object.fromEntries(KEDJOR.map((k) => [k.nyckel, k]));

// Var butikslistorna hämtas (fältet `kalla` i butikens källor). Namnen visas vid varje butik.
export const KALLNAMN = {
  rodakorset: "Röda Korsets butikssök",
  erikshjalpen: "Erikshjälpens butikslista",
  myrorna: "Myrornas butikslista",
  pmu: "PMU:s butikslista",
  stadsmissionen: "stadsmissionens webbplats",
  helamanniskan: "Hela Människans butikslista",
  humanbridge: "Lindras butikslista",
  emmaus: "föreningens webbplats",
  osm: "OpenStreetMap",
};
