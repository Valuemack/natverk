# Granskning av vindskydden.se – 2026-12-09

Tre varv mot SEO-masterclassen (facit) och SEO-playbooken. Koden ligger i `natverk/sites/friluft`. Varje varv: bygg, läs den byggda HTML:en för alla sidtyper, betygsätt, åtgärda, kör `node scripts/seo/kvalitet.mjs friluft --andel 0.03` och testerna.

Betygsgrunder per sidtyp: sökintention och efterfrågan, egen data med källa, unikt värde (bytestest), ordmängd utan utfyllnad, inga mallmeningar, title/H1/meta, intern länkning, schema (ingen ny FAQPage), E-E-A-T och källor, prestanda och tillgänglighet.

## Poäng per sidtyp och varv

| Sidtyp | Antal | Varv 1 (före) | Varv 2 | Varv 3 (slut) |
|---|---:|---:|---:|---:|
| Startsida (kartverktyg) | 1 | 7 | 7,5 | 8 |
| Länssidor | 20 | 7 | 8 | 8,5 |
| Kommunsidor | 44 | 6,5 | 8 | 8,5 |
| Ledsidor | 6 → 7 | 6,5 | 7,5 | 8,5 |
| Områdessida (Glaskogen) | 1 | 7 | 7,5 | 8 |
| Filtersidor (eldstad, vid sjö) | 2 | 8 | 8 | 8 |
| Guide: sova i vindskydd | 1 | 7,5 | 8,5 | 8,5 |
| Guide: elda vid vindskydd | 1 | 6,5 | 8 | 8,5 |
| Om-sidan | 1 | 7,5 | 8 | 8 |

Ord i huvudinnehållet (min / median), före → efter:

| Sidtyp | Före | Efter |
|---|---|---|
| Län | 1 707 / 4 371 | 1 898 / 4 751 |
| Kommun | 1 559 / 2 267 | 1 705 / 2 462 |
| Led | 1 532 / 2 512 | 1 595 / 2 514 |
| Glaskogen | 2 400 | 2 767 |
| Startsida | 757 | 1 006 |
| Sova | 1 247 | 1 596 |
| Elda | 815 | 2 107 |
| Om | 524 | 708 |

Jämfört med live (vindskydden.se, alla 77 URL:er i sitemap): **0 sidor tunnare, 0 ändrade titlar, H1 eller meta-beskrivningar.**

## Varv 1 – vad som hittades och ändrades

Hittat:
- Kommunsidor hade bara en eller ingen mening som svarade på frågan högst upp. Inget pekade ut *vilket* vindskydd som passar (buss, bil, eld, grupp).
- 352 av 731 använda reservat har areal 0 i Naturvårdsregistret-uttaget. Det visades som ”0 ha” i tabeller.
- Samma reservat två gånger i tabellen (t.ex. Tullgarn, två beslut).
- Tyska och engelska namn från kartdatan (”Offene Schutzhütte am Sörmlandsleden”, ”… hut”, ”Shelter East”).
- Kartläggarnas egna beskrivningar (317 vindskydd) och webbadresser (464) fanns i datan men visades inte.
- Ledsidan kallade nationalparker för ”Naturreservat som leden passerar”.
- ”Grannkommunerna” var bara kommuner med egen sida, 50–150 km bort.
- ”Uppdaterad” i sidfoten var byggdagen, inte datadatumet (falsk färskhetssignal).
- kvalitet.mjs: 1 mallmening (namn + avstånd i grilltabellen, 4 sidor). Elda-guiden 815 ord.

Ändrat:
- **Snabbval** överst på län-, kommun-, led- och områdessidor (`Delar.astro`, `del="snabbval"`): närmast buss/tåg, kortast från parkering, eld och närmast stranden, flest angivna sovplatser, toalett, ved, längst från parkering. Allt räknat ur OpenStreetMap, korta tabellceller.
- **Kortet** (`Kort.astro`): kartläggarens notering (bara svenska, koordinater borttagna), webbplats, etiketterna Dricksvatten och Avgift.
- Areal 0 visas som streck. Reservat med samma namn och skyddsform slås ihop till en rad med summerade platser.
- Namnstädning i `site.js` för tyska/engelska namn.
- ”Närmaste kommuner med vindskydd”: de 8 närmaste kommunerna med vindskydd, länkade till egen sida eller länssidans avsnitt.
- ”Skyddade områden som leden passerar” med skyddsform; rubrikerna ”Skyddade områden med (flest) vindskydd” på län/kommun.
- `UPPDATERAD` = senaste datauttag (OSM 2026-11-19 / NVR 2026-11-22).
- Elda-guiden: ny tabell över vindskydd och stugor där ved finns (tagg eller notering). Sova-guiden: tabell över vindskydd och raststugor med angivna sovplatser (fjällstationer undantagna), toalett och noteringar som säger att man inte kan sova där.

## Varv 2 – vad som hittades och ändrades

Hittat:
- Alla 6 ledsidor, Glaskogen och 3 kommuner (Östersund, Växjö, Örnsköldsvik) hade **ingen** ingress; 10 kommuner bara en mening. Meningspoolen i `text.js` var slut när leder och områden kom sist.
- Meningar med nollor (”Skyddad natur omger 0 procent …”, ”0 procent har hållplats …”).
- Ledsidor fick meningar som ”78 av 78 vindskydd längs Skåneleden ligger vid en led”.
- ”Naturreservatet Färnebofjärden” (är nationalpark).
- Startsidan saknade svar på följdfrågorna (fan-out): hur många, sova, elda, boka, utan bil.
- Om-sidan beskrev inte noteringar, snabbval, areal eller datum.

Ändrat:
- `text.js`: leder och områden väljer meningar först. Nya meningstyper med namn och siffror: närmast kollektivtrafik, flest sovplatser, antal noteringar, km per vindskydd längs leden, kommunerna längs leden, kommunens plats i länet. Inga meningar med nollor. Ingen led-andel på ledsidor. Rätt skyddsform (”Nationalparken …”).
- Startsidan: ”Snabba svar om vindskydd i Sverige” – fem frågor som vanlig text (ingen FAQPage), med egna siffror och länkar till guiderna. Påståendet om bokning skrivet så att det bara säger det som är belagt.
- Om-sidan: metod för noteringar, snabbval, areal, sammanslagna reservat och datum.
- Kontrollerat i förhandsvisningen (Södertälje, Dalarna): snabbval och noteringar renderas, inga konsolfel.

## Varv 3 – vad som hittades och ändrades

Hittat:
- En notering innehöll en privatpersons **telefonnummer** (”ring Tina på 070-…”). Noteringar kapas vid 255 tecken i OSM och slutade mitt i meningen. Koordinater med mellanslag slank igenom.
- Ved-regeln (”ved finns”) var för generös: ”Ved, nej”, ”Inget dass eller ved”, ”alltid varit tomt” räknades som ved.
- Med snabbval och noteringar klarade Hallandsleden 1 500 ord (efterfrågan finns: ”vindskydd hallandsleden”).

Ändrat:
- `notering()`: hoppar över hela noteringen vid telefonnummer eller e-post, tar bort koordinater även med mellanslag, avslutar kapade texter vid sista hela meningen.
- `vedINotering()` och `vedMening()`: negationer räknas bort; tabellen visar vad noteringen faktiskt säger om ved (100 platser).
- **Hallandsleden** byggs nu (`/leder/hallandsleden/`, 28 vindskydd, 1 595 ord). Raden är borttagen ur `TUNNA`. Meta-beskrivningen utelämnar ”0 stugor/kåtor”.
- **Munkedal** klarar också 1 500 ord men står kvar i `TUNNA`: en egen sida skulle flytta korten från Västra Götalands länssida, som då blir tunnare.
- Nya tester: `sites/friluft/test/friluft.test.js` (5 tester: telefonnummer/e-post, koordinater, ved-negationer, datum, byggda sidor utan ”0 ha” och med snabbval på alla hubbar).

## Kontroller (slutläge)

- `npm run build -w sites/friluft`: 80 sidor (78 indexerbara + integritet + 404).
- `node scripts/seo/kvalitet.mjs friluft --andel 0.03`: 78 sidor, median 2 642 ord, **0 mallmeningar**, 0 dubbla titlar/H1, 0 för långa titlar, 0 CTA- eller källfel. Under 1 500 ord: startsidan (1 006, kartverktyg) och om-sidan (708).
- `npm test` (natverk): 133 godkända, 0 fel, 1 todo (komvux, inte vår). Friluftstesterna: 5/5.
- Interna länkar och ankare: 16 474 kontrollerade, 0 trasiga.
- Live mot nytt: 0 sidor tunnare, 0 ändrade titlar/H1/meta.

## Ändrade filer

- `src/site.js` – namnstädning, `UPPDATERAD` = datadatum, `notering()`, `vedINotering()`, `vedMening()`, `doman()`, Hallandsleden ur `TUNNA`
- `src/text.js` – ordning, nya meningstyper, nollskydd, skyddsform
- `src/components/Delar.astro` – snabbval, sammanslagna reservat, areal 0 → streck, avstånd på egen rad
- `src/components/Kort.astro` – notering, webbplats, dricksvatten, avgift
- `src/components/OmradeSida.astro` – snabbval
- `src/pages/[lan]/index.astro`, `src/pages/[lan]/[kommun]/index.astro`, `src/pages/leder/[led].astro` – snabbval, rubriker, närmaste kommuner, meta utan ”0 stugor”
- `src/pages/index.astro` – snabba svar
- `src/pages/sova-i-vindskydd.astro`, `src/pages/elda-vid-vindskydd.astro`, `src/pages/om.astro`
- `src/vindskydden.css` – stil för noteringen
- `test/friluft.test.js` (ny), `seo/sokord.md`, `seo/GRANSKNING-2026-12-09.md` (ny)

## Kvar / kräver ägaren

- **Startsidan (1 006 ord) och om-sidan (708)** är under 1 500. Startsidan är ett kartverktyg och om-sidan en metodsida; mer text vore utfyllnad.
- **Munkedal** och övriga sidor i `TUNNA` (10 kommuner, 4 leder, 4 områden) byggs inte. Munkedal skulle klara gränsen men göra länssidan tunnare – ägarens beslut om det är värt det.
- **Areal saknas** för 352 använda reservat (0 i uttaget från Naturvårdsregistret). Behöver en ny hämtning av arealfältet i `scripts/02-naturvardsregistret.mjs`, inte gjort här.
- **Noteringarna är kartläggarnas egna texter** (ODbL) och kan vara gamla. Kort med telefonnummer/e-post visar ingen notering. Den råa beskrivningen ligger inte i `dist/data/*.json`.
- Ingen GSC-data finns än (sajten lanserades i dag). Titlar har inte ändrats – testa titelvarianter först när det finns visningar.
- Inget i `packages/core`, `scripts/drift`, workflows eller andra sajter behöver ändras för detta.
