// Tester för Studera som vuxen (sites/komvux). Körs med rotens `npm test`.
// Del 1 prövar regler och data utan bygge. Del 2 prövar den byggda sajten om dist/ finns.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROT = fileURLToPath(new URL("..", import.meta.url));
const { SAJT_URL, KOMMUNER, KOMMUNSIDOR, ENHETER, MIN_VISNINGAR, MIN_ENHETER, AGARE, KONTAKT_EPOST, enhetHref } = await import("../src/grund.js");
const { CSN, taktFor, veckorFor, POANG_VECKA } = await import("../src/fakta.js");

const filer = (d, slut) => readdirSync(d).flatMap((n) => {
  const p = join(d, n);
  return statSync(p).isDirectory() ? filer(p, slut) : p.endsWith(slut) ? [p] : [];
});

// ---------- Regler och data ----------
test("CSN-beloppen summerar till de belopp CSN anger", () => {
  assert.equal(CSN[2026].bidrag + CSN[2026].lan, 3398);
  assert.equal(CSN[2027].bidrag + CSN[2027].lan, 3421);
  assert.equal(CSN[2027].hogreBidrag + CSN[2027].hogreLan, 3421);
});

test("studietakten följer CSN:s poänggränser", () => {
  assert.equal(taktFor(20), 1);
  assert.equal(taktFor(19), 0.75);
  assert.equal(taktFor(15), 0.75);
  assert.equal(taktFor(14), 0.5);
  assert.equal(taktFor(10), 0.5);
  assert.equal(taktFor(9), 0);
});

test("veckor räknas med 20 verksamhetspoäng per heltidsvecka", () => {
  assert.equal(POANG_VECKA, 20);
  assert.equal(veckorFor(1500), 75);
  assert.equal(veckorFor(1500, 0.5), 150);
  assert.equal(veckorFor(2400), 120);
});

test("kommunsidor finns bara där efterfrågan och eget innehåll räcker", () => {
  assert.ok(KOMMUNSIDOR.length >= 1, "minst en kommunsida väntas (Göteborg)");
  for (const k of KOMMUNSIDOR) {
    assert.ok(k.visningar >= MIN_VISNINGAR, `${k.namn}: för få visningar`);
    assert.ok(k.enheter.length >= MIN_ENHETER, `${k.namn}: för få skolenheter`);
  }
  assert.equal(KOMMUNER.length, 290);
});

test("varje skolenhet har ett unikt ankare och en länk", () => {
  const ankare = new Set(ENHETER.map((e) => e.ankare));
  assert.equal(ankare.size, ENHETER.length);
  for (const e of ENHETER.slice(0, 50)) assert.match(enhetHref(e), /^\/kommunerna\/([a-z0-9-]+\/)?#e-/);
});

test("sajten använder inga synliga komponenter eller stilar från packages/core", () => {
  const forbjudet = /@natverk\/core\/(Layout|Guide|Skal|StickyCta|Annons|Faq|Datakallor|bas\.css|stilar\.css|katalog\/)/;
  for (const f of [...filer(join(ROT, "src"), ".astro"), ...filer(join(ROT, "src"), ".js")]) {
    assert.doesNotMatch(readFileSync(f, "utf8"), forbjudet, relative(ROT, f));
  }
});

test("adressen finns bara i en konstant", () => {
  assert.equal(SAJT_URL, "https://ny-doman.invalid");
  assert.match(readFileSync(join(ROT, "astro.config.mjs"), "utf8"), /site: SAJT_URL/);
  const traffar = filer(join(ROT, "src"), ".js").concat(filer(join(ROT, "src"), ".astro"))
    .filter((f) => readFileSync(f, "utf8").includes("ny-doman.invalid")).map((f) => relative(ROT, f).split(sep).join("/"));
  assert.deepEqual(traffar, ["src/grund.js"]);
});

test("omdirigeringslogiken för den gamla domänen är borta", () => {
  for (const p of ["scripts/omdirigeringar.mjs", "data/gamla-url.txt", "data/behall-enheter.json", "test/sammanslagning.test.js"]) {
    assert.equal(existsSync(join(ROT, p)), false, p);
  }
  assert.doesNotMatch(readFileSync(join(ROT, "astro.config.mjs"), "utf8"), /omdirigering|build:done/);
});

test("om-sidan har ägare och kontaktadress", { todo: "AGARE och KONTAKT_EPOST i src/grund.js fylls i av ägaren före publicering" }, () => {
  assert.ok(AGARE && KONTAKT_EPOST);
});

// ---------- Den byggda sajten ----------
const DIST = join(ROT, "dist");
const byggd = existsSync(join(DIST, "index.html"));
const sidor = byggd ? filer(DIST, ".html").map((f) => ({ url: "/" + relative(DIST, f).split(sep).join("/").replace(/index\.html$/, ""), html: readFileSync(f, "utf8") })) : [];
const indexerbara = sidor.filter((s) => !/noindex/.test(s.html));

test("byggd sajt: en genväg (klistrad CTA) per sida och canonical på den nya adressen", { skip: !byggd && "dist saknas" }, () => {
  for (const s of indexerbara) {
    assert.equal((s.html.match(/id="sticky-cta"/g) ?? []).length, 1, `${s.url}: antal genvägar`);
    assert.ok(s.html.includes(`<link rel="canonical" href="${SAJT_URL}${s.url}"`), `${s.url}: canonical`);
  }
});

test("byggd sajt: bara integritet och 404 har noindex", { skip: !byggd && "dist saknas" }, () => {
  const medNoindex = sidor.filter((s) => /noindex/.test(s.html)).map((s) => s.url).sort();
  assert.deepEqual(medNoindex, ["/404.html", "/integritet/"]);
});

test("byggd sajt: inga FAQ-scheman, inga spår av gamla domänen och inte ordet AI", { skip: !byggd && "dist saknas" }, () => {
  for (const s of sidor) {
    assert.doesNotMatch(s.html, /FAQPage/, s.url);
    assert.doesNotMatch(s.html, /komvux\.nu/i, s.url);
    const text = s.html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ");
    assert.doesNotMatch(text, /\bAI\b/, s.url);
  }
  assert.equal(existsSync(join(DIST, "_redirects")), false);
});

test("byggd sajt: sitemap har bara indexerbara sidor på den nya adressen", { skip: !byggd && "dist saknas" }, () => {
  const sm = readFileSync(join(DIST, "sitemap-0.xml"), "utf8");
  const loc = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.ok(loc.every((u) => u.startsWith(SAJT_URL)));
  assert.ok(!loc.some((u) => u.includes("/integritet/")));
  assert.equal(loc.length, indexerbara.length);
});

test("byggd sajt: varje skolenhet har ett ankare och genvägens mål finns", { skip: !byggd && "dist saknas" }, () => {
  const ankare = new Map();
  for (const s of sidor) for (const m of s.html.matchAll(/id="(e-[^"]+)"/g)) ankare.set(m[1], (ankare.get(m[1]) ?? 0) + 1);
  for (const e of ENHETER) assert.equal(ankare.get(e.ankare), 1, `${e.namn}: ankare ${e.ankare}`);
  const mal = JSON.parse(readFileSync(join(DIST, "narmaste.json"), "utf8"));
  for (const x of mal) {
    const [sokvag, id] = x.href.split("#");
    const sida = sidor.find((s) => s.url === sokvag);
    assert.ok(sida && sida.html.includes(`id="${id}"`), x.href);
  }
});
