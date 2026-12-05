// Sidstrukturen och tidsformateringen (src/urval.js) samt att stadstexternas påståenden stämmer mot registret.
import { test } from "node:test";
import assert from "node:assert/strict";
import { dagCell, veckaKort, kandaTider, valjStader, hemAdress, deladeWebbar, MIN_STADSGUIDE } from "../src/urval.js";
import { BUTIKER, KOMMUNER, STADER, sagerMer } from "../src/data.js";

const tider = { mon: "stängt", tue: "11:00-18:00", wed: "11:00-18:00", thu: "11:00-18:00", fri: "11:00-18:00", sat: "10:00-14:00", sun: "stängt" };

test("dagCell och veckaKort", () => {
  assert.equal(dagCell("10:00-18:30"), "10–18.30");
  assert.equal(dagCell("stängt"), "stängt");
  assert.equal(dagCell(null), "?");
  assert.equal(veckaKort({ oppettider: tider }), "tis–fre 11–18; lör 10–14");
  assert.equal(veckaKort({ oppettider: { ...tider, sat: "11:00-18:00", fri: "stängt" } }), "tis–tor 11–18; lör 11–18");
  assert.equal(veckaKort({ oppettider: null }), null);
});

test("kända tider kräver minst en dag med öppet", () => {
  assert.equal(kandaTider({ oppettider: tider }), true);
  assert.equal(kandaTider({ oppettider: { mon: "stängt", tue: null } }), false);
});

test("stadsguide bara från MIN_STADSGUIDE butiker", () => {
  const b = (k, n) => Array.from({ length: n }, () => ({ kommun: k }));
  assert.deepEqual(valjStader([...b("A", MIN_STADSGUIDE), ...b("B", MIN_STADSGUIDE - 1)]), ["A"]);
});

test("butikens hemadress", () => {
  const e = { id: "x" };
  assert.equal(hemAdress(e, { kedja: { slug: "pmu", egenSida: true } }), "/kedjor/pmu/#x");
  assert.equal(hemAdress(e, { kedja: { slug: "lindra", egenSida: false } }), "/kedjor/#x");
  assert.equal(hemAdress(e, { stadSlug: "malmo" }), "/stader/malmo/#x");
  assert.equal(hemAdress(e, {}), "/stader/#x");
});

test("delade webbadresser räknas inte som butikens egen sida", () => {
  assert.deepEqual([...deladeWebbar([{ webb: "a" }, { webb: "a" }, { webb: "b" }])], ["a"]);
});

test("fri tidstext visas bara när den säger mer än tabellen", () => {
  assert.equal(sagerMer("Torsdag jämna veckor 15-18, Lördag 10-13"), true);
  assert.equal(sagerMer("Måndag 10:00-19:00, Tisdag 10:00-19:00"), false);
  assert.equal(sagerMer("Mån-fre 10-18, Lör 10-16, Sön 12-16"), false);
  assert.equal(sagerMer("Hyllie stationsväg 22, Malmö"), false);
});

// Påståenden i src/fakta/stader.js och på kedjeöversikten som kan bli fel när registret uppdateras.
const iKommun = (k) => BUTIKER.filter((e) => e.kommun === k);
const flest = (L, f) => Object.entries(L.reduce((m, e) => { const v = f(e); if (v) m[v] = (m[v] ?? 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1])[0]?.[0];
test("stadstexternas påståenden stämmer mot registret", { skip: !BUTIKER.length && "registret saknas" }, () => {
  const storst = [...KOMMUNER].sort((a, b) => b.butiker.length - a.butiker.length)[0];
  if (STADER.includes("Stockholm")) {
    assert.equal(storst.namn, "Stockholm", "Stockholm har flest butiker");
    assert.equal(flest(iKommun("Stockholm"), (e) => e.stadsdel), "Södermalm", "Södermalm har flest butiker i Stockholm");
  }
  if (STADER.includes("Göteborg")) assert.equal(flest(iKommun("Göteborg"), (e) => e.organisation), "Göteborgs Stadsmission");
  if (STADER.includes("Malmö")) {
    const M = iKommun("Malmö");
    assert.ok(M.filter((e) => !e.kedjaInfo).length > M.filter((e) => e.kedjaInfo).length, "fristående fler än kedjornas i Malmö");
  }
  if (STADER.includes("Linköping")) {
    const L = iKommun("Linköping");
    assert.ok(2 * L.filter((e) => ["Innerstaden", "Tornby"].includes(e.stadsdel)).length > L.length);
  }
  if (STADER.includes("Uppsala")) assert.equal(flest(iKommun("Uppsala"), (e) => e.stadsdel), "Boländerna");
});
