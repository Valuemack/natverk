# Sökdata – vindskydden.se

Insamlat 2026-12-09. Rådata: `autocomplete-2026-12-09.json` (sökförslag per kandidat), `autocomplete-bred-2026-12-09.txt`
(breda förslag), `efterfragan.json` (strikt urval som styr vilka sidor som byggs).

## Källor och metod
- **Googles sökordsplanerare** (`Hemsidor möjligheter/sokordsdata-2026-11-19.csv`, `klusterranking.csv`):
  `vindskydd` 18 100 sök/mån (konkurrens "Hög" i annonsverktyget, toppbud 10,32 kr), `eldningsförbud` 4 400/mån
  (kraftigt säsongsberoende, −97 % senaste 3 mån). Klustret friluft: rastplats 49 500, naturreservat 22 200,
  grillplats 18 100, vindskydd 18 100. Inga volymer per ort finns i planeraren för vindskydd.
- **Google autocomplete** (suggestqueries, hl=sv, gl=se, vanlig klient utan falsk user agent, ~1 anrop/s).
  Ett förslag betyder att frågan ställs i Sverige, men säger inget om volym. Används som bevis på efterfrågan per ort/led.
- **Search Console**: sajten är inte live, så det finns ingen GSC-data ännu.

## Styrande sökord (sidtyp ← sökord)
| Sidtyp | Sökord med belägg | Sida |
|---|---|---|
| Startsida + kartverktyg | vindskydd (18 100/mån), vindskydd nära mig, närmaste vindskydd, vindskydd karta, vindskydd karta sverige, vindskyddskartan | `/` |
| Län | vindskydd skåne, vindskydd skåne karta, vindskydd stockholms län, vindskydd uppsala län, vindskydd dalarna, vindskydd värmland, vindskydd halland, vindskydd östergötland, vindskydd västra götaland, vindskydd jämtland, vindskydd örebro län, vindskydd kalmar län, vindskydd jönköpings län, vindskydd gävleborg, vindskydd blekinge, vindskydd norrbotten, vindskydd småland | `/{län}/` |
| Kommun | vindskydd + kommun för 55 kommuner med ≥ 15 vindskydd, t.ex. vindskydd göteborg (+ "karta", "göteborgs skärgård", "sova i vindskydd göteborg"), vindskydd lund (+ "lunds kommun"), vindskydd uppsala, vindskydd umeå, vindskydd gävle, vindskydd åre (+ "åre kommun"), vindskydd norrköping (+ "norrköpings kommun"), vindskydd örebro (+ "örebro kommun") | `/{län}/{kommun}/` |
| Led | vindskydd skåneleden (+ "karta"), vindskydd sörmlandsleden (+ "karta"), vindskydd östgötaleden, vindskydd bohusleden, vindskydd upplandsleden, vindskydd bergslagsleden, vindskydd hallandsleden, vindskydd höga kusten (+ "leden"), vindskydd blekingeleden, vindskydd roslagsleden, tjustleden vindskydd, kalmarsundsleden vindskydd, vindskydd kungsleden, sjuhäradsleden vindskydd | `/leder/{led}/` |
| Skyddat område | vindskydd glaskogen (+ "karta"), vindskydd färnebofjärden, vindskydd fulufjället, vindskydd skrylle (+ "karta", "boka"), vindskydd bogesundslandet, vindskydd tyresta (+ "nationalpark"), vindskydd söderåsen (+ "nationalpark"), vindskydd kullaberg, vindskydd skuleskogen, vindskydd vålådalen | `/naturreservat/…`, `/nationalparker/…` eller avsnitt på kommunsidan |
| Filter: eld | vindskydd med eldstad, vindskydd med grillplats, vindskydd med grill, grillplats med vindskydd (+ skåne/stockholm/göteborg/halmstad), vindskydd nära parkering | `/vindskydd-med-eldstad/` |
| Filter: vatten | vindskydd vid sjö, vindskydd vid havet, vindskydd vid vatten | `/vindskydd-vid-sjo/` |
| Guide: sova | sova i vindskydd (+ på vintern, på hösten, med barn, med hund, mygg, tips), övernatta i vindskydd, får man övernatta i vindskydd, får man sova i vindskydd, vindskydd allemansrätten, vindskydd regler, vindskydd övernattning | `/sova-i-vindskydd/` |
| Guide: eld | vindskydd eldstad, vindskydd eld, eldningsförbud (4 400/mån), eldningsförbud idag, får man elda i naturreservat, får man elda i skogen | `/elda-vid-vindskydd/` |

## Regler för vilka sidor som får egen URL (spärren)
- **Län:** län med minst 10 vindskydd (Gotland har 2 → ingen sida, länet visas i startsidans tabell).
- **Kommun:** efterfrågan i `efterfragan.json` (förslaget "vindskydd {kommun}", "{kommun} vindskydd" eller "vindskydd {kommun} kommun")
  **och** minst 15 vindskydd (lean-to/väderskydd) i kommunen. Övriga kommuner blir avsnitt med ankare på länssidan.
- **Led:** efterfrågan + minst 10 vindskydd inom 150 m från leden (etapper slås ihop till en led).
- **Skyddat område:** efterfrågan + minst 5 vindskydd inne i området. Övriga (t.ex. Tyresta, Söderåsen, Kullaberg)
  blir avsnitt på kommunsidan.
- **Enskilda vindskydd** får ingen egen sida (de skulle bli korta och lika varandra). Varje vindskydd är ett kort med ankare
  på sin kommunsida (eller länssida), med knappen "Vägbeskrivning i Google Maps".

- **Ordgräns:** en kommun-, led- eller områdessida byggs bara om den mäts till minst 1 500 ord huvudinnehåll
  (kvalitet.mjs). Mätt 2026-12-09: 11 kommuner (Orsa, Hedemora, Boxholm, Valdemarsvik, Kinda, Finspång, Piteå,
  Gislaved, Tanum, Vänersborg, Munkedal), 5 leder (Tjustleden, Roslagsleden, Blekingeleden, Bergslagsleden,
  Hallandsleden) och 4 områden (Skrylle, Bogesundslandet, Fulufjället, Färnebofjärden) låg under och byggs inte.
  Granskningen 2026-12-09 (snabbval, noteringar) lyfte Hallandsleden över 1 500 ord – den byggs nu. Munkedal klarar
  också gränsen men står kvar i TUNNA eftersom en egen sida skulle göra Västra Götalands länssida tunnare.
  Listan heter `TUNNA` i `src/site.js`; mät om efter dataändringar.

## Efterfrågan som inte byggs nu (för senare omgångar)
- `bygga vindskydd` (+ ritning, i skogen, med eldstad, grillplats) – byggintention; kräver belagda regler (bygglov, strandskydd,
  markägarens tillstånd) från Boverket/Naturvårdsverket. Bör bli en egen guide när källorna är lästa.
- `arknat vindskydd` / `arkitektritade vindskydd` (Skåne, Sörmland, Kalmar, Höga kusten, Västervik, Piteå, Nyköping) –
  kräver källa på vilka vindskydd som ingår; OSM-taggning saknas.
- `boka vindskydd` (Skåne, Örebro, Hässleholm, Skrylle) – vindskydd enligt allemansrätten kan inte bokas; vissa kommunala kan.
  Ej belagt per plats.
- Produktsökningar (vindskydd balkong, altan, häst, mikrofon, korsord) – annat ämne, byggs inte.
