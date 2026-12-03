# Regler för SEO-byggen i natverk (gäller varje agent)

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

## Rapport (på svenska)
Vad som ändrats, antal sidor före/efter, kvalitet.mjs före/efter, antal 301 och hur de är implementerade, npm test-resultat, vad som inte kunde beläggas.
