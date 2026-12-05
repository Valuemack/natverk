// Läser PTS-utdragen (data/pts/*.csv), normaliserar och skriver JSON till data/.
// Körs före astro build: "build": "node scripts/bygg-data.mjs && astro build".
// Varje rad placeras i en kommun med punkt-i-polygon mot SCB:s kommungränser (SWEREF 99 TM).
// Rader som inte kan placeras skrivs till data/oplacerade.json och loggas.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { swerefTillWgs84 } from "../src/lib/sweref.js";
import { normalForm } from "../src/lib/text.js";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA = path.join(ROT, "data");

// ---------------------------------------------------------------- CSV
export function lasCsv(fil) {
  const t = fs.readFileSync(fil, "utf8").replace(/^﻿/, "");
  const rader = []; let rad = [], cell = "", q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) {
      if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c;
    } else if (c === '"') q = true;
    else if (c === ";") { rad.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      rad.push(cell); cell = "";
      if (rad.length > 1) rader.push(rad);
      rad = [];
    } else cell += c;
  }
  if (cell || rad.length) { rad.push(cell); if (rad.length > 1) rader.push(rad); }
  const huvud = rader.shift().map((h) => h.trim());
  return rader.map((r) => Object.fromEntries(huvud.map((h, i) => [h, (r[i] ?? "").trim()])));
}

// ---------------------------------------------------------------- kommuner (SCB-polygoner, kopierade från bensinstationer)
let KOMMUNER = null;
function kommunerna() {
  if (!KOMMUNER) {
    const scb = JSON.parse(fs.readFileSync(path.join(DATA, "ref", "scb-kommuner.json"), "utf8"));
    const meta = new Map(JSON.parse(fs.readFileSync(path.join(DATA, "ref", "kommuner.json"), "utf8")).map((k) => [k.kommunkod, k]));
    KOMMUNER = scb.kommuner.map((k) => ({ ...k, namn: meta.get(k.kod)?.namn || k.namn, lan: meta.get(k.kod)?.lan || null }));
  }
  return KOMMUNER;
}
function iRingar(x, y, ringar) {
  let inne = false;
  for (const ring of ringar) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inne = !inne;
  }
  return inne;
}
function avstandTillRingar(x, y, ringar) {
  let bast = Infinity;
  for (const ring of ringar) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x1, y1] = ring[j], [x2, y2] = ring[i]; const dx = x2 - x1, dy = y2 - y1;
    const t = dx || dy ? Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy))) : 0;
    bast = Math.min(bast, Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy)));
  }
  return bast;
}
/** E (x) och N (y) i SWEREF 99 TM → { kommun, kommunkod, lan, metod } eller null. */
export function kommunFor(E, N) {
  for (const k of kommunerna()) {
    const [x0, y0, x1, y1] = k.bbox;
    if (E < x0 || E > x1 || N < y0 || N > y1) continue;
    if (iRingar(E, N, k.rings)) return { kommun: k.namn, kommunkod: k.kod, lan: k.lan, metod: "polygon" };
  }
  // Punkter strax utanför strandlinjen (bryggor, öar) får närmaste kommun inom 30 km (SCB:s gränser är förenklade kring öar; Seskarö, Sydkoster, Donsö och Styrsö ligger 6–8 km från närmaste polygon).
  let bast = null, bd = Infinity;
  for (const k of kommunerna()) {
    const [x0, y0, x1, y1] = k.bbox;
    if (E < x0 - 30000 || E > x1 + 30000 || N < y0 - 30000 || N > y1 + 30000) continue;
    const d = avstandTillRingar(E, N, k.rings); if (d < bd) { bd = d; bast = k; }
  }
  return bast && bd < 30000 ? { kommun: bast.namn, kommunkod: bast.kod, lan: bast.lan, metod: `narmast_${Math.round(bd)}m` } : null;
}

// ---------------------------------------------------------------- normalisering
const AKTOR = {
  "ICA Banken AB": "ICA Banken",
  "Bankomat AB": "Bankomat",
  "Nokas CMS AB": "Nokas",
  "FOREX Bank Aktiebolag": "FOREX Bank",
  "ChangeGroup Sweden AB": "ChangeGroup",
  "Euronet 360 Finances Ltd": "Euronet",
  "Loomis Sverige AB": "Loomis",
};
export const kortAktor = (org) => AKTOR[org] ?? org.replace(/\s+AB\b.*$/, "").replace(/\s*\(publ\)\s*$/, "").trim();
/** Sparbanker och lokala banker redovisas som en grupp i sammanställningar. */
export const aktorsgrupp = (kort) => (/sparbank|Ölands Bank/i.test(kort) ? "Sparbanker m.fl." : kort);

const FORM = { "Uttagsautomat": "automat", "Över disk hos ombud": "ombud", "Bankkassa": "bankkassa", "Insättningsautomat": "automat", "Servicebox": "servicebox" };

const versaler = (s) => /\p{Lu}{3}/u.test(s) && s === s.toLocaleUpperCase("sv-SE");
export function normalAdress(s) {
  let a = s.replace(/\s+/g, " ").trim().replace(/\bAiport\b/g, "Airport");
  if (versaler(a)) a = normalForm(a);
  return a;
}
export const normalPostnr = (s) => { const d = s.replace(/\D/g, ""); return d.length === 5 ? `${d.slice(0, 3)} ${d.slice(3)}` : s.trim(); };
const tal = (s) => { const v = Number(String(s).replace(/\s/g, "").replace(",", ".")); return s === "" || Number.isNaN(v) ? null : v; };
const dec = (x) => String(x).replace(".", ",");
const krText = (x) => `${Math.round(x).toLocaleString("sv-SE")} kr`;

/** Avgiftskolumnerna som de står i datan → kort text. Kommentaren följer med orörd. */
export function avgift(r) {
  const fMin = tal(r.fast_min_avgift_uttag) ?? 0, rMin = tal(r["rörlig_min_avgift_uttag"]) ?? 0;
  const fMax = tal(r.fast_max_avgift_uttag) ?? 0, rMax = tal(r["rörlig_max_avgift_uttag"]) ?? 0;
  const kommentar = r.kommentar_avgift_uttag.trim();
  let text;
  if (!fMin && !rMin && !fMax && !rMax) text = "0 kr";
  else if (rMax || rMin) {
    const storst = /st[öo]rsta/i.test(kommentar);
    text = `${krText(fMax || fMin)} el. ${dec(rMax || rMin)} %${storst ? ", högsta" : ""}`;
  } else if (fMin === fMax) text = krText(fMax);
  else text = `${fMin}–${krText(fMax)}`;
  return { fastMin: fMin, rorligMin: rMin, fastMax: fMax, rorligMax: rMax, text, kommentar };
}

function gemensamt(r) {
  const E = tal(r.x), N = tal(r.y);
  const timmar = tal(r["öppet_timmar_per_vecka"]);
  return {
    serviceId: r["service id"],
    platsId: r["serviceplats id"],
    namn: r.namn.replace(/\s+/g, " ").trim(),
    aktorOrg: r.organisationsnamn,
    aktor: kortAktor(r.organisationsnamn),
    grupp: aktorsgrupp(kortAktor(r.organisationsnamn)),
    formKalla: r.serviceform,
    form: FORM[r.serviceform] ?? "annan",
    adress: normalAdress(r.adress),
    postnr: normalPostnr(r.postnummer),
    ort: normalForm(r.postort).replace(/^Stockholm Arlanda$/, "Stockholm-Arlanda"),
    timmar,
    dygnetRunt: timmar === 168,
    veckorStangt: tal(r["veckor_stängt_per_år"]) ?? 0,
    oppetKommentar: r["kommentar_öppettider"],
    hinder: r["tillträdeshinder"] === "Ja",
    hinderKommentar: r["kommentar_tillträdeshinder"],
    bekraftat: r["bekräftat"],
    E, N,
  };
}

function placera(rader, typ, logg) {
  const ut = [];
  for (const r of rader) {
    const g = gemensamt(r);
    if (g.E == null || g.N == null) { logg.push({ typ, serviceId: g.serviceId, namn: g.namn, orsak: "saknar koordinater" }); continue; }
    const k = kommunFor(g.E, g.N);
    if (!k) { logg.push({ typ, serviceId: g.serviceId, namn: g.namn, adress: g.adress, ort: g.ort, orsak: "utanför alla kommunpolygoner (> 30 km)" }); continue; }
    const { lat, lon } = swerefTillWgs84(g.E, g.N);
    ut.push({ ...g, ...k, lat: +lat.toFixed(5), lon: +lon.toFixed(5), r });
  }
  return ut;
}

/** Slår ihop automater på samma adress hos samma aktör och form till ett ställe. */
function stallen(rader, extra) {
  const m = new Map();
  for (const x of rader) {
    const nyckel = [x.aktor, x.form, x.adress.toLowerCase(), x.postnr, x.hinder, x.kommunkod].join("|");
    const e = extra(x.r);
    if (!m.has(nyckel)) {
      const { r, E, N, ...rest } = x;
      m.set(nyckel, { ...rest, ...e, antal: 0, serviceIds: [] });
    }
    const s = m.get(nyckel);
    s.antal++; s.serviceIds.push(x.serviceId);
    if ((x.timmar ?? 0) > (s.timmar ?? 0)) { s.timmar = x.timmar; s.dygnetRunt = x.dygnetRunt; }
  }
  return [...m.values()].map((s, i) => ({ id: i + 1, ...s }));
}

const uttagExtra = (r) => {
  const ja = r["tillämpas_maxbelopp_uttag"] === "Ja";
  return { max: ja ? tal(r.maxbelopp_uttag) : null, maxKommentar: r.kommentar_maxbelopp, avgift: avgift(r) };
};
const insExtra = (r) => ({
  max: r["tillämpas_maxbelopp_insättning"] === "Ja" ? tal(r["maxbelopp_insättning"]) : null,
  maxVecka: r["tillämpas_maxbelopp_insättning_per_vecka"] === "Ja" ? tal(r["maxbelopp_insättning_per_vecka"]) : null,
  maxKommentar: r.kommentar_maxbelopp,
});

export function bygg() {
  const logg = [];
  const uttagRader = lasCsv(path.join(DATA, "pts", "uttag.csv"));
  const insRader = lasCsv(path.join(DATA, "pts", "insattning.csv"));
  const u = placera(uttagRader, "uttag", logg);
  const ins = placera(insRader, "insattning", logg);
  const uttag = stallen(u, uttagExtra);
  const insattning = stallen(ins, insExtra);
  const metoder = {};
  for (const x of [...u, ...ins]) metoder[x.metod.startsWith("narmast") ? "narmast" : x.metod] = (metoder[x.metod.startsWith("narmast") ? "narmast" : x.metod] ?? 0) + 1;
  const meta = {
    kalla: "PTS (Post- och telestyrelsen), utdrag ur kartläggningen av betaltjänster",
    hamtad: "2026-12-05",
    raderUttag: uttagRader.length,
    raderInsattning: insRader.length,
    placeradeUttag: u.length,
    placeradeInsattning: ins.length,
    stallenUttag: uttag.length,
    stallenInsattning: insattning.length,
    metoder,
    bekraftatNej: [...uttagRader, ...insRader].filter((r) => r["bekräftat"] === "Nej").length,
    oplacerade: logg.length,
  };
  return { uttag, insattning, meta, logg };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { uttag, insattning, meta, logg } = bygg();
  fs.writeFileSync(path.join(DATA, "uttag.json"), JSON.stringify(uttag));
  fs.writeFileSync(path.join(DATA, "insattning.json"), JSON.stringify(insattning));
  fs.writeFileSync(path.join(DATA, "meta.json"), JSON.stringify(meta, null, 1));
  fs.writeFileSync(path.join(DATA, "oplacerade.json"), JSON.stringify(logg, null, 1));
  console.log(`bygg-data: ${meta.raderUttag} uttagsrader → ${meta.stallenUttag} ställen, ${meta.raderInsattning} insättningsrader → ${meta.stallenInsattning} ställen. Placeringsmetod: ${JSON.stringify(meta.metoder)}.`);
  if (logg.length) { console.warn(`bygg-data: ${logg.length} rader kunde inte placeras i en kommun (se data/oplacerade.json):`); for (const l of logg) console.warn("  ", JSON.stringify(l)); }
}
