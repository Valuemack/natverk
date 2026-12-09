// Tester för vindskydden.se (sites/friluft). Körs med `npm test` i natverk/.
// site.js läser data relativt arbetskatalogen, så vi byter till sajtens mapp först.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAPP = join(dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(MAPP);
const S = await import("../src/site.js");

test("noteringar: telefonnummer och e-post visas aldrig", () => {
  const bas = { namn: "Testskydd", typ: "vindskydd" };
  assert.equal(S.notering({ ...bas, beskrivning: "Fint vindskydd, ring Kalle på 070-123 45 67 och boka." }), null);
  assert.equal(S.notering({ ...bas, beskrivning: "Fint vindskydd med eldstad, mejla kalle@example.se" }), null);
  assert.equal(S.notering({ ...bas, beskrivning: "Fint vindskydd med eldstad och ved." }), "Fint vindskydd med eldstad och ved.");
});

test("noteringar: koordinater tas bort, engelska och för korta texter visas inte", () => {
  const bas = { namn: "Testskydd", typ: "vindskydd" };
  assert.equal(S.notering({ ...bas, beskrivning: "Stuga med kamin och dass. 60.118585,14.420942 Nära Ludvika." }), "Stuga med kamin och dass. Nära Ludvika.");
  assert.equal(S.notering({ ...bas, beskrivning: "Nice shelter with a fireplace and a view of the lake" }), null);
  assert.equal(S.notering({ ...bas, beskrivning: "Raststuga" }), null);
});

test("ved: noteringar som säger att ved saknas räknas inte", () => {
  const bas = { namn: "Testskydd", typ: "vindskydd" };
  assert.equal(S.vedINotering({ ...bas, beskrivning: "Bra eldstad vid sjön. Gott om ved." }), true);
  assert.equal(S.vedINotering({ ...bas, beskrivning: "Bra eldstad vid sjön. Ingen ved finns här." }), false);
  assert.equal(S.vedINotering({ ...bas, beskrivning: "Dass, nej Ved, nej Vatten, ja vid sjön." }), false);
  assert.equal(S.vedINotering({ ...bas, beskrivning: "Inget dass eller ved vid vindskyddet." }), false);
});

test("uppdaterad-datum är datauttagets datum, inte byggdagen", () => {
  if (!S.META?.osm_datum) return;
  assert.equal(S.UPPDATERAD, [S.META.osm_datum, S.META.nvr_datum].filter(Boolean).sort().at(-1));
});

const DIST = join(MAPP, "dist");
const sidor = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? sidor(join(d, e.name)) : e.name === "index.html" ? [join(d, e.name)] : []));

test("byggda sidor: ingen areal 0 ha, inga telefonnummer, snabbval på hubbarna", { skip: !existsSync(DIST) && "bygg först" }, () => {
  const filer = sidor(DIST);
  let hubbar = 0;
  for (const f of filer) {
    const h = readFileSync(f, "utf8");
    assert.ok(!/>0 ha</.test(h) && !/>0 hektar</.test(h), `0 ha på ${f}`);
    assert.ok(!/\b07\d-\d{3} \d{2} \d{2}\b/.test(h), `telefonnummer på ${f}`);
    if (/id="snabbval"/.test(h)) hubbar++;
  }
  // län + kommuner + leder + områden har snabbval
  assert.equal(hubbar, S.LANSIDOR.length + S.KOMMUNSIDOR.length + S.LEDER.length + S.OMRADEN.length);
});
