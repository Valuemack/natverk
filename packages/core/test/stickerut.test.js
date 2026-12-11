import { test } from "node:test";
import assert from "node:assert/strict";
import { jamfor, valjKandidater, typTak, ordnaAvsnitt } from "../src/stickerut.js";

test("jamfor: enda i kommunen, flest i länet, topp 10 % i landet", () => {
  const riket = Array.from({ length: 100 }, (_, i) => i); // 0..99
  const j = jamfor(95, { kommun: [95], lan: [95, 10, 20, 30], riket }, { hog: "flest", lag: "färst" });
  assert.deepEqual(j.nivaer.kommun.etiketter, ["enda i kommunen"]);
  assert.deepEqual(j.nivaer.lan.etiketter, ["flest i länet"]);
  assert.deepEqual(j.nivaer.riket.etiketter, ["topp 10 % i landet"]);
  assert.equal(j.nivaer.lan.rang, 1);
  assert.equal(j.nivaer.riket.riktning, "hog");
  assert.ok(j.vikt > 0.9);
  assert.equal(j.riktning, "hog");
});

test("jamfor: lägst, delad plats och normal riktning", () => {
  const j = jamfor(1, { lan: [1, 5, 9, 12] }, { lag: "tidigast" });
  assert.equal(j.nivaer.lan.riktning, "lag");
  assert.deepEqual(j.nivaer.lan.etiketter, ["tidigast i länet"]);
  const d = jamfor(9, { lan: [9, 9, 1, 2] });
  assert.equal(d.nivaer.lan.delad, true);
  assert.deepEqual(d.nivaer.lan.etiketter, ["delar högst i länet"]);
  const m = jamfor(5, { lan: [1, 3, 5, 7, 9] });
  assert.equal(m.nivaer.lan.riktning, "normal");
  assert.equal(m.nivaer.lan.percentil, 0.5);
  assert.equal(m.vikt, 0);
});

test("jamfor: värde som saknas i arrayen läggs till, sammanfattning ger z och kvot", () => {
  const a = jamfor(10, { kommun: [1, 2, 3] });
  assert.equal(a.nivaer.kommun.n, 4);
  assert.equal(a.nivaer.kommun.rang, 1);
  const s = jamfor(9, { riket: { median: 4, p10: 1, p90: 9, n: 2900 } });
  assert.ok(Math.abs(s.nivaer.riket.percentil - 0.9) < 0.01);
  assert.equal(s.nivaer.riket.kvot, 2.25);
  assert.deepEqual(s.nivaer.riket.etiketter, ["topp 10 % i landet"]);
  assert.equal(jamfor(3, {}).vikt, 0);
});

test("valjKandidater: starkast först, maxPerTyp, antal, krav och deterministisk vid lika vikt", () => {
  const k = [
    { typ: "sent", vikt: 2, text: "A" },
    { typ: "sent", vikt: 1.9, text: "B" },
    { typ: "tidigt", vikt: 1.5, text: "C" },
    { typ: "sondag", vikt: 3, text: "D", krav: false },
    { typ: "andel", vikt: 1.5, text: "E" },
    { typ: "noll", vikt: 0, text: "F" },
  ];
  assert.deepEqual(valjKandidater(k, { antal: 3 }).map((x) => x.text), ["A", "E", "C"]);
  assert.deepEqual(valjKandidater(k, { antal: 2, maxPerTyp: 2 }).map((x) => x.text), ["A", "B"]);
  assert.deepEqual(valjKandidater([...k].reverse(), { antal: 3 }).map((x) => x.text), ["A", "E", "C"]);
  assert.deepEqual(valjKandidater([{ typ: "x", vikt: 1, text: "G", krav: () => true }]).map((x) => x.text), ["G"]);
});

test("typTak: en typ på högst andel × sidor, de starkaste sidorna får den, stabilt", () => {
  const sidor = Array.from({ length: 100 }, (_, i) => ({ id: `s${String(i).padStart(3, "0")}`, v: i }));
  const kand = (s) => [
    { typ: "sent", vikt: s.v / 10, text: `Sent i ${s.id}` },
    { typ: "fakta", vikt: 0.1, text: `Fakta ${s.id}` },
  ];
  const t = typTak(sidor, kand, { andel: 0.03, undantag: ["fakta"] });
  assert.equal(t.tak, 3);
  assert.deepEqual(t.perTyp.get("sent"), ["s099", "s098", "s097"]);
  assert.equal(t.tillatet("s099", "sent"), true);
  assert.equal(t.tillatet("s050", "sent"), false);
  assert.equal(t.tillatet("s050", "fakta"), true);
  assert.deepEqual(t.valj(sidor[99]).map((x) => x.typ), ["sent", "fakta"]);
  assert.deepEqual(t.valj(sidor[10]).map((x) => x.typ), ["fakta"]);
  // Omvänd ordning på sidorna ger samma utfall.
  const t2 = typTak([...sidor].reverse(), kand, { andel: 0.03, undantag: ["fakta"] });
  assert.deepEqual(t2.perTyp.get("sent"), t.perTyp.get("sent"));
  // Minst 1 även på små sajter; lika vikt avgörs av nyckeln.
  const sma = typTak([{ id: "b" }, { id: "a" }], () => [{ typ: "x", vikt: 1, text: "t" }]);
  assert.equal(sma.tak, 1);
  assert.deepEqual(sma.perTyp.get("x"), ["a"]);
});

test("ordnaAvsnitt: efter vikt, stabilt, fasta först och sist", () => {
  const a = ["svar", "tider", "karta", "jamforelse", "grannar", "kallor"];
  const v = { jamforelse: 0.9, tider: 0.4, karta: 0.4, svar: 5 };
  assert.deepEqual(ordnaAvsnitt(a, v, { forst: ["svar"], sist: ["kallor"] }), ["svar", "jamforelse", "tider", "karta", "grannar", "kallor"]);
  const obj = [{ id: "a" }, { id: "b" }];
  assert.deepEqual(ordnaAvsnitt(obj, new Map([["b", 1]])).map((x) => x.id), ["b", "a"]);
});
