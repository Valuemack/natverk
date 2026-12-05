// All data för sajten: badplatserna från HaV-hämtningen (../api-data/data/badplatser.json) plus säsongsarkivet
// (data/provarkiv.json, se scripts/arkivera-prov.mjs). Säsonger, län och nyckeltal räknas fram här – sidorna
// visar bara det som finns i datan. En ny säsong (2027 …) syns automatiskt när hämtningen har fått provsvar.
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { slug } from "@natverk/core/katalog.js";

const hitta = (rel) => [resolve(process.cwd(), rel), resolve(process.cwd(), "sites/badstrander", rel)].find(existsSync);
const RA = hitta("../api-data/data/badplatser.json");
const ARKIV = hitta("data/provarkiv.json");
if (!RA) throw new Error("Hittar inte ../api-data/data/badplatser.json – kör npm run data i sites/badstrander.");
const ra = JSON.parse(readFileSync(RA, "utf8"));
const arkiv = ARKIV ? JSON.parse(readFileSync(ARKIV, "utf8")).badplatser : {};

export const HAMTAD = ra.reduce((m, e) => (e.uppdaterad > m ? e.uppdaterad : m), "");

// --- Klasser ------------------------------------------------------------------------------------------------------
export const KLASSER = [
  { kod: "utm", namn: "Utmärkt", ha: "Utmärkt kvalitet" },
  { kod: "bra", namn: "Bra", ha: "Bra kvalitet" },
  { kod: "tfs", namn: "Tillfredsställande", ha: "Tillfredställande kvalitet" },
  { kod: "dal", namn: "Dålig", ha: "Dålig kvalitet" },
  { kod: "ny", namn: "Ny badplats", ha: "Ny badplats" },
  { kod: "otp", namn: "För få prov", ha: "Otillräckligt provtagen" },
  { kod: "ejk", namn: "Ej klassad", ha: "Ej klassificerad" },
  { kod: "pag", namn: "Pågår", ha: "Klassificering pågår" },
];
const KLASS_AV = new Map(KLASSER.map((k) => [k.ha, k]));
export const klass = (ha) => KLASS_AV.get(ha) ?? { kod: "ejk", namn: ha ?? "–", ha };
const FASTSTALLD = new Set(["utm", "bra", "tfs", "dal"]);
export const BEDOMNING = { T: "Tjänligt", A: "Tjänligt med anmärkning", O: "Otjänligt", U: "Uppgift saknas" };

// --- Prov ---------------------------------------------------------------------------------------------------------
const BED = { "Tjänligt": "T", "Tjänligt m. Anm.": "A", "Otjänligt": "O" };
const varde = (v, op) => (v == null ? null : op ? `${op}${v}` : v);
const franApi = (p) => [p.datum, varde(p.ecoli, p.ecoli_operator), varde(p.enterokocker, p.enterokocker_operator),
  BED[p.bedomning] ?? "U", p.vattentemp ?? null, p.algblomning === "Blomning" ? "B" : p.algblomning === "Ingen blomning" ? "N" : null];
export const tal = (v) => (v == null ? null : typeof v === "number" ? v : Number(String(v).replace(/^[<>]/, "")));
const provObj = ([d, e, n, b, t, a]) => ({ d, ar: +d.slice(0, 4), man: +d.slice(5, 7), e, n, b, t, a });

const LAN_SLUG = (lan) => slug(lan);
const TYP = { havsbad: "Havsbad", "sjöbad": "Sjöbad", "älvbad": "Bad i vattendrag", deltabad: "Bad i delta" };

export const BADPLATSER = ra.filter((e) => e.lan && e.lat != null).map((e) => {
  const x = e.extra ?? {};
  const rader = new Map();
  for (const r of arkiv[e.id]?.p ?? []) rader.set(`${r[0]}|${r[1]}|${r[2]}`, r);
  for (const p of x.senaste_prov ?? []) if (p.datum) { const r = franApi(p); rader.set(`${r[0]}|${r[1]}|${r[2]}`, r); }
  const prov = [...rader.values()].map(provObj).sort((a, b) => b.d.localeCompare(a.d));
  const k = { ...(arkiv[e.id]?.k ?? {}) };
  for (const c of x.klassificeringar ?? []) if (c.ar && c.klass) k[c.ar] = c.klass;
  const klassAr = Object.keys(k).map(Number).sort((a, b) => b - a);
  const fast = klassAr.find((a) => FASTSTALLD.has(klass(k[a]).kod));
  const senast = klassAr.find((a) => klass(k[a]).kod !== "pag");
  return {
    id: e.id, namn: e.namn, kommun: e.kommun, kommunSlug: slug(e.kommun), lan: e.lan, lanSlug: LAN_SLUG(e.lan),
    lat: e.lat, lon: e.lon, typ: TYP[e.typ] ?? "Badplats", eu: !!x.eu_badplats, webb: e.webb,
    prov, klass: k, klassAr,
    senasteKlass: senast != null ? { ar: senast, ...klass(k[senast]) } : null,
    fastKlass: fast != null ? { ar: fast, ...klass(k[fast]) } : null,
    sasong: x.badsasong ?? null,
    risk: x.blomningsrisk ?? null,
    avradan: (x.avradan ?? []).filter((a) => !a.till || a.till >= HAMTAD),
    fororeningar: (x.fororeningskallor ?? []).filter((s) => s && !s.startsWith("{")).length,
  };
});

// --- Säsonger -----------------------------------------------------------------------------------------------------
export const SASONGER = [...new Set(BADPLATSER.flatMap((b) => b.prov.map((p) => p.ar)))].sort((a, b) => b - a);
export const SENASTE = SASONGER[0];
export const KLASS_AR = [...new Set(BADPLATSER.flatMap((b) => b.klassAr))].sort((a, b) => b - a);
/** Senaste år med fastställda klassningar (inte bara "pågår"). */
export const KLASS_SENAST = KLASS_AR.find((a) => BADPLATSER.some((b) => FASTSTALLD.has(klass(b.klass[a]).kod)));

/** Prov som räknas till en säsong: maj–september. Enstaka prov utanför (vinterprov o.d.) finns kvar i badplatsens provlista. */
export const iSasong = (p, ar) => p.ar === ar && p.man >= 5 && p.man <= 9;

/** Nyckeltal för en säsong över en mängd badplatser. */
export function sasongStat(bp, ar) {
  const s = { ar, prov: 0, badplatser: 0, T: 0, A: 0, O: 0, U: 0, blomning: 0, forst: null, sist: null, varmast: null,
    otjanliga: [], manad: {}, temp: [], medTemp: null, euProvade: 0 };
  for (const b of bp) {
    const p = b.prov.filter((x) => iSasong(x, ar));
    if (!p.length) continue;
    s.badplatser++;
    if (b.eu) s.euProvade++;
    for (const x of p) {
      s.prov++; s[x.b]++;
      if (x.a === "B") s.blomning++;
      if (!s.forst || x.d < s.forst) s.forst = x.d;
      if (!s.sist || x.d > s.sist) s.sist = x.d;
      s.manad[x.man] = (s.manad[x.man] ?? 0) + 1;
      if (x.t != null && x.t > -2 && x.t < 35) {
        s.temp.push(x.t);
        if (!s.varmast || x.t > s.varmast.p.t) s.varmast = { b, p: x };
      }
      if (x.b === "O") s.otjanliga.push({ b, p: x });
    }
  }
  s.otjanliga.sort((a, b) => a.p.d.localeCompare(b.p.d) || a.b.namn.localeCompare(b.b.namn, "sv"));
  if (s.temp.length) s.medTemp = s.temp.reduce((a, b) => a + b, 0) / s.temp.length;
  return s;
}

/** Antal badplatser per klass ett visst år. */
export function klassStat(bp, ar) {
  const m = Object.fromEntries(KLASSER.map((k) => [k.kod, 0]));
  let n = 0;
  for (const b of bp) { const h = b.klass[ar]; if (h) { m[klass(h).kod]++; n++; } }
  return { ...m, n };
}

// --- Län och kommuner ---------------------------------------------------------------------------------------------
const ankare = (lista) => {
  const anv = new Set();
  for (const b of lista) {
    let a = slug(b.namn) || "badplats";
    if (anv.has(a)) a = `${a}-${b.kommunSlug}`;
    let i = 2; const bas = a;
    while (anv.has(a)) a = `${bas}-${i++}`;
    anv.add(a); b.ankare = a;
  }
};
const perNamn = (a, b) => a.namn.localeCompare(b.namn, "sv");
export const LAN = [...new Set(BADPLATSER.map((b) => b.lan))].sort((a, b) => a.localeCompare(b, "sv")).map((namn) => {
  const bp = BADPLATSER.filter((b) => b.lan === namn).sort(perNamn);
  ankare(bp);
  const s = LAN_SLUG(namn);
  for (const b of bp) b.href = `/${s}/#${b.ankare}`;
  const kommuner = [...new Set(bp.map((b) => b.kommun))].sort((a, b) => a.localeCompare(b, "sv"))
    .map((k) => ({ namn: k, slug: slug(k), badplatser: bp.filter((b) => b.kommun === k) }));
  return { namn, slug: s, href: `/${s}/`, kortnamn: namn.replace(/s? län$/, "").replace(/ län$/, ""), badplatser: bp, kommuner };
});
export const lanAv = (slugen) => LAN.find((l) => l.slug === slugen);

// --- Formatering --------------------------------------------------------------------------------------------------
const MAN = ["jan", "feb", "mars", "april", "maj", "juni", "juli", "aug", "sep", "okt", "nov", "dec"];
export const MANAD_LANG = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];
export const datum = (iso, ar = true) => {
  if (!iso) return "–";
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MAN[m - 1]}${ar ? ` ${y}` : ""}`;
};
export const siffra = (n) => (n == null ? "–" : String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " "));
export const decimal = (n, d = 1) => (n == null ? "–" : n.toFixed(d).replace(".", ","));
export const andel = (a, b) => (b ? `${Math.round((a / b) * 100)} %` : "–");
export const bakterier = (v) => (v == null ? "–" : String(v).replace(/\B(?=(\d{3})+(?!\d))/g, " "));
