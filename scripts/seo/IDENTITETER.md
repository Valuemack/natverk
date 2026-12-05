# Identitetsregister – varje sajt ska vara sig själv (ägarens krav 2026-12-04)

Syfte: ingen sajt i nätverket får likna en annan så att Google kan läsa dem som en mall i stor skala (doorway pages,
massproducerat innehåll – masterclassen 3.1–3.3). Registret hålls uppdaterat av den som bygger: ändras en sajts
identitet, ändra här först. `node scripts/seo/likhet.mjs` mäter överlapp mellan byggda sajter.

## Det som ALDRIG får delas mellan två sajter
- Synlig layout: sidhuvud, meny, sidfot, kortkomponenter, faktarutor, CTA-komponent, CSS-klassnamn och CSS-fil.
- Text: inga meningar, rubriker, om-texter, metodtexter eller sidfotstexter som återkommer på en annan sajt.
- Typsnittspar och huvudfärg.
- Sidstruktur och URL-mönster (t.ex. inte alla `/<kommun>/<enhet>/`).
- Länkar i sidfot/mallar till andra sajter i nätverket.

## Det som FÅR delas (osynligt för läsaren)
- Datahämtning och datafiler (sites/skolor, sites/osm-data, apotekens pipeline), hjälpfunktioner utan HTML-utdata
  (t.ex. slug, datum, avstånd), byggverktyg.

## Live-sajter (byggda på packages/core – samma skelett, bara färg och logga skiljer)
Risk: de delar layout, CSS-klasser och sidfotsmönster. De vinner i dag, så de differentieras i lugn takt, en åt
gången med mätning – aldrig alla samtidigt.

| Sajt | Ämne | Tema i core | Status |
|---|---|---|---|
| biblioteken.nu | bibliotek per kommun | bibliotek | live, växer |
| simhallar.se | simhallar och badhus | sim | live, stabil |
| parkeringar.nu | parkering per stad | trafik | live, stabil |
| jourapotek.se | apotek öppna kvällar/helger | jour | live, stabil |
| vardcentralen.nu | vårdcentraler | vard | live |
| lekplatserna.nu | lekplatser | natur | live |
| namnsdagaridag.se | namnsdagar | namnsdag | live |
| pollenläget.se | pollen | pollen | live |
| brevladorna.se | brevlådor och postombud | egen React-build | live, växer |

## Nedlagda 2026-12-04 – byggs om internt för nya domäner (svarar 410 på gamla domänen)
Gamla domänen pekas ALDRIG om till den nya. Ingen text återanvänds från den gamla sajten.
Varje ombyggd sajt använder INTE core-komponenterna Layout, Guide, Katalog*, EnhetLista, StickyCta eller bas.css.

| Mapp | Gammal domän | Ny inriktning (en sökintention som kärna) | Uttryck | Typsnitt (systemtypsnitt – inga nya npm-paket) | Färg | Layoutmönster |
|---|---|---|---|---|---|---|
| sites/apoteken | apoteken.nu | Apotekens **tjänster och kedjor**: vad varje apotek erbjuder, kedjejämförelse, receptfritt utanför apotek. Inte "öppet nu/jour" (det är jourapotek.se). | Sakligt uppslagsverk | Charter/Georgia-serif i rubriker + system-ui i text | grafit + salviagrön | Smal textkolumn, register i tabeller, alfabetiskt index |
| sites/bensinstationer | bensinstationer.nu + dagensbensinpris.se | **Bränslepriser**: dagens listpriser, veckopriser, historik och kartan över stationer i andra hand. | Datapanel, siffror först | ui-monospace för siffror + system-ui | nästan svart + signalgul | Instrumentpanel med diagram och nyckeltal, mörkt sidhuvud |
| sites/loppisar | loppisar.nu | **Second hand-butiker per stad och kedja** (Erikshjälpen, Myrorna, PMU, Röda Korset…): öppettider, vad de tar emot. | Varm, lokal tidning | Palatino/Book Antiqua-serif i rubriker + Verdana-text | kräm + tegelröd | Tidningslayout med ingress, stadsguider, kedjesidor |
| sites/forskolor | förskolor.nu | **Förskola per kommun**: kö, avgift/maxtaxa, barngrupper och personal enligt Skolverket. Stockholm och Göteborg som stadsdelssidor. | Lugn, för föräldrar | Trebuchet MS/Avenir, rundad sans, stor grad | dimblå + aprikos | Frågebaserade sektioner, stora tydliga faktakort |
| sites/badstrander | badstränder.se | **Badvattenkvalitet och badplatser** med provsvar per säsong. Lansering våren 2027. | Sommarljus, karta först | Gill Sans/Segoe UI i rubriker + Cambria-text | havsturkos + sand | Karta överst, säsongsöversikt, tidslinje för prover |
| sites/komvux | komvux.nu | **Studera som vuxen**: hur man söker, CSN, behörighet, kurser och kommunens komvux. | Vägledande handbok | Iowan Old Style/Cambria i text + system-ui i rubriker | djup marin + koppar | Steg-för-steg-guider med innehållsförteckning |
| sites/rodadagar | rödadagar.nu | **Röda dagar, klämdagar och ledighetsplanering** per år. | Minimalistisk almanacka | Helvetica Neue/Arial i versaler, tabellsiffror | vitt + kardinalröd | Årskalender i rutnät, få sidor, ingen kommundimension |

## Nya sajter

| Mapp | Arbetsnamn | Inriktning | Uttryck | Typsnitt (systemtypsnitt) | Färg | Layoutmönster |
|---|---|---|---|---|---|---|
| sites/kontanter | Kontantguiden (domän ej köpt) | **Var man tar ut, sätter in och växlar kontanter**: uttagsautomater, ombud, insättning/dagskassa, växlingsställen, sedlar och mynt. Data: PTS register över betaltjänster. | Praktiskt verktyg, sök först | Rockwell/slab-serif i rubriker + Tahoma/Verdana i text | sedelgrön + mässing på ljust mintpapper | Sökruta "närmast mig" överst, kvittoliknande listrader, länsindex i sidokolumn; städer på toppnivå `/<stad>/`, län under `/lan/<lan>/` |

## Ändringslogg
- 2026-12-04: registret skapat; sju sajter nedlagda och tilldelade nya identiteter.
- 2026-12-05: sites/kontanter (kontantsajten) tillagd med egen identitet.
