// Lägger till testgruppen biblioteken-v2 i seo-test.json (våg 2, 2026-12-03). Kör från sajtens mapp:
//   node scripts/seo/lagg-till-v2.mjs
// Testsidorna saknar i stort sett visningar i GSC än, så kontrollerna väljs efter sidtyp och storlek
// (stadsbibliotek i större kommuner, kommunsidor med många bibliotek), aldrig bland v1:s test- eller
// kontrollsidor, sidor med fördjupning, rättade grunddata eller kommuner som ändrats i v2.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { KAT } from "../../src/site.js";
import { STADSBIBLIOTEK } from "../../src/rost.js";
import { fordjupning } from "../../src/lib/fordjupning.js";

const BAS = "https://biblioteken.nu";
const fil = "seo-test.json";
const grupper = JSON.parse(readFileSync(fil, "utf8")).filter((g) => g.namn !== "biblioteken-v2");
const v1 = new Set(grupper.flatMap((g) => [...g.test, ...g.kontroll]));
const rattade = new Set(Object.keys(JSON.parse(readFileSync("src/data/rattelser.json", "utf8"))));

const testEnhet = ["/stockholm/stockholms-stadsbibliotek/", "/goteborg/goteborgs-stadsbibliotek/", "/uppsala/uppsala-stadsbibliotek/",
  "/lund/lunds-stadsbibliotek/", "/vaxjo/vaxjo-stadsbibliotek/", "/orebro/orebro-bibliotek/", "/halmstad/halmstads-stadsbibliotek/", "/nacka/alta-bibliotek/"];
const testKommun = Object.keys(STADSBIBLIOTEK);
const test = ["/", ...testEnhet, ...testKommun];
const testKommuner = new Set([...testEnhet, ...testKommun].map((h) => h.split("/")[1]));

// Kommuner med v1-testsidor, sammanslagningsförslag (spår C) eller parkerad fördjupning (Älmhult) hålls utanför.
const v1TestKommuner = new Set(grupper.flatMap((g) => g.test).map((u) => u.replace(BAS, "").split("/")[1]));
const undantag = new Set(["kavlinge", "ljungby", "nacka", "upplands-vasby", "simrishamn", "ornskoldsvik", "almhult"]);
const fri = (href) => { const k = href.split("/")[1];
  return !v1.has(BAS + href) && !fordjupning(href) && !testKommuner.has(k) && !v1TestKommuner.has(k) && !undantag.has(k) && existsSync(`dist${href}index.html`); };
const enhetKontroll = KAT.enheter
  .filter((e) => e.typ === "huvudbibliotek" && fri(e.href) && !rattade.has(e.id))
  .map((e) => ({ href: e.href, n: KAT.kommuner.find((k) => k.enheter.includes(e))?.enheter.length ?? 0 }))
  .sort((a, b) => b.n - a.n).slice(0, 2 * testEnhet.length).map((x) => x.href);
const kommunKontroll = KAT.kommuner
  .filter((k) => fri(k.href) && !k.enheter.some((e) => rattade.has(e.id)))
  .sort((a, b) => b.enheter.length - a.enheter.length).slice(0, 2 * testKommun.length).map((k) => k.href);

for (const h of test) if (v1.has(BAS + h)) throw new Error(`${h} finns redan i v1`);
grupper.push({
  namn: "biblioteken-v2",
  sajt: "sc-domain:biblioteken.nu",
  publicerad: null,
  not: "Startsidan saknar jämförbar kontroll. Ändrat i v2 men redan v1-test (räknas inte här): Umeå, Karlstad, Jönköping och Helsingborgs stadsbibliotek.",
  test: test.map((h) => BAS + h),
  kontroll: [...enhetKontroll, ...kommunKontroll].map((h) => BAS + h),
});
writeFileSync(fil, JSON.stringify(grupper, null, 2) + "\n");
console.log(`v2: ${test.length} test, ${enhetKontroll.length + kommunKontroll.length} kontroll`);
console.log(enhetKontroll.join(" "), "\n", kommunKontroll.join(" "));
