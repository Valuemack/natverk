// Låser siffrorna som står i löptext (src/data/arstexter.js och helgsidorna). Ändras beräkningen
// så att en mening blir fel, ska testet falla innan sidan byggs om.
import { test } from "node:test";
import assert from "node:assert/strict";
import { iso, datum } from "@natverk/core/datum.js";
import { klamdagar, arbetsdagar, rodaPaHelg, flaggdagar, bryggor, veckorIAr, riksdagsval, langledigheter } from "../src/lib/almanacka.js";
import { julsasong, pask, midsommar, arbetsdagarMellan, sistaFore, forstaEfter } from "../src/lib/sasong.js";
import { tagna, spann } from "../src/lib/form.js";
import { ARSTEXTER } from "../src/data/arstexter.js";

const k = (y) => klamdagar(y).map((x) => iso(x.datum));

test("årstexterna: röda dagar på vardag och helg", () => {
  assert.deepEqual([2026, 2027, 2028].map((y) => [rodaPaHelg(y).vardag.length, rodaPaHelg(y).helg.length]), [[7, 6], [5, 8], [8, 5]]);
});

test("årstexterna: arbetsdagar, timmar och veckor", () => {
  const t = (y) => arbetsdagar(y).totalt;
  assert.deepEqual([t(2026).arbetsdagar, t(2027).arbetsdagar, t(2028).arbetsdagar], [251, 253, 251]);
  assert.deepEqual([t(2026).timmar, t(2027).timmar, t(2028).timmar], [2008, 2024, 2008]);
  assert.deepEqual([veckorIAr(2026), veckorIAr(2027), veckorIAr(2028)], [53, 52, 52]);
  const m = (y) => arbetsdagar(y).manader.map((x) => x.arbetsdagar);
  assert.equal(Math.max(...m(2026)), 23); assert.equal(m(2026)[6], 23); assert.equal(m(2026)[4], 19); assert.equal(Math.min(...m(2026)), 19);
  assert.equal(m(2027)[0], 19); assert.equal(Math.min(...m(2027)), 19);
  for (const i of [3, 6, 7, 8, 10]) assert.equal(m(2027)[i], 22);
  assert.equal(m(2028)[3], 18); assert.equal(m(2028)[2], 23); assert.equal(m(2028)[7], 23); assert.equal(Math.max(...m(2028)), 23);
  assert.equal(arbetsdagar(2028).totalt.aftnar, 1);
});

test("årstexterna: klämdagar", () => {
  assert.deepEqual(k(2026), ["2026-01-02", "2026-01-05", "2026-05-15"]);
  assert.deepEqual(k(2027), ["2027-05-07"]);
  assert.deepEqual(k(2028), ["2028-01-07", "2028-05-26", "2028-06-05"]);
  assert.equal(klamdagar(2028).find((x) => iso(x.datum) === "2028-06-05").orsak, "Sveriges nationaldag");
});

test("årstexterna: bryggor som nämns", () => {
  const har = (y, fran, till, n) => bryggor(y).some((b) => iso(b.fran) === fran && iso(b.till) === till && b.k === n);
  assert.ok(har(2026, "2026-01-03", "2026-01-11", 4));
  assert.ok(har(2026, "2026-05-09", "2026-05-17", 4));
  assert.ok(har(2026, "2026-12-24", "2027-01-03", 3));
  assert.ok(har(2027, "2027-01-06", "2027-01-10", 2));
  assert.ok(har(2027, "2027-12-24", "2028-01-02", 4));
  assert.ok(har(2028, "2028-04-14", "2028-05-01", 9));
  assert.ok(har(2028, "2028-06-03", "2028-06-06", 1));
  assert.ok(har(2028, "2028-12-23", "2029-01-01", 3));
});

test("årstexterna: långhelger och val", () => {
  const l = (y) => langledigheter(y).map((p) => `${iso(p.fran)}/${p.dagar}`);
  assert.ok(l(2026).includes("2026-12-24/4") && l(2026).includes("2026-12-31/4"));
  assert.ok(l(2027).includes("2027-12-24/3"));
  assert.ok(l(2028).includes("2028-12-23/4"));
  assert.equal(iso(riksdagsval(2026)), "2026-09-13");
  assert.equal(riksdagsval(2027), null); assert.equal(riksdagsval(2028), null);
  assert.equal(iso(riksdagsval(2030)), "2030-09-08");
});

test("flaggdagar enligt SFS 2023:516: 17 fasta/beräknade + valdag", () => {
  assert.equal(flaggdagar(2027).length, 17);
  assert.equal(flaggdagar(2026).length, 18);
  assert.ok(flaggdagar(2027).some((f) => iso(f.datum) === "2027-05-29" && f.namn === "Veterandagen"));
  // Alla helgons dag och Gustav Adolfsdagen samma dag 2027
  assert.ok(flaggdagar(2027).some((f) => iso(f.datum) === "2027-11-06"));
});

test("jul och nyår: siffror på julsidan", () => {
  const j = [2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035, 2036].map(julsasong);
  const efterVd = (vd) => j.filter((x) => x.julafton.getUTCDay() === vd);
  for (const x of [...efterVd(1), ...efterVd(3)]) assert.equal(x.julhelg.dagar, 5, String(x.y));
  for (const x of [...efterVd(4), ...efterVd(0)]) assert.equal(x.julhelg.dagar, 4, String(x.y));
  for (const x of [...efterVd(2), ...efterVd(5), ...efterVd(6)]) assert.equal(x.julhelg.dagar, 3, String(x.y));
  for (const x of [...efterVd(2), ...efterVd(3)]) assert.equal(x.helaSpannet.ta.length, 4, String(x.y));
  assert.equal(julsasong(2033).helaSpannet.ta.length, 8);
  assert.deepEqual([2026, 2027, 2028].map((y) => julsasong(y).mellan.length), [3, 4, 3]);
  // Exemplet 21 december 2026–3 januari 2027 kostar sex semesterdagar
  assert.equal(arbetsdagarMellan(datum(2026, 12, 21), datum(2027, 1, 3)).length, 6);
  assert.equal(iso(sistaFore(datum(2026, 12, 24))), "2026-12-23");
  assert.equal(iso(forstaEfter(datum(2027, 1, 6))), "2027-01-07");
});

test("påsk: siffror på påsksidan", () => {
  const lang = Array.from({ length: 30 }, (_, i) => pask(2016 + i));
  assert.equal(iso(lang.reduce((a, b) => (b.dagIAr < a.dagIAr ? b : a)).paskdagen), "2035-03-25");
  assert.equal(iso(lang.reduce((a, b) => (b.dagIAr > a.dagIAr ? b : a)).paskdagen), "2038-04-25");
  assert.equal(iso(pask(2038).kristi), "2038-06-03");
  for (const y of [2026, 2027, 2028]) {
    assert.ok(pask(y).bryggor.some((b) => b.k === 4 && b.dagar === 10), String(y));
    assert.ok(pask(y).bryggor.some((b) => b.k === 8 && b.dagar === 16), String(y));
  }
  // Påsken 2027 är den tidigaste sedan 2016
  const tidigare = [...lang].reverse().find((x) => x.y < 2027 && x.dagIAr <= pask(2027).dagIAr);
  assert.equal(tidigare.y, 2016);
});

test("midsommar: vecka 26 bara 2032 och 2060 under 2024–2060, och semesterkostnad", () => {
  const v26 = [];
  for (let y = 2024; y <= 2060; y++) { const m = midsommar(y); if (iso(m.afton) && veckaAv(m.afton) !== 25) v26.push(y); }
  assert.deepEqual(v26, [2032, 2060]);
  for (const y of [2026, 2027, 2028]) {
    const man = new Date(midsommar(y).afton.getTime() - 4 * 864e5);
    assert.equal(arbetsdagarMellan(man, new Date(man.getTime() + 27 * 864e5)).length, 19);
    const efter = new Date(man.getTime() + 7 * 864e5);
    assert.equal(arbetsdagarMellan(efter, new Date(efter.getTime() + 27 * 864e5)).length, 20);
  }
});

test("formattering", () => {
  assert.equal(spann(datum(2026, 3, 28), datum(2026, 4, 6)), "28 mars–6 april");
  assert.equal(spann(datum(2026, 12, 24), datum(2027, 1, 3)), "24 december 2026–3 januari 2027");
  assert.equal(tagna([datum(2026, 12, 28), datum(2026, 12, 29), datum(2026, 12, 30), datum(2027, 1, 4), datum(2027, 1, 5)]), "28–30 december och 4–5 januari");
});

test("årstexterna finns för alla årssidor", () => {
  for (const y of [2026, 2027, 2028]) {
    assert.ok(ARSTEXTER[y]?.ingress && ARSTEXTER[y].titel.length <= 65);
    assert.ok(!/\bAI\b/.test(JSON.stringify(ARSTEXTER[y])));
  }
});

import { isoVecka } from "@natverk/core/datum.js";
function veckaAv(d) { return isoVecka(d).vecka; }
