// Kartpunkt för bad som saknar koordinat (2026-12-09), så att hållplatser, parkering och närmaste bad kan räknas.
// Källa: OpenStreetMap via Nominatim (ODbL), högst 1 anrop per sekund enligt Nominatims användarvillkor.
// Godtas bara när träffen ligger i rätt kommun och (för adress) på rätt gata, eller (för namn) är en bad-/sportanläggning.
// Kontrollera varje träff för hand innan den förs in i fakta-rattelser.json (Utebadet i Kungälv fick först en
// karateklubb på samma gata; rättat till 50-metersbassängen, OSM way 576710553).
// Resultatet skrivs till data/raw/narhet/geokod.json; scripts/30-narhet.mjs och fakta-rattelser.json använder det.
// Kör: node scripts/31-geokoda.mjs (från sites/simhallar).
import { readFileSync, writeFileSync, existsSync } from "node:fs";
const las = (f) => JSON.parse(readFileSync(f, "utf8"));
const BAD = las("data/simhallar.json"), R = las("data/fakta-rattelser.json");
const UT = "data/raw/narhet/geokod.json";
const ut = existsSync(UT) ? las(UT) : {};
const vila = (ms) => new Promise((r) => setTimeout(r, ms));
const fraga = async (p) => {
  const u = `https://nominatim.openstreetmap.org/search?${new URLSearchParams({ ...p, countrycodes: "se", format: "jsonv2", addressdetails: "1", limit: "5" })}`;
  const r = await fetch(u, { headers: { "user-agent": "simhallar.se-geokodning/1.0 (+https://simhallar.se/om/#kontakt)" } });
  await vila(1100);
  // HTTP-fel sparas inte som "ingen träff": badet hoppas över och provas igen vid nästa körning.
  if (!r.ok) throw new Error(`Nominatim svarade ${r.status}`);
  return r.json();
};
const norm = (s) => String(s ?? "").toLowerCase().replace(/[^a-zåäö0-9]/g, "");
const kommunOk = (a, k) => [a.municipality, a.city, a.town, a.county].some((x) => norm(x).includes(norm(k)));
for (const e0 of BAD) try {
  const r = R[e0.id]; const e = { ...e0, ...(r?.falt ?? {}) };
  if (e.lat != null || (r?.falt && "lat" in r.falt) || ut[e.id]) continue;
  let traff = null, metod = null;
  if (e.gatuadress) {
    const g = await fraga({ street: e.gatuadress, city: e.ort ?? e.kommun });
    const gata = norm(e.gatuadress.replace(/\s*\d.*$/, ""));
    traff = g.find((x) => norm(x.address?.road).includes(gata) && kommunOk(x.address ?? {}, e.kommun)) ?? null;
    metod = "adress";
  }
  if (!traff) {
    const g = await fraga({ q: `${e.namn}, ${e.kommun}` });
    traff = g.find((x) => /leisure|amenity|building/.test(x.category) && /sports_centre|swimming|water_park|public_bath|yes|sports_hall/.test(x.type) && kommunOk(x.address ?? {}, e.kommun)) ?? null;
    metod = "namn";
  }
  ut[e.id] = traff ? { lat: +traff.lat, lon: +traff.lon, metod, osm: `${traff.osm_type}/${traff.osm_id}`, visning: traff.display_name } : { ingen: true };
  console.log(e.namn, "|", e.kommun, "=>", traff ? `${metod}: ${traff.display_name}` : "ingen träff");
  writeFileSync(UT, JSON.stringify(ut, null, 1));
} catch (fel) { console.log(e0.namn, "| hoppas över:", fel.message); }
