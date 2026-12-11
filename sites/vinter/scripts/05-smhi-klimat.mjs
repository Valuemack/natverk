// Temperatur och nederbörd runt ortssidornas snödjupsstationer (SMHI metobs, CC BY 4.0, bearbetad).
//   node scripts/05-smhi-klimat.mjs
// Källor (kvalitetskontrollerat arkiv, "corrected-archive"):
//   param 22 = lufttemperatur, månadsmedel   param 2 = lufttemperatur, dygnsmedel   param 23 = nederbörd, månadssumma
//   param 8 stationsmetadata (positionslistan) för snödjupsstationens flyttar.
// Val av station: närmaste station med serie som täcker 1991–2020, inom 25 km och högst 150 m höjdskillnad
// (annars inom 50 km och 100 m, märkt som lånad). Normalvärden räknas här som medel av SMHI:s månadsvärden
// 1991–2020, bara om minst 25 av 30 år finns (egen beräkning, inte SMHI:s officiella normalfil).
// Meteorologisk vinter enligt SMHI: första dygnet i den första perioden med fem dygn i följd med dygnsmedel ≤ 0,0 °C.
// Bara beräknade värden sparas: data/raw/smhi-klimat/<param>-<id>.json. Räknas om högst var 30:e dag. 1 anrop/s.
import path from "node:path";
import { RAW, DATA, hamta, lasJson, skrivJson, alderTimmar, log, avstandM } from "./lib.mjs";

const MAPP = path.join(RAW, "smhi-klimat");
const API = "https://opendata-download-metobs.smhi.se/api/version/1.0";
const MAX_DYGN = Number(process.env.MAX_ALDER_DYGN ?? 30);
const { platser } = lasJson(path.join(DATA, "platser.json"));
const { stationer } = lasJson(path.join(RAW, "smhi-stationer.json"));
const snoStation = new Map(stationer.map((s) => [s.id, s]));
const ar = (ms) => new Date(ms).getUTCFullYear();

async function metadata(p) {
  const fil = path.join(MAPP, `param-${p}.json`);
  if (alderTimmar(fil) < MAX_DYGN * 24) return lasJson(fil);
  const j = await hamta(`${API}/parameter/${p}.json`);
  const ut = j.station.map((s) => ({ id: s.id ?? Number(s.key), namn: s.name, lat: s.latitude, lon: s.longitude, hojd: s.height, fran: ar(s.from), till: ar(s.to), aktiv: s.active }));
  skrivJson(fil, ut);
  return ut;
}

/** SMHI-CSV → { serie: Map(nyckel → värde), positioner: [{fran, till, hojd}] }. Nyckeln är "Representativ månad/dygn". */
function lasCsv(txt) {
  const serie = new Map(), positioner = [];
  let iData = false;
  for (const rad of txt.split(/\r?\n/)) {
    const c = rad.split(";");
    if (/^Från Datum/.test(rad)) { iData = true; continue; }
    if (!iData) {
      const m = /^(\d{4}-\d{2}-\d{2}) [\d:]+;(\d{4}-\d{2}-\d{2}) [\d:]+;(-?[\d.]+);/.exec(rad);
      if (m) positioner.push({ fran: m[1], till: m[2], hojd: Math.round(+m[3]) });
      continue;
    }
    if (c.length >= 4 && /^\d{4}-\d{2}/.test(c[2]) && c[3] !== "") serie.set(c[2], Number(c[3]));
  }
  return { serie, positioner };
}
const medel = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const median = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); const h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
const r1 = (v) => (v == null ? null : Math.round(v * 10) / 10);
const sasongsdag = (iso) => { const [y, m, d] = iso.split("-").map(Number); return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(m >= 8 ? y : y - 1, 7, 1)) / 864e5); };

/** Månadsvärden → normal per månad 1991–2020, vintermedel (dec–feb) per decennium, extremer. */
function manadsstat(serie, summa = false) {
  const normal = Array.from({ length: 12 }, (_, m) => {
    const v = []; for (let y = 1991; y <= 2020; y++) { const x = serie.get(`${y}-${String(m + 1).padStart(2, "0")}`); if (x != null) v.push(x); }
    return v.length >= 25 ? r1(medel(v)) : null;
  });
  const vintrar = [];
  const forsta = Math.min(...[...serie.keys()].map((k) => +k.slice(0, 4))), sista = Math.max(...[...serie.keys()].map((k) => +k.slice(0, 4)));
  for (let s = forsta; s < sista; s++) {
    const v = [`${s}-12`, `${s + 1}-01`, `${s + 1}-02`].map((k) => serie.get(k));
    if (v.every((x) => x != null)) vintrar.push({ s, v: summa ? v.reduce((a, b) => a + b, 0) : medel(v) });
  }
  const perDec = new Map();
  for (const w of vintrar) { const d = Math.floor(w.s / 10) * 10; if (!perDec.has(d)) perDec.set(d, []); perDec.get(d).push(w.v); }
  const vinterMan = [...serie.entries()].filter(([k]) => [11, 12, 1, 2, 3].includes(+k.slice(5, 7)));
  const ext = (f) => vinterMan.reduce((b, [k, v]) => (b == null || f(v, b.v) ? { manad: k, v } : b), null);
  const s10 = vintrar.filter((w) => w.s >= 2016 && w.s <= 2025);
  const sortV = [...vintrar].sort((a, b) => a.v - b.v);
  return {
    fran: [...serie.keys()][0] ?? null, till: [...serie.keys()].at(-1) ?? null,
    normal,
    vintrar: vintrar.length,
    decennier: [...perDec.entries()].filter(([, a]) => a.length >= 7).sort((a, b) => a[0] - b[0]).map(([dec, a]) => ({ dec, v: r1(medel(a)), vintrar: a.length })),
    senaste10: s10.length >= 8 ? r1(medel(s10.map((w) => w.v))) : null,
    lagst: sortV[0] ? { s: sortV[0].s, v: r1(sortV[0].v) } : null,
    hogst: sortV.at(-1) ? { s: sortV.at(-1).s, v: r1(sortV.at(-1).v) } : null,
    manadMin: (() => { const x = ext((v, b) => v < b); return x && { manad: x.manad, v: r1(x.v) }; })(),
    manadMax: (() => { const x = ext((v, b) => v > b); return x && { manad: x.manad, v: r1(x.v) }; })(),
  };
}

/** Dygnsmedel → meteorologisk vinter per säsong (1 aug–31 jul). */
function vinterstat(serie) {
  const sas = new Map();
  for (const [iso, v] of serie) {
    const [y, m] = iso.split("-").map(Number); const s = m >= 8 ? y : y - 1;
    if (!sas.has(s)) sas.set(s, []); sas.get(s).push([iso, v]);
  }
  const ut = [];
  for (const [s, d] of sas) {
    d.sort((a, b) => (a[0] < b[0] ? -1 : 1));
    const vinterdagar = d.filter(([iso]) => { const m = +iso.slice(5, 7); return m >= 10 || m <= 4; }).length;
    if (vinterdagar < 202) continue; // minst 95 % av oktober–april
    let ankomst = null, lopp = 0, start = null;
    for (let i = 0; i < d.length; i++) {
      if (i > 0 && sasongsdag(d[i][0]) - sasongsdag(d[i - 1][0]) !== 1) lopp = 0; // lucka bryter
      if (d[i][1] <= 0) { if (lopp === 0) start = d[i][0]; if (++lopp >= 5) { ankomst = start; break; } } else lopp = 0;
    }
    const kalla = d.filter(([, v]) => v <= 0).length;
    ut.push({ s, ankomst, kalla });
  }
  ut.sort((a, b) => a.s - b.s);
  const per = (a, b) => ut.filter((x) => x.s >= a && x.s <= b);
  const sammanfatta = (l, min) => {
    if (l.length < min) return null;
    const med = l.filter((x) => x.ankomst);
    return { vintrar: l.length, medVinter: med.length, ankomstMedian: med.length >= l.length / 2 ? Math.round(median(med.map((x) => sasongsdag(x.ankomst)))) : null, kallaDygn: Math.round(median(l.map((x) => x.kalla))) };
  };
  const tidigast = ut.filter((x) => x.ankomst).sort((a, b) => sasongsdag(a.ankomst) - sasongsdag(b.ankomst))[0];
  const utan = ut.filter((x) => !x.ankomst).map((x) => x.s);
  return {
    normal: sammanfatta(per(1990, 2019), 20), senaste10: sammanfatta(per(2016, 2025), 7),
    tidigast: tidigast ? tidigast.ankomst : null, utanVinter: utan, sasonger: ut.length, fran: ut[0]?.s ?? null,
  };
}

/** Närmaste station med serie som täcker 1991–2020 (eller lånad längre bort). */
function valj(lista, s, { kravFran = 1991, kravTill = 2020 } = {}) {
  const kand = lista.filter((x) => x.fran <= kravFran && x.till >= kravTill)
    .map((x) => ({ x, km: avstandM(s.lat, s.lon, x.lat, x.lon) / 1000, dh: Math.round(x.hojd - s.hojd) }))
    .sort((a, b) => a.km - b.km);
  return kand.find((k) => k.km <= 25 && Math.abs(k.dh) <= 150) ?? (kand.find((k) => k.km <= 50 && Math.abs(k.dh) <= 100) ? { ...kand.find((k) => k.km <= 50 && Math.abs(k.dh) <= 100), lanad: true } : null);
}

async function hamtaStat(param, id, fn) {
  const fil = path.join(MAPP, `${param}-${id}.json`);
  if (alderTimmar(fil) < MAX_DYGN * 24) return lasJson(fil);
  const txt = await hamta(`${API}/parameter/${param}/station/${id}/period/corrected-archive/data.csv`, { text: true });
  const { serie, positioner } = txt ? lasCsv(txt) : { serie: new Map(), positioner: [] };
  const ut = { id, param, hamtad: new Date().toISOString(), positioner, ...(serie.size ? fn(serie) : {}) };
  skrivJson(fil, ut);
  return ut;
}

const [m2, m22, m23] = [await metadata(2), await metadata(22), await metadata(23)];
const p2 = new Set(m2.filter((x) => x.fran <= 1991 && x.till >= 2020).map((x) => x.id));
const ut = {};
let n = 0;
for (const p of platser) {
  const s = snoStation.get(p.stationId); if (!s || ut[s.id]) continue;
  const rad = { temp: null, vinter: null, nbd: null, positioner: null };
  try {
    const t = valj(m22, s);
    if (t) {
      const st = await hamtaStat(22, t.x.id, (serie) => manadsstat(serie));
      rad.temp = { id: t.x.id, namn: t.x.namn, km: Math.round(t.km * 10) / 10, dh: t.dh, lanad: !!t.lanad, hojd: Math.round(t.x.hojd), ...st };
      if (p2.has(t.x.id)) { const v = await hamtaStat(2, t.x.id, vinterstat); rad.vinter = { id: t.x.id, ...v }; delete rad.vinter.positioner; }
    }
    const nb = valj(m23, s);
    if (nb) { const st = await hamtaStat(23, nb.x.id, (serie) => manadsstat(serie, true)); rad.nbd = { id: nb.x.id, namn: nb.x.namn, km: Math.round(nb.km * 10) / 10, dh: nb.dh, lanad: !!nb.lanad, ...st }; delete rad.nbd.positioner; }
    // Snödjupsstationens egna positioner (flyttar och höjd) ur metadata för param 8.
    const pf = path.join(MAPP, `pos8-${s.id}.json`);
    let pos = alderTimmar(pf) < MAX_DYGN * 24 ? lasJson(pf) : null;
    if (!pos) {
      const j = await hamta(`${API}/parameter/8/station/${s.id}.json`);
      pos = (j?.position ?? []).map((x) => ({ fran: new Date(x.from).toISOString().slice(0, 10), till: new Date(x.to).toISOString().slice(0, 10), hojd: Math.round(x.height), lat: x.latitude, lon: x.longitude }));
      skrivJson(pf, pos);
    }
    rad.positioner = pos;
  } catch (e) { log(`fel ${s.id} ${s.namn}: ${e.message}`); }
  ut[s.id] = rad;
  if (++n % 20 === 0) log(`${n} stationer`);
}
skrivJson(path.join(RAW, "smhi-klimat.json"), { hamtad: new Date().toISOString(), stationer: ut });
const c = Object.values(ut);
log(`klart: ${c.length} snödjupsstationer, temperatur ${c.filter((x) => x.temp?.normal?.[0] != null).length}, met. vinter ${c.filter((x) => x.vinter?.normal).length}, nederbörd ${c.filter((x) => x.nbd?.normal?.[0] != null).length}`);
