// Kvalitetsspärr (SEO-plan avsnitt 3.3). Körs mot en byggd sajt (sites/<sajt>/dist).
//
//   node scripts/seo/kvalitet.mjs <sajt> [--strikt] [--json fil] [--min 1500] [--andel 0.05]
//
// Kontroller per indexerbar sida (utan noindex, ej /integritet/, /datakallor/, 404):
//   1. ord     – minst --min ord huvudinnehåll (<main>, utan skript/stil/nav)
//   2. upprep  – ingen mening (normaliserad: egennamn → X, siffror → #) på mer än --andel av sidorna
//   3. titel   – unik <title> och unik <h1>; titel högst 65 tecken
//   4. cta     – klistrad CTA finns (id="sticky-cta")
//   5. kalla   – minst ett källelement (class="kalla" eller "Källa")
// Utan --strikt skrivs bara en rapport (exitkod 0). Med --strikt: exitkod 1 vid fel.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const arg = process.argv.slice(2);
const flagga = (n, std) => { const i = arg.indexOf(n); return i < 0 ? std : arg[i + 1]; };
const sajt = arg.find((a) => !a.startsWith("--") && !arg[arg.indexOf(a) - 1]?.startsWith("--"));
const strikt = arg.includes("--strikt");
const MIN = +flagga("--min", 1500);
const ANDEL = +flagga("--andel", 0.05);
const jsonUt = flagga("--json", null);
if (!sajt) { console.error("Ange sajt, t.ex. node scripts/seo/kvalitet.mjs biblioteken"); process.exit(2); }
const dist = path.join(rot, "sites", sajt, "dist");
if (!fs.existsSync(dist)) { console.error(`Hittar inte ${dist} – bygg sajten först.`); process.exit(2); }

const filer = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(d, e.name);
  return e.isDirectory() ? filer(p) : e.name.endsWith(".html") ? [p] : [];
});
// /a/b/index.html → /a/b/ ; /a/b.html → /a/b (brevladorna skriver <sökväg>.html)
const urlFor = (f) => {
  const rel = path.relative(dist, f).split(path.sep).join("/");
  return "/" + (rel.endsWith("index.html") ? rel.slice(0, -10) : rel.replace(/\.html$/, ""));
};
const avkoda = (s) => s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&[a-z]+;/gi, " ");
const huvudtext = (h) => {
  const m = h.match(/<main[\s\S]*?<\/main>/i);
  return avkoda((m ? m[0] : h)
    .replace(/<(script|style|nav|svg|noscript|template)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/(p|li|h[1-6]|td|th|dd|dt|div|tr|section|article)>/gi, ".\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " "));
};
const ord = (t) => t.split(/\s+/).filter((w) => /[a-zåäöé0-9]/i.test(w));
const meningar = (t) => t.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => ord(s).length >= 6);
const normal = (s) => s.split(/\s+/).map((w, i) => (i > 0 && /^[A-ZÅÄÖÉ]/.test(w) ? "X" : w)).join(" ")
  .toLowerCase().replace(/\d+([.,:]\d+)*/g, "#").replace(/x( x)+/g, "x").replace(/[^\p{L}#x ]/gu, "").replace(/\s+/g, " ").trim();
const tagg = (h, re) => avkoda((h.match(re)?.[1] ?? "").replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
const UNDANTAG = /^\/(integritet|datakallor|404)(\/|$)/;

const sidor = [];
for (const f of filer(dist)) {
  const url = urlFor(f);
  if (/^\/(404|500)(\/|$)/.test(url) || /\/(google[0-9a-f]+)$/.test(url)) continue;
  const h = fs.readFileSync(f, "utf8");
  if (/<meta[^>]+name="robots"[^>]+noindex/i.test(h) || UNDANTAG.test(url)) continue;
  const t = huvudtext(h);
  sidor.push({
    url,
    ord: ord(t).length,
    titel: tagg(h, /<title>([\s\S]*?)<\/title>/i),
    h1: tagg(h, /<h1[^>]*>([\s\S]*?)<\/h1>/i),
    cta: /id="sticky-cta"/.test(h),
    ctaAntal: (h.match(/id="sticky-cta"/g) ?? []).length,
    // Klassnamn döps om per sajt (unika-klasser), så källan känns igen på texten.
    kalla: /Käll(a|or)\b|kommer från|Uppgifterna från|Underlag:/i.test(t),
    // Källrader får upprepas (de ska stå på varje sida); allt annat räknas.
    meningar: [...new Set(meningar(t).filter((m) => !/^(Källa|Källor|Datakällor)\b/i.test(m)).map(normal))],
  });
}
const N = sidor.length;
// Upprepade meningar över sajten
// En "mening" som nästan bara är egennamn/siffror (t.ex. ett långt apoteksnamn i en tabellcell) är ingen mallmening.
const innehallsord = (m) => m.split(" ").filter((w) => w !== "x" && w !== "#" && w.length > 1).length;
const antal = new Map();
for (const s of sidor) for (const m of s.meningar) if (innehallsord(m) >= 4) antal.set(m, (antal.get(m) ?? 0) + 1);
const grans = Math.max(3, Math.ceil(N * ANDEL));
const upprepade = [...antal].filter(([, c]) => c > grans).sort((a, b) => b[1] - a[1]);
const uppSet = new Set(upprepade.map(([m]) => m));
const dubbel = (nyckel) => { const m = new Map(); for (const s of sidor) m.set(s[nyckel], (m.get(s[nyckel]) ?? 0) + 1); return m; };
const titlar = dubbel("titel"), h1or = dubbel("h1");

const fel = { ord: [], upprep: [], titel: [], h1: [], titelLangd: [], cta: [], kalla: [] };
for (const s of sidor) {
  if (s.ord < MIN) fel.ord.push(s);
  const u = s.meningar.filter((m) => uppSet.has(m)).length;
  if (u) fel.upprep.push({ ...s, upp: u });
  if (!s.titel || titlar.get(s.titel) > 1) fel.titel.push(s);
  if (!s.h1 || h1or.get(s.h1) > 1) fel.h1.push(s);
  if (s.titel.length > 65) fel.titelLangd.push(s);
  if (!s.cta || s.ctaAntal > 1) fel.cta.push(s);
  if (!s.kalla) fel.kalla.push(s);
}
const med = (a) => { const b = a.map((s) => s.ord).sort((x, y) => x - y); return b[Math.floor(b.length / 2)] ?? 0; };
const pct = (x) => `${((x / Math.max(1, N)) * 100).toFixed(0)} %`;

console.log(`\n${sajt}: ${N} indexerbara sidor, median ${med(sidor)} ord`);
console.log(`  ord < ${MIN}:          ${fel.ord.length} (${pct(fel.ord.length)})`);
console.log(`  upprepade meningar:   ${upprepade.length} mallmeningar på > ${grans} sidor; ${fel.upprep.length} sidor berörda (${pct(fel.upprep.length)})`);
for (const [m, c] of upprepade.slice(0, 8)) console.log(`     ${String(c).padStart(5)} × "${m.slice(0, 110)}"`);
console.log(`  dubbla/tomma titlar:  ${fel.titel.length}   dubbla/tomma H1: ${fel.h1.length}   titlar > 65 tecken: ${fel.titelLangd.length}`);
console.log(`  saknar/dubbel CTA:    ${fel.cta.length}`);
console.log(`  saknar källa:         ${fel.kalla.length}`);

if (jsonUt) fs.writeFileSync(jsonUt, JSON.stringify({
  sajt, sidor: N, median: med(sidor), min: MIN, grans,
  upprepade: upprepade.map(([m, c]) => ({ mening: m, sidor: c })),
  fel: Object.fromEntries(Object.entries(fel).map(([k, v]) => [k, v.map((s) => ({ url: s.url, ord: s.ord, titel: s.titel, ...(s.upp ? { upp: s.upp } : {}) }))])),
}, null, 1));

const totalt = fel.ord.length + upprepade.length + fel.titel.length + fel.h1.length + fel.cta.length;
if (strikt && totalt > 0) { console.error(`\nKvalitetsspärren stoppar ${sajt}.`); process.exit(1); }
