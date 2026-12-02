// Mätning av SEO-test mot kontrollsidor (SEO-plan avsnitt 6.3), difference-in-differences.
//
//   node scripts/seo/test-matning.mjs scripts/seo/tester.json [testnamn]
//
// tester.json: [{ "namn": "biblioteken-v1", "sajt": "sc-domain:biblioteken.nu", "publicerad": "2026-12-05",
//                 "test": ["https://biblioteken.nu/lomma/lomma-bibliotek/", …], "kontroll": ["https://…", …] }]
// Jämför lika långa perioder före och efter publiceringsdagen (max 28 dagar, data med 2 dagars fördröjning).
// En kärnuppdatering slår på båda grupperna; skillnaden i förändring visar testets effekt.
import fs from "node:fs";
import { gsc } from "./gsc.mjs";

const [fil, bara] = process.argv.slice(2);
if (!fil) { console.error("Ange tester.json"); process.exit(2); }
const tester = JSON.parse(fs.readFileSync(fil, "utf8")).filter((t) => !bara || t.namn === bara);
const iso = (d) => d.toISOString().slice(0, 10);
const dag = 864e5;

async function grupp(sajt, sidor, start, slut) {
  if (!sidor.length) return { v: 0, k: 0, pos: null };
  const r = await gsc(`sites/${encodeURIComponent(sajt)}/searchAnalytics/query`, {
    startDate: start, endDate: slut, dimensions: ["page"], rowLimit: 25000, dataState: "all",
    dimensionFilterGroups: [{ groupType: "or", filters: sidor.map((s) => ({ dimension: "page", operator: "equals", expression: s })) }],
  });
  const rader = r.rows ?? [];
  const v = rader.reduce((a, x) => a + x.impressions, 0), k = rader.reduce((a, x) => a + x.clicks, 0);
  const pos = v ? rader.reduce((a, x) => a + x.position * x.impressions, 0) / v : null;
  return { v, k, pos };
}
const forandr = (fore, efter) => (fore ? (efter - fore) / fore : null);
const p = (x) => (x == null ? "–" : `${x >= 0 ? "+" : ""}${(x * 100).toFixed(0)} %`);
const f = (x) => (x == null ? "–" : x.toFixed(1));

for (const t of tester) {
  const pub = new Date(t.publicerad + "T00:00:00Z");
  const senast = new Date(Date.now() - 2 * dag);
  const langd = Math.min(28, Math.floor((senast - pub) / dag));
  if (langd < 3) { console.log(`${t.namn}: för tidigt (${langd} dagar data efter publicering).`); continue; }
  const fore = [iso(new Date(pub - langd * dag)), iso(new Date(pub - dag))];
  const efter = [iso(pub), iso(new Date(+pub + (langd - 1) * dag))];
  const [tf, te, kf, ke] = await Promise.all([
    grupp(t.sajt, t.test, ...fore), grupp(t.sajt, t.test, ...efter),
    grupp(t.sajt, t.kontroll, ...fore), grupp(t.sajt, t.kontroll, ...efter),
  ]);
  const dv = forandr(tf.v, te.v), dvk = forandr(kf.v, ke.v);
  const dk = forandr(tf.k, te.k), dkk = forandr(kf.k, ke.k);
  console.log(`\n${t.namn} (${langd} dagar före/efter ${t.publicerad})`);
  console.log(`  Test:     visn ${tf.v} → ${te.v} (${p(dv)})  klick ${tf.k} → ${te.k} (${p(dk)})  pos ${f(tf.pos)} → ${f(te.pos)}`);
  console.log(`  Kontroll: visn ${kf.v} → ${ke.v} (${p(dvk)})  klick ${kf.k} → ${ke.k} (${p(dkk)})  pos ${f(kf.pos)} → ${f(ke.pos)}`);
  const netto = dv != null && dvk != null ? dv - dvk : null;
  console.log(`  Netto (test − kontroll): visningar ${p(netto)}, klick ${p(dk != null && dkk != null ? dk - dkk : null)}, position ${tf.pos && te.pos && kf.pos && ke.pos ? f((tf.pos - te.pos) - (kf.pos - ke.pos)) + " platser bättre" : "–"}`);
  if (netto != null && netto < -0.3) console.log("  ⚠ Testet tappar mer än 30 % mot kontrollen – återställ enligt planen.");
}
