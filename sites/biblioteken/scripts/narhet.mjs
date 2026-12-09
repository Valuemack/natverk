// Läge för varje bibliotek: SCB:s tätort (namn, invånare) och de närmaste hållplatserna i OpenStreetMap.
// Per kommun: alla SCB-tätorter med antal bibliotek och, för tätorter utan bibliotek, närmaste bibliotek fågelvägen.
// Skriver src/data/narhet.json (incheckas; nattbygget behöver inte rådata). Körs för hand:
//   node scripts/narhet.mjs [sökväg till Tatorter_2025.json]
// Indata:
//   SCB Statistiska tätorter 2025 (CC0): https://geodata.scb.se/geoserver/stat/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=stat:Tatorter_2025&outputFormat=application/json&srsName=EPSG:4326
//   (standard: den lokala kopian i sites/brevladorna/kalldata/scb/)
//   data/raw/osm-hallplatser.json från scripts/fetch-hallplatser.mjs (OpenStreetMap, ODbL)
import fs from "node:fs";
const TAT = process.argv[2] ?? "../brevladorna/kalldata/scb/Tatorter_2025.json";
// Koordinaträttelser i src/data/rattelser.json (falt.lat/falt.lon) gäller även här.
const RATT = JSON.parse(fs.readFileSync("src/data/rattelser.json", "utf8"));
const E = JSON.parse(fs.readFileSync("data/bibliotek.json", "utf8"))
  .map((e) => (RATT[e.id]?.falt?.lat != null ? { ...e, lat: RATT[e.id].falt.lat, lon: RATT[e.id].falt.lon } : e))
  .filter((e) => e.lat != null && e.lon != null);
const rad = Math.PI / 180;
const km = (a, b) => { const h = Math.sin((b[1] - a[1]) * rad / 2) ** 2 + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin((b[0] - a[0]) * rad / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
const poly = (g) => (g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : []);
const inRing = (p, r) => { let in_ = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) in_ = !in_; } return in_; };
const inPoly = (p, ps) => ps.some((pp) => inRing(p, pp[0]) && !pp.slice(1).some((h) => inRing(p, h)));

const tatorter = JSON.parse(fs.readFileSync(TAT, "utf8")).features.map((f) => {
  const ps = poly(f.geometry); const allt = ps.flatMap((p) => p[0]);
  const bb = allt.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [180, 90, -180, -90]);
  const storst = ps.reduce((m, p) => (p[0].length > m.length ? p[0] : m), []);
  const mitt = [storst.reduce((s, c) => s + c[0], 0) / storst.length, storst.reduce((s, c) => s + c[1], 0) / storst.length];
  return { kod: f.properties.kod, namn: f.properties.officielltnamn.replace(/_preliminär beteckning$/, ""), // SCB märker nya namn så
    bef: f.properties.befolkning, ps, bb, mitt };
});
const iTatort = (p) => tatorter.find((t) => p[0] >= t.bb[0] && p[0] <= t.bb[2] && p[1] >= t.bb[1] && p[1] <= t.bb[3] && inPoly(p, t.ps)) ?? null;

const H = fs.existsSync("data/raw/osm-hallplatser.json") ? JSON.parse(fs.readFileSync("data/raw/osm-hallplatser.json", "utf8")) : null;
const hall = H ? Object.entries(H.element).map(([id, x]) => ({ id, p: [x.lon, x.lat], namn: x.tags?.name ?? null,
  typ: x.tags?.station === "subway" || x.tags?.railway === "subway_entrance" ? "tunnelbana" : x.tags?.railway === "tram_stop" || x.tags?.tram === "yes" ? "spårvagn"
    : x.tags?.railway === "station" || x.tags?.railway === "halt" || x.tags?.train === "yes" ? "tåg" : x.tags?.highway === "bus_stop" || x.tags?.bus === "yes" ? "buss" : null })).filter((h) => h.namn && h.typ) : [];

// KB:s biblioteksdatabas (rådumpen från scripts/fetch-bibdb.mjs): kombinerat folk- och skolbibliotek, skolans namn
// och tidigare namn. Interna anteckningar (fakturaadresser, kontaktpersoner) i fältet description används inte.
const KBR = fs.existsSync("data/raw/bibdb-se.json") ? new Map(JSON.parse(fs.readFileSync("data/raw/bibdb-se.json", "utf8")).libraries.map((x) => [x.sigel, x])) : new Map();
const kbInfo = (e) => {
  const x = KBR.get(e.id.replace(/^bibdb-/, ""));
  if (!x) return null;
  const alt = (x.alt_name ?? "").trim();
  const ut = {};
  if (x.library_type === "folkskolbib") ut.skol = true;
  if (/^tidigare\s/i.test(alt)) ut.tidigare = alt.replace(/^tidigare\s+/i, "");
  else if (ut.skol && /skola|skolan|gymnasi/i.test(alt) && !e.namn.toLowerCase().includes(alt.toLowerCase())) ut.skola = alt;
  return Object.keys(ut).length ? ut : null;
};
const ord = (s) => (s ?? "").toLowerCase().normalize("NFC");
const BOK = /[a-zåäöéü]/;
const harOrd = (text, namn) => { let i = text.indexOf(namn); while (i >= 0) { if (i === 0 || !BOK.test(text[i - 1])) return true; i = text.indexOf(namn, i + 1); } return false; };
// Tätorter i samma kommun vars namn står i bibliotekets namn (starkast) eller i ort/adress.
const traffar = (e) => {
  const kk = e.extra?.kommunkod; if (!kk) return [];
  const iNamn = ord(e.namn), iOrt = ord(`${e.ort ?? ""} ${e.gatuadress ?? ""}`);
  const delar = (t) => t.namn.split(/ och |, /).filter((d) => d.length > 2).map(ord);
  return tatorter.filter((t) => t.kod.startsWith(kk)).map((t) => ({ t, namn: delar(t).some((d) => harOrd(iNamn, d)), ort: delar(t).some((d) => harOrd(iOrt, d)) }))
    .filter((x) => x.namn || x.ort);
};
// Med koordinat: närmaste träff, om den ligger inom 10 km (namnet) eller 2,5 km (bara ort/adress) från tätortens mitt.
// Utan koordinat: träff i namnet före ort, längsta namnet först.
const namnTatort = (e, p = null) => {
  const tr = traffar(e);
  if (p) return tr.map((x) => ({ ...x, d: km(p, x.t.mitt) })).filter((x) => x.d <= (x.namn ? 10 : 2.5)).sort((a, b) => a.d - b.d)[0]?.t ?? null;
  return tr.sort((a, b) => (b.namn - a.namn) || (b.t.namn.length - a.t.namn.length))[0]?.t ?? null;
};
const enheter = {};
const perTatort = new Map();
for (const e of E) {
  const p = [e.lon, e.lat];
  // Ligger punkten utanför alla tätorter men nära en tätort med samma namn som biblioteket eller dess ort, räknas
  // biblioteket dit (t.ex. Häljarp, Killeberg, Värsås, Mogata), så att orten inte kallas "utan bibliotek".
  // Ligger punkten i en tätort med annat namn men högst 2,5 km från mitten av den tätort som biblioteket heter efter
  // (t.ex. Bergshamra bibliotek i Norrtälje, i SCB:s tätort Hästängen och Mora), räknas det till namnets tätort.
  const it = iTatort(p), nt = namnTatort(e, p);
  const ntNamn = nt && traffar(e).some((x) => x.t === nt && x.namn) && km(p, nt.mitt) <= 2.5;
  const t = ntNamn && nt !== it && !traffar(e).some((x) => x.t === it) ? nt : (it ?? nt);
  // Ungefärlig koordinat (rattelser.json koordinatUngefar): inga hållplatser, de kan vara fel.
  const ungefar = !!RATT[e.id]?.koordinatUngefar;
  if (t) (perTatort.get(t.kod) ?? perTatort.set(t.kod, []).get(t.kod)).push(e.id);
  // Närmaste hållplats per namn och typ (en hållplats har ofta en stolpe på var sida om gatan).
  const sett = new Map();
  for (const h of ungefar ? [] : hall) { const d = km(p, h.p); if (d > 0.6) continue; const k = h.namn + "|" + h.typ; if (!sett.has(k) || sett.get(k).m > d * 1000) sett.set(k, { namn: h.namn, typ: h.typ, m: Math.round(d * 1000 / 10) * 10 }); }
  const hp = [...sett.values()].sort((a, b) => a.m - b.m).slice(0, 4);
  const kb = kbInfo(e);
  enheter[e.id] = { ...(t && { tatort: t.kod }), ...(hp.length && { hall: hp }), ...(kb && { kb }), ...(ungefar && { ungefar: true }) };
}
// Bibliotek utan koordinat: räknas till en tätort i samma kommun när ort eller namn innehåller tätortens namn
// (t.ex. Björketorps bibliotek i Björketorp), så att orten inte kallas "utan bibliotek".
const utanKoord = JSON.parse(fs.readFileSync("data/bibliotek.json", "utf8")).filter((e) => (e.lat == null || e.lon == null) && !RATT[e.id]?.falt?.lat);
let utanKoordTraff = 0;
for (const e of utanKoord) {
  const t = namnTatort(e);
  if (t) { (perTatort.get(t.kod) ?? perTatort.set(t.kod, []).get(t.kod)).push(e.id); utanKoordTraff++; }
}
// Tätorter per kommun (kommunkoden är de fyra första tecknen i SCB:s ortkod).
const kommuner = {};
for (const t of tatorter) {
  const kod = t.kod.slice(0, 4);
  const bib = perTatort.get(t.kod) ?? [];
  let narmast = null;
  // Gotland (0980) är en ö: närmaste bibliotek söks bara på samma sida om havet.
  if (!bib.length) for (const e of E) { if ((kod === "0980") !== (e.extra?.kommunkod === "0980")) continue; const d = km(t.mitt, [e.lon, e.lat]); if (!narmast || d < narmast.km) narmast = { id: e.id, km: Math.round(d * 10) / 10 }; }
  (kommuner[kod] ??= []).push({ kod: t.kod, namn: t.namn, bef: t.bef, bib, ...(narmast && { narmast }) });
}
for (const l of Object.values(kommuner)) l.sort((a, b) => b.bef - a.bef);
const tnamn = Object.fromEntries(tatorter.map((t) => [t.kod, { namn: t.namn, bef: t.bef }]));
const ut = { tatorter: tnamn, kalla: { tatorter: "SCB, Statistiska tätorter 2025 (CC0)", hallplatser: "OpenStreetMap (ODbL)", hallplatserHamtad: H?.hamtad ?? null }, enheter, kommuner };
fs.writeFileSync("src/data/narhet.json", JSON.stringify(ut));
console.log("utan koordinat men i tätort enligt namn", utanKoordTraff, "av", utanKoord.length);
console.log("enheter", Object.keys(enheter).length, "i tätort", Object.values(enheter).filter((x) => x.tatort).length, "med hållplats", Object.values(enheter).filter((x) => x.hall).length, "kommuner", Object.keys(kommuner).length);
