// Tester för närmasteskyddsrum.se: datakopplingar och beräkningar som sidorna bygger på.
// site.js läser data relativt arbetskatalogen, så testet byter till sajtens mapp innan den laddas.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";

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

test("storleksklasserna täcker varje skyddsrum exakt en gång", () => {
  for (const s of m.ALLA) assert.equal(m.STORLEK.filter((k) => k.f(s)).length, 1, `${s.nr} (${s.platser})`);
});
