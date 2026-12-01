// Bygger brevlådedatan i src/content/brevsidor/data/brevlador/<kommunkod>.json och räknar om kommuner.json,
// lan.json, meta.json och public/data/brevlador-min.json.
//
//   python scripts/lista-till-json.py   (en gång, när en ny lista kommer)
//   node scripts/sla-ihop-tider.mjs     (kan köras om hur många gånger som helst)
//
// Källor, i den här ordningen:
// 1. PostNords brevlådelista (kalldata/brevlador-2026-01-08.json, utlämnad 2026-01-08) är facit: varje låda i
//    listan blir en låda på sajten och inga andra. Listan ger lådnummer, postnummer, kommun, vardagstid och om
//    lådan är strategisk (töms varje vardag).
// 2. brevlådor.nu (cachen från scripts/hamta-tider.mjs, med tillstånd) ger läge, gatuadress, ort och
//    tömningsdagar för samma lådnummer, och en nyare vardagstid när den finns.
// Tömningsdagar (fältet varannan): null = varje vardag, "X"/"Y" = varannan vardag, "1"–"5" = två fasta dagar i
// veckan, "U" = bara på utdelningsdagar men okänt vilka (se tid.ts).
// Ingen text från brevlådor.nu kopieras, bara fakta.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { KOMMUNER, LAN, ortAv, fixaVersaler } from "../../../../postabrev-brev/data-pipeline/geo.mjs";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CACHE = path.join(ROT, ".cache/brevladornu");
const LISTA = path.join(ROT, "kalldata/brevlador-2026-01-08.json");
const DATA = path.join(ROT, "src/content/brevsidor/data");
const LADOR = path.join(DATA, "brevlador");
const KALLA = "brevladornu";

const lasJ = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const skrivJ = (f, j, snygg = false) => fs.writeFileSync(f, JSON.stringify(j, null, snygg ? 1 : 0) + "\n");
const avstand = (a, b) => {
  const r = Math.PI / 180, x = (b.lon - a.lon) * r * Math.cos(((a.lat + b.lat) / 2) * r), y = (b.lat - a.lat) * r;
  return Math.sqrt(x * x + y * y) * 6371000;
};
const gata = (s) => (s || "").toLowerCase().replace(/\s+/g, " ").trim();
const hhmm = (n) => (n ? `${String(Math.floor(n / 100)).padStart(2, "0")}:${String(n % 100).padStart(2, "0")}` : null);
const postnr = (z) => { const s = String(z || "").replace(/\D/g, ""); return s.length === 5 ? `${s.slice(0, 3)} ${s.slice(3)}` : null; };
const sv = (a, b) => (a == null ? (b == null ? 0 : 1) : b == null ? -1 : a.localeCompare(b, "sv"));

// ------------------------------------------------------------ 1. brevlådor.nu
const bn = new Map();
for (const f of fs.readdirSync(CACHE)) {
  if (!f.endsWith(".json")) continue;
  for (const m of lasJ(path.join(CACHE, f))) {
    if (!m.pnid || (m.country && m.country !== "SE")) continue;
    const t = bn.get(m.pnid);
    if (!t || (!t.pickup_schedule && m.pickup_schedule)) bn.set(m.pnid, m);
  }
}
// Listans ortnamn har trasiga å/ä/ö ("GR�DD�"). De lagas mot ortnamnen hos brevlådor.nu.
const ortRatt = new Map();
for (const m of bn.values()) if (m.city) ortRatt.set(m.city.trim().toUpperCase(), m.city.trim());
const ortMonster = new Map();
function lagaOrt(trasig) {
  if (!trasig) return null;
  const s = String(trasig).trim().toUpperCase();
  if (ortRatt.has(s)) return ortRatt.get(s);
  if (!s.includes("�")) return fixaVersaler(s.toLowerCase());
  if (!ortMonster.has(s)) {
    const re = new RegExp("^" + s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/�/g, "[ÅÄÖÉÜ]") + "$");
    const traff = [...ortRatt.keys()].filter((k) => re.test(k));
    ortMonster.set(s, traff.length === 1 ? ortRatt.get(traff[0]) : null);
  }
  return ortMonster.get(s);
}

// ------------------------------------------------------------ 2. PostNords lista
const kommunAv = Object.fromEntries(KOMMUNER.map((k) => [k.kod, k]));
const stat = { lista: 0, utanLage: 0, tidFranBn: 0, tidFranLista: 0, utanTid: 0, ortFranLista: 0, ortFranGeo: 0, schema: {} };
const perKommun = new Map(KOMMUNER.map((k) => [k.kod, []]));
const listLador = [];
for (const r of lasJ(LISTA)) {
  stat.lista++;
  const m = bn.get(r.BlomId);
  const k = kommunAv[String(r.kommunkod).padStart(4, "0")];
  if (!k) throw new Error("Okänd kommunkod " + r.kommunkod);
  const lat = m ? +m.lat : NaN, lon = m ? +m.lon : NaN;
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) { stat.utanLage++; continue; }
  let dag = null;
  try { dag = m.pickup_schedule ? JSON.parse(m.pickup_schedule).distribution_day : null; } catch {}
  if (!/^(S|X|Y|[1-5])$/.test(dag ?? "")) dag = r.Strategisk === "JA" ? "S" : "U";
  stat.schema[dag] = (stat.schema[dag] || 0) + 1;
  const listTid = r.Vardagstid ? String(r.Vardagstid).slice(0, 5) : null;
  const bnTid = hhmm(+m.pickup);
  if (bnTid) stat.tidFranBn++; else if (listTid) stat.tidFranLista++; else stat.utanTid++;
  let ort = m.city ? m.city.trim() : null;
  if (!ort) { ort = lagaOrt(r.Cityname); if (ort) stat.ortFranLista++; }
  if (!ort) { ort = ortAv({}, lat, lon); stat.ortFranGeo++; }
  const b = {
    id: `pn-${r.BlomId}`, lat: +lat.toFixed(6), lon: +lon.toFixed(6),
    adress: m.adress ? fixaVersaler(m.adress.trim()) : null, plats: null,
    postnummer: postnr(r.Postalcode) ?? postnr(m.zip), ort,
    kommun: k.namn, kommunkod: k.kod, lan: k.lan, operator: "PostNord",
    tomning: { vardag: bnTid ?? listTid, lordag: null, sondag: null, ra: null }, tomningRa: null, kontrollerad: null,
    kalla: KALLA, pnid: r.BlomId, daglig: r.Strategisk === "JA", varannan: dag === "S" ? null : dag,
    tidKalla: bnTid ? KALLA : "postnord-lista",
    tidDatum: bnTid ? ((m.last_verified_at || m.content_changed_at || "").slice(0, 10) || null) : "2026-01-08",
  };
  perKommun.get(k.kod).push(b);
  listLador.push(b);
}

// OpenStreetMap används inte längre för brevlådorna (ägarens beslut 2026-11-30: PostNord är enda källan på sajten).

// ------------------------------------------------------------ 4. skriv
for (const f of fs.readdirSync(LADOR)) fs.unlinkSync(path.join(LADOR, f));
const harTid = (b) => !!(b.tomning.vardag || b.tomning.lordag || b.tomning.sondag);
const senaste = (v) => (v ? v.split(",").sort().pop() : null);
const vanligaste = (v) => {
  const c = new Map();
  for (const x of v) if (x) c.set(x, (c.get(x) || 0) + 1);
  return [...c.entries()].sort((a, b) => b[1] - a[1] || b[0].localeCompare(a[0]))[0]?.[0] ?? null;
};
const allaLador = [];
for (const [kod, lista] of perKommun) {
  lista.sort((a, b) => sv(a.ort, b.ort) || sv(a.adress ?? a.plats, b.adress ?? b.plats) || a.id.localeCompare(b.id));
  skrivJ(path.join(LADOR, `${kod}.json`), lista);
  allaLador.push(...lista);
}

const gamlaKommuner = new Map(lasJ(path.join(DATA, "kommuner.json")).map((k) => [k.kommunkod, k]));
const kommuner = [...gamlaKommuner.values()].map((g) => {
  const lador = perKommun.get(g.kommunkod) ?? [];
  const vardag = lador.map((b) => b.tomning.vardag).filter(Boolean);
  const orter = Object.entries(Object.groupBy(lador.filter((b) => b.ort), (b) => b.ort))
    .map(([namn, a]) => ({ namn, antal: a.length })).sort((a, b) => b.antal - a.antal || a.namn.localeCompare(b.namn, "sv")).slice(0, 15);
  const medTid = lador.filter(harTid).length;
  return {
    ...g, antalBrevlador: lador.length, medTid, dagliga: lador.filter((b) => b.daglig).length,
    postnummer: new Set(lador.map((b) => b.postnummer).filter(Boolean)).size,
    senasteTomning: vardag.length ? vardag.map(senaste).sort().pop() : null,
    vanligasteTid: vanligaste(vardag), orter,
    indexera: lador.length >= 5 && medTid >= 3,
  };
});
skrivJ(path.join(DATA, "kommuner.json"), kommuner, true);

const lan = lasJ(path.join(DATA, "lan.json")).map((l) => {
  const ks = kommuner.filter((k) => l.kommuner.includes(k.kommunkod));
  return { ...l, antalBrevlador: ks.reduce((s, k) => s + k.antalBrevlador, 0), medTid: ks.reduce((s, k) => s + k.medTid, 0) };
});
skrivJ(path.join(DATA, "lan.json"), lan, true);

const meta = lasJ(path.join(DATA, "meta.json"));
const bnDatum = listLador.filter((b) => b.tidKalla === KALLA).map((b) => b.tidDatum).filter(Boolean).sort().at(-1) ?? null;
meta.antalBrevlador = allaLador.length;
meta.medTid = allaLador.filter(harTid).length;
meta.dagliga = allaLador.filter((b) => b.daglig).length;
meta.brevladornuTid = bnDatum;
meta.listDatum = "2026-01-08";
meta.kallor = ["PostNords brevlådelista: alla lådor, postnummer, tömningstider och vilka lådor som töms varje vardag"];
skrivJ(path.join(DATA, "meta.json"), meta, true);

// Kompakt fil för öarna: [id, lat, lon, adress|plats, ort, kommunSlug, vardag, lordag, varannan, daglig]
const r5 = (x) => Math.round(x * 1e5) / 1e5;
const slugAv = Object.fromEntries(KOMMUNER.map((k) => [k.kod, k.slug]));
const minFil = path.join(ROT, "public/data/brevlador-min.json");
skrivJ(minFil, [...allaLador].sort((a, b) => a.kommunkod.localeCompare(b.kommunkod)).map((b) => [
  b.id, r5(b.lat), r5(b.lon), [b.adress, b.plats].filter(Boolean).join(", ") || null, b.ort, slugAv[b.kommunkod], b.tomning.vardag, b.tomning.lordag, b.varannan ?? null, b.daglig ? 1 : 0,
]));

console.log(JSON.stringify(stat, null, 1));
console.log(`Totalt ${allaLador.length} lådor, ${meta.medTid} med tid, ${meta.dagliga} töms varje vardag. Kommuner med grundregeln (5 lådor, 3 med tid): ${kommuner.filter((k) => k.indexera).length} av ${kommuner.length}. Län: ${LAN.length}.`);
