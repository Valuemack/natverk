// Redaktionell text för stadsguiderna. Varje stad har sin egen text; alla tal kommer från registret vid bygget
// (objektet s, se pages/stader/[stad].astro). Ingen mening delas mellan städerna. En stad som når gränsen för
// stadsguide (urval.js) men saknar text här får bara de uträknade delarna – skriv en text innan den publiceras.
// Påståenden om "flest" o.d. kontrolleras i test/urval.test.js mot registret.
//
// s = { n, medTider, lordag, sondag, kvall, kedja(namn), org(namn), typ(namn), stadsdel(namn), fristaende, iKedja }

export const STADSTEXT = {
  Stockholm: {
    titel: (s) => `Second hand i Stockholm: ${s.n} butiker med öppettider`,
    h1: "Second hand i Stockholm",
    lead: (s) => `Ingen kommun har fler second hand-butiker i registret än Stockholm – ${s.n} stycken, från Myrorna och Stadsmissionen till vintagebutiker och antikvariat. Här står alla med adress och veckans tider, och för ${s.medTider} av dem vet vi exakt när de har öppet.`,
    text: (s) => [
      `Stockholms Stadsmission och Myrorna har ${s.org("Stockholms Stadsmission")} respektive ${s.kedja("Myrorna")} butiker i kommunen och står för en stor del av utbudet för den som vill att köpet ska gå till välgörenhet. Artikel2, som tidigare hette Emmaus Stockholm, har ${s.org("Artikel2 (f.d. Emmaus Stockholm)")} butiker här och Röda Korset ${s.kedja("Röda Korset")}.`,
      `Söndagen är ingen dålig dag för second hand i Stockholm: ${s.sondag} av butikerna med kända tider har öppet då. Den som letar efter böcker har ${s.typ("antikvariat")} antikvariat att välja bland, och Södermalm är enligt kartdatans stadsdelsnamn den del av staden där flest butiker ligger (${s.stadsdel("Södermalm")}).`,
    ],
  },
  "Göteborg": {
    titel: (s) => `Second hand i Göteborg: alla ${s.n} butiker och tider`,
    h1: "Second hand i Göteborg",
    lead: (s) => `Göteborg har ${s.n} second hand-butiker, Kupan och antikvariat i registret. Göteborgs Stadsmission driver fler av dem än någon annan organisation, och kring Backaplan på Hisingen ligger flera butiker nära varandra. Nedan står alla med adress och tider.`,
    text: (s) => [
      `Göteborgs Stadsmission har ${s.org("Göteborgs Stadsmission")} butiker i kommunen. Myrorna och Erikshjälpen har ${s.kedja("Myrorna")} respektive ${s.kedja("Erikshjälpen Second Hand")}, och Björkåfrihet – den förening som förr hette Emmaus Björkå – har ${s.org("Björkåfrihet (f.d. Emmaus Björkå)")}. Lindra, vars överskott går till Human Bridge, har ${s.kedja("Lindra Second Hand")} butiker här.`,
      `Kartdatans stadsdelsnamn visar att Backaplan har ${s.stadsdel("Backaplan")} butiker, Masthugget och Majorna ${s.stadsdel("Masthugget")} respektive ${s.stadsdel("Majorna")}. Av butikerna med kända tider har ${s.sondag} öppet på söndagar och ${s.kvall} efter klockan 18 någon vardag.`,
    ],
  },
  "Malmö": {
    titel: (s) => `Second hand i Malmö: ${s.n} butiker, adresser och tider`,
    h1: "Second hand i Malmö",
    lead: (s) => `${s.stadsdel("Gamla staden")} av Malmös ${s.n} second hand-butiker i registret ligger i Gamla staden, innanför kanalerna. Resten är utspridda från Limhamn till Rosengård. För ${s.medTider} av butikerna finns kända öppettider, och de står i tabellerna nedan.`,
    text: (s) => [
      `Myrorna har ${s.kedja("Myrorna")} butiker i Malmö och Skåne Stadsmission ${s.org("Skåne Stadsmission")}. Erikshjälpen, Röda Korset och Björkåfrihet har var sin.`,
      `På söndagar har ${s.sondag} butiker öppet. Fristående butiker utan koppling till någon av organisationerna är fler än kedjornas: ${s.fristaende} mot ${s.iKedja}, och bland dem finns ${s.typ("antikvariat")} antikvariat.`,
    ],
  },
  Uppsala: {
    titel: (s) => `Second hand i Uppsala: ${s.n} butiker med öppettider`,
    h1: "Second hand i Uppsala",
    lead: (s) => `Flest second hand-butiker i Uppsala ligger i handelsområdet Boländerna och i centrum. Registret har ${s.n} butiker i kommunen, och Uppsala Stadsmission driver flera av dem.`,
    text: (s) => [
      `Boländerna har ${s.stadsdel("Boländerna")} butiker enligt kartdatans stadsdelsnamn och centrum ${s.stadsdel("Centrum")}. Uppsala Stadsmission har ${s.org("Uppsala Stadsmission")} butiker, bland annat i Gottsunda och Gränbystaden. Erikshjälpen, Myrorna och Röda Korset har en butik var.`,
      `Söndagsöppet är ovanligare än i Stockholm och Göteborg: ${s.sondag} av ${s.medTider} butiker med kända tider. Lördagen är säkrare – då har ${s.lordag} öppet.`,
    ],
  },
  "Linköping": {
    titel: (s) => `Second hand i Linköping: ${s.n} butiker och öppettider`,
    h1: "Second hand i Linköping",
    lead: (s) => `Mer än hälften av Linköpings second hand-butiker ligger i innerstaden eller i handelsområdet Tornby. Registret har ${s.n} butiker i kommunen, och ${s.typ("återbruk")} av dem är återbruksbutiker.`,
    text: (s) => [
      `Innerstaden och Tornby har ${s.stadsdel("Innerstaden")} respektive ${s.stadsdel("Tornby")} butiker enligt kartdatans stadsdelsnamn. Myrorna har butik på båda ställena. Röda Korset har ${s.kedja("Röda Korset")} butiker i kommunen, och Erikshjälpen och Stadsmissionen en var.`,
      `Av de ${s.medTider} butikerna med kända tider har ${s.lordag} öppet på lördagar och ${s.sondag} på söndagar.`,
    ],
  },
};
