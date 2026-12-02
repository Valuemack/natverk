// Bygger en lista på exakt 10 000 sökord för Googles sökordsplanerare ("Få sökvolym och prognoser").
//   node scripts/seo/sokordslista.mjs <utmapp>
// Källor: kommunnamn (SCB via folkmangd.js), enhetsnamn ur sajternas byggda sidor (H1), och nischernas
// sökmönster ur Search Console. Prioritet: allmänna nischord → säsong → stora kommuner → enheter → små kommuner.
// Planeraren tar bara bokstäver, siffror och mellanslag, så allt normaliseras till gemener utan skiljetecken.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FOLKMANGD } from "../../packages/core/src/folkmangd.js";

const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const ut = process.argv[2] ?? rot;
const MAX = 10000;
const norm = (s) => s.toLowerCase().replace(/[–—]/g, " ").replace(/[^a-zåäöéü0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const valda = new Map(); // sökord → nisch
const lagg = (nisch, lista) => { for (const k of lista) { const n = norm(k); if (n.length >= 3 && n.split(" ").length <= 10 && !valda.has(n) && valda.size < MAX) valda.set(n, nisch); } };

// Kommuner sorterade efter folkmängd (störst först)
const kommuner = Object.entries(FOLKMANGD).sort((a, b) => b[1] - a[1]).map(([k]) => k);
const stora = kommuner.slice(0, 100), alla = kommuner;

// Enhetsnamn (H1) ur byggda sidor /<kommun>/<enhet>/
const h1 = (sajt) => {
  const d = path.join(rot, "sites", sajt, "dist");
  if (!fs.existsSync(d)) return [];
  const res = [];
  for (const k of fs.readdirSync(d, { withFileTypes: true })) {
    if (!k.isDirectory() || ["lan", "guider", "om", "_astro", "datakallor", "integritet"].includes(k.name)) continue;
    for (const e of fs.readdirSync(path.join(d, k.name), { withFileTypes: true })) {
      const f = path.join(d, k.name, e.name, "index.html");
      if (!e.isDirectory() || !fs.existsSync(f)) continue;
      const m = fs.readFileSync(f, "utf8").match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
      if (m) res.push(m[1].replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#39;/g, "'").trim());
    }
  }
  return [...new Set(res)];
};

// 1. Allmänna nischord (huvudsidor och samlingssidor)
lagg("apotek", ["apotek", "apotek öppet nu", "apotek nära mig", "närmaste apotek", "apotek öppettider", "apoteket öppettider", "apotek öppet idag", "apotek öppet söndag", "söndagsöppet apotek", "helgöppet apotek", "apotek öppet lördag", "apotek öppet sent", "apotek öppet ikväll", "nattöppet apotek", "apotek dygnet runt", "jourapotek", "jourapotek nära mig", "akut apotek", "sjukhusapotek", "apoteket", "apotek hjärtat", "apotek hjärtat öppettider", "kronans apotek", "kronans apotek öppettider", "apoteket ab", "apoteket öppettider idag", "lloyds apotek", "apotek ica maxi", "apoteket ica maxi", "ica maxi apotek", "apotek hjärtat ica maxi", "apoteket hjärtat ica maxi", "ica apotek", "apotek i ica maxi", "apotek coop", "apotek i matbutik", "receptfria läkemedel", "receptfria läkemedel i butik", "köpa alvedon", "paracetamol butik", "apotek öppet 24 timmar", "apotek öppet efter 22", "apotek telefon", "apotek kundtjänst", "hämta ut recept", "hämta ut medicin åt någon annan", "e recept hämta", "apotekstjänst", "apotekets kundtjänst"]);
lagg("bibliotek", ["bibliotek", "biblioteket", "bibliotek nära mig", "närmaste bibliotek", "biblioteket öppettider", "bibliotek öppettider", "bibliotek öppet idag", "bibliotek öppet söndag", "bibliotek öppet nu", "stadsbibliotek", "stadsbiblioteket", "meröppet bibliotek", "meröppet", "bibliotek meröppet", "lånekort bibliotek", "skaffa lånekort", "bibliotekskort", "fjärrlån", "e böcker bibliotek", "ljudböcker bibliotek", "biblio app", "låna e bok", "låna ljudbok gratis", "bokbuss", "folkbibliotek", "läsesal", "studieplats bibliotek", "bibliotek wifi", "förseningsavgift bibliotek", "låna om bok"]);
lagg("simhall", ["simhall", "simhallen", "simhall nära mig", "närmaste simhall", "simhallen öppettider", "simhall öppettider", "simhall öppet nu", "simhall öppet idag", "simhallen öppettider öppet nu", "badhus", "badhus nära mig", "äventyrsbad", "äventyrsbad nära mig", "äventyrsbad sverige", "50 meters bassäng", "simhall 50 meter", "simhall pris", "simhall entré pris", "simskola", "simskola barn", "simskola vuxen", "babysim", "vattengympa", "simhall med rutschkana", "simhall relax", "simhall bastu", "varmvattenbassäng", "simhall jul", "simhall öppet jul", "simhall öppet nyår", "bad öppet juldagen", "simhall öppet trettondagen"]);
lagg("vårdcentral", ["vårdcentral", "vårdcentralen", "vårdcentral nära mig", "närmaste vårdcentral", "vårdcentral öppettider", "vårdcentral drop in", "drop in vårdcentral", "vårdcentral öppet helg", "vårdcentral öppet lördag", "jourcentral", "närakut", "kvälls och helgmottagning", "byta vårdcentral", "lista sig på vårdcentral", "lista om sig vårdcentral", "kan man gå till vilken vårdcentral som helst", "vårdcentral avgift", "patientavgift vårdcentral", "uteblivet besök avgift", "högkostnadsskydd vård", "frikort vård", "vårdgaranti", "privat vårdcentral", "digital vårdcentral", "bvc", "barnavårdscentral", "barnmorskemottagning", "mvc", "ungdomsmottagning", "1177 vårdcentral"]);
lagg("parkering", ["parkering", "parkering nära mig", "parkeringshus", "parkeringshus nära mig", "billig parkering", "gratis parkering", "långtidsparkering", "pendlarparkering", "infartsparkering", "parkering flygplats", "parkering arlanda", "billig parkering arlanda", "parkering landvetter", "parkering skavsta", "parkering bromma", "parkering sälen", "parkering märsta station", "parkering märsta", "långtidsparkering märsta", "parkering åre", "parkering nordstan", "nordstan parkering", "p hus nordstan", "parkeringshus luleå", "parkering luleå", "parkeringshus göteborg", "parkeringshus stockholm", "parkeringshus malmö", "parkering stockholm city", "boendeparkering", "boendeparkering stockholm", "p skiva", "parkeringsskiva", "parkeringsbot", "överklaga parkeringsbot", "kontrollavgift parkering", "parkeringsapp", "easypark", "parkster", "parkering elbil", "ladda elbil parkering", "parkeringstillstånd rörelsehindrad", "24 timmars regeln parkering", "parkera på gatan regler", "parkering husbil"]);
lagg("lekplats", ["lekplats", "lekplats nära mig", "lekplatser", "naturlekplats", "temalekplats", "äventyrslekplats", "lekpark", "parklek", "lekplats med toalett", "lekplats inomhus", "lekland", "lekplats för små barn", "tillgänglig lekplats", "lekplats med grill", "plaskdamm", "lekplats säkerhet", "lekplatsbesiktning", "bästa lekplatsen"]);
lagg("brevlåda", ["brevlåda", "brevlåda nära mig", "närmaste brevlåda", "postlåda", "postlåda nära mig", "närmaste postlåda", "brevlåda tömningstider", "tömningstider brevlåda", "när töms brevlådan", "brevlåda sen tömning", "brevlåda tömning lördag", "gul brevlåda", "blå brevlåda", "postnord brevlåda", "postnord brevlådor", "brevlådor tas bort", "skicka brev", "porto", "frimärke pris", "hur mycket kostar ett frimärke", "postombud", "postombud nära mig", "närmaste postombud", "paketbox", "paketautomat", "postnord ombud", "postnord företagscenter", "utdelningsdagar postnord", "varannandagsutdelning"]);
lagg("namnsdag", ["namnsdag", "namnsdag idag", "vem har namnsdag idag", "namnsdagar", "namnsdagar idag", "namnsdag imorgon", "namnsdagskalender", "almanacka namnsdagar", "namnsdagar 2026", "namnsdagar 2027", "namnlängd", "namn betydelse", "vanligaste namnen", "vanligaste namnen i sverige", "populäraste namnen 2025", "namnstatistik", "hur många heter", "namnsdag januari", "namnsdag februari", "namnsdag mars", "namnsdag april", "namnsdag maj", "namnsdag juni", "namnsdag juli", "namnsdag augusti", "namnsdag september", "namnsdag oktober", "namnsdag november", "namnsdag december"]);
lagg("röda dagar", ["röda dagar", "röda dagar 2026", "röda dagar 2027", "helgdagar 2026", "helgdagar 2027", "klämdagar 2026", "klämdagar 2027", "är nyårsafton en röd dag", "är julafton en röd dag", "är midsommarafton en röd dag", "nyårsafton helgdag", "julafton helgdag", "när är påsk 2026", "när är påsk 2027", "när är midsommar 2026", "när är midsommar 2027", "trettondedag jul 2027", "kristi himmelsfärd 2026", "pingst 2026", "alla helgons dag 2026", "nationaldagen ledig", "röda dagar i december", "röda dagar jul och nyår", "helgdagar sverige"]);
lagg("jul och nyår", ["apotek öppet julafton", "apotek öppet juldagen", "apotek öppet annandag jul", "apotek öppet nyårsafton", "apotek öppet nyårsdagen", "apotek öppet trettondagen", "apotek jul", "apoteket jul", "apoteket jullen", "apotek öppettider jul", "apotek öppettider nyår", "apotek öppet jul och nyår", "bibliotek öppettider jul", "bibliotek öppet jul", "bibliotek öppet mellandagarna", "simhall öppettider jul", "vårdcentral jul", "vårdcentral öppet mellandagarna", "jourcentral jul", "brevlåda tömning jul", "posten jul", "sista dag skicka julkort", "sista dag posta julklappar", "postnord jul", "post utdelning jul", "post mellandagarna", "parkering jul", "systembolaget öppettider jul", "öppettider jul", "öppettider nyår", "öppettider mellandagarna", "öppettider trettondagen"]);
lagg("förskola", ["förskola", "förskola nära mig", "förskolor", "förskoleplats", "ansöka förskola", "förskola kö", "förskola avgift", "maxtaxa förskola", "inskolning förskola", "pedagogisk omsorg", "dagmamma", "öppen förskola", "allmän förskola", "fritids avgift"]);
lagg("badstrand", ["badplats", "badplats nära mig", "badstrand", "badstrand nära mig", "badplatser", "vattentemperatur", "badtemperatur", "algblomning", "badvatten kvalitet", "hundbad", "nakenbad", "badplats med sandstrand"]);
lagg("komvux", ["komvux", "komvux distans", "komvux ansökan", "komvux kurser", "sfi", "undersköterska utbildning", "komvux undersköterska", "läsa upp betyg", "komplettera gymnasiet", "vuxenutbildning", "studiemedel komvux", "yrkesvux"]);
lagg("bensinstation", ["bensinstation", "bensinstation nära mig", "bensinmack nära mig", "närmaste bensinstation", "bensinmack", "tankstation", "circle k nära mig", "närmaste circle k", "okq8 nära mig", "preem nära mig", "st1 nära mig", "ingo nära mig", "bensinpris", "dieselpris", "bensinpris idag", "billigaste bensin", "obemannad bensinstation", "bensinstation öppet nu", "hvo100", "e85 tankställe"]);
lagg("loppis", ["loppis", "loppis nära mig", "second hand", "second hand nära mig", "secondhand butik", "erikshjälpen", "myrorna", "röda korset second hand", "stadsmissionen second hand", "pmu", "emmaus", "loppis idag", "loppis öppettider", "lämna kläder second hand"]);
lagg("uttagsautomat", ["uttagsautomat", "uttagsautomat nära mig", "bankomat", "bankomat nära mig", "närmaste bankomat", "närmaste uttagsautomat", "ta ut pengar", "ta ut kontanter", "kontantuttag", "uttag i butik", "insättningsautomat", "sätta in pengar", "sätta in kontanter", "dagskassa", "dagskasseinsättning", "bankomat öppet", "växla pengar", "kontanter"]);

// 2. Stora kommuner × nisch (störst först)
const mallar = {
  apotek: (k) => [`apotek ${k}`, `apotek ${k} öppettider`, `jourapotek ${k}`, `apotek öppet ${k}`, `apotek söndag ${k}`],
  bibliotek: (k) => [`bibliotek ${k}`, `${k} bibliotek`, `bibliotek ${k} öppettider`, `stadsbiblioteket ${k}`],
  simhall: (k) => [`simhall ${k}`, `simhallen ${k}`, `simhall ${k} öppettider`, `badhus ${k}`],
  vårdcentral: (k) => [`vårdcentral ${k}`, `vårdcentralen ${k}`, `vårdcentral ${k} öppettider`, `jourcentral ${k}`],
  parkering: (k) => [`parkering ${k}`, `parkeringshus ${k}`, `gratis parkering ${k}`],
  lekplats: (k) => [`lekplats ${k}`, `lekplatser ${k}`],
  brevlåda: (k) => [`brevlåda ${k}`, `postlåda ${k}`, `postombud ${k}`],
  förskola: (k) => [`förskola ${k}`],
  badstrand: (k) => [`badplats ${k}`],
  komvux: (k) => [`komvux ${k}`],
  bensinstation: (k) => [`bensinstation ${k}`, `bensinmack ${k}`],
  loppis: (k) => [`loppis ${k}`, `second hand ${k}`],
  uttagsautomat: (k) => [`bankomat ${k}`, `uttagsautomat ${k}`],
  "jul och nyår": (k) => [`apotek öppet jul ${k}`],
};
for (const k of stora) for (const [n, f] of Object.entries(mallar)) lagg(n, f(k));

// 3. Övriga kommuner × alla nischer (kärnnischerna med två varianter)
const mindre = alla.slice(100);
for (const k of mindre) for (const n of ["apotek", "bibliotek", "simhall", "vårdcentral"]) lagg(n, mallar[n](k).slice(0, 2));
for (const k of mindre) for (const n of ["parkering", "lekplats", "brevlåda", "förskola", "badstrand", "komvux", "bensinstation", "loppis", "uttagsautomat"]) lagg(n, mallar[n](k).slice(0, 1));

// 4. Namnsdagar: "<namn> namnsdag" för alla namnsidor
const namnDir = path.join(rot, "sites", "namnsdag", "dist", "namn");
if (fs.existsSync(namnDir)) for (const d of fs.readdirSync(namnDir)) {
  const f = path.join(namnDir, d, "index.html");
  if (!fs.existsSync(f)) continue;
  const m = fs.readFileSync(f, "utf8").match(/<h1[^>]*>När har (.+?) namnsdag/i);
  if (m) lagg("namnsdag", [`${m[1]} namnsdag`]);
}

// 5. Enheter: simhallar och bibliotek med öppettider, apotek och vårdcentraler med namnet
const enh = (sajt, nisch, fn) => { for (const n of h1(sajt)) lagg(nisch, fn(n)); };
enh("simhallar", "simhall", (n) => [n, `${n} öppettider`]);
enh("biblioteken", "bibliotek", (n) => [n, `${n} öppettider`]);
enh("parkeringar", "parkering", (n) => (/p hus|p-hus|garage|parkeringshus/i.test(n) && !/\d/.test(n) ? [n] : []));
enh("apoteken", "apotek", (n) => [n]);
enh("vardcentralen", "vårdcentral", (n) => [n]);
for (const k of mindre) for (const n of ["apotek", "bibliotek", "simhall", "vårdcentral"]) lagg(n, mallar[n](k).slice(2));

const rader = [...valda];
fs.writeFileSync(path.join(ut, "sokord-10000.txt"), rader.map(([k]) => k).join("\r\n") + "\r\n", "utf8");
fs.writeFileSync(path.join(ut, "sokord-10000-med-nisch.csv"), "sokord;nisch\r\n" + rader.map(([k, n]) => `${k};${n}`).join("\r\n") + "\r\n", "utf8");
const per = {}; for (const [, n] of rader) per[n] = (per[n] ?? 0) + 1;
console.log(`${rader.length} sökord`, per);
