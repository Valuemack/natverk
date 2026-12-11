# Sidstandard för nyttosajterna (ägarens beställning 2026-12-10)

Läs den här filen före ALLT arbete med en sida eller sajt i nätverket, oavsett chatt. Den gäller tillsammans med
`C:\Users\natan\OneDrive\Desktop\Kunskap SEO\SEO-masterclass.md` (facit) och `scripts/seo/REGLER-AGENTER.md`
(publiceringsspärr, skyddade sidor, 301-regler). Vid krock vinner de strängare reglerna.

## Målet
Varje indexerbar sida ska vara unik, ha en egen personlighet som passar ämnet och orten, vara tjock med belagd fakta
och vara optimerad för de sökningar som Search Console och Googles sökordsplanerare visar har efterfrågan. Målet är
plats 1. Ingen kan garantera hur Google bedömer en sida. Det vi garanterar är att varje sida klarar våra mätbara krav
innan den publiceras (byggspärren nedan).

## 1. Sökord först (masterclass 7 steg 1)
- Börja i data, inte i text. Per sida tas fram:
  - ett primärt sökord
  - 3–10 sekundära sökord och frågeformer
  - intention (svar, jämförelse, plats, öppettider, pris …)
- Källor:
  - Search Console: 90 dagar och 28 dagar, fråga × sida, `scripts/seo/analys.mjs`
  - sökordsplanerarens volymer: `Hemsidor möjligheter/Sokordsplaneraren/` och `Downloads/Keyword Stats *.csv`
  - sajtens `seo/sokord.md`
- Guldgruvor prioriteras först: frågor med hög volym eller många visningar där sidan ligger på plats 4–20, och
  sökord med hög volym där vi inte syns alls.
- En sida per sökintention. Två egna sidor får inte tävla om samma fråga (kannibalisering). Två egna sajter får
  inte heller göra det.
- Rena varumärkessökningar (till exempel "apoteket", "easypark") jagas inte.

## 2. On-page för varje sida
- **Titel** (≤ 60–65 tecken): primärt sökord först, naturligt formulerat, med det som får folk att klicka (ort,
  "öppettider", "pris", år). Unik på sajten.
- **Meta description** (≈ 120–155 tecken): svarar på sökningen med sidans egna siffror. Den innehåller primärt
  sökord och ett sekundärt. Unik.
- **H1:** primärt sökord, nära titeln men inte identisk. En per sida.
- **H2/H3:** följer de sekundära sökorden och frågeformerna som folk faktiskt söker. De är aldrig samma
  mallrubriker på varje sida.
- **Första meningen:** börjar med, eller innehåller tidigt, det primära sökordet och ger svaret direkt (masterclass
  7 steg 4).
- **Nyckelord i texten:** sökordets varianter och de närliggande orden ur frågedatan används där de är naturliga
  och sanna. Aldrig keyword stuffing (det är en spampolicy, masterclass 3.2) och aldrig upprepning för
  upprepningens skull.
- **Schema (JSON-LD):** rätt typ för sidan, till exempel:
  - Library, PublicSwimmingPool, Pharmacy, MedicalClinic, Dentist, ParkingFacility, Playground,
    TouristAttraction, Place
  - BreadcrumbList, Dataset, Article/NewsArticle

  Bara uppgifter som syns på sidan. Ingen ny FAQPage (ägarens regel).
- **Interna länkar:** från starka sidor (med visningar) till sidan, med beskrivande ankartext. Ingen föräldralös
  sida och högst 3 klick från startsidan.

## 3. Tjocklek och unikhet
- **Mål:** 1 500–1 900 ord i huvudinnehållet. **Golv:** 1 000 ord. Bara belagd fakta med källa och datum,
  aldrig utfyllnad.
- **Om sidan inte når 1 000 ord** med belagd fakta: skaffa mer data (ny öppen källa), eller föreslå att den
  blir ett avsnitt med ankare på en starkare sida (301 bara med ägarens godkännande). Fyll aldrig ut.
- **Personlighet:** sidans vinkel och avsnittsordning styrs av vad som sticker ut i datan, mätt mot kommun, län
  och riket. Det kan vara ovanligt sena tider, flest platser, enda i kommunen, dyrast eller billigast,
  förändring över tid. Meningar väljs från kandidater med trösklar. Samma meningstyp får stå på högst cirka 3 %
  av sajtens sidor.
- **Bytestestet:** byt ort eller namn mot ett annat. Räcker det för att sidan ska stämma är den inte unik nog.
- **Om och metod** står på EN sida per sajt. Källrader är sidspecifika.
- **Varje sajt har egen röst, design och struktur** (`scripts/seo/IDENTITETER.md`). Ingen sajt får se ut som
  en annan med bytt ämne.

## 4. Sidor som inte är indexerade än
Samma regler gäller. Prioriteringsordning:
1. "Upptäckt – inte indexerad", "Genomsökt – inte indexerad" och "okänd för Google" får unik data och interna
   länkar från starka sidor.
2. De skickas inte in igen utan förbättring.
3. Aldrig noindex som lösning.

## 5. Skyddade sidor (gäller alltid)
- **Vilka:** sidor med klick de senaste 90 dagarna, eller med plats 1–5 för en fråga med visningar.
- **Får inte ändras:** titel, H1, meta, URL och svaret högst upp.
- **Får byggas ut:** längre ned. Sidor får bara växa.
- **SEO-testerna avslutades 2026-12-11 (ägarens beslut):** resultaten räckte, inga sidor är längre frysta. Ändringar
  publiceras direkt vid push. Starta inga nya frysta test utan ägarens beslut.

## 6. Byggspärr och granskning (före varje push)
1. **Automatiskt:**
   - `scripts/seo/kvalitet.mjs <sajt>`: ord, mallmeningar, titel, H1, källa
   - `npm test`
2. **Unikhet mot syskonsidor:** text- och skelettlikhet mot närmaste sida av samma typ.
3. **Sökordsmatchning mot sajtens sökordskarta:** primärt sökord i titel, H1, första meningen och meta.

   Skript för punkt 2 och 3 (efter bygge, från natverk-roten): `node scripts/seo/sidsparr.mjs <sajt> [--strikt] [--sidor fil]`
   (ord, mallandel, syskonlikhet, bytestest, unika titlar) och `node scripts/seo/onpage.mjs <sajt> [--strikt] [--sidor fil]`
   (mot `seo/sokordskarta.json`). Meningsval med trösklar och 3 %-tak: `@natverk/core/stickerut.js`.
4. **Live mot nytt bygge:**
   - ingen sida tunnare
   - inga sökord med visningar borttagna ur titeln
   - skyddade sidor orörda högst upp
5. **Oberoende granskare:**
   - unikhet och bytestest
   - SEO on-page mot sökordskartan
   - faktakontroll mot källan

   Sidor som underkänns skickas tillbaka till skribenten. Det görs i högst tre varv, och därefter rapporteras de.
6. **Mätning efter publicering:**
   - varje guldgruva följs varje vecka i Search Console (position, visningar, CTR)
   - sidor som inte rört sig efter 2–3 veckor får ett nytt varv med skribent och granskare
   - sitemaps skickas in igen via API:t efter varje push

## Fasta förbud
- ordet "AI" på sajterna
- ny FAQPage
- noindex som lösning
- datahämtning förbi robots.txt, inloggning eller CAPTCHA
- falsk user agent
- hemligheter i git
- att röra postabrev.se, skicka-brev.se eller tomtebreven
- att ta bort sidor med visningar, eller 301:a dem, utan ägarens godkännande
