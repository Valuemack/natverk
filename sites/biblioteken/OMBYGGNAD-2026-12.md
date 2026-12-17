# Ombyggnad biblioteken.nu, december 2026

Gjord 17 december 2026 i en sidosession efter rasett 13–14 december och ägarbesluten samma dag: tidningsdesign,
avsändaren "Christofer från biblioteken.nu", AdSense bort och 301-sammanslagning av tunna sidor (omgång 2
godkänd av ägaren 17 dec, "Ja, slå ihop"). Inget är committat eller pushat; huvudsessionen bygger och pushar.
Bara filer under `sites/biblioteken/` är ändrade.

## Siffror före och efter

| Mått | Före (live, bygget 11 dec) | Efter |
|---|---|---|
| Byggda sidor | – | 412 |
| Indexerbara sidor | 898 | 409 |
| Median ord (sidspärren) | 401 | 1 472 (kvalitet.mjs) |
| Median ord kommunsidor / enhetssidor / länssidor | 486 / 327 / – | 1 380 / 1 369 / 1 791 |
| Median egna ord (huvudsessionens diag-metod: unika prosameningar) | 17 | 872 |
| Sidor under 150 egna ord | 774 | 0 |
| Mallandel (diag-metod) | 0,21 | 0,11 |
| Sidor med brott i sidspärren | 783 | 0 |
| kvalitet.mjs --andel 0.03 | – | 0 mallmeningar, 0 titel-/H1-/CTA-/källfel |
| 301-sammanslagningar | 3 | 494 (alla ankare finns, inga byggs, ingen i sitemap, inga interna länkar dit) |

Sidspärren efter: startsidan 2 009 ord; 294 sidor på en nivå (kommunsidor, /om/, /guider/, /stadsbibliotek/ m.fl.),
alla över 1 000 ord; 114 sidor på två nivåer (20 länssidor, guider, statistiksidan och de enhetssidor som har
egen fördjupning), alla över 1 000 ord.

**Gotlands länssida:** `/lan/gotland/` (521 ord) slogs ihop med `/gotland/` via 301 (huvudsessionens beslut 17 dec).
Gotlands län har en enda kommun, så allt belagt om länet står redan på kommunsidan. Ingen sida ligger under golvet.

## Vad som ändrats

1. **AdSense bort**: `adsense` ur `src/site.js`, `src/pages/ads.txt.js` raderad, alla annonsytor borta
   (`KatalogLanMedDjup.astro` raderad). Om-sidan nämner inga annonser.
2. **Avsändare**: `ansvarig: "Christofer"` i `src/site.js`. Rutan `components/tidning/Avsandare.astro`
   ("Christofer från biblioteken.nu", källor, senast kontrollerat 17 december 2026, rättelser, kontakt) på start-,
   kommun-, enhets-, läns-, guide-, statistik- och om-sidan. Ny `/om/` med redaktionell policy, måttens betydelse
   enligt KB, rangordning och jämförelser, aktualitet, rättelselistan i siffror, källor och kontakt. Inget om
   personen utöver förnamnet. (Guidemallen i `packages/core/src/Guide.astro` skriver fortfarande "Av redaktionen
   på biblioteken.nu" i bylinen; core rörs inte härifrån.)
3. **Tidningsdesign** (förlaga `design-forslag/biblioteken-ronneby.html`), komponenter i `src/components/tidning/`:
   rubrikyta med öppet-nu, nyckeltalskort mot riket med plats i landet och länet, ett kort per bibliotek med
   särdrag (kortet har bibliotekets namn som rubrik och id=slug som ankare), veckobild med meröppet, jämförelse med
   länets kommuner där läsaren byter mått, löptext och "Läs vidare". Uppbyggnaden skiljer sig mellan sidtyperna.
   - Titel, H1, meta och svar räknas som förut (`src/lib/sidhuvud.js`). Av de 301 skyddade sidor som finns kvar har
     300 exakt samma titel; Blekinge län går från "alla 26" till "alla 25" eftersom dubbletten Hallaryd tagits bort.
   - Löptexten (`src/lib/prosa-kommun.js`, `src/lib/prosa-lan.js`) byggs ur KB:s statistik Bibliotek 2025, KB:s
     databas, SCB-tätorter och OSM-hållplatser. Varje mening består av satsdelar med flera formuleringar som väljs
     per kommun/bibliotek; ingen meningsbyggnad står på mer än 3 % av sidorna.
   - **Kommunsidor**: besök, lån, aktiva låntagare, kostnad per invånare, besök och lån, avgifter, barnlån,
     program, biblioteksnätet, öppettid för biblioteket med längst öppettid enligt KB, meröppet, bestånd och
     omsättning, e-lån, fjärrlån, plats i länet med kommunerna närmast över och under, grannkommunerna, ett stycke
     per bibliotek, och nytt: kommunen mot de 20 kommuner som ligger närmast i folkmängd (sju mått, tabell).
   - **Länssidor**: länet mot riket och övriga län (nytt: länen närmast över och under per mått), spridningen mellan
     kommunerna, två stycken per kommun (antal bibliotek, besök, timmar, kostnad; lån, e-lån, program, aktiva
     låntagare och barnlån med plats i länet), biblioteksnätet med meröppet räknat ur KB, topp tio i öppettimmar.
   - **Enhetssidor** (de 88 som finns kvar har egen fördjupning eller över 1 000 ord): öppettider, läget, närmaste bibliotek, orter utan
     eget bibliotek, "När X har stängt" som löptext. KB-stycket om kommunen upprepas inte längre här.
   - FAQPage borttagen på kommun-, enhets- och länssidor (ingen ny FAQPage). Ingen noindex. Ordet "AI" förekommer inte.
4. **Nya och utbyggda sidor**: `/statistik/flitigaste-bibliotekskommuner-2025/` (topplistor ur KB 2025, metod),
   `/guider/bibliotekssamarbeten/` (18 samarbeten enligt KB:s databas), `/guider/` utbyggd med KB-siffror per guide
   och en länstabell, `/om/` utbyggd med metod.
5. **Datakonflikter**: nytt skript `scripts/datakonflikter.mjs` jämför KB:s databas (efter rättelser, utan
   dubbletter) med OSM och fördjupningarna. Kör `node scripts/datakonflikter.mjs [--mening] [--json fil]` i
   `sites/biblioteken`. Rättelser i `src/data/rattelser.json` (163 → 249 poster), var och en med källa och grund.
6. **Sammanslagning**: 494 sidor har 301 till sitt kort på kommunsidan, i två omgångar (logg nedan).
   Omgång 1: 96 oskyddade enhetssidor utan klick och utan fördjupning, plus 3 äldre rader. Omgång 2: 394 skyddade
   enhetssidor under 1 000 ord utan egen fördjupning, efter ägarens godkännande 17 dec. Ingen enhetssida under
   1 000 ord hade egen fördjupning, så undantaget för sidor med egen belagd fakta blev aldrig aktuellt.
   Kort för bibliotek utan kända veckotider säger "Öppettider: se webbplatsen" eller "ring biblioteket".
   Omgång 2 ligger i `src/data/sammanslagningar-skyddade.json` (`"aktiv": true`) och läses av
   `src/lib/sammanslagning.js`; sätts flaggan till false byggs sidorna igen.

## Granskning

Första granskningen (17 dec natt) underkände bygget. Rättat efter den:
- KB:s fält `timmar_huvud`, `dagar_huvud` och `meroppet_huvud` gäller "biblioteket med längst öppettid", inte
  huvudbiblioteket; all text och startsidan säger nu så. Medianen (timmar) står inte längre efter öppetdagar.
- Böjningar (ett bemannat/obemannat, integrerat med en skola), dubbla huvudsatser i meröppet-meningen, "och plats",
  "det räcker till", bibliotek kallat kommun, "av de fyra" med fel antal, "nära dubbelt" bara vid 1,8–2,2 gånger,
  fjärrlån "i balans" bara inom 15 %, "plats X av Y" bland bibliotek med kända tider, "i Stockholms län".
- Länssidornas meröppet räknas nu ur KB (samma källa som kommunsidorna och startsidan).
- Tolkningar utan belägg borttagna (lån per besök, "räknarna vid entréerna", "toppen domineras av små kommuner")
  och fasta bisatser utan uppgifter.
- Kvoten på länssidorna syftar på toppkommunen.
- Om-sidan säger bara att Christofer är avsändare.
Andra granskningen (17 dec eftermiddag) godkände alla siffror men underkände formuleringar. Rättat:
- Öppettiden: mittenkommunens median står direkt efter timmarna, meröppna timmar sist ("varav N meröppna"),
  inga dubbla parenteser.
- Länssidorna använder hela länsnamnet ("Uppsala län") i text, rubriker och tabellrad, så länet förväxlas inte
  med kommunen.
- "plats X av de N kommuner i länet som har uppgiften" i stället för "bland länets N kommuner".
- Jämnstora-avsnittet: inga värderingar ("det bästa måttet", "rättvisare"); gruppens gränser är de andra
  kommunerna, så Stockholm är inte sin egen gräns.
- Länssidornas kvoter är neutrala ("1,5 gånger så mycket hos X som hos Y"), inget "till X:s fördel".
- Meröppet: KB:s kommunuppgift och katalogens bibliotek skiljs åt ("i vår katalog har N meröppet").
- /om/: meröppna timmar ingår i KB:s öppettid; grannkommunerna är "upp till tre".
- "besök per invånare" i stället för "gick till biblioteket N gånger var", "aktiva låntagare" i stället för
  "aktivt lånekort".
- Grammatik: "hamnar högst av 21" (inte "på högst"), genitiv utan extra s (Vännäs, Hagfors), "leder i",
  "kronor per invånare" utan dubbelt kr, "en andel aktiva låntagare på N procent", semikolon i jämförelserna,
  syftningen i kostnad per besök, grannlistan på enhetssidor, Gotlands länssida utan "1 kommuner".
- KB-värden som ser extrema ut (Stenungsund och Vara aktiva låntagare, Nybro och Götene e-lån, 0 fjärrutlån i
  Vingåker och Håbo) står som KB redovisar dem; de bör kontrolleras mot KB vid nästa årsuppdatering.
Tredje granskningen (17 dec kväll) godkände siffror, regler och alla 394 sammanslagningar men hittade sakfel. Rättat:
- "plats X av de N kommuner som redovisat uppgiften" i stället för "bland Sveriges N kommuner".
- Överlappande tidsintervall samma dag ("09:00-19:00,09:00-12:00") slås ihop i `src/site.js` innan timmarna räknas
  (Järfälla bibliotek 54 timmar, inte 69; Kristianstads stadsbibliotek på fredagar).
- Bibliotekslabbet: OSM-koordinaten låg i Husby; koordinaten är borträttad och läget visas inte (rattelser.json).
- Medborgarplatsens bibliotek är dubblett av Tranströmerbiblioteket (namnbyte 2014) och visas inte längre.
- Gröndals bibliotek: OSM-tiderna 10–21 alla dagar omfattade troligen meröppet; de visas inte, kortet hänvisar till
  biblioteket.stockholm.se.
- Startsidan säger inte längre att egen sida beror på adress och tider.
- Lån per besök och "lånade i genomsnitt N medier var" borta; kvar står "fysiska lån per aktiv låntagare".
- "kr kronor", "1 kommuner" och Gotlands metabeskrivning, genitiv ("Stockholms kommun", "Region Gotland"),
  "Det enda biblioteket", "Hela N timmar", "varav N meröppna" direkt efter timmarna, "båda integrerade",
  "under 50 m" i stället för "0 m", länsnamn i rubriken på kommunsidornas länsjämförelse.

Fjärde granskningen (17 dec kväll) bekräftade rättelserna ovan, siffrorna och alla 493 sammanslagningar. Rättat efter den:
- Lägesmeningen i "Biblioteken ett och ett" börjar alltid med bibliotekets namn och säger "SCB:s tätort", så den
  inte kan läsas som en uppgift om biblioteket i stycket före.
- Kristianstads stadsbibliotek: KB:s text saknade komma före "lördag", så lördagens 11–15 hamnade på fredagen.
  Rättat i rattelser.json: 48 timmar på 6 dagar, som KB:s statistik.
- Startsidan: "Varje bibliotek har ett kort på sin kommunsida" (inte "en egen sida").
- Kommunens benämning ur `src/lib/kommunnamn.js`: "Järfälla kommun", "Bjurholms kommun", "Falu kommun",
  "Region Gotland", "Stockholms stad".

Femte granskningen (17 dec kväll) bekräftade alla rättelser ovan, siffrorna, reglerna och alla 493 sammanslagningar.
Rättat efter den:
- "Kalmar kommun" och "Orust kommun" (undantag i kommunnamn.js).
- /guider/meroppet-bibliotek/: "154 av 1 121 bibliotek" (inte "av 88 med egen sida"), meröppet "står på
  bibliotekets kort", och KB:s mått beskrivs som biblioteket med längst öppettid, inte huvudbiblioteket.
- /oppet-idag/: "ett kort på sin kommunsida" (inte "en egen sida").
- /guider/: länstabellen räknar länets kommuner ur kommunlistan; Jönköpings län 12 av 13, summan 198.
- Meröppna bibliotek utan bemannad helgtid: "Bara meröppet lördag och söndag" och "på helgerna finns ingen bemannad
  tid" i stället för "stängt" (Bjurholm m.fl.).
- "med adresser på N postorter" i stället för "på N orter".
- "en dag av sju", "Plus en mindre tätort".
- Guidebylinen säger nu "Av Christofer från biblioteken.nu" (core-ändring från huvudsessionen 16:32).
- /guider/meroppet-bibliotek/ säger "bara på biblioteket med längst öppettid" även i stycket och tabellen.

**Femte granskningen godkände bygget efter rättelserna (17 dec kl 16.45).**

- Kvar att kontrollera mot biblioteken (inte ändrat): Kista biblioteks OSM-tider 10–20 alla dagar, Laholms bibliotek
  onsdag (KB anger 12–19 med begränsad service 10–12), Doroteas fjärrinlån per 1 000 invånare.
- Avvisat fynd: "Biblioteket Demo" i Danderyd är ingen testpost. KB:s databas anger "Ungdomsbiblioteket Demo",
  folk- och skolbibliotek, Mörbyhöjden 24, med telefonnummer; den står kvar.

## Rättade datakonflikter

Kallinge (Tivolivägen 1), Ronneby stadsbibliotek (inte meröppet) och Listerby (meröppet) var rättade före
sessionen. Förslaget i `design-forslag/biblioteken-ronneby.html` säger att Ronneby stadsbibliotek har meröppet –
det stämmer inte och står inte på den byggda sidan.

Meröppet satt till ja (67): Bergshamra bibliotek; Södra Sandby bibliotek (alla dagar 7–22); Lambohovs bibliotek; Alingsås bibliotek (mån–tors 6–22, fre–sön 6–18); Sollebrunns bibliotek; Ingareds bibliotek; Slöinge bibliotek (alla dagar 10–22); Vessigebro bibliotek (alla dagar 10–22); Ullareds bibliotek (alla dagar 10–22); Ätrans bibliotek (alla dagar 10–22); Smålandsstenars bibliotek (alla dagar 7–22); Anderstorps bibliotek (alla dagar 7–22); Reftele bibliotek (alla dagar 7–22); Hestra bibliotek (alla dagar 7–22); Askims bibliotek; Eriksbergs bibliotek; Guldhedens bibliotek; Kyrkbyns Bibliotek; Torslanda bibliotek; Ramvik bibliotek; Viksjö bibliotek; Kallhälls bibliotek; Biblioteket i Bas Barkarby; Norrahammars bibliotek; Tenhults bibliotek; Ödestugu bibliotek; Molkoms bibliotek; Skåre bibliotek; Vålbergs bibliotek; Våxnäs bibliotek; Väse bibliotek; Katrineholms bibliotek; Sköldinge bibliotek (alla dagar 8–20); Glumslövs bibliotek (alla dagar 7–22); Vens bibliotek; Ljungsbros bibliotek; Sturefors bibliotek; Linero bibliotek (alla dagar 7–22); Stångby bibliotek (alla dagar 7–22); Veberöds bibliotek (alla dagar 7–22); Klostergårdens bibliotek; Masten 2; Lindome Bibliotek (alla dagar 7–22); Bjästa bibliotek; Björna bibliotek; Bredbyns bibliotek; Husums bibliotek; Sjöbo bibliotek (alla dagar 8–22); Blentarps bibliotek (alla dagar 8–22); Lövestads bibliotek (alla dagar 8–22); Vollsjö bibliotek (alla dagar 8–22); Hölö bibliotek; Gröndals bibliotek; Gubbängens bibliotek; Norra Djurgårdsstadens bibliotek; Sköndals bibliotek; Spånga bibliotek; Telefonplans bibliotek; Svedala bibliotek; Svedala folkbibliotek, Bara bibliotek; Klågerups bibliotek; Biblioteket i Strand; Biblioteket i Trollbäcken; Djurö bibliotek (alla dagar 7–21); Hemmesta bibliotek; Ingelstads bibliotek; Lammhults bibliotek.

Meröppet satt till nej (30): Karlstads stadsbibliotek; Umeå stadsbibliotek; Gislaveds bibliotek; Högsbo bibliotek; Bergsjöns bibliotek; Kronoparkens bibliotek; Högdalens bibliotek; Vällingby bibliotek; Farsta bibliotek; Brommaplans bibliotek; Nyköpings stadsbibliotek; Angereds Bibliotek; Lundby bibliotek; Majornas bibliotek; Jönköpings stadsbibliotek; Ekholmens bibliotek; Berga bibliotek; Örnsköldsviks bibliotek Arkenbiblioteket; Årsta bibliotek; Fruängens bibliotek; Hornstulls bibliotek; Östermalms bibliotek; Tranströmerbiblioteket; Kungsholmens bibliotek; Älvsjö bibliotek; Bagarmossens bibliotek; Skärholmens bibliotek; Tyresö kommunbibliotek; Värmdö bibliotek; Växjö stadsbibliotek.

Övrigt:
- Malmö stadsbibliotek (Malmö): telefon 040-660 85 03
- Hällaryds bibliotek (Karlshamn): adress Elisbergsvägen 9
- Skogås bibliotek (Huddinge): telefon 08-535 348 80
- Hallaryd bibliotek (Karlshamn): dubblett av Hällaryds bibliotek, visas en gång

Kvar utan rättelse (loggat, inte ändrat):
- Huddinge bibliotek och Flemingsbergs bibliotek: fördjupningen säger emot sig själv om meröppet; KB:s uppgift står kvar.
- 38 adresser där OSM anger annat husnummer eller annan ingång än KB (till exempel Karlstads stadsbibliotek,
  Helsingborgs stadsbibliotek, Östersunds bibliotek). KB:s adress står kvar tills kommunens egen uppgift
  är kontrollerad. Hela listan: `node scripts/datakonflikter.mjs`.
- Övriga träffar (adresser och telefon i fördjupningar) gäller andra byggnader eller andra bibliotek än sidans.


## Sammanslagningar (494)

Alla rader står i `src/data/sammanslagningar.json` och `src/data/sammanslagningar-skyddade.json` (från-URL och
mål-ankare). Varje 301 landar på bibliotekets kort på kommunsidan, med namn som rubrik, adress och öppettider
eller hänvisning till bibliotekets webbplats eller telefon.

- Omgång 1: 99 sidor (96 oskyddade enhetssidor utan fördjupning plus 3 äldre rader), 0 klick sammanlagt
  under 28 dagar före 13 december.
- Omgång 2: 394 skyddade enhetssidor under 1 000 ord, 748 klick sammanlagt under samma 28 dagar.
- Gotlands länssida `/lan/gotland/` → `/gotland/` (länet har en kommun). Länslistor och brödsmulor
  länkar direkt till `/gotland/`.

Loggen per URL med klick ligger utanför repot i `sites/biblioteken/seo/` (checkas inte in).
