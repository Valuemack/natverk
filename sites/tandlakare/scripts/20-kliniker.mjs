// Bygger data/kliniker.json: klinikregister (1177 + OSM) med priser från klinikernas egna webbplatser
// (data/klinikpriser-webb.json) och Folktandvårdens regionala prislistor (data/ftv-prislistor.json).
// Inga hämtningar här – bara sammanslagning. Körs: node scripts/20-kliniker.mjs
import fs from "fs"; import path from "path"; import { fileURLToPath } from "url";
const DATA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../data");
const las = (f, std) => (fs.existsSync(path.join(DATA, f)) ? JSON.parse(fs.readFileSync(path.join(DATA, f), "utf8")) : std);
const KLIN = las("tandlakare.json", []);
const OSM = las("raw/dentist.json", { elements: [] });
const WEBB = las("klinikpriser-webb.json", { kliniker: {} });
const FTV = las("ftv-prislistor.json", {});
const REF = Object.fromEntries(las("referenspriser-2026.json", []).map((r) => [r.nr, r.allman]));

const KORT = ["Stockholm", "Uppsala", "Södermanland", "Östergötland", "Jönköping", "Kronoberg", "Kalmar", "Gotland", "Blekinge", "Skåne", "Halland", "Västra Götaland", "Värmland", "Örebro", "Västmanland", "Dalarna", "Gävleborg", "Västernorrland", "Jämtland", "Västerbotten", "Norrbotten"];
const lanKort = (l) => KORT.find((x) => (l || "").startsWith(x)) ?? null;
const vard = (u) => { try { return new URL(/^https?:/i.test(u) ? u : "http://" + u).host.replace(/^www\./, "").toLowerCase(); } catch { return null; } };
const arFtv = (k) => k.kedja === "Folktandvården" || /folktandv/i.test(k.namn) || /folktandvard/i.test(vard(k.webb || "") || "") || k.extra?.agarform === "region";
const rad = (lat1, lon1, lat2, lon2) => { const R = 6371e3, t = Math.PI / 180; const a = Math.sin(((lat2 - lat1) * t) / 2) ** 2 + Math.cos(lat1 * t) * Math.cos(lat2 * t) * Math.sin(((lon2 - lon1) * t) / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(a)); };
const ord = (s) => new Set((s || "").toLowerCase().replace(/[^a-zåäö0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !/^(tandläkare|tandläkarna|tandvård|tandvården|tandklinik|tandklinik|kliniken|dental|och)$/.test(w)));
const likhet = (a, b) => { const A = ord(a), B = ord(b); if (!A.size || !B.size) return 0; let n = 0; for (const w of A) if (B.has(w)) n++; return n / Math.min(A.size, B.size); };

// Hur många kliniker delar samma pris-URL (kedjans gemensamma prislista)?
const urlAntal = new Map();
for (const p of Object.values(WEBB.kliniker)) for (const u of new Set(Object.values(p).map((x) => x.url))) urlAntal.set(u, (urlAntal.get(u) || 0) + 1);

const osmPunkter = OSM.elements.map((e) => ({ t: e.tags || {}, lat: e.lat ?? e.center?.lat, lon: e.lon ?? e.center?.lon, id: `${e.type}/${e.id}` })).filter((e) => e.lat != null);
const OSM_DATUM = (OSM.hamtad || "").slice(0, 10);
const stat = { totalt: 0, kalla: { "1177": 0, osm: 0, webb: 0, ftv: 0 }, egnaPriser: 0, kedjepriser: 0, ftvPriser: 0, egenSida: 0, osmBerikade: 0 };

const ut = [];
for (const k of KLIN) {
  if (!k.kommun || !k.lan) continue;
  const fran1177 = !!k.extra?.url_1177 || k.kallor.some((s) => /1177/.test(s));
  const franOsm = k.kallor.some((s) => /OpenStreetMap/.test(s));
  const kallor = [];
  if (fran1177) kallor.push({ typ: "1177", namn: "1177 Vårdguiden, Hitta vård (Inera)", url: k.extra?.url_1177 || "https://www.1177.se/hitta-vard/", datum: k.uppdaterad });
  if (franOsm) kallor.push({ typ: "osm", namn: "OpenStreetMap (ODbL)", url: k.extra?.osm_id ? `https://www.openstreetmap.org/${k.extra.osm_id.replace("osm:", "")}` : "https://www.openstreetmap.org/", datum: k.uppdaterad });
  let webb = k.webb, telefon = k.telefon;
  // Berika från OSM: närmaste punkt inom 60 m, eller inom 300 m med liknande namn.
  if (!franOsm && k.lat != null) {
    let bast = null;
    for (const p of osmPunkter) { const d = rad(k.lat, k.lon, p.lat, p.lon); if (d < 60 && likhet(k.namn, p.t.name) >= 0.5 && (!bast || d < bast.d)) bast = { ...p, d }; }
    if (bast) {
      const w = bast.t.website || bast.t["contact:website"], tel = bast.t.phone || bast.t["contact:phone"];
      let anv = false;
      if (!webb && w) { webb = w; anv = true; }
      if (!telefon && tel) { telefon = tel; anv = true; }
      if (anv) { stat.osmBerikade++; kallor.push({ typ: "osm", namn: "OpenStreetMap (ODbL)", url: `https://www.openstreetmap.org/${bast.id}`, datum: OSM_DATUM }); }
    }
  }
  const ftv = arFtv(k);
  const lan = lanKort(k.lan);
  let priser = null, prisTyp = null;
  if (ftv && FTV[lan]?.priser && Object.keys(FTV[lan].priser).length) {
    priser = null; // Folktandvårdens priser gäller hela regionen och hämtas från ftv-prislistor.json vid bygget
    prisTyp = "ftv"; kallor.push({ typ: "ftv", namn: `Folktandvårdens prislista, ${lan}`, url: FTV[lan].url, datum: FTV[lan].hamtad }); stat.ftvPriser++;
  } else if (!ftv && WEBB.kliniker[k.id]) {
    priser = WEBB.kliniker[k.id];
    const delad = Object.values(priser).some((x) => (urlAntal.get(x.url) || 0) > 1);
    prisTyp = delad ? "kedja" : "egen";
    const urls = [...new Set(Object.values(priser).map((x) => x.url))];
    for (const u of urls) kallor.push({ typ: "webb", namn: "Klinikens egen webbplats", url: u, datum: priser[Object.keys(priser).find((nr) => priser[nr].url === u)].hamtad });
    if (delad) stat.kedjepriser++; else stat.egnaPriser++;
  }
  for (const s of new Set(kallor.map((x) => x.typ))) stat.kalla[s]++;
  const antalPriser = priser ? Object.keys(priser).length : prisTyp === "ftv" ? Object.keys(FTV[lan].priser).length : 0;
  const egenSida = prisTyp === "egen" && antalPriser >= 4;
  if (egenSida) stat.egenSida++;
  ut.push({
    id: k.id, slug: k.slug, namn: k.namn, kedja: ftv ? "Folktandvården" : k.kedja, typ: k.typ, ftv,
    gatuadress: k.gatuadress, postnummer: k.postnummer, ort: k.ort, kommun: k.kommun, lan,
    lat: k.lat, lon: k.lon, telefon, webb, oppettider: k.oppettider,
    priser, prisTyp, egenSida, kallor,
  });
}
stat.totalt = ut.length;
ut.sort((a, b) => a.lan.localeCompare(b.lan, "sv") || a.kommun.localeCompare(b.kommun, "sv") || a.namn.localeCompare(b.namn, "sv"));
fs.writeFileSync(path.join(DATA, "kliniker.json"), JSON.stringify({ byggd: new Date().toISOString().slice(0, 10), statistik: stat, kliniker: ut }));
console.log(JSON.stringify(stat, null, 1));
