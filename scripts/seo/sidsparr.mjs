// Unikhetsspärr per sida (SIDSTANDARD avsnitt 3 och 6.2). Körs mot en byggd sajt (sites/<mapp>/dist), från natverk-roten:
//
//   node scripts/seo/sidsparr.mjs <mapp> [--strikt] [--sidor fil] [--json ut.json] [--alla]
//        [--golv 1000] [--mal 1500] [--mall-andel 0.03] [--mall-min 3] [--max-mall 0.35]
//        [--max-text 0.6] [--min-bytes 0.4] [--max-skelett 0.9]
//
// Per indexerbar sida (inte noindex, inte 404/integritet/datakällor, canonical på sig själv):
//   ord       – ord i huvudinnehållet (<main> utan script/style/nav/footer/svg och utan källruta/källrader).
//               Golv --golv (1 000, brott), mål --mal (1 500, bara notering).
//   mall      – andel av sidans meningsord som står i "mallmeningar": meningar (≥ 6 ord, normaliserade: siffror → #,
//               egennamn → X) som finns på mer än --mall-andel (3 %) av sajtens sidor och på minst --mall-min (3) sidor.
//               Brott över --max-mall (0,35).
//   syskon    – närmaste sida av samma typ (URL-mönster: sista ledet → *, t.ex. /postombud/*; ett tidigare led med fler
//               än fem olika värden på samma djup blir också *, t.ex. /<kommun>/<lekplats>/ → /*/*/) mätt med textlikhet:
//               Jaccard på 5-ords-shingles (MinHash för att hitta kandidater, exakt Jaccard på de tre närmaste).
//               Brott över --max-text (0,6).
//   bytestest – andel av sidans 5-ords-shingles som återstår (inte finns hos syskonet) när egennamn (ort, enhet) och
//               siffror normaliserats bort på båda sidorna. Lägst över de tre närmaste syskonen. Brott under --min-bytes (0,4):
//               då räcker det nästan att byta namn och siffror för att få syskonsidan.
//   skelett   – likhet i rubrikstruktur (H1–H6, normaliserade) mot samma syskon, 2·LCS/(a+b). Varning över --max-skelett.
//   unik      – titel, H1 och meta description unika bland sajtens indexerbara sidor (dubbletter är brott).
//
// --sidor fil: en sökväg (eller URL) per rad; bara de sidorna bedöms och rapporteras, men mall och syskon räknas mot hela
// sajten. Utan --sidor bedöms alla. --strikt: exitkod 1 om någon bedömd sida har brott (ord under golvet, mall, likhet,
// bytestest, dubblett). --json: hela resultatet per sida. --alla: skriv en rad per sida, inte bara sidor med brott.
import fs from "node:fs";
import { argument, distFor, htmlFiler, lasSida, indexerbar, lasUrval, nyckel, sidtyper, ord, meningar, KALLRAD } from "./_sida.mjs";

const { flagga, mapp, har } = argument(process.argv);
if (!mapp) { console.error("Ange sajtmapp, t.ex. node scripts/seo/sidsparr.mjs brevladorna [--strikt] [--sidor fil]"); process.exit(2); }
const G = {
  golv: +flagga("--golv", 1000),
  mal: +flagga("--mal", 1500),
  mallAndel: +flagga("--mall-andel", 0.03),
  mallMin: +flagga("--mall-min", 3),
  maxMall: +flagga("--max-mall", 0.35),
  maxText: +flagga("--max-text", 0.6),
  minBytes: +flagga("--min-bytes", 0.4),
  maxSkelett: +flagga("--max-skelett", 0.9),
};
const strikt = har("--strikt"), alla = har("--alla");
const jsonUt = flagga("--json", null);
const urval = lasUrval(flagga("--sidor", null));
const dist = distFor(mapp);

// ---- Normalisering -------------------------------------------------------------------------------------------
const VERSAL = /^[A-ZÅÄÖÉÜ]/;
/** Meningsnormalisering som kvalitet.mjs: egennamn (versal inne i meningen) → X, siffror → #. */
const normalMening = (s) => s.split(/\s+/).map((w, i) => (i > 0 && VERSAL.test(w) ? "X" : w)).join(" ")
  .toLowerCase().replace(/\d+([.,:]\d+)*/g, "#").replace(/x( x)+/g, "x").replace(/[^\p{L}#x ]/gu, "").replace(/\s+/g, " ").trim();
const innehallsord = (m) => m.split(" ").filter((w) => w !== "x" && w !== "#" && w.length > 1).length;
const tokens = (t) => t.toLowerCase().replace(/[^\p{L}\d]+/gu, " ").split(" ").filter(Boolean);
/** Sidans egna namn: ord med versal inne i en mening, och alla versalord i titel och H1. */
function namnPa(s) {
  const n = new Set();
  for (const m of meningar(s.huvud.text)) m.split(/\s+/).forEach((w, i) => { if (i > 0 && VERSAL.test(w)) tokens(w).forEach((x) => n.add(x)); });
  for (const t of [s.titel, ...s.h1]) for (const w of t.split(/\s+/)) if (VERSAL.test(w)) tokens(w).forEach((x) => n.add(x));
  return n;
}
const bytesTokens = (t, namn) => tokens(t).map((w) => (/\d/.test(w) ? "#" : namn.has(w) ? "X" : w));

// ---- Shingles och MinHash ------------------------------------------------------------------------------------
const fnv = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; };
const mix = (x) => { x ^= x >>> 16; x = Math.imul(x, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return x >>> 0; };
function shingles(t, k = 5) {
  const s = new Set();
  for (let i = 0; i + k <= t.length; i++) s.add(fnv(t.slice(i, i + k).join(" ")));
  if (!s.size && t.length) s.add(fnv(t.join(" ")));
  return Uint32Array.from(s).sort();
}
const H = 96;
const FRON = Array.from({ length: H }, (_, i) => mix(0x9e3779b9 ^ Math.imul(i + 1, 0x7feb352d)));
function minhash(sh) {
  const m = new Uint32Array(H).fill(0xffffffff);
  for (const x of sh) for (let i = 0; i < H; i++) { const v = mix(x ^ FRON[i]); if (v < m[i]) m[i] = v; }
  return m;
}
const mhLikhet = (a, b) => { let c = 0; for (let i = 0; i < H; i++) if (a[i] === b[i]) c++; return c / H; };
function snitt(a, b) { let i = 0, j = 0, c = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { c++; i++; j++; } else if (a[i] < b[j]) i++; else j++; } return c; }
const jaccard = (a, b) => { const c = snitt(a, b); const u = a.length + b.length - c; return u ? c / u : 0; };
const aterstar = (a, b) => (a.length ? 1 - snitt(a, b) / a.length : 1);
function lcs(a, b) {
  const d = new Array(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) { let prev = 0; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = a[i - 1] === b[j - 1] ? prev + 1 : Math.max(d[j], d[j - 1]); prev = t; } }
  return d[b.length];
}
const skelettLikhet = (a, b) => (a.length + b.length ? (2 * lcs(a, b)) / (a.length + b.length) : 1);

// ---- Läs sidorna ---------------------------------------------------------------------------------------------
const sidor = [];
for (const f of htmlFiler(dist)) {
  const s = lasSida(dist, f);
  if (!indexerbar(s)) continue;
  const namn = namnPa(s);
  const ms = meningar(s.huvud.text).filter((m) => ord(m).length >= 6 && !KALLRAD.test(m));
  const normal = ms.map((m) => ({ n: normalMening(m), ord: ord(m).length }));
  const tok = tokens(s.huvud.text);
  const sh = shingles(tok);
  sidor.push({
    url: s.url, nyckel: nyckel(s.url),
    titel: s.titel, h1: s.h1.join(" | "), meta: s.beskrivning ?? "",
    ord: ord(s.huvud.text).length,
    meningar: normal,
    sh, mh: minhash(sh),
    bsh: shingles(bytesTokens(s.huvud.text, namn)),
    skelett: s.huvud.rubriker.map((r) => `h${r.niva}:${normalMening(r.text)}`),
  });
  // html behövs inte längre
}
const N = sidor.length;
const typAv = sidtyper(sidor.map((s) => s.url));
for (const s of sidor) s.typ = typAv(s.url);
if (!N) { console.log(`${mapp}: inga indexerbara sidor i ${dist}.`); process.exit(0); }

// ---- Mallmeningar över hela sajten --------------------------------------------------------------------------
const forekomst = new Map();
for (const s of sidor) for (const m of new Set(s.meningar.map((x) => x.n))) if (innehallsord(m) >= 4) forekomst.set(m, (forekomst.get(m) ?? 0) + 1);
const mallGrans = Math.max(G.mallMin, Math.floor(N * G.mallAndel) + 1); // "> 3 %" och minst mall-min sidor
const mall = new Set([...forekomst].filter(([, c]) => c >= mallGrans).map(([m]) => m));

// ---- Dubbletter ---------------------------------------------------------------------------------------------
const rakna = (f) => { const m = new Map(); for (const s of sidor) if (s[f]) m.set(s[f], (m.get(s[f]) ?? 0) + 1); return m; };
const dubb = { titel: rakna("titel"), h1: rakna("h1"), meta: rakna("meta") };

// ---- Syskon -------------------------------------------------------------------------------------------------
const perTyp = new Map();
for (const s of sidor) { if (!perTyp.has(s.typ)) perTyp.set(s.typ, []); perTyp.get(s.typ).push(s); }
const BANDS = 24, RADER = H / BANDS;
function kandidater(grupp) {
  const ut = new Map(grupp.map((s) => [s, []]));
  if (grupp.length <= 2500) {
    for (let i = 0; i < grupp.length; i++) for (let j = i + 1; j < grupp.length; j++) {
      const v = mhLikhet(grupp[i].mh, grupp[j].mh);
      ut.get(grupp[i]).push([grupp[j], v]); ut.get(grupp[j]).push([grupp[i], v]);
    }
  } else {
    // Stora grupper: LSH-band för kandidater (par med Jaccard ≳ 0,3 hittas nästan alltid).
    const hink = new Map();
    for (const s of grupp) for (let b = 0; b < BANDS; b++) {
      const k = `${b}:${Array.from(s.mh.subarray(b * RADER, (b + 1) * RADER)).join(",")}`;
      if (!hink.has(k)) hink.set(k, []); hink.get(k).push(s);
    }
    const sett = new Set();
    for (const l of hink.values()) for (let i = 0; i < l.length && l.length < 500; i++) for (let j = i + 1; j < l.length; j++) {
      const id = l[i].nyckel < l[j].nyckel ? `${l[i].nyckel}\u0000${l[j].nyckel}` : `${l[j].nyckel}\u0000${l[i].nyckel}`;
      if (sett.has(id)) continue; sett.add(id);
      const v = mhLikhet(l[i].mh, l[j].mh);
      ut.get(l[i]).push([l[j], v]); ut.get(l[j]).push([l[i], v]);
    }
  }
  return ut;
}
for (const grupp of perTyp.values()) {
  if (grupp.length < 2) continue;
  for (const [s, k] of kandidater(grupp)) {
    const topp = k.sort((a, b) => b[1] - a[1] || (a[0].nyckel < b[0].nyckel ? -1 : 1)).slice(0, 3);
    let bast = null, minBytes = 1;
    for (const [o] of topp) {
      const j = jaccard(s.sh, o.sh);
      if (!bast || j > bast.j) bast = { o, j };
      minBytes = Math.min(minBytes, aterstar(s.bsh, o.bsh));
    }
    if (bast) {
      s.syskon = bast.o.url; s.text = bast.j; s.bytes = minBytes;
      s.skelettLikhet = skelettLikhet(s.skelett, bast.o.skelett);
    }
  }
}

// ---- Bedömning ----------------------------------------------------------------------------------------------
const r2 = (x) => (x == null ? null : Math.round(x * 100) / 100);
const resultat = [];
for (const s of sidor) {
  const totOrd = s.meningar.reduce((a, m) => a + m.ord, 0);
  const mallOrd = s.meningar.filter((m) => mall.has(m.n)).reduce((a, m) => a + m.ord, 0);
  const mallandel = totOrd ? mallOrd / totOrd : 0;
  const brott = [], varningar = [];
  if (s.ord < G.golv) brott.push(`ord ${s.ord} < ${G.golv}`);
  else if (s.ord < G.mal) varningar.push(`ord ${s.ord} < mål ${G.mal}`);
  if (mallandel > G.maxMall) brott.push(`mallandel ${r2(mallandel)} > ${G.maxMall}`);
  if (s.text != null && s.text > G.maxText) brott.push(`textlikhet ${r2(s.text)} > ${G.maxText} mot ${s.syskon}`);
  if (s.bytes != null && s.bytes < G.minBytes) brott.push(`bytestest ${r2(s.bytes)} < ${G.minBytes} (namn/siffror bytta återstår lite mot syskon)`);
  if (s.skelettLikhet != null && s.skelettLikhet > G.maxSkelett) varningar.push(`skelett ${r2(s.skelettLikhet)} > ${G.maxSkelett} mot ${s.syskon}`);
  if (!s.titel) brott.push("titel saknas"); else if (dubb.titel.get(s.titel) > 1) brott.push(`titeln delas med ${dubb.titel.get(s.titel) - 1} sida/sidor`);
  if (!s.h1) brott.push("H1 saknas"); else if (dubb.h1.get(s.h1) > 1) brott.push(`H1 delas med ${dubb.h1.get(s.h1) - 1} sida/sidor`);
  if (!s.meta) varningar.push("meta description saknas"); else if (dubb.meta.get(s.meta) > 1) brott.push(`meta delas med ${dubb.meta.get(s.meta) - 1} sida/sidor`);
  if (s.h1.includes(" | ")) varningar.push("flera H1");
  resultat.push({
    url: s.url, typ: s.typ, ord: s.ord, mallandel: r2(mallandel),
    syskon: s.syskon ?? null, textlikhet: r2(s.text), bytestest: r2(s.bytes), skelett: r2(s.skelettLikhet),
    titel: s.titel, brott, varningar, bedoms: !urval || urval.has(s.nyckel),
  });
}
const bedomda = resultat.filter((r) => r.bedoms);
if (urval) {
  const finns = new Set(sidor.map((s) => s.nyckel));
  const saknas = [...urval].filter((u) => !finns.has(u));
  if (saknas.length) console.log(`Obs: ${saknas.length} sökvägar i --sidor finns inte som indexerbara sidor: ${saknas.slice(0, 5).join(", ")}${saknas.length > 5 ? " …" : ""}`);
}

// ---- Rapport ------------------------------------------------------------------------------------------------
const median = (xs) => { const a = xs.filter((x) => x != null).sort((x, y) => x - y); return a.length ? a[Math.floor((a.length - 1) / 2)] : null; };
const fmt = (x) => (x == null ? "  –  " : x.toFixed(2));
console.log(`\n${mapp}: ${N} indexerbara sidor, ${bedomda.length} bedöms. Mallmening = på ≥ ${mallGrans} sidor (${mall.size} st).`);
console.log(`Gränser: golv ${G.golv} ord (mål ${G.mal}), mallandel ≤ ${G.maxMall}, textlikhet ≤ ${G.maxText}, bytestest ≥ ${G.minBytes}, skelett ≤ ${G.maxSkelett} (varning)\n`);
console.log("Sidtyp".padEnd(26) + "sidor  medianord  <golv  <mål  mall(med)  text(med/max)  bytes(min)  skelett(med)  brott");
const typer = [...new Set(bedomda.map((r) => r.typ))].sort();
for (const t of typer) {
  const l = bedomda.filter((r) => r.typ === t);
  const tx = l.map((r) => r.textlikhet).filter((x) => x != null);
  const by = l.map((r) => r.bytestest).filter((x) => x != null);
  console.log(t.slice(0, 25).padEnd(26) + String(l.length).padStart(5) + String(median(l.map((r) => r.ord))).padStart(11)
    + String(l.filter((r) => r.ord < G.golv).length).padStart(7) + String(l.filter((r) => r.ord < G.mal).length).padStart(6)
    + fmt(median(l.map((r) => r.mallandel))).padStart(11)
    + `${fmt(median(tx))}/${fmt(tx.length ? Math.max(...tx) : null)}`.padStart(15)
    + fmt(by.length ? Math.min(...by) : null).padStart(12) + fmt(median(l.map((r) => r.skelett))).padStart(14)
    + String(l.filter((r) => r.brott.length).length).padStart(7));
}
const visa = alla ? bedomda : bedomda.filter((r) => r.brott.length);
if (visa.length) console.log(`\n${alla ? "Alla bedömda sidor" : "Sidor med brott"} (${visa.length}${visa.length > 40 && !alla ? ", visar 40" : ""}):`);
for (const r of (alla ? visa : visa.sort((a, b) => b.brott.length - a.brott.length || a.ord - b.ord).slice(0, 40))) {
  console.log(`  ${r.brott.length ? "✖" : "✔"} ${r.url}  ord ${r.ord}, mall ${fmt(r.mallandel)}, text ${fmt(r.textlikhet)}, bytes ${fmt(r.bytestest)}, skelett ${fmt(r.skelett)}`);
  for (const b of r.brott) console.log(`      – ${b}`);
  if (alla) for (const v of r.varningar) console.log(`      · ${v}`);
}
const vanligaste = [...forekomst].filter(([m]) => mall.has(m)).sort((a, b) => b[1] - a[1]).slice(0, 5);
if (vanligaste.length) {
  console.log("\nVanligaste mallmeningarna:");
  for (const [m, c] of vanligaste) console.log(`  ${String(c).padStart(5)} × "${m.slice(0, 110)}"`);
}
const antalBrott = bedomda.filter((r) => r.brott.length).length;
console.log(`\nSammanfattning: ${bedomda.length - antalBrott} av ${bedomda.length} bedömda sidor klarar spärren, ${antalBrott} har brott.`);
if (jsonUt) fs.writeFileSync(jsonUt, JSON.stringify({ mapp, sidor: N, granser: G, mallGrans, resultat: bedomda }, null, 1));
if (strikt && antalBrott) { console.error(`Sidspärren stoppar ${mapp}: ${antalBrott} sidor med brott.`); process.exit(1); }
