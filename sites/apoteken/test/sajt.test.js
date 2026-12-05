// Tester för den ombyggda apotekssajten: data, adresskonstant och (om sajten är byggd) det färdiga bygget.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, relative, sep } from "node:path";
import { APOTEK, KEDJOR, lageAv, kedjaAv, OVRIGA, MATBUTIK } from "../src/data.js";
import { SAJT_URL } from "../src/konfig.js";

const ROT = fileURLToPath(new URL("..", import.meta.url));
const DIST = join(ROT, "dist");

test("registret läser apotekens delade datafil", () => {
  assert.ok(APOTEK.length > 1000, `${APOTEK.length} apotek`);
  for (const e of APOTEK) {
    assert.ok(e.namn && e.kommun && e.lan, e.id);
    assert.match(e.href, /^\/kedjor\/([a-z-]+\/)?#[a-z0-9-]+$/, e.href);
  }
});

test("varje apotek hamnar på exakt en registersida och slugs är unika där", () => {
  const perSida = new Map();
  for (const e of APOTEK) {
    const [sida, ankare] = e.href.split("#");
    if (!perSida.has(sida)) perSida.set(sida, new Set());
    assert.ok(!perSida.get(sida).has(ankare), `dubbelt ankare ${e.href}`);
    perSida.get(sida).add(ankare);
  }
  assert.equal([...perSida.values()].reduce((t, s) => t + s.size, 0), APOTEK.length);
  assert.equal(perSida.get("/kedjor/").size, OVRIGA.length);
});

test("kedjor och lägen tolkas rätt", () => {
  assert.equal(kedjaAv("Kronans Apotek").slug, "kronans-apotek");
  assert.equal(kedjaAv("Fristående"), null);
  assert.equal(KEDJOR.length, 4);
  assert.equal(lageAv({ namn: "Apotek Hjärtat ICA Maxi Solna" }).id, "ica-maxi");
  assert.equal(lageAv({ namn: "Apoteket Hjorten", gatuadress: "Lasarettsgatan 3" }), null);
  assert.equal(lageAv({ namn: "Apoteket Syrenen", gatuadress: "Huvudentren Gävle sjukhus" }).id, "sjukhus");
  assert.ok(MATBUTIK.every((e) => e.lage.mat));
});

test("sajtens adress finns i en enda konstant som astro.config använder", () => {
  assert.equal(SAJT_URL, "https://ny-doman.invalid");
  const cfg = readFileSync(join(ROT, "astro.config.mjs"), "utf8");
  assert.match(cfg, /import \{ SAJT_URL \} from "\.\/src\/konfig\.js"/);
  assert.match(cfg, /site: SAJT_URL/);
  assert.ok(!existsSync(join(ROT, "public", "_redirects")), "ingen _redirects i public");
  assert.ok(!existsSync(join(ROT, "sammanslagning-utford.csv")), "sammanslagningen är borttagen");
});

// ---------- Bygget ----------
const byggd = existsSync(join(DIST, "index.html"));
const htmlFiler = (d) => readdirSync(d, { withFileTypes: true }).flatMap((x) => x.isDirectory() ? htmlFiler(join(d, x.name)) : x.name.endsWith(".html") ? [join(d, x.name)] : []);
const sokvag = (f) => "/" + relative(DIST, f).split(sep).join("/").replace(/index\.html$/, "");
const SIDOR = byggd ? htmlFiler(DIST).map((f) => ({ url: sokvag(f), html: readFileSync(f, "utf8") })) : [];
const INDEXERBARA = ["/", "/kedjor/", "/kedjor/kronans-apotek/", "/kedjor/apoteket/", "/kedjor/apotek-hjartat/", "/kedjor/doz-apotek/", "/tjanster/", "/apotek-i-matbutiker/", "/om/"];
const huvudtext = (h) => (h.match(/<main[\s\S]*?<\/main>/)?.[0] ?? h).replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]+>/g, " ");

test("bara startsida, hubbar och kedjor med efterfrågan byggs", { skip: !byggd && "sajten är inte byggd" }, () => {
  const sidor = SIDOR.map((s) => s.url).filter((u) => !["/404.html", "/integritet/"].includes(u)).sort();
  assert.deepEqual(sidor, [...INDEXERBARA].sort());
  assert.ok(!existsSync(join(DIST, "_redirects")), "ingen omdirigeringsfil i bygget");
});

test("varje sida: canonical mot SAJT_URL, en CTA, ingen noindex, inget FAQPage, inga spår av gamla domänen", { skip: !byggd && "sajten är inte byggd" }, () => {
  for (const { url, html } of SIDOR) {
    assert.equal((html.match(/id="sticky-cta"/g) ?? []).length, 1, `CTA på ${url}`);
    assert.ok(!/noindex/i.test(html), `noindex på ${url}`);
    assert.ok(!/FAQPage/.test(html), `FAQPage på ${url}`);
    assert.ok(!/apoteken\.nu/i.test(html), `gamla domänen på ${url}`);
    assert.ok(!/\bAI\b/.test(huvudtext(html)), `ordet AI på ${url}`);
    assert.ok(!/natverk\/core|class="(svar|enheter|fakta)"/.test(html), `core-mallens klasser på ${url}`);
    if (url !== "/404.html") assert.ok(html.includes(`<link rel="canonical" href="${new URL(url, SAJT_URL).href}"`), `canonical på ${url}`);
  }
  assert.match(readFileSync(join(DIST, "robots.txt"), "utf8"), new RegExp(`Sitemap: ${SAJT_URL.replace(/\./g, "\\.")}/sitemap-index\\.xml`));
  const sitemap = readFileSync(join(DIST, "sitemap-0.xml"), "utf8");
  for (const u of INDEXERBARA) assert.ok(sitemap.includes(`<loc>${new URL(u, SAJT_URL).href}</loc>`), `${u} saknas i sitemap`);
});

test("länkarna i /apotekslista.json pekar på rader som finns", { skip: !byggd && "sajten är inte byggd" }, () => {
  const lista = JSON.parse(readFileSync(join(DIST, "apotekslista.json"), "utf8"));
  assert.ok(lista.length > 1000);
  const html = new Map(SIDOR.map((s) => [s.url, s.html]));
  for (const x of lista) {
    const [sida, id] = x.h.split("#");
    assert.ok(html.get(sida)?.includes(`id="${id}"`), `saknar ${x.h}`);
  }
});

test("interna länkar pekar på sidor som finns", { skip: !byggd && "sajten är inte byggd" }, () => {
  const finns = new Set(SIDOR.map((s) => s.url));
  for (const { url, html } of SIDOR) {
    for (const [, href] of html.matchAll(/href="(\/[^"#]*)(#[^"]*)?"/g)) {
      if (/\.(svg|json|xml|txt|css|js)$/.test(href) || href.startsWith("/_astro/")) continue;
      assert.ok(finns.has(href), `${url} länkar till ${href}`);
    }
  }
});
