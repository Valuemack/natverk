// Tester för närmasteskyddsrum.se: datakopplingar och beräkningar som sidorna bygger på.
// site.js läser data relativt arbetskatalogen, så testet byter till sajtens mapp innan den laddas.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";
import { readdirSync, readFileSync, existsSync } from "node:fs";

const SAJT = join(dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(SAJT);
const m = await import(pathToFileURL(join(SAJT, "src", "site.js")).href);
const { helgdagarAr } = await import(pathToFileURL(join(SAJT, "..", "rodadagar", "src", "lib", "helgdagar.js")).href);

test("provlarm: första helgfria måndagen i mars, juni, september och december", () => {
  const larm = m.provlarm(new Date(Date.UTC(2026, 11, 9)), 8);
  assert.equal(larm.length, 8);
  for (const d of larm) {
    assert.equal(d.getUTCDay(), 1);
    assert.ok([2, 5, 8, 11].includes(d.getUTCMonth()));
    const roda = new Set(helgdagarAr(d.getUTCFullYear()).filter((h) => h.typ === "rod").map((h) => h.datum.toISOString().slice(0, 10)));
    assert.ok(!roda.has(d.toISOString().slice(0, 10)), `${d.toISOString()} är en helgdag`);
    assert.ok(d.getUTCDate() <= 14);
  }
  assert.equal(larm[0].toISOString().slice(0, 10), "2027-03-01");
});

test("pct visar aldrig 0 % för något som finns eller 100 % för något som inte är allt", () => {
  assert.equal(m.pct(0.001), "<1 %");
  assert.equal(m.pct(0.999), ">99 %");
  assert.equal(m.pct(0), "0 %");
  assert.equal(m.pct(1), "100 %");
});

test("SR 15 bilaga A: 140 skyddsrumstätorter, alla kopplade till en kommun", () => {
  assert.equal(m.SR15.orter.length, 140);
  assert.equal(new Set(m.SR15.orter).size, 140);
  for (const [n, kod] of m.SR15_KOMMUN) assert.ok(m.kommunMedKod(kod), `${n} saknar kommun`);
  assert.equal(m.SR15_KOMMUN.get("Boo"), m.KOMMUNER.find((k) => k.namn === "Nacka").kommunkod);
  assert.equal(m.SR15_KOMMUN.get("Visby"), m.KOMMUNER.find((k) => k.namn === "Gotland").kommunkod);
});

test("tätorter: varje skyddsrum i högst en tätort, och nästan alla i någon", () => {
  const sett = new Set();
  for (const t of m.TATORTER) for (const s of t.skyddsrum) { assert.ok(!sett.has(s.nr), `${s.nr} i två tätorter`); sett.add(s.nr); }
  assert.equal(sett.size, m.I_TATORT);
  assert.ok(m.I_TATORT / m.TOTALT.antal > 0.95);
  for (const t of m.TATORTER) if (!t.antal) assert.ok(t.narmast && t.narmast.km >= 0, `${t.namn} saknar närmaste skyddsrum`);
});

test("kommuner: egen sida bara med minst MIN_KOMMUN skyddsrum, och siffrorna går ihop med riket", () => {
  for (const k of m.KOMMUNSIDOR) assert.ok(k.skyddsrum.length >= m.MIN_KOMMUN, k.namn);
  assert.equal(m.KOMMUNER.reduce((a, k) => a + k.skyddsrum.length, 0), m.TOTALT.antal);
  assert.equal(m.LAN.reduce((a, l) => a + l.platser, 0), m.TOTALT.platser);
});

test("sammanslagna län: varje kommun i länet har egen sida eller saknar skyddsrum, och länken går till kommunsidan", () => {
  for (const l of m.LAN.filter((x) => !m.lanEgenSida(x))) {
    for (const k of l.kommuner) assert.ok(k.egenSida || k.antal === 0, `${k.namn} länkar till länssidan, som inte byggs`);
    assert.match(m.lanHref(l), /^\/[a-z0-9-]+\/#[a-z0-9-]+$/);
  }
});

test("storleksklasserna täcker varje skyddsrum exakt en gång", () => {
  for (const s of m.ALLA) assert.equal(m.STORLEK.filter((k) => k.f(s)).length, 1, `${s.nr} (${s.platser})`);
});

// Byggda sidor: inga trasiga uträkningar eller saknade värden i synlig text, och inga mallsträngar i inline-skript
// (Google läser "${…}" i skript som sökvägar och rapporterar dem som 404).
const DIST = join(SAJT, "dist");
const htmlFiler = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? htmlFiler(join(d, e.name)) : e.name.endsWith(".html") ? [join(d, e.name)] : []));
const synlig = (h) => h.replace(/<(script|style|svg|noscript|template)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ");
test("byggda sidor: inget NaN eller undefined i synlig text, inga ${…} i skript", { skip: !existsSync(DIST) && "bygg först" }, () => {
  const fel = [];
  for (const f of htmlFiler(DIST)) {
    const h = readFileSync(f, "utf8");
    const t = synlig(h);
    const m = t.match(/.{0,60}\b(NaN|undefined)\b.{0,30}/);
    if (m) fel.push(`${f.slice(DIST.length)}: …${m[0].trim()}…`);
    if (/href="undefined"|src="undefined"/.test(h)) fel.push(`${f.slice(DIST.length)}: attribut med undefined`);
    if (/<script(?![^>]*application\/ld\+json)[^>]*>[^<]*\$\{/.test(h)) fel.push(`${f.slice(DIST.length)}: mallsträng i skript`);
  }
  assert.deepEqual(fel.slice(0, 10), []);
});

test("sammanslagningar: varje rad har 301 med och utan snedstreck, och frånsidan byggs inte", () => {
  const rader = JSON.parse(readFileSync(join(SAJT, "src", "data", "sammanslagningar.json"), "utf8"));
  const red = readFileSync(join(SAJT, "public", "_redirects"), "utf8");
  for (const { fran, till } of rader) {
    assert.ok(red.includes(`${fran} ${till} 301`), `301 saknas: ${fran}`);
    assert.ok(red.includes(`${fran.replace(/\/$/, "")} ${till} 301`), `301 utan snedstreck saknas: ${fran}`);
    const delar = fran.split("/").filter(Boolean);
    if (delar.length === 1) assert.ok(!m.KOMMUNSIDOR.some((k) => `/${k.slug}/` === fran), `${fran} byggs fortfarande`);
    if (delar.length === 2 && delar[0] !== "lan") assert.ok(!m.ORTER.some((o) => `/${o.kommun.slug}/${o.slug}/` === fran), `${fran} byggs fortfarande`);
  }
});

test("SCB-avstånd: andelarna växer med avståndet och ligger mellan 0 och 1", () => {
  if (!m.SCB) return;
  for (const [kod, s] of Object.entries(m.SCB.kommuner)) {
    const v = [1, 2, 5, 10, 20].map((g) => s.inom[g]);
    assert.ok(v.every((x, i) => x >= 0 && x <= 1 && (i === 0 || x >= v[i - 1])), kod);
    assert.ok(s.inom[20] >= s.inomEgna[20] - 1e-9, kod);
  }
});
