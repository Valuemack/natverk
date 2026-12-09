// Slår ihop rådata till data/tandlakare.json (nätverkets gemensamma enhetsschema) och data/qa.json.
// Gör inga nätverksanrop. Källor: 1177 Hitta vård (lista + kontaktkort), OpenStreetMap (komplement),
// SCB:s kommungränser (kommun per koordinat).
import path from "node:path";
import {
  DATA_DIR, RAW_DIR, readJson, writeJson, wgs84ToSweref, pointInRings, distToRings, haversineM, slugify,
  parseOpeningHours, normPostcode, normUrl, normPhone,
} from "./lib.mjs";

const LAN = {
  "01": "Stockholms län", "03": "Uppsala län", "04": "Södermanlands län", "05": "Östergötlands län", "06": "Jönköpings län",
  "07": "Kronobergs län", "08": "Kalmar län", "09": "Gotlands län", "10": "Blekinge län", "12": "Skåne län", "13": "Hallands län",
  "14": "Västra Götalands län", "17": "Värmlands län", "18": "Örebro län", "19": "Västmanlands län", "20": "Dalarnas län",
  "21": "Gävleborgs län", "22": "Västernorrlands län", "23": "Jämtlands län", "24": "Västerbottens län", "25": "Norrbottens län",
};
const SRC = {
  "1177": "1177 Hitta vård (Inera, uppgifter ur HSA-katalogen)",
  osm: "OpenStreetMap (ODbL 1.0)",
  scb: "SCB kommungränser (CC0)",
};

// ---------- Indata ----------
const lista = readJson(path.join(RAW_DIR, "1177-tandvard.json"));
const readCard = (hsa) => readJson(path.join(RAW_DIR, "1177-kort", hsa.replace(/[^A-Za-z0-9_-]/g, "_") + ".json"), null);
const osmRaw = readJson(path.join(RAW_DIR, "dentist.json"), { elements: [] }).elements;
const kommuner = readJson(path.join(DATA_DIR, "kommungranser.json")).kommuner;
const idMapFile = path.join(DATA_DIR, "id-map.json");
const idMap = readJson(idMapFile, {});
const normKommun = (s) => (s || "").toLowerCase().replace(/s? kommun$/, "").replace(/[^a-zåäöéü]/g, "");
const kommunByNorm = new Map(kommuner.map((k) => [normKommun(k.namn), k]));

// ---------- Klassning ----------
// Enheter som inte tar emot patienter för vanlig tandvård (administration, tandtekniska lab).
const UTESLUT = /tandteknik|dentallab|administration|kansli|ledning|huvudkontor|uppsökande|munhälsa\b(?!.*klinik)|dagkirurg|anestesi|operationsavd/i;
const SPECIALIST = /specialist|ortodonti|tandreglering|käkkirurgi|parodont|endodont|protetik|pedodonti|bettfysiologi|orofacial|sjukhustandvård|oral medicin|odontologisk radiologi|kompetenscentrum/i;
const AKUT = /akut|jour/i;
const KEDJOR = [
  [/folktandv[åa]rd/i, "Folktandvården"],
  [/praktikertj[äa]nst/i, "Praktikertjänst"],
  [/distriktstandv[åa]rden/i, "Distriktstandvården"],
  [/\bcolosseum\b/i, "Colosseum Smile"],
  [/\bsmile\b/i, "Smile"],
  [/oral ?care/i, "Oral Care"],
  [/aqua ?dental/i, "Aqua Dental"],
  [/happident/i, "Happident"],
  [/\boris\b/i, "Oris Dental"],
  [/tandvårdsgruppen/i, "Tandvårdsgruppen"],
  [/tandhälsan/i, "Tandhälsan"],
  [/citydental/i, "Citydental"],
];
const kedjaFor = (...namn) => { for (const n of namn) if (n) for (const [re, k] of KEDJOR) if (re.test(n)) return k; return null; };
const typFor = (namn) => (SPECIALIST.test(namn) ? "specialisttandvård" : AKUT.test(namn) ? "akuttandvård" : "allmäntandvård");

// ---------- Öppettider (1177-format, samma logik som vårdcentralsajten) ----------
const DAYS = { "Måndag": "mon", "Tisdag": "tue", "Onsdag": "wed", "Torsdag": "thu", "Fredag": "fri", "Lördag": "sat", "Söndag": "sun" };
const CLOSE_RE = /stängt|stängd|lunch|rast|paus/i;
const toMin = (s) => { const [h, m] = s.split(/[.:]/).map(Number); return h * 60 + (m || 0); };
const fmt = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
function parseSpan(sp) {
  const m = (sp.Period || "").match(/(\d{1,2}[.:]\d{2})\s*[–-]\s*(\d{1,2}[.:]\d{2})/);
  if (!m) return null;
  let a = toMin(m[1]), b = toMin(m[2]); if (b === 0) b = 1440;
  return b > a ? { a, b, c: sp.Comment || "" } : null;
}
function subtract(open, close) {
  let res = open.map((o) => [o.a, o.b]);
  for (const c of close) res = res.flatMap(([a, b]) => (c.b <= a || c.a >= b ? [[a, b]] : [[a, c.a], [c.b, b]].filter(([x, y]) => y - x >= 15)));
  res.sort((x, y) => x[0] - y[0]);
  const merged = []; for (const r of res) { const l = merged.at(-1); if (l && r[0] <= l[1]) l[1] = Math.max(l[1], r[1]); else merged.push([...r]); }
  return merged;
}
function dayHours(spans) {
  if (!spans?.length) return null;
  const parsed = spans.map(parseSpan).filter(Boolean);
  if (!parsed.length) return spans.some((s) => /stängt|ingen/i.test(s.Period || "")) ? "stängt" : null;
  const close = parsed.filter((p) => CLOSE_RE.test(p.c) && p.b - p.a <= 150);
  const merged = subtract(parsed.filter((p) => !close.includes(p)), close);
  return merged.length ? merged.map(([a, b]) => `${fmt(a)}-${fmt(b)}`).join(",") : "stängt";
}
function schedule(sch) {
  const out = { mon: null, tue: null, wed: null, thu: null, fri: null, sat: null, sun: null };
  for (const d of sch?.Schedule || []) if (DAYS[d.Day]) out[DAYS[d.Day]] = dayHours(d.Spans);
  return out;
}
// Kommentarer som "Udda veckor" gör tiderna osäkra – flagga dem så sidan kan säga det.
const tidKommentar = (sch) => [...new Set((sch?.Schedule || []).flatMap((d) => (d.Spans || []).map((s) => (s.Comment || "").trim())).filter((c) => c && !CLOSE_RE.test(c)))];

// ---------- Adress ----------
const POST_RE = /\b(\d{3})\s?(\d{2})\b/;
const titleCase = (s) => (s || "").toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).trim();
function parseAddress(card, listHit) {
  const visit = (card?.Address || listHit.Address || "").replace(/\s+/g, " ").replace(/^besöksadress:?\s*/i, "").trim();
  const postal = (card?.PostalAddress || "").replace(/\s+/g, " ").trim();
  const segs = visit.split(/,|\.\s/).map((s) => s.trim()).filter(Boolean);
  let gata = segs.find((s) => /\d/.test(s) && !POST_RE.test(s) && !/^\d+$/.test(s)) || segs[0] || null;
  let postnr = null, ort = null;
  const ortLike = (s) => s && !/\d/.test(s) && s.split(" ").length <= 3 && !/sjukhus|lasarett|huset|plan|entré|våning|ingång|center|centrum$/i.test(s);
  const pm = visit.match(POST_RE);
  if (pm) {
    postnr = `${pm[1]} ${pm[2]}`;
    const after = visit.slice(pm.index + pm[0].length).replace(/^[\s,]+/, "").split(/,|\.\s/)[0].trim();
    ort = ortLike(after) ? after : null;
  } else if (segs.length > 1 && ortLike(segs.at(-1))) ort = segs.at(-1);
  const ps = postal.split(",").map((s) => s.trim());
  const ppm = postal.match(POST_RE);
  const postOrt = ppm ? postal.slice(ppm.index + ppm[0].length).replace(/^[\s,]+/, "").split(",")[0].trim() : null;
  if (!postnr && ppm && !/\b(box|postbox|pl)\s*\d/i.test(ps[0] || "")) postnr = `${ppm[1]} ${ppm[2]}`;
  if (!ort && postOrt) ort = postOrt;
  for (const o of [postOrt, ort]) if (gata && o && segs.length === 1 && gata.toLowerCase().endsWith(" " + o.toLowerCase())) gata = gata.slice(0, -o.length).trim();
  if (ort && ort === ort.toUpperCase()) ort = titleCase(ort);
  if (gata && gata === ort) gata = null;
  return { gata: gata || null, postnr, ort: ort || null };
}

// ---------- Geo ----------
function kommunFor(lat, lon) {
  const { N, E } = wgs84ToSweref(lat, lon);
  for (const k of kommuner) {
    const [x0, y0, x1, y1] = k.bbox;
    if (E >= x0 && E <= x1 && N >= y0 && N <= y1 && pointInRings(E, N, k.rings)) return { k, dist: 0 };
  }
  let best = null;
  for (const k of kommuner) { const d = distToRings(E, N, k.rings); if (!best || d < best.dist) best = { k, dist: d }; }
  return best;
}
const distToKommun = (lat, lon, k) => { const { N, E } = wgs84ToSweref(lat, lon); return pointInRings(E, N, k.rings) ? 0 : distToRings(E, N, k.rings); };

// Namnlikhet utan generiska tandvårdsord.
const STOPP = /\b(tandvard(en)?|tandlakare|tandlakarna|tandlakarmottagning(en)?|tandklinik(en)?|tandvardsklinik(en)?|klinik(en)?|dental|dentist|ab|och|i|hb|kb|mottagning(en)?|praktik)\b/g;
const tokens = (s) => new Set((s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").replace(STOPP, " ").split(" ").filter((t) => t.length > 1));
function sim(a, b) {
  const A = tokens(a), B = tokens(b);
  if (!A.size || !B.size) return 0;
  let i = 0; for (const t of A) if (B.has(t)) i++;
  return i / Math.min(A.size, B.size);
}

function stabiltId(nyckel, namn, ort) {
  if (idMap[nyckel]) return idMap[nyckel];
  const taget = new Set(Object.values(idMap));
  let bas = slugify(namn) || "tandvard";
  const os = slugify(ort || "");
  if (taget.has(bas) && os && !bas.includes(os)) bas = `${bas}-${os}`;
  let id = bas; for (let i = 2; taget.has(id); i++) id = `${bas}-${i}`;
  idMap[nyckel] = id;
  return id;
}

// "Folktandvården Nödinge, Nödinge" -> "Folktandvården Nödinge"; "X, Folktandvården Sörmland AB" -> "X".
// "Hammarfjordkliniken, Alingsås" -> "Hammarfjordkliniken" när suffixet är enhetens ort/kommun.
const GENERISKT_SUFFIX = /^(privata? tandläkare|tandläkare|tandvård|allmäntandvård|övriga sverige|skåne|division .*|.* stad)$/i;
function stadaNamn(n, orter = []) {
  const delar = n.split(/,\s*/).map((d) => d.trim()).filter(Boolean);
  const o = orter.filter(Boolean).map((x) => x.toLowerCase());
  while (delar.length > 1) {
    const sist = delar.at(-1), sl = sist.toLowerCase(), forst = delar.slice(0, -1).join(", ");
    if (forst.toLowerCase().includes(sl) || / AB$/.test(sist) || GENERISKT_SUFFIX.test(sist) || o.includes(sl) || kommunByNorm.has(normKommun(sist))) delar.pop(); else break;
  }
  return delar.join(", ");
}

// ---------- Kommunval ----------
// SCB:s polygoner är förenklade och HSA-kommunen är ibland huvudmannens säte (t.ex. "Stockholm" för en
// klinik i Sollentuna). Därför röstar punkt-i-polygon, HSA-kommun och postnummer (lärt från enheter där
// polygon och HSA är överens) – bara kommuner inom 3 km från punkten kan väljas.
const postRoster = { p5: new Map(), p3: new Map() };
const rosta = (m, nyckel, kod) => { if (!nyckel) return; const x = m.get(nyckel) ?? new Map(); x.set(kod, (x.get(kod) ?? 0) + 1); m.set(nyckel, x); };
const vinnare = (m, nyckel, minAndel) => {
  const x = m.get(nyckel); if (!x) return null;
  const tot = [...x.values()].reduce((a, b) => a + b, 0);
  const [kod, n] = [...x.entries()].sort((a, b) => b[1] - a[1])[0];
  return n / tot >= minAndel && n >= 2 ? kod : null;
};
const kommunByKod = new Map(kommuner.map((k) => [k.kod, k]));
function valjKommun(lat, lon, hsaKommun, postnr, ort) {
  const pip = kommunFor(lat, lon);
  const ortKommun = ort ? kommunByNorm.get(normKommun(ort)) : null; // postorten heter som en kommun
  const p = postnr?.replace(/\s/g, "");
  const postKod = p ? (vinnare(postRoster.p5, p, 0.7) ?? vinnare(postRoster.p3, p.slice(0, 3), 0.85)) : null;
  const kand = new Map();
  const ge = (k, poang) => { if (k) kand.set(k.kod, { k, poang: (kand.get(k.kod)?.poang ?? 0) + poang }); };
  // HSA-kommunen väger tyngre än polygonen bara när punkten ligger nära dess gräns (< 1,5 km).
  ge(pip.k, 1); ge(hsaKommun, hsaKommun && distToKommun(lat, lon, hsaKommun) < 1500 ? 1.1 : 0.8); ge(postKod && kommunByKod.get(postKod), 1.2); ge(ortKommun, 1);
  const ok = [...kand.values()].filter((c) => c.k === pip.k || distToKommun(lat, lon, c.k) < 3000).sort((a, b) => b.poang - a.poang);
  const k = ok[0].k;
  return { k, pip, metod: k === pip.k ? (pip.dist === 0 ? "punkt-i-polygon" : "närmaste kommunpolygon") : "postnummer/HSA-kommun (nära förenklad gräns)" };
}

// ---------- Bygg 1177 ----------
const qa = { uteslutna: [], saknar_kort: [], saknar_koordinat: [], kommun_konflikt: [], osm_tillagda: 0, osm_matchade: 0, osm_utan_namn: 0 };
const enheter = [];
const sedda = new Set();
const forpass = [];
for (const h of lista.enheter) {
  if (sedda.has(h.HsaId)) continue; sedda.add(h.HsaId);
  const kort = readCard(h.HsaId); const card = kort?.card || null;
  const namn = stadaNamn((card?.DisplayName || h.Heading || "").replace(/\s+/g, " ").trim());
  if (!namn || UTESLUT.test(namn)) { qa.uteslutna.push(namn || h.HsaId); continue; }
  if (!card) qa.saknar_kort.push(`${h.HsaId} ${namn}`);
  let lat = card?.Location?.latitude ?? h.Latitude ?? null, lon = card?.Location?.longitude ?? h.Longitude ?? null;
  if (!lat || !lon || Math.abs(lat) < 1) { lat = null; lon = null; }
  const adr = parseAddress(card, h);
  // Digitala mottagningar utan besöksadress är inga kliniker att åka till.
  if (/digital|rådgivning|video/i.test(namn) && !adr.gata) { qa.uteslutna.push(namn); continue; }
  const hsaKommun = kommunByNorm.get(normKommun(card?.Municipality)) || null;
  const pip = lat ? kommunFor(lat, lon) : null;
  if (pip && hsaKommun && pip.dist === 0 && pip.k === hsaKommun && adr.postnr) {
    const p = adr.postnr.replace(/\s/g, ""); rosta(postRoster.p5, p, pip.k.kod); rosta(postRoster.p3, p.slice(0, 3), pip.k.kod);
  }
  forpass.push({ h, kort, card, namn, lat, lon, adr, hsaKommun });
}
for (const { h, kort, card, namn: radNamn, lat, lon, adr, hsaKommun } of forpass) {
  let kommun = null, kommunMetod = null;
  if (lat) {
    const v = valjKommun(lat, lon, hsaKommun, adr.postnr, adr.ort); kommun = v.k; kommunMetod = v.metod;
    if (v.k !== v.pip.k || (hsaKommun && hsaKommun !== v.k)) qa.kommun_konflikt.push({ namn: radNamn, scb: v.pip.k.namn, hsa: card?.Municipality, post: adr.postnr, vald: kommun.namn });
  } else if (hsaKommun) { kommun = hsaKommun; kommunMetod = "HSA-kommun (saknar koordinat)"; qa.saknar_koordinat.push(radNamn); }
  else { qa.saknar_koordinat.push(radNamn); continue; }
  const lanKod = kommun.kod.slice(0, 2);
  const postOrt = (card?.PostalAddress || "").match(/\d{3}\s?\d{2}\s+([^,]+)/)?.[1]?.trim();
  const namn = stadaNamn(radNamn, [adr.ort, kommun.namn, postOrt]);
  const phones = card?.Phone || [];
  const main = phones.find((p) => p.Title === "Telefonnummer" && !p.IsEmail) || phones.find((p) => !p.IsEmail);
  const telefon = main?.Numbers?.[0]?.National || h.PhoneNumber || null;
  let webb = card?.WebsiteUrl || null;
  if (webb && !/^https?:\/\//i.test(webb)) webb = "https://" + webb.replace(/^\/+/, "");
  const of = card?.OwnerAndFinancing || {};
  const agarform = /region|landsting/i.test(of.OwnerType || "") ? "region" : /privat/i.test(of.OwnerType || "") ? "privat" : /statlig/i.test(of.OwnerType || "") ? "statlig" : null;
  const uppdrag = (of.FinancingText || "").match(/på uppdrag av ([^.]+)\./i)?.[1]?.trim() || null;
  const oppettider = schedule(card?.BusinessHours?.Open);
  const kommentarer = tidKommentar(card?.BusinessHours?.Open);
  const eTjanster = card?._flags?.eServiceNames || [];
  const id = stabiltId(h.HsaId, namn, adr.ort || kommun.namn);
  enheter.push({
    id, slug: id, namn, kedja: kedjaFor(namn), typ: typFor(namn),
    gatuadress: adr.gata, postnummer: adr.postnr, ort: adr.ort || kommun.namn,
    kommun: kommun.namn, lan: LAN[lanKod] ?? null,
    lat: lat != null ? Math.round(lat * 1e6) / 1e6 : null, lon: lon != null ? Math.round(lon * 1e6) / 1e6 : null,
    telefon, webb, oppettider,
    extra: {
      hsa_id: h.HsaId,
      url_1177: kort?.kanonisk || (h.Url ? "https://www.1177.se" + h.Url : null),
      agarform, uppdrag,
      tid_kommentar: kommentarer.length ? kommentarer.slice(0, 3) : undefined,
      boka_online: eTjanster.some((t) => /boka/i.test(t)) || undefined,
      kommunkod: kommun.kod, lan_kod: lanKod, kommun_metod: kommunMetod,
    },
    kallor: [SRC["1177"], SRC.scb],
    uppdaterad: (kort?.hamtad || lista.hamtad).slice(0, 10),
  });
}

// ---------- OSM: tandläkare som saknas i 1177 ----------
// 1177 visar främst Folktandvården och privata kliniker med avtal; många privata kliniker finns bara i OSM.
const med1177 = enheter.filter((e) => e.lat != null);
for (const el of osmRaw) {
  const t = el.tags || {};
  const lat = el.lat ?? el.center?.lat, lon = el.lon ?? el.center?.lon;
  const namn = stadaNamn((t.name || "").replace(/\s+/g, " ").trim());
  if (!namn || lat == null) { qa.osm_utan_namn++; continue; }
  if (UTESLUT.test(namn) || /^(tandläkare|tandvård|dentist)$/i.test(namn)) { qa.osm_utan_namn++; continue; }
  const p = { lat, lon };
  const match = med1177.some((e) => { const d = haversineM(e, p); return d < 40 || (d < 400 && sim(e.namn, namn) >= 0.5); });
  if (match) { qa.osm_matchade++; continue; }
  // Folktandvårdens kliniker finns alltid i 1177 – en omatchad OSM-punkt är troligen nedlagd eller flyttad.
  if (/folktandv/i.test(namn) || /folktandv/i.test(t.brand || "")) { qa.osm_matchade++; continue; }
  const v = valjKommun(lat, lon, null, normPostcode(t["addr:postcode"]), t["addr:city"]);
  if (v.pip.dist > 2000) continue; // utanför Sverige
  const kommun = v.k, lanKod = kommun.kod.slice(0, 2);
  const gata = t["addr:street"] ? `${t["addr:street"]}${t["addr:housenumber"] ? " " + t["addr:housenumber"] : ""}` : null;
  const ort = t["addr:city"] || t["addr:place"] || kommun.namn;
  const oh = parseOpeningHours(t.opening_hours);
  const nyckel = `osm:${el.type}/${el.id}`;
  const id = stabiltId(nyckel, namn, ort);
  enheter.push({
    id, slug: id, namn, kedja: kedjaFor(namn, t.brand, t.operator), typ: typFor(namn),
    gatuadress: gata, postnummer: normPostcode(t["addr:postcode"]), ort,
    kommun: kommun.namn, lan: LAN[lanKod] ?? null,
    lat: Math.round(lat * 1e6) / 1e6, lon: Math.round(lon * 1e6) / 1e6,
    telefon: normPhone(t.phone || t["contact:phone"]), webb: normUrl(t.website || t["contact:website"]),
    oppettider: oh ?? { mon: null, tue: null, wed: null, thu: null, fri: null, sat: null, sun: null },
    extra: { osm_id: nyckel, agarform: "privat", kommunkod: kommun.kod, lan_kod: lanKod, kommun_metod: v.metod + " (OSM)" },
    kallor: [SRC.osm, SRC.scb],
    uppdaterad: (readJson(path.join(RAW_DIR, "dentist.json")).hamtad || "").slice(0, 10),
  });
  qa.osm_tillagda++;
}

// ---------- Dubbletter ----------
// Samma klinik finns ibland två gånger i HSA (regionens registrering + bolagets egen). Slå ihop när namn
// och kommun är lika och punkterna ligger inom 150 m eller telefonnumret är detsamma.
const rang = (e) => (Object.values(e.oppettider).some((v) => v && v !== "stängt") ? 4 : 0) + (e.extra.url_1177 ? 2 : 0) + (e.extra.agarform === "privat" ? 1 : 0);
qa.dubbletter = [];
const grupper = new Map();
for (const e of enheter) { const k = `${e.kommun}|${e.namn.toLowerCase()}`; grupper.set(k, [...(grupper.get(k) ?? []), e]); }
const bort = new Set();
for (const g of grupper.values()) {
  if (g.length < 2) continue;
  g.sort((a, b) => rang(b) - rang(a));
  for (const a of g) {
    if (bort.has(a)) continue;
    for (const b of g) {
      if (a === b || bort.has(b)) continue;
      const nara = a.lat != null && b.lat != null && haversineM(a, b) < 150;
      if (!nara && !(a.telefon && a.telefon === b.telefon)) continue;
      for (const f of ["gatuadress", "postnummer", "telefon", "webb", "lat", "lon"]) if (a[f] == null && b[f] != null) a[f] = b[f];
      if (b.extra.hsa_id) a.extra.hsa_id_ovriga = [...(a.extra.hsa_id_ovriga ?? []), b.extra.hsa_id];
      bort.add(b); qa.dubbletter.push(`${a.kommun}: ${a.namn}`);
    }
  }
}
for (let i = enheter.length - 1; i >= 0; i--) if (bort.has(enheter[i])) enheter.splice(i, 1);

enheter.sort((a, b) => a.kommun.localeCompare(b.kommun, "sv") || a.namn.localeCompare(b.namn, "sv"));
for (const e of enheter) for (const k of Object.keys(e.extra)) if (e.extra[k] === undefined || e.extra[k] === null) delete e.extra[k];

writeJson(path.join(DATA_DIR, "tandlakare.json"), enheter, false);
writeJson(idMapFile, idMap);
qa.antal = enheter.length;
qa.fran_1177 = enheter.filter((e) => e.extra.hsa_id).length;
qa.med_oppettider = enheter.filter((e) => Object.values(e.oppettider).some((v) => v && v !== "stängt")).length;
qa.kommuner = new Set(enheter.map((e) => e.kommun)).size;
writeJson(path.join(DATA_DIR, "qa.json"), qa);
console.log(`tandlakare.json: ${enheter.length} enheter (${qa.fran_1177} från 1177, ${qa.osm_tillagda} från OSM) i ${qa.kommuner} kommuner; ${qa.saknar_kort.length} utan kontaktkort, ${qa.uteslutna.length} uteslutna.`);
