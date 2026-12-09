// vindskydden.se: kompletterar poi.json med närmaste parkering och hållplats per plats, och räknar
// ut ledernas längd ur geometrin (summan av ledens vägar). Läser samma PBF som 01-extract-pbf.mjs.
//
//   node --max-old-space-size=6144 scripts/03-narhet.mjs [--pbf=<fil>]
// Skriver data/raw/narhet.json: { platser: { osmId: { p: [m, namn|null, avgift|null], h: [m, namn|null, slag] } }, leder: { relId: km } }
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { blobs, decodeBlock } from "../../osm-data/scripts/pbf.mjs";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RAW = path.join(ROT, "data", "raw");
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, ...v] = a.replace(/^--/, "").split("="); return [k, v.join("=") || true]; }));
const PBF = [args.pbf, path.join(ROT, "..", "loppisar", "data", "cache", "sweden-latest.osm.pbf"), path.join(ROT, "..", "osm-data", "data", "cache", "sweden-latest.osm.pbf")].filter((x) => typeof x === "string").find((f) => fs.existsSync(f));
if (!PBF) throw new Error("Ingen PBF hittad.");
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

const arParkering = (t) => t.amenity === "parking" && !/^(private|no|customers|delivery|permit)$/.test(t.access || "") && !/^(underground|multi-storey|rooftop)$/.test(t.parking || "");
const hallplatsSlag = (t) => (t.highway === "bus_stop" || (t.public_transport === "platform" && t.bus === "yes")) ? "buss"
  : (t.railway === "station" || t.railway === "halt") && t.usage !== "freight" && t.station !== "subway" ? "tåg" : null;
const arLed = (t) => t.type === "route" && /^(hiking|foot)$/.test(t.route || "") && !!t.name;

const poi = JSON.parse(fs.readFileSync(path.join(RAW, "poi.json"), "utf8")).data.filter((p) => p.typ !== "rast");
log(`PBF ${PBF}, platser ${poi.length}`);

// ---------- pass 1: relationer (leder)
const offs = { node: [], way: [] };
const ledVagar = new Map(); // wayId -> [relId]
const ledIds = new Set();
for (const b of blobs(PBF)) {
  if (b.type === "OSMHeader") continue;
  const kinds = decodeBlock(b.raw, { relation: true }, {
    relation(id, tags, members) {
      if (!tags || !arLed(tags)) return;
      ledIds.add(id);
      for (const m of members) if (m.type === "way") { const a = ledVagar.get(m.ref); if (a) a.push(id); else ledVagar.set(m.ref, [id]); }
    },
  });
  for (const k of kinds) if (offs[k]) offs[k].push(b.fileOffset);
}
log(`pass 1: leder ${ledIds.size}, ledvägar ${ledVagar.size}`);

// ---------- pass 2: vägar (ledvägar och parkeringsytor)
const vagRefs = new Map(); // wayId -> refs (ledvägar)
const parkVagar = [];
const behov = [];
for (const b of blobs(PBF, { offsets: [...new Set(offs.way)] })) {
  decodeBlock(b.raw, { way: true }, {
    way(id, tags, refs) {
      if (ledVagar.has(id)) { vagRefs.set(id, refs); for (const r of refs) behov.push(r); }
      if (tags && arParkering(tags)) { parkVagar.push({ id, tags, ref: refs[0], refs: refs.length > 8 ? [refs[0], refs[Math.floor(refs.length / 2)]] : refs }); for (const r of refs.length > 8 ? [refs[0], refs[Math.floor(refs.length / 2)]] : refs) behov.push(r); }
    },
  });
}
const ids = Float64Array.from(behov).sort();
let u = 0; for (let i = 0; i < ids.length; i++) if (i === 0 || ids[i] !== ids[i - 1]) ids[u++] = ids[i];
const nid = ids.subarray(0, u);
log(`pass 2: parkeringsytor ${parkVagar.length}, noder som behövs ${nid.length}`);

// ---------- pass 3: noder
const lat = new Float64Array(nid.length).fill(NaN), lon = new Float64Array(nid.length).fill(NaN);
const bs = (id) => { let lo = 0, hi = nid.length - 1; while (lo <= hi) { const m = (lo + hi) >> 1; if (nid[m] < id) lo = m + 1; else if (nid[m] > id) hi = m - 1; else return m; } return -1; };
const parkeringar = [], hallplatser = [];
for (const b of blobs(PBF, { offsets: [...new Set(offs.node)] })) {
  decodeBlock(b.raw, { node: true }, {
    node(id, la, lo, tags) {
      const k = bs(id); if (k >= 0) { lat[k] = la; lon[k] = lo; }
      if (!tags) return;
      if (arParkering(tags)) parkeringar.push({ lat: la, lon: lo, namn: tags.name || null, avgift: tags.fee === "yes" ? true : tags.fee === "no" ? false : null });
      const s = hallplatsSlag(tags); if (s) hallplatser.push({ lat: la, lon: lo, namn: tags.name || null, slag: s });
    },
  });
}
for (const w of parkVagar) {
  const pts = w.refs.map((r) => { const k = bs(r); return k >= 0 && !Number.isNaN(lat[k]) ? [lat[k], lon[k]] : null; }).filter(Boolean);
  if (!pts.length) continue;
  const la = pts.reduce((s, p) => s + p[0], 0) / pts.length, lo = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  parkeringar.push({ lat: la, lon: lo, namn: w.tags.name || null, avgift: w.tags.fee === "yes" ? true : w.tags.fee === "no" ? false : null });
}
log(`pass 3: parkeringar ${parkeringar.length}, hållplatser ${hallplatser.length}`);

// ---------- avstånd
const R = Math.PI / 180;
const avst = (a, b) => { const x = Math.sin((b.lat - a.lat) * R / 2) ** 2 + Math.cos(a.lat * R) * Math.cos(b.lat * R) * Math.sin((b.lon - a.lon) * R / 2) ** 2; return 12742000 * Math.asin(Math.sqrt(x)); };
const rutnat = (lista, cell = 0.05) => { const m = new Map(); for (const p of lista) { const k = `${Math.floor(p.lat / cell)}|${Math.floor(p.lon / cell)}`; let a = m.get(k); if (!a) m.set(k, (a = [])); a.push(p); } return { m, cell }; };
const narmast = (idx, p, maxM) => {
  const i0 = Math.floor(p.lat / idx.cell), j0 = Math.floor(p.lon / idx.cell); let bast = null, bm = Infinity;
  for (let x = i0 - 1; x <= i0 + 1; x++) for (let y = j0 - 2; y <= j0 + 2; y++) for (const q of idx.m.get(`${x}|${y}`) || []) { const d = avst(p, q); if (d < bm) { bm = d; bast = q; } }
  return bast && bm <= maxM ? { q: bast, m: Math.round(bm) } : null;
};
const pIdx = rutnat(parkeringar), hIdx = rutnat(hallplatser);
const platser = {};
for (const p of poi) {
  const pk = narmast(pIdx, p, 3000), hp = narmast(hIdx, p, 3000);
  const ut = {};
  if (pk) ut.p = [pk.m, pk.q.namn, pk.q.avgift];
  if (hp) ut.h = [hp.m, hp.q.namn, hp.q.slag];
  if (pk || hp) platser[p.osm] = ut;
}

// ---------- ledlängder
const ledM = new Map();
for (const [wid, rels] of ledVagar) {
  const refs = vagRefs.get(wid); if (!refs) continue;
  let m = 0, f = null;
  for (const r of refs) { const k = bs(r); if (k < 0 || Number.isNaN(lat[k])) continue; const q = { lat: lat[k], lon: lon[k] }; if (f) m += avst(f, q); f = q; }
  for (const rel of new Set(rels)) ledM.set(rel, (ledM.get(rel) ?? 0) + m);
}
const leder = Object.fromEntries([...ledM].map(([id, m]) => [id, +(m / 1000).toFixed(1)]));

fs.writeFileSync(path.join(RAW, "narhet.json"), JSON.stringify({ genererad: new Date().toISOString(), pbf: path.basename(PBF), pbf_datum: fs.statSync(PBF).mtime.toISOString().slice(0, 10), licens: "© OpenStreetMap-bidragsgivare, ODbL 1.0", platser, leder }));
log(`klart: platser med närhet ${Object.keys(platser).length}, leder med längd ${Object.keys(leder).length}`);
