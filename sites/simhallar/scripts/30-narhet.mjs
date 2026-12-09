// Närhetsdata per bad (2026-12-09): hållplatser och parkeringar runt badet och uppgifter om anläggningen ur Wikidata.
// Källor (alla öppna):
//   - Hållplatser: OpenStreetMap via Overpass API (ODbL), data/raw/narhet/osm-hallplatser.json (fråga: q-hallplatser.txt)
//   - Parkeringar: OpenStreetMap, ../osm-data/data/raw/parking.json (samma uttag som parkeringssajten, ODbL)
//   - Anläggningens Wikidata-post (CC0): data/raw/narhet/wikidata-*.json, matchad på OSM-taggen wikidata eller på
//     namn + läge (högst 400 m). Bara öppningsår, arkitekt och svensk Wikipedia-artikel används.
//   - OSM-taggar på badets eget objekt (wheelchair, start_date): ../osm-data/data/raw/swim_candidates.json
// Kör: node scripts/30-narhet.mjs (från sites/simhallar). Skriver data/narhet.json.
import { readFileSync, writeFileSync } from "node:fs";
const las = (f) => JSON.parse(readFileSync(f, "utf8"));
// Rättelserna (data/fakta-rattelser.json) gäller även här: rättade eller nya kartpunkter (t.ex. från scripts/31-geokoda.mjs).
const RATT = las("data/fakta-rattelser.json");
const BAD = las("data/simhallar.json").map((e) => (RATT[e.id]?.falt ? { ...e, ...RATT[e.id].falt } : e));
const R = 6371e3, rad = (x) => (x * Math.PI) / 180;
const m = (a, b) => { const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
// Rutnät för snabb närhetssökning.
const rutnat = (pkt) => { const g = new Map(); for (const p of pkt) { const k = `${Math.floor(p.lat * 50)}:${Math.floor(p.lon * 25)}`; (g.get(k) ?? g.set(k, []).get(k)).push(p); } return g; };
const nara = (g, c) => { const ut = []; const a = Math.floor(c.lat * 50), b = Math.floor(c.lon * 25);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) ut.push(...(g.get(`${a + i}:${b + j}`) ?? [])); return ut; };

// ---------- Hållplatser ----------
const hp = las("data/raw/narhet/osm-hallplatser.json");
// [syd, väst, nord, öst] för städer med spårvagn i linjetrafik.
const SPARVAGN = [[59.15, 17.75, 59.50, 18.35], [57.60, 11.85, 57.85, 12.15], [58.52, 16.05, 58.65, 16.30], [55.68, 13.15, 55.73, 13.25]];
const typ = (t) => (t.railway === "subway_entrance" || t.station === "subway" || t.subway === "yes" ? "tunnelbana"
  : t.railway === "tram_stop" || t.tram === "yes" ? "spårvagn" : t.railway === "station" || t.railway === "halt" || t.train === "yes" ? "tåg"
  : t.highway === "bus_stop" ? "buss" : t.public_transport === "station" ? (t.bus === "yes" ? "buss" : "station") : "annan");
const HP = hp.elements.filter((e) => e.tags?.name && e.lat != null).map((e) => ({ lat: e.lat, lon: e.lon, namn: e.tags.name.trim(), typ: typ(e.tags) }))
  .filter((x) => x.typ !== "annan" && x.typ !== "station")
  // Spårvagn i linjetrafik finns bara i Stockholm, Göteborg, Norrköping och Lund. Övriga spårvagnshållplatser i OSM är
  // museispårvägar (t.ex. Malmö: Stadsbiblioteket, Eon), så de räknas inte (granskning 2026-12-09).
  .filter((x) => x.typ !== "spårvagn" || SPARVAGN.some(([s1, v1, n1, o1]) => x.lat >= s1 && x.lat <= n1 && x.lon >= v1 && x.lon <= o1));
const gHP = rutnat(HP);

// ---------- Parkeringar ----------
const pk = las("../osm-data/data/raw/parking.json");
const STANGD = /^(private|no|employees|residents|permit|delivery|bus|hgv|taxi|tourist_bus|disabled|customers;private)$/;
const PK = (pk.elements ?? pk).map((e) => ({ ...(e.center ?? { lat: e.lat, lon: e.lon }), t: e.tags ?? {} }))
  .filter((p) => p.lat != null && !STANGD.test(p.t.access ?? "") && !/underground|rooftop|street_side|lane|on_street/.test("") );
const gPK = rutnat(PK);

// ---------- Wikidata ----------
const wdRader = [...las("data/raw/narhet/wikidata-bad3.json").results.bindings, ...las("data/raw/narhet/wikidata-bad.json").results.bindings, ...las("data/raw/narhet/wikidata-osm.json").results.bindings];
const WD = new Map();
for (const b of wdRader) {
  const q = b.item.value.split("/").pop();
  const x = WD.get(q) ?? { qid: q, namn: b.itemLabel?.value, ark: new Set(), ar: null, wiki: null, lat: null, lon: null };
  const pt = b.coord?.value.match(/Point\(([-\d.]+) ([-\d.]+)\)/); if (pt) { x.lon = +pt[1]; x.lat = +pt[2]; }
  const d = b.opening?.value ?? b.inception?.value; if (d && (!x.ar || d.slice(0, 4) < x.ar)) x.ar = d.slice(0, 4);
  if (b.architectLabel?.value && !/^Q\d+$/.test(b.architectLabel.value)) x.ark.add(b.architectLabel.value);
  if (b.article?.value) x.wiki = b.article.value;
  WD.set(q, x);
}
const kand = las("../osm-data/data/raw/swim_candidates.json"); const OSM = new Map((kand.elements ?? kand).map((e) => [`osm-${e.type}-${e.id}`, e.tags ?? {}]));
const norm = (s) => String(s ?? "").toLowerCase().replace(/[^a-zåäö]/g, "");
const likt = (a, b) => { const x = norm(a), y = norm(b); return x && y && (x.includes(y) || y.includes(x) || x.slice(0, 6) === y.slice(0, 6)); };

const ut = {};
for (const e of BAD) {
  if (e.lat == null) continue;
  const c = { lat: e.lat, lon: e.lon };
  // Närmaste hållplats per namn och trafikslag (busshållplatser finns ofta en på var sida om gatan).
  const per = new Map();
  for (const h of nara(gHP, c)) { const d = m(c, h); if (d > 600) continue; const k = `${h.namn}|${h.typ}`; if (!per.has(k) || per.get(k).m > d) per.set(k, { namn: h.namn, typ: h.typ, m: Math.round(d / 10) * 10 }); }
  const hall = [...per.values()].sort((a, b) => a.m - b.m).slice(0, 5);
  const p = nara(gPK, c).map((x) => ({ ...x, d: m(c, x) })).filter((x) => x.d <= 250).sort((a, b) => a.d - b.d);
  const parkering = p.length ? {
    antal: p.length,
    avgiftsfria: p.filter((x) => x.t.fee === "no").length,
    avgift: p.filter((x) => x.t.fee === "yes").length,
    platser: p.reduce((s, x) => s + (Number(x.t.capacity) || 0), 0) || null,
    medPlatser: p.filter((x) => Number(x.t.capacity) > 0).length,
    rorelsehindrade: p.reduce((s, x) => s + (Number(x.t["capacity:disabled"]) || 0), 0) || null,
    narmast_m: Math.round(p[0].d / 10) * 10,
    maxtid: p.find((x) => x.t.maxstay)?.t.maxstay ?? null,
  } : null;
  const ot = OSM.get(e.extra?.osm_id) ?? {};
  let wd = ot.wikidata && WD.get(ot.wikidata);
  if (!wd) wd = [...WD.values()].filter((w) => w.lat != null && m(c, w) <= 400 && likt(w.namn, e.namn)).sort((a, b) => m(c, a) - m(c, b))[0] ?? null;
  const wikidata = wd && (wd.ar || wd.ark.size || wd.wiki) ? { qid: wd.qid, namn: wd.namn, ar: wd.ar, arkitekter: [...wd.ark], wiki: wd.wiki } : null;
  const osm = { rullstol: ot.wheelchair ?? null, toalettRullstol: ot["toilets:wheelchair"] ?? null, startar: ot.start_date ?? null };
  ut[e.id] = { hallplatser: hall, parkering, wikidata, osm: Object.values(osm).some(Boolean) ? osm : null };
}
writeFileSync("data/narhet.json", JSON.stringify({
  skapad: new Date().toISOString().slice(0, 10),
  osmHallplatser: hp.osm3s?.timestamp_osm_base?.slice(0, 10), osmParkering: las("../osm-data/data/meta.json").osm_data_tidsstampel?.slice(0, 10),
  bad: ut }, null, 1));
const v = Object.values(ut);
console.log(`${v.length} bad: ${v.filter((x) => x.hallplatser.length).length} med hållplats inom 600 m, ${v.filter((x) => x.parkering).length} med parkering inom 250 m, ${v.filter((x) => x.wikidata).length} med Wikidata, ${v.filter((x) => x.osm?.rullstol).length} med rullstolstagg`);
