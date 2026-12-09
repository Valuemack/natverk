// Lägger till testgruppen biblioteken-v4 i seo-test.json (omgång 2, 2026-12-08). Kör från sajtens mapp efter bygget:
//   node scripts/seo/lagg-till-v4.mjs <gsc.json>
// Test = sidor med minst 20 visningar (GSC 28 d) som ändrats i omgång 2: öppettider i meta description,
// ny fördjupning, nya rättade öppettider eller rutan om gemensam webbplats. Kontroll = sidor som inte rörts:
// kontrollsidorna i v1–v3 (de står också i src/data/besk-undantag.json och får ingen ändring).
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const BAS = "https://biblioteken.nu";
const gsc = JSON.parse(readFileSync(process.argv[2], "utf8"));
const grupper = JSON.parse(readFileSync("seo-test.json", "utf8")).filter((g) => g.namn !== "biblioteken-v4");
const undantag = JSON.parse(readFileSync("src/data/besk-undantag.json", "utf8")).sidor;
const NYA_FD = ["/nacka/", "/nacka/dieselverkstadens-bibliotek-ab/", "/linkoping/", "/linkoping/linkopings-stadsbibliotek/",
  "/stockholm/bagarmossens-bibliotek/", "/stockholm/skarholmens-bibliotek/"];
const visn = new Map(gsc.page.map((r) => [r.keys[0].replace(BAS, "").replace(/^http:\/\/biblioteken\.nu/, ""), r.impressions]));
const andrad = (href) => {
  if (undantag[href] !== undefined) return false;
  const f = `dist${decodeURI(href)}index.html`;
  if (!existsSync(f)) return false;
  const h = readFileSync(f, "utf8");
  const besk = h.match(/name="description" content="([^"]*)"/)?.[1] ?? "";
  return NYA_FD.includes(href) || /id="webbplats"/.test(h) || /[Oo]rdinarie tider: (mån|tis|ons|tors|fre|lör|sön)|[Tt]illfälligt stängt/.test(besk);
};
const test = [...visn].filter(([href, v]) => v >= 20 && andrad(href)).sort((a, b) => b[1] - a[1]).map(([href]) => BAS + href);
// Sidor i v1–v3 som omgång 2:s rättelser ändrade (tabellen på kommunsidan). De räknas inte som orörda kontroller.
// Listan står i v1–v3-gruppernas fält paverkade_2026_12_08 (bygge med omgång 1:s rättelser jämfört med nuvarande).
const PAVERKADE = [...new Set(grupper.flatMap((g) => (g.paverkade_2026_12_08 ?? []).map((x) => x.url)))];
const kontroll = [...new Set(grupper.flatMap((g) => g.kontroll))].filter((u) => !PAVERKADE.includes(u));
const ny = {
  namn: "biblioteken-v4",
  sajt: "sc-domain:biblioteken.nu",
  publicerad: null,
  not: "Omgång 2 (2026-12-08, rättad efter granskning): ordinarie öppettider i meta description där sidan inte är undantagen, sex nya fördjupningar med egna titlar (bl.a. ny titel på /nacka/dieselverkstadens-bibliotek-ab/: 2026-12-09 «Dieselverkstadens bibliotek i Sickla: öppettider, vägen dit», KB:s tider mån–fre 9–19, lör 10–17, sön 12–17 med källrad i stället för OSM:s kulturhustider, meta med tiderna och vägen dit), rättade grunddata och rutan om gemensam bibliotekswebbplats på kommunsidor. Beskrivningar och titlar på v1–v3-sidorna rördes inte (src/data/besk-undantag.json), men omgång 2:s rättelser (nya rättade tider, telefon, postnummer, adressrensning) ändrade innehållet på en del av dem, oftast i närliggandelistor och kommuntabeller. Rättelser med kallaBlockerad används som förut (ägarbeslut 2026-12-09). Exakt lista per grupp i fältet paverkade_2026_12_08 (bygge med omgång 1:s kod och rättelser jämfört med nuvarande, samma grunddata). Räkna bort de sidorna när v1–v3 utvärderas; de är också borttagna ur v4:s kontroller. Urval på GSC 2026-11-10–2026-12-08 (28 dagar, senaste data). Sätt publicerad när ändringen är live.",
  test,
  kontroll,
};
writeFileSync("seo-test.json", JSON.stringify([...grupper, ny], null, 2) + "\n");
console.log(`test ${test.length}, kontroll ${kontroll.length}`);
