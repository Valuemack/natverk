// Sammanslagningen 2026-12-03: varje gammal URL har exakt ett mål, inga kedjor, och kontroll-/testsidorna i
// seo-test.json slås aldrig ihop. (Att målen och ankarna finns i dist kontrolleras vid bygget, omdirigeringar.mjs.)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { omdirigeringar, helgArLank, klamHref, helgdagHref } from "../src/lib/sammanslagning.js";

const regler = omdirigeringar();
const fran = new Set(regler.map((r) => r.fran));

test("sammanslagning: unika källor, inga kedjor, mål är rätt formade", () => {
  assert.equal(fran.size, regler.length);
  for (const r of regler) {
    assert.ok(!fran.has(r.till.split("#")[0]), `kedja ${r.fran} → ${r.till}`);
    assert.match(r.fran, /^\/[a-z0-9-]+\/(\d{4}\/)?$/);
    assert.match(r.till, /^\/[a-z0-9-]*\/?(#[a-z0-9-]+)?$/);
  }
});

test("sammanslagning: test- och kontrollsidor i seo-test.json slås inte ihop", () => {
  const grupper = JSON.parse(readFileSync(new URL("../seo-test.json", import.meta.url), "utf8"));
  for (const g of grupper) for (const u of [...g.test, ...g.kontroll]) {
    assert.ok(!fran.has(new URL(u).pathname), `${u} får inte omdirigeras`);
  }
});

test("sammanslagning: länkar går direkt till målen", () => {
  const ar = [2025, 2026, 2027, 2028, 2029, 2030];
  assert.equal(helgArLank("langfredagen", 2027, ar), "/pask/#ar-2027");
  assert.equal(helgArLank("midsommardagen", 2027, ar), "/2027/#midsommar");
  assert.equal(helgArLank("annandag-jul", 2026, ar), "/2026/#jul-och-nyar");
  assert.equal(helgArLank("nyarsdagen", 2027, ar), "/2026/#jul-och-nyar");
  assert.equal(klamHref(2027), "/klamdagar/2027/");
  assert.equal(klamHref(2028), "/klamdagar/#ar-2028");
  assert.equal(helgdagHref("paskafton"), "/pask/#paskafton");
  assert.equal(helgdagHref("juldagen"), "/juldagen/");
});
