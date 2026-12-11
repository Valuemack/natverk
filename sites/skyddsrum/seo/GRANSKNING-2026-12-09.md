# Granskning närmasteskyddsrum.se – 2026-12-09

Tre varv mot SEO-masterclass (steg: efterfrågan/sökintention, egen data med källa, bytestest, ordmängd utan utfyllnad, inga mallmeningar, title/H1/meta, intern länkning, schema, E-E-A-T/källor, prestanda/tillgänglighet). Ingenting committat eller pushat. Inga sidor borttagna, ingen noindex, ingen ny FAQPage, inga 301, inga titlar/H1 ändrade.

## Poäng per sidtyp

| Sidtyp | Varv 0 (före) | Varv 1 | Varv 2 | Varv 3 (slut) |
|---|---|---|---|---|
| Startsida `/` | 7 | 8 | 8 | **8** |
| Kommunsidor (240) | 7 | 8 | 8 | **8** (små kommuner med < 10 skyddsrum ≈ 7,5, se nedan) |
| Ortsidor/stadsdelar (58) | 7 | 8 | 8 | **8** |
| Länssidor (21) | 6 | 8 | 8 | **8** |
| Guider (hesa-fredrik, packlista, så fungerar, ny lag, Sverige) | 6 | 8 | 8 | **8** |
| `/kommuner-utan-skyddsrum/` | 7 | 8 | 8 | **8** |
| `/kommuner/` | 8 | 8 | 8 | **8** |
| Om-sidan | 7 | 8 | 8 | **8** |
| Detaljsidor per skyddsrum | – | – | – | finns inte (medvetet: varje skyddsrum är en tabellrad med adress, platser, regel och vägbeskrivning; 63 315 tunna sidor skulle bryta publiceringsspärren) |

Kvalitetsskript (`kvalitet.mjs skyddsrum --andel 0.03`) slut: 328 indexerbara sidor, median 1 655 ord (före 1 436), **0 mallmeningar**, 0 dubbla titlar/H1, 0 titlar > 65 tecken, 0 saknad CTA/källa. Inga trasiga interna länkar. Ingen sida tunnare än före granskningen (jämfört sida för sida), alla titlar oförändrade. `npm test`: 145 tester, 144 pass, 0 fail (1 todo i komvux, se nedan).

Ordmängd före → efter: kommun min 371 → 454, median 1 729 → 1 938; ort min 727 → 837, median 1 227 → 1 351; län min 411 → 690, median 571 → 893; start 1 169 → 1 271; hesa-fredrik 595 → 848; packlista 557 → 721; så fungerar 659 → 1 195; ny lag 628 → 1 008; Sverige 1 022 → 1 693; kommuner utan 1 356 → 2 170; om 552 → 714.

## Vad som ändrades

### Ny egen data
- **SCB tätorter 2025 (CC0) kopplade till registret** (`scripts/04-tatorter.mjs` → `data/tatorter.json`, körs i `run-all.mjs`). Punkt-i-polygon: 62 856 av 63 315 skyddsrum (99,3 %) ligger i en tätort; 719 av 2 009 tätorter har skyddsrum; 1 290 saknar (941 455 invånare), med närmaste skyddsrum och avstånd för varje.
- **SR 15 bilaga A, 140 skyddsrumstätorter** (`data/sr15-skyddsrumstatorter.json`, läst ur MCF:s PDF 2025-12-15) kopplade till kommun och SCB-tätort.
- **Storleksklasser** (under 60, 60–120, 121–499, 500+) mot SR 15 5:21 (30–120 platser för nya).
- **Luftrenarstatus** enligt SK 16 (FAG godkänd, sandfilter ska bytas, gas- och dimfilter godtas inte längre).
- **MCF:s Hesa Fredrik-sida** (granskad 16 nov 2026): ~4 400 anläggningar i 239 av 290 kommuner, hörbarhet ~400 m, ~50 % inom hörbart avstånd, signalerna och vad man gör.

### Per sidtyp
- **Kommunsidor:** statisk SVG-karta (titeln lovade "karta"), tabell per tätort med invånare/platser/täckning/närmaste skyddsrum och skyddsrumstätort-märkning, luftrenare med andel Sverige och status, storleksklasser mot län och riket, nya utmärkande-meningar (största tätort utan skyddsrum, alla tätorter täckta, skyddsrum utanför tätort, andel > 120 platser). Små kommuner: hela listan överst i stället för dubbel "största"-lista.
- **Ortsidor:** ItemList-schema (topp 10 Place), storleksklasser, jämförelse med grannområden (antal, platser, median, begränsade, största).
- **Länssidor:** tätorterna i länet (nyckeltal, största tätorter, tätorter ≥ 1 000 inv. utan skyddsrum med närmaste), länets skyddsrumstätorter, storleksklasser.
- **Startsida:** avsnitt "Var ligger skyddsrummen?" (tätortssiffror, median 6,2 km till närmaste från tätorter utan). "Mest sökta stadsdelar" (obelagt) → "Stadsdelar med flest skyddsrum".
- **Guider:** så fungerar (storlek, luft/temperatur/toaletter/vatten, skyddsrumstätorter A/B/C), Sverige (tätorter, största utan, de 140), ny lag (kontroller per länsstyrelse, kan skyddsrummet avvecklas – SR 15 3:21, 9:31a, 9:32), packlista (toalett/vatten, hur trångt: 0,75 m²), hesa-fredrik (var finns ljudsändarna), kommuner utan (tätortstabeller per kommun).
- **Om:** källorna tätorter och skyddsrumstätorter, metodavsnitt `#tatorter`.
- Obelagda påståenden borttagna (orsaker till att tätorter saknar skyddsrum, "äldre regler" om > 120 platser m.m.).

### Ändrade/nya filer (allt i `sites/skyddsrum/`)
Nya: `scripts/04-tatorter.mjs`, `data/tatorter.json`, `data/sr15-skyddsrumstatorter.json`, `src/components/Tatorter.astro`, `Storlek.astro`, `AllaSkyddsrum.astro`, `Karta.astro`, `test/skyddsrum.test.js`, `seo/GRANSKNING-2026-12-09.md`.
Ändrade: `scripts/run-all.mjs`, `src/site.js`, `src/lib/utmarkande.js`, `src/stil.css`, `src/pages/index.astro`, `[kommun]/index.astro`, `[kommun]/[ort].astro`, `lan/[lan].astro`, `kommuner-utan-skyddsrum.astro`, `skyddsrum-i-sverige.astro`, `sa-fungerar-ett-skyddsrum.astro`, `hesa-fredrik.astro`, `vad-ska-man-ha-med-sig-till-skyddsrum.astro`, `skyddsrum-ny-lag-fastighetsagare.astro`, `om.astro`.

## Vad som återstår
1. **154 sidor under 1 500 ord** (97 kommuner, 32 orter, 19 län, 6 guider). Det är kommuner med få skyddsrum (Orsa 6, Jokkmokk m.fl.) och guider vars ämne inte bär mer utan utfyllnad. De har unik data och klarar bytestestet; ingen utfyllnad lagd. Kan växa om ny belagd data finns (t.ex. Hesa Fredrik-anläggningar per kommun om MCF publicerar en lista).
2. **Ägarbeslut:** organisationsnummer/ansvarig utgivare på om-sidan saknas (E-E-A-T).
3. **Korsberoende:** `scripts/04-tatorter.mjs` läser `sites/lekplatserna/data/tatorter.json` (bara läsning). Huvudsessionen kan vilja flytta SCB-tätorterna till delad data.
4. **komvux:** `sites/komvux/test/handbok.test.js:78` är en todo (AGARE och KONTAKT_EPOST i `src/grund.js` ska fyllas i av ägaren) – inte skyddsrums sak.
5. GSC saknas (sajten lanserad i dag): följ upp sökfrågor efter 4–6 veckor och prioritera kommuner/orter med visningar.
6. Mindre: i tabellen "närmaste skyddsrum" kan adress och ortnamn i MCF:s data vara nästan lika (t.ex. "Lövenströmska lasarettet, Löwenströmska lasarettet").
