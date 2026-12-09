// Hållplatser och offentliga toaletter ur OpenStreetMap (ODbL) för lekplatssidornas avsnitt om läget.
// Läser Geofabriks Sverige-uttag som de andra OSM-sajterna redan har hämtat (../loppisar/data/cache/ eller
// ../osm-data/data/cache/sweden-latest.osm.pbf, inga nya nedladdningar) och skriver data/narhet-osm.json.
// Bara noder: highway=bus_stop, railway=tram_stop|station|halt, amenity=toilets (inte privata).
// Hållplatslägen med samma namn inom 150 meter (två sidor av gatan) slås ihop till ett.
//
// Kan bara köras lokalt (PBF-filen är inte incheckad); data/narhet-osm.json checkas in och läses av bygget.
//
//   node scripts/osm-narhet.mjs [--pbf=<fil>]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { blobs, decodeBlock } from "../../osm-data/scripts/pbf.mjs";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = process.argv.find((a) => a.startsWith("--pbf="))?.slice(6);
const PBF = [arg, path.join(ROT, "../loppisar/data/cache/sweden-latest.osm.pbf"), path.join(ROT, "../osm-data/data/cache/sweden-latest.osm.pbf")].find((f) => f && fs.existsSync(f));
if (!PBF) throw new Error("Ingen PBF hittad (--pbf=<fil>).");
const osmDatum = fs.statSync(PBF).mtime.toISOString().slice(0, 10);

const r5 = (x) => Math.round(x * 1e5) / 1e5;
const hall = [], toa = [];
const privat = (t) => /^(private|no|customers)$/.test(t.access ?? "");
for (const b of blobs(PBF)) {
  if (b.type !== "OSMData") continue;
  decodeBlock(b.raw, { node: true }, {
    node(id, la, lo, t) {
      if (!t) return;
      if (t.highway === "bus_stop" || /^(tram_stop|station|halt)$/.test(t.railway ?? "")) {
        if (t.disused || t["disused:highway"] || privat(t)) return;
        const typ = t.highway === "bus_stop" ? "buss" : t.railway === "tram_stop" ? "spårvagn" : "tåg";
        hall.push([r5(la), r5(lo), t.name ?? null, typ]);
      } else if (t.amenity === "toilets" && !privat(t)) {
        toa.push([r5(la), r5(lo), t.fee === "yes" ? 1 : t.fee === "no" ? 0 : null, t.wheelchair === "yes" ? 1 : t.wheelchair === "no" ? 0 : null, t.changing_table === "yes" ? 1 : null]);
      }
    },
    way() {}, relation() {},
  });
}
// Slå ihop hållplatslägen med samma namn och typ inom 150 meter.
const km = (a, b) => { const R = Math.PI / 180, x = Math.sin((b[0] - a[0]) * R / 2) ** 2 + Math.cos(a[0] * R) * Math.cos(b[0] * R) * Math.sin((b[1] - a[1]) * R / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
const perNamn = new Map();
const hallar = [];
for (const h of hall) {
  const key = h[2] ? `${h[2]}|${h[3]}` : null;
  const l = key ? perNamn.get(key) ?? [] : [];
  if (key && l.some((x) => km(x, h) < 0.15)) continue;
  if (key) { l.push(h); perNamn.set(key, l); }
  hallar.push(h);
}
const ut = { kalla: "OpenStreetMap (highway=bus_stop, railway=tram_stop/station/halt, amenity=toilets), © OpenStreetMap-bidragsgivare, ODbL", osmDatum,
  falt: { hallplatser: ["lat", "lon", "namn", "typ"], toaletter: ["lat", "lon", "avgift (1/0/null)", "rullstol (1/0/null)", "skötbord (1/null)"] },
  hallplatser: hallar, toaletter: toa };
fs.writeFileSync(path.join(ROT, "data/narhet-osm.json"), JSON.stringify(ut));
console.log(`${hall.length} hållplatslägen -> ${hallar.length}, ${toa.length} toaletter, OSM ${osmDatum}`);
