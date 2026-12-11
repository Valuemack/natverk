# Granskning av snödjupet.se (sites/vinter), 2026-12-09

Tre varv mot SEO-masterclassen (facit), SEO-playbook och publiceringsspärren. Inget är committat eller pushat.

## Poäng per sidtyp och varv (1–10)

Tabellen anger betyg före varvet → efter varvets åtgärder.

| Sidtyp | Varv 1 | Varv 2 | Varv 3 | Slutpoäng |
|---|---|---|---|---|
| Startsida `/` | 8 → 8 | 8 → 9 | 9 | **9** |
| Ortssidor (136 st) | 7 → 8 | 8 → 8,5 | 8,5 | **8,5** |
| Länssidor (21 st) | 6 → 8 | 8 → 8 (rättad jämförbarhet) | 8 | **8** |
| Översikter: vit-jul, snodjupsrekord, matstationer, forsta-snon | 8–9 | 8–9 | 8–9 | **8–9** |
| Översikter: skidorter, skidspar | 7 → 8 | 8 | 8 | **8** |
| Om-sidan | 7 → 7 | 7 | 7 | **7** (ägare saknas, se Återstår) |

### Vad betygen bygger på (masterclassens steg)
- **Sökintention och efterfrågan:** Sidstrukturen följer `seo/sokord.md`, alltså autocomplete och sökordsplaneraren. Sidor finns bara för orter med efterfrågan och en egen station.
  - Nytt avsnitt "När kommer snön till X?" täcker förslagen "när kommer snön till malmö/luleå/…".
  - Nytt avsnitt "Djup snö i X" svarar på "hur mycket snö brukar det vara".
- **Egen data med källa:** Allt är SMHI:s öppna data (CC BY 4.0) och OSM (ODbL), bearbetat. Varje tabell har en källrad, och metoden står på EN sida (/om/).
- **Bytestestet:** Varje ortssida bygger på sin egen stations serie. Inga meningar delas mellan många sidor:
  - 0 mallmeningar på fler än 5 sidor (kvalitet.mjs `--andel 0.03`).
  - Varje meningstyp används på högst 5 sidor, vilket testas.
- **Ordmängd utan utfyllnad:** Se tabellen nedan. Ortssidor och länssidor når inte 1 500 ord överallt. Mer belagd data finns inte för stationer med korta serier, och de fylls inte ut.
- **Title, H1 och meta:** Oförändrade på alla sidor: 0 ändrade titlar, 0 ändrade H1, 0 dubletter och 0 titlar över 65 tecken.
- **Intern länkning:** 0 trasiga länkar. Minst inlänkade sidan har 7 interna länkar.
- **Schema:** BreadcrumbList, Place och Dataset fanns redan. Organization är nytt på startsidan. Ingen FAQPage finns, och JSON-LD (305 block) tolkas utan fel.
- **E-E-A-T:** Källor, metod, licenser, oberoendetext och kontakt via info@ med punycode i mailto. Ägarens namn saknas (`AGARE` är tom).
- **Prestanda och tillgänglighet:**
  - En CSS-fil på 8 kB och inga externa skript. Kartor och grafer är statisk SVG med `role="img"` och `aria-label`.
  - Tabellerna rullar inom sin ruta, så sidan får ingen horisontell rullning på 375 px. Det är kontrollerat i webbläsaren.

## Ordmängd (kvalitet.mjs, huvudinnehåll)

| Sidtyp | Före: min / median | Efter: min / median | ≥ 1 500 ord efter |
|---|---|---|---|
| Ortssidor | 866 / 1 205 | 1 065 / 1 453 | 53 av 136 |
| Länssidor | 366 / 837 | 678 / 1 191 | 5 av 21 |
| Startsida | 1 139 | 1 357 | – |
| Om | 772 | 879 | – |
| Översikter | 1 099 (skidorter) | 1 771 – 5 052 | 6 av 6 |
| **Hela sajten** | median 1 201, 151 sidor < 1 500 | median 1 426, 101 sidor < 1 500 | |

Jämförelse mellan bygget före och efter (samma dag, samma sidor):
- 166 → 166 sidor och ingen sida tunnare.
- Medianökningen per sida är +226 ord.
- Inga titlar eller H1 är ändrade.

## Vad som ändrades

### Data (SMHI:s öppna arkiv, hämtat igen 2026-12-09 med samma skript, 1 anrop/s, egen User-Agent)
- `scripts/03-smhi-arkiv.mjs` räknar nu per vinter:
  - antal morgnar med minst 10, 25 och 50 cm (`d10`, `d25`, `d50`)
  - första morgonen med minst 10 cm (`f10`)
- Per station räknas medianen av dessa (`dagar10`, `dagar25`, `dagar50`) och `forsta10Dag`. Det senare redovisas bara om minst hälften av vintrarna nådde 10 cm.
- De befintliga värdena är oförändrade. Kontrollerat: 0 av 402 stationsfiler fick andra värden för antal vintrar, snödagar eller rekord.
- `scripts/10-build.mjs` för de nya fälten vidare till `data/vinter.json`, som är omgenererad.

### Ortssidor (`src/pages/[plats].astro`, `src/lyft.js`)
- **Nytt avsnitt "När kommer snön till X?":** normalt, tidigast och senast för första och sista snön, minst 10 cm normalt från, samt i vinter. Vintrar helt utan snö redovisas.
- **Nytt avsnitt "Djup snö i X":** dagar med minst 10, 25 och 50 cm, hur många vintrar som nådde varje nivå och vilken vinter som hade flest dagar.
- **Jämförelsetabellen mot länet och landet:** två nya rader, "Dagar med minst 25 cm" och "Första 10 cm, normalt".
- **Tabellen vinter för vinter:** nya kolumner för minst 10 cm och minst 25 cm.
- **Egna meningar ("det som sticker ut"):**
  - Före hade 100 sidor ingen mening alls, varav cirka 72 ortssidor. Nu har alla 136 ortssidor 1–4 meningar.
  - Antalet meningstyper gick från 23 till 45.
  - Meningstyper med absoluta trösklar kan nu ges till vilken ort som helst som klarar tröskeln. Typer med relativa påståenden ("bland de högsta", "en av de fyra största") väljer bara bland de mest extrema.
  - Inom urvalet går meningen först till sidor med minst text. Taket är 5 sidor per typ, alltså 3 % av 165.
  - Stationer med 5–9 mätta vintrar har egna typer som bara säger något om de vintrar som finns, till exempel julaftnar, snörikaste vinter, förra vintern mot medianen och närmaste station med lång serie.
- **Rättade påståenden:**
  - "Tövädret har tagit" heter nu "Snötäcket har minskat", eftersom snö också sjunker ihop utan töväder.
  - "hela trettioårsserien" anger nu seriens verkliga första vinter.
  - "de flesta stationer" är preciserat till "de flesta stationer med lika lång mätserie". Det är kontrollerat: 12 av 15 har färre snödagar.
  - "Vit jul är nästan en självklarhet" kräver minst 85 %, och "undantag" kräver högst 30 %.
  - "Ingen annan station i länet har mer snö" kräver minst 10 cm.
  - Datum för tidigaste och senaste snö beskrivs som "morgonen med snö på marken".

### Länssidor (`src/pages/lan/[lan].astro`)
- **Nytt avsnitt "Länet månad för månad":** oktober–maj, med median andel dagar med snö, djup när snö ligger samt snösäkrast och minst snö per månad.
- **Nytt avsnitt "Länet vinter för vinter":**
  - Kolumner: antal stationer, median snödagar, dagar med minst 10 cm, mest snö (station och datum) och vita jular.
  - Rutor för den snörikaste och snöfattigaste vintern, och med minst 20 vintrar en jämförelse av de tio första mot de tio senaste.
  - Bara vintrar där minst tre fjärdedelar av länets stationer är mätta tas med. Annars blandas norr och söder olika olika år. Felet upptäcktes i varv 2 och är rättat.
- **Tabellen Normal vinter:** nya kolumner för minst 10 cm och minst 25 cm.

### Övriga sidor
- **Startsidan:**
  - Organization-schema.
  - Nytt avsnitt "Sverige vinter för vinter" med median snödagar, söder om 59°, andel vita jular och mest snö. Det bygger på stationer med minst 15 mätta vintrar och bara vintrar där minst 90 % av dem är mätta, alltså 2010/11–2025/26. Ett tidigt utkast blandade olika stationsurval mellan åren och är rättat.
- **/skidorter/:** nytt avsnitt "Snösäkrast enligt mätningarna". Det visar 49 anläggningar med en station som har minst 10 vintrar högst 25 km bort, med dagar med minst 25 cm och minst 10 cm, 10 cm från och sista snön.
- **/skidspar/:** ny kolumn "Minst 10 cm, normalt" för närmaste station med lång serie inom 30 km.
- **/om/:** metoden för djup snö och för länens tabell vinter för vinter, som enda plats för metodtext.
- **Tester:** ny fil `test/snodjupet.test.js` med 5 tester som körs med `npm test` från roten:
  - rimliga värden för djup snö
  - minst 5 mätta vintrar per ortssida
  - ingen FAQPage, inget ord "AI" och ingen ny noindex
  - minst en egen mening per ortssida och högst 5 sidor per meningstyp
  - punycode i mailto

## Kontroller (slutläge)
- `npm run build -w sites/vinter`: 167 sidor byggda utan fel.
- `node scripts/seo/kvalitet.mjs vinter --andel 0.03`:
  - 165 indexerbara sidor, median 1 426 ord
  - 0 mallmeningar
  - 0 dubbla titlar och 0 dubbla H1
  - 0 sidor saknar CTA och 0 saknar källa
  - 101 sidor under 1 500 ord
- `npm test` (roten): 134 tester, 133 godkända, 0 fel och 1 todo. Todon gäller komvux ägaruppgifter och rör inte vinter. Vinters 5 egna tester går igenom.
- Länkar: 5 351 interna länkar och 0 trasiga.
- Visuell kontroll i webbläsaren av /lan/gotland/ och /salen/ på dator och mobil (375 px), utan horisontell rullning.

## Återstår
1. **Om-sidan stannar på 7/10 tills ägaren fyller i `AGARE` i `src/konfig.js`.** Det gäller namn eller bolag och helst organisationsnummer (publiceringsspärren punkt 7). Jag kan inte belägga det själv. E-postvidarebefordran för info@ är inte heller uppsatt enligt BYGGLOGG.
2. **Nattbygget och arkivcachen:** `sites/*/data/raw/` är gitignorerad.
   - Om CI har kvar `smhi-statistik`-filer som är yngre än 30 dygn räknas de nya fälten inte fram förrän filerna blir för gamla. Då döljs avsnitten om djup snö och några meningstyper i upp till 30 dagar. Koden klarar att fälten saknas.
   - Lösning i workflow eller drift (inte min mapp): kör en gång med `MAX_ALDER_DYGN=0`, eller töm cachen.
   - Den incheckade `data/vinter.json` innehåller redan fälten.
3. **101 sidor under 1 500 ord:**
   - Ortssidor på stationer med 5–9 mätta vintrar har 1 065–1 400 ord.
   - Små län har 678–950 ord: Gotland, Blekinge, Västmanland (1 station med statistik), Kronoberg och Halland.
   - Mer belagd data om just de platserna finns inte i källorna, så sidorna är inte utfyllda. Att slå ihop dem kräver ägarens beslut och 301, och rekommenderas inte. Sidorna klarar bytestestet och har efterfrågan.
4. Search Console-data finns inte för sajten än (lanserad i dag). Steg 1 i masterclassen, plats 4–20 och sökfrågor som saknas på sidan, görs när data finns.
5. Möjlig nästa datakälla: nedlagda SMHI-stationer, för äldre rekord på /snodjupsrekord/ och längre serier för orter med korta serier. Det kräver ett nytt hämtsteg.
