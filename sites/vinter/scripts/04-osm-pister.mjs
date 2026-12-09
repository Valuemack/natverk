// Skidspår, elljusspår, slalombackar, liftar och skidanläggningar ur OpenStreetMap (Geofabrik-PBF).
// Overpass gav 504 i november 2026, därför läses PBF-filen direkt med osm-data:s beroendefria läsare.
//   node --max-old-space-size=4096 scripts/04-osm-pister.mjs [--pbf=<fil>]
// Utdata: data/raw/pister.json (cache: hoppar över om filen är yngre än 6 dygn och PBF inte är nyare).
import fs from "node:fs";
import path from "node:path";
import { blobs, decodeBlock } from "../../osm-data/scripts/pbf.mjs";
import { RAW, ROT, log, skrivJson, alderTimmar, langdM } from "./lib.mjs";

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, ...v] = a.replace(/^--/, "").split("="); return [k, v.length ? v.join("=") : true]; }));
const UT = path.join(RAW, "pister.json");

function hittaPbf() {
  if (args.pbf && args.pbf !== true) return args.pbf;
  const kandidater = ["osm-data", "loppisar", "parkering-lek"].map((s) => path.resolve(ROT, "..", s, "data", "cache", "sweden-latest.osm.pbf"));
  const finns = kandidater.filter((f) => fs.existsSync(f)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  if (!finns.length) throw new Error("Ingen PBF hittad. Kör osm-data/scripts/extract-pbf.mjs --download eller ange --pbf=<fil>.");
  return finns[0];
}

const PISTE = new Set(["nordic", "downhill", "sled", "skitour"]);
const LIFT = new Set(["chair_lift", "drag_lift", "t-bar", "j-bar", "platter", "gondola", "cable_car", "mixed_lift", "magic_carpet", "rope_tow"]);
const SPARNAMN = /elljus|eljus|motionsspår|skidspår|längdspår|skidled/i;
const BEHALL = ["name", "piste:type", "piste:grooming", "piste:difficulty", "piste:lit", "lit", "piste:name", "piste:oneway", "aerialway", "landuse", "highway", "route", "type", "operator", "website", "ref", "seasonal", "access", "sport"];

const intressantVag = (t) => !!t && (PISTE.has(t["piste:type"]) || LIFT.has(t.aerialway) || t.landuse === "winter_sports"
  || (t.name && SPARNAMN.test(t.name) && (t.highway || t.leisure === "track")));
const intressantRel = (t) => !!t && ((t.route === "piste" || (t.type === "route" && PISTE.has(t["piste:type"]))) || (t.landuse === "winter_sports" && t.type === "multipolygon"));
const smal = (t) => Object.fromEntries(Object.entries(t ?? {}).filter(([k]) => BEHALL.includes(k)));

const pbf = hittaPbf();
const pbfTid = fs.statSync(pbf).mtimeMs;
if (!args.tvinga && alderTimmar(UT) < 6 * 24 && fs.statSync(UT).mtimeMs > pbfTid) {
  log("pister.json är färsk – hoppar över (--tvinga för att köra ändå)");
  process.exit(0);
}
log(`PBF: ${pbf} (${(fs.statSync(pbf).size / 1e6).toFixed(0)} MB, ${new Date(pbfTid).toISOString().slice(0, 10)})`);

// Pass 1: relationer + blockindex
const offs = { node: [], way: [], relation: [] };
const rels = [];
const medlemsVagar = new Set();
let osmTid = null;
for (const b of blobs(pbf)) {
  if (b.type === "OSMHeader") continue;
  const kinds = decodeBlock(b.raw, { relation: true }, {
    relation(id, tags, members) {
      if (!intressantRel(tags)) return;
      const w = members.filter((m) => m.type === "way").map((m) => m.ref);
      rels.push({ id, tags: smal(tags), vagar: w });
      for (const r of w) medlemsVagar.add(r);
    },
  });
  for (const k of kinds) offs[k].push(b.fileOffset);
}
log(`pass 1: ${rels.length} relationer, ${medlemsVagar.size} medlemsvägar`);

// Pass 2: vägar
const vagar = new Map();
const behovs = new Set();
for (const b of blobs(pbf, { offsets: [...new Set(offs.way)] })) {
  decodeBlock(b.raw, { way: true }, {
    way(id, tags, refs) {
      const egen = intressantVag(tags);
      if (!egen && !medlemsVagar.has(id)) return;
      vagar.set(id, { id, tags: smal(tags), egen, refs });
      for (const r of refs) behovs.add(r);
    },
  });
}
log(`pass 2: ${vagar.size} vägar, ${behovs.size} noder behövs`);

// Pass 3: noder
const nod = new Map();
for (const b of blobs(pbf, { offsets: [...new Set(offs.node)] })) {
  decodeBlock(b.raw, { node: true }, {
    node(id, lat, lon) { if (behovs.has(id)) nod.set(id, { lat: +lat.toFixed(6), lon: +lon.toFixed(6) }); },
  });
}
log(`pass 3: ${nod.size} noder`);

const geo = (w) => w.refs.map((r) => nod.get(r)).filter(Boolean);
const mitt = (pts) => pts.length ? pts[Math.floor(pts.length / 2)] : null;
const ytaCentrum = (pts) => {
  if (!pts.length) return null;
  let la = 0, lo = 0; for (const p of pts) { la += p.lat; lo += p.lon; }
  return { lat: +(la / pts.length).toFixed(6), lon: +(lo / pts.length).toFixed(6) };
};

const utVagar = [];
const vagLangd = new Map();
for (const w of vagar.values()) {
  const pts = geo(w);
  const len = Math.round(langdM(pts));
  vagLangd.set(w.id, { len, pts });
  if (!w.egen) continue;
  const yta = w.tags.landuse === "winter_sports";
  // Glesa ut punkterna (för kommuntilldelning per delsträcka och karta): var ~250 m.
  const glesa = [];
  let acc = 250;
  for (let i = 0; i < pts.length; i++) {
    if (i > 0) acc += langdM([pts[i - 1], pts[i]]);
    if (acc >= 250 || i === pts.length - 1) { glesa.push([pts[i].lat, pts[i].lon]); acc = 0; }
  }
  utVagar.push({ id: w.id, tags: w.tags, len_m: yta ? 0 : len, center: yta ? ytaCentrum(pts) : mitt(pts), pts: yta ? [] : glesa });
}
const utRels = rels.map((r) => {
  let len = 0; const pts = [];
  for (const id of r.vagar) { const v = vagLangd.get(id); if (v) { len += v.len; pts.push(...v.pts); } }
  const yta = r.tags.landuse === "winter_sports";
  return { id: r.id, tags: r.tags, vagar: r.vagar, len_m: yta ? 0 : Math.round(len), center: yta ? ytaCentrum(pts) : mitt(pts) };
}).filter((r) => r.center);

skrivJson(UT, { kalla: "OpenStreetMap (Geofabrik-utdrag)", osm_datum: new Date(pbfTid).toISOString().slice(0, 10), vagar: utVagar, relationer: utRels });
log(`klart: ${utVagar.length} vägar, ${utRels.length} relationer → ${UT}`);
