// Tester för den ombyggda badvattensajten: säsongsarkivet och (om sajten är byggd) det färdiga bygget.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { slaIhop } from "../scripts/arkivera-prov.mjs";
import { SAJT_URL } from "../src/konfig.js";

const ROT = fileURLToPath(new URL("..", import.meta.url));
const DIST = join(ROT, "dist");
const byggd = existsSync(join(DIST, "index.html"));
const html = (d = DIST) => readdirSync(d, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? html(join(d, e.name)) : e.name.endsWith(".html") ? [join(d, e.name)] : []);
const url = (f) => "/" + f.slice(DIST.length + 1).split(/[\\/]/).join("/").replace(/index\.html$/, "");

test("arkivet behåller gamla säsonger och tar in nya prov och klassningar", () => {
  const arkiv = { badplatser: { A: { p: [["2023-07-01", 5, "<10", "T", 19, "N"]], k: { 2023: "Utmärkt kvalitet" } } } };
  const nytt = [{ id: "A", extra: {
    senaste_prov: [{ datum: "2027-06-20", ecoli: 1200, enterokocker: 40, bedomning: "Otjänligt", vattentemp: 17.5, algblomning: "Ingen blomning" }],
    klassificeringar: [{ ar: 2026, klass: "Bra kvalitet" }],
  } }];
  const ut = slaIhop(arkiv, nytt, "2027-06-21");
  assert.deepEqual(ut.badplatser.A.p.map((r) => r[0]), ["2027-06-20", "2023-07-01"]);
  assert.deepEqual(ut.badplatser.A.p[0], ["2027-06-20", 1200, 40, "O", 17.5, "N"]);
  assert.equal(ut.badplatser.A.k[2023], "Utmärkt kvalitet");
  assert.equal(ut.badplatser.A.k[2026], "Bra kvalitet");
  // Samma hämtning två gånger ger inga dubbletter.
  assert.equal(slaIhop(ut, nytt, "2027-06-22").badplatser.A.p.length, 2);
});

test("varje sida har en klistrad knapp, rätt canonical och inga förbjudna inslag", { skip: !byggd && "sajten är inte byggd" }, () => {
  for (const f of html()) {
    const h = readFileSync(f, "utf8");
    const u = url(f);
    assert.equal((h.match(/id="sticky-cta"/g) ?? []).length, 1, `${u}: en klistrad knapp`);
    if (!u.startsWith("/404")) assert.ok(h.includes(`<link rel="canonical" href="${SAJT_URL}${u}"`), `${u}: canonical`);
    assert.ok(!/noindex/i.test(h), `${u}: noindex`);
    assert.ok(!/FAQPage/.test(h), `${u}: FAQPage`);
    assert.ok(!/\bAI\b/.test(h.replace(/<[^>]+>/g, " ")), `${u}: ordet AI`);
    assert.ok(!/xn--badstrnder|badstränder\.se/i.test(h), `${u}: gamla domänen`);
  }
});

test("inga omdirigeringar och sitemap med den nya adressen", { skip: !byggd && "sajten är inte byggd" }, () => {
  assert.ok(!existsSync(join(DIST, "_redirects")), "_redirects ska inte finnas");
  const sm = readFileSync(join(DIST, "sitemap-0.xml"), "utf8");
  const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.length > 0 && locs.every((l) => l.startsWith(SAJT_URL)), "sitemap-adresser");
  const sidor = html().map(url).filter((u) => !u.startsWith("/404"));
  assert.deepEqual(locs.map((l) => l.slice(SAJT_URL.length)).sort(), sidor.sort());
  assert.ok(readFileSync(join(DIST, "robots.txt"), "utf8").includes(`${SAJT_URL}/sitemap-index.xml`));
});

test("interna länkar och ankare finns", { skip: !byggd && "sajten är inte byggd" }, () => {
  const idn = new Map(html().map((f) => { const h = readFileSync(f, "utf8"); return [url(f), new Set([...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]; }));
  const narmaste = JSON.parse(readFileSync(join(DIST, "narmaste.json"), "utf8")).map((r) => r[2]);
  const lankar = [...narmaste];
  for (const f of html()) {
    const fran = url(f);
    for (const [, l] of readFileSync(f, "utf8").matchAll(/href="([^"]+)"/g)) {
      if (l.startsWith("#")) lankar.push(`${fran}${l}`);
      else if (l.startsWith("/") && !/\.(svg|json|xml|txt|css|js)$/.test(l)) lankar.push(l);
    }
  }
  for (const l of new Set(lankar)) {
    const [sida, ankare] = l.split("#");
    assert.ok(idn.has(sida), `sidan saknas: ${l}`);
    if (ankare) assert.ok(idn.get(sida).has(decodeURIComponent(ankare)), `ankaret saknas: ${l}`);
  }
});
