# Sökdata – tandläkarpriser.se (insamlad 2026-12-09)

Källor: Googles sökordsplanerare (Sokordsplaneraren/sokordsdata, volymer-2026-11-24.json, nischranking.csv),
Google autocomplete (suggestqueries, hl=sv, gl=se, hämtat 2026-12-09, råfiler i sessionens scratchpad: ac.json, ac2.json).
Volymer finns bara för de ord som fanns i planeraren; övriga är belagda som efterfrågan via autocomplete (ingen volym).

## Volymer (sökordsplaneraren, sök/mån)
| Sökord | Volym | Kommentar |
|---|---|---|
| folktandvården | 74 000 | varumärke (regionernas) – vi rankar inte på varumärket, men "folktandvården priser" är prisintention |
| tandläkare | 22 200 | lokal/navigering; priset är vår vinkel |
| högkostnadsskydd | 14 800 | delas med vård; "högkostnadsskydd tandvård" är egen intention |

## Autocomplete – sajtens kärna (pris)
- **tandläkare pris / priser**: priser 2026, pris pensionär, pris undersökning, pris ålder, prislista, pris ungdom, pris 19 år, priskollen, priser folktandvården
- **vad kostar tandläkaren**: för pensionärer, undersökning, 2026, "om man är över 67 år", "som 20-åring"
- **kostnad tandläkare**: pensionär, 67 år, undersökning, äldre, 2026
- **referenspris tandvård**: 2026, 2027, försäkringskassan, pensionärer, lista; "tlv referenspriser 2027", "referensprislista tlv", "nya referenspriser tlv"
- **högkostnadsskydd tandvård**: 2026, pensionärer, implantat, privat, 67 år, bettskena, "vart kan man se", period
- **tandvårdsbidrag**: 2026, försäkringskassan, 67 år, pensionär, saldo, per år, "hur mycket har jag"; allmänt tandvårdsbidrag (atb) spara, 2026; särskilt tandvårdsbidrag (stb) 2026, muntorrhet, diabetes, mediciner
- **särskild tandvårdsersättning**: 2026, ste, tiotandvård, "vad innebär"
- **tandvård 67 år / pensionär**: 67 år 2026, 67 plus, över 67 år, kostnad, högkostnadsskydd, gratis tandvård pensionärer 2026
- **tandvård gratis**: ålder, till vilken ålder, 2026, ungdom
- **billigaste tandläkaren (i X)**: umeå, malmö, luleå, stockholm, sundsvall, örebro, halmstad, uppsala, göteborg
- **jämför tandläkare**: priser, stockholm
- **tandpriskollen** (+ skåne, malmö, helsingborg, stockholm, göteborg, uppsala, karlstad, gävle, borås, jönköping, blekinge, örebro, jämtland, norrbotten)

## Autocomplete – behandlingar (en sida per behandling)
| Sida | Belagda frågor |
|---|---|
| Undersökning | tandläkare undersökning pris, folktandvården undersökning pris, röntgen tandläkare pris, tandhygienist pris (67 år, pensionär, 2026) |
| Tandstensborttagning | tandstensborttagning pris (folktandvården, stockholm, göteborg, malmö), tandsten pris tandläkare |
| Fyllning | vad kostar fyllning på tand, vad kostar en fyllning hos tandläkaren, folktandvården pris laga hål |
| Rotfyllning | vad kostar rotfyllning (av en tand, och krona, med krona, i sverige, hos privattandläkare), vad kostar rotbehandling |
| Tanduttagning/visdomstand | vad kostar visdomstand, operation visdomstand, dra ut visdomstand, folktandvården pris dra ut tand |
| Krona | vad kostar en tandkrona (folktandvården, i sverige, porslin, framtand, 2026) |
| Implantat | vad kostar implantat (en tand, överkäken, hela överkäken, hel käke, framtand, för pensionärer), högkostnadsskydd implantat |
| Bro | vad kostar en bro tand, vad kostar en brygga hos tandläkaren |
| Tandprotes | vad kostar tandprotes (överkäken, underkäken, hel, avtagbar, fasta) |
| Bettskena | vad kostar bettskena (hos tandläkare, folktandvården, mot tandgnissling), högkostnadsskydd bettskena |
| Tandreglering | vad kostar tandreglering (vuxen, barn), vad kostar tandställning vuxen |
| Akut | akuttandvård pris, akut tandläkare (+ ort, helg, barn) – ortsintentionen kan vi inte svara på utan klinikdata |

## Region (län) – efterfrågan per län
"folktandvården priser <län>", "tandläkare priser <län>", "tandpriskollen <län>" ger förslag för alla län utom Gotland
(Stockholm, Uppsala, Sörmland, Östergötland, Jönköping, Kronoberg, Kalmar, Blekinge, Skåne, Halland, Västra Götaland,
Värmland, Örebro, Västmanland, Dalarna, Gävleborg, Västernorrland, Jämtland, Västerbotten, Norrbotten). Gotland: inga förslag → ingen egen sida.

## Styrande sökord per sida (titel/H1)
| URL | Styrande sökord |
|---|---|
| / | tandläkare priser 2026, vad kostar tandläkaren |
| /priser/ | referenspriser tandvård 2026 2027, tlv referensprislista |
| /priser/<behandling>/ | vad kostar <behandling> |
| /billigast-tandlakare/ | billigaste tandläkaren, jämför tandläkare priser |
| /lan/<län>/ | tandläkare priser <län> |
| /hogkostnadsskydd-tandvard/ | högkostnadsskydd tandvård 2026 |
| /tandvardsbidrag/ | tandvårdsbidrag 2026, allmänt/särskilt tandvårdsbidrag |
| /tandvard-67-ar/ | tandvård 67 år, tandläkare pris pensionär, särskild tandvårdsersättning |

## Inte byggt (efterfrågan finns men egen data saknas)
- Kommunsidor ("billigaste tandläkaren i umeå" m.fl.): TLV-datan ger bara 12 tal per kommun → avsnitt med ankare på länssidan, ingen egen URL.
- "akut tandläkare <ort>", "tandläkare nära mig": kräver klinikdata (1177/HSA), se data/LICENS-OCH-KALLOR.txt.
- "folktandvården prislista <region>": regionernas egna prislistor finns inte i vår data.
- Tandblekning: ingår inte i tandvårdsstödet, inga referenspriser.
