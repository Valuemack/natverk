// Kontroller av den byggda sajten (hoppas över om dist saknas): publiceringsspärren, länkar och ankare,
// adressen i en konstant, inga omdirigeringar och inga förbjudna inslag.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SAJT_URL } from "../src/sajt.js";

const DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../dist");
const finns = fs.existsSync(DIST);
const skip = !finns && "sajten är inte byggd";
const filer = [];
if (finns) (function ga(d) { for (const x of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, x.name); if (x.isDirectory()) ga(p); else if (x.name.endsWith(".html")) filer.push(p); } })(DIST);
const sidor = new Map(filer.map((p) => [("/" + path.relative(DIST, p).split(path.sep).join("/")).replace(/index\.html$/, "").replace(/\.html$/, "/"), fs.readFileSync(p, "utf8")]));
const ids = (h) => [...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
const main = (h) => (h.match(/<main[\s\S]*?<\/main>/)?.[0] ?? "").replace(/<(script|style|nav)[\s\S]*?<\/\1>/g, " ");
const ord = (h) => main(h).replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/g, " ").split(/\s+/).filter((w) => /[a-zåäö0-9]/i.test(w)).length;
const indexerbar = (u) => !/^\/(404|integritet)\//.test(u);

test("inga omdirigeringar för den gamla domänen", { skip }, () => {
  assert.ok(!fs.existsSync(path.join(DIST, "_redirects")));
  for (const [u, h] of sidor) assert.ok(!/loppisar\.nu/i.test(h), `gamla domänen nämns på ${u}`);
});

test("canonical och sitemap använder SAJT_URL", { skip }, () => {
  for (const [u, h] of sidor) {
    if (u === "/404/") continue;
    assert.ok(h.includes(`<link rel="canonical" href="${new URL(u, SAJT_URL).href}"`), `canonical på ${u}`);
  }
  const sm = fs.readFileSync(path.join(DIST, "sitemap-0.xml"), "utf8");
  for (const loc of sm.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    assert.ok(loc[1].startsWith(SAJT_URL), loc[1]);
    assert.ok(sidor.has(new URL(loc[1]).pathname), `sitemap pekar på sida som saknas: ${loc[1]}`);
  }
});

test("publiceringsspärren: varje indexerbar sida har en CTA, källa och minst 1 500 ord (om-sidan undantagen)", { skip }, () => {
  for (const [u, h] of sidor) {
    assert.equal((h.match(/id="sticky-cta"/g) ?? []).length, u === "/404/" ? 1 : 1, `CTA på ${u}`);
    if (!indexerbar(u)) continue;
    assert.ok(/Käll(a|or)/.test(main(h)), `källa saknas på ${u}`);
    if (u !== "/om-sajten/") assert.ok(ord(h) >= 1500, `${u} har ${ord(h)} ord`);
  }
});

test("unika titlar, H1 och id:n", { skip }, () => {
  const t = new Set(), h1 = new Set();
  for (const [u, h] of sidor) {
    const ti = h.match(/<title>([^<]*)/)[1], hh = h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1];
    assert.ok(!t.has(ti) && !h1.has(hh), `dubblett på ${u}`);
    assert.ok(ti.length <= 65, `titel för lång på ${u}`);
    t.add(ti); h1.add(hh);
    const I = ids(h);
    assert.equal(new Set(I).size, I.length, `dubbla id på ${u}: ${I.filter((x, i) => I.indexOf(x) !== i).slice(0, 3)}`);
  }
});

test("alla interna länkar och ankare finns", { skip }, () => {
  const idMap = new Map([...sidor].map(([u, h]) => [u, new Set(ids(h))]));
  const fel = [];
  for (const [fran, h] of sidor) {
    for (const m of h.matchAll(/href="([^"]+)"/g)) {
      const l = m[1].replace(/&amp;/g, "&");
      if (/^(https?:|mailto:|tel:)/.test(l) || l.startsWith("/_astro/") || /\.(svg|xml|json|txt)$/.test(l)) continue;
      const [p, a] = l.split("#");
      const mal = p === "" ? fran : p;
      if (!idMap.has(mal)) { fel.push(`${fran} → ${l} (sida saknas)`); continue; }
      if (a && !idMap.get(mal).has(decodeURIComponent(a))) fel.push(`${fran} → ${l} (ankare saknas)`);
    }
  }
  assert.deepEqual(fel.slice(0, 10), []);
});

test("närmaste-listan pekar på butiker som finns", { skip }, () => {
  const lista = JSON.parse(fs.readFileSync(path.join(DIST, "narmaste.json"), "utf8"));
  assert.ok(lista.length > 100);
  for (const b of lista) {
    const [p, a] = b.h.split("#");
    assert.ok(sidor.has(p) && ids(sidor.get(p)).includes(a), `saknas: ${b.h}`);
  }
});

test("inga förbjudna inslag: ordet AI, FAQPage, noindex, core-layoutens klasser", { skip }, () => {
  for (const [u, h] of sidor) {
    const text = h.replace(/<(script|style)[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ");
    assert.ok(!/(^|[^\p{L}])AI([^\p{L}]|$)/u.test(text), `ordet AI på ${u}`);
    assert.ok(!/FAQPage/.test(h), `FAQPage på ${u}`);
    assert.ok(!/name="robots"[^>]*noindex/.test(h), `noindex på ${u}`);
    assert.ok(!/class="[^"]*\b(sticky-cta|enheter|svar)\b/.test(h), `core-klass på ${u}`);
  }
});
