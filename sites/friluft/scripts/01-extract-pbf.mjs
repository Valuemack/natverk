// Friluft: läser Geofabriks Sverige-PBF och plockar ut vindskydd, stugor, grillplatser, rastplatser,
// skyddade områden (naturreservat/nationalparker) och vandringsleder. Räknar också ut närhet till
// namngivet vatten, hav och leder för varje vindskydd/grillplats. Skriver data/raw/*.json.
//
//   node --max-old-space-size=6144 scripts/01-extract-pbf.mjs [--pbf=<fil>]
// Standardfil: ../loppisar/data/cache/sweden-latest.osm.pbf (delas med de andra OSM-sajterna), annars
// ../osm-data/data/cache/sweden-latest.osm.pbf. Läsaren (pbf.mjs) återanvänds oförändrad från osm-data.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { blobs, decodeBlock } from "../../osm-data/scripts/pbf.mjs";
import { distToSegM } from "../../osm-data/scripts/lib.mjs";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RAW = path.join(ROT, "data", "raw");
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, ...v] = a.replace(/^--/, "").split("="); return [k, v.join("=") || true]; }));
const KANDIDATER = [args.pbf, path.join(ROT, "..", "loppisar", "data", "cache", "sweden-latest.osm.pbf"), path.join(ROT, "..", "osm-data", "data", "cache", "sweden-latest.osm.pbf")].filter((x) => typeof x === "string");
const PBF = KANDIDATER.find((f) => fs.existsSync(f));
if (!PBF) throw new Error("Ingen PBF hittad. Ange --pbf=<fil> eller kör osm-data/scripts/extract-pbf.mjs --download först.");
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

// ---------- urval
const SKYDD_TYPER = /^(lean_to|basic_hut|weather_shelter|picnic_shelter|rock_shelter)$/;
const SKYDD_NAMN = /vindskydd|kåta|raststuga|rastskydd|grillkåta|slogbod|torvkåta|skärmskydd|vindskyd/i;
const P = {
  skydd: (t) => t.amenity === "shelter" && (SKYDD_TYPER.test(t.shelter_type || "") || (!t.shelter_type && SKYDD_NAMN.test(t.name || ""))) && !/^(private|no)$/.test(t.access || ""),
  stuga: (t) => (t.tourism === "wilderness_hut" || t.tourism === "alpine_hut") && !/^(private|no)$/.test(t.access || ""),
  grill: (t) => (t.leisure === "firepit" || t.amenity === "bbq") && !/^(private|no|customers)$/.test(t.access || ""),
  rast: (t) => t.highway === "rest_area",
  skyddat: (t) => t.leisure === "nature_reserve" || t.boundary === "national_park" || (t.boundary === "protected_area" && t.name),
  led: (t) => t.type === "route" && /^(hiking|foot)$/.test(t.route || "") && !!t.name,
  vatten: (t) => t.natural === "water" && !!t.name,
  kust: (t) => t.natural === "coastline",
};
const POI = ["skydd", "stuga", "grill", "rast"];
const arPoi = (t) => !!t && POI.some((k) => P[k](t));

class F64 { constructor(n = 1 << 22) { this.a = new Float64Array(n); this.n = 0; } push(x) { if (this.n === this.a.length) { const b = new Float64Array(this.a.length * 2); b.set(this.a); this.a = b; } this.a[this.n++] = x; } view() { return this.a.subarray(0, this.n); } }

const t0 = Date.now();
log(`PBF: ${PBF} (${(fs.statSync(PBF).size / 1e6).toFixed(0)} MB)`);

// ---------- pass 1: relationer
const offs = { node: [], way: [], relation: [] };
const relSkyddat = [], relLed = [], relVatten = [], relPoi = [];
const medlemmar = new Map(); // wayId -> roller ('s' skyddat, 'l' led, 'v' vatten, 'p' poi)
const markera = (id, r) => medlemmar.set(id, (medlemmar.get(id) || "") + r);
for (const b of blobs(PBF)) {
  if (b.type === "OSMHeader") continue;
  const kinds = decodeBlock(b.raw, { relation: true }, {
    relation(id, tags, members) {
      if (!tags) return;
      const ways = members.filter((m) => m.type === "way");
      if (P.skyddat(tags) && (tags.type === "multipolygon" || tags.type === "boundary")) { relSkyddat.push({ id, tags, members: ways }); ways.forEach((m) => markera(m.ref, "s")); }
      else if (P.led(tags)) { relLed.push({ id, tags, members: ways }); ways.forEach((m) => markera(m.ref, "l")); }
      else if (P.vatten(tags) && tags.type === "multipolygon") { relVatten.push({ id, tags, members: ways }); ways.forEach((m) => markera(m.ref, "v")); }
      else if (arPoi(tags) && tags.type === "multipolygon") { relPoi.push({ id, tags, members: ways }); ways.forEach((m) => markera(m.ref, "p")); }
    },
  });
  for (const k of kinds) offs[k].push(b.fileOffset);
}
log(`pass 1: skyddade ${relSkyddat.length}, leder ${relLed.length}, vatten-rel ${relVatten.length}, medlemsvägar ${medlemmar.size}`);

// ---------- pass 2: vägar
const behov = new F64(1 << 24);
const poiVagar = [], skyddatVagar = [], vattenVagar = [], kustVagar = [], medlemVagar = new Map();
for (const b of blobs(PBF, { offsets: [...new Set(offs.way)] })) {
  decodeBlock(b.raw, { way: true }, {
    way(id, tags, refs) {
      let spara = false;
      if (tags && arPoi(tags)) { poiVagar.push({ id, tags, refs }); spara = true; }
      if (tags && P.skyddat(tags)) { skyddatVagar.push({ id, tags, refs }); spara = true; }
      if (tags && P.vatten(tags)) { vattenVagar.push({ id, tags, refs }); spara = true; }
      if (tags && P.kust(tags)) { kustVagar.push({ id, refs }); spara = true; }
      if (medlemmar.has(id)) { medlemVagar.set(id, refs); spara = true; }
      if (spara) for (const r of refs) behov.push(r);
    },
  });
}
const sorterad = behov.view().sort();
let u = 0; for (let i = 0; i < sorterad.length; i++) if (i === 0 || sorterad[i] !== sorterad[i - 1]) sorterad[u++] = sorterad[i];
const ids = sorterad.slice(0, u);
log(`pass 2: poi-vägar ${poiVagar.length}, skyddade vägar ${skyddatVagar.length}, vatten ${vattenVagar.length}, kust ${kustVagar.length}, noder som behövs ${ids.length}`);

// ---------- pass 3: noder
const lat = new Float64Array(ids.length).fill(NaN), lon = new Float64Array(ids.length).fill(NaN);
const poiNoder = [];
const bs = (id) => { let lo = 0, hi = ids.length - 1; while (lo <= hi) { const m = (lo + hi) >> 1; if (ids[m] < id) lo = m + 1; else if (ids[m] > id) hi = m - 1; else return m; } return -1; };
for (const b of blobs(PBF, { offsets: [...new Set(offs.node)] })) {
  decodeBlock(b.raw, { node: true }, {
    node(id, la, lo, tags) {
      if (tags && arPoi(tags)) poiNoder.push({ type: "node", id, lat: +la.toFixed(6), lon: +lo.toFixed(6), tags });
      const k = bs(id); if (k >= 0) { lat[k] = la; lon[k] = lo; }
    },
  });
}
const pt = (id) => { const k = bs(id); return k >= 0 && !Number.isNaN(lat[k]) ? { lat: +lat[k].toFixed(6), lon: +lon[k].toFixed(6) } : null; };
const geom = (refs) => refs.map(pt).filter(Boolean);
log(`pass 3: poi-noder ${poiNoder.length}`);

// ---------- hjälpare
const mitt = (g) => { let a = 90, b = 180, c = -90, d = -180; for (const p of g) { a = Math.min(a, p.lat); c = Math.max(c, p.lat); b = Math.min(b, p.lon); d = Math.max(d, p.lon); } return { lat: +((a + c) / 2).toFixed(6), lon: +((b + d) / 2).toFixed(6), bbox: [a, b, c, d] }; };
// Douglas–Peucker i grader (räcker för att avgöra vad som ligger inom ett reservat)
function forenkla(g, tol = 0.0004) {
  if (g.length < 4) return g;
  const keep = new Uint8Array(g.length); keep[0] = keep[g.length - 1] = 1;
  const st = [[0, g.length - 1]];
  while (st.length) {
    const [s, e] = st.pop(); let max = 0, idx = -1;
    const ax = g[s].lon, ay = g[s].lat, bx = g[e].lon, by = g[e].lat, dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1e-18;
    for (let i = s + 1; i < e; i++) { const t = Math.max(0, Math.min(1, ((g[i].lon - ax) * dx + (g[i].lat - ay) * dy) / L)); const ex = ax + t * dx - g[i].lon, ey = ay + t * dy - g[i].lat; const d = ex * ex + ey * ey; if (d > max) { max = d; idx = i; } }
    if (idx > 0 && max > tol * tol) { keep[idx] = 1; st.push([s, idx], [idx, e]); }
  }
  return g.filter((_, i) => keep[i]);
}
const r6 = (p) => [+p.lat.toFixed(5), +p.lon.toFixed(5)];

// Segmentindex (rutnät) för närhetsfrågor mot vatten, kust och leder.
class SegIndex {
  constructor(cell = 0.01) { this.cell = cell; this.m = new Map(); }
  add(g, info) {
    for (let i = 1; i < g.length; i++) {
      const a = g[i - 1], b = g[i];
      const i0 = Math.floor(Math.min(a.lat, b.lat) / this.cell), i1 = Math.floor(Math.max(a.lat, b.lat) / this.cell);
      const j0 = Math.floor(Math.min(a.lon, b.lon) / this.cell), j1 = Math.floor(Math.max(a.lon, b.lon) / this.cell);
      if ((i1 - i0) * (j1 - j0) > 400) continue; // absurt långa segment
      for (let x = i0; x <= i1; x++) for (let y = j0; y <= j1; y++) { const k = x * 100000 + y; let arr = this.m.get(k); if (!arr) this.m.set(k, (arr = [])); arr.push([a, b, info]); }
    }
  }
  nara(p, maxM) {
    const i0 = Math.floor(p.lat / this.cell), j0 = Math.floor(p.lon / this.cell); const traffar = new Map();
    for (let x = i0 - 1; x <= i0 + 1; x++) for (let y = j0 - 1; y <= j0 + 1; y++) {
      for (const [a, b, info] of this.m.get(x * 100000 + y) || []) {
        const d = distToSegM(p.lat, p.lon, a, b);
        if (d <= maxM && (!traffar.has(info) || traffar.get(info) > d)) traffar.set(info, d);
      }
    }
    return [...traffar].map(([info, d]) => ({ ...info, m: Math.round(d) })).sort((x, y) => x.m - y.m);
  }
}

// ---------- POI
const poiAlla = [
  ...poiNoder,
  ...poiVagar.map((w) => { const g = geom(w.refs); if (!g.length) return null; const c = mitt(g); return { type: "way", id: w.id, lat: c.lat, lon: c.lon, tags: w.tags }; }).filter(Boolean),
  ...relPoi.map((r) => { const g = r.members.flatMap((m) => geom(medlemVagar.get(m.ref) || [])); if (!g.length) return null; const c = mitt(g); return { type: "relation", id: r.id, lat: c.lat, lon: c.lon, tags: r.tags }; }).filter(Boolean),
];
log(`POI totalt ${poiAlla.length}`);

// vatten (namngivna sjöar/vattendrag-ytor) + kust + leder
const vIdx = new SegIndex(0.01);
for (const w of vattenVagar) vIdx.add(geom(w.refs), { typ: "vatten", namn: w.tags.name, vatten: w.tags.water || "sjö" });
for (const r of relVatten) { const info = { typ: "vatten", namn: r.tags.name, vatten: r.tags.water || "sjö" }; for (const m of r.members) { const g = geom(medlemVagar.get(m.ref) || []); if (g.length) vIdx.add(g, info); } }
const KUST = { typ: "hav", namn: null };
for (const w of kustVagar) vIdx.add(geom(w.refs), KUST);
const lIdx = new SegIndex(0.01);
const ledInfo = new Map();
for (const r of relLed) {
  const info = { typ: "led", id: r.id, namn: r.tags.name };
  ledInfo.set(r.id, { id: r.id, namn: r.tags.name, natverk: r.tags.network || null, operator: r.tags.operator || null, webb: r.tags.website || null, distans: r.tags.distance || null });
  for (const m of r.members) { const g = geom(medlemVagar.get(m.ref) || []); if (g.length) lIdx.add(g, info); }
}
log(`index klara: vatten-celler ${vIdx.m.size}, led-celler ${lIdx.m.size}`);

const poiUt = poiAlla.map((e) => {
  const p = { lat: e.lat, lon: e.lon };
  const v = vIdx.nara(p, 200);
  const l = lIdx.nara(p, 300);
  const typ = POI.find((k) => P[k](e.tags));
  return { osm: `${e.type[0]}${e.id}`, typ, lat: e.lat, lon: e.lon, tags: e.tags, vatten: v.slice(0, 2), leder: [...new Map(l.map((x) => [x.namn, x])).values()].slice(0, 3).map((x) => ({ id: x.id, namn: x.namn, m: x.m })) };
});

// ---------- skyddade områden (polygoner, förenklade)
const ringar = (r) => {
  const ytter = [], inre = [];
  for (const m of r.members) { const g = geom(medlemVagar.get(m.ref) || []); if (g.length > 1) (m.role === "inner" ? inre : ytter).push(g); }
  return { ytter, inre };
};
const skyddatUt = [
  ...relSkyddat.map((r) => ({ osm: `r${r.id}`, tags: r.tags, ...ringar(r) })),
  ...skyddatVagar.map((w) => ({ osm: `w${w.id}`, tags: w.tags, ytter: [geom(w.refs)], inre: [] })),
].filter((s) => s.ytter.some((g) => g.length > 2)).map((s) => {
  const alla = s.ytter.flat(); const c = mitt(alla);
  return { osm: s.osm, tags: s.tags, lat: c.lat, lon: c.lon, bbox: c.bbox.map((x) => +x.toFixed(5)), ytter: s.ytter.map((g) => forenkla(g).map(r6)), inre: s.inre.map((g) => forenkla(g).map(r6)) };
});

const meta = { genererad: new Date().toISOString(), kalla: `pbf:${path.basename(PBF)}`, pbf_datum: fs.statSync(PBF).mtime.toISOString(), licens: "© OpenStreetMap-bidragsgivare, ODbL 1.0" };
fs.mkdirSync(RAW, { recursive: true });
const skriv = (namn, data) => { fs.writeFileSync(path.join(RAW, `${namn}.json`), JSON.stringify({ ...meta, data })); log(`  ${namn}: ${data.length}`); };
skriv("poi", poiUt);
skriv("skyddat", skyddatUt);
skriv("leder", [...ledInfo.values()]);
log(`klart på ${((Date.now() - t0) / 60000).toFixed(1)} min`);
