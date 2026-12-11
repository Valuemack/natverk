// Närområdet runt vårdcentralerna (körs för hand, inte i nattbygget; hämtar inget, läser bara lokala filer):
//  1. 1177:s vårdtyper (data/raw/1177-vardtyper.json, scripts/06): akutmottagningar, BVC, barnmorskemottagningar,
//     ungdomsmottagningar och provtagning med koordinat. Avdelningar och dubbletter av akutmottagningar filtreras bort,
//     koordinater utanför Sverige tas bort.
//  2. Apotek med öppettider ur nätverkets ../apoteken/data/apotek.json (Läkemedelsverket + kedjornas tider,
//     hämtade 2026-11-19): bara söndagsöppet och kvällsöppet (stänger 20.00 eller senare en vardag).
//  3. Hållplatser ur OpenStreetMap (ODbL) som simhallar redan har hämtat (../simhallar/data/raw/narhet/
//     osm-hallplatser.json, hela Sverige): bara de inom 600 m från någon vårdcentral.
//   node scripts/12-naromrade.mjs   → src/data/naromrade.json
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROT = join(dirname(fileURLToPath(import.meta.url)), "..");
const las = (p) => JSON.parse(readFileSync(p, "utf8"));
const R = 6371;
const km = (a, b) => { const r = Math.PI / 180, dl = (b.lat - a.lat) * r, dn = (b.lon - a.lon) * r; const x = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
const iSverige = (p) => p.lat >= 55 && p.lat <= 69.2 && p.lon >= 10.5 && p.lon <= 24.3;
const r5 = (x) => Math.round(x * 1e5) / 1e5;

const V = las(join(ROT, "data/raw/1177-vardtyper.json"));
const ut = { hamtad: { vardtyper: V.hamtad.slice(0, 10), apotek: null, osm: null }, akut: [], bvc: [], mvc: [], umo: [], prov: [], apotek: [], hall: [] };
const AKUT_BORT = /(?<!^Akut)avdelning|gravida|barnakut|ambulans|anestesi|infektion|intermediär|internmedicin|rehabilitering|ögon|dagkirurg|jourläkar|närakut|akutsjukvård/i;
const enh = (x) => ({ namn: x.namn, adress: x.adress ?? null, url: x.url ? "https://www.1177.se" + x.url : null, kommun: x.kommun, lan: x.lan, lat: r5(x.lat), lon: r5(x.lon) });
const ok = (x) => x.lat != null && iSverige(x);
ut.akut = V.typer.Akutmottagning.enheter.filter((x) => ok(x) && /akut/i.test(x.namn) && !AKUT_BORT.test(x.namn)).map(enh);
// samma sjukhus två gånger (t.ex. Akutavdelning/Akutmottagning Malmö): behåll en per koordinat
ut.akut.sort((a, b) => /avdelning/i.test(a.namn) - /avdelning/i.test(b.namn));
ut.akut = ut.akut.filter((x, i, l) => l.findIndex((y) => km(x, y) < 0.2) === i);
for (const [k, t] of [["bvc", "Barnavårdscentral"], ["mvc", "Barnmorskemottagning"], ["umo", "Ungdomsmottagning"], ["prov", "Provtagning"]])
  ut[k] = V.typer[t].enheter.filter(ok).map(enh);

const A = las(join(ROT, "../apoteken/data/apotek.json"));
const AL = Array.isArray(A) ? A : Object.values(A);
const tid = (s) => (s && /^\d\d:\d\d-\d\d:\d\d$/.test(s) ? s : null);
const fmt = (s) => s.replace(/:00/g, "").replace(/:/g, ".").replace("-", "–");
for (const a of AL) {
  if (a.lat == null || !iSverige(a)) continue;
  const son = tid(a.oppettider?.sun);
  const stang = ["mon", "tue", "wed", "thu", "fri"].map((d) => tid(a.oppettider?.[d])).filter(Boolean).map((s) => s.slice(6));
  const sent = stang.length ? stang.sort().at(-1) : null;
  const kvall = sent && sent >= "20:00" ? sent : null;
  if (!son && !kvall) continue;
  ut.apotek.push({ namn: a.namn, adress: [a.gatuadress, a.ort].filter(Boolean).join(", "), kommunkod: a.kommunkod, lat: r5(a.lat), lon: r5(a.lon), son: son ? fmt(son) : null, kvall: kvall ? kvall.replace(":00", "").replace(":", ".") : null });
  ut.hamtad.apotek ??= a.uppdaterad;
}

const E = las(join(ROT, "data/enheter.json")).filter((e) => e.lat != null);
const O = las(join(ROT, "../simhallar/data/raw/narhet/osm-hallplatser.json"));
ut.hamtad.osm = O.osm3s.timestamp_osm_base.slice(0, 10);
const typ = (t) => (t.railway === "subway_entrance" || t.station === "subway" ? "tunnelbana" : t.railway === "tram_stop" ? "spårvagn" : t.railway === "station" || t.railway === "halt" || t.train === "yes" ? "tåg" : "buss");
// rutnät för att hitta vårdcentraler nära en hållplats snabbt
const cell = (p) => `${Math.floor(p.lat * 50)}:${Math.floor(p.lon * 25)}`;
const G = new Map(); for (const e of E) { const c = cell(e); if (!G.has(c)) G.set(c, []); G.get(c).push(e); }
const nara = (p) => { const [a, b] = cell(p).split(":").map(Number); const l = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) l.push(...(G.get(`${a + i}:${b + j}`) ?? [])); return l; };
for (const el of O.elements) {
  const t = el.tags ?? {};
  if (!t.name || el.lat == null) continue;
  if (t.railway === "subway_entrance" && !/^.+$/.test(t.name)) continue;
  if (!nara(el).some((e) => km(e, el) <= 0.6)) continue;
  ut.hall.push({ namn: t.name, typ: typ(t), lat: r5(el.lat), lon: r5(el.lon) });
}
writeFileSync(join(ROT, "src/data/naromrade.json"), JSON.stringify(ut));
console.log({ akut: ut.akut.length, bvc: ut.bvc.length, mvc: ut.mvc.length, umo: ut.umo.length, prov: ut.prov.length, apotek: ut.apotek.length, hall: ut.hall.length, hamtad: ut.hamtad });
console.log(ut.akut.map((x) => x.namn).join("; "));
