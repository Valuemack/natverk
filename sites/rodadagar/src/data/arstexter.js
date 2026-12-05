// Handskrivna iakttagelser per år. Varje påstående är kontrollerat mot almanacka.js
// (test/almanacka.test.js låser de siffror som nämns här). Nytt år = ny text, ingen mall.
export const ARSTEXTER = {
  2026: {
    titel: "Röda dagar 2026 – almanacka med klämdagar och veckor",
    beskrivning: "Alla röda dagar 2026 i ett årsuppslag: 7 på vardagar, 3 klämdagar, 251 arbetsdagar och 53 veckor. Jul och nyår 2026 på torsdagar.",
    ingress: "2026 har tretton röda dagar enligt helgdagslagen, och <strong>sju av dem infaller på en vardag</strong>. Midsommarafton, julafton och nyårsafton ligger också alla tre på vardagar. Den som är ledig både röda dagar och aftnar har <strong>251 arbetsdagar</strong> under året.",
    fall: [
      "Sex av årets röda dagar hamnar på lördag eller söndag. Fyra av dem gör det varje år: påskdagen och pingstdagen är alltid söndagar, midsommardagen och alla helgons dag alltid lördagar. Det som gör 2026 lite snålare är att både nationaldagen den 6 juni och annandag jul den 26 december blir lördagar.",
      "Ingen röd dag flyttas när den krockar med en helg. Helgdagslagen anger datum eller veckodag och inget annat, så en lördag som också är nationaldag ger ingen extra ledig måndag.",
    ],
    perioder: [
      ["Januari", "Året började med två klämdagar samma vecka: fredag 2 januari efter nyårsdagen på torsdagen, och måndag 5 januari före trettondedag jul på tisdagen. Med fyra semesterdagar runt trettondagen gick det att vara ledig 3–11 januari."],
      ["Påsk och maj", "Påskhelgen låg 3–6 april i vecka 14 och 15. Första maj var en fredag och gav en helg på tre dagar. Kristi himmelsfärdsdag kom torsdag 14 maj, och fredagen 15 maj blev klämdag. Med den och tre dagar före Kristi himmelsfärd gick det att få nio lediga dagar, 9–17 maj, för fyra semesterdagar."],
      ["Sommar", "Midsommarafton inföll fredag 19 juni, det tidigaste datum som är möjligt. Hela midsommarhelgen låg därför i vecka 25."],
      ["Jul och nyår", "Julafton och nyårsafton är torsdagar. Juldagen blir fredag, så julen ger fyra dagar i följd (24–27 december) och nyåret lika många (31 december–3 januari). Mellandagarna 28–30 december är tre arbetsdagar. Den som tar dem lediga är ledig elva dagar i sträck, från julafton till och med söndag 3 januari 2027."],
    ],
    arbete: "Juli har flest arbetsdagar, 23 stycken, eftersom ingen helgdag ligger där. Maj har minst, 19, när både första maj och Kristi himmelsfärdsdag tar en vardag var. Räknat med åtta timmar per dag blir det 2 008 arbetstimmar på hela året.",
    flagg: "2026 är valår. Riksdagsvalet hölls söndag 13 september, och valdagen är allmän flaggdag enligt förordningen om flaggdagar. Veterandagen 29 maj föll på en fredag.",
    veckor: "2026 har 53 veckor enligt ISO 8601, eftersom året började på en torsdag. Vecka 53 sträcker sig från måndag 28 december 2026 till söndag 3 januari 2027, så nyårsafton och nyårsdagen hamnar i samma vecka.",
  },
  2027: {
    titel: "Röda dagar 2027 – almanacka med klämdagar och veckor",
    beskrivning: "Röda dagar 2027: bara 5 på vardagar, en enda klämdag (7 maj), 253 arbetsdagar. Tidig påsk 28 mars och jul på fredag–söndag.",
    ingress: "2027 är ett snålt år för den som räknar lediga vardagar. <strong>Bara fem av tretton röda dagar infaller måndag–fredag</strong>: nyårsdagen, trettondedag jul, långfredagen, annandag påsk och Kristi himmelsfärdsdag. Alla tre aftnarna blir fredagar. Det ger <strong>253 arbetsdagar</strong>, två fler än 2026.",
    fall: [
      "Åtta röda dagar landar på en helg. Utöver de fyra som alltid gör det är det första maj (lördag), nationaldagen (söndag), juldagen (lördag) och annandag jul (söndag).",
      "Året har därmed bara en klämdag, fredag 7 maj. Den som vill ha långledigt måste i stället bygga med semesterdagar runt påsk och jul, där varje uttagen dag ger mest.",
    ],
    perioder: [
      ["Januari", "Nyårsdagen är en fredag och trettondedag jul en onsdag. Två semesterdagar, torsdag 7 och fredag 8 januari, ger fem lediga dagar från trettondagen till söndag 10 januari."],
      ["Påsk och maj", "Påsken kommer tidigt: långfredagen är 26 mars, påskdagen 28 mars och annandag påsk 29 mars. Kristi himmelsfärdsdag följer alltid 39 dagar efter påskdagen och blir därför också tidig, torsdag 6 maj, med årets enda klämdag dagen efter."],
      ["Sommar och höst", "Midsommarafton är fredag 25 juni och midsommardagen 26 juni, det sista datum lagens intervall tillåter. Alla helgons dag hamnar på 6 november, också sista möjliga dag, och sammanfaller med Gustav Adolfsdagen."],
      ["Jul och nyår", "Julafton och nyårsafton är fredagar, juldagen och annandag jul lördag och söndag. Julhelgen blir bara tre dagar, 24–26 december, och nyårsdagen 2028 är en lördag. Mellandagarna 27–30 december är fyra hela arbetsdagar; tar du dem lediga blir det tio dagar i rad, 24 december–2 januari."],
    ],
    arbete: "Januari har minst arbetsdagar, 19, eftersom både nyårsdagen och trettondedag jul ligger på vardagar. April, juli, augusti, september och november har 22 vardera. Med åtta timmar per dag blir året 2 024 arbetstimmar.",
    flagg: "Inget allmänt val hålls 2027. Nästa riksdagsval är 2030 och nästa val till Europaparlamentet 2029. Veterandagen 29 maj är en lördag och FN-dagen 24 oktober en söndag.",
    veckor: "2027 har 52 veckor. Fredag 1 januari 2027 tillhör fortfarande vecka 53 av 2026, och vecka 1 börjar måndag 4 januari.",
  },
  2028: {
    titel: "Röda dagar 2028 – almanacka med klämdagar och veckor",
    beskrivning: "Röda dagar 2028: 8 på vardagar, 3 klämdagar, 251 arbetsdagar i skottåret. Pingst och nationaldag ger klämdag 5 juni. Julafton på söndag.",
    ingress: "2028 är ett skottår med 366 dagar och ett generöst år: <strong>åtta av tretton röda dagar ligger på vardagar</strong>. Julafton och nyårsafton blir söndagar, så bara midsommarafton tar en vardag av de tre aftnarna. Det ger <strong>251 arbetsdagar</strong>.",
    fall: [
      "På helg hamnar nyårsdagen (lördag) och de fyra som alltid gör det. Första maj blir en måndag, nationaldagen en tisdag och både juldagen och annandag jul vardagar, måndag och tisdag.",
      "Tre klämdagar ger var sin långhelg på fyra dagar för en semesterdag: fredag 7 januari, fredag 26 maj och måndag 5 juni.",
    ],
    perioder: [
      ["Januari", "Trettondedag jul är en torsdag, och fredag 7 januari blir klämdag. En semesterdag ger ledigt 6–9 januari."],
      ["Påsk och maj", "Påsken infaller 14–17 april. Första maj är måndagen två veckor efter annandag påsk. Den som tar de nio arbetsdagarna emellan blir ledig 18 dagar i sträck, från långfredagen 14 april till och med 1 maj."],
      ["Pingst och nationaldag", "Pingstdagen 4 juni är en söndag och nationaldagen 6 juni en tisdag. Måndag 5 juni hamnar mellan två röda dagar, och en semesterdag ger fyra lediga dagar, 3–6 juni. Kristi himmelsfärdsdag 25 maj ger klämdag fredag 26 maj, bara en dryg vecka tidigare."],
      ["Jul och nyår", "Julafton är en söndag, så lördagen före inleder fyra lediga dagar i rad, 23–26 december, när juldagen och annandag jul blir måndag och tisdag. Mellandagarna 27–29 december är tre arbetsdagar, nyårsafton en söndag och nyårsdagen 2029 en måndag. Tre semesterdagar räcker för tio lediga dagar, 23 december–1 januari."],
    ],
    arbete: "April har bara 18 arbetsdagar, eftersom både långfredagen och annandag påsk ligger där. Mars och augusti har flest, 23 vardera. Skottdagen 29 februari är en tisdag och en vanlig arbetsdag. Med åtta timmar per dag blir året 2 008 arbetstimmar.",
    flagg: "Inget allmänt val hålls 2028. Veterandagen 29 maj blir en måndag, och drottningens födelsedag 23 december en lördag.",
    veckor: "2028 har 52 veckor. Lördag 1 januari 2028 hör till vecka 52 av 2027, och vecka 1 börjar måndag 3 januari.",
  },
};
