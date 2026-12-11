# Sökord – laddstationerna.se (insamlat 2026-12-09)

Underlag:
- **Volymer** (Google Ads sökordsplanerare, `Hemsidor möjligheter/klusterranking.csv`, klustret "Laddning elbil"): 86 sökord, totalt ca 107 000 sökningar/mån. Toppord: tesla supercharger 60 500, ionity 18 100, laddstation 12 100, laddstolpe 6 600, snabbladdare 6 600. `sokordsdata-2026-11-19.csv`: laddstation elbil 1 900 (+190 % på ett år, konkurrens medel).
- **Google autocomplete** (suggestqueries, hl=sv, gl=se, 2026-12-09, ärlig klient, ingen inloggning). Autocomplete visar att sökningen finns, inte hur stor den är. Förslagen är delvis lokala (Skåne syns mycket).
- Råfiler: scratchpad (inte sparade i repo); de viktiga förslagen står nedan.

## 1. Ort + laddstation (styr kommunsidor och länssidor)
"laddstationer {ort}" finns för mycket många orter, även små: alingsås, alvesta, arboga, arvidsjaur, arvika, askersund, avesta, boden, bollnäs, borlänge, bålsta, degerfors, eksjö, enköping, eskilstuna, eslöv, fagersta, falkenberg, falköping, falun, filipstad, flen, gislaved, gotland, gränna, gävle, göteborg, götene, habo, halmstad, haparanda, helsingborg, hofors, hudiksvall, hultsfred, härnösand, hässleholm, jokkmokk, järfälla, jönköping, karlsborg, karlshamn, karlskoga, katrineholm, kristianstad, kävlinge, laholm, landskrona, laxå, lidingö, linköping, ljungby, ludvika, luleå, lund, malmö, malung, markaryd, mellerud, mjölby, mora, mönsterås, nacka, norrköping, nybro, nyköping, nynäshamn, nässjö, orust, oskarshamn, piteå, ronneby, rättvik, skurup, strängnäs, strömsund, sundsvall, sveg, tidaholm, tingsryd, tomelilla, trelleborg, trollhättan, uddevalla, ulricehamn, umeå, upplands väsby, uppsala, vadstena, vara, varberg, vetlanda, vimmerby, värnamo, växjö, ystad, älmhult, älvdalen, ängelholm, åmål, ånge, åre, årjäng, åstorp, åtvidaberg, öckerö, ödeshög, örebro, örnsköldsvik, östersund, östhammar.
Samma mönster för "snabbladdare {ort}", "snabbladdare elbil {ort}", "laddstation elbil {ort}", "laddstolpar {ort}", "laddplatser {ort}".

**Beslut:** egen kommunsida bara där datan räcker till en tjock, unik sida (minst 20 registrerade laddstationer). Övriga kommuner blir avsnitt med ankare (#kommun) på länssidan, med alla stationer som rader. Bredda med fler kommunsidor i senare omgångar när kärnan rankar.

## 2. Resmål och delorter (avsnitt på kommunsidan, inga egna URL:er nu)
laddstationer sälen, laddstationer stockholm sälen, laddstationer göteborg sälen, laddplats/snabbladdare ullared (gekås), laddstationer åre, vemdalen, branäs, hemavan, järvsö, järpen, öland, gotland, arlanda, österlen, åhus, gränna.
**Beslut:** varje kommunsida har avsnittet "Per ort" med ankare per ort (t.ex. Sälen på Malung-Sälen, Ullared på Falkenberg). Rutter (Stockholm–Sälen) har efterfrågan men vi saknar vägdata för dem → kandidat till nästa omgång.

## 3. Längs vägen
laddstationer e4 / e4 söder / e4 norr / utmed e4 / längs e20, laddstationer e6, e18, e20, e45, snabbladdning e4, okq8/circle k/tesla laddstationer e4.
**Beslut:** behåll /vagar/e4, e6, e18, e20 (unika stopplistor med km). E45 saknas i vägdatan (nästa omgång).

## 4. Operatörer (egna sidor där datan räcker, ≥30 stationer och autocomplete-efterfrågan)
tesla supercharger (60 500; + karta, pris, abonnemang, {ort}), ionity (18 100; karta, pris, abonnemang, laddstationer, sverige, plug and charge), mer laddning (pris, app, kvitto, laddningsstation), vattenfall incharge (app, pris, laddstation, kundtjänst), eon drive (app, pris, laddstationer), recharge laddning (pris, sverige), okq8 laddning (pris, app, nära mig), circle k ladda elbil (pris, app, karta), eviny laddstation (pris, sverige, karta), virta laddning (pris, app), göteborg energi laddstation, ica laddstation (ica maxi {ort}), aimo laddning (pris), chargenode (karta, app), lidl laddstation (pris), allego laddstation.
**Beslut:** operatörssidor för operatörer med minst 30 registrerade stationer och belagd efterfrågan. Kundtjänst/app/inloggning är navigeringssök till operatören själv – svaras inte.

## 5. Pris och kostnad (guide /laddkostnad/)
ladda elbil kostnad (laddstation, kwh, idag), vad kostar det att ladda elbil (hemma, på mack, på circle k, på laddstation, i sverige, idag), pris per kwh laddning, laddstation pris per kwh, snabbladdning pris (kwh, circle k, okq8), snabbladdare pris kwh, supercharger pris (kwh), ladda elbil pris per mil, ladda elbil gratis ({ort}, på jobbet, ikea), gratis laddning elbil {ort}, laddstationer priser, laddkarta med priser, laddstationer med kortbetalning / betalkort / utan app.

## 6. Laddtid (guide /laddtid/)
hur lång tid tar det att ladda en elbil (hemma, med 11kw, en tesla), laddtid elbil, snabbladdning elbil tid, snabbladdare hur många watt/kw, snabbladdning 150 kw.

## 7. Kontakter (guide /kontakter/)
ccs laddning, ccs2, ccs laddare, typ 2 laddare (karta, elbil, circle k), chademo (laddare, laddare karta, kontakt, adapter), laddstationer chademo, laddstationer typ 2.

## 8. Karta / nära mig (startsidans verktyg)
laddstation nära mig (öppet nu), närmaste laddstation (elbil), snabbladdare (elbil) nära mig, laddstationer karta (sverige), laddkarta (elbil, sverige), laddstationer i närheten, hitta närmaste laddstation.

## Sökningar vi medvetet INTE riktar in oss på
- laddstolpe hemma / pris / bidrag / brf / bäst i test, laddbox – annan avsikt (köpa hemmaladdare).
- snabbladdare iphone/samsung/usb c – mobilladdare.
- laddstationer europa/norge/tyskland/danmark – utanför datan.
- "laddstationer för lastbilar" – datan filtrerar inte fram tunga fordon.
