// Väljer våg 1 (testsidor) och kontrollsidor ur Search Console-exporten från hamta-gsc.mjs.
//   node sites/simhallar/scripts/seo/valj-vag1.mjs <gsc-mapp> [antal=50]
// Testsidor: planens testsidor (tabell 6.2 + snabba vinster) och därefter sidorna med flest visningar.
// Kontroller: 2 per testsida, samma sidtyp (kommun/enhet), närmast i visningar.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const [mapp, n = 50] = process.argv.slice(2);
const sidor = JSON.parse(readFileSync(join(mapp, "gsc-page.json"), "utf8")).rader
  .map((r) => ({ url: r.keys[0], vis: r.impressions, klick: r.clicks, pos: r.position, sokvag: new URL(r.keys[0]).pathname }))
  .filter((s) => /^\/[a-z0-9-]+\/([a-z0-9-]+\/)?$/.test(s.sokvag) && !/^\/(lan|guider|om|integritet|simhall-priser|simskola|aventyrsbad|50-meter)\//.test(s.sokvag))
  .sort((a, b) => b.vis - a.vis);
const typ = (s) => (s.sokvag.split("/").filter(Boolean).length === 1 ? "kommun" : "enhet");
const kommun = (s) => s.sokvag.split("/")[1];
const MASTE = ["/stockholm/gih-badet/", "/stockholm/eriksdalsbadet/", "/strangnas/larslunda-simhall/", "/kavlinge/harjagersbadet/",
  "/molndal/abybadet/", "/orebro/eyrabadet/", "/ekero/ekero-badhus/", "/alvesta/", "/mariestad/badhuset-i-mariestad/", "/norrkoping/abybadet/"];
const test = [...MASTE.map((u) => sidor.find((s) => s.sokvag === u)).filter(Boolean)];
for (const s of sidor) { if (test.length >= +n) break; if (!test.includes(s)) test.push(s); }
// Sidor som ändras av sajtgemensamma skäl (samma namn i två kommuner får orten i H1) kan inte vara kontroller.
const ANDRAS = new Set(["/norrkoping/abybadet/", "/kristinehamn/sannabadet/", "/lekeberg/sannabadet/"]);
// Kommuner vars kommunsida är testsida: deras enhetssidor påverkas av kommunsidan och undviks som kontroller.
const testKommunsidor = new Set(test.filter((s) => typ(s) === "kommun").map(kommun));
const pool = sidor.filter((s) => !test.includes(s) && !ANDRAS.has(s.sokvag) && !testKommunsidor.has(kommun(s)) && s.vis >= 20);
const anvand = new Map();
const par = test.map((t) => {
  // Närmast i visningar; en kontroll används högst två gånger (oanvända först).
  const k = pool.filter((s) => typ(s) === typ(t) && (anvand.get(s) ?? 0) < 2)
    .sort((a, b) => (anvand.get(a) ?? 0) - (anvand.get(b) ?? 0) || Math.abs(Math.log(a.vis / t.vis)) - Math.abs(Math.log(b.vis / t.vis))).slice(0, 2);
  k.forEach((s) => anvand.set(s, (anvand.get(s) ?? 0) + 1));
  return { t, k };
});
for (const { t, k } of par) console.log(`${typ(t).padEnd(6)} ${String(t.vis).padStart(5)} p${t.pos.toFixed(1).padStart(5)} ${t.sokvag}  <-  ${k.map((s) => `${s.sokvag} (${s.vis})`).join(", ")}`);
console.log(JSON.stringify({ test: test.map((s) => s.url), kontroll: [...new Set(par.flatMap((p) => p.k.map((s) => s.url)))] }));
