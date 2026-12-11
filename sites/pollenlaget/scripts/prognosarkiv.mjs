// Sammanställer Naturhistoriska riksmuseets prognosarkiv per mätort och år: när säsongens första och sista prognos
// gällde, hur många prognoser som gavs ut och när prognosen första gången visade höga halter av ett pollenslag.
// Prognoserna (text och nivåer) är CC BY-ND 4.0: inget i dem ändras och ingen prognostext sparas i aggregatet, bara
// datum och antal (fakta om när prognoserna gavs ut).
//
// Arkivet hämtas EN gång via det dokumenterade API:t (/v1/forecasts, cirka 9 anrop à 1 000, 1 anrop/s) och cachas i
// sites/pollenlaget/data/raw/prognoser.json (gitignorerad). Finns cachen hämtas inget.
//
// Körning (från natverk-roten): node sites/pollenlaget/scripts/prognosarkiv.mjs
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HAR = dirname(fileURLToPath(import.meta.url));
const DATA = join(HAR, "..", "..", "api-data", "data");
const RAW = join(HAR, "..", "data", "raw");
const CACHE = join(RAW, "prognoser.json");
const API = "https://api.pollenrapporten.se/v1";
const UA = "Mozilla/5.0 (compatible; oppna-data-hamtare/1.0)"; // samma som sites/api-data/scripts/lib.mjs

async function hamtaArkiv() {
  if (existsSync(CACHE)) return JSON.parse(readFileSync(CACHE, "utf8"));
  const items = [];
  for (let offset = 0; ; ) {
    const res = await fetch(`${API}/forecasts?offset=${offset}&limit=1000`, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: AbortSignal.timeout(90_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const d = await res.json();
    items.push(...(d.items ?? []));
    offset += (d.items ?? []).length;
    console.log(`${offset} / ${d._meta?.totalRecords}`);
    if (!d.items?.length || offset >= (d._meta?.totalRecords ?? offset)) break;
    await new Promise((r) => setTimeout(r, 1100));
  }
  mkdirSync(RAW, { recursive: true });
  writeFileSync(CACHE, JSON.stringify(items));
  return items;
}

const regioner = JSON.parse(readFileSync(join(DATA, "pollen-regioner.json"), "utf8"));
const { typer } = JSON.parse(readFileSync(join(DATA, "pollen-typer.json"), "utf8"));
const regAvId = new Map(regioner.map((r) => [r.id, r]));
const typAvId = new Map(typer.map((t) => [t.id, t]));

const arkiv = await hamtaArkiv();
const orter = {};
// Bara prognoser med nivåer räknas som prognoser. Meddelanden utan nivåer (vinterbesked i januari, avslutningen i
// september/oktober och vinteruppehållet i november) har isEndOfSeason = true och räknas för sig.
for (const p of [...arkiv].sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)))) {
  const reg = regAvId.get(p.regionId);
  if (!reg || reg.hela_landet || !p.startDate) continue;
  const ar = p.startDate.slice(0, 4);
  const o = ((orter[reg.slug] ??= {})[ar] ??= { antal: 0, forsta: null, sista: null, slut: null, forstaMeddelande: null, avslutad: null, forstaHog: {}, dagarHog: {}, manad: Array(12).fill(0) });
  const harNivaer = (p.levelSeries ?? []).length > 0;
  if (!harNivaer) {
    if (!o.antal && !o.forstaMeddelande) o.forstaMeddelande = p.startDate;
    if (o.antal && !o.avslutad && p.isEndOfSeason) o.avslutad = p.startDate;
    continue;
  }
  o.antal++;
  o.manad[+p.startDate.slice(5, 7) - 1]++;
  if (!o.forsta) o.forsta = p.startDate;
  o.sista = p.startDate;
  if (!o.slut || p.endDate > o.slut) o.slut = p.endDate;
  // Första dag då prognosen visade minst "Höga" (nivå 5 av 7) för ett pollenslag, och antal sådana prognosdagar.
  for (const l of p.levelSeries) {
    const t = typAvId.get(l.pollenId);
    if (!t || l.level < 5) continue;
    const d = String(l.time).slice(0, 10);
    if (!o.forstaHog[t.slug] || d < o.forstaHog[t.slug]) o.forstaHog[t.slug] = d;
    (o.dagarHog[t.slug] ??= new Set()).add(d);
  }
}
for (const ar of Object.values(orter)) for (const o of Object.values(ar)) o.dagarHog = Object.fromEntries(Object.entries(o.dagarHog).map(([s, d]) => [s, d.size]));

const allaAr = [...new Set(Object.values(orter).flatMap((a) => Object.keys(a)))].sort();
writeFileSync(join(HAR, "..", "src", "data", "prognosarkiv.json"), JSON.stringify({
  _meta: {
    skapad: new Date().toISOString().slice(0, 10),
    kalla: "Palynologiska laboratoriet, Naturhistoriska riksmuseet (prognosarkivet, api.pollenrapporten.se /v1/forecasts)",
    licens: "Prognoserna är CC BY-ND 4.0; här finns bara datum och antal, ingen prognostext eller ändrad prognos.",
    ar: allaAr,
    antal: arkiv.length,
    metod: "Per ort och år (prognosens startdatum), bara prognoser med nivåer: antal prognoser och antal per månad, första och sista prognosens startdag, sista giltighetsdag; första meddelandet utan nivåer före första prognosen (vinterbesked) och avslutningsmeddelandet efter den sista; första prognosdag med minst Höga halter (nivå 5 av 7) per pollenslag och antal sådana prognosdagar.",
  },
  orter,
}, null, 1));
console.log(`Klart: ${arkiv.length} prognoser, ${Object.keys(orter).length} orter, år ${allaAr.join(", ")}`);
