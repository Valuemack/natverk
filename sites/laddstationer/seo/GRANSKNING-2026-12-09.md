# Granskning laddstationerna.se – 2026-12-09

Tre varv mot SEO-masterclassen (facit) och SEO-playbook. Lokalt, inte committat eller pushat.
Mätning: `node scripts/seo/kvalitet.mjs laddstationer --andel 0.03` och eget ordantal per sida (huvudinnehåll i `<main>`), jämfört med bygget före granskningen.

## Poäng per sidtyp (1–10)

Bedömt på: sökintention/efterfrågan, egen data med källa, unikt värde (bytestest), ord utan utfyllnad, inga mallmeningar, title/H1/meta, intern länkning, schema, E-E-A-T/källor, prestanda/tillgänglighet.

| Sidtyp (antal) | Före | Efter varv 1 | Efter varv 2 | Efter varv 3 | Median ord före → efter |
|---|---:|---:|---:|---:|---:|
| Startsida (1) | 7 | 7 | 8 | 8 | 808 → 998 |
| Länssidor (21) | 7 | 7,5 | 8 | 8 | 1 830 → 2 139 |
| Kommunsidor (49) | 6 | 7 | 7,5 | 8 | 1 133 → 1 429 |
| Operatörssidor (12) | 6,5 | 7,5 | 8 | 8 | 1 048 → 1 207 |
| Vägsidor E4/E6/E18/E20 (4) | 6 | 7,5 | 8,5 | 8,5 | 790 → 1 090 |
| Hubbar: /vagar/, /operatorer/, /snabbladdare/ (3) | 6,5 | 7 | 8 | 8 | 577 → 927 |
| Guider: /laddtid/, /laddkostnad/, /kontakter/ (3) | 7 | 7,5 | 8 | 8 | 722 → 1 053 |
| Om-sidan (1) | 7,5 | 8 | 8,5 | 8,5 | 917 → 1 234 |

Hela sajten: 94 indexerbara sidor, median 1 213 → 1 512 ord, sidor ≥ 1 500 ord 31 → 48. Ingen sida tunnare än före granskningen, inga URL:er borta eller tillkomna, ingen noindex tillagd, ingen FAQPage, ordet "AI" förekommer inte. kvalitet.mjs: 0 mallmeningar (grans 3 sidor), 0 dubbla titlar/H1, 0 utan källa. `npm test` i roten: 128 pass, 0 fail (1 todo i komvux, orörd).

## Varv 1 – vad som var under 8 och vad som ändrades

**Hittat:**
- 29 av 70 kommun- och länssidor hade högst en mening högst upp; Solna, Uddevalla och Varberg hade inget svar alls (kandidatmeningarna togs av starkare sidor under taket 3 sidor per meningstyp).
- Solna visade 34,7 % elbilar och 990 elbilar per laddstation utan förklaring. Trafikanalys räknar bilar där företaget som äger dem är registrerat (leasing- och finansbolag i Solna), så siffran beskriver inte orten.
- Vägsidorna hade bara "21 laddstopp på 429 km" som svar och ingen löptext; glappen för 150 kW+ fanns bara i en faktarad.
- /kontakter/ och /vagar/ var korta (550 resp. 419 ord) trots mycket egen data i bygget.
- Meta på /lan/gotland/ sa "Alla 1 kommuner".

**Åtgärdat:**
- Ny komponent `KortOm.astro` högst upp på kommun- och länssidor: snabbladdarna med namn, ort och kW, kraftigaste laddaren, närmaste snabbladdare om kommunen saknar egen, orterna/kommunerna med flest stationer, största operatörerna, E-vägarna med kilometer och antal stopp, antal märkta dygnet runt. Bara namn och siffror ur datan, så rutan blir olika på varje sida.
- `Jamforelse.astro`: förklaring där en kommun har över 25 % elbilar (i dag bara Solna), med Trafikanalys kvalitetsdeklaration som källa (variabeln Län/kommun "avser var ägaren är folkbokförd eller var företaget är registrerat"). Metoden står på /om/.
- `src/vagfakta.js`: egen inledning per E-väg (E4 söder/norr om Stockholms län, E6 tätast och per län, E18 Värmland och glappen, E20:s gemensamma sträcka med E6 – 55 av 99 stationer). Alla siffror räknas ur vägdatan.
- Vägsidorna fick tabellerna "Glapp mellan 150 kW+", "Sträckor över 60 km utan snabbladdare" (med län) och "Största laddstoppen".
- Operatörssidorna fick "Kommuner med flest X-stationer", "X:s största platser räknat i uttag" och "X längs E-vägarna".
- /kontakter/: effekt per kontakt (median kW, andel 150 kW+, hur många som bara har den kontakten), kontakter hos operatörerna, kommuner med flest CHAdeMO. Påståendet om CHAdeMO räknas nu ur datan (429 av 437 har även CCS).
- /laddtid/: laddtid vid snabbladdarna per län (median kW) och längs E-vägarna.
- /vagar/: alla sträckor över 60 km, största laddstoppen, laddstopp per län.
- /operatorer/: operatörer med flest snabbladdare (med prisspann ur operatörens egen prislista) och största operatören per län.
- `Tillgang.astro` på kommun- och länssidor: dygnet runt, bara för kunder, avgiftsfri, avgift, parkeringsavgift, betalkort/kontaktlöst, app, öppettider – jämfört med riket. Förklaring (frivilliga OSM-taggar, AFIR art. 5.1 om kortbetalning) på /om/#tillgang.
- Meta på /lan/gotland/ rättad.

## Varv 2

**Hittat:** vägsidornas svar upprepade samma tal två gånger; Eviny, Virta, Aimo Park, ICA saknade pris; /lan/gotland/ dubblerar /gotland/; startsidan var kortast bland hubbarna.

**Åtgärdat:**
- Vägsidorna: svaret är nu inledningen; ny tabell "Resplan: stopp var 200 km" (`resplan()` i vagfakta.js) – väljer helst stopp med 150 kW+ längst bort inom 200 km, med operatörer, uttag och avstånd sedan förra. Metoden på /om/#resplan.
- Priser lästa på operatörernas egna sidor 2026-12-09 (data/research-2026-12.md, avsnitt D): Eviny 6,29 kr/kWh snabb, 4,59 normal (moms anges inte – sidan och /laddkostnad/ säger det). Aimo Park: ingen prislista, Aimo Charge skriver att priset anpassas per anläggning. Virta: inget svenskt pris. Tesla och ICA svarade 403 (inte kringgått).
- Startsidan: effektklasser för hela landet, största laddplatserna och kommunerna med flest snabbladdare.
- /lan/gotland/ hänvisar tydligt till /gotland/; KortOm visar ort i stället för kommun i län med en enda kommun.
- Momstexten "priser inklusive moms" visas bara där operatören anger moms.

## Varv 3

**Hittat:** E4-texten sa "söder om Stockholm" men räknade med stopp i Stockholms län; laddtiden vid varje snabbladdare saknades på kommunsidorna.

**Åtgärdat:** E4-texten säger "till och med Stockholms län"; kolumnen "10–80 %, 64 kWh" i snabbladdartabellen på kommunsidorna och i "Kraftigaste snabbladdarna" på länssidorna (egen beräkning, länk till /laddtid/). Kontroll mot bygget före granskningen: 0 sidor tunnare, titel/H1 oförändrade utom Eviny (titeln fick ", pris per kWh" när ett belagt pris tillkom), meta ändrad bara på /lan/gotland/ (grammatik) och /operatorer/eviny/ (pris).

## Ändrade filer (bara sites/laddstationer/)

- Nya: `src/components/KortOm.astro`, `src/components/Tillgang.astro`, `src/vagfakta.js`, `seo/GRANSKNING-2026-12-09.md`
- Ändrade: `src/components/Jamforelse.astro`, `src/components/Stil.astro`, `src/operatorfakta.js`, `src/pages/index.astro`, `src/pages/[kommun]/index.astro`, `src/pages/lan/[lan]/index.astro`, `src/pages/vagar/index.astro`, `src/pages/vagar/[vag]/index.astro`, `src/pages/operatorer/index.astro`, `src/pages/operatorer/[op]/index.astro`, `src/pages/kontakter/index.astro`, `src/pages/laddtid/index.astro`, `src/pages/laddkostnad/index.astro`, `src/pages/om.astro`, `data/research-2026-12.md`
- (`seo/sokord.md` var redan ospårad före granskningen.)

## Det som återstår (kräver ägaren eller ny data)

1. **NOBIL-nyckel.** OpenStreetMap har ungefär en tredjedel av Energimyndighetens 10 695 stationer. Det är den största begränsningen för både värde och ordmängd på kommunsidorna. Nyckeln är gratis (info.nobil.no/api, CC BY 4.0) men måste beställas av ägaren.
2. **46 sidor under 1 500 ord**, främst kommuner med 20–30 registrerade stationer (953–1 500 ord) och de små operatörssidorna (Virta, Circle K, ICA, Aimo Park). De svarar fullständigt på sökningen med alla stationer, men mer text skulle vara utfyllnad. Med Nobil-data växer de naturligt.
3. **/lan/gotland/ och /gotland/ täcker samma kommun** (kannibaliseringsrisk). Förslag: 301 /lan/gotland/ → /gotland/ – kräver ägarens beslut (ingen 301 gjord).
4. **Priser som inte gick att läsa:** Tesla och ICA (403), Vattenfall InCharge och Mer drop-in (visas bara i app), Virta (inget svenskt pris). Läs om alla priser minst en gång i kvartalet (PRIS_LAST i src/operatorfakta.js).
5. **Ortsnamn från OSM** ibland missvisande (t.ex. "Kungälv" för ett stopp som enligt kommungränsen ligger i Göteborg, "Danmark" vid E4 nära Uppsala). Rättas bäst i OpenStreetMap eller med en rättelselista i 10-bygg.mjs.
6. **Inga sajttester** finns i sites/laddstationer. En test som kör kvalitet.mjs --strikt för sajten i CI vore en bra spärr (rör delade filer – huvudsessionen).
