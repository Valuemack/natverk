// Hämtar hållplatser (buss, spårvagn, tåg, tunnelbana) inom 600 m från varje bibliotek ur OpenStreetMap via Overpass API.
// Licens: ODbL (© OpenStreetMaps bidragsgivare). Körs för hand när biblioteken ändras; resultatet sparas i
// data/raw/osm-hallplatser.json (incheckas inte) och används av scripts/narhet.mjs.
//   node scripts/fetch-hallplatser.mjs
import fs from "node:fs";
const URL_ = process.env.OVERPASS_URL ?? "https://overpass-api.de/api/interpreter";
// Koordinaträttelser i src/data/rattelser.json gäller även här. IDS=bibdb-Kung,bibdb-Asel hämtar bara de enheterna.
const RATT = JSON.parse(fs.readFileSync("src/data/rattelser.json", "utf8"));
const IDS = process.env.IDS ? new Set(process.env.IDS.split(",")) : null;
const E = JSON.parse(fs.readFileSync("data/bibliotek.json", "utf8"))
  .map((e) => (RATT[e.id]?.falt?.lat != null ? { ...e, lat: RATT[e.id].falt.lat, lon: RATT[e.id].falt.lon } : e))
  .filter((e) => e.lat != null && (!IDS || IDS.has(e.id)));
const ut = "data/raw/osm-hallplatser.json";
const res = fs.existsSync(ut) ? JSON.parse(fs.readFileSync(ut, "utf8")) : { hamtad: null, element: {} };
const R = 600;
// BATCHAR=640,800 kör om bara de delarna (t.ex. efter 502 från servern).
const BARA = process.env.BATCHAR ? new Set(process.env.BATCHAR.split(",").map(Number)) : null;
const misslyckade = [];
const STEG = Number(process.env.STEG ?? 80);
for (let i = 0; i < E.length; i += STEG) {
  if (BARA && !BARA.has(i)) continue;
  const del = E.slice(i, i + STEG);
  const runt = (f) => del.map((e) => `${f}(around:${R},${e.lat},${e.lon});`).join("");
  const q = `[out:json][timeout:180];(${runt('node["highway"="bus_stop"]')}${runt('node["railway"~"^(station|halt|tram_stop)$"]')}${runt('node["public_transport"="station"]')});out body;`;
  let ok = false;
  for (let f = 0; f < 4; f++) {
    const r = await fetch(URL_, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": "biblioteken.nu datahamtning (info@biblioteken.nu)" }, body: new URLSearchParams({ data: q }) });
    const j = r.ok ? await r.json().catch(() => null) : null;
    if (j?.elements) { for (const el of j.elements) res.element[el.id] = { lat: el.lat, lon: el.lon, tags: el.tags }; ok = true; break; }
    console.log("fel", r.status, "försök", f + 1); await new Promise((x) => setTimeout(x, 20000 * (f + 1)));
  }
  if (!ok) misslyckade.push(i);
  console.log(i + del.length, "/", E.length, Object.keys(res.element).length);
  await new Promise((x) => setTimeout(x, 5000));
}
res.hamtad = new Date().toISOString().slice(0, 10);
if (misslyckade.length) console.log("Misslyckades, kör om med BATCHAR=" + misslyckade.join(","));
fs.writeFileSync(ut, JSON.stringify(res));
