// Tester för snödjupet.se (sites/vinter). Datadelen körs alltid; kontrollerna av den byggda sajten bara när dist finns.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join, dirname, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROT = join(dirname(fileURLToPath(import.meta.url)), "..");
const D = JSON.parse(readFileSync(join(ROT, "data", "vinter.json"), "utf8"));
const P = JSON.parse(readFileSync(join(ROT, "data", "platser.json"), "utf8"));
// Sammanslagna orter (src/data/sammanslagningar.json) har ingen egen sida; övriga orter i platser.json har det.
const SAMMAN = JSON.parse(readFileSync(join(ROT, "src", "data", "sammanslagningar.json"), "utf8"));
const EGNA = P.platser.filter((p) => !SAMMAN.some((x) => x.fran === `/${p.slug}/`));

test("data: varje ortssida har en station med minst fem fullständigt mätta vintrar", () => {
  const byId = new Map(D.stationer.map((s) => [s.id, s]));
  for (const p of P.platser) {
    const s = byId.get(p.stationId);
    assert.ok(s, `${p.slug}: station saknas`);
    assert.ok((s.stat?.antalSasonger ?? 0) >= 5, `${p.slug}: för kort mätserie`);
  }
});

test("data: dagar med djup snö är rimliga (10 cm ≥ 25 cm ≥ 50 cm, högst 366)", () => {
  for (const s of D.stationer.filter((x) => x.stat)) {
    const { dagar10: a, dagar25: b, dagar50: c, snodagarPerSasong: n } = s.stat;
    if (a == null) continue;
    assert.ok(a >= b && b >= c && c >= 0, `${s.namn}: ${a}/${b}/${c}`);
    assert.ok(a <= 366 && n <= 366, `${s.namn}: för många dagar`);
    for (const v of s.stat.sasonger) assert.ok(v.d10 <= v.snodagar, `${s.namn} ${v.s}: d10 > snödagar`);
  }
});

const DIST = join(ROT, "dist");
const byggd = existsSync(join(DIST, "index.html"));
const filer = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => { const p = join(d, e.name); return e.isDirectory() ? filer(p) : e.name === "index.html" ? [p] : []; });
const sidor = byggd ? filer(DIST).map((f) => ({ url: "/" + relative(DIST, f).split(sep).join("/").replace(/index\.html$/, ""), html: readFileSync(f, "utf8") })) : [];

test("byggd sajt: ingen FAQPage, inget ordet AI, ingen noindex utöver integritetssidan", { skip: !byggd && "dist saknas" }, () => {
  for (const s of sidor) {
    assert.doesNotMatch(s.html, /FAQPage/, `${s.url}: FAQPage`);
    assert.doesNotMatch(s.html.replace(/<[^>]+>/g, " "), /\bAI\b/, `${s.url}: ordet AI`);
    if (s.url !== "/integritet/") assert.doesNotMatch(s.html, /name="robots" content="noindex"/, `${s.url}: noindex`);
  }
});

test("byggd sajt: varje ortssida har minst två egna meningar och ingen meningstyp används på fler än 4 sidor (3 %)", { skip: !byggd && "dist saknas" }, () => {
  const normal = (t) => t.replace(/\d+([.,]\d+)?/g, "#").replace(/(?<=\s)[A-ZÅÄÖ][\wåäöé-]*/g, "X");
  const antal = new Map();
  for (const p of EGNA) {
    const s = sidor.find((x) => x.url === `/${p.slug}/`);
    assert.ok(s, `/${p.slug}/ saknas`);
    const li = [...(s.html.match(/<ul class="sd-lyft">([\s\S]*?)<\/ul>/)?.[1] ?? "").matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
    assert.ok(li.length >= 2, `/${p.slug}/: färre än två egna meningar`);
    for (const m of li) antal.set(normal(m), (antal.get(normal(m)) ?? 0) + 1);
  }
  for (const [m, n] of antal) assert.ok(n <= 4, `${n} sidor: ${m}`);
});

test("byggd sajt: länssidornas egna meningar står på högst en länssida var", { skip: !byggd && "dist saknas" }, () => {
  const normal = (t) => t.replace(/\d+([.,]\d+)?/g, "#").replace(/(?<=\s)[A-ZÅÄÖ][\wåäöé-]*/g, "X");
  const antal = new Map();
  for (const s of sidor.filter((x) => /^\/lan\/[^/]+\/$/.test(x.url))) {
    const li = [...(s.html.match(/<ul class="sd-lyft">([\s\S]*?)<\/ul>/)?.[1] ?? "").matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
    for (const m of li) antal.set(normal(m), (antal.get(normal(m)) ?? 0) + 1);
  }
  for (const [m, n] of antal) assert.ok(n <= 1, `${n} länssidor: ${m}`);
});

test("byggd sajt: en enda sidspecifik källrad per orts- och länssida", { skip: !byggd && "dist saknas" }, () => {
  const kallrader = new Set();
  for (const s of sidor.filter((x) => EGNA.some((p) => x.url === `/${p.slug}/`) || /^\/lan\/[^/]+\/$/.test(x.url))) {
    const rader = [...s.html.matchAll(/<p class="sd-kalla">([\s\S]*?)<\/p>/g)].map((m) => m[1]);
    assert.equal(rader.length, 1, `${s.url}: ${rader.length} källrader`);
    assert.match(rader[0], /^Källa för /, `${s.url}: källraden saknar "Källa för"`);
    assert.ok(!kallrader.has(rader[0]), `${s.url}: samma källrad som en annan sida`);
    kallrader.add(rader[0]);
  }
});

test("byggd sajt: inga mallsträngar med \${…} i inline-skript", { skip: !byggd && "dist saknas" }, () => {
  for (const s of sidor) for (const m of s.html.matchAll(/<script(?![^>]*ld\+json)[^>]*>([\s\S]*?)<\/script>/g)) assert.doesNotMatch(m[1], /href="\$\{/, `${s.url}: href med mallsträng`);
});

test("byggd sajt: kontaktadressen på om-sidan använder punycode i mailto", { skip: !byggd && "dist saknas" }, () => {
  const om = sidor.find((s) => s.url === "/om/");
  assert.match(om.html, /href="mailto:info@xn--sndjupet-o4a\.se"/);
});

test("byggd sajt: ingressen börjar med sökordet och samma meningsform står på högst 4 ortssidor och 1 länssida", { skip: !byggd && "dist saknas" }, () => {
  const normal = (t) => t.replace(/<[^>]+>/g, "").replace(/\d+([.,]\d+)?/g, "#").replace(/(?<=\s)[A-ZÅÄÖ][\wåäöé:-]*/g, "X").replace(/X( X)+/g, "X");
  for (const [grupp, tak] of [[sidor.filter((x) => EGNA.some((p) => x.url === `/${p.slug}/`)), 4], [sidor.filter((x) => /^\/lan\/[^/]+\/$/.test(x.url)), 1]]) {
    const antal = new Map();
    for (const s of grupp) {
      const m = s.html.match(/<p class="sd-ingress">([\s\S]*?)<\/p>/)?.[1];
      assert.ok(m, `${s.url}: ingress saknas`);
      assert.match(m, /^Snödjupet (i|på) /, `${s.url}: ingressen börjar inte med sökordet`);
      antal.set(normal(m), (antal.get(normal(m)) ?? 0) + 1);
    }
    for (const [m, n] of antal) assert.ok(n <= tak, `${n} sidor: ${m}`);
  }
});

test("byggd sajt: ortssidornas titlar har högst två ortnamn och inget stationsnamn i parentes", { skip: !byggd && "dist saknas" }, () => {
  for (const s of sidor.filter((x) => EGNA.some((p) => x.url === `/${p.slug}/`))) {
    const t = s.html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "";
    assert.ok(!/\(/.test(t.replace(/\(\d+ \w+\)/, "")), `${s.url}: parentes i titeln: ${t}`);
    assert.ok((t.match(/ och /g) ?? []).length <= 1, `${s.url}: fler än två ortnamn: ${t}`);
  }
});

test("byggd sajt: startsidans antal räknas på samma mätdag (snö vid X av Y i titel, meta och ingress)", { skip: !byggd && "dist saknas" }, () => {
  const s = sidor.find((x) => x.url === "/");
  const t = s.html.match(/<title>[^<]*snö vid (\d+) av (\d+)/);
  const i = s.html.match(/visade snö vid <strong>(\d+)<\/strong> av de <strong>(\d+)<\/strong>/);
  assert.ok(t && i, "antal saknas");
  assert.deepEqual([t[1], t[2]], [i[1], i[2]]);
  const dag = D.meta.smhiSenaste;
  const idag = D.stationer.filter((x) => x.aktuell && x.senaste?.datum === dag);
  assert.equal(+i[2], idag.length);
  assert.equal(+i[1], idag.filter((x) => x.senaste.cm >= 1).length);
});

test("byggd sajt: sammanslagna orter saknar sida, har 301 till länets ankare och ingen intern länk pekar på dem", { skip: !byggd && "dist saknas" }, () => {
  const red = readFileSync(join(DIST, "_redirects"), "utf8").split(/\r?\n/);
  for (const { fran, till } of SAMMAN) {
    assert.ok(!existsSync(join(DIST, fran, "index.html")), `${fran} byggs fortfarande`);
    assert.ok(red.includes(`${fran} ${till} 301`) && red.includes(`${fran.replace(/\/$/, "")} ${till} 301`), `${fran}: 301 saknas`);
    const [sida, ankare] = till.split("#");
    const html = readFileSync(join(DIST, sida, "index.html"), "utf8");
    assert.ok(html.includes(`id="${ankare}"`), `${till}: ankaret saknas`);
  }
  for (const s of sidor) for (const { fran } of SAMMAN) assert.ok(!s.html.includes(`href="${fran}"`), `${s.url} länkar till ${fran}`);
});
