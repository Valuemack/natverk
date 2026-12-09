// Tester för snödjupet.se (sites/vinter). Datadelen körs alltid; kontrollerna av den byggda sajten bara när dist finns.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join, dirname, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROT = join(dirname(fileURLToPath(import.meta.url)), "..");
const D = JSON.parse(readFileSync(join(ROT, "data", "vinter.json"), "utf8"));
const P = JSON.parse(readFileSync(join(ROT, "data", "platser.json"), "utf8"));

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

test("byggd sajt: varje ortssida har minst en egen mening och ingen meningstyp används på fler än 5 sidor", { skip: !byggd && "dist saknas" }, () => {
  const normal = (t) => t.replace(/\d+([.,]\d+)?/g, "#").replace(/(?<=\s)[A-ZÅÄÖ][\wåäöé-]*/g, "X");
  const antal = new Map();
  for (const p of P.platser) {
    const s = sidor.find((x) => x.url === `/${p.slug}/`);
    assert.ok(s, `/${p.slug}/ saknas`);
    const li = [...(s.html.match(/<ul class="sd-lyft">([\s\S]*?)<\/ul>/)?.[1] ?? "").matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
    assert.ok(li.length >= 1, `/${p.slug}/: ingen egen mening`);
    for (const m of li) antal.set(normal(m), (antal.get(normal(m)) ?? 0) + 1);
  }
  for (const [m, n] of antal) assert.ok(n <= 5, `${n} sidor: ${m}`);
});

test("byggd sajt: kontaktadressen på om-sidan använder punycode i mailto", { skip: !byggd && "dist saknas" }, () => {
  const om = sidor.find((s) => s.url === "/om/");
  assert.match(om.html, /href="mailto:info@xn--sndjupet-o4a\.se"/);
});
