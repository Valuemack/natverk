// Kontroller av det byggda resultatet (sites/kontanter/dist). Hoppas över om sajten inte är byggd.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROT, "dist");
const byggd = fs.existsSync(path.join(DIST, "index.html"));
const filer = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(d, e.name);
  return e.isDirectory() ? filer(p) : e.name.endsWith(".html") ? [p] : [];
});
const sidor = byggd ? filer(DIST).map((f) => ({ f: path.relative(DIST, f), h: fs.readFileSync(f, "utf8") })) : [];
const tagg = (h, re) => (h.match(re)?.[1] ?? "").trim();
const synlig = (h) => h.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ");

// Nätverkets domäner (IDENTITETER.md och sajtmapparna). Ingen av dem får länkas härifrån.
const NATVERK = ["biblioteken.nu", "simhallar.se", "parkeringar.nu", "jourapotek.se", "vardcentralen.nu", "lekplatserna.nu",
  "namnsdagaridag.se", "pollenläget.se", "xn--pollenlget", "brevladorna.se", "apoteken.nu", "bensinstationer.nu", "dagensbensinpris.se",
  "loppisar.nu", "förskolor.nu", "xn--frskolor", "badstränder.se", "xn--badstrnder", "komvux.nu", "rödadagar.nu", "xn--rdadagar",
  "dagensgodanyheter.se", "skicka-brev.se", "postabrev.se", "hjartstartare", "laddstationer", "skyddsrum", "tandlakare"];
// Externa värdar som får länkas: källorna.
const TILLATNA = new Set(["www.riksbank.se", "riksbank.se", "pts.se", "www.pts.se", "www.mcf.se", "ny-doman.invalid", "schema.org"]);

test("sajten är byggd", { skip: !byggd && "dist saknas – kör npm run build -w sites/kontanter" }, () => {
  assert.ok(sidor.length >= 25);
});

test("varje sida har unik title och description", { skip: !byggd }, () => {
  const t = new Map(), d = new Map();
  for (const s of sidor) {
    const titel = tagg(s.h, /<title>([\s\S]*?)<\/title>/i);
    const besk = tagg(s.h, /<meta name="description" content="([^"]*)"/i);
    assert.ok(titel, `${s.f} saknar title`); assert.ok(besk, `${s.f} saknar description`);
    assert.ok(titel.length <= 65, `${s.f}: title ${titel.length} tecken`);
    assert.ok(!t.has(titel), `samma title: ${s.f} och ${t.get(titel)}`);
    assert.ok(!d.has(besk), `samma description: ${s.f} och ${d.get(besk)}`);
    t.set(titel, s.f); d.set(besk, s.f);
  }
});

test("ordet AI förekommer inte", { skip: !byggd }, () => {
  for (const s of sidor) assert.ok(!/\bAI\b/.test(synlig(s.h)) && !/\bAI\b/.test(tagg(s.h, /<title>([\s\S]*?)<\/title>/i)), s.f);
  const platser = fs.readFileSync(path.join(DIST, "platser.json"), "utf8");
  assert.ok(!/\bAI\b/.test(platser));
});

test("inga länkar till nätverkets sajter och bara källor som externa länkar", { skip: !byggd }, () => {
  for (const s of sidor) {
    const lag = s.h.toLowerCase();
    for (const d of NATVERK) assert.ok(!lag.includes(d), `${s.f} nämner ${d}`);
    for (const m of s.h.matchAll(/href="(https?:\/\/[^"]+)"/g)) {
      const vard = new URL(m[1]).hostname;
      assert.ok(TILLATNA.has(vard), `${s.f} länkar till ${vard}`);
    }
  }
});

test("inget FAQPage-schema, WebSite och Organization på startsidan", { skip: !byggd }, () => {
  for (const s of sidor) assert.ok(!/FAQPage/.test(s.h), s.f);
  const start = sidor.find((s) => s.f === "index.html").h;
  assert.ok(/"@type":"WebSite"/.test(start) && /"@type":"Organization"/.test(start));
});

test("domänen är inte köpt och ägare/kontakt visas som saknade", { skip: !byggd }, () => {
  const om = sidor.find((s) => s.f === path.join("om", "index.html")).h;
  assert.ok(/kg-saknas/.test(om) && /saknas/.test(om));
  for (const s of sidor) assert.ok(!/<link rel="canonical" href="https:\/\/(?!ny-doman\.invalid)/.test(s.h), s.f);
  const sitemap = fs.readFileSync(path.join(DIST, "sitemap-0.xml"), "utf8");
  assert.ok(!sitemap.includes("/integritet/") && !sitemap.includes("platser.json"));
});
