// Sammanslagningen 2026-12-03: varje gammal URL leder till en sida som finns (301), ankarna finns på målsidorna,
// sitemapen har bara byggda sidor och inga interna länkar pekar på en omdirigering. Hoppar över om sajten inte är byggd.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROT = fileURLToPath(new URL("..", import.meta.url));
const DIST = join(ROT, "dist");
const byggd = existsSync(join(DIST, "_redirects"));
const sida = (u) => join(DIST, decodeURIComponent(u.split("#")[0]), "index.html");
const gamla = readFileSync(join(ROT, "data/gamla-url.txt"), "utf8").split(/\r?\n/).filter(Boolean);
const regler = () => readFileSync(join(DIST, "_redirects"), "utf8").split("\n").filter((r) => r && !r.startsWith("#")).map((r) => r.split(/\s+/));

test("den frysta listan över gamla URL:er och behållna skolenheter är rimlig", () => {
  assert.equal(gamla.length, 686);
  const behall = JSON.parse(readFileSync(join(ROT, "data/behall-enheter.json"), "utf8")).enheter;
  assert.ok(behall.length > 0 && behall.every((x) => x.visningar >= 1 && /^skv-\d+$/.test(x.id)));
});

test("varje gammal URL finns kvar eller har en 301 till en befintlig sida", { skip: !byggd && "sajten är inte byggd" }, () => {
  const r = regler();
  const fran = new Map(r.map(([f, t]) => [f, t]));
  assert.ok(r.length <= 2000, `${r.length} statiska regler`);
  for (const [f, t, kod] of r) {
    assert.equal(kod, "301", f);
    assert.ok(existsSync(sida(t)), `målet saknas: ${f} → ${t}`);
    assert.ok(!existsSync(sida(f)), `källan finns som sida: ${f}`);
    assert.ok(!fran.has(t.split("#")[0]), `kedja: ${f} → ${t}`);
    const a = t.split("#")[1];
    if (a) assert.ok(readFileSync(sida(t), "utf8").includes(`id="${a}"`), `ankaret saknas: ${f} → ${t}`);
  }
  for (const u of gamla) assert.ok(existsSync(sida(u)) || fran.has(u), `varken sida eller 301: ${u}`);
});

test("sammanslagna skolenheter finns som avsnitt med ankare på kommunsidan", { skip: !byggd && "sajten är inte byggd" }, () => {
  for (const [f, t] of regler()) {
    const d = f.split("/").filter(Boolean);
    if (d.length !== 2 || d[0] === "lan") continue;
    // Enheten kan ha försvunnit ur färsk data från Skolverket: då 301 till kommunsidan utan ankare.
    const finnsKvar = readFileSync(sida(`/${d[0]}/`), "utf8").includes(`id="${d[1]}"`);
    assert.equal(t, finnsKvar ? `/${d[0]}/#${d[1]}` : `/${d[0]}/`, f);
  }
  const start = readFileSync(sida("/"), "utf8");
  for (const [f] of regler().filter(([f]) => f.startsWith("/lan/") && f !== "/lan/gotland/")) assert.ok(start.includes(`id="lan-${f.split("/")[2]}"`), f);
  assert.ok(start.includes('id="guider"'));
});

test("sitemapen och de interna länkarna pekar bara på sidor som finns", { skip: !byggd && "sajten är inte byggd" }, () => {
  const fran = new Set(regler().map(([f]) => f));
  const sm = readdirSync(DIST).filter((f) => /^sitemap-\d+\.xml$/.test(f)).flatMap((f) => readFileSync(join(DIST, f), "utf8").match(/<loc>[^<]+<\/loc>/g) ?? []);
  for (const l of sm) { const u = new URL(l.slice(5, -6)).pathname; assert.ok(existsSync(sida(u)) && !fran.has(u), `sitemap: ${u}`); }
  const filer = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? filer(join(d, e.name)) : e.name === "index.html" ? [join(d, e.name)] : []);
  for (const f of filer(DIST)) {
    for (const [, href] of readFileSync(f, "utf8").matchAll(/href="(\/[^"#?]*)/g)) {
      if (/\.(css|js|json|xml|svg|png|ico|txt|webmanifest)$/.test(href) || href.startsWith("/_astro/")) continue;
      assert.ok(!fran.has(href), `länk till omdirigering ${href} i ${f}`);
      assert.ok(existsSync(sida(href)), `trasig länk ${href} i ${f}`);
    }
  }
});
