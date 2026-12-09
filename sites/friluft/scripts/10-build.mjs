// Bygger data/friluft.json av data/raw/{poi,skyddat,leder,nvr}.json + osm-data:s kommungränser och orter.
//   node scripts/10-build.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { polygonOf, Polygon, Grid, distM } from "../../osm-data/scripts/lib.mjs";
import { slug, lanKortnamn } from "../../../packages/core/src/katalog.js";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RAW = path.join(ROT, "data", "raw");
const OSMRAW = path.join(ROT, "..", "osm-data", "data", "raw");
const las = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

const POI = las(path.join(RAW, "poi.json"));
const SKYDDAT = las(path.join(RAW, "skyddat.json")).data;
// NV:s beskrivningar är HTML med &nbsp; m.m. – gör om till ren text i stycken (tom rad emellan).
const ENT = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", ndash: "–", mdash: "—", aring: "å", Aring: "Å", auml: "ä", Auml: "Ä", ouml: "ö", Ouml: "Ö", eacute: "é", hellip: "…", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", deg: "°", shy: "" };
function rensaHtml(h) {
  if (!h) return null;
  const t = h.replace(/<\/(p|div|li|h\d)>|<br\s*\/?>/gi, "\n\n").replace(/<[^>]+>/g, "")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n] ?? m).replace(/[ \t ]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  return t.length >= 40 ? t : null;
}
const LEDER_RAW = las(path.join(RAW, "leder.json")).data;
const NVR = fs.existsSync(path.join(RAW, "nvr.json")) ? las(path.join(RAW, "nvr.json")) : { data: [], hamtad: null };
// Närmaste parkering och hållplats per plats + ledernas längd ur geometrin (scripts/03-narhet.mjs).
const NARHET = fs.existsSync(path.join(RAW, "narhet.json")) ? las(path.join(RAW, "narhet.json")) : { platser: {}, leder: {} };

// ---------- kommuner och län (OSM admin, samma som osm-data)
const ADMIN = las(path.join(OSMRAW, "admin.json"));
const LAN_P = ADMIN.elements.filter((e) => e.tags?.admin_level === "4").map((e) => ({ kod: e.tags["ref:SE:scb"], namn: e.tags["name:sv"] || e.tags.name, poly: polygonOf(e) }));
const lanByKod = Object.fromEntries(LAN_P.map((l) => [l.kod, l.namn]));
const KOM_P = ADMIN.elements.filter((e) => e.tags?.admin_level === "7").map((e) => ({
  kod: e.tags["ref:scb"] || e.tags.ref, namn: e.tags.short_name || (e.tags["name:sv"] || e.tags.name).replace(/ (kommun|stad)$/i, ""), poly: polygonOf(e),
}));
for (const k of KOM_P) k.lan = lanByKod[k.kod?.slice(0, 2)] || null;
function locate(lat, lon) {
  let hit = KOM_P.find((k) => k.poly?.contains(lat, lon));
  if (!hit) {
    let best = null, bd = Infinity;
    for (const k of KOM_P) if (k.poly?.inBBox(lat, lon, 0.1)) { const d = k.poly.distanceM(lat, lon); if (d < bd) { bd = d; best = k; } }
    if (best && bd < 1500) hit = best;
  }
  return hit ? { kommun: hit.namn, lan: hit.lan } : null;
}
log(`kommuner ${KOM_P.length}, län ${LAN_P.length}`);

// ---------- orter
const PW = { city: 2, town: 1.5, village: 1, suburb: 1, hamlet: 0.6 };
const placeGrid = new Grid(0.1);
for (const p of las(path.join(OSMRAW, "places.json")).elements) if (p.tags?.name && PW[p.tags.place]) placeGrid.add(p.lat, p.lon, { namn: p.tags["name:sv"] || p.tags.name, typ: p.tags.place, lat: p.lat, lon: p.lon });
function narmasteOrt(lat, lon) {
  let best = null, bs = Infinity;
  for (const p of placeGrid.near(lat, lon, 1)) {
    const d = distM(lat, lon, p.lat, p.lon);
    const s = p.typ === "hamlet" ? (d < 3000 ? d * 2.5 : Infinity) : d / PW[p.typ];
    if (s < bs && d < 15000) { bs = s; best = { namn: p.namn, m: Math.round(d) }; }
  }
  return best;
}

// ---------- skyddade områden: OSM-polygoner kopplade till Naturvårdsregistret
const norm = (s) => (s || "").toLowerCase().replace(/naturreservat|nationalpark|kulturreservat|naturvårdsområde|\(.*?\)/g, "").replace(/[^a-zåäö0-9]+/g, " ").trim();
const osmPoly = SKYDDAT.map((s) => ({
  ...s,
  nvrid: s.tags["ref:NVRID"] || null,
  poly: new Polygon([...s.ytter, ...s.inre].map((g) => g.map(([la, lo]) => ({ lat: la, lon: lo })))),
  kommun: locate(s.lat, s.lon)?.kommun ?? null,
}));
const osmByNvr = new Map(osmPoly.filter((s) => s.nvrid).map((s) => [String(s.nvrid), s]));
const osmByNamn = new Map();
for (const s of osmPoly) { const k = norm(s.tags.name); if (!k) continue; if (!osmByNamn.has(k)) osmByNamn.set(k, []); osmByNamn.get(k).push(s); }

const TYP_NV = { Naturreservat: "naturreservat", Nationalpark: "nationalpark", Kulturreservat: "kulturreservat" };
const kommunNamn = new Set(KOM_P.map((k) => k.namn));
const reservat = [];
let kopplade = 0;
for (const o of NVR.data) {
  const kommuner = (o.kommunerAsText || "").split(/\s*,\s*/).map((x) => x.trim()).filter((x) => kommunNamn.has(x));
  let osm = osmByNvr.get(String(o.id));
  if (!osm) { const kand = osmByNamn.get(norm(o.namn)) || []; osm = kand.find((s) => kommuner.includes(s.kommun)) || (kand.length === 1 ? kand[0] : null); }
  if (osm) { kopplade++; osm.nv = o.id; }
  const bildat = o.ursprBeslutsdatum ? new Date(o.ursprBeslutsdatum).getUTCFullYear() : null;
  const syften = (o.syften || []).map((s) => (s.beskrivning ? `${s.namn}: ${s.beskrivning}` : s.namn)).filter(Boolean);
  const lan = (o.lanAsText || "").split(/\s*,\s*/).map((x) => x.replace(/ Län$/, " län")).filter(Boolean);
  reservat.push({
    id: String(o.id), namn: o.namn, typ: TYP_NV[o.skyddstyp] ?? "naturreservat",
    kommuner, lan, areaHa: o.areaHa ?? null, landHa: o.landareaHa ?? null, vattenHa: o.vattenareaHa ?? null, skogHa: o.skogAreaHa ?? null,
    bildat, iucn: o.iucnKategori ? o.iucnKategori.split(",")[0].trim() : null, iucnText: o.iucnKategori || null,
    forvaltare: o.forvaltare || null, beskrivning: rensaHtml(o.beskrivning), syften,
    lat: osm?.lat ?? o.mitt?.lat ?? null, lon: osm?.lon ?? o.mitt?.lon ?? null,
    webb: osm?.tags.website || osm?.tags["lst:url"] || null, wikipedia: osm?.tags.wikipedia || null,
    _poly: osm?.poly || null,
  });
}
log(`reservat ${reservat.length}, kopplade till OSM-polygon ${kopplade}`);

// ---------- POI -> objekt
const TYP = (t) => {
  if (t.leisure === "firepit" || t.amenity === "bbq") return "grillplats";
  if (t.highway === "rest_area") return "rastplats";
  if (t.tourism === "wilderness_hut" || t.tourism === "alpine_hut") return "stuga";
  if (t.amenity === "shelter") return /^(basic_hut|picnic_shelter)$/.test(t.shelter_type || "") ? "stuga" : "vindskydd";
  return null;
};
const UNDER = (t) => t.shelter_type || t.tourism || t.leisure || t.amenity || t.highway;
const ja = (v) => v === "yes" || v === "designated";
const resGrid = new Grid(0.2);
for (const r of reservat) if (r._poly) resGrid.add(r.lat, r.lon, r);
const iReservat = (lat, lon) => {
  for (const r of resGrid.near(lat, lon, 2)) if (r._poly.contains(lat, lon)) return r;
  return null;
};
const ledById = new Map(LEDER_RAW.map((l) => [l.id, l]));

let objekt = [];
for (const p of POI.data) {
  const typ = TYP(p.tags); if (!typ || typ === "rastplats") continue; // vägrastplatser hör inte till ämnet
  const loc = locate(p.lat, p.lon); if (!loc) continue;
  const t = p.tags;
  const vatten = p.vatten.find((v) => v.typ === "vatten" && v.m <= 150) || null;
  const hav = p.vatten.find((v) => v.typ === "hav" && v.m <= 150) || null;
  const leder = p.leder.filter((l) => l.m <= 150).map((l) => ({ id: l.id, namn: l.namn, m: l.m }));
  const res = iReservat(p.lat, p.lon);
  objekt.push({
    id: p.osm, typ, undertyp: UNDER(t), osmNamn: t.name || null, lat: p.lat, lon: p.lon, kommun: loc.kommun, lan: loc.lan,
    ort: narmasteOrt(p.lat, p.lon),
    eldstad: ja(t.fireplace) || ja(t.bbq) || ja(t.fire) || typ === "grillplats",
    ved: ja(t.firewood) || ja(t.wood_provided), toalett: ja(t.toilets), dricksvatten: ja(t.drinking_water),
    bord: ja(t.bench) || ja(t.table) || ja(t.picnic_table), rullstol: t.wheelchair === "yes", sovplatser: Number(t.capacity || t.beds) || null,
    sop: ja(t.waste_basket), skyddad: ja(t.covered), operator: t.operator || null, webb: t.website || null,
    beskrivning: t.description || t["description:sv"] || null, avgift: t.fee === "yes" ? true : t.fee === "no" ? false : null,
    vatten: vatten ? { namn: vatten.namn, typ: vatten.vatten, m: vatten.m } : null, hav: hav ? hav.m : null,
    leder, reservat: res?.id ?? null,
    parkering: NARHET.platser[p.osm]?.p ? { m: NARHET.platser[p.osm].p[0], namn: NARHET.platser[p.osm].p[1] ?? null, avgift: NARHET.platser[p.osm].p[2] ?? null } : null,
    hallplats: NARHET.platser[p.osm]?.h ? { m: NARHET.platser[p.osm].h[0], namn: NARHET.platser[p.osm].h[1] ?? null, slag: NARHET.platser[p.osm].h[2] } : null,
  });
}
log(`objekt ${objekt.length}`);

// Dubbletter: samma typ och samma namn (eller båda utan namn) inom 50 m är samma plats ritad två gånger
// (t.ex. nod + yta). Behåll den med flest uppgifter.
{
  const g = new Grid(0.01); const bort = new Set();
  const poang = (o) => Object.values(o).filter((v) => v === true || (v && typeof v === "string")).length;
  for (const o of objekt) g.add(o.lat, o.lon, o);
  for (const o of objekt) {
    if (bort.has(o)) continue;
    for (const x of g.near(o.lat, o.lon, 1)) {
      if (x === o || bort.has(x) || x.typ !== o.typ || (x.osmNamn ?? "").toLowerCase() !== (o.osmNamn ?? "").toLowerCase()) continue;
      if (distM(o.lat, o.lon, x.lat, x.lon) > 50) continue;
      const [beh, slask] = poang(x) > poang(o) ? [x, o] : [o, x];
      for (const [nyckel, v] of Object.entries(slask)) if (v === true && beh[nyckel] === false) beh[nyckel] = true;
      bort.add(slask); if (slask === o) break;
    }
  }
  for (let i = objekt.length - 1; i >= 0; i--) if (bort.has(objekt[i])) objekt.splice(i, 1);
  log(`dubbletter borttagna: ${bort.size}, kvar ${objekt.length}`);
}
// Namn som bara är typen ("Eldstad", "Grillplats", "Fire pit") räknas som namnlösa.
const GENERISKT_NAMN = /^(vindskydd|vindskyd|vindskjul|grillplats(en)?|grill|grillar|eldstad|eldplats|eldning|fire ?pit|firepit|bbq|barbecue|shelter|lean-?to|rastplats|raststuga|kåta|grillkåta|skärmtak|lägerplats|picnic( area| shelter)?|picknickplats|rest area|eldstad med grill|grillplats med vindskydd)( \d+| [a-z])?$/i;
for (const o of objekt) if (o.osmNamn && (GENERISKT_NAMN.test(o.osmNamn.trim()) || /^[\d\s.,:#-]*$/.test(o.osmNamn) || o.osmNamn.trim().length < 3)) o.osmNamn = null;

// Grillplats i närheten av vindskydd/stuga (≤ 60 m) och dubbletter av grillplatser (≤ 15 m).
const grillGrid = new Grid(0.01);
for (const o of objekt) if (o.typ === "grillplats") grillGrid.add(o.lat, o.lon, o);
for (const o of objekt) {
  if (o.typ !== "vindskydd" && o.typ !== "stuga") continue;
  let best = Infinity; for (const g of grillGrid.near(o.lat, o.lon, 1)) { const d = distM(o.lat, o.lon, g.lat, g.lon); if (d < best) best = d; }
  o.grillNara = best <= 60 ? Math.round(best) : null;
  if (o.grillNara != null && o.grillNara <= 15) o.eldstad = true;
}

// Namn: OSM-namn, annars ett beskrivande namn från riktiga grannar (vatten, led, reservat, ort).
const ORD = { vindskydd: "Vindskydd", grillplats: "Grillplats", stuga: "Raststuga", rastplats: "Rastplats" };
const resById = new Map(reservat.map((r) => [r.id, r]));
for (const o of objekt) {
  if (o.undertyp === "picnic_shelter") ORD.stuga = "Raststuga";
  let bas = o.typ === "stuga" ? (o.undertyp === "picnic_shelter" ? "Grillkåta" : o.undertyp === "wilderness_hut" ? "Stuga" : "Raststuga") : ORD[o.typ];
  if (o.osmNamn) { o.namn = o.osmNamn; o.namngiven = true; continue; }
  o.namngiven = false;
  if (o.vatten) o.namn = `${bas} vid ${o.vatten.namn}`;
  else if (o.reservat) o.namn = `${bas} i ${resById.get(o.reservat).namn}`;
  else if (o.leder.length) o.namn = `${bas} vid ${o.leder[0].namn}`;
  else if (o.hav != null && o.ort) o.namn = `${bas} vid havet, ${o.ort.namn}`;
  else if (o.ort) o.namn = `${bas} ${o.ort.m < 1500 ? "i" : "nära"} ${o.ort.namn}`;
  else o.namn = `${bas} i ${o.kommun}`;
}

// ---------- kommuner, slugs
const kommuner = new Map();
const slugAnv = new Map();
for (const k of KOM_P) {
  let s = slug(k.namn); if (slugAnv.has(s)) s = `${s}-${slug(lanKortnamn(k.lan) ?? "")}`; slugAnv.set(s, k.namn);
  kommuner.set(k.namn, { namn: k.namn, kod: k.kod, lan: k.lan, slug: s, lanSlug: slug(lanKortnamn(k.lan) ?? ""), antal: {}, lat: null, lon: null });
}
const PREFIX = { vindskydd: "vindskydd", grillplats: "grillplatser", stuga: "stugor", rastplats: "rastplatser" };
const per = new Map();
for (const o of objekt) { const key = `${o.kommun}|${o.typ}`; if (!per.has(key)) per.set(key, []); per.get(key).push(o); }
for (const [key, arr] of per) {
  const [kn, typ] = key.split("|"); const k = kommuner.get(kn);
  arr.sort((a, b) => Number(b.namngiven) - Number(a.namngiven) || a.namn.localeCompare(b.namn, "sv"));
  const anv = new Set(), namnSedda = new Set();
  for (const o of arr) {
    let s = slug(o.namn) || typ, i = 2; const bas = s; while (anv.has(s)) s = `${bas}-${i++}`; anv.add(s);
    o.slug = s; o.kommunSlug = k.slug;
    // Egen sida bara för namngivna platser med något mer att berätta än en punkt på kartan.
    // Kräver minst två fakta (eller egen beskrivning/sovplatser) – en enda egenskap räcker inte för en indexerbar sida.
    const fakta = [o.vatten || o.hav != null, o.leder.length, o.reservat, o.eldstad, o.ved, o.toalett].filter(Boolean).length;
    o.egenSida = o.typ !== "rastplats" && o.namngiven && !namnSedda.has(o.namn.toLowerCase()) && (fakta >= 2 || !!o.beskrivning || !!o.sovplatser);
    namnSedda.add(o.namn.toLowerCase());
    o.href = o.egenSida ? `/${PREFIX[typ]}/${k.slug}/${s}/` : `/${PREFIX[typ]}/${k.slug}/#${s}`;
  }
  k.antal[typ] = arr.length;
}
// Reservat räknas i alla kommuner de ligger i.
for (const r of reservat) for (const kn of r.kommuner) { const k = kommuner.get(kn); if (k) k.antal.reservat = (k.antal.reservat ?? 0) + 1; }

// Kommunöversikt (/kommun/) kräver minst 3 platser/reservat totalt; typsidor kräver minst 3 av typen (samma som MIN_TYPSIDA i site.js).
for (const k of kommuner.values()) k.oversikt = Object.values(k.antal).reduce((a, b) => a + b, 0) >= 3;
const reserv = (k) => (k.oversikt ? `/${k.slug}/` : `/lan/${k.lanSlug}/`);
for (const o of objekt) {
  const k = kommuner.get(o.kommun);
  if ((k.antal[o.typ] ?? 0) < 3) { o.egenSida = false; o.href = `${reserv(k)}#${o.slug}`; }
}

// Kommunens medelpunkt
for (const k of kommuner.values()) { const a = objekt.filter((o) => o.kommun === k.namn); if (a.length) { k.lat = +(a.reduce((s, o) => s + o.lat, 0) / a.length).toFixed(4); k.lon = +(a.reduce((s, o) => s + o.lon, 0) / a.length).toFixed(4); } }

// ---------- reservat: slugs, objekt inuti, egen sida
const resSlug = new Set();
for (const r of reservat.sort((a, b) => (b.areaHa ?? 0) - (a.areaHa ?? 0))) {
  let s = slug(r.namn) || "reservat";
  if (resSlug.has(s)) s = `${s}-${slug(r.kommuner[0] ?? r.id)}`;
  let i = 2; const bas = s; while (resSlug.has(s)) s = `${bas}-${i++}`; resSlug.add(s);
  r.slug = s;
  const inne = objekt.filter((o) => o.reservat === r.id);
  r.objekt = { vindskydd: inne.filter((o) => o.typ === "vindskydd").length, grillplats: inne.filter((o) => o.typ === "grillplats").length, stuga: inne.filter((o) => o.typ === "stuga").length };
  r.leder = [...new Map(inne.flatMap((o) => o.leder).map((l) => [l.id, { id: l.id, namn: l.namn }])).values()];
  // Egen sida: nationalpark, eller reservat ≥ 5 ha med beskrivning/syften/platser – annars bara i listan.
  r.egenSida = r.typ === "nationalpark" || ((r.areaHa ?? 0) >= 5 && !!(r.beskrivning || r.syften.length || inne.length));
  r.href = r.egenSida ? (r.typ === "nationalpark" ? `/nationalparker/${s}/` : `/naturreservat/${s}/`) : null;
  delete r._poly;
}
// Reservat utan egen sida länkas till kommunens reservatslista (om den finns) eller kommunöversikten.
for (const r of reservat) if (!r.href) { const k = kommuner.get(r.kommuner[0]); r.href = !k ? null : (k.antal.reservat ?? 0) >= 2 ? `/naturreservat/i/${k.slug}/#nr-${r.id}` : `${reserv(k)}#nr-${r.id}`; }

// ---------- leder med minst 3 vindskydd/stugor/grillplatser längs (≤ 150 m)
const leder = [];
const ledSlug = new Set();
const perLed = new Map();
for (const o of objekt) for (const l of o.leder) { if (!perLed.has(l.id)) perLed.set(l.id, []); perLed.get(l.id).push(o); }
// Generiska namn ("Gula slingan", "10 km") och namn som finns på flera leder får kommunen i titel och slug.
const GENERISK = /^(\d[\d\s.,]*\s*km|.*\b(slinga|slingan|spår|spåret|rundan|runda|stigen|naturstig|motionsspår|elljusspår|eljusspår)( [\d.,]+ ?km)?)$/i;
const ledNamnAntal = new Map();
for (const [id, arr] of perLed) { const n = (ledById.get(id)?.namn ?? arr[0].leder.find((l) => l.id === id)?.namn ?? "").toLowerCase(); ledNamnAntal.set(n, (ledNamnAntal.get(n) ?? 0) + 1); }
for (const [id, arr] of perLed) {
  const vs = arr.filter((o) => o.typ !== "rastplats");
  const info = ledById.get(id) || { namn: arr[0].leder.find((l) => l.id === id)?.namn };
  // Egen ledsida: minst 5 platser, eller minst 3 om leden har riktigt namn och känd längd.
  if (vs.length < 5 && !(vs.length >= 3 && info.distans && !GENERISK.test(info.namn ?? ""))) continue;
  const kommunerL = [...new Set(vs.map((o) => o.kommun))];
  const titel = GENERISK.test(info.namn) || ledNamnAntal.get(info.namn.toLowerCase()) > 1 ? `${info.namn}, ${kommunerL[0]}` : info.namn;
  let s = slug(titel) || `led-${id}`; let i = 2; const bas = s; while (ledSlug.has(s)) s = `${bas}-${i++}`; ledSlug.add(s);
  leder.push({ id, namn: info.namn, titel, slug: s, href: `/leder/${s}/`, natverk: info.natverk ?? null, operator: info.operator ?? null, webb: info.webb ?? null, distans: info.distans ?? null,
    antal: { vindskydd: vs.filter((o) => o.typ === "vindskydd").length, stuga: vs.filter((o) => o.typ === "stuga").length, grillplats: vs.filter((o) => o.typ === "grillplats").length },
    kommuner: kommunerL, lan: [...new Set(vs.map((o) => o.lan))] });
}
const ledOk = new Set(leder.map((l) => l.id));
for (const o of objekt) for (const l of o.leder) l.sida = ledOk.has(l.id);
log(`leder med egen sida: ${leder.length}`);

// ---------- län
const lan = new Map();
for (const k of kommuner.values()) {
  if (!k.lan) continue;
  if (!lan.has(k.lanSlug)) lan.set(k.lanSlug, { slug: k.lanSlug, namn: k.lan, kortnamn: lanKortnamn(k.lan), kommuner: [], antal: {} });
  const l = lan.get(k.lanSlug); l.kommuner.push(k.namn);
  for (const [t, n] of Object.entries(k.antal)) if (t !== "reservat") l.antal[t] = (l.antal[t] ?? 0) + n;
}
for (const r of reservat) { const ls = new Set(r.kommuner.map((kn) => kommuner.get(kn)?.lanSlug).filter(Boolean)); for (const s of ls) lan.get(s).antal.reservat = (lan.get(s).antal.reservat ?? 0) + 1; }

// ---------- kartkonturer (förenklade gränser för län och kommuner) → data/kartor.json
// Sparas som linjer i grader [[lat, lon], …]; sidorna projicerar dem till SVG.
function forenklaG(g, tol) {
  if (g.length < 4) return g;
  const keep = new Uint8Array(g.length); keep[0] = keep[g.length - 1] = 1; const st = [[0, g.length - 1]];
  while (st.length) {
    const [s, e] = st.pop(); let max = 0, idx = -1;
    const ax = g[s].lon, ay = g[s].lat, bx = g[e].lon, by = g[e].lat, dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1e-18;
    for (let i = s + 1; i < e; i++) { const t = Math.max(0, Math.min(1, ((g[i].lon - ax) * dx + (g[i].lat - ay) * dy) / L)); const ex = ax + t * dx - g[i].lon, ey = ay + t * dy - g[i].lat; const d = ex * ex + ey * ey; if (d > max) { max = d; idx = i; } }
    if (idx > 0 && max > tol * tol) { keep[idx] = 1; st.push([s, idx], [idx, e]); }
  }
  return g.filter((_, i) => keep[i]);
}
const kontur = (e, tol) => (e.members || []).filter((m) => m.type === "way" && m.geometry && m.role !== "inner")
  .map((m) => forenklaG(m.geometry, tol).map((p) => [+p.lat.toFixed(4), +p.lon.toFixed(4)])).filter((g) => g.length > 1);
const kartor = { lan: {}, kommun: {} };
for (const e of ADMIN.elements) {
  if (e.tags?.admin_level === "4") { const namn = e.tags["name:sv"] || e.tags.name; const s = slug(lanKortnamn(namn) ?? ""); kartor.lan[s] = { grov: kontur(e, 0.02), fin: kontur(e, 0.006) }; }
  if (e.tags?.admin_level === "7") { const namn = e.tags.short_name || (e.tags["name:sv"] || e.tags.name).replace(/ (kommun|stad)$/i, ""); const k = kommuner.get(namn); if (k) kartor.kommun[k.slug] = kontur(e, 0.002); }
}
fs.writeFileSync(path.join(ROT, "data", "kartor.json"), JSON.stringify(kartor));
log(`kartor: län ${Object.keys(kartor.lan).length}, kommuner ${Object.keys(kartor.kommun).length}`);

// Alla leder (relationer) med längd ur geometrin – sidorna slår ihop etapper till kända leder.
const ledAlla = LEDER_RAW.map((l) => ({ id: l.id, namn: l.namn, natverk: l.natverk ?? null, operator: l.operator ?? null, webb: l.webb ?? null, distans: l.distans ?? null, km: NARHET.leder[l.id] ?? null }));

const ut = {
  ledAlla,
  meta: { genererad: new Date().toISOString(), osm_datum: (POI.pbf_datum || POI.genererad).slice(0, 10), nvr_datum: (NVR.hamtad || "").slice(0, 10) || null, licens_osm: "ODbL 1.0", kalla_nvr: "Naturvårdsverket, Naturvårdsregistret" },
  kommuner: [...kommuner.values()].sort((a, b) => a.namn.localeCompare(b.namn, "sv")),
  lan: [...lan.values()].sort((a, b) => a.namn.localeCompare(b.namn, "sv")),
  objekt: objekt.sort((a, b) => a.lan?.localeCompare(b.lan ?? "", "sv") || a.kommun.localeCompare(b.kommun, "sv") || a.namn.localeCompare(b.namn, "sv")),
  reservat: reservat.sort((a, b) => a.namn.localeCompare(b.namn, "sv")),
  leder: leder.sort((a, b) => a.namn.localeCompare(b.namn, "sv")),
};
fs.writeFileSync(path.join(ROT, "data", "friluft.json"), JSON.stringify(ut));
const c = (t) => objekt.filter((o) => o.typ === t);
const rapport = {
  genererad: ut.meta.genererad,
  objekt: Object.fromEntries(["vindskydd", "grillplats", "stuga", "rastplats"].map((t) => [t, { antal: c(t).length, namngivna: c(t).filter((o) => o.namngiven).length, egenSida: c(t).filter((o) => o.egenSida).length, vidVatten: c(t).filter((o) => o.vatten || o.hav != null).length, iReservat: c(t).filter((o) => o.reservat).length }])),
  reservat: { antal: reservat.length, medPolygon: kopplade, egenSida: reservat.filter((r) => r.egenSida).length, medSyften: reservat.filter((r) => r.syften.length).length },
  leder: leder.length, kommunerMedData: [...kommuner.values()].filter((k) => Object.keys(k.antal).length).length,
};
fs.writeFileSync(path.join(ROT, "data", "rapport.json"), JSON.stringify(rapport, null, 1));
console.log(JSON.stringify(rapport, null, 1));
