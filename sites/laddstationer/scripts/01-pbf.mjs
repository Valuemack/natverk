// Plockar ut laddstationer, Europavägar (E4/E6/E18/E20) och gatunamn nära laddstationer ur en Geofabrik-PBF.
// Används när Overpass inte svarar (vanligt). Samma format som 01-hamta.mjs i data/raw/.
//   node --max-old-space-size=6144 scripts/01-pbf.mjs [--pbf=<fil>]
// Standardfil: ../loppisar/data/cache/sweden-latest.osm.pbf (delad cache, laddas ned av loppisar-bygget).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { blobs, decodeBlock } from "../../osm-data/scripts/pbf.mjs";
import { writeJSON, log, Grid, distToSegM } from "../../osm-data/scripts/lib.mjs";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RAW = path.join(ROT, "data", "raw");
const arg = process.argv.find((a) => a.startsWith("--pbf="));
const PBF = arg ? arg.slice(6) : path.join(ROT, "..", "loppisar", "data", "cache", "sweden-latest.osm.pbf");
if (!fs.existsSync(PBF)) throw new Error(`PBF saknas: ${PBF}`);

const ARRAD = (t) => t?.amenity === "charging_station";
const EVAG = /(^|;)\s*E ?(4|6|18|20)\s*(;|$)/;
const ISEVAG = (t) => t && /^(motorway|trunk|primary|motorway_link|trunk_link)$/.test(t.highway) && !/_link$/.test(t.highway) && EVAG.test(t.ref || "");
const GATA = new Set(["primary", "secondary", "tertiary", "unclassified", "residential", "living_street", "pedestrian", "service", "road", "trunk", "motorway"]);

class F64 {
  constructor(n = 1 << 20) { this.a = new Float64Array(n); this.n = 0; }
  push(x) { if (this.n === this.a.length) { const b = new Float64Array(this.a.length * 2); b.set(this.a); this.a = b; } this.a[this.n++] = x; }
  view() { return this.a.subarray(0, this.n); }
}

const t0 = Date.now();
log(`PBF: ${PBF} (${(fs.statSync(PBF).size / 1e6).toFixed(0)} MB, ${fs.statSync(PBF).mtime.toISOString().slice(0, 10)})`);

// Pass 1: blockindex
const offs = { node: [], way: [] };
let osmBase = null;
for (const b of blobs(PBF)) {
  if (b.type === "OSMHeader") {
    const r = b.raw; let p = 0;
    const vi = () => { let x = 0, s = 1, c; do { c = r[p++]; x += (c & 0x7f) * s; s *= 128; } while (c & 0x80); return x; };
    while (p < r.length) { const tg = vi(), f = Math.floor(tg / 8), wt = tg & 7; if (wt === 0) { const v = vi(); if (f === 32) osmBase = new Date(v * 1000).toISOString(); } else if (wt === 2) { const l = vi(); p += l; } else if (wt === 1) p += 8; else if (wt === 5) p += 4; else break; }
    continue;
  }
  const kinds = decodeBlock(b.raw, { relation: true }, { relation() {} });
  for (const k of kinds) if (offs[k]) offs[k].push(b.fileOffset);
}
osmBase ||= fs.statSync(PBF).mtime.toISOString();
log(`pass 1: blocks n/w ${offs.node.length}/${offs.way.length}, osm_base ${osmBase}`);

// Pass 2: vägar
const need = new F64(1 << 23);
const laddVagar = [], eVagar = [];
const st = { names: [], start: [], refs: new F64(1 << 24) };
for (const b of blobs(PBF, { offsets: [...new Set(offs.way)] })) {
  decodeBlock(b.raw, { way: true }, {
    way(id, tags, refs) {
      let keep = false;
      if (ARRAD(tags)) { laddVagar.push({ id, tags, refs }); keep = true; }
      if (ISEVAG(tags)) { eVagar.push({ id, tags, refs }); keep = true; }
      if (tags?.name && GATA.has(tags.highway)) {
        st.names.push(tags.name); st.start.push(st.refs.n);
        for (const r of refs) st.refs.push(r);
        keep = true;
      }
      if (keep) for (const r of refs) need.push(r);
    },
  });
}
st.start.push(st.refs.n);
const sorted = need.view().sort();
let u = 0; for (let i = 0; i < sorted.length; i++) if (i === 0 || sorted[i] !== sorted[i - 1]) sorted[u++] = sorted[i];
const ids = sorted.slice(0, u);
log(`pass 2: laddvägar ${laddVagar.length}, E-vägar ${eVagar.length}, gator ${st.names.length}, noder ${ids.length}`);

// Pass 3: noder
const lat = new Float64Array(ids.length).fill(NaN), lon = new Float64Array(ids.length).fill(NaN);
const laddNoder = [];
const bs = (id) => { let lo = 0, hi = ids.length - 1; while (lo <= hi) { const m = (lo + hi) >> 1; if (ids[m] < id) lo = m + 1; else if (ids[m] > id) hi = m - 1; else return m; } return -1; };
let j = 0, ok = true, sist = -Infinity;
for (const b of blobs(PBF, { offsets: [...new Set(offs.node)] })) {
  decodeBlock(b.raw, { node: true }, {
    node(id, la, lo, tags) {
      if (ARRAD(tags)) laddNoder.push({ type: "node", id, lat: +la.toFixed(7), lon: +lo.toFixed(7), tags });
      if (id < sist) ok = false; sist = id;
      let k;
      if (ok) { while (j < ids.length && ids[j] < id) j++; k = j < ids.length && ids[j] === id ? j : -1; } else k = bs(id);
      if (k >= 0) { lat[k] = la; lon[k] = lo; }
    },
  });
}
const pt = (id) => { const k = bs(id); return k >= 0 && !Number.isNaN(lat[k]) ? { lat: +lat[k].toFixed(6), lon: +lon[k].toFixed(6) } : null; };
log(`pass 3: laddnoder ${laddNoder.length}`);

const center = (g) => {
  const p = g.filter(Boolean); if (!p.length) return null;
  return { lat: +(p.reduce((s, x) => s + x.lat, 0) / p.length).toFixed(7), lon: +(p.reduce((s, x) => s + x.lon, 0) / p.length).toFixed(7) };
};
const meta = { fetched: new Date().toISOString(), osm_base: osmBase, source: `pbf:${path.basename(PBF)}`, copyright: "© OpenStreetMap contributors, ODbL" };
const ladd = [...laddNoder, ...laddVagar.map((w) => ({ type: "way", id: w.id, tags: w.tags, center: center(w.refs.map(pt)) })).filter((w) => w.center)];
fs.mkdirSync(RAW, { recursive: true });
writeJSON(path.join(RAW, "laddning.json"), { ...meta, elements: ladd });
writeJSON(path.join(RAW, "evagar.json"), { ...meta, elements: eVagar.map((w) => ({ type: "way", id: w.id, tags: { ref: w.tags.ref, highway: w.tags.highway, name: w.tags.name }, geometry: w.refs.map(pt).filter(Boolean) })) });

// Gator inom 150 m från en laddstation (för namn som "Laddstation vid Storgatan").
const g = new Grid(0.003);
for (const e of ladd) { const c = e.lat != null ? e : e.center; g.add(c.lat, c.lon, c); }
const gator = [];
for (let i = 0; i < st.names.length; i++) {
  const geom = []; for (let k = st.start[i]; k < st.start[i + 1]; k++) geom.push(pt(st.refs.a[k]));
  let traff = false;
  for (let k = 1; k < geom.length && !traff; k++) {
    const a = geom[k - 1], b = geom[k]; if (!a || !b) continue;
    const r = Math.ceil((Math.max(Math.abs(a.lat - b.lat), Math.abs(a.lon - b.lon)) / 2 + 0.0025) / 0.003);
    for (const c of g.near((a.lat + b.lat) / 2, (a.lon + b.lon) / 2, r)) if (distToSegM(c.lat, c.lon, a, b) <= 150) { traff = true; break; }
  }
  if (traff) gator.push({ type: "way", tags: { name: st.names[i] }, geometry: geom.filter(Boolean) });
}
writeJSON(path.join(RAW, "gator.json"), { ...meta, elements: gator });
log(`klart: ${ladd.length} laddstationer, ${eVagar.length} E-vägsdelar, ${gator.length} gator på ${((Date.now() - t0) / 60000).toFixed(1)} min`);
