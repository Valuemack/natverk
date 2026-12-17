# vårdcentralen.nu – ombyggnad december 2026

Sidosession 17 dec 2026 på uppdrag av huvudsessionen. Inget är committat eller pushat, och ingen gren är bytt.
Alla ändringar ligger under `sites/vardcentralen/`. Lokala ändringar i `data/*` är bara en datauppdatering och ska
inte committas.

## Varför

Sajten föll ur Google den 14 dec 2026, och hela sajten är nedgraderad. Hypotesen är massproducerat mallinnehåll som
speglar 1177. Ägaren beslutade den 17 dec om full ombyggnad:
- tidningslook med djupare och unik text
- avsändaren är bara "Christofer från vårdcentralen.nu"
- tunna sidor slås ihop med 301

## Resultat i siffror

| | Före (dist 2026-12-17 morgon) | Efter |
|---|---|---|
| Byggda sidor | 901 (900 bedömda) | 418 (416 indexerbara) |
| Median ord per sida (sidsparr) | 1 173 | 1 627 |
| – kommunsidor | 1 295 | 1 671 |
| – enhetssidor | 1 137 (590 st) | 1 367 (105 st) |
| Sidor under golvet 1 000 ord | 143 | 0 |
| Median bytestest (andel eget mot närmaste syskon) | 0,55 | 0,57 |
| Median textlikhet mot syskon | 0,14 | 0,09 |
| sidsparr, sidor med brott | 175* | **0** |
| kvalitet, median ord | 1 375 | 1 847 |
| kvalitet, sidor < 1 500 ord | 661 | 66 |
| kvalitet, mallmeningar (> 5 % av sidorna) | 3 | **0** |
| kvalitet, dubbla titlar / H1 / CTA / källa | 0 | 0 |

\* Dagens `sidsparr.mjs` kördes på baslinjen. Med en tidigare version av spärren hade baslinjen 40 brott.

## Kontroller (senaste bygget)

- `npx astro build` lyckas och bygger 418 sidor.
- Bygget utan `data/raw` lyckas, och sidorna blir **byte för byte identiska** med bygget med rådata. Förutsättningen
  är de nya incheckade utdragen; se "Rådata" nedan.
- `node scripts/seo/sidsparr.mjs vardcentralen` ger 416 av 416 godkända och 0 brott.
- `node scripts/seo/kvalitet.mjs vardcentralen` ger 0 fel för mallmeningar, titlar, H1, CTA och källa.
  66 sidor ligger under målet 1 500 ord (golvet är 1 000).
- Skyddade sidor (`skyddade.json` och `topp-skyddade.json`, 43 st): titel, H1, meta-beskrivning, URL och svaret
  högst upp är oförändrade på alla 43.
- Ingen ny FAQPage, ingen noindex och inget "AI" i sidtexten.
- Granskare: se avsnittet Granskning.

## Vad som är gjort

### 1. Avsändare och om-sida
- `src/components/tidning/Avsandare.astro`:
  - bylinen "Av Christofer · från vårdcentralen.nu · Kontrollerad <datum>"
  - en avsändarruta med källor och datum, plus länkarna Metod, Rättelser och Fel på sidan?
- `site.js`: `ansvarig: "Christofer"`.
- Guiderna får bylinen från core (`Guide.astro` visar "Av {ansvarig} från" när `ansvarig` är satt, ändrat av
  huvudsessionen). Min tidigare efterbyggnadshook är borttagen, och `astro.config.mjs` är identisk med HEAD. Alla 17
  guider visar "Av Christofer från vårdcentralen.nu". Källraderna "sammanställt av redaktionen" säger nu
  "vårdcentralen.nu".
- `/om/` är omskriven med vem som skriver (bara förnamnet), redaktionell policy, sidtyper, metod, källor,
  rättelser och kontakt. Om- och metodtexten står bara här, inte på varje sida.

### 2. Egna mått per kommun och län
`src/lib/nyckeltal.js` räknar 8 mått per kommun, län och riket:
- vårdcentraler per 10 000 invånare
- andel privata
- andel helgöppna
- andel kvällsöppna
- BVC per 1 000 barn
- andel boende över en mil från närmaste vårdcentral
- avstånd till jour
- andel bedömda inom tre dagar

Källorna är 1177 Hitta vård, SCB 2024, Socialstyrelsen och Vårdbetyg. Allt läses ur incheckade filer.

### 3. Tidningsdesign, olika struktur per sidtyp
Komponenterna ligger i `src/components/tidning/`:
- **Nyckeltal**: antalet först, sedan de fyra kort där kommunen avviker mest från länet. Korten skiljer sig därför
  mellan kommuner.
- **LanJamfor**: läsaren väljer mått.
  - På kommunsidan ritas staplarna som SVG, med de 4 mest avvikande måtten i ett fönster på ±2 kommuner, och med länet
    och riket som referensstaplar.
  - Gotland, som är ett län med en enda kommun, jämförs med de andra länen.
- **Oppetbild**: veckoschema med öppettimmar per vecka.
- **Reportage** ("Vården i X"): löptext ur data som `src/lib/reportage.js` bygger.
  - Fördelningen är rättvis: sidan med minst text väljer först, så små kommuner inte förlorar formuleringarna till
    de stora.
  - Varje formulering står på högst 12 sidor.
  - Formuleringar som redan står på en annan sida i samma län väljs sist.
  - Uppgifter som bara säger "som länet" (vikt under 0,05) tas inte med.
- **Länssidor**:
  - avsnittet "Kommun för kommun" med 2–8 rader per kommun ur mätningar som avviker
  - de största vårdgivarna
  - BVC-text
  - jour, med akutsjukhuset när det ligger närmare än jouren
  - tre formuleringar per stycke, valda efter länets index
  - län med 30 eller färre vårdcentraler listar alla mottagningar
- **Enhetssidor**:
  - NPE-tabellen visar bara de områden där mottagningen avviker minst 3 poäng från riket, plus tillgängligheten
  - regionens listningsregler står kvar; Västra Götalands fyra meningar finns i två formuleringar, högst 8 sidor
    var
  - källorna anges med namn och datum
- **Kommunsidor**: hela listan "Jour i länet" visas bara när närmaste jour ligger över 30 km bort; annars finns en
  länk till länssidan.

### 4. Guider
- Ny guide: `/helgoppna-vardcentraler/`, med helgöppna vårdcentraler per län ur 1177-tiderna.
- `/guider/` visar varje guides egna H2-avsnitt som länkar, tillsammans med gruppingresser.
- Alla 16 guider har avsändaren.

### 5. Sammanslagningar (301)
- `src/data/sammanslagningar.json`: 485 nya rader (omgång 2026-12-17) plus 719 äldre, totalt 1 204. Varje rad pekar
  på `/<kommun>/#<mottagning>`, och mottagningen blir ett avsnitt med ankare på kommunsidan.
- Logg per rad med skäl: `sammanslagning-utford.csv` (485 rader).
- Behållna enhetssidor: 84, varav 26 med klick, 24 skyddade och 34 med minst 100 visningar 17 sep–16 dec. Tre korta
  sidor (varvet-malmo, hemlösa-göteborg, borrby-simrishamn) fick avsnittet "{kommun} runt omkring".
- `_redirects` har 1 900 rader, vilket är taket (`MAX_RADER` i `src/lib/sammanslagning.js`). Varianterna utan
  snedstreck fyller ut till taket.
- `seo-test.json` är orörd och identisk med HEAD. Uppföljningslistan för sammanslagningen ligger i
  `seo/uppfoljning-sammanslagning-2026-12-17.json` och är inget fryst test, eftersom ägaren inte har beslutat om
  något nytt test.

### 6. Rådata (CI)
- Nya incheckade utdrag, med samma mönster som `scripts/17-jour-utdrag.mjs`:
  - `scripts/18-kort-utdrag.mjs` skriver `src/data/kort-1177.json` och `src/data/npe-inbjudna.json`. Det första
    är 3,8 MB med 1 289 kort, alltså mottagningarna i `data/enheter.json`, och bara de fält sidorna använder. Det
    andra innehåller antalet tillfrågade i NPE.
  - **Utdraget är facit för vilka mottagningar som byggs**: `src/site.js` filtrerar katalogen på
    `kort-1177.json`. Vid en cachemiss i CI med HEAD:s äldre `enheter.json` byggs därför inga sidor för nedlagda
    mottagningar. Det är kontrollerat: HEAD-data utan rådata ger exakt samma sidlista (418) som det lokala bygget.
  - `run-all.mjs` kör skriptet efter 17.
  - `vag1.js` och `unik.js` läser utdragen i stället för `data/raw`.
- Tidigare tappade bygget utan rådata e-tjänsttabeller, telefonlinjer och "X av Y tillfrågade". Årjäng hamnade då
  under 1 000 ord. Nu är byggena identiska.

## Granskning

En oberoende granskare (subagent) läste riktiga sidor, faktakollade mot data och jämförde med baslinjen.

**Omgång 1: NOT APPROVED.** Detta rättades:
- Väntetidens förändringsmening kunde stå ensam eller före huvudmeningen. Nu står den direkt efter huvudmeningen och
  stryks annars. Jämförelsen gäller samma månad året innan; tidigare blev det elva månader.
- Jouravståndet i meta räknades från en annan punkt än korten. Nu räknas allt från den största tätorten.
- "Närmaste helgöppna" kunde peka 761 km bort. Nu nämns den bara inom sex mil, och längre bort står "ingen inom sex
  mil".
- Avståndsorden blev fel, till exempel "mer än sju mil" för 1 000 km och "tre mil eller mer" för 26 km. Intervallen
  är rättade.
- Länsraderna gav absoluta omdömen ("korta avstånd: 28,5 %"). Nu är de jämförande.
- Grammatikfel är rättade: stängd/stängda, "samtliga två", rangmeningen, "Bara inget annat län" och "på Gotland" i
  de nya rubrikerna.
- Lika stängningstider och kommuner med en enda vårdcentral får egna formuleringar.
- Jourkortet visar sjukhusakuten när den ligger mer än 5 km närmare än jouren (Gotland, Kiruna).
- 224 `<title>` per sida i öppettidsgrafiken är borttagna.
- /om/: antalen går nu ihop, och påståendena om "preliminär" och "varje natt" är korrigerade.
- Bylinen står på en rad: "Av Christofer från vårdcentralen.nu".

**Omgång 2: APPROVED.** Alla must-fix-punkter är verifierade på riktiga sidor:
- Meta och kort stämmer nu överens om jouravståndet på 99 av 99 jämförbara sidor (66 skilde sig före).
- Inga ensamma förändringsmeningar finns kvar.
- Ingen helgöppen mottagning nämns längre bort än sex mil.

Granskarens småfel från omgång 2 är också rättade: "Båda mottagningarna", en decimal för korta avstånd till
sjukhusakut, "på Gotland" i länssidans rubriker och "en kommun" i stället för "1 kommuner".

Granskaren bekräftade:
- Faktauppgifterna stämmer med data; minst 15 uppgifter kontrollerades.
- Alla skyddade sidor är orörda.
- Antalet FAQPage och noindex är oförändrat: 68 respektive 2 sidor.
- Inget "AI" i sidtexten.
- Alla 1 204 sammanslagningar har målsida med ankare och 301.
- Inga oskyddade läsningar av rådata.

Detta ändrades inte, eftersom det var så redan före ombyggnaden eller ligger utanför uppdraget:
- titel och meta "i Gotland" på /gotland/
- mallrubriker i äldre komponenter ("X i siffror" på 280 sidor, "Patienternas betyg i X")
- att 1177:s jourregister innehåller vanliga vårdcentraler

Det är kandidater för nästa omgång. Granskaren mätte också sju meningsformer i äldre komponenter (utanför
reportaget) som står på 18–20 sidor. Det är över 3 %-målet men under kvalitetsspärren (21). Baslinjen hade 248 sådana
former.

## Det som inte gick att lösa eller belägga

- **66 sidor ligger under målet 1 500 ord**, men alla ligger över golvet 1 000. Det gäller främst:
  - guider som distriktsskoterska, provtagning, ungdomsmottagning och influensavaccin (1 195–1 300 ord)
  - små kommuner med en eller två vårdcentraler
  - enhetssidor
  - de minsta länen

  Det finns inte mer belagd data att lägga till utan att fylla ut, så de får stå.
- **Skyddade sidor är inte kortare längre.** På de 35 skyddade enhetssidorna sammanfattas nu mottagningens egen
  enkäthistorik i ord: bästa och sämsta år för helhetsintryck och tillgänglighet, antalet svar, sista årets nivå mot
  landet och att enkäten byttes 2025. Där står också hur många av de 15 frågorna som ligger över eller under landet,
  och vilken fråga som är starkast och svagast. Allt kommer ur Vårdbetyg och NPE för just den mottagningen. Det finns
  3–4 formuleringar per mening, fördelade jämnt, så att ingen står på fler än 10 sidor.

  Ord före och efter. "Live" hämtades från xn--vrdcentralen-tcb.nu den 17 dec, "före" är morgonens bygge, och allt
  räknas som `_sida.mjs` räknar:

  | Sida | Live | Före | Nu |
  |---|---|---|---|
  | /goteborg/capio-vardcentral-angered-angered/ | 1 962 | 1 964 | 2 024 |
  | /goteborg/capio-vardcentral-axess-haga-annedal/ | 1 901 | 1 899 | 1 948 |
  | /goteborg/citysjukhuset-plus-7-vardcentral-goteborg/ | 1 173 | 1 208 | 1 225 |
  | /goteborg/narhalsan-gibraltargatan-vardcentral-goteborg/ | 1 856 | 1 856 | 1 906 |
  | /lerum/narhalsan-grabo-vardcentral-grabo/ | 1 874 | 1 871 | 1 886 |
  | /molndal/forsaker-vardcentral-och-bvc-molndal/ | 1 627 | 1 622 | 1 650 |
  | /uppsala/meliva-vardcentral-ekeby-uppsala/ | 1 522 | 1 526 | 1 617 |

  Ingen skyddad sida är tunnare än före. 13 icke skyddade sidor är det, med upprepad källtext som har tagits bort.
  Titel, H1, meta och svaret högst upp är oförändrade på alla 43 skyddade sidor.
- `onpage.mjs` ger 149 av 414 godkända. Bristerna gäller mest sökord som saknar egen rubrik enligt sökordskartan,
  och några skyddade sidor vars första mening inte får ändras. Det åtgärdades inte i den här omgången.
- **Bygge med HEAD:s `data/*` och utan rådata** (cachemiss): sidlistan blir identisk, och 415 av 416 sidor klarar
  sidsparr. /horby/ får då bytestest 0,39 mot Höör eftersom HEAD-datan är äldre. Med dagens data, och i CI med
  datasteget, är det 0 brott.

## Noter till huvudsessionen

- **`_redirects`**: taket 1 900 rader är nått. Nya sammanslagningar tränger ut varianterna utan snedstreck.
- **Filer att checka in**:
  - `src/components/tidning/*`
  - `src/lib/nyckeltal.js` och `src/lib/reportage.js`
  - `src/pages/helgoppna-vardcentraler.astro`
  - `scripts/17-jour-utdrag.mjs` och `scripts/18-kort-utdrag.mjs`
  - `src/data/jour-narakut.json`, `kort-1177.json` och `npe-inbjudna.json`
  - `sammanslagning-utford.csv` och `sammanslagning-forslag.csv`
  - alla ändrade filer under `src/`, `astro.config.mjs` och `scripts/run-all.mjs`

  Checka inte in `data/*` eller `seo/`. `seo/uppfoljning-sammanslagning-2026-12-17.json` ligger kvar lokalt;
  CI behöver den inte.
