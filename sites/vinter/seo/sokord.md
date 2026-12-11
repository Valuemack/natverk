# Sökord för snödjupet.se (2026-12-09)

Underlag: Googles sökordsplanerare via `nischranking.csv`/`klusterranking.csv` i projektroten (volymer per månad, toppmånad),
`Sokordsplaneraren/sokord-runda2.txt`, och Googles autocomplete hämtat 2026-12-09 (1 anrop/s, egen User-Agent,
ingen robots.txt-spärr på suggestqueries.google.com). Råsvar sparade här:
- `autocomplete-2026-12-09.json` – "snödjup", "snödjup a–ö", "snö idag/nu", "snökarta", "vit jul", "första snön", "när kommer snön",
  "skidspår a–z", "elljusspår", "längdskidspår", "skidbackar", "snörapport", "snöläge" m.fl. (68 frågor, 697 unika förslag)
- `autocomplete-orter-2026-12-09.json` – "snödjup <namn>" för alla 290 kommuner, alla stationsnamn/orter och 60 skidorter (700 frågor)

Autocomplete visar att en fråga *finns*, inte hur stor den är. Volymer finns bara för huvudorden.

## Volymer (sökordsplaneraren, svenska, per månad)
| Sökord | Volym | Kommentar |
|---|---:|---|
| skidspår | 14 800 | kluster "Träning ute"; säsong dec–feb |
| snödjup | 8 100 | toppmånad jan 2026 |
| elljusspår | 1 600 | toppmånad dec 2025 |
| skidbackar | 480 | |
| längdskidspår | 320 | |
| snödjup idag, snödjup stockholm | finns i planerarens lista, volym saknas i underlaget | |

## Sökintentioner ur autocomplete → sidor
| Intention (exempel ur förslagen) | Sida |
|---|---|
| snödjup, snödjup idag, snödjup just nu, snödjup sverige idag, snö idag, snö nu, snöläget idag, snömängd idag | `/` startsidan (verktyg "Snö nära dig", läget i morse, karta, topplista, län) |
| snödjup sverige karta idag, snödjupskarta, snökarta sverige idag, snödjup karta smhi | `/` (snökartan ligger på startsidan) |
| snödjup smhi, snödjup smhi idag, snödjup mätstationer, snödjup observationer | `/matstationer/` |
| vit jul, vit jul 2026, blir det vit jul (i år), var blir det vit jul, chans för vit jul, snö julafton, snö jul stockholm | `/vit-jul/` |
| när kommer snön (2026/i år/till skåne/till malmö/till helsingborg/till luleå/till kiruna), första snön 2026, första snön i skåne, första snön i sverige | `/forsta-snon/` |
| snödjup rekord sverige, snödjup kopparåsen 1926, snödjup max | `/snodjupsrekord/` |
| snödjup skidorter sverige, snödjup svenska skidorter, snödjup skidorter, snörapport sverige, snöläget sälen/åre, snödjup lindvallen/branäs/vemdalen … idag | `/skidorter/` + ortssidor där station finns |
| skidspår, skidspår nära mig, skidspår sverige, skidspår karta, elljusspår, längdskidspår, längdspår nära mig | `/skidspar/` + verktyget (närmaste namngivna spår) |
| snödjup dalarna, jämtland, norrbotten, västerbotten, härjedalen, uppsala län, snö i skåne, skidbackar dalarna/värmland/jämtland/skåne | `/lan/<län>/` |
| snödjup + ort (se nedan), hur mycket snö är det i sälen/skellefteå/östersund/luleå/stockholm/umeå | `/<ort>/` om station finns inom 20 km, annars raden i länets kommuntabell |

## Sökningar som inte får egna sidor
- Utländska orter och länder (st anton, chamonix, alperna, norge, finland, japan …): utanför ämnet, ingen data.
- Prognoser ("snö prognos", "snöprognos sverige", "hur mycket snö kommer det i vinter"): vi har ingen prognosdata och hittar inte på.
- Webbkameror, "snödjup yr", "windy snödjup": andra tjänsters produkter.
- Skidspår + enskild ort med spårstatus ("skidspår uppsala status", "skidspår se app"): status finns bara hos kommuner/klubbar. Spåren
  visas som avsnitt på ortssidan/länssidan, inte som egna sidor (64 av 100 gamla spårsidor hade under 300 ord).
- Orter med efterfrågan men utan SMHI-station inom 20 km (lista nedan genereras av `scripts/11-platser.mjs` i `data/platser.json`).

## Orter som styrde strukturen
Regel (skript `scripts/11-platser.mjs`): förslaget "snödjup <ort>" (med eller utan "idag/nu/smhi") finns i autocomplete **och**
en SMHI-station med aktuell mätning och minst fem fullständiga vintrar ligger högst 20 km bort. Orter med samma närmaste station
samlas på en sida (t.ex. Funäsdalen, Tänndalen och Bruksvallarna på Ljusnedals station; Vemdalen, Björnrike och Vemdalsskalet).

### Orter med egen sida (136 sidor, genererat 2026-12-09)
| Sida | Station | Efterfrågade orter som mäts här (km till stationen) |
|---|---|---|
| /alingsas/ | Alingsås | Alingsås (4,1) |
| /alvesta/ | Moheda | Alvesta (11,9) |
| /arvika/ | Sölje | Arvika (16,6) |
| /askersund/ | Sörbytorp | Askersund (17,4) |
| /avesta/ | Avesta | Avesta (0,9), Norberg (16,1), Hedemora (18,4) |
| /bengtsfors/ | Bengtsfors | Bengtsfors (1,2) |
| /bjursas/ | Bjursås | Bjursås (0,9) |
| /bollnas/ | Kilafors | Bollnäs (14,2) |
| /borlange/ | Borlänge | Borlänge (1), Romme (11,9) |
| /boras/ | Borås | Borås (4,4) |
| /branas/ | Kindsjön | Branäs (12,9) |
| /bracke/ | Mälgåsen | Bräcke (12) |
| /brosarp/ | Brösarp | Brösarp (0,7) |
| /bygdsiljum/ | Bygdsiljum | Bygdsiljum (2,2) |
| /bastad/ | Laholm | Båstad (9,8), Vallåsen (14,5) |
| /ekero/ | Norsborg 2 | Ekerö (4,4), Huddinge (10,5), Solna (16,9), Stockholm (17,6), Järfälla (18,8), Flottsbro (5,4) |
| /eksjo/ | Prästkulla | Eksjö (6,3) |
| /enkoping/ | Enköping | Enköping (0,9) |
| /falkenberg/ | Eftra | Falkenberg (10,7) |
| /falkoping/ | Falköping-Valtorp | Falköping (8,7) |
| /falun/ | Falun-Lugnet | Falun (1,9) |
| /finspang/ | Finspång | Finspång (0,7) |
| /fjallsjonas/ | Fjällsjönäs | Fjällsjönäs (0) |
| /frostviken/ | Frostviken | Frostviken (0) |
| /gislaved/ | Reftele | Gislaved (15,2) |
| /gotland/ | Visby | Gotland (1,6), Visby (1,6) |
| /goteborg/ | Askim | Göteborg (8,8), Mölndal (4,5) |
| /habo/ | Källebäcken | Habo (6,1), Mullsjö (13,9) |
| /hammaro/ | Hammarö | Hammarö (4) |
| /haninge/ | Dalarö | Haninge (17,3), Tyresö (13,1) |
| /hattsjobacken/ | Hattsjöbäcken | Hattsjöbäcken (0) |
| /hemavan/ | Mosekälla | Hemavan (9,1), Tärnaby (10,4) |
| /herrljunga/ | Herrljunga | Herrljunga (1,5) |
| /hestra/ | Hestra | Hestra (3,2) |
| /hudiksvall/ | Hudiksvall | Hudiksvall (1,9) |
| /harnosand/ | Härnösand | Härnösand (1) |
| /hassleholm/ | Norra Ströö | Hässleholm (15,9) |
| /hoglekardalen/ | Höglekardalen | Höglekardalen (0), Gräftåvallen (13,4) |
| /horby/ | Knopparp | Hörby (14,5) |
| /jackvik/ | Jäckvik | Jäckvik (0) |
| /jarpen/ | Mörsil | Järpen (9,7) |
| /jonkoping/ | Jönköping | Jönköping (2,8) |
| /kalix/ | Kalix | Kalix (3,6) |
| /kalmar/ | Kalmar | Kalmar (5,4) |
| /karesuando/ | Karesuando | Karesuando (1,2) |
| /karlshamn/ | Karlshamn | Karlshamn (1,6) |
| /karlskrona/ | Lyckeby | Karlskrona (9,6) |
| /karlstad/ | Karlstad-Skåre | Karlstad (7,5), Kil (9,7) |
| /katrineholm/ | Vingåker | Katrineholm (13,2) |
| /katterjakk/ | Katterjåkk | Katterjåkk (0,1), Riksgränsen (2,3) |
| /kiruna/ | Jukkasjärvi | Kiruna (11,4), Jukkasjärvi (1,2) |
| /kittelfjall/ | Kittelfjäll | Kittelfjäll (0,2) |
| /knivsta/ | Vassunda | Knivsta (3,9) |
| /kristianstad/ | Kristianstad | Kristianstad (1,2) |
| /kristinehamn/ | Kristinehamn | Kristinehamn (0,7) |
| /kungsbacka/ | Onsala | Kungsbacka (13,3) |
| /kungsberget/ | Kungsberget | Kungsberget (0), Ockelbo (19,5) |
| /kungalv/ | Kärna | Kungälv (10,8) |
| /kvikkjokk/ | Kvikkjokk-Årrenjarka | Kvikkjokk (14,9) |
| /landskrona/ | Landskrona | Landskrona (1,3) |
| /leksand/ | Leksand-Björkberg | Leksand (5,8), Rättvik (12,9) |
| /lerum/ | Härryda | Lerum (9,5) |
| /lidkoping/ | Kilagården | Lidköping (17,3) |
| /lindesberg/ | Spannarboda | Lindesberg (15,4) |
| /linkoping/ | Linköping-Malmslätt | Linköping (6,1) |
| /ljusnedal/ | Ljusnedal | Ljusnedal (0), Funäsdalen (3,1), Bruksvallarna (13,1), Tänndalen (13,7) |
| /los/ | Los | Los (1,8) |
| /lulea/ | Luleå-Kallax Flygplats | Luleå (4,6) |
| /lund/ | Lund | Lund (2,3), Malmö (17,2) |
| /lysekil/ | Lysekil | Lysekil (1) |
| /lovanger/ | Lövånger | Lövånger (4,5) |
| /malung/ | Malungsfors | Malung (10,5) |
| /mala/ | Malå | Malå (0,6) |
| /mariestad/ | Mariestad | Mariestad (0,4) |
| /monsteras/ | Mönsterås | Mönsterås (3,9) |
| /nora/ | Ön | Nora (15,5) |
| /norrkoping/ | Norrköping-SMHI | Norrköping (2,7) |
| /norrtalje/ | Norrveda | Norrtälje (15,8) |
| /nybro/ | Nybro-Älmeberg | Nybro (5,7) |
| /nykoping/ | Nyköping | Nyköping (2,4) |
| /nynashamn/ | Nynäshamn | Nynäshamn (1,4) |
| /nassjo/ | Malmbäck | Nässjö (12,3) |
| /orsa/ | Orsa | Orsa (1,3), Mora (14,3) |
| /osby/ | Bjärnum | Osby (18,5) |
| /oskarshamn/ | Oskarshamn | Oskarshamn (2) |
| /oxelosund/ | Oxelösund | Oxelösund (1,2) |
| /pitea/ | Piteå | Piteå (5,7) |
| /robertsfors/ | Rickleå | Robertsfors (9,5) |
| /ronneby/ | Ronneby-Bredåkra | Ronneby (6,4) |
| /sandviken/ | Gästrike-Hammarby | Sandviken (12,4) |
| /sjobo/ | Sjöbo | Sjöbo (1,6) |
| /skara/ | Skara | Skara (2,5) |
| /skovde/ | Skövde | Skövde (0,6) |
| /smedjebacken/ | Söderbärke | Smedjebacken (12,2) |
| /solleftea/ | Multrå | Sollefteå (7,7) |
| /storlien/ | Storlien-Storvallen | Storlien (3,9) |
| /strangnas/ | Ytterselö | Strängnäs (14,4) |
| /stromstad/ | Rossö | Strömstad (9,8) |
| /stromsund/ | Strömsund-Edet | Strömsund (13,8) |
| /sveg/ | Sveg-Eggarna | Sveg (4) |
| /salen/ | Sälen | Sälen (2,6), Lindvallen (5,6), Högfjället (8,2), Kläppen (13,2), Tandådalen (14,9), Hundfjället (17,2) |
| /sarna/ | Särna | Särna (2,1) |
| /soderhamn/ | Söderala | Söderhamn (5,9) |
| /soderkoping/ | Gustorp | Söderköping (12,8) |
| /sodertalje/ | Södertälje | Södertälje (2) |
| /tidaholm/ | Djursätra | Tidaholm (17,5) |
| /tranemo/ | Sjötofta | Tranemo (11,7), Svenljunga (16,6) |
| /tranas/ | Nobynäs | Tranås (17,4) |
| /trelleborg/ | Trelleborg | Trelleborg (1,8), Svedala (16,7) |
| /trosa/ | Vagnhärad | Trosa (7) |
| /tarendo/ | Tärendö | Tärendö (1,3) |
| /uddevalla/ | Uddevalla | Uddevalla (2,1) |
| /uppsala/ | Uppsala | Uppsala (1,3) |
| /valfjallet/ | Koppom | Valfjället (14,8) |
| /vallentuna/ | Vallentuna | Vallentuna (1,6), Täby (9,2), Upplands Väsby (9,2), Sollentuna (12,3), Lidingö (17,4), Vaxholm (19,1) |
| /vansbro/ | Dala-Järna | Vansbro (9) |
| /vara/ | Vedum | Vara (12,9) |
| /varberg/ | Veddige | Varberg (17,8) |
| /vemdalen/ | Hedeviken | Vemdalen (10,5), Björnrike (14,8), Vemdalsskalet (17) |
| /vetlanda/ | Nävelsjö | Vetlanda (12,3) |
| /vimmerby/ | Södra Vi | Vimmerby (10,6) |
| /valadalen/ | Vallbo | Vålådalen (4,6), Trillevallen (12,1) |
| /vargarda/ | Vårgårda | Vårgårda (2,8) |
| /vannas/ | Vännäs | Vännäs (3,4) |
| /varnamo/ | Åminne | Värnamo (8,7) |
| /vasteras/ | Västerås | Västerås (3,4) |
| /ahus/ | Åhus | Åhus (2,3) |
| /amal/ | Krakstad | Åmål (16,6) |
| /ange/ | Ånge-Parteboda | Ånge (5,5) |
| /asarna/ | Åsarna | Åsarna (1,8), Klövsjö (16,7) |
| /alvsbyn/ | Brännberg | Älvsbyn (17,6) |
| /angelholm/ | Munka-Ljungby | Ängelholm (8,6) |
| /orebro/ | Örebro | Örebro (3), Kumla (15,9) |
| /ostersund/ | Norderön | Östersund (13,7), Krokom (18,8) |
| /overkalix/ | Rödupp | Överkalix (14,7) |
| /overtornea/ | Övertorneå | Övertorneå (1,8) |

### Efterfrågade orter utan station inom 20 km (76) – avsnitt på länssidan, ingen egen sida
Åre (26 km till Digernäset), Arvidsjaur (34 km till Moskosel), Abisko (28 km till Katterjåkk), Boden (20 km till Brännberg), Borgafjäll (51 km till Kittelfjäll), Duved (25 km till Digernäset), Dorotea (43 km till Lövberga), Eskilstuna (24 km till Hälleforsnäs), Gävle (33 km till Gästrike-Hammarby), Gällivare (31 km till Sadjem), Hassela (23 km till Ulvsjön), Idre (31 km till Särna), Idre Himmelfjäll (32 km till Särna), Järvsö (23 km till Delsbo), Jokkmokk (39 km till Vuollerim), Lofsdalen (39 km till Hedeviken), Lycksele (53 km till Malkälen), Norsjö (31 km till Kalvträsk), Nordmaling (22 km till Nordanbäck), Pajala (33 km till Tärendö), Ramundberget (20 km till Ljusnedal), Ramsele (27 km till Näsåker), Stöten (25 km till Sälen), Skellefteå (21 km till Holmfors), Tierp (31 km till Östervåla), Umeå (25 km till Vännäs), Ulricehamn (22 km till Dalstorp), Växjö (20 km till Moheda), Ystad (25 km till Sjöbo), Åsele (25 km till Ytterrissjö), Älvdalen (34 km till Orsa), Örnsköldsvik (36 km till Hattsjöbäcken), Östhammar (34 km till Vällnora), Arboga (28 km till Spannarboda), Arjeplog (40 km till Svartberget), Hallstahammar (21 km till Västerås), Halmstad (22 km till Laholm), Haparanda (43 km till Kalix), Heby (22 km till Högsbo), Helsingborg (22 km till Landskrona), Höganäs (28 km till Munka-Ljungby), Högsby (23 km till Fagerhult), Karlsborg (29 km till Fägre), Karlskoga (24 km till Kristinehamn), Kramfors (22 km till Nora-Östanö), Köping (29 km till Spannarboda), Ljungby (29 km till Pjätteryd), Ljusdal (24 km till Hennan), Ludvika (24 km till Söderbärke), Motala (24 km till Godegård), Nacka (22 km till Norsborg 2), Olofström (22 km till Karlshamn), Sala (26 km till Brovallen), Simrishamn (24 km till Brösarp), Sorsele (30 km till Gargnäs), Storuman (21 km till Blaiken), Sundsvall (30 km till Indal), Sunne (45 km till Sölje), Surahammar (25 km till Västerås), Säffle (25 km till Krakstad), Säter (24 km till Borlänge), Sölvesborg (22 km till Karlshamn), Timrå (22 km till Indal), Tomelilla (20 km till Sjöbo), Torsby (22 km till Östmark), Trollhättan (21 km till Trökörna), Vilhelmina (31 km till Ulvoberg), Vindeln (21 km till Malkälen), Vänersborg (23 km till Uddevalla), Västervik (28 km till Ankarsrum), Åre Björnen (26 km till Vallbo), Älvkarleby (48 km till Gästrike-Hammarby), Vemhån (22 km till Hedeviken), Björkliden (21 km till Katterjåkk), Järvsöbacken (24 km till Delsbo), Kåbdalis (39 km till Moskosel)
