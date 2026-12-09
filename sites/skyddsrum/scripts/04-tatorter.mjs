// SCB:s tätorter 2025 (öppna geodata, CC0) kopplade till skyddsrumsregistret. Skriver data/tatorter.json:
// för varje tätort kod, namn, kommunkod, folkmängd, mittpunkt, skyddsrummen innanför tätortsgränsen (skyddsrumsnummer)
// och det närmaste skyddsrummet från tätortens mittpunkt (fågelvägen).
//
//   node scripts/04-tatorter.mjs [sökväg till tätortsfil med förenklade gränser]
//
// Indata: samma förenklade tätortsgränser som lekplatserna.se använder (sites/lekplatserna/data/tatorter.json,
// framtagen ur SCB:s WFS stat:Tatorter_2025 med scripts/scb-tatorter.mjs där). Bara yttre ringar, förenklade
// till ungefär 50–90 meter, så ett skyddsrum precis vid tätortsgränsen kan hamna fel. Saknas filen behålls förra
// körningens data/tatorter.json.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROT = join(dirname(fileURLToPath(import.meta.url)), "..");
const IN = process.argv[2] ?? join(ROT, "..", "lekplatserna", "data", "tatorter.json");
if (!existsSync(IN)) { console.log(`${IN} saknas – behåller data/tatorter.json`); process.exit(0); }

const scb = JSON.parse(readFileSync(IN, "utf8"));
const sr = JSON.parse(readFileSync(join(ROT, "data", "skyddsrum.json"), "utf8")).skyddsrum;

const innanfor = (x, y, ring) => {
  let inne = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inne = !inne;
  }
  return inne;
};
const km = (a, b) => {
  const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
};

// Rutnät (0,1°) över skyddsrummen för snabb uppslagning.
const G = 0.1, nat = new Map();
const cell = (lat, lon) => `${Math.floor(lat / G)}_${Math.floor(lon / G)}`;
for (const s of sr) { const c = cell(s.lat, s.lon); (nat.get(c) ?? nat.set(c, []).get(c)).push(s); }

const ut = [];
for (const t of scb.tatorter) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const r of t.ringar) for (const [x, y] of r) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  const inne = [];
  for (let i = Math.floor(minY / G); i <= Math.floor(maxY / G); i++) for (let j = Math.floor(minX / G); j <= Math.floor(maxX / G); j++) {
    for (const s of nat.get(`${i}_${j}`) ?? []) {
      if (s.lon < minX || s.lon > maxX || s.lat < minY || s.lat > maxY) continue;
      if (t.ringar.some((r) => innanfor(s.lon, s.lat, r))) inne.push(s.nr);
    }
  }
  // Närmaste skyddsrum från tätortens mittpunkt: sök i växande rutor tills träffen är säker.
  let bast = null;
  for (let rad = 1; rad <= 40 && !(bast && bast.km < (rad - 1) * G * 55); rad++) {
    const i0 = Math.floor(t.lat / G), j0 = Math.floor(t.lon / G);
    for (let i = i0 - rad; i <= i0 + rad; i++) for (let j = j0 - rad; j <= j0 + rad; j++) {
      for (const s of nat.get(`${i}_${j}`) ?? []) { const d = km(t, s); if (!bast || d < bast.km) bast = { nr: s.nr, km: Math.round(d * 100) / 100 }; }
    }
  }
  ut.push({ kod: t.kod, namn: t.namn, kommunkod: t.kommunkod, bef: t.bef, lat: t.lat, lon: t.lon, sr: inne.sort(), narmast: bast });
}
const fil = { kalla: scb.kalla, url: scb.url, referensdag: scb.referensdag, hamtad: scb.hamtad, kopplad: new Date().toISOString().slice(0, 10), tatorter: ut };
writeFileSync(join(ROT, "data", "tatorter.json"), JSON.stringify(fil));
const med = ut.filter((t) => t.sr.length);
console.log(`tatorter: ${ut.length} tätorter, ${med.length} med skyddsrum, ${med.reduce((a, t) => a + t.sr.length, 0)} av ${sr.length} skyddsrum innanför en tätortsgräns`);
