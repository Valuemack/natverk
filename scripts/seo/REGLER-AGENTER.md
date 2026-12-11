# Regler för SEO-byggen i natverk (gäller varje agent)

Läs också scripts/seo/SIDSTANDARD.md (ägarens sidstandard 2026-12-10: sökord, on-page, tjocklek, unikhet, byggspärr).
Repo: C:\Users\natan\OneDrive\Desktop\Hemsidor möjligheter\natverk (npm workspaces, Astro, delad kod i packages/core). Windows, endast PowerShell. Git: "C:\Program Files\Git\cmd\git.exe" (inte på PATH).

1. Rör bara din egen sajtmapp (sites/<sajt>/). Ändra INTE packages/core om det inte uttryckligen är ditt uppdrag – andra agenter arbetar parallellt. Ingen commit, push, deploy, npm install eller ändring av package-lock.json.
2. Läs SEO-masterclassen C:\Users\natan\OneDrive\Desktop\Kunskap SEO\SEO-masterclass.md och "C:\Users\natan\OneDrive\Desktop\Hemsidor möjligheter\SEO-plan-nummer-ett.md" och följ dem.
3. Bara belagda fakta med källa. Ingen utfyllnad. Ingen upprepad standardtext på flera sidor (om-/metodtext på EN sida). Sikta på ≥1 500 belagda ord per indexerbar sida; räcker inte fakta, slå ihop sidan eller rapportera – fyll aldrig ut.
4. Skriv aldrig ordet "AI" på sajterna. Ingen ny FAQPage-schema. Ingen noindex som lösning. Hämta aldrig data förbi blockeringar, aldrig falsk user agent. Rör aldrig hemligheter (.env, .hemligt). Skriv aldrig ut GSC-nyckeln.
5. Search Console: scripts/seo/gsc.mjs (gsc(sokvag, kropp), sajter()). Kvalitet: node scripts/seo/kvalitet.mjs <sajt> (kör från natverk-roten, efter bygge). Testa: npm test från roten måste gå igenom.
6. Sticky CTA via Layout/Guide/Katalog-propen cta (packages/core/src/StickyCta.astro). En CTA per sida.

## Sammanslagning med 301 (ägaren har godkänt 2026-12-03: "testa på 1–2 kommuner, sedan skala upp direkt")
- Behåll sidor som har egna visningar/klick i Search Console (senaste 3 månaderna) – förstärk dem i stället. Slå ihop tunna sidor utan egen efterfrågan till närmaste starkare sida (kommunsida med ankare #slug, länssida eller guide) där innehållet faktiskt finns kvar.
- Steg 1: genomför för 1–2 kommuner, bygg, kontrollera att varje gammal URL får 301 till en sida som finns och att målsidan visar innehållet (ankaret finns). Steg 2: skala upp till hela förslaget i samma körning.
- Borttagna sidor ska försvinna ur sitemap och interna länkar ska peka direkt på målet (inga länkar till omdirigeringar).
- Cloudflare Pages: _redirects tål högst 2 000 statiska och 100 dynamiska regler. Räcker det inte: använd regler med mönster (splats/placeholders) eller en Pages Function (functions/_middleware.js med en JSON-karta) – inte Bulk Redirects (kräver kontoändring). Följ hur sajten redan gör (t.ex. bensinstationers scripts/omdirigeringar.mjs, brevladornas bygg.mjs).
- Lägg till en testgrupp i sites/<sajt>/seo-test.json för sammanslagningen (test = målsidor, kontroll = orörda jämförbara sidor, publicerad null).
- Skriv vad som slogs ihop i sites/<sajt>/sammanslagning-utford.csv (fran;till;skal).

## Publiceringsspärr – ingen sida blir indexerbar utan att klara detta (ägaren 2026-12-04)
Bakgrund: apoteken, bensinstationer, loppisar, förskolor, badstränder, komvux och rödadagar föll i Google 25–28 nov 2026 på hela sajten samtidigt (plats 49–71). Mönstret stämmer med Googles bedömning av hela sajten (helpful content i core-rankingen, policyn mot massproducerat innehåll, doorway pages – masterclassen 3.1–3.3, 7 steg 6). Ingen kan garantera att en sida aldrig straffas; spärren tar bort de kända orsakerna.

1. **Bytestestet (doorway):** byt ort/namn mot ett annat. Om inget annat på sidan behöver ändras får sidan inte finnas som egen URL. Den blir ett avsnitt på en starkare sida.
2. **Egen data:** varje indexerbar sida har fakta som bara gäller just den (tider, priser, adress, tillgänglighet, statistik) med källa och datum. Mallmeningar räknas inte som innehåll.
3. **Efterfrågan först:** en ny sida får egen URL bara när Search Console eller ett tydligt sökord visar efterfrågan för just den. Annars avsnitt med ankare på kommun-/hubbsidan. Bredda först när kärnan rankar.
4. **Få och tjocka sidor:** sikta på ≥1 500 belagda ord på sidor som ska ranka. Räcker inte fakta: slå ihop, fyll aldrig ut.
5. **Varje sajt är egen:** egen design, egna komponenter i synlig layout, egen röst, egen startsida och egen sidstruktur. Ingen sajt får se ut som en kopia av en annan i nätverket med annat ämne. Ett ämne per domän.
6. **Inga länknätverk:** länka bara mellan nätverkets sajter när det hjälper läsaren på just den sidan, aldrig sidfot/mallar med länkar till alla sajter.
7. **Förtroende:** om-sida med vem som driver sajten, kontakt, källor och metod (på EN sida), samma uppgifter överallt.
8. **Lansering i steg:** ny eller ombyggd sajt publiceras med startsida + hubbar + sidor med efterfrågan. Utöka i omgångar och mät 2–4 veckor mellan omgångarna (seo-test.json).
9. **Bygget stoppar** (kvalitet.mjs/tester) om en indexerbar sida bryter mot punkt 1–4. Tunna sidor åtgärdas med 301 till avsnitt (eller 410 om innehållet inte finns kvar någonstans) – aldrig noindex som lösning, och aldrig att hela sajten tas bort ur Google.

## Tjocka sidor och skyddade rankningar – gäller ALLA nyttosajter (ägaren 2026-12-09)
Gäller biblioteken, simhallar, parkeringar, jourapotek, vardcentralen, namnsdag (namnsdagaridag.se), lekplatserna, pollenlaget, brevladorna och dagensgodanyheter, samt varje ny sajt i nätverket.
1. **Sidor får bara växa.** Ingen ändring får göra en indexerbar sida tunnare, ta bort belagd fakta eller ta bort ett sökord med visningar ur titeln. Före varje push jämförs live mot nytt bygge: ordantal per sida, titlar, H1, URL:er och noindex. Varje sida som tappar ord eller sökord ska ha ett skäl, till exempel en rättad faktauppgift.
2. **Skyddade sidor.** Sidor med klick i Search Console de senaste 90 dagarna, eller på plats 1–5 för en fråga med visningar, behåller titel, H1, meta, URL och svaret högst upp. De får bara byggas ut med mer belagt värde längre ned eller i nya avsnitt.
3. **Varje sida ska vara värdefull och unik.** Bara belagd fakta som gäller just den sidan, med källa och datum. Bytestestet (punkt 1 i spärren) ska klaras. Meningar väljs efter vad som sticker ut på sidan, med kandidatmeningar och trösklar mot riket (mönster: sites/brevladorna/src/brevsidor/components/postombud/oppet.tsx). Samma meningstyp får användas på högst cirka 3 % av sidorna.
4. **Målet är ≥1 500 belagda ord på sidor som ska ranka**, men aldrig med utfyllnad. Räcker inte belagda fakta byggs sidan ut så långt fakta räcker, och sedan rapporteras den. Sidor utan visningar på 3 månader som inte kan bli unika slås ihop enligt 301-reglerna ovan, men bara efter ägarens godkännande.
5. **Indexering.** Sidor med statusen "Upptäckt – inte indexerad" eller "Genomsökt – inte indexerad" prioriteras. De ska få unik lokal data och interna länkar från starka sidor (masterclassen 7B). De skickas inte in igen utan förbättring.
6. **Siffror ska stämma mellan sidor.** Samma uppgift får inte visas olika på två sidor. Antal, tider och status ska komma från en och samma källa i koden.
7. **Fortlöpande arbete.** Skanna Search Console regelbundet och förbättra sidor på plats 4–20 med många visningar (masterclassen 7). Skyddade sidor (punkt 2) behåller titel och H1.

## Rapport (på svenska)
Vad som ändrats, antal sidor före/efter, kvalitet.mjs före/efter, antal 301 och hur de är implementerade, npm test-resultat, vad som inte kunde beläggas.
