# brevladorna.se – skrivregler

brevladorna.se är en fristående karta över Sveriges brevlådor och postombud. Mallarna kommer ursprungligen från
postabrev.se:s brevsidor (gren `brevsidor-fullstandig` i postabrev-lovable), men **all text på brevladorna.se ska
vara egen**. postabrev.se behåller sina sidor om brevlådor (/brevlada, nära mig, Stockholm, Göteborg, Malmö,
tömningstider, gul eller blå), postombud (navet, nära mig, Stockholm, Göteborg, Malmö, nätverkssidorna, hämta paket,
lämna in brev) och guiden om digital brevlåda. Ingen mening får vara densamma.

## Sajtens vinkel

- **Kartan och gatan först.** Brevladorna är en lokal karta, inte en brevtjänst. Varje sida svarar på tre frågor i
  den här ordningen: *var står lådan, när töms den, hinner jag i dag?* Postombud: *var ligger det, när är det öppet,
  vad kan jag göra där?*
- Ton: saklig och kort, som en bra lokal guide. Du-tilltal. Korta meningar, konkreta siffror ur datan, ingen
  utfyllnad, inga säljande ord, inga uppmaningar att skicka brev online. Ingen hänvisning till postabrev.se.
- Skriv om från grunden: ny meningsbyggnad, nya rubriker, ny ordning där det passar. Byt inte bara enstaka ord.
  Ett mönster som "Brevlådor i X: i kartdatan finns N …" ska bli något helt annat, inte "I X finns enligt kartdatan N …".
- Ingen copy från brevlådor.nu (konkurrent) och ingen text hämtad från PostNords webbplats.

## Fakta

- Behåll varje faktauppgift och dess källa (`K`-referenser, kallor.ts, datum). Ändra bara formuleringen.
  Hitta aldrig på nya fakta, siffror, regler eller källor. Är du osäker: stryk hellre än gissa.
- OpenStreetMap-källan anges enligt ODbL (finns i sidfoten och på sidorna; ta inte bort den).
- Säg aldrig att vi granskar rapporter eller tar emot felanmälningar: rättelser görs i OpenStreetMap
  (ön `BrevladaRapportera` länkar dit). Ingen /kontakt-sida finns. /om finns.

## SEO

- En H1 per sida, sedan H2 och H3 i logisk ordning.
- `title` högst 60 tecken, största sökordet först. `description` 140–160 tecken (bygget varnar annars).
- Sökord per ort (volym ungefär lika): "brevlåda <ort>", "postlåda <ort>", "brevlådor i <ort>". Navet:
  "brevlåda nära mig", "postlåda nära mig", "närmaste brevlåda". Tömning: "när töms brevlådan",
  "brevlåda tömning", "brevlåda sen tömning <ort>", "brevlåda tömning helg". Ombud: "postombud <ort>",
  "postombud nära mig", "postnord ombud nära mig".
- Titel- och description-mallar måste också skilja sig från postabrevs (testet jämför dem).
- Interna länkar skrivs i mallarnas gamla form (`/brevlada/<kommun>`, `/brevlada/lan/<län>`, `/brevlada/nara-mig`);
  generatorn översätter till sajtens adresser (`/<kommun>`, `/lan/<län>`, `/nara-mig`). Länkar till sidor som inte
  finns (t.ex. /porto, /postutdelning, /kontakt) tas bort automatiskt, men skriv inga nya sådana.

## Unikhetstester (måste gå igenom)

```
BL_DIST=<egen mapp> node scripts/bygg.mjs            # ca 45 s
BL_DIST=<egen mapp> node scripts/mot-postabrev.mjs   # mot postabrev: 0 delade meningar, < 2 % delade 8-ordsfraser
BL_DIST=<egen mapp> node scripts/unikhet.mjs         # inom sajten: ingen kommun- eller länssida över 40 % mot sitt värsta par
```

`--visa /sökväg` (mot-postabrev) och `--sida /sökväg` (unikhet) visar exakt vilka meningar som krockar.
Text i `data-mall="gemensam"`-block (brödsmulor, metodruta, länklistor) räknas inte i testet inom sajten, men
räknas mot postabrev. Använd inte `data-mall="gemensam"` för att gömma brödtext som borde vara unik.
