// Tester för tandläkarpriser.se: reglerna för tandvårdsstödet, prisdatan och (om sajten är byggd) det färdiga bygget.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, relative, sep } from "node:path";
import { STOD, atbBelopp, hksErsattning, steKod, beraknaKostnad } from "../src/stod.js";

const ROT = fileURLToPath(new URL("..", import.meta.url));
const DIST = join(ROT, "dist");
const json = (f) => JSON.parse(readFileSync(join(ROT, "data", f), "utf8"));
const REF = new Map(json("referenspriser-2026.json").map((r) => [r.nr, r]));

test("högkostnadsskyddet: 0 % upp till 3 000 kr, 50 % till 15 000 kr, 85 % över", () => {
  assert.equal(hksErsattning(3000), 0);
  assert.equal(hksErsattning(15000), 6000);
  assert.equal(hksErsattning(25000), 6000 + 8500);
  // Redan inräknat belopp flyttar upp i trappan.
  assert.equal(hksErsattning(1000, 3000), 500);
  assert.equal(hksErsattning(1000, 15000), 850);
});

test("allmänt tandvårdsbidrag per ålder 2026 och 2027", () => {
  assert.equal(atbBelopp(19), 0);
  assert.equal(atbBelopp(22), 600);
  assert.equal(atbBelopp(40), 300);
  assert.equal(atbBelopp(66, 2026), 600);
  assert.equal(atbBelopp(66, 2027), 300);
  assert.equal(atbBelopp(70), 600);
});

test("särskild tandvårdsersättning: vilka åtgärder och tak vid referenspriset", () => {
  assert.equal(steKod("101"), "nej");
  assert.equal(steKod("207"), "nej");
  assert.equal(steKod("705"), "ja");
  assert.equal(steKod("800"), "framtand");
  assert.equal(steKod("905"), "nej");
  // Kliniken tar 2 000 kr för en fyllning med referenspris 1 370 kr: 67+ betalar 10 % av referenspriset.
  const r = beraknaKostnad({ rader: [{ pris: 2000, ref: 1370, antal: 1, ste: true }], alder: 70 });
  assert.equal(r.betala, 137);
  // Utan särskild ersättning betalas allt över referenspriset fullt ut.
  const v = beraknaKostnad({ rader: [{ pris: 2000, ref: 1370, antal: 1, ste: false }], alder: 40 });
  assert.equal(v.betala, 2000);
  assert.equal(v.ovanRef, 630);
  assert.equal(beraknaKostnad({ rader: [{ pris: 2000, ref: 1370, antal: 1, ste: false }], alder: 19 }).betala, 0);
});

test("Folktandvårdens prislistor: källa, datum och rimliga belopp", () => {
  const ftv = json("ftv-prislistor.json");
  assert.ok(Object.keys(ftv).length >= 20);
  assert.ok(!("Jämtland" in ftv) || !Object.keys(ftv["Jämtland"].priser ?? {}).length, "Jämtland publicerar ingen lista");
  for (const [lan, v] of Object.entries(ftv)) {
    assert.match(v.url, /^https:\/\//, lan);
    assert.match(v.hamtad, /^\d{4}-\d{2}-\d{2}$/, lan);
    for (const [nr, pris] of Object.entries(v.priser)) {
      const ref = REF.get(nr)?.allman;
      if (!ref) continue;
      assert.ok(pris >= ref * 0.5 && pris <= ref * 2.2, `${lan} ${nr}: ${pris} mot referenspris ${ref}`);
    }
  }
});

test("klinikregistret: varje klinik har källa och kommun", () => {
  const { kliniker } = json("kliniker.json");
  assert.ok(kliniker.length > 1500);
  for (const k of kliniker) {
    assert.ok(k.namn && k.kommun && k.lan, k.id);
    assert.ok(k.kallor?.length, `${k.id} saknar källa`);
  }
});

// ---- Det färdiga bygget (hoppas över om sajten inte är byggd) ----
const byggd = existsSync(join(DIST, "index.html"));
const filer = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? filer(join(d, e.name)) : e.name.endsWith(".html") ? [join(d, e.name)] : []));
const sidor = byggd ? new Map(filer(DIST).map((f) => ["/" + relative(DIST, f).split(sep).join("/").replace(/index\.html$/, ""), readFileSync(f, "utf8")])) : new Map();
const indexerbara = [...sidor].filter(([u]) => !/^\/(404|integritet)/.test(u));

test("bygget: en H1, titel högst 65 tecken, beskrivning och canonical på varje sida", { skip: !byggd }, () => {
  const titlar = new Set();
  for (const [u, h] of indexerbara) {
    assert.equal((h.match(/<h1[\s>]/g) ?? []).length, 1, u);
    const t = h.match(/<title>(.*?)<\/title>/)?.[1] ?? "";
    assert.ok(t && t.length <= 65, `${u}: ${t}`);
    assert.ok(!titlar.has(t), `dubbel titel ${t}`);
    titlar.add(t);
    assert.match(h, /<meta name="description" content="[^"]{50,}"/, u);
    assert.match(h, /<link rel="canonical"/, u);
    assert.doesNotMatch(h, /noindex/, u);
  }
});

test("bygget: ingen FAQPage och inte ordet AI i sidornas text", { skip: !byggd }, () => {
  for (const [u, h] of sidor) {
    assert.doesNotMatch(h, /"FAQPage"/, u);
    const main = (h.match(/<main[\s\S]*?<\/main>/)?.[0] ?? "").replace(/<[^>]+>/g, " ");
    assert.doesNotMatch(main, /\bAI\b/, u);
  }
});

test("bygget: interna länkar och ankare finns", { skip: !byggd }, () => {
  for (const [u, h] of sidor) {
    for (const m of h.matchAll(/href="(\/[^"#]*)?(#[^"]+)?"/g)) {
      const mal = m[1] ?? u;
      if (/\.(xml|txt|svg|png|ico|webmanifest|css|js)$/.test(mal)) continue;
      const t = sidor.get(mal);
      assert.ok(t, `${u} → ${mal}`);
      if (m[2]) assert.ok(t.includes(`id="${decodeURIComponent(m[2].slice(1))}"`), `${u} → ${mal}${m[2]}`);
    }
  }
});

test("bygget: specialist- och jourmottagningar visar inte Folktandvårdens allmänna pris", { skip: !byggd }, () => {
  for (const [u, h] of sidor) {
    if (!u.startsWith("/lan/")) continue;
    for (const rad of h.match(/<tr id="k-[^"]+">[\s\S]*?<\/tr>/g) ?? []) {
      // Klassnamnen döps om i bygget (unika-klasser), så mottagningstypen känns igen på data-typ.
      if (/data-typ="/.test(rad) && /Folktandv|specialist/i.test(rad)) assert.doesNotMatch(rad, /<sup>f<\/sup>/, `${u}: ${rad.slice(0, 120)}`);
    }
  }
});
