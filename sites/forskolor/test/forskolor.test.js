// Förskolefakta: avgiftsregler, lanseringsregeln för kommunsidor och (om sajten är byggd) det färdiga bygget.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { avgiftFor, HOGSTA_AVGIFT, TAKINKOMST, FRIBELOPP } from "../src/avgift.js";
import { byggData, plats } from "../src/data.js";
import { SAJT_URL } from "../src/sajt.js";

test("maxtaxan 2027 ger Skolverkets högsta avgifter vid och över taket", () => {
  for (const ink of [TAKINKOMST, TAKINKOMST + 20000]) assert.deepEqual([1, 2, 3].map((n) => avgiftFor(ink, n)), HOGSTA_AVGIFT);
  assert.equal(avgiftFor(100000, 4), 0);
});
test("inkomst upp till fribeloppet ger ingen avgift, därefter procent av överskottet", () => {
  assert.equal(avgiftFor(FRIBELOPP, 1), 0);
  assert.equal(avgiftFor(30000, 1), 600);
  assert.equal(avgiftFor(30000, 2), 400);
  assert.equal(avgiftFor(30000, 3), 200);
});

const kommunlista = [
  { kommunkod: "0001", namn: "Storby", lan: "Testlän", slug: "storby" },
  { kommunkod: "0002", namn: "Lillby", lan: "Testlän", slug: "lillby" },
  { kommunkod: "0003", namn: "Tomby", lan: "Testlän", slug: "tomby" },
];
const fsk = (kod, i, typ = "kommunal förskola") => ({ id: `${kod}-${i}`, namn: `F ${i}`, typ, kommun: "X", kommunkod: kod, lat: 59, lon: 18, extra: { slug: `f-${kod}-${i}` } });
const stat = (barn, grupper, bpg) => ({ forskola: { barn_inskrivna: barn, barngrupper: grupper, barn_per_grupp: bpg, forskoleenheter_kommunal: 2, forskoleenheter_enskild: 1, ar: 2025 } });
const underlag = (efter) => byggData({
  forskolor: [...Array.from({ length: 150 }, (_, i) => fsk("0001", i)), ...Array.from({ length: 20 }, (_, i) => fsk("0002", i, "fristående förskola"))],
  statistik: { kommuner: { "00": stat(1000, 70, 14.3), "0001": stat(300, 20, 15), "0002": stat(100, 10, 10) } },
  kommunlista, efterfragan: { kommuner: efter }, folkmangd: {},
});

test("egen kommunsida kräver både efterfrågan och tillräckligt underlag", () => {
  const d = underlag({ storby: { visningar: 60 }, lillby: { visningar: 500 } });
  const [lill, stor, tom] = d.kommuner;
  assert.equal(stor.egenSida, true);
  assert.equal(stor.href, "/kommun/storby/");
  assert.equal(lill.egenSida, false, "för få förskolor");
  assert.equal(lill.href, "/lan/testlan/#k-lillby");
  assert.equal(tom.egenSida, false);
  assert.equal(underlag({ storby: { visningar: 10 } }).kommuner[1].egenSida, false, "för lite efterfrågan");
});
test("förskolor utan egen kommunsida får ankare på länssidan", () => {
  const d = underlag({});
  assert.ok(d.kommuner.flatMap((k) => k.forskolor).every((f) => /^\/lan\/testlan\/#f-/.test(f.href)));
});
test("länets barn per grupp räknas som barn / grupper, placering delas vid lika värden", () => {
  const d = underlag({});
  assert.equal(d.lan[0].stat.barnPerGrupp, 13.3);
  assert.deepEqual(plats(d.kommuner, d.kommuner[0], "barn_per_grupp", true), { plats: 1, av: 2 });
});

// ---- Det byggda resultatet ----
const DIST = fileURLToPath(new URL("../dist/", import.meta.url));
const byggd = existsSync(join(DIST, "index.html"));
const html = (d = DIST) => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? html(join(d, e.name)) : e.name.endsWith(".html") ? [join(d, e.name)] : []);
const sidaFor = (sokvag) => join(DIST, sokvag.replace(/^\//, ""), "index.html");

test("bygget har ingen omdirigering till eller från den gamla domänen", { skip: !byggd && "sajten är inte byggd" }, () => {
  for (const f of ["_redirects", "_worker.js", "_routes.json"]) assert.ok(!existsSync(join(DIST, f)), f);
  for (const f of html()) assert.ok(!/xn--frskolor-n4a|förskolor\.nu/i.test(readFileSync(f, "utf8")), f);
});
test("varje sida har en hjälpknapp, canonical på SAJT_URL och varken FAQPage eller ordet AI", { skip: !byggd && "sajten är inte byggd" }, () => {
  for (const f of html()) {
    const h = readFileSync(f, "utf8");
    if (f.endsWith(join("404", "index.html")) || f.endsWith("404.html")) continue;
    assert.equal((h.match(/id="sticky-cta"/g) ?? []).length, 1, f);
    assert.ok(h.includes(`<link rel="canonical" href="${SAJT_URL}/`), f);
    assert.ok(!h.includes("FAQPage"), f);
    assert.ok(!/\bAI\b/.test(h.replace(/<script[\s\S]*?<\/script>/g, "")), f);
  }
});
test("interna länkar och ankare pekar på sidor och id som finns", { skip: !byggd && "sajten är inte byggd" }, () => {
  const idCache = new Map();
  const ids = (p) => { if (!idCache.has(p)) idCache.set(p, new Set([...readFileSync(p, "utf8").matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))); return idCache.get(p); };
  for (const f of html()) {
    for (const [, href] of readFileSync(f, "utf8").matchAll(/href="(\/[^"]*)"/g)) {
      const [sokvag, ankare] = href.split("#");
      if (/\.(svg|xml|txt|json|css|js)$/.test(sokvag) || sokvag.startsWith("/_astro/")) continue;
      const mal = sokvag ? sidaFor(sokvag) : f;
      assert.ok(existsSync(mal), `${href} i ${f}`);
      if (ankare) assert.ok(ids(mal).has(ankare), `ankare saknas: ${href} i ${f}`);
    }
  }
});
test("närmaste-listan pekar på förskolor som finns", { skip: !byggd && "sajten är inte byggd" }, () => {
  const d = JSON.parse(readFileSync(join(DIST, "narmaste.json"), "utf8"));
  assert.ok(d.f.length > 9000);
  const per = new Map();
  for (const [, , s, slug] of d.f) {
    const p = sidaFor(d.sidor[s]);
    if (!per.has(p)) per.set(p, readFileSync(p, "utf8"));
    assert.ok(per.get(p).includes(`id="f-${slug}"`), `${d.sidor[s]}#f-${slug}`);
  }
});
