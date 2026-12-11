# Granskning av tandläkarpriser.se – 2026-12-09

Tre varv mot `Kunskap SEO/SEO-masterclass.md` (facit) och `SEO-playbook.md`. Kod: `natverk/sites/tandlakare`.
Inget är committat eller pushat. Titlar, H1 och meta description är oförändrade på alla sidor.

## Poäng per sidtyp (1–10)

Bedömt mot: sökintention och efterfrågan, egen data med källa, unikt värde per sida (bytestest), ordmängd utan
utfyllnad, mallmeningar, title/H1/meta, intern länkning, schema, E-E-A-T och källor, prestanda och tillgänglighet.

| Sidtyp | Antal | Före | Efter varv 1 | Efter varv 2 | Efter varv 3 (slut) |
|---|---:|---:|---:|---:|---:|
| Startsida | 1 | 7 | 8 | 8 | **8** |
| Länssidor | 20 | 7 | 7 | 8 | **8** |
| Behandlingssidor | 12 | 6 | 8 | 8 | **8** (tandreglering svagast, se nedan) |
| Kliniksidor | 5 | 5 | 7 | 7 | **8** för de tre i sitemap; Novo Dental och Odonto 7 och utanför sitemap |
| Stödsidor (högkostnadsskydd, tandvårdsbidrag, 67+) | 3 | 6 | 8 | 8 | **8** |
| Billigast per kommun | 1 | 8 | 8 | 9 | **9** |
| Referensprislistan /priser/ | 1 | 8 | 8 | 8 | **8** (orörd) |
| Om-sidan | 1 | 7 | 7 | 8 | **8** |

Ordmängd (huvudinnehåll, median före → efter): behandling 894 → 1 684, län 2 686 → 3 042, klinik 1 092 → 1 531,
stöd 878 → 1 265, start 948 → 1 301, om 633 → 910, billigast 5 384 → 5 580. Ingen sida är tunnare än före
granskningen. Sidor under 1 500 ord: 19 → 10. Mallmeningar (`kvalitet.mjs --andel 0.03`): 0 före och efter.

## Varv 1 – vad som hittades och ändrades

**Fel i data (viktigast):** 63 specialist-, sjukhus- och jourmottagningar hos Folktandvården (t.ex. Eastmaninstitutet,
käkkirurgi, sjukhustandvård) visade regionens prislista för *allmäntandvård*. `src/kliniker.js` ger nu bara
allmäntandvårdens lista till mottagningar av typen allmäntandvård (`ftvAllman`). Övriga visas utan pris och med sin
typ som etikett. Länssidorna och billigast-sidan tappade därför några felaktiga prisceller (−6 till −105 ord) innan
varv 2 lade till nytt innehåll.

**Behandlingssidor (6 → 8):** sidorna byggde bara på TLV-data, trots att sajten har Folktandvårdens prislistor för 20
regioner och 28 privata klinikers priser. Därför:
- Nytt avsnitt "Folktandvårdens pris för … i varje region" (`src/components/Regionpriser.astro`, `src/regioner.js`):
  regionens pris, avvikelse mot referenspriset, närliggande åtgärder och vad man betalar som 24–65 år och som 67+.
  Varje rad har en länk till regionens prislista.
- En kort text per behandling (`src/regiontext.js`). Den är skriven för just den behandlingen, och alla siffror
  räknas fram ur datan.
- En tabell över privata kliniker som publicerar samma åtgärder.
- "{Behandling}: vad du betalar, åtgärd för åtgärd": egenkostnad för varje åtgärd i allmäntandvården 2026 och 2027,
  hos specialist och för 67+.

**Kliniksidor (5 → 7):** nya avsnitt jämför kliniken med Folktandvården i samma län, med TLV:s prisspann i kommunen
(med not om att jämförelsen spänner över två år) och med andra privata prislistor i länet. "Fler kliniker" listade
tidigare tolv Folktandvårdsmottagningar med samma pris, inklusive specialistenheter. Nu sammanfattas Folktandvården
på en rad och de privata klinikerna listas.

**Stödsidor (6 → 8):** högkostnadsskyddet visar rotfyllning plus krona hos Folktandvården per region och hur mycket
som ligger över referenspriset. Tandvårdsbidraget visar hur stor del av undersökningen bidraget täcker per region.
67+-sidan visar vad som skiljer mellan regionerna (undersökning och tandsten) och vad som inte gör det (fyllning
inom den särskilda ersättningen, där taket är referenspriset).

**Startsida (7 → 8):** tabellen "Folktandvårdens priser region för region" länkar till länssidorna.

Språk: "på Gotland" i stället för "i Gotland" (`iReg`).

## Varv 2

- **Länssidor (7 → 8):** "Folktandvården {län}: plats bland regionerna" visar 11 åtgärder med länets pris, plats av
  20, regionernas median och billigaste och dyraste region. "Tandvårdsmottagningar i {län}" visar per kommun antal
  mottagningar, hur många som är Folktandvården, hur många som har öppet efter 17 och på lördag, och hur många
  privata som har prislista. Jämtland saknar prislista och får i stället en förklaring och regionernas spann.
  Klinikraderna visar specialist- och akutmottagningar med typ.
- **Billigast (8 → 9):** "Billigast hos Folktandvården" per behandling, och privata kliniker under referenspriset.
- **Kliniksidor:** pristabellen har fått två nya kolumner, Folktandvårdens median över regionerna och
  referenspriset 2027.
- **Om (7 → 8):** tabell över datamängderna med källa, omfattning, datum och villkor. Nytt avsnitt "Så granskas
  uppgifterna" om stickproven (12/18, 30 och 20 poster, 17 fel borttagna), specialisträttelsen, Västmanlands lista
  från 2025-11-01 och Kalmars begränsade lista. Uppgifterna kommer från LICENS-OCH-KALLOR.txt.
- Källraderna säger "gällande prislistor" i stället för "2026", eftersom Västmanlands lista är från november 2025.

## Varv 3 (kontroll)

- Brutna länkar och ankare: 2 ankarfel (privata kliniker länkade till klinikens namn i stället för kommunen) och ett
  dubbelt id (Habo/Håbo på billigast-sidan) rättade. Nu 0 brutna länkar, 0 ankarfel, all JSON-LD giltig.
- Mobil: egna `.fakta`-stilar togs bort så att core:s enkolumnsläge på mobil gäller.
- Sidfotens "Datakällor" (`SITE.kallor`) nämner nu Folktandvården, klinikernas prislistor och 1177/OSM (ODbL).
  Inaktuella texter i `sajt.config.json` och `site.js` ("inga klinikuppgifter från 1177 publiceras") är rättade.
- Formuleringar: inga "hela 295 kr", korrekt plural, inga påståenden om innehållet i listor vi inte läst.
- Novo Dental och Odonto (8 och 10 egna priser, cirka 650 ord) går inte att göra tjocka med äkta data. Kliniksidor
  med färre än 20 egna priser hålls därför utanför sitemap (`astro.config.mjs`). Sidorna finns kvar, länkas internt
  och har ingen noindex. Sitemap: 44 → 42 URL:er.
- Nya tester: `test/tandlakare.test.js` (9 st) täcker högkostnadsskyddet, bidraget, taket i den särskilda
  ersättningen, prislistornas rimlighet och källor, en H1 och unik titel på varje sida, ingen FAQPage, inte ordet
  "AI", interna länkar och att specialistmottagningar inte visar allmäntandvårdens pris.

## Kontroller vid slutet

- `npm run build -w sites/tandlakare`: 46 sidor byggda utan fel.
- `node scripts/seo/kvalitet.mjs tandlakare --andel 0.03`: 44 indexerbara sidor, median 2 536 ord, 0 mallmeningar,
  0 dubbla titlar/H1, 0 titlar över 65 tecken, 0 CTA- och källfel, 10 sidor under 1 500 ord.
- `npm test` (hela repot): 134 tester, 133 pass, 0 fail, 1 todo (komvux). Sajtens egna: 9/9.

## Det som återstår

1. **Tandreglering** (1 099 ord) är den svagaste behandlingssidan. Folktandvårdens prislistor för allmäntandvård har
   inga 900-koder, så sidan saknar regiondata. Bara Smile of Sweden publicerar priser i vår data. Nästa steg är
   Folktandvårdens specialistprislistor för ortodonti, där de är publicerade och robots.txt tillåter det.
2. **Novo Dental och Odonto** tas med i sitemap igen när fler av deras priser har samlats in.
3. **Stödsidorna och startsidan** ligger på 979–1 301 ord. Det är fullständiga svar, och mer text vore utfyllnad.
4. **Länssidorna för Stockholm och Västra Götaland** är 444 och 499 kB HTML (okomprimerat, cirka tio gånger mindre
   med gzip). Följ Core Web Vitals i Search Console och dela upp klinikraderna per kommun om LCP blir dålig.
5. **Ägaren behöver:** svar från Inera om 1177-datan (licensfilen punkt 1), nyare kommunpriser från TLV än december
   2024 och e-postvidarebefordran för info@tandläkarpriser.se (oförändrat sedan överlämningen).
6. **Delade filer:** inga ändringar behövs i `packages/core`, `scripts/drift` eller workflows. robots.txt
   innehåller inte längre ordet "AI" (bara botnamnet OAI-SearchBot).

## Ändrade och nya filer (alla i sites/tandlakare)

Ändrade: `astro.config.mjs`, `sajt.config.json`, `src/site.js`, `src/kliniker.js`, `src/components/Klinikrader.astro`,
`src/pages/index.astro`, `src/pages/billigast-tandlakare.astro`, `src/pages/hogkostnadsskydd-tandvard.astro`,
`src/pages/tandvardsbidrag.astro`, `src/pages/tandvard-67-ar.astro`, `src/pages/om.astro`,
`src/pages/priser/[slug].astro`, `src/pages/lan/[lan].astro`, `src/pages/klinik/[slug].astro`.

Nya: `src/regioner.js`, `src/regiontext.js`, `src/components/Regionpriser.astro`, `test/tandlakare.test.js`,
`seo/GRANSKNING-2026-12-09.md`.

Rådata är inte rörd (`data/tandlakare.json`, `id-map.json`, `qa.json`, `kommungranser.json`, `kallfiler`, `raw`).
