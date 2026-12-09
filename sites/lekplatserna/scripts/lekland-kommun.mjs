// Sätter kommun på varje lekland i data/lekland.json med OpenStreetMaps kommungränser (admin_level 7, ODbL),
// som är mycket noggrannare än SCB:s generaliserade gränser (cirka 540 000 punkter mot 9 700).
// Läser ../osm-data/data/raw/admin.json och ../osm-data/data/kommuner.json (ändras inte).
// Skriver kommun, kommunkod, kommun_metod "osm-gräns" och gransavstand_m (avstånd till närmaste kommungräns).
// En punkt som inte ligger i någon kommunyta (t.ex. på en kaj i havet) får närmaste kommun och kommun_metod "närmaste kommun".
// Kör: node scripts/lekland-kommun.mjs (från sites/lekplatserna).
import { readFileSync, writeFileSync } from "node:fs";

const ADMIN = "../osm-data/data/raw/admin.json";
const NAMN = Object.fromEntries(JSON.parse(readFileSync("../osm-data/data/kommuner.json", "utf8")).map((k) => [k.kommunkod, k.namn]));
const kommuner = JSON.parse(readFileSync(ADMIN, "utf8")).elements
  .filter((x) => x.tags?.admin_level === "7" && x.tags["ref:scb"])
  .map((x) => ({ kod: x.tags["ref:scb"], segs: x.members.filter((m) => m.geometry).flatMap((m) => m.geometry.slice(1).map((p, i) => [m.geometry[i], p])) }));

const R = 6371000, rad = Math.PI / 180;
// Avstånd punkt–segment i meter (lokal plan projektion, räcker för några km).
function avstand(p, a, b) {
  const k = Math.cos(p.lat * rad);
  const ax = (a.lon - p.lon) * k, ay = a.lat - p.lat, bx = (b.lon - p.lon) * k, by = b.lat - p.lat;
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0;
  return Math.hypot(ax + t * dx, ay + t * dy) * rad * R;
}
// Jämn–udda-regeln på alla segment (outer och inner) – kräver inte att vägarna sätts ihop till ringar.
const inne = (p, segs) => segs.reduce((c, [a, b]) => ((a.lat > p.lat) !== (b.lat > p.lat) && p.lon < ((b.lon - a.lon) * (p.lat - a.lat)) / (b.lat - a.lat) + a.lon ? !c : c), false);

const fil = "data/lekland.json";
const d = JSON.parse(readFileSync(fil, "utf8"));
const andrade = [];
for (const x of d.poster) {
  const p = { lat: x.lat, lon: x.lon };
  let trf = kommuner.find((k) => inne(p, k.segs));
  const narmast = (lista) => lista.map((k) => ({ k, m: Math.min(...k.segs.map(([a, b]) => avstand(p, a, b))) })).sort((a, b) => a.m - b.m)[0];
  const kand = kommuner.filter((k) => k.segs.some(([a]) => Math.abs(a.lat - p.lat) < 0.2 && Math.abs(a.lon - p.lon) < 0.4));
  const n = narmast(kand.length ? kand : kommuner);
  const metod = trf ? "osm-gräns" : "närmaste kommun";
  trf ??= n.k;
  const fore = x.kommun;
  x.kommun = NAMN[trf.kod] ?? x.kommun;
  x.kommunkod = trf.kod;
  x.kommun_metod = metod;
  x.gransavstand_m = Math.round(n.m);
  if (fore !== x.kommun) andrade.push(`${x.namn ?? x.id}: ${fore} -> ${x.kommun} (${x.gatuadress ?? ""} ${x.ort ?? ""})`);
}
d.kommun_kalla = "Kommungränser: OpenStreetMap admin_level 7 (© OpenStreetMap-bidragsgivare, ODbL), kontrollerade 2026-12-08";
writeFileSync(fil, JSON.stringify(d, null, 1) + "\n");
console.log(`${d.poster.length} poster, ${andrade.length} bytte kommun`);
for (const a of andrade) console.log(" ", a);
console.log("utan kommunyta:", d.poster.filter((x) => x.kommun_metod !== "osm-gräns").map((x) => `${x.namn} ${x.kommun} ${x.gransavstand_m} m`).join("; "));
