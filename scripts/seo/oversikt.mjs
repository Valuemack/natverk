// Översikt per sajt från Search Console: visningar, klick, snittposition per dag och totalt
// för de senaste dagarna, plus antal frågor i topp 10. Kör: node scripts/seo/oversikt.mjs [dagar]
import { gsc, sajter } from "./gsc.mjs";
import { HUVUD } from "../drift/domaner.mjs";

const dagar = Number(process.argv[2] ?? 14);
const till = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
const fran = new Date(Date.now() - dagar * 864e5).toISOString().slice(0, 10);
const enc = encodeURIComponent;
const egna = new Set(HUVUD.map((d) => `sc-domain:${d.ascii}`));
const lista = (await sajter()).filter((s) => egna.has(s.siteUrl));

const rader = [];
for (const s of lista) {
  const fraga = (dim) => gsc(`sites/${enc(s.siteUrl)}/searchAnalytics/query`, { startDate: fran, endDate: till, dimensions: dim, rowLimit: 5000, dataState: "all" });
  const [perDag, perFraga] = await Promise.all([fraga(["date"]), fraga(["query"])]);
  const d = perDag.rows ?? [], q = perFraga.rows ?? [];
  const sum = (k) => d.reduce((a, r) => a + r[k], 0);
  const visn = sum("impressions"), klick = sum("clicks");
  const pos = visn ? d.reduce((a, r) => a + r.position * r.impressions, 0) / visn : null;
  const senaste = d.at(-1);
  rader.push({
    sajt: HUVUD.find((h) => `sc-domain:${h.ascii}` === s.siteUrl).namn,
    dagar: d.length, visn, klick, pos: pos?.toFixed(1) ?? "–",
    senasteDag: senaste ? `${senaste.keys[0]}: ${senaste.impressions} v / ${senaste.clicks} k` : "–",
    fragor: q.length, topp10: q.filter((r) => r.position <= 10).length, topp3: q.filter((r) => r.position <= 3).length,
    bast: q.filter((r) => r.impressions >= 3).sort((a, b) => b.impressions - a.impressions).slice(0, 3).map((r) => `${r.keys[0]} (${r.impressions}v, pos ${r.position.toFixed(1)})`).join("; "),
  });
}
rader.sort((a, b) => b.visn - a.visn);
console.log(`Period ${fran} – ${till} (Search Console, inkl. preliminär data)`);
for (const r of rader) console.log(JSON.stringify(r));
const tot = rader.reduce((a, r) => ({ v: a.v + r.visn, k: a.k + r.klick }), { v: 0, k: 0 });
console.log(`TOTALT visningar ${tot.v}, klick ${tot.k}`);
