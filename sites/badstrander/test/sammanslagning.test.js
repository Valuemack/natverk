// Sammanslagningen av badplatssidor (2026-12-03): 301-filen och ankarna på kommunsidorna (om sajten är byggd).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const dist = (p) => new URL(`../dist${p}`, import.meta.url);
const fil = dist("/_redirects");
const utford = new URL("../sammanslagning-utford.csv", import.meta.url);
const byggd = existsSync(fil);
const regler = () => readFileSync(fil, "utf8").split("\n").filter((r) => r && !r.startsWith("#")).map((r) => r.split(" "));

test("_redirects håller sig inom Cloudflares gränser och pekar på befintliga sidor", { skip: !byggd && "sajten är inte byggd" }, () => {
  const r = regler();
  const dyn = r.filter(([f]) => /[:*]/.test(f));
  assert.ok(r.length - dyn.length <= 2000, `${r.length - dyn.length} statiska`);
  assert.ok(dyn.length <= 100, `${dyn.length} dynamiska`);
  for (const [fran, till, kod] of r) {
    assert.equal(kod, "301", fran);
    assert.ok(existsSync(dist(`${till}index.html`)), `mål saknas: ${fran} → ${till}`);
    if (!/[:*]/.test(fran)) assert.ok(!existsSync(dist(`${fran}index.html`)), `källan finns som sida: ${fran}`);
  }
  // En dynamisk regel följs alltid hos Cloudflare, så den får inte fånga en badplatssida som finns kvar.
  for (const [fran] of dyn) {
    const kommun = fran.split("/")[1];
    const kvar = readFileSync(dist("/sitemap-0.xml"), "utf8").match(new RegExp(`/${kommun}/[^/<]+/</loc>`, "g"));
    assert.equal(kvar, null, `dynamisk regel för ${kommun} men badplatssidor finns kvar: ${kvar}`);
  }
});

test("varje sammanslagen badplatssida har 301 till kommunsidan och ett ankare där", { skip: (!byggd || !existsSync(utford)) && "sajten är inte byggd" }, () => {
  const r = regler();
  const statiska = new Map(r.filter(([f]) => !/[:*]/.test(f)).map(([f, t]) => [f, t]));
  const dynamiska = new Map(r.filter(([f]) => /[:*]/.test(f)).map(([f, t]) => [f.split("/")[1], t]));
  const alla = readFileSync(utford, "utf8").split(/\r?\n/).slice(1).filter(Boolean);
  const utan = [];
  for (const rad of alla) {
    const [fran, till] = rad.split(";");
    const [kommun, badplats] = fran.split("/").filter(Boolean);
    assert.equal(statiska.get(fran) ?? dynamiska.get(kommun), till, `ingen 301: ${fran}`);
    if (!readFileSync(dist(`${till}index.html`), "utf8").includes(`id="${badplats}"`)) utan.push(fran);
  }
  // En badplats som strukits ur HaV:s register försvinner från kommunsidan; 301 går ändå dit. Fler än 5 % tyder på ändrade slugs.
  assert.ok(utan.length <= alla.length * 0.05, `${utan.length} saknar ankare, t.ex. ${utan.slice(0, 5).join(", ")}`);
});

test("inga interna länkar till sammanslagna sidor", { skip: (!byggd || !existsSync(utford)) && "sajten är inte byggd" }, () => {
  const borta = new Set(readFileSync(utford, "utf8").split(/\r?\n/).slice(1).filter(Boolean).map((r) => r.split(";")[0]));
  const kommuner = new Set([...borta].map((u) => u.split("/")[1]));
  for (const k of kommuner) {
    const h = readFileSync(dist(`/${k}/index.html`), "utf8");
    for (const [, href] of h.matchAll(/href="(\/[^"#]+)"/g)) assert.ok(!borta.has(href), `/${k}/ länkar till ${href}`);
  }
  const sitemap = readFileSync(dist("/sitemap-0.xml"), "utf8");
  for (const u of borta) assert.ok(!sitemap.includes(`${u}</loc>`), `${u} finns i sitemap`);
});
