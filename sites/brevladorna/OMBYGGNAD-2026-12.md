# Ombyggnad av brevladorna.se, december 2026

Gjord 2026-12-17 efter rankingraset (ägarens beslut 2026-12-17: full ombyggnad, 301-sammanslagning godkänd,
avsändare "Christofer från brevladorna.se"). Ingenting är committat eller pushat; huvudsessionen granskar, bygger och pushar.

## Resultat i siffror

| Mått | Före (live, 15 dec) | Efter (dist, 17 dec) |
|---|---|---|
| Indexerbara sidor | 137 | 116 (114 mallsidor, /om och en ny guide) |
| Ord per sida, median (kvalitet.mjs) | 2 440 | 2 985 |
| Delade meningar med postabrev (mot-postabrev.mjs) | – | 0 |
| Värsta par inom sidtyp (unikhet.mjs), max | – | 38,5 % (mål < 40 %) |
| Egna ord per sida, median (prosa som står på högst 2 sidor) | 20 | 340 |
| Sidor med under 150 egna ord | 130 | 0 |
| Andel egna ord av all text | 0,03 | 0,11 |
| Mallandel (meningar på ≥ 10 % av sidorna) | 0,52 | 0,48 |
| Listandel (li/td/dd) | 0,90 | 0,84 |
| kvalitet.mjs: hårda fel / mallmeningar > 6 sidor | 0 / – | 0 / 0 |
| sidsparr.mjs: sidor som klarar spärren | 137 av 137 | 116 av 116 |
| 301-regler i _redirects | – | 524 |

"Egna ord" mäts med samma metod som huvudsessionens diagnos (diag.mjs), körd på dist i stället för live
(scratchpad `diag-lokal.mjs`). Mallandelen är fortfarande hög eftersom tabellerna och listorna över lådor räknas med;
den löpande texten har nästan inga delade meningar (kvalitet: 0 mallmeningar på fler än 6 sidor).

## Ändringar

1. **Avsändare.** `ANSVARIG = "Christofer"` och ett Person-objekt (`/om#christofer`) i `lib/seo.ts`; artiklarnas author
   pekar dit. Varje kommun-, läns- och ombudssida, startsidan och tömningssidan har en byline under ingressen
   ("Av Christofer från brevladorna.se · Kontrollerat 17 december 2026") och en avsändarruta sist (avsändare, sidans
   källor, vad som är räknat, kontrolldatum, länk till rättelser). /om har nya avsnitt: Christofer (bara förnamn, inget
   om personen utöver rollen), redaktionell policy, källor för SCB-data, definitioner av nyckeltalen och "Så rättar vi fel"
   (id `rattelser`).
2. **Egna värden per kommun och län** (`components/tidning/nyckeltal.ts`): lådor per 10 000 invånare (SCB folkmängd
   31 dec 2024) och per 100 km² land (SCB landareal 2024), båda mot riket och med plats i länet/landet; andel som töms
   varje vardag; andel med sen tömning (kl. 16 eller senare); närmaste låda med sen tömning; tömningstiderna som
   SVG-bild per halvtimme i stället för timtabell. Ny data: `src/content/brevsidor/data/areal.json` och `folkmangd.json`
   (hämtade från SCB:s öppna API).
   - **Lördagstömning:** ingen av de 15 517 lådorna har en lördagstid i PostNords lista, så ingen andel visas; det står en
     gång på /om och på /tomningstider.
   - **Förändring över tid:** det finns bara en version av listan (januari 2026), så ingen historik kan visas. Står på /om.
3. **Tidningsdesign** (`components/tidning/Tidning.tsx`, `stil.css`, `scripts/layout.mjs`): datumrad och mindre logga i
   sidhuvudet, etikett ovanför H1, ingress, byline, frimärkskort för nyckeltalen, löptext med anfang, tidsbild,
   liggande jämförelsestaplar. Olika skelett per sidtyp:
   - kommun: svar → ingress → nyckelkort → artikel med tidsbild → jämförelser mot län/riket → karta → "Lådorna i detalj";
   - län: svar → ingress → rangordning av länets kommuner per invånare → nyckelkort (plats bland 21 län) → artikel →
     andel sena per kommun → karta → "Kommun för kommun";
   - ombud kommun: svar → ingress → ombudskort (ställen per invånare, paketskåp, helgöppet) → artikel med ställen per ort →
     jämförelse kommun/län/riket;
   - ombud län: svar → ingress → artikel med ombudskort → rangordning av kommunerna;
   - startsidan: guidekort (`#guider`, ny menypunkt) → artikel med tidsbild för hela landet → län per invånare och andel sena;
   - /tomningstider: ingress → tidsbild för hela landet → andel med tömning före kl. 12 per län.
   Boxlistorna står inte först på någon sida.
4. **Löptexter** för alla 108 kommun-, läns- och ombudssidor (`src/content/brevsidor/texter/*.json`, 300–375 ord var,
   ingress plus 3–4 rubricerade stycken), skrivna en och en mot sidans faktablad (`.cache/faktablad.json`, skrivs av
   bygget). `scripts/kolla-texter.mjs` stoppar nu bygget om en text har ett tal som inte finns i sidans blad, ett
   förbjudet ord, under 250 ord eller en mening som står på fler än två sidor. Slutläge: 108 texter, 0 fel.
5. **Guider.** Ny guide `/guider/brevlada-eller-postombud` (`pages/guider/brevlada-eller-postombud.tsx`, cirka 1 700 ord):
   vad som går i brevlådan och vad som kräver ombud eller paketbox, jämförelsetabell och faktaruta med sajtens siffror
   uträknade i koden. Källor: postlagen, PTS Svensk postmarknad 2026, PTSFS 2022:20 och PostNords villkor för avtalskunder
   (postnord.se svarade 403 och hämtades inte; guiden säger att uppgifterna kommer från villkoren). Inga priser.
   Fem nya källnycklar i `components/guider/kallor.ts`. Startsidan har guidekort för alla fyra guider.
6. **Sammanslagningar:** 22 sidor (se nedan och `sammanslagning-utford.csv`). Dessutom en vitlista,
   `src/brevsidor/publicerade-2026-12-17.json`, så att de nya delarna inte lyfter okontrollerade kommunsidor över
   1 500 ord och publicerar dem av misstag. Alla 290 kommuner och 21 län har 301 från adresser som inte publiceras.
   Ombudslän utan sida pekar nu på sitt avsnitt på navet (`/postombud#lan-<slug>`).
7. **Skyddade sidor:** alla 26 publicerade skyddade sidor har samma title och H1 som live (kontrollerat mot live
   2026-12-17). `/nara-mig` och `/postombud/nara-mig` i skyddslistan var 301 redan före ombyggnaden.
8. **seo-test.json:** ny grupp `brevladorna-v3-ombyggnad` (publicerad null). Testsidor: start, tömningstider, sex
   kommunsidor, två län, ett ombudslän. Kontroll: de tre orörda guiderna.

## Sammanslagningar (301)

Regel: ingen visning i Search Console på 90 dagar (9 sep–15 dec 2026), ingen volym i sökordsplaneraren, och inget eget
att visa som inte redan står i länets avsnitt. Inga sidor med klick slogs ihop.

| Från | Till |
|---|---|
| /arvika | /lan/varmlands-lan#kommun-arvika |
| /bollnas | /lan/gavleborgs-lan#kommun-bollnas |
| /botkyrka | /lan/stockholms-lan#kommun-botkyrka |
| /gallivare | /lan/norrbottens-lan#kommun-gallivare |
| /hudiksvall | /lan/gavleborgs-lan#kommun-hudiksvall |
| /kramfors | /lan/vasternorrlands-lan#kommun-kramfors |
| /krokom | /lan/jamtlands-lan#kommun-krokom |
| /lindesberg | /lan/orebro-lan#kommun-lindesberg |
| /osteraker | /lan/stockholms-lan#kommun-osteraker |
| /pajala | /lan/norrbottens-lan#kommun-pajala |
| /sigtuna | /lan/stockholms-lan#kommun-sigtuna |
| /soderhamn | /lan/gavleborgs-lan#kommun-soderhamn |
| /postombud/goteborg | /postombud/lan/vastra-gotalands-lan#kommun-goteborg |
| /postombud/jonkoping | /postombud/lan/jonkopings-lan#kommun-jonkoping |
| /postombud/karlskrona | /postombud/lan/blekinge-lan#kommun-karlskrona |
| /postombud/kristianstad | /postombud/lan/skane-lan#kommun-kristianstad |
| /postombud/linkoping | /postombud/lan/ostergotlands-lan#kommun-linkoping |
| /postombud/umea | /postombud/lan/vasterbottens-lan#kommun-umea |
| /postombud/uppsala | /postombud/lan/uppsala-lan#kommun-uppsala |
| /postombud/lan/hallands-lan | /postombud#lan-hallands-lan |
| /postombud/lan/kalmar-lan | /postombud#lan-kalmar-lan |
| /postombud/lan/varmlands-lan | /postombud#lan-varmlands-lan |

Alla mål med ankare är kontrollerade: ankaret finns på målsidan.

## Inte gjort, och varför

- **Porto 2026 och adressering:** PLAN.md (seo/) säger att porto, rek och "hur skickar man brev" kräver ägarens beslut,
  eftersom två egna sajter inte ska konkurrera om samma sökningar. Adressering hör till samma ämne. Inga sådana guider
  är skrivna; beslut behövs.
- **"När töms posten"** blev ingen ny guide: /tomningstider (skyddad, har redan sökningarna) fördjupades i stället med
  tidsbild och länsjämförelse.
- **Historik** kan inte visas förrän en nyare brevlådelista finns.

## Granskning

Oberoende granskare, tre varv:
1. **Underkänt** med fynd: "ungefär dubbelt" om kvoter 2,3–2,8 (fel i bladgeneratorn), "eftermiddag" använt som
   kl. 16+, ombudstexter som drog slutsatser om vilket nätverk som är störst trots att bara Brings data är fullständig,
   länssidornas meta lovade lördagstider, avklippt meta på /postombud/stockholm, några sakfel (Stockholm, Malmö,
   Gotland, Dalarna), om-sidans tömningsgrupper summerade inte, delad plats vid lika värden, guider utan byline,
   tonmaner ("alltså" 112 gånger, samma öppning på 17 ombudslänstexter).
   Rättat: jämförelsen ger nu "N,N gånger" från 2,25; plats räknas som delad vid lika värden; metan rättad och klipps
   aldrig mitt i en uppräkning; om-sidans grupper räknas exklusivt (summerar till 15 517); byline på guiderna; ett
   60-tal texter omskrivna.
2. **Underkänt** på tre kvarglömda detaljer (Kiruna och Västervik plats, Falkenberg antal kl. 16, Bodens postort). Rättat.
3. **Godkänt** (17 december 2026). Kvar som förbättring: metabeskrivningen på länssidorna är 166–170 tecken.

Spärrar efter sista bygget: kvalitet.mjs 0 hårda fel och 0 mallmeningar, sidsparr.mjs 116 av 116, kolla-texter
108 av 108, mot-postabrev 0 delade meningar, unikhet.mjs ingen sida över 40 % mot sitt värsta par.

## Beslut (huvudsessionen 2026-12-17)

- **Källan för de 442 uppdaterade tömningstiderna** namnges och länkas nu överallt där uppdateringen nämns (svarsrutans
  källrad, källrutan, avsändarrutan, startsidan, /tomningstider) och i /om#kallor-lador: "442 tömningstider uppdaterade
  hösten 2026 enligt brevlådor.nu", länk från `BK.brevladornu`. Policyn är oförändrad.
- **Porto/adressering-guider:** inte skrivna; beslutet ligger hos ägaren.
- **Kontrollgruppen** i `seo-test.json` har fältet `kontrollAnmarkning`: guiderna fick byline och länkar från startsidan
  2026-12-17 och räknas inte som orörd kontroll.
