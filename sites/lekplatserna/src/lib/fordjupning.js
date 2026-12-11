// Fördjupning (2026-12-09) för kommun-, läns- och lekplatssidor UTANFÖR de pågående testerna (src/lib/testsidor.js).
// Allt räknas ur data som redan finns i repot:
//  - lekplatserna (kommunernas öppna data + OpenStreetMap, ../parkering-lek/data/lekplatser.json)
//  - SCB:s tätorter 2025 (CC0), förenklade gränser i data/tatorter.json (scripts/scb-tatorter.mjs)
//  - grillplatser ur OpenStreetMap (ODbL) i data/grillplatser.json (scripts/grillplatser.mjs)
//  - parkeringar (samma underlag som parkeringar.nu) och lekland (OSM, data/lekland.json)
//  - kommunernas lekplatsregister (../parkering-lek/data/LICENS-OCH-KALLOR.txt)
// Varje uppgift räknas på ett ställe här, så att kommun-, läns- och lekplatssidan visar samma siffra.
// Meningar väljs som kandidater med ett värde för hur mycket de säger; varje meningstyp får användas på högst
// cirka 3 procent av sidorna av sitt slag (de sidor där den säger mest), resten av fakta står i tabeller.
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { avstandKm, talText } from "@natverk/core/katalog.js";
import { KAT, UTRUSTNING, utrustning, PARKERINGAR, LEKLAND, visaLekland } from "../site.js";
import { iTest } from "./testsidor.js";
import { NATURLEK } from "./naturlek.js";

const las = (fil, tom) => { const p = resolve(process.cwd(), fil); return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : tom; };
export const TATORT_DATA = las("data/tatorter.json", { tatorter: [] });
export const GRILL_DATA = las("data/grillplatser.json", { poster: [] });
// Hållplatser och offentliga toaletter ur OpenStreetMap (scripts/osm-narhet.mjs).
export const NARHET_DATA = las("data/narhet-osm.json", { hallplatser: [], toaletter: [] });
const HALL = NARHET_DATA.hallplatser.map(([lat, lon, namn, typ]) => ({ lat, lon, namn, typ }));
const TOA = NARHET_DATA.toaletter.map(([lat, lon, avgift, rullstol, skotbord]) => ({ lat, lon, avgift, rullstol, skotbord }));

// ---------- hjälp ----------
export const dec = (x, d = 1) => (x == null ? "–" : x.toFixed(d).replace(".", ","));
export const km1 = (km) => (km < 1 ? `${Math.max(10, Math.round(km * 100) * 10)} m` : `${dec(km, km < 10 ? 1 : 0)} km`);
// Andel som text: under en halv procent (men mer än noll) skrivs "under 1 %".
export const procent = (x) => (x > 0 && x < 0.005 ? "under 1 %" : `${Math.round(100 * x)} %`);
const median = (xs) => { const s = xs.filter((x) => x != null).sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };
export const listaOrd = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} och ${xs.at(-1)}`);
export const isTema = (e) => e.typ !== "lekplats" || !!e.extra?.tema;

// Rutnät (~1 km) för snabba närmaste-sökningar.
const ruta = (lat, lon) => `${Math.floor(lat * 90)}:${Math.floor(lon * 45)}`;
function grid(punkter) {
  const g = new Map();
  for (const p of punkter) { if (p.lat == null) continue; const r = ruta(p.lat, p.lon); if (!g.has(r)) g.set(r, []); g.get(r).push(p); }
  return g;
}
function narmast(g, p, maxRing = 8, ok = () => true) {
  const [a, b] = ruta(p.lat, p.lon).split(":").map(Number);
  let best = null;
  for (let ring = 0; ring <= maxRing; ring++) {
    for (let i = a - ring; i <= a + ring; i++) for (let j = b - ring; j <= b + ring; j++) {
      if (Math.max(Math.abs(i - a), Math.abs(j - b)) !== ring) continue;
      for (const q of g.get(`${i}:${j}`) ?? []) {
        if (q === p || !ok(q)) continue;
        const d = avstandKm(p, q);
        if (!best || d < best.km) best = { p: q, km: d };
      }
    }
    if (best && best.km < ring / 90 * 111) break;
  }
  return best;
}

// ---------- tätorter (SCB) ----------
const TAT = TATORT_DATA.tatorter.map((t) => {
  let minX = 180, minY = 90, maxX = -180, maxY = -90;
  for (const r of t.ringar) for (const [x, y] of r) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
  return { ...t, bbox: [minX, minY, maxX, maxY], lek: [] };
});
function innanfor(lon, lat, ring) {
  let inne = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inne = !inne;
  }
  return inne;
}
const tatortFor = (e) => {
  if (e.lat == null) return null;
  for (const t of TAT) {
    const [a, b, c, d] = t.bbox;
    if (e.lon < a || e.lon > c || e.lat < b || e.lat > d) continue;
    if (t.ringar.some((r) => innanfor(e.lon, e.lat, r))) return t;
  }
  return null;
};

// ---------- per lekplats (räknas en gång för hela landet) ----------
const E = KAT.enheter;
const LEKG = grid(E);
const PARKG = grid(PARKERINGAR);
const GRILLG = grid(GRILL_DATA.poster);
const HALLG = grid(HALL);
const TOAG = grid(TOA);
const LEKLAND_VISA = LEKLAND.filter((x) => visaLekland(x) && x.lat != null);
// Två poster med samma namn inom 100 meter, eller vilka som helst inom 15 meter, är troligen samma lekplats inlagd två gånger.
// En namnlös post i öppna kartdata (namn efter gatan, "Lekplats vid …") inom 150 meter från en namngiven är oftast samma lekplats.
const namnlos = (e) => e.extra?.namngiven === false || /^(Lekplats|Temalekplats|Naturlekplats) (i|vid) /.test(e.namn);
const dubblett = (a, b, km) => km < 0.015 || (km < 0.1 && a.namn === b.namn) || (km < 0.15 && namnlos(a) !== namnlos(b));
export const INFO = new Map();
for (const e of E) {
  const t = tatortFor(e);
  if (t) t.lek.push(e);
  INFO.set(e, { tatort: t, red: utrustning(e).length });
}
for (const e of E) {
  if (e.lat == null) continue;
  const i = INFO.get(e);
  const nn = narmast(LEKG, e, 12, (q) => !dubblett(e, q, avstandKm(e, q)));
  i.nn = nn ? { e: nn.p, km: nn.km } : null;
  const p = narmast(PARKG, e, 2);
  i.park = p && p.km <= 0.3 ? p : null;
  const g = narmast(GRILLG, e, 6);
  i.grill = g ? { km: g.km, namn: g.p.namn } : null;
  const h = narmast(HALLG, e, 3);
  i.hall = h && h.km <= 1.5 ? { km: h.km, namn: h.p.namn, typ: h.p.typ } : null;
  const t = narmast(TOAG, e, 3);
  i.toa = t && t.km <= 2 ? { km: t.km, avgift: t.p.avgift, rullstol: t.p.rullstol, skotbord: t.p.skotbord } : null;
}
// Lekplatser per tätort och tätorter per kommun (kommunkoden är SCB:s, samma som i lekplatsdatan).
const kommunKod = (k) => k.enheter.find((e) => e.extra?.kommunkod)?.extra.kommunkod ?? null;
const TAT_KOMMUN = new Map();
for (const t of TAT) { if (!TAT_KOMMUN.has(t.kommunkod)) TAT_KOMMUN.set(t.kommunkod, []); TAT_KOMMUN.get(t.kommunkod).push(t); }
for (const l of TAT_KOMMUN.values()) l.sort((a, b) => b.bef - a.bef);
// Närmaste lekplats från tätortens mittpunkt, för tätorter där ingen lekplats ligger innanför gränsen.
const tatNarmast = new Map();
const narmastFranTatort = (t) => {
  if (!tatNarmast.has(t)) { const n = narmast(LEKG, { lat: t.lat, lon: t.lon }, 30); tatNarmast.set(t, n ? { e: n.p, km: n.km } : null); }
  return tatNarmast.get(t);
};

// ---------- sammanställningar ----------
function agg(lista, folk) {
  const n = lista.length, geo = lista.filter((e) => e.lat != null);
  const info = geo.map((e) => INFO.get(e));
  const iTat = info.filter((i) => i.tatort).length;
  return {
    n, folk, per10k: folk ? (10000 * n) / folk : null,
    red: lista.filter((e) => INFO.get(e).red).length / (n || 1),
    tema: lista.filter(isTema).length / (n || 1),
    // Typiskt avstånd = medianen av avståndet till närmaste lekplats, med dubblettregeln (samma som avstandFakta nedan).
    nn: median(info.map((i) => i.nn?.km)),
    park: info.filter((i) => i.park).length / (geo.length || 1),
    grill: info.filter((i) => i.grill && i.grill.km <= 0.3).length / (geo.length || 1),
    hall: info.filter((i) => i.hall && i.hall.km <= 0.3).length / (geo.length || 1),
    toa: info.filter((i) => i.toa && i.toa.km <= 0.3).length / (geo.length || 1),
    tatort: iTat / (geo.length || 1),
    redSnitt: (() => { const r = lista.map((e) => INFO.get(e).red).filter(Boolean); return r.length ? r.reduce((s, x) => s + x, 0) / r.length : null; })(),
  };
}
const FOLK_RIKET = KAT.kommuner.reduce((s, k) => s + (k.folk ?? 0), 0);
export const RIKET = agg(E, FOLK_RIKET);
// Avståndsfakta för kommunsidor utanför testerna, med dubblettregeln (dubblett()). Ersätter motsvarande fält ur
// kommunfakta.js, som testsidorna fortsätter att använda oförändrat. Samma fält och samma definitioner i övrigt.
const RIKET_NN = median(E.map((e) => INFO.get(e).nn?.km));
export function avstandFakta(k) {
  const nn = k.enheter.filter((e) => e.lat != null).map((e) => ({ e, p: INFO.get(e).nn?.e, km: INFO.get(e).nn?.km })).filter((x) => x.km != null);
  return {
    nnMedian: median(nn.map((x) => x.km)), riketNn: RIKET_NN, inom300: nn.filter((x) => x.km <= 0.3).length,
    ensam: [...nn].filter((x) => x.e.extra?.namngiven !== false).sort((a, b) => b.km - a.km)[0] ?? null,
    tatPar: [...nn].filter((x) => x.p.kommun === k.namn && x.e.extra?.namngiven !== false && x.p.extra?.namngiven !== false).sort((a, b) => a.km - b.km)[0] ?? null,
  };
}
const TAT_BEF_RIKET = TAT.reduce((s, t) => s + t.bef, 0);
RIKET.tatInvPer = TAT_BEF_RIKET / (TAT.reduce((s, t) => s + t.lek.length, 0) || 1);
RIKET.tatUtan = TAT.filter((t) => t.bef >= 1000 && !t.lek.length).length / (TAT.filter((t) => t.bef >= 1000).length || 1);
// Andel lekplatser med kända redskap som har ett visst redskap, i hela landet.
const MED_RED = E.filter((e) => INFO.get(e).red);
export const ANDEL_RIKET = Object.fromEntries(Object.keys(UTRUSTNING).map((u) => [u, MED_RED.filter((e) => e.extra?.utrustning?.includes(u)).length / (MED_RED.length || 1)]));
export const ANTAL_MED_RED = MED_RED.length;

const aggCache = new Map();
export const aggKommun = (k) => { if (!aggCache.has(k)) aggCache.set(k, agg(k.enheter, k.folk)); return aggCache.get(k); };
export const aggLan = (l) => { if (!aggCache.has(l)) aggCache.set(l, agg(l.kommuner.flatMap((k) => k.enheter), l.folk)); return aggCache.get(l); };

/** Tätorterna i kommunen med lekplatser, folkmängd och närmaste lekplats för orter utan. */
export function tatorterI(k) {
  const kod = kommunKod(k);
  return (TAT_KOMMUN.get(kod) ?? []).map((t) => ({
    t, namn: t.namn, bef: t.bef, lek: t.lek.length, lekHar: t.lek.filter((e) => e.kommun === k.namn).length,
    narmast: t.lek.length ? null : narmastFranTatort(t),
  }));
}
export const tatorterILan = (l) => l.kommuner.flatMap((k) => tatorterI(k).map((x) => ({ ...x, kommun: k })));

// ---------- kommunernas lekplatsregister ----------
// Parsar avsnittet "KOMMUNALA ÖPPNA DATA – LEKPLATSER" i LICENS-OCH-KALLOR.txt: nyckel, licens, källa, antal objekt.
export const REGISTER = (() => {
  const p = resolve(process.cwd(), "../parkering-lek/data/LICENS-OCH-KALLOR.txt");
  if (!existsSync(p)) return {};
  const txt = readFileSync(p, "utf8");
  const ut = {};
  const re = /- \[lek\] ([a-z-]+) \(([^)]+)\)\s*\n\s*Licens:\s*(.+)\n\s*Källa:\s*(\S+)\n\s*Status:\s*(.+)/g;
  let m;
  while ((m = re.exec(txt))) {
    const [, nyckel, namn, licens, url, status] = m;
    if (/utrustning/.test(namn)) continue;
    const antal = /^(\d+) objekt/.exec(status.trim());
    ut[nyckel] = { nyckel, kommun: namn.trim(), licens: licens.trim(), url, antal: antal ? +antal[1] : null, hamtad: (/Genererad: (\d{4}-\d\d-\d\d)/.exec(txt) ?? [])[1] ?? null };
  }
  return ut;
})();
/** Kommunens register (om lekplatserna har uppgifter därifrån) och vilka fält det bidrar med. */
export function registerFor(k) {
  const off = k.enheter.filter((e) => e.extra?.officiell_kalla);
  if (!off.length) return null;
  const nyckel = off[0].extra.officiell_kalla;
  const r = REGISTER[nyckel] ?? null;
  const falt = [
    ["tillgänglighet", (e) => e.extra?.tillganglighet], ["storlek", (e) => e.extra?.storlek], ["år för senaste upprustning", (e) => e.extra?.senast_renoverad],
    ["underlag", (e) => e.extra?.underlag], ["toalett", (e) => e.extra?.toalett != null], ["belysning", (e) => e.extra?.belysning != null],
    ["redskap", (e) => (e.extra?.utrustning ?? []).length], ["beskrivning", (e) => e.extra?.beskrivning],
  ].map(([namn, f]) => [namn, off.filter(f).length]).filter(([, c]) => c > 0);
  return { r, antal: off.length, medOsm: off.filter((e) => (e.kallor ?? []).includes("OpenStreetMap")).length, falt, licens: off[0].extra.officiell_licens };
}

// ---------- kandidatmeningar med kvot ----------
// Varje typ får användas på högst cirka 3 procent av sidorna av samma slag, och då på de sidor där värdet är störst.
function kvotera(kandidater, antalSidor) {
  // Kvoten räknas per meningstyp (typ före första bindestrecket i "ensam-linbana" = "ensam") och i antal sidor.
  // En sida får högst en mening av varje typ.
  const max = Math.max(3, Math.round(0.03 * antalSidor));
  const perTyp = new Map();
  for (const c of kandidater) { const t = c.typ.split("-")[0] === "ensam" ? "ensam" : c.typ; if (!perTyp.has(t)) perTyp.set(t, []); perTyp.get(t).push(c); }
  const valda = new Map();
  for (const l of perTyp.values()) {
    const sidor = new Set();
    for (const c of l.sort((a, b) => b.v - a.v)) {
      if (sidor.has(c.id) || sidor.size >= max) continue;
      sidor.add(c.id);
      if (!valda.has(c.id)) valda.set(c.id, []);
      valda.get(c.id).push(c);
    }
  }
  for (const l of valda.values()) l.sort((a, b) => b.v - a.v);
  return valda;
}

// Kommunsidor utanför testerna.
const FRIA_KOMMUNER = KAT.kommuner.filter((k) => !iTest(k.href));
const SPEC = ["linbana", "vattenlek", "studsmatta", "kompisgunga", "klättervägg", "hinderbana", "skatepark"];
const KOMMUN_MENINGAR = (() => {
  const c = [];
  for (const k of FRIA_KOMMUNER) {
    const a = aggKommun(k), tat = tatorterI(k);
    const utan = tat.filter((x) => !x.lek && x.bef >= 1000);
    if (utan[0]) c.push({ id: k, typ: "tatort-utan", v: utan[0].bef / 1000, m: `${utan[0].namn} är med ${talText(utan[0].bef)} invånare den största tätorten i ${k.namn} där vi inte har någon lekplats registrerad${utan[0].narmast ? `; närmaste kända lekplats ligger ${km1(utan[0].narmast.km)} från ortens mitt` : ""}.` });
    if (a.n >= 15 && Math.abs(a.tatort - RIKET.tatort) >= 0.2) c.push({ id: k, typ: "tatort-andel", v: Math.abs(a.tatort - RIKET.tatort) * 5, m: a.tatort === 0 ? `Ingen av lekplatserna i ${k.namn} ligger inom en tätort enligt SCB:s gränser, mot ${procent(RIKET.tatort)} i landet som helhet.` : `${procent(a.tatort).replace(/^./, (c) => c.toUpperCase())} av lekplatserna i ${k.namn} ligger inom en tätort enligt SCB:s gränser, ${a.tatort > RIKET.tatort ? "fler" : "färre"} än i landet som helhet (${procent(RIKET.tatort)}).` });
    if (a.n >= 10 && a.grill >= 2 * RIKET.grill && a.grill - RIKET.grill >= 0.08) c.push({ id: k, typ: "grill", v: (a.grill / RIKET.grill), m: `Vid ${procent(a.grill)} av lekplatserna i ${k.namn} finns en grillplats inom 300 meter enligt öppna kartdata, mot ${procent(RIKET.grill)} i hela landet.` });
    if (a.n >= 10 && a.toa >= 2 * RIKET.toa && a.toa - RIKET.toa >= 0.06) c.push({ id: k, typ: "toa", v: a.toa / RIKET.toa, m: `Offentliga toaletter är vanligare än på andra håll: ${procent(a.toa)} av lekplatserna i ${k.namn} har en toalett inom 300 meter i öppna kartdata, mot ${procent(RIKET.toa)} i landet.` });
    if (a.n >= 15 && a.hall <= 0.5 * RIKET.hall) c.push({ id: k, typ: "hall-fa", v: RIKET.hall / Math.max(a.hall, 0.02), m: a.hall === 0 ? `Ingen av lekplatserna i ${k.namn} har en busshållplats eller station inom 300 meter i öppna kartdata, mot ${procent(RIKET.hall)} i landet.` : `Bara ${procent(a.hall)} av lekplatserna i ${k.namn} har en busshållplats eller station inom 300 meter i öppna kartdata, mot ${procent(RIKET.hall)} i landet.` });
    if (a.n >= 10 && a.tema >= 3 * RIKET.tema && a.tema - RIKET.tema >= 0.05) c.push({ id: k, typ: "tema", v: a.tema / RIKET.tema, m: `Andelen tema- och naturlekplatser är ovanligt hög: ${procent(a.tema)} mot ${procent(RIKET.tema)} i landet.` });
    if (a.n >= 10 && a.park >= 1.6 * RIKET.park && a.park - RIKET.park >= 0.15) c.push({ id: k, typ: "park", v: a.park / RIKET.park, m: `Det är lätt att komma med bil: ${procent(a.park)} av lekplatserna har en registrerad parkering inom 300 meter, mot ${procent(RIKET.park)} i landet.` });
    const lanK = KAT.lan.find((l) => l.slug === k.lanSlug)?.kommuner ?? [];
    for (const u of SPEC) {
      const har = k.enheter.filter((e) => e.extra?.utrustning?.includes(u));
      const andraILan = lanK.filter((x) => x !== k && x.enheter.some((e) => e.extra?.utrustning?.includes(u)));
      if (har.length && !andraILan.length && lanK.length >= 4) c.push({ id: k, typ: `ensam-${u}`, v: lanK.length / 3 + 1 / (ANDEL_RIKET[u] || 1) / 50, m: `${k.namn} är den enda kommunen i ${KAT.lan.find((l) => l.slug === k.lanSlug).namn} där vi har ${UTRUSTNING[u].toLowerCase()} registrerad på en lekplats (${listaOrd(har.slice(0, 3).map((e) => e.namn))}).` });
    }
  }
  return kvotera(c, FRIA_KOMMUNER.length);
})();
export const kommunMeningar = (k) => (KOMMUN_MENINGAR.get(k) ?? []).slice(0, 3).map((x) => x.m);

/** Närmaste lekplats med ett visst redskap, räknat från kommunens största tätort (annars kommunens mittpunkt).
 *  Finns det inte i kommunen visas bara en lekplats inom 15 km (närmare än så är ett rimligt utflyktsmål). */
export function specialFor(k) {
  const tat = tatorterI(k)[0]?.t;
  const fran = tat ? { lat: tat.lat, lon: tat.lon, namn: tat.namn } : k.lat != null ? { lat: k.lat, lon: k.lon, namn: null } : null;
  return SPEC.map((u) => {
    const har = k.enheter.filter((e) => e.extra?.utrustning?.includes(u));
    let narmast = null;
    if (fran) {
      // Finns redskapet i kommunen räknas avståndet till närmaste av kommunens egna, annars till närmaste i landet.
      const kand = (har.length ? har : E.filter((e) => avstandKm(fran, e) <= 15)).filter((e) => e.lat != null && e.extra?.utrustning?.includes(u)).map((e) => ({ e, km: avstandKm(fran, e) })).sort((a, b) => a.km - b.km);
      narmast = kand[0] ?? null;
    }
    return { u, har, narmast, fran };
  });
}

// Lekplatssidor utanför testerna.
const FRIA_ENHETER = E.filter((e) => e.egenSida && !iTest(e.href));
// Rang i kommunen efter antal redskapstyper (bara lekplatser med kända redskap, lika antal delar plats).
const RANG = new Map();
for (const k of KAT.kommuner) {
  const r = k.enheter.filter((e) => INFO.get(e).red).sort((a, b) => INFO.get(b).red - INFO.get(a).red);
  for (const e of r) RANG.set(e, { plats: 1 + r.filter((x) => INFO.get(x).red > INFO.get(e).red).length, av: r.length });
}
export const rangFor = (e) => RANG.get(e) ?? null;
const ENHET_MENINGAR = (() => {
  const c = [];
  for (const e of FRIA_ENHETER) {
    const i = INFO.get(e), k = KAT.kommuner.find((x) => x.slug === e.kommunSlug);
    const r = RANG.get(e);
    if (r && r.plats === 1 && r.av >= 15 && k.enheter.filter((x) => INFO.get(x).red === i.red).length === 1) c.push({ id: e, typ: "flest-red", v: r.av / 10, m: `Med ${i.red} sorters redskap har ${e.namn} flest av de ${r.av} lekplatserna i ${e.kommun} där redskapen är kända.` });
    for (const u of utrustning(e)) {
      const andra = k.enheter.filter((x) => x !== e && x.extra?.utrustning?.includes(u) && !dubblett(e, x, avstandKm(e, x)));
      if (!andra.length && ANDEL_RIKET[u] < 0.1 && k.enheter.length >= 10) c.push({ id: e, typ: `ensam-${u}`, v: k.enheter.length / 20 + (0.1 - ANDEL_RIKET[u]) * 10, m: `${e.namn} är den enda lekplatsen i ${e.kommun} där ${UTRUSTNING[u].toLowerCase()} finns registrerad; i hela landet finns det på ${procent(ANDEL_RIKET[u])} av lekplatserna med kända redskap.` });
    }
    if (i.nn && i.nn.km >= 3) c.push({ id: e, typ: "avsides", v: i.nn.km, m: `${e.namn} ligger avsides: närmaste andra lekplats vi känner till är ${i.nn.e.namn}, ${km1(i.nn.km)} bort fågelvägen.` });
    if (i.tatort && i.tatort.lek.length === 1 && i.tatort.bef >= 300) c.push({ id: e, typ: "ensam-tatort", v: i.tatort.bef / 300, m: `Det är den enda lekplatsen vi har registrerad i tätorten ${i.tatort.namn}, där SCB räknade ${talText(i.tatort.bef)} invånare 2025.` });
    if (i.toa && i.toa.km <= 0.08) c.push({ id: e, typ: "toa-nara", v: 1 - i.toa.km * 10 + (i.toa.skotbord ? 0.5 : 0), m: `En offentlig toalett finns ${km1(i.toa.km)} bort enligt öppna kartdata${i.toa.avgift === 0 ? ", och den är avgiftsfri" : i.toa.avgift === 1 ? ", men den kostar" : ""}${i.toa.skotbord ? "; där finns också skötbord" : ""}.` });
    if (i.grill && i.grill.km <= 0.05) c.push({ id: e, typ: "grill-nara", v: 1 - i.grill.km * 10, m: `En grillplats finns bara ${km1(i.grill.km)} från lekplatsen enligt öppna kartdata${i.grill.namn ? ` (${i.grill.namn})` : ""}.` });
    const ren = /^\d{4}$/.test(e.extra?.senast_renoverad ?? "") ? +e.extra.senast_renoverad : null;
    if (ren) {
      const ar = k.enheter.map((x) => (/^\d{4}$/.test(x.extra?.senast_renoverad ?? "") ? +x.extra.senast_renoverad : null)).filter(Boolean);
      if (ar.length >= 10 && ren === Math.max(...ar) && ar.filter((x) => x === ren).length <= 3) c.push({ id: e, typ: "senast-upprustad", v: ar.length / 10, m: `Enligt ${e.kommun} kommuns register rustades lekplatsen upp ${ren}, senast av de ${ar.length} lekplatser i kommunen som har ett år angivet.` });
    }
  }
  return kvotera(c, FRIA_ENHETER.length);
})();
export const enhetMeningar = (e) => (ENHET_MENINGAR.get(e) ?? []).slice(0, 3).map((x) => x.m);

// ---------- lekplatsen jämförd med kommunen och landet (2026-12-10) ----------
// Antal andra lekplatser inom 1 km (dubbletter räknas inte), räknat i rutnätet.
const inom1 = new Map();
export function inomEnKm(e) {
  if (e.lat == null) return null;
  if (inom1.has(e)) return inom1.get(e);
  const [a, b] = ruta(e.lat, e.lon).split(":").map(Number);
  let n = 0;
  for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const q of LEKG.get(`${i}:${j}`) ?? []) {
    if (q === e) continue;
    const d = avstandKm(e, q);
    if (d <= 1 && !dubblett(e, q, d)) n++;
  }
  inom1.set(e, n);
  return n;
}
const medianer = new Map();
const medianFor = (nyckel, lista, f) => { if (!medianer.has(nyckel)) medianer.set(nyckel, median(lista.map(f))); return medianer.get(nyckel); };
const redM = (e) => INFO.get(e).red || null;
const hallM = (e) => INFO.get(e).hall?.km ?? null;
/** Rader för tabellen "X jämfört med kommunen och landet": [mått, här, kommunens median, landets median]. */
export function jamforFor(e) {
  const i = INFO.get(e), k = KAT.kommuner.find((x) => x.slug === e.kommunSlug);
  if (!i || !k) return [];
  const geo = k.enheter.filter((x) => x.lat != null);
  const rader = [];
  if (i.red && k.enheter.filter(redM).length >= 3) rader.push(["Redskapstyper", String(i.red), dec(medianFor(`r|${k.slug}`, k.enheter, redM), 0), dec(medianFor("r", E, redM), 0)]);
  if (i.nn && geo.length >= 3) rader.push(["Avstånd till närmaste andra lekplats", km1(i.nn.km), km1(aggKommun(k).nn ?? i.nn.km), km1(RIKET.nn)]);
  const n1 = inomEnKm(e);
  if (n1 != null && geo.length >= 3) rader.push(["Andra lekplatser inom 1 km", String(n1), dec(medianFor(`n|${k.slug}`, geo, inomEnKm), 0), dec(medianFor("n", E.filter((x) => x.lat != null), inomEnKm), 0)]);
  if (i.hall && geo.filter(hallM).length >= 3) rader.push(["Avstånd till närmaste hållplats", km1(i.hall.km), km1(medianFor(`h|${k.slug}`, geo, hallM)), km1(medianFor("h", E, hallM))]);
  return rader;
}

// Lekplatser per redskap (även namnlösa: de heter efter gatan, "Lekplats vid …"), för "närmaste lekplats med X" på lekplatssidorna.
const MED_REDSKAP = new Map();
for (const e of E) if (e.lat != null) for (const u of utrustning(e)) { if (!MED_REDSKAP.has(u)) MED_REDSKAP.set(u, []); MED_REDSKAP.get(u).push(e); }
/** Närmaste lekplats med redskapet u inom maxKm (inte samma lekplats eller en dubblett av den): { enhet, km }. */
export function narmastMed(e, u, maxKm = 15) {
  if (e.lat == null) return null;
  const dLat = maxKm / 111, dLon = maxKm / (111 * Math.cos((e.lat * Math.PI) / 180));
  let best = null;
  for (const q of MED_REDSKAP.get(u) ?? []) {
    if (q === e || Math.abs(q.lat - e.lat) > dLat || Math.abs(q.lon - e.lon) > dLon) continue;
    const d = avstandKm(e, q);
    if (d <= maxKm && !dubblett(e, q, d) && (!best || d < best.km)) best = { enhet: q, km: d };
  }
  return best;
}

/** Närmaste tema-/naturlekplats och lekland från en lekplats. */
// 2026-12-11 (granskning omg 2): lekplatser som kommunerna själva beskriver som naturlekplatser (src/lib/naturlek.js,
// samma koppling som på /naturlekplatser/) räknas också som tema-/naturlekplats i uppslaget "närmaste".
const normN = (s) => s.toLowerCase().replace(/[^a-zåäö0-9]/g, "");
const NATUR_KOPPLADE = new Set(NATURLEK.flatMap((n) => E.filter((e) => e.kommun === n.kommun && (n.match ? n.match.test(e.namn) : normN(e.namn) === normN(n.namn)))));
export const arNaturBeskriven = (e) => NATUR_KOPPLADE.has(e);
export function omgivning(e) {
  const i = INFO.get(e);
  if (e.lat == null) return null;
  const tema = narmast(LEKG, e, 30, (q) => (isTema(q) || NATUR_KOPPLADE.has(q)) && q.namn !== e.namn && !dubblett(e, q, avstandKm(e, q)));
  const lek = LEKLAND_VISA.map((x) => ({ x, km: avstandKm(e, x) })).sort((a, b) => a.km - b.km)[0] ?? null;
  const iSammaTatort = i.tatort ? i.tatort.lek.filter((x) => x !== e && !dubblett(e, x, avstandKm(e, x))).map((x) => ({ e: x, km: avstandKm(e, x) })).filter((x) => x.km <= 3).sort((a, b) => a.km - b.km) : [];
  return { ...i, tema: tema && tema.km <= 40 ? { e: tema.p, km: tema.km } : null, lekland: lek && lek.km <= 60 ? lek : null, iSammaTatort };
}
