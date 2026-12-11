// Omgång 3 (ägarens godkännande 2026-12-11): fakta om invånarnas omdöme, barn per lekplats, var barnen bor (DeSO),
// badplatser och naturreservat nära lekplatserna. Allt räknas ur små härledda filer i data/ (scripts/omg3-data.mjs och
// scripts/omg3-narhet.mjs) och sajtens lekplatsdata. Meningarna har flera formuleringar som väljs efter det som sticker ut
// i kommunen, och varje formulering står på högst cirka 3 % av sidorna (lib/varianter.js).
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { avstandKm } from "@natverk/core/katalog.js";
import { KAT } from "../site.js";
import { fordela } from "./varianter.js";
import { dec, meter } from "./kommuntext.js";
import { rang } from "./rang.js";

const las = (f, tom) => { const p = resolve(process.cwd(), f); return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : tom; };
export const KOLADA = las("data/kolada-lekplatser.json", { v: {}, ar: [] });
export const BARN = las("data/scb-barn.json", { barn: {}, folk: {} });
export const DESO = las("data/deso-lek.json", { deso: {}, lek: {} });
export const BR = las("data/bad-reservat.json", { bad: [], res: [], kalla: {} });

const proc = (x) => `${dec(x)} procent`;
const kod = (k) => k.enheter.find((e) => e.extra?.kommunkod)?.extra.kommunkod ?? null;
const KOD = new Map(KAT.kommuner.map((k) => [k, kod(k)]));
const lanAv = (k) => KAT.lan.find((l) => l.slug === k.lanSlug);
const iL = (l) => (l.kortnamn === "Gotland" ? "på Gotland" : `i ${l.namn}`);

// ---------- Kolada ----------
export function kolFakta(k) {
  const v = KOLADA.v[KOD.get(k)];
  if (!v) return null;
  const ar = Object.keys(v).map(Number).sort();
  const Y = ar.at(-1), Y0 = ar[0];
  const l = lanAv(k), lk = KOD.get(k)?.slice(0, 2);
  const lanV = lk ? KOLADA.v[`00${lk}`]?.[Y] ?? null : null;
  const grannar = l ? l.kommuner.map((x) => ({ k: x, v: KOLADA.v[KOD.get(x)]?.[Y] })).filter((x) => x.v != null).sort((a, b) => b.v - a.v) : [];
  const alla = KAT.kommuner.map((x) => KOLADA.v[KOD.get(x)]?.[Y]).filter((x) => x != null).sort((a, b) => a - b);
  return {
    Y, V: v[Y], Y0, V0: v[Y0], ar, serie: v, lanSerie: lk ? KOLADA.v[`00${lk}`] ?? {} : {}, riketSerie: KOLADA.v["0000"] ?? {}, riket: KOLADA.v["0000"]?.[Y] ?? null, lanV, l,
    lanRang: grannar.findIndex((x) => x.k === k) + 1, lanAntal: grannar.length, lanBast: grannar[0], lanSamst: grannar.at(-1),
    median: alla.length ? alla[Math.floor(alla.length / 2)] : null, antalAr: alla.length,
  };
}

// ---------- barn per lekplats ----------
const lekAntal = (k) => k.enheter.length;
const RIKET_BARN = BARN.barn["00"] ?? null;
export const RIKET_PER_LEK = RIKET_BARN ? RIKET_BARN / KAT.enheter.length : null;
export function barnFakta(k) {
  const b = BARN.barn[KOD.get(k)];
  if (!b || !lekAntal(k)) return null;
  const l = lanAv(k);
  const per = b / lekAntal(k);
  const lista = (ks) => ks.map((x) => ({ k: x, per: BARN.barn[KOD.get(x)] && lekAntal(x) ? BARN.barn[KOD.get(x)] / lekAntal(x) : null })).filter((x) => x.per).sort((a, b) => a.per - b.per);
  const lan = l ? lista(l.kommuner) : [];
  const rike = lista(KAT.kommuner);
  const lb = l ? BARN.barn[KOD.get(k)?.slice(0, 2)] : null;
  return { barn: b, n: lekAntal(k), per, riket: RIKET_PER_LEK, lanPer: lb && l ? lb / l.kommuner.reduce((s, x) => s + lekAntal(x), 0) : null, l,
    lanRang: lan.findIndex((x) => x.k === k) + 1, lanAntal: lan.length, rikeRang: rike.findIndex((x) => x.k === k) + 1, rikeAntal: rike.length, ar: BARN.ar };
}

// ---------- DeSO ----------
const DESO_KOMMUN = new Map();
for (const [d, [kk, barn, folk, lek, lat, lon]] of Object.entries(DESO.deso)) { if (!DESO_KOMMUN.has(kk)) DESO_KOMMUN.set(kk, []); DESO_KOMMUN.get(kk).push({ d, barn, folk, lek, lat, lon }); }
const namngiven = (e) => e.extra?.namngiven !== false && !/^(Lekplats|Temalekplats|Naturlekplats) (i|vid) /.test(e.namn);
const narmastNamn = (k, p) => k.enheter.filter((e) => e.lat != null && namngiven(e)).map((e) => ({ e, km: avstandKm(p, e) })).sort((a, b) => a.km - b.km)[0] ?? null;
export function desoFakta(k) {
  const lista = DESO_KOMMUN.get(KOD.get(k));
  if (!lista || lista.length < 3) return null;
  const barnTot = lista.reduce((s, x) => s + x.barn, 0);
  const utan = lista.filter((x) => x.lek === 0);
  const barnUtan = utan.reduce((s, x) => s + x.barn, 0);
  const storstUtan = [...utan].sort((a, b) => b.barn - a.barn)[0] ?? null;
  const med = lista.filter((x) => x.lek > 0).map((x) => ({ ...x, per: x.barn / x.lek })).sort((a, b) => b.per - a.per);
  const med1 = (x) => x && { ...x, nara: narmastNamn(k, x) };
  return { antal: lista.length, barnTot, utan: utan.length, barnUtan, storstUtan: med1(storstUtan), flestPer: med1(med[0]), farstPer: med1(med.at(-1)), medAntal: med.length,
    topp: med.slice(0, 6).map(med1) };
}

// ---------- badplatser och naturreservat ----------
const ruta = (lat, lon) => `${Math.floor(lat * 30)}:${Math.floor(lon * 15)}`;
const grid = (ps) => { const g = new Map(); for (const p of ps) { const r = ruta(p.lat, p.lon); if (!g.has(r)) g.set(r, []); g.get(r).push(p); } return g; };
const BADG = grid(BR.bad), RESG = grid(BR.res);
function narmast(g, p, max) {
  const [a, b] = ruta(p.lat, p.lon).split(":").map(Number);
  let best = null;
  for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const q of g.get(`${i}:${j}`) ?? []) { const d = avstandKm(p, q); if (d <= max && (!best || d < best.km)) best = { q, km: d }; }
  return best;
}
export const badNara = (e, max = 3) => (e.lat == null ? null : narmast(BADG, e, max));
export const resNara = (e, max = 2) => (e.lat == null ? null : narmast(RESG, e, max));
export function badFakta(k) {
  const par = k.enheter.filter((e) => e.lat != null).map((e) => ({ e, n: badNara(e, 0.5) })).filter((x) => x.n);
  const unika = new Map();
  for (const x of par.sort((a, b) => a.n.km - b.n.km)) if (!unika.has(x.n.q.id)) unika.set(x.n.q.id, x);
  return { antal: par.length, geo: k.enheter.filter((e) => e.lat != null).length, rader: [...unika.values()].slice(0, 10) };
}
export function resFakta(k) {
  const egna = BR.res.filter((r) => r.kommuner.includes(k.namn));
  const rader = egna.map((r) => ({ r, n: narmastNamn(k, r) ?? null })).filter((x) => x.n && x.n.km <= 2).sort((a, b) => a.n.km - b.n.km);
  return { antal: egna.length, rader: rader.slice(0, 10) };
}

// ---------- meningar med tak ----------
function kolKand(k) {
  const f = kolFakta(k);
  if (!f || f.riket == null) return [];
  const K = k.namn, V = proc(f.V), R = proc(f.riket), Y = f.Y, c = (typ, vikt, text) => ({ typ, vikt, text });
  const d = f.V - f.riket, tr = f.Y0 !== f.Y ? f.V - f.V0 : 0, L = f.lanV != null ? proc(f.lanV) : null;
  const ut = [
    c("bas-a", 0, `I SCB:s medborgarundersökning ${Y} svarade ${V} av de tillfrågade i ${K} att det finns ett bra utbud av lekplatser och parklekar; i hela landet var andelen ${R}.`),
    c("bas-b", 0, `${V} av invånarna i ${K} som deltog i SCB:s medborgarundersökning ${Y} tycker att utbudet av lekplatser och parklekar är bra, mot ${R} i riket.`),
    c("bas-c", 0, `Andelen som är nöjd med utbudet av lekplatser och parklekar var ${V} i ${K} ${Y}, enligt SCB:s medborgarundersökning (riket ${R}).`),
  ];
  if (d >= 5) ut.push(
    c("hog-a", 2, `Invånarna i ${K} är nöjdare med lekplatserna än landet i stort: ${V} tyckte ${Y} att utbudet av lekplatser och parklekar är bra, mot ${R} i riket.`),
    c("hog-b", 2, `${Y} gav ${V} av de svarande i ${K} betyget bra utbud av lekplatser och parklekar, ${dec(d)} procentenheter över riket.`),
    c("hog-c", 1, `Bland kommunerna i SCB:s medborgarundersökning ligger ${K} högt: ${V} är nöjda med utbudet av lekplatser och parklekar (${Y}).`),
  );
  if (d <= -5) ut.push(
    c("lag-a", 2, `Färre än i landet i stort är nöjda med lekplatserna i ${K}: ${V} svarade ${Y} att utbudet av lekplatser och parklekar är bra, mot ${R} i riket.`),
    c("lag-b", 2, `${Y} tyckte ${V} av de svarande i ${K} att utbudet av lekplatser och parklekar är bra, ${dec(-d)} procentenheter under riket.`),
    c("lag-c", 1, `I SCB:s medborgarundersökning ${Y} hamnar ${K} lågt om lekplatser: ${V} är nöjda med utbudet, mot ${R} i hela landet.`),
  );
  if (Math.abs(d) < 5) ut.push(
    c("mitt-a", 1, `Ungefär som i resten av landet: ${V} av de svarande i ${K} tyckte ${Y} att utbudet av lekplatser och parklekar är bra (riket ${R}).`),
    c("mitt-b", 1, `${K} ligger nära riket i SCB:s medborgarundersökning ${Y}, med ${V} nöjda med utbudet av lekplatser och parklekar mot ${R}.`),
  );
  if (tr >= 4) ut.push(
    c("upp-a", 3, `Omdömet om lekplatserna i ${K} har blivit bättre: andelen som tycker att utbudet av lekplatser och parklekar är bra steg från ${proc(f.V0)} ${f.Y0} till ${V} ${Y} (riket ${R}).`),
    c("upp-b", 3, `Från ${proc(f.V0)} ${f.Y0} till ${V} ${Y}: så har andelen invånare i ${K} som är nöjda med utbudet av lekplatser och parklekar ökat, enligt SCB:s medborgarundersökning.`),
  );
  if (tr <= -4) ut.push(
    c("ner-a", 3, `Omdömet om lekplatserna i ${K} har sjunkit: andelen som tycker att utbudet av lekplatser och parklekar är bra gick från ${proc(f.V0)} ${f.Y0} till ${V} ${Y} (riket ${R}).`),
    c("ner-b", 3, `Från ${proc(f.V0)} ${f.Y0} till ${V} ${Y}: så har andelen invånare i ${K} som är nöjda med utbudet av lekplatser och parklekar minskat, enligt SCB:s medborgarundersökning.`),
  );
  if (f.lanAntal >= 3 && f.lanRang === 1) ut.push(c("lan1-a", 3, `Ingen annan kommun ${iL(f.l)} fick ett så högt omdöme om lekplatserna i SCB:s medborgarundersökning ${Y}: ${V} tycker att utbudet av lekplatser och parklekar är bra.`),
    c("lan1-b", 3, `${K} toppar ${f.l.namn} i SCB:s medborgarundersökning ${Y}, där ${V} är nöjda med utbudet av lekplatser och parklekar.`));
  if (f.lanAntal >= 3 && f.lanRang === f.lanAntal) ut.push(c("lansist-a", 3, `I SCB:s medborgarundersökning ${Y} hamnade ${K} lägst ${iL(f.l)} om lekplatser: ${V} är nöjda med utbudet av lekplatser och parklekar, mot ${f.lanBast.v.toFixed(1).replace(".", ",")} procent i ${f.lanBast.k.namn}.`),
    c("lansist-b", 3, `${V} nöjda med utbudet av lekplatser och parklekar räckte ${Y} bara till sista plats bland de ${f.lanAntal} kommunerna ${iL(f.l)} som deltog i SCB:s medborgarundersökning.`));
  if (L && f.lanAntal >= 3 && f.lanRang > 1 && f.lanRang < f.lanAntal) ut.push(
    c("lan-a", 1, `${V} av de svarande i ${K} tyckte ${Y} att utbudet av lekplatser och parklekar är bra, plats ${f.lanRang} av ${f.lanAntal} ${iL(f.l)} (länet ${L}).`),
    c("lan-b", 1, `I SCB:s medborgarundersökning ${Y} hamnar ${K} på plats ${f.lanRang} av ${f.lanAntal} ${iL(f.l)} när det gäller lekplatser, med ${V} nöjda mot ${L} i länet som helhet.`),
  );
  return ut;
}

function barnKand(k) {
  const f = barnFakta(k);
  if (!f || !f.riket) return [];
  const K = k.namn, P = Math.round(f.per), R = Math.round(f.riket), B = f.barn.toLocaleString("sv-SE"), n = f.n, c = (typ, vikt, text) => ({ typ, vikt, text });
  const kv = f.per / f.riket;
  const ut = [
    c("bas-a", 0, `I ${K} bor ${B} barn i åldern 0–12 år (SCB ${f.ar}), och med ${n} lekplatser i vår lista blir det ${P} barn per lekplats; i riket är det ${R}.`),
    c("bas-b", 0, `${P} barn i åldern 0–12 år går på varje lekplats i ${K}, räknat på ${B} barn enligt SCB och ${n} lekplatser i vår lista (riket ${R}).`),
    c("bas-c", 0, `Delar man kommunens ${B} barn i åldern 0–12 år på de ${n} lekplatserna i listan blir det ${P} per lekplats i ${K}, mot ${R} i hela landet.`),
  ];
  if (kv <= 0.7) ut.push(
    c("fa-a", 2, `Få barn delar på varje lekplats i ${K}: ${P} barn i åldern 0–12 år per lekplats, mot ${R} i riket (${B} barn och ${n} lekplatser).`),
    c("fa-b", 2, `Med ${n} lekplatser på ${B} barn i åldern 0–12 år har ${K} gott om lekplatser räknat per barn, ${P} mot ${R} i landet.`),
    c("fa-c", 1, `Räknat per barn är utbudet stort i ${K}: en lekplats på ${P} barn i åldern 0–12 år, där riket har en på ${R}.`),
  );
  if (kv >= 1.5) ut.push(
    c("mang-a", 2, `Många barn delar på varje lekplats i listan för ${K}: ${P} barn i åldern 0–12 år per lekplats, mot ${R} i riket (${B} barn och ${n} lekplatser).`),
    c("mang-b", 2, `${B} barn i åldern 0–12 år och ${n} lekplatser i vår lista ger ${P} barn per lekplats i ${K}, långt fler än rikets ${R}.`),
    c("mang-c", 1, `Räknat per barn är det glest med registrerade lekplatser i ${K}: en lekplats på ${P} barn i åldern 0–12 år, där riket har en på ${R}.`),
  );
  if (kv > 0.7 && kv < 1.5) ut.push(
    c("mitt-a", 1, `${K} har ${P} barn i åldern 0–12 år per lekplats i listan, nära rikets ${R} (${B} barn, ${n} lekplatser).`),
    c("mitt-b", 1, `En lekplats på ${P} barn i åldern 0–12 år: så ser det ut i ${K}, med ${B} barn och ${n} lekplatser i vår lista (riket ${R}).`),
  );
  if (f.lanAntal >= 3 && f.lanRang === 1) ut.push(c("lan1", 3, `Inget annat ställe ${iL(f.l)} har så få barn per lekplats som ${K}: ${P} barn i åldern 0–12 år per lekplats (riket ${R}).`));
  if (f.lanAntal >= 3 && f.lanRang === f.lanAntal) ut.push(c("lansist", 3, `Flest barn per lekplats ${iL(f.l)} har ${K}, ${P} barn i åldern 0–12 år på varje lekplats i listan (riket ${R}).`));
  if (f.lanAntal >= 3 && f.lanRang > 1 && f.lanRang < f.lanAntal) ut.push(
    c("lan-a", 1, `Med ${P} barn i åldern 0–12 år per lekplats hamnar ${K} på plats ${f.lanRang} av ${f.lanAntal} ${iL(f.l)}, räknat från färst barn per lekplats (riket ${R}).`),
    c("lan-b", 1, `Plats ${f.lanRang} av ${f.lanAntal} ${iL(f.l)}: ${K} har ${P} barn i åldern 0–12 år per lekplats i listan, mot ${R} i hela landet.`),
  );
  return ut;
}

function desoKand(k) {
  const f = desoFakta(k);
  if (!f || !f.barnTot) return [];
  const K = k.namn, a = Math.round((100 * f.barnUtan) / f.barnTot), c = (typ, vikt, text) => ({ typ, vikt, text });
  const ut = [];
  if (f.utan === 0) ut.push(
    c("alla-a", 3, `Alla ${f.antal} DeSO-områden i ${K} har minst en lekplats i vår lista.`),
    c("alla-b", 3, `I varje av kommunens ${f.antal} statistikområden (DeSO) finns minst en lekplats i listan.`));
  else ut.push(
    c("utan-a", 1, `${f.utan} av ${f.antal} DeSO-områden i ${K} saknar lekplats i vår lista, och där bor ${a} procent av kommunens barn i åldern 0–14 år.`),
    c("utan-b", 1, `I ${f.utan} av kommunens ${f.antal} statistikområden (DeSO) finns ingen lekplats i listan; ${f.barnUtan.toLocaleString("sv-SE")} barn i åldern 0–14 år bor där.`),
    c("utan-c", 1, `${a} procent av barnen i åldern 0–14 år i ${K} bor i ett DeSO-område utan någon lekplats i vår lista (${f.utan} av ${f.antal} områden).`),
    c("utan-d", 1, `Räknat på SCB:s statistikområden (DeSO) bor ${f.barnUtan.toLocaleString("sv-SE")} av kommunens ${f.barnTot.toLocaleString("sv-SE")} barn i åldern 0–14 år där listan inte har någon lekplats.`),
    a >= 40 && c("utan-e", 2, `Många barn i ${K} bor i områden där listan saknar lekplats: ${a} procent av barnen i åldern 0–14 år, i ${f.utan} av ${f.antal} DeSO-områden.`),
    c("utan-g", 1, `Av de ${f.antal} DeSO-områdena i ${K} har ${f.antal - f.utan} minst en lekplats i listan; i övriga ${f.utan} bor ${f.barnUtan.toLocaleString("sv-SE")} barn i åldern 0–14 år.`),
    c("utan-h", 1, `SCB delar ${K} i ${f.antal} statistikområden, och i ${f.utan} av dem har vår lista ingen lekplats, där ${a} procent av barnen i åldern 0–14 år bor.`),
    f.storstUtan && c("utan-i", 1, `Störst barngrupp utan lekplats i listan finns i DeSO ${f.storstUtan.d}, ${f.storstUtan.barn.toLocaleString("sv-SE")} barn i åldern 0–14 år; totalt saknar ${f.utan} av ${f.antal} områden i ${K} lekplats.`),
    f.flestPer && c("utan-j", 1, `Flest barn per lekplats har DeSO ${f.flestPer.d}, ${Math.round(f.flestPer.per)} barn i åldern 0–14 år per lekplats, och ${f.utan} av kommunens ${f.antal} områden saknar lekplats i listan.`),
    f.farstPer && c("utan-k", 1, `I DeSO ${f.farstPer.d} går det bara ${Math.round(f.farstPer.per)} barn på varje lekplats, medan ${f.utan} av de ${f.antal} områdena i ${K} saknar lekplats i listan.`),
    a <= 10 && c("utan-f", 2, `Nästan alla barn i ${K} bor i ett DeSO-område med minst en lekplats i listan; bara ${a} procent bor i de ${f.utan} områden som saknar.`),
  );
  return ut.filter(Boolean);
}

function badKand(k) {
  const f = badFakta(k);
  if (!f.geo) return [];
  const K = k.namn, c = (typ, vikt, text) => ({ typ, vikt, text });
  if (!f.antal) return [c("ingen-a", 0, `Ingen av lekplatserna i ${K} ligger inom 500 meter från en badplats i Havs- och vattenmyndighetens register.`),
    c("ingen-b", 0, `Havs- och vattenmyndigheten har ingen badplats inom 500 meter från någon av lekplatserna i ${K}.`),
    c("ingen-c", 0, `Inom 500 meter från lekplatserna i ${K} finns ingen badplats i Havs- och vattenmyndighetens register.`),
    c("ingen-d", 0, `Lekplats och badplats på samma ställe är inget ${K} har: ingen av lekplatserna ligger 500 meter eller närmare en registrerad badplats.`),
    c("ingen-e", 0, `I ${K} ligger ingen lekplats i listan inom 500 meter från en badplats som Havs- och vattenmyndigheten registrerar.`),
    c("ingen-f", 0, `Den som vill kombinera bad och lek i ${K} får räkna med en bit mellan: ingen lekplats ligger inom 500 meter från en registrerad badplats.`),
    c("ingen-g", 0, `Havs- och vattenmyndighetens badplatser i ${K} ligger alla mer än 500 meter från närmaste lekplats i listan.`),
    c("ingen-h", 0, `Ingen registrerad badplats i ${K} har en lekplats inom 500 meter, enligt Havs- och vattenmyndighetens register och vår lista.`)];
  const x = f.rader[0], N = x.e.namn, B = x.n.q.namn, m = meter(x.n.km);
  return [
    c("bas-a", 1, `${f.antal} av ${f.geo} lekplatser i ${K} ligger inom 500 meter från en badplats i Havs- och vattenmyndighetens register; närmast är ${N}, ${m} från ${B}.`),
    c("bas-b", 1, `Närmast vatten ligger ${N}, ${m} från ${B}; totalt har ${f.antal} lekplatser i ${K} en badplats inom 500 meter.`),
    c("bas-c", 1, `Bad och lek nära varandra finns på ${f.antal} ställen i ${K}, där en lekplats ligger högst 500 meter från en badplats; tätast är ${N} och ${B}, ${m} isär.`),
    c("bas-d", 1, `${B} har ${N} bara ${m} bort, och sammanlagt ${f.antal} lekplatser i ${K} ligger inom 500 meter från en badplats.`),
    c("bas-e", 1, `Inom 500 meter från en registrerad badplats ligger ${f.antal} av kommunens ${f.geo} lekplatser; ${N} är närmast, ${m} från ${B}.`),
    x.n.q.klass && c("klass-a", 2, `${B}, ${m} från ${N}, fick klassningen ${x.n.q.klass.toLowerCase()} ${x.n.q.klassAr}; ${f.antal} lekplatser i ${K} har en badplats inom 500 meter.`),
    f.antal >= 5 && c("manga", 2, `Hela ${f.antal} lekplatser i ${K} ligger inom 500 meter från en badplats, närmast ${N} vid ${B} (${m}).`),
    f.antal === 1 && c("en", 2, `Bara en lekplats i ${K} ligger inom 500 meter från en badplats: ${N}, ${m} från ${B}.`),
  ].filter(Boolean);
}

function resKand(k) {
  const f = resFakta(k);
  if (!f.rader.length) return [];
  const K = k.namn, x = f.rader[0], R = x.r.namn, N = x.n.e.namn, m = meter(x.n.km), n = f.rader.length, c = (typ, vikt, text) => ({ typ, vikt, text });
  return [
    c("bas-a", 1, `${n} naturreservat i ${K} har en namngiven lekplats inom 2 km från reservatets mitt; närmast är ${N}, ${m} från ${R}.`),
    c("bas-b", 1, `Närmast ett naturreservat ligger ${N}, ${m} från mitten av ${R}.`),
    c("bas-c", 1, `Lek och natur kan kombineras i ${K}: ${N} ligger ${m} från mitten av naturreservatet ${R}.`),
    c("bas-d", 1, `Från ${N} är det ${m} till mitten av ${R}, det naturreservat i ${K} som ligger närmast en namngiven lekplats.`),
    c("bas-e", 1, `${R} är det naturreservat i ${K} som har närmast till en lekplats: ${N}, ${m} från reservatets mitt.`),
    x.r.bildat && c("bildat", 2, `${R}, bildat ${x.r.bildat}, har ${N} ${m} från reservatets mitt.`),
    x.r.ha >= 100 && c("stort", 2, `${R} är ${Math.round(x.r.ha)} hektar stort, och ${N} ligger ${m} från reservatets mitt.`),
    n >= 4 && c("manga", 2, `Hela ${n} naturreservat i ${K} har en namngiven lekplats inom 2 km från reservatets mitt, närmast ${N} vid ${R} (${m}).`),
    c("bas-f", 1, `Naturreservatet ${R} och lekplatsen ${N} ligger ${m} från varandra, räknat från reservatets mitt.`),
  ].filter(Boolean);
}


// ---------- fler meningstyper med trösklar (2026-12-11) ----------
// Varje typ bär en egen jämförelse (rang i landet, rang i länet, förväntat antal, avståndsband …) och står bara där
// tröskeln är uppfylld. Så får kommunerna olika meningar efter vad som sticker ut, inte samma mening med nya ord.
const tal = (x) => x.toLocaleString("sv-SE");
const fjardedel = (r) => (r.rikR === 1 ? "forst" : r.rikSist ? "sist" : r.rikAndel <= 0.1 ? "topp" : r.rikAndel >= 0.9 ? "botten" : r.v > r.rikMed ? "over" : "under");
function barnExtra(k) {
  const f = barnFakta(k);
  if (!f || !f.riket) return [];
  const K = k.namn, P = Math.round(f.per), R = Math.round(f.riket), B = tal(f.barn), n = f.n, c = (typ, vikt, text) => ({ typ, vikt, text });
  const r = rang("barnPer", k, (x) => barnFakta(x)?.per ?? null);
  const ut = [];
  if (r) {
    const q = fjardedel(r), M = Math.round(r.rikMed);
    if (q === "forst") ut.push(c("x-rikforst", 3, `Ingen annan kommun i landet har så många barn per lekplats i listan som ${K}: ${P} barn i åldern 0–12 år på varje lekplats.`));
    if (q === "sist") ut.push(c("x-riksist", 3, `Färst barn per lekplats i hela landet har ${K}, där ${n} lekplatser i listan delas av ${B} barn i åldern 0–12 år.`));
    if (q === "topp") ut.push(c("x-riktopp", 2, `Bara ${r.rikR - 1} av landets ${r.rikN} kommuner har fler barn per lekplats i listan än ${K}, som har ${P}.`));
    if (q === "botten") ut.push(c("x-rikbotten", 2, `Bara ${r.rikN - r.rikR} av ${r.rikN} kommuner har färre barn per lekplats än ${K} (${P} barn i åldern 0–12 år).`));
    if (q === "over") ut.push(c("x-rikover", 1, `${K} hör till den halva av landets kommuner där fler än ${M} barn i åldern 0–12 år delar på varje lekplats i listan; här är det ${P}.`));
    if (q === "under") ut.push(c("x-rikunder", 1, `Med ${P} barn per lekplats ligger ${K} under mittvärdet för landets kommuner, ${M} barn i åldern 0–12 år per lekplats.`));
  }
  const E = Math.round(f.barn / f.riket);
  if (E >= n * 1.25 && E - n >= 3) ut.push(c("x-forvfler", 2, `Med rikets genomsnitt på ${R} barn per lekplats skulle ${K} ha ungefär ${E} lekplatser för sina ${B} barn i åldern 0–12 år; listan har ${n}.`));
  if (E <= n * 0.8 && n - E >= 3) ut.push(c("x-forvfarre", 2, `Listan har ${n} lekplatser i ${K}, fler än de ungefär ${E} som rikets ${R} barn per lekplats skulle ge för ${B} barn i åldern 0–12 år.`));
  if (f.lanPer && f.l) {
    const LP = Math.round(f.lanPer);
    if (f.per > f.lanPer * 1.15) ut.push(c("x-lanover", 1, `Länssnittet ${iL(f.l)} är ${LP} barn i åldern 0–12 år per lekplats, så i ${K} får fler barn dela på varje lekplats (${P}).`));
    if (f.per < f.lanPer * 0.85) ut.push(c("x-lanunder", 1, `${K} har färre barn per lekplats, ${P}, än ${f.l.namn} som helhet, där ${LP} barn i åldern 0–12 år går på varje lekplats i listan.`));
  }
  return ut;
}
function desoExtra(k) {
  const f = desoFakta(k);
  if (!f || !f.barnTot) return [];
  const K = k.namn, a = Math.round((100 * f.barnUtan) / f.barnTot), c = (typ, vikt, text) => ({ typ, vikt, text });
  const ut = [];
  const snitt = Math.round(f.barnTot / f.antal);
  ut.push(c("x-snitt", 1, `I genomsnitt bor ${snitt} barn i åldern 0–14 år i varje DeSO-område i ${K}, och ${f.medAntal} av de ${f.antal} områdena har minst en lekplats i listan.`));
  if (!f.utan) return ut;
  const r = rang("desoUtan", k, (x) => { const d = desoFakta(x); return d && d.barnTot ? d.barnUtan / d.barnTot : null; });
  if (r) {
    const q = fjardedel(r);
    if (q === "forst" || q === "topp") ut.push(c("x-riktopp", 3, `Få kommuner har en så stor andel barn i områden utan lekplats i listan som ${K}: ${a} procent, plats ${r.rikR} av ${r.rikN} räknat uppifrån.`));
    if (q === "sist" || q === "botten") ut.push(c("x-rikbotten", 2, `Bara ${a} procent av barnen i ${K} bor i ett DeSO-område utan lekplats i listan, bland de lägsta andelarna av landets ${r.rikN} kommuner.`));
    if (q === "over") ut.push(c("x-rikover", 1, `Andelen barn i åldern 0–14 år som bor i ett område utan lekplats i listan är ${a} procent i ${K}, mer än i hälften av landets kommuner.`));
    if (q === "under") ut.push(c("x-rikunder", 1, `${K} ligger under mittvärdet bland kommunerna när det gäller barn i områden utan lekplats i listan: ${a} procent av barnen i åldern 0–14 år.`));
    if (r.lanN >= 3 && r.lanR === 1) ut.push(c("x-lanforst", 3, `Ingen annan kommun ${iL(lanAv(k))} har så stor andel barn i DeSO-områden utan lekplats i listan som ${K}, ${a} procent.`));
    if (r.lanN >= 3 && r.lanSist) ut.push(c("x-lansist", 3, `Lägst andel barn i områden utan lekplats ${iL(lanAv(k))} har ${K}: ${a} procent av barnen i åldern 0–14 år, i ${f.utan} av ${f.antal} DeSO-områden.`));
  }
  if (f.farstPer?.nara && f.farstPer.lek >= 2) ut.push(c("x-farstnamn", 1, `Tätast med lekplatser i listan är DeSO ${f.farstPer.d}, där ${f.farstPer.lek} lekplatser delas av ${tal(f.farstPer.barn)} barn i åldern 0–14 år; där ligger bland annat ${f.farstPer.nara.e.namn}.`));
  const andelMed = f.medAntal / f.antal;
  if (andelMed > RIKET_DESO_MED + 0.1) ut.push(c("x-medover", 1, `${Math.round(andelMed * 100)} procent av DeSO-områdena i ${K} har minst en lekplats i listan, mot ${Math.round(RIKET_DESO_MED * 100)} procent av områdena i hela landet.`));
  if (andelMed < RIKET_DESO_MED - 0.1) ut.push(c("x-medunder", 1, `Bara ${Math.round(andelMed * 100)} procent av statistikområdena i ${K} har en lekplats i vår lista, där landet som helhet har ${Math.round(RIKET_DESO_MED * 100)} procent.`));
  if (f.storstUtan?.nara) ut.push(c("x-storstnara", 2, `I DeSO ${f.storstUtan.d}, där ${tal(f.storstUtan.barn)} barn i åldern 0–14 år bor utan lekplats i listan, är närmaste namngivna lekplats ${f.storstUtan.nara.e.namn}, ${meter(f.storstUtan.nara.km)} från områdets mitt.`));
  return ut;
}
function badExtra(k) {
  const f = badFakta(k);
  if (!f.geo) return [];
  const K = k.namn, c = (typ, vikt, text) => ({ typ, vikt, text });
  const ut = [];
  if (!f.antal) {
    const n3 = k.enheter.filter((e) => e.lat != null).map((e) => ({ e, n: badNara(e, 3) })).filter((x) => x.n).sort((a, b) => a.n.km - b.n.km)[0];
    if (!n3) ut.push(c("x-ingen3", 2, `Ingen av de ${f.geo} lekplatserna i ${K} har en registrerad badplats inom 3 km fågelvägen, enligt Havs- och vattenmyndighetens register.`));
    else if (n3.n.km < 1) ut.push(c("x-ingen1", 2, `Strax utanför 500 meter ligger ${n3.n.q.namn}, ${meter(n3.n.km)} från ${n3.e.namn}, den lekplats i ${K} som har närmast till en registrerad badplats.`));
    else if (n3.n.km < 2) ut.push(c("x-ingen2", 2, `Närmast en registrerad badplats kommer ${n3.e.namn} i ${K}, ${meter(n3.n.km)} från ${n3.n.q.namn}; ingen lekplats ligger inom 500 meter.`));
    else ut.push(c("x-ingen3b", 2, `Mellan lekplatserna och badplatserna i ${K} är det långt: kortast är ${meter(n3.n.km)}, från ${n3.e.namn} till ${n3.n.q.namn}.`));
    const egna = BR.bad.filter((b) => b.kommun === K);
    if (egna.length === 1) ut.push(c("x-ingenen", 1, `En registrerad badplats i ${K}, ${egna[0].namn}, ligger inom 3 km från någon lekplats i listan, men ingen inom 500 meter.`));
    else if (egna.length >= 2 && egna.length < 5) ut.push(c("x-ingenfa", 1, `${egna.length} badplatser i ${K} har en lekplats i listan inom 3 km, men avståndet är i alla fall över 500 meter.`));
    else if (egna.length >= 5) ut.push(c("x-ingenmanga", 1, `Hela ${egna.length} registrerade badplatser i ${K} ligger inom 3 km från en lekplats, men ingen av dem närmare än 500 meter.`));
    if (n3?.n.q.klass) ut.push(c("x-ingenklass", 1, `${n3.n.q.namn}, badplatsen närmast en lekplats i ${K} (${meter(n3.n.km)} från ${n3.e.namn}), fick klassningen ${n3.n.q.klass.toLowerCase()} ${n3.n.q.klassAr}.`));
    if (n3?.n.q.typ) ut.push(c(`x-ingentyp${n3.n.q.typ === "havsbad" ? "h" : "s"}`, 1, `Närmaste ${n3.n.q.typ === "havsbad" ? "havsbad" : "sjöbad"} från en lekplats i ${K} är ${n3.n.q.namn}, ${meter(n3.n.km)} från ${n3.e.namn}.`));
    return ut;
  }
  const A = Math.round((100 * f.antal) / f.geo);
  const r = rang("badAndel", k, (x) => { const b = badFakta(x); return b.geo ? b.antal / b.geo : null; });
  if (r) {
    const q = fjardedel(r);
    if (q === "forst" || q === "topp") ut.push(c("x-riktopp", 3, `Andelen lekplatser nära en badplats är ovanligt hög i ${K}: ${A} procent ligger inom 500 meter, plats ${r.rikR} av ${r.rikN} kommuner.`));
    if (q === "over") ut.push(c("x-rikover", 1, `${A} procent av lekplatserna i ${K} har en badplats inom 500 meter, mer än i hälften av landets kommuner.`));
    if (r.lanN >= 3 && r.lanR === 1) ut.push(c("x-lanforst", 3, `Ingen kommun ${iL(lanAv(k))} har så stor andel lekplatser nära en badplats som ${K}, ${A} procent inom 500 meter.`));
  }
  if (r && fjardedel(r) === "under") ut.push(c("x-rikunder", 1, `Bara ${A} procent av lekplatserna i ${K} ligger inom 500 meter från en badplats, färre än i hälften av landets kommuner med någon lekplats nära vatten.`));
  const q0 = f.rader[0].n.q;
  if (q0.typ) ut.push(c(`x-typ${q0.typ === "havsbad" ? "h" : "s"}`, 1, q0.typ === "havsbad" ? `Havet är nära: ${f.rader[0].e.namn} ligger ${meter(f.rader[0].n.km)} från havsbadet ${q0.namn}, och ${f.antal} lekplatser i ${K} har en badplats inom 500 meter.` : `Sjön ligger nära vid ${f.rader[0].e.namn}, ${meter(f.rader[0].n.km)} från sjöbadet ${q0.namn}; ${f.antal} lekplatser i ${K} har en badplats inom 500 meter.`));
  if (f.rader[1]) { const y = f.rader[1]; ut.push(c("x-par2", 1, `Näst närmast vatten i ${K} är ${y.e.namn}, ${meter(y.n.km)} från ${y.n.q.namn}; totalt ${f.antal} lekplatser har en badplats inom 500 meter.`)); }
  if (f.rader.length >= 3) ut.push(c("x-flera", 2, `${f.rader.length >= 10 ? "Minst tio" : f.rader.length} olika badplatser i ${K} har en lekplats inom 500 meter, bland dem ${f.rader.slice(0, 3).map((x) => x.n.q.namn).join(", ")}.`));
  return ut;
}
function resExtra(k) {
  const f = resFakta(k);
  if (!f.rader.length) return [];
  const K = k.namn, x = f.rader[0], c = (typ, vikt, text) => ({ typ, vikt, text });
  const ut = [];
  if (x.n.km < 0.3) ut.push(c("x-inne", 3, `${x.n.e.namn} ligger bara ${meter(x.n.km)} från mitten av naturreservatet ${x.r.namn}, närmast av alla lekplatser i ${K}.`));
  const aldst = f.rader.filter((y) => y.r.bildat).sort((a, b) => a.r.bildat - b.r.bildat)[0];
  if (aldst && f.rader.length >= 2) ut.push(c("x-aldst", 2, `Äldst av reservaten i ${K} med en lekplats inom 2 km är ${aldst.r.namn}, bildat ${aldst.r.bildat}; ${aldst.n.e.namn} ligger ${meter(aldst.n.km)} från mitten.`));
  if (f.antal >= 3) ut.push(c("x-andel", 1, `Av de ${f.antal} naturreservaten i ${K} har ${f.rader.length >= 10 ? "minst tio" : f.rader.length} en namngiven lekplats inom 2 km från reservatets mitt.`));
  const r = rang("resAntal", k, (y) => resFakta(y).rader.length || null);
  if (r && r.lanN >= 3 && r.lanR === 1) ut.push(c("x-lanforst", 3, `Flest naturreservat med en lekplats inom 2 km ${iL(lanAv(k))} har ${K}, ${f.rader.length >= 10 ? "minst tio" : f.rader.length} stycken.`));
  return ut;
}
const RIKET_DESO_MED = (() => { let m = 0, t = 0; for (const [, x] of Object.entries(DESO.deso)) { t++; if (x[3] > 0) m++; } return t ? m / t : 0; })();
const EXTRA = { barn: barnExtra, deso: desoExtra, bad: badExtra, res: resExtra };
let PLAN = null;
function plan() {
  if (PLAN) return PLAN;
  PLAN = {};
  for (const [namn, fn] of Object.entries({ kol: kolKand, barn: barnKand, deso: desoKand, bad: badKand, res: resKand }))
    PLAN[namn] = fordela(KAT.kommuner.map((k) => ({ id: k, nyckel: k.slug, fri: k.sammanslagen ? k.lanSlug : null, kand: [...fn(k), ...(EXTRA[namn] ? EXTRA[namn](k) : [])].filter((c) => !/(^|\D)1 lekplatser/.test(c.text)).map((c) => ({ ...c, typ: `${namn}-${c.typ}` })) })), { utelamna: true });
  return PLAN;
}
export const text3 = (fam, k) => plan()[fam].get(k)?.text ?? null;
export const plan3Over = () => Object.fromEntries(Object.entries(plan()).map(([k, p]) => [k, p.over.length]));

// ---------- lekplatssidor med visningar (DeSO-kopplade i scripts/omg3-data.mjs) ----------
const DESO_KOMMUN_PER = (kk) => { const l = DESO_KOMMUN.get(kk) ?? []; const b = l.reduce((s, x) => s + x.barn, 0), n = l.reduce((s, x) => s + x.lek, 0); return n ? b / n : null; };
export function enhet3(e) {
  const d = DESO.lek[e.id] ? DESO.deso[DESO.lek[e.id]] : null;
  const k = KAT.kommuner.find((x) => x.namn === e.kommun);
  return {
    deso: d ? { kod: DESO.lek[e.id], barn: d[1], folk: d[2], lek: d[3], per: d[3] ? d[1] / d[3] : null, kommunPer: DESO_KOMMUN_PER(d[0]) } : null,
    bad: badNara(e, 3), res: resNara(e, 2), k,
  };
}
function enhetKand(e) {
  const f = enhet3(e), N = e.namn, c = (typ, vikt, text) => ({ typ, vikt, text });
  const ut = { deso: [], bad: [], res: [] };
  if (f.deso && f.deso.per) {
    const d = f.deso, B = d.barn.toLocaleString("sv-SE"), P = Math.round(d.per), KP = d.kommunPer ? Math.round(d.kommunPer) : null;
    ut.deso.push(
      c("a", 1, `I statistikområdet (DeSO ${d.kod}) där ${N} ligger bor ${B} barn i åldern 0–14 år av ${d.folk.toLocaleString("sv-SE")} invånare, och listan har ${d.lek} ${d.lek === 1 ? "lekplats" : "lekplatser"} där.`),
      c("b", 1, `${B} barn i åldern 0–14 år bor i samma DeSO-område som ${N} (${d.kod}), som har ${d.lek} ${d.lek === 1 ? "lekplats" : "lekplatser"} i vår lista.`),
      c("c", 1, `Runt ${N}, i DeSO-området ${d.kod}, bor ${d.folk.toLocaleString("sv-SE")} personer, varav ${B} barn i åldern 0–14 år.`),
      KP && c("d", 2, `${P} barn i åldern 0–14 år per lekplats i området runt ${N} (DeSO ${d.kod}), mot ${KP} i ${e.kommun} som helhet.`),
      KP && d.per > KP * 1.5 && c("e", 3, `Området runt ${N} har fler barn per lekplats än ${e.kommun} i snitt: ${P} barn i åldern 0–14 år per lekplats i DeSO ${d.kod}, mot ${KP}.`),
      KP && d.per < KP * 0.67 && c("f", 3, `Det är gott om lekplatser runt ${N}: ${P} barn i åldern 0–14 år per lekplats i DeSO ${d.kod}, mot ${KP} i ${e.kommun}.`),
    );
  }
  if (f.bad) {
    const b = f.bad.q, m = meter(f.bad.km);
    ut.bad.push(
      c("a", 1, `Närmaste badplats i Havs- och vattenmyndighetens register är ${b.namn}, ${m} från ${N}.`),
      c("b", 1, `${b.namn} är närmaste registrerade badplats, ${m} bort.`),
      c("c", 1, `Vill ni bada efteråt ligger ${b.namn} ${m} från lekplatsen.`),
      b.klass && c("d", 2, `${b.namn}, ${m} bort, fick klassningen ${b.klass.toLowerCase()} ${b.klassAr}.`),
      f.bad.km <= 0.5 && c("e", 3, `Bara ${m} från ${N} ligger badplatsen ${b.namn}${b.typ ? ` (${b.typ})` : ""}.`),
    );
  }
  if (f.res) {
    const r = f.res.q, m = meter(f.res.km);
    ut.res.push(
      c("a", 1, `Mitten av naturreservatet ${r.namn} ligger ${m} från ${N}.`),
      c("b", 1, `Närmaste naturreservat är ${r.namn}, med mittpunkten ${m} bort.`),
      c("c", 1, `${r.namn}, ett naturreservat${r.bildat ? ` bildat ${r.bildat}` : ""}, har sin mitt ${m} från lekplatsen.`),
      r.ha >= 50 && c("d", 2, `Naturreservatet ${r.namn} på ${Math.round(r.ha)} hektar har sin mitt ${m} från ${N}.`),
    );
  }
  return ut;
}
let PLANE = null;
function planE() {
  if (PLANE) return PLANE;
  const enh = KAT.enheter.filter((e) => DESO.lek[e.id] && e.egenSida && !e.sammanslagen);
  const k = enh.map((e) => ({ e, k: enhetKand(e) }));
  PLANE = Object.fromEntries(["deso", "bad", "res"].map((f) => [f, fordela(k.map((x) => ({ id: x.e, nyckel: x.e.href, kand: x.k[f].filter(Boolean).map((c) => ({ ...c, typ: `e3${f}-${c.typ}` })) })), { utelamna: true })]));
  return PLANE;
}
export const enhetText3 = (fam, e) => planE()[fam].get(e)?.text ?? null;
export const harEnhet3 = (e) => !!DESO.lek[e.id];
