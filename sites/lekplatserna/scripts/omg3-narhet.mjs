// Omgång 3: badplatser (Havs- och vattenmyndigheten, Badplatsen, öppna data; finns redan i sites/api-data) och
// naturreservat (Naturvårdsverket, Naturvårdsregistret, CC0; finns redan i sites/friluft) som ligger nära någon lekplats.
// Bara de som ligger inom 3 km (badplats) respektive 2 km (reservatets mittpunkt) från en lekplats sparas, med de fält
// sidorna använder. Körs från sites/lekplatserna:  node scripts/omg3-narhet.mjs  ->  data/bad-reservat.json
import { readFileSync, writeFileSync } from "node:fs";
const las = (f) => JSON.parse(readFileSync(f, "utf8"));
const LEK = las("../parkering-lek/data/lekplatser.json").filter((e) => e.kommun && e.lat != null);
const km = (a, b) => { const R = 6371, r = Math.PI / 180, dl = (b.lat - a.lat) * r, dn = (b.lon - a.lon) * r; const x = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
const ruta = (lat, lon) => `${Math.floor(lat * 30)}:${Math.floor(lon * 15)}`; // ~3,7 km
const G = new Map(); for (const e of LEK) { const k = ruta(e.lat, e.lon); if (!G.has(k)) G.set(k, []); G.get(k).push(e); }
const nara = (p, max) => { const [a, b] = ruta(p.lat, p.lon).split(":").map(Number); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const e of G.get(`${i}:${j}`) ?? []) if (km(p, e) <= max) return true; return false; };
const bad = las("../api-data/data/badplatser.json").filter((b) => b.lat != null && nara(b, 3)).map((b) => ({
  id: b.id, namn: b.namn, kommun: b.kommun, lat: b.lat, lon: b.lon, typ: b.typ, eu: !!b.extra?.eu_badplats,
  klass: b.extra?.klassificering?.klass ?? null, klassAr: b.extra?.klassificering?.ar ?? null,
}));
const F = las("../friluft/data/friluft.json");
const res = F.reservat.filter((r) => r.lat != null && r.typ === "naturreservat" && nara(r, 2)).map((r) => ({
  id: r.id, namn: r.namn, kommuner: r.kommuner, lat: r.lat, lon: r.lon, ha: r.areaHa, bildat: r.bildat, href: r.egenSida ? r.href : null,
}));
writeFileSync("data/bad-reservat.json", JSON.stringify({
  kalla: { bad: "Havs- och vattenmyndigheten, Badplatsen (öppna data)", res: `${F.meta.kalla_nvr} (CC0), ${F.meta.nvr_datum}` },
  bad, res,
}));
console.log("badplatser", bad.length, "reservat", res.length);
