// Härleder små JSON-filer för sajten ur rådata i ../../radata/ (scripts 13–15). Inga nätanrop.
//   node scripts/16-patientdata.mjs   → src/data/patientdata.json
// Källor och licenser:
//   Vårdbetyg (vardbetyg.se/data, CC BY 4.0): fragor.csv (NPE 2025 per fråga), vardcentraler-historik.csv
//     (NPE 2015–2025), avstand-till-vardcentral.csv, vantetider-kommun.csv
//   Socialstyrelsens statistikdatabas för väntetider i primärvården (medicinsk bedömning per vårdcentral, år)
//   Region Blekinge och Region Dalarna (antal listade per vårdcentral och månad)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const ROT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const RA = path.join(ROT, "..", "..", "radata");
const las = (p) => fs.readFileSync(p, "utf8");
const finns = (p) => fs.existsSync(p);
function csv(t) {
  const rader = []; let f = [], c = "", q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) { if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; }
    else if (ch === '"') q = true; else if (ch === ",") { f.push(c); c = ""; } else if (ch === "\n" || ch === "\r") { if (ch === "\r" && t[i + 1] === "\n") i++; f.push(c); rader.push(f); f = []; c = ""; } else c += ch;
  }
  if (c || f.length) { f.push(c); rader.push(f); }
  const h = rader.shift(); return rader.filter((r) => r.length === h.length).map((r) => Object.fromEntries(h.map((k, i) => [k, r[i]])));
}
const num = (s) => (s === "" || s == null || s === "--" ? null : Number(String(s).replace(/\s| /g, "").replace(",", ".")));
const ut = { kallor: {}, enheter: {}, kommuner: {}, lan: {}, riket: {} };
const E = JSON.parse(las(path.join(ROT, "data/enheter.json")));
const hsaSet = new Set(E.map((e) => e.extra?.hsa_id).filter(Boolean));
const enh = (h) => (ut.enheter[h] ??= {});

// --- Vårdbetyg ---
const VB = path.join(RA, "vardbetyg");
const datum = (f) => (finns(path.join(VB, f + ".hamtad")) ? las(path.join(VB, f + ".hamtad")).trim() : null);
const H = csv(las(path.join(VB, "vardcentraler-historik.csv")));
const slugTillHsa = new Map(H.filter((r) => r.slug && r.hsa_id).map((r) => [r.slug, r.hsa_id]));
for (const r of H) {
  if (!hsaSet.has(r.hsa_id) || r.status !== "ok") continue;
  const h = num(r["dim:Helhetsintryck"]), t = num(r["dim:Tillgänglighet"]);
  if (h == null && t == null) continue;
  (enh(r.hsa_id).hist ??= {})[r.ar] = [h, t, num(r.answered)];
}
const F = csv(las(path.join(VB, "fragor.csv")));
const fragaSum = {};
for (const r of F) {
  if (r.status !== "ok") continue;
  (fragaSum[r.question_key] ??= []).push(num(r.score));
  const h = slugTillHsa.get(r.slug); if (!h || !hsaSet.has(h)) continue;
  (enh(h).fr ??= {})[r.question_key] = [num(r.score), num(r.confidence_interval), num(r.positive_share), num(r.respondents)];
}
const median = (l) => { const v = l.filter((x) => x != null).sort((a, b) => a - b); return v.length ? (v.length % 2 ? v[v.length >> 1] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2) : null; };
ut.riket.fragor = Object.fromEntries(Object.entries(fragaSum).map(([k, l]) => [k, Math.round(median(l) * 10) / 10]));
const AV = csv(las(path.join(VB, "avstand-till-vardcentral.csv")));
const avRad = (r) => ({ o10: num(r.andel_over_10_km), o20: num(r.andel_over_20_km), o30: num(r.andel_over_30_km), n10: num(r.invanare_over_10_km), med: num(r.median_km), p90: num(r.p90_km), max: num(r.max_km), a65: num(r.andel_65_plus_over_20_km), bef: num(r.befolkning), vc: num(r.vardcentraler), ref: r.referenstid_befolkning });
for (const r of AV) { if (r.niva === "kommun") (ut.kommuner[r.kod] ??= {}).avst = avRad(r); else if (r.niva === "lan") (ut.lan[r.kod] ??= {}).avst = avRad(r); else if (r.niva === "riket") ut.riket.avst = avRad(r); }
const VK = csv(las(path.join(VB, "vantetider-kommun.csv")));
for (const r of VK) {
  const v = [r.manad, num(r.andel_inom_3_dagar)]; if (v[1] == null) continue;
  if (r.niva === "kommun") ((ut.kommuner[r.kommun_kod] ??= {}).vtm ??= []).push(v);
  else if (r.niva === "lan") ((ut.lan[r.lan_kod] ??= {}).vtm ??= []).push(v);
  else if (r.niva === "riket") (ut.riket.vtm ??= []).push(v);
}
ut.kallor.vardbetyg = { namn: "Vårdbetyg (vardbetyg.se) – öppna data, Nationell patientenkät (SKR)", licens: "CC BY 4.0", url: "https://vardbetyg.se/data/", hamtad: datum("fragor.csv") };

// --- Socialstyrelsen ---
const SS = path.join(RA, "socialstyrelsen");
if (finns(path.join(SS, "start.html"))) {
  const start = las(path.join(SS, "start.html"));
  const dold = (id) => (start.match(new RegExp(`id='${id}'[^>]*value='([^']*)'`)) ?? [])[1]?.split("|") ?? [];
  const reg = dold("RSS3_REGION"), kod = dold("RSS3_SJUKHUS"), txt = dold("RSS3_SJUKHUS_TEXT");
  const avk = (s) => s.replace(/<[^>]+>/g, "").replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/\s+/g, " ").trim();
  const namnTillKod = new Map(txt.map((t, i) => [`${reg[i]}|${avk(t)}`, kod[i]]));
  for (const f of fs.readdirSync(SS).filter((x) => /^bed-\d{4}-r\d+\.html$/.test(x))) {
    const [, ar, r] = f.match(/bed-(\d{4})-r(\d+)/);
    const s = las(path.join(SS, f));
    const tab = s.match(/id="ph1_GridView1"[\s\S]*?<\/table>/)?.[0]; if (!tab) continue;
    for (const tr of tab.matchAll(/<tr[\s\S]*?<\/tr>/g)) {
      const c = [...tr[0].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => avk(m[1]));
      if (c.length < 6) continue;
      const h = namnTillKod.get(`${r}|${c[1]}`); if (!h || !hsaSet.has(h)) continue;
      const v = [num(c[2]), num(c[3]), num(c[5]), num(c[4])];
      if (v[1] == null) continue;
      (enh(h).vt ??= {})[ar] = v; // [andel inom 0 dagar, andel inom 3 dagar, median dagar, antal]
      enh(h).vtReg = r;
    }
  }
  ut.kallor.socialstyrelsen = { namn: "Socialstyrelsens statistikdatabas för väntetider i primärvården (medicinsk bedömning)", licens: "Fri att använda med källhänvisning", url: "https://sdb.socialstyrelsen.se/vantetider-primarvard/", hamtad: finns(path.join(SS, "hamtad.txt")) ? las(path.join(SS, "hamtad.txt")).trim() : null, uppdaterad: start.match(/Senast uppdaterad:\s*([\d-]+)/)?.[1] ?? null };
}

// --- Listning ---
const LF = path.join(RA, "listning", "listning.json");
if (finns(LF)) {
  const L = JSON.parse(las(LF));
  const norm = (s) => s.toLowerCase().replace(/,.*$/, "").replace(/\b(vårdcentralen|vårdcentral|hälsocentral|närhälsan)\b/g, "").replace(/[^a-zåäö0-9]+/g, " ").trim();
  for (const [region, lan] of [["blekinge", "Blekinge län"], ["dalarna", "Dalarnas län"]]) {
    const R = L[region]; if (!R) continue;
    const kand = E.filter((e) => e.lan === lan && e.extra?.hsa_id);
    let traff = 0;
    for (const [namn, m] of Object.entries(R.enheter)) {
      const n = norm(namn); const e = kand.filter((x) => norm(x.namn) === n);
      if (e.length !== 1) { console.log(`listning ${region}: ingen säker träff för "${namn}"`); continue; }
      enh(e[0].extra.hsa_id).lista = { r: region, m }; traff++;
    }
    ut.kallor["listning_" + region] = { namn: R.kalla, url: R.url, hamtad: R.hamtad, traff };
  }
}
fs.writeFileSync(path.join(ROT, "src/data/patientdata.json"), JSON.stringify(ut));
const n = (k) => Object.values(ut.enheter).filter((x) => x[k]).length;
console.log({ fragor: n("fr"), historik: n("hist"), vantetid: n("vt"), listning: n("lista"), kommuner: Object.keys(ut.kommuner).length, byte: fs.statSync(path.join(ROT, "src/data/patientdata.json")).size });
