// Tolkar sparade prissidor (text/) till priser per klinik. Körs offline efter insamlingen.
// node tolka.mjs <utmapp> <referenspriser-2026.json>  → <utmapp>/priser.json
// Version 2 efter faktagranskning: kod bara först på raden, inga spann/varianter/zoner, referenskolumn-kontroll.
import fs from "fs"; import path from "path";
const [, , UT, REF] = process.argv;
const REFP = Object.fromEntries(JSON.parse(fs.readFileSync(REF, "utf8")).map((r) => [r.nr, r.allman]));
const REF27 = Object.fromEntries(JSON.parse(fs.readFileSync(REF.replace("2026", "2027"), "utf8")).map((r) => [r.nr, r.allman]));
const KODER = new Set(Object.keys(REFP));
const MELLAN = "[ .\\u00a0\\u202f]";
const PRIS = new RegExp(`(\\d{1,3}${MELLAN}\\d{3}|\\d{2,5})(?:[,.]00|[,.]-)?\\s*(?:kr\\b|kronor|:-|sek\\b)`, "gi");
const KOLUMN = new RegExp(`(?:\\|\\s*)(\\d{1,3}${MELLAN}\\d{3}|\\d{3,5})\\s*(?=\\||$)`, "g");
const tal = (s) => Number(s.replace(/\D/g, ""));
const NAMN = [
  // [regex på radens början, kod] – bara entydiga benämningar
  [/^\W*(basundersökning|basundersökning,? (utförd av )?tandläkare|undersökning hos tandläkare)\b(?!.*(hygienist|inkl|tandreglering|barn))/i, "101"],
  [/^\W*(akut ?undersökning|akutundersökning)\b(?!.*(hygienist|inkl))/i, "103"],
  [/^\W*(basundersökning,? (utförd av |hos )?tandhygienist|undersökning hos tandhygienist)\b(?!.*inkl)/i, "111"],
  // Klinikens egen benämning "Undersökning" utan kod: sparas som U101 och visas med klinikens ord.
  [/^\W*((årlig|ordinarie|regelbunden) )?undersökning( hos oss| hos tandläkare(n)?)?( \(?inkl\.? (röntgen|\d röntgenbilder)\)?)?\s*[:|\-–]?\s*\|?\s*\d/i, "U101"],
  [/^\W*(vår|en) (vanlig |årlig )?undersökning kostar \d/i, "U101"],
];
const UTESLUT_NAMN = /ny(a)? patient|kampanj|tandsten|\+|barn|ungdom|hygienist|tandreglering|implantat|specialist|konsultation|student|pensionär|67/i;
const rensa = (t) => t.replace(/&bull;|•/g, " ").replace(/&[a-z]+;/g, " ").replace(/­/g, "");
const AVVISA = /\bfrån\b|\bfr\.\s*\d|\bfr\s+\d|fr\.o\.m|\bca\b|cirka|ungefär|mellan .* och|per (minut|timme)|kampanj|\bzon/i;

function rader(t) {
  const ut = [];
  for (let rad of rensa(t).split("\n")) {
    rad = rad.replace(/\s+/g, " ").trim(); if (!rad || rad.length > 300 || AVVISA.test(rad) || /(^|[^\d\s.])\s*0[,.]00 ?kr/i.test(rad)) continue;
    rad = rad.replace(/\([^)]*\d[^)]*\)/g, " "); // belopp inom parentes är ofta referenspriset
    let kod = null, rest = rad, viaNamn = false;
    // Koden måste stå först på raden (ev. efter "Åtgärd" eller "p") och inte följas av variant (-1, K) eller tusental (113.937).
    const m = rad.match(/^\W*(?:åtgärd\s*)?p?(\d{3})(?![\d.,]\d|\s*-\s*\d|[A-Za-zÅÄÖåäö])/i);
    if (m && KODER.has(m[1])) { kod = m[1]; rest = rad.slice(m[0].length); }
    else { for (const [re, k] of NAMN) if (re.test(rad)) { kod = k; break; } if (!kod || UTESLUT_NAMN.test(rad)) continue; viaNamn = true; }
    if (/\d\s*[-–]\s*\d/.test(rest)) continue; // prisspann
    let vals = [...rest.matchAll(PRIS)].map((x) => tal(x[1]));
    if (!vals.length) vals = [...rest.matchAll(KOLUMN)].map((x) => tal(x[1]));
    vals = vals.filter((n) => n >= 50);
    if (!vals.length) continue;
    const nr = kod.replace("U", "");
    ut.push({ kod, nr, vals, viaNamn, tabell: rad.includes("|"), harRef: vals.includes(REFP[nr]) || vals.includes(REF27[nr]) });
  }
  return ut;
}
function priser(t, pdf) {
  let rr = rader(t);
  // Har sidan en prislistetabell godtas bara tabellrader (inte löptext, t.ex. gamla frågor och svar).
  if (!pdf && rr.filter((r) => r.tabell && !r.viaNamn).length >= 5) rr = rr.filter((r) => r.tabell);
  const medKod = rr.filter((r) => !r.viaNamn);
  // Samma kod på flera rader med olika belopp tyder på att tabellen har förskjutits vid textutvinningen –
  // då litar vi inte på någon rad på sidan.
  const perKod = new Map(); for (const r of medKod) perKod.set(r.nr, [...(perKod.get(r.nr) ?? []), r.vals.join("/")]);
  if ([...perKod.values()].filter((v) => new Set(v).size > 1).length >= 3) return {};
  // Visar sidan referenspriser bredvid klinikens? Då godtas bara rader där referenspriset står på samma rad –
  // annars kan benämning och belopp ha hamnat på olika rader när PDF:en gjordes om till text.
  const refKolumn = medKod.length >= 3 && medKod.filter((r) => r.harRef && r.vals.length >= 2).length / medKod.length >= 0.3;
  const ut = {};
  for (const r of rr) {
    const ref = REFP[r.nr]; let p = null;
    if (refKolumn && !r.viaNamn) {
      if (!r.harRef || r.vals.length !== 2) continue;
      const andra = r.vals.filter((v) => v !== ref && v !== REF27[r.nr]);
      p = andra.length === 1 ? andra[0] : andra.length === 0 ? ref : null; // två lika = kliniken tar referenspris
    } else {
      if (r.vals.length !== 1) continue; // en rad, ett belopp – annars oklart vilket som är klinikens
      if (pdf && !r.viaNamn) continue; // PDF utan referenskolumn: rader kan ha förskjutits – godtas inte
      p = r.vals[0];
    }
    if (p == null || p < ref * 0.5 || p > ref * 2.2) continue;
    (ut[r.kod] ??= []).push(p);
  }
  const ren = {};
  for (const [k, v] of Object.entries(ut)) if (new Set(v).size === 1) ren[k] = v[0];
  return ren;
}
const res = {};
const resultat = fs.readFileSync(path.join(UT, "resultat.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
const hamtad = Object.fromEntries(resultat.map((r) => [r.id, r.hamtad]));
for (const f of fs.readdirSync(path.join(UT, "text"))) {
  const id = f.replace(/-\d+\.txt$/, "");
  const [url, ...rest] = fs.readFileSync(path.join(UT, "text", f), "utf8").split("\n");
  const text = rest.join("\n");
  if (/priszon|\bzon [123]\b/i.test(text)) continue; // zonpriser kan inte kopplas till rätt klinik
  if (/från-?priser|pris fr\b|cirkapris|ca-?priser/i.test(text)) continue; // hela listan är från- eller cirkapriser
  if (/prislista[^\n]{0,15}\b20(1\d|2[0-5])\b/i.test(text) && !/prislista[^\n]{0,15}\b20(26|27)\b/i.test(text)) continue; // gammal prislista
  if (/(gäller|giltig)[^\n]{0,40}\b20(1\d|2[0-4])\b/i.test(text) && !/20(25|26|27)/.test(text.slice(0, 3000))) continue; // gammal prislista
  const p = priser(text, /\.pdf($|\?)/i.test(url));
  if (Object.keys(p).length === 0) continue;
  const r = (res[id] ??= { kallor: [] });
  if (r.kallor.some((k) => k.url === url)) continue;
  r.kallor.push({ url, hamtad: hamtad[id], priser: p });
}
const ut = {};
for (const [id, r] of Object.entries(res)) {
  r.kallor.sort((a, b) => Object.keys(b.priser).length - Object.keys(a.priser).length);
  const priser = {};
  for (const k of r.kallor) for (const [kod, p] of Object.entries(k.priser)) if (!kod.startsWith("U") && !priser[kod]) priser[kod] = { pris: p, url: k.url, hamtad: k.hamtad };
  for (const k of r.kallor) for (const [kod, p] of Object.entries(k.priser)) if (kod.startsWith("U") && !priser[kod.slice(1)]) priser[kod.slice(1)] = { pris: p, url: k.url, hamtad: k.hamtad, benamning: "Undersökning" };
  ut[id] = priser;
}
fs.writeFileSync(path.join(UT, "priser.json"), JSON.stringify(ut, null, 1));
const n = Object.values(ut);
console.log("kliniker med pris", n.length, "≥3 koder", n.filter((p) => Object.keys(p).length >= 3).length, "≥5", n.filter((p) => Object.keys(p).length >= 5).length);
