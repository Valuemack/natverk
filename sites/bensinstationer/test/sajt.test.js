// Tester för den ombyggda sajten: datahjälparna och den byggda dist-mappen.
// Dist-testerna hoppas över om sajten inte är byggd (kör `npm run build -w sites/bensinstationer` först).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROT = fileURLToPath(new URL("..", import.meta.url));
const DIST = join(ROT, "dist");
// Datamodulerna läser data/ relativt arbetskatalogen, precis som under bygget.
process.chdir(ROT);
const { SAJT_URL, abs } = await import("../src/konfig.js");
const priser = await import("../src/data/priser.js");
const { kedjorna, andrats } = await import("../src/data/ord.js");

const sidor = (dir = DIST) =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? sidor(p) : f.endsWith(".html") ? [p] : [];
  });
const byggd = existsSync(join(DIST, "index.html"));
const html = byggd ? sidor().map((p) => [p.slice(DIST.length).replaceAll("\\", "/"), readFileSync(p, "utf8")]) : [];
const indexerbara = html.filter(([p, h]) => !p.startsWith("/404") && !h.includes('name="robots" content="noindex'));

test("sajtadressen finns på ett ställe och abs() bygger på den", () => {
  assert.match(SAJT_URL, /^https:\/\/[^/]+$/);
  assert.equal(abs("/diesel/"), `${SAJT_URL}/diesel/`);
});

test("skatteuppdelningen går ihop med priset", () => {
  for (const k of ["bensin95", "diesel"]) {
    const d = priser.delar(k);
    assert.ok(d, `delar(${k}) saknas`);
    assert.ok(Math.abs(d.moms + d.punkt + d.rest - d.pris) < 1e-9, k);
    assert.ok(Math.abs(d.moms - d.pris * 0.2) < 1e-9, `moms ${k}`);
    assert.ok(d.rest > 0 && d.andel > 0.2 && d.andel < 0.8, `rimlig andel ${k}: ${d.andel}`);
  }
});

test("snittpriset ligger inom kedjornas spann", () => {
  for (const k of ["bensin95", "diesel"]) {
    const s = priser.snitt(k), sp = priser.spann(k);
    assert.ok(s != null && sp, k);
    assert.ok(s >= sp.lagst - 0.006 && s <= sp.hogst + 0.006, `${k}: ${s} utanför ${sp.lagst}–${sp.hogst}`);
  }
});

test("språkhjälparna böjer rätt", () => {
  assert.equal(kedjorna(2), "båda kedjorna");
  assert.equal(kedjorna(3), "alla tre kedjorna");
  assert.match(andrats(0.4), /^stigit 0,40 kr$/);
  assert.match(andrats(-0.4), /^sjunkit 0,40 kr$/);
  assert.equal(andrats(0), "legat still");
});

test("byggd sajt: canonical bygger på SAJT_URL", { skip: !byggd && "dist saknas" }, () => {
  for (const [p, h] of indexerbara) {
    const m = h.match(/<link rel="canonical" href="([^"]+)"/);
    assert.ok(m, `canonical saknas på ${p}`);
    assert.ok(m[1].startsWith(`${SAJT_URL}/`), `${p}: ${m[1]}`);
  }
  const sitemap = readFileSync(join(DIST, "sitemap-0.xml"), "utf8");
  assert.ok(sitemap.includes(`<loc>${SAJT_URL}/</loc>`), "startsidan saknas i sitemap");
  assert.ok(!/bensinstationer\.nu|dagensbensinpris\.se/.test(sitemap), "gammal domän i sitemap");
});

test("byggd sajt: exakt en klistrad CTA per sida", { skip: !byggd && "dist saknas" }, () => {
  for (const [p, h] of indexerbara) assert.equal((h.match(/id="sticky-cta"/g) || []).length, 1, p);
});

test("byggd sajt: ingen omdirigering, gammal domän, FAQPage eller ordet AI", { skip: !byggd && "dist saknas" }, () => {
  assert.ok(!existsSync(join(DIST, "_redirects")), "_redirects ska inte finnas");
  for (const [p, h] of html) {
    assert.ok(!h.includes("FAQPage"), `FAQPage på ${p}`);
    assert.ok(!/bensinstationer\.nu|dagensbensinpris\.se/.test(h), `gammal domän på ${p}`);
    const text = h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ");
    assert.ok(!/\bAI\b/.test(text), `ordet AI på ${p}`);
  }
});

test("byggd sajt: unika titlar och en h1 per sida", { skip: !byggd && "dist saknas" }, () => {
  const titlar = new Set();
  for (const [p, h] of indexerbara) {
    const t = h.match(/<title>([^<]*)<\/title>/)?.[1];
    assert.ok(t && !titlar.has(t), `titel på ${p}`);
    titlar.add(t);
    assert.equal((h.match(/<h1[\s>]/g) || []).length, 1, `h1 på ${p}`);
  }
});

test("byggd sajt: stationsfilen för snabbvalet och kartan", { skip: !byggd && "dist saknas" }, () => {
  const s = JSON.parse(readFileSync(join(DIST, "stationer.json"), "utf8"));
  const rader = Array.isArray(s) ? s : s.stationer;
  assert.ok(Array.isArray(rader) && rader.length > 3000, `antal ${rader?.length}`);
  for (const r of rader.slice(0, 50)) {
    const [, , , lat, lon] = r;
    assert.ok(lat > 55 && lat < 69.5 && lon > 10 && lon < 24.5, JSON.stringify(r));
  }
});
