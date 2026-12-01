# Brevsidorna

Sidorna om brevlådor, postombud, porto och postutdelning (och senare guider) är färdig HTML som genereras vid
byggtid, som namnsdagssidorna. Appen räknar inget vid anrop.

| Mapp / fil | Innehåll |
| --- | --- |
| `src/brevsidor/` | Sidmallar, komponenter och öar (interaktiva delar) |
| `src/brevsidor/fas.ts` | **Listan över vilka sidor som publiceras** (etapper) |
| `src/brevsidor/generera/` | Generatorn och sammanslagningen med de tidigare sidorna på samma URL |
| `src/content/brevsidor/data/` | Indata: brevlådor, ombud, kommuner, län, porto (kopierat från `postabrev-brev`) |
| `public/data/brevlador-min.json`, `ombud-min.json` | Små dataset som "nära mig"- och sökfunktionerna hämtar i webbläsaren |
| `public/data/brevsidor/*.json` | Genererade sidor, en fil per URL (`/brevlada/stockholm` → `brevlada__stockholm.json`) |
| `src/content/brevsidor/index.json` | Register över publicerade sidor (routes, 404 och sitemap läser det) |
| `src/lib/brevsidor/sidor.ts`, `src/components/brevsidor/BrevsidaView.tsx` | Lat laddning och visning |

## Generera om sidorna

```
node scripts/generate-brevsidor.mjs
```

Gör det när mallar, data, etapplistan eller de tidigare sidornas texter i `src/lib/content-pages/` (brevlada,
postombud, porto, postutdelning) ändras. Skriptet varnar för title över 60 tecken och description utanför 140–160.
Kör också om skriptet minst varje månad så att datum ("senast uppdaterad", "kontrollerad") följer datan.

## Uppdatera datan

Brevlådorna bygger på PostNords brevlådelista (sparas lokalt i `kalldata/`, checkas inte in).

1. `python scripts/lista-till-json.py` när en ny lista kommer.
2. `node scripts/hamta-tider.mjs` hämtar läge och tömningsdagar per lådnummer till `.cache/` (med tillstånd, ärlig User-Agent, artigt tempo).
3. `node scripts/sla-ihop-tider.mjs` skriver `src/content/brevsidor/data/` och `public/data/brevlador-min.json`.
4. `npm run build`, sedan `node scripts/unikhet.mjs` och `node scripts/mot-postabrev.mjs`.

Postombuden kommer från OpenStreetMap (ODbL) och kräver attribution på sajten.

## Publicera nästa etapp

Etapp 1 är de URL:er som redan fanns på postabrev.se plus länssidorna. Övriga kommunsidor och nya guider ligger i
etapp 2. En sida som inte är publicerad får ingen fil, ger 404, finns inte i sitemap och ingen sida länkar till den
(länkarna tas bort av generatorn, kommunen finns kvar som avsnitt med ankare på länssidan).

För att publicera etapp 2: ändra `PUBLICERADE_FASER` i `src/brevsidor/fas.ts` till `[1, 2]` och generera om.
Routes för etapp 2 finns redan (`/brevlada/$stad`, `/postombud/$stad`, `/porto/$sida`, `/postutdelning/$sida`,
`/guider/$slug`).

## Rapporter om fel

Formuläret för felrapporter (`src/brevsidor/islands/BrevladaRapportera.tsx`) skickar bara om
`VITE_RAPPORT_URL` är satt. Utan den visas en länk till /kontakt. Förslag på mottagare och moderering finns i
`RAPPORT-BACKEND.md`.

## Kartan

`scripts/generate-brevsidor.mjs` skriver också `public/data/karta/<sida>.json` (punkterna för kommun- och länssidornas
karta, `[lat, lon, rubrik, underrad, rad 1, rad 2]`). Nära mig-sidorna använder `public/data/brevlador-min.json` och
`ombud-min.json`. Kartan (`src/brevsidor/islands/Karta.tsx`) laddar MapLibre GL och kartplattor från OpenFreeMap
(`tiles.openfreemap.org`, fri för kommersiellt bruk, kräver källangivelse) först när den scrollas fram eller öppnas.
Använd inte tile.openstreetmap.org: OSMF:s plattpolicy tillåter inte den sortens trafik från en kommersiell sajt.
MapLibre ligger färdigbyggt i `public/vendor/maplibre-gl-5.6.0/` (kopierat ur npm-paketet, med licensen) och laddas
med en script-tagg, så att Vite inte buntar biblioteket; det håller bygget inom Nodes standardminne.

Sidorna ligger som statiska filer i `public/data/brevsidor/`, inte i serverbundlen. Servern läser dem via
Cloudflares ASSETS-bindning (lokalt i `vite dev` från disken) och cachar dem per isolat; i webbläsaren hämtas
samma fil med `fetch` vid klientnavigering.
