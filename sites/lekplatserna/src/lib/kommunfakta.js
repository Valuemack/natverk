// Fakta per kommun som kommunsidan bygger sin text på. Allt räknas ur sajtens egen data:
// lekplatser (kommunernas öppna data + OSM), parkeringar (samma underlag som parkeringar.nu), lekland (OSM)
// och folkmängd (SCB). Räknas en gång per bygge och cachas.
import { KAT, PARKERINGAR, LEKLAND, UTRUSTNING, utrustning, underlag } from "../site.js";
import { avstandKm, grannkommuner } from "@natverk/core/katalog.js";

const E = KAT.enheter.filter((e) => e.lat != null);
const MED_REDSKAP = KAT.enheter.filter((e) => utrustning(e).length);
const andelRiket = Object.fromEntries(Object.keys(UTRUSTNING).map((u) => [u, MED_REDSKAP.filter((e) => e.extra?.utrustning?.includes(u)).length / (MED_REDSKAP.length || 1)]));

// Rutnät (~1 km) för snabba närmaste-sökningar.
const ruta = (lat, lon) => `${Math.floor(lat * 90)}:${Math.floor(lon * 45)}`;
function grid(punkter) {
  const g = new Map();
  for (const p of punkter) { const r = ruta(p.lat, p.lon); if (!g.has(r)) g.set(r, []); g.get(r).push(p); }
  return g;
}
function narmast(g, p, maxRing = 6, utom = null) {
  const [a, b] = ruta(p.lat, p.lon).split(":").map(Number);
  let best = null;
  for (let ring = 0; ring <= maxRing; ring++) {
    for (let i = a - ring; i <= a + ring; i++) for (let j = b - ring; j <= b + ring; j++) {
      if (Math.max(Math.abs(i - a), Math.abs(j - b)) !== ring) continue;
      for (const q of g.get(`${i}:${j}`) ?? []) {
        if (q === utom) continue;
        const d = avstandKm(p, q);
        if (!best || d < best.km) best = { p: q, km: d };
      }
    }
    if (best && best.km < ring / 90 * 111) break;
  }
  return best;
}
const LEK = grid(E);
const PARK = grid(PARKERINGAR);

const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };
const per10k = (k) => (k.folk ? (10000 * k.enheter.length) / k.folk : null);
const RANG = KAT.kommuner.filter((k) => k.folk).sort((a, b) => per10k(b) - per10k(a));
const RIKET_PER10K = (10000 * KAT.enheter.length) / RANG.reduce((s, k) => s + k.folk, 0);

// Närmaste-avstånd per lekplats räknas en gång för hela landet.
const NN = new Map(E.map((e) => [e, narmast(LEK, e, 12, e)]));
const RIKET_NN_MEDIAN = median([...NN.values()].filter(Boolean).map((x) => x.km));

// Utflyktslekplatser: tema/natur eller ovanliga redskap, för tips om mål strax utanför kommunen.
const SARSKILT = ["linbana", "vattenlek", "studsmatta", "klättervägg", "hinderbana", "skatepark", "kompisgunga"];
const UTFLYKT = E.filter((e) => e.typ !== "lekplats" || e.extra?.tema || SARSKILT.some((u) => e.extra?.utrustning?.includes(u)));

const cache = new Map();
export function kommunFakta(k) {
  if (cache.has(k)) return cache.get(k);
  const alla = k.enheter, n = alla.length;
  const lan = KAT.lan.find((l) => l.slug === k.lanSlug);
  const lanRang = RANG.filter((x) => x.lanSlug === k.lanSlug);
  const geo = alla.filter((e) => e.lat != null);
  const nn = geo.map((e) => ({ e, ...NN.get(e) })).filter((x) => x.km != null);
  const nnMedian = median(nn.map((x) => x.km));
  const ensam = [...nn].filter((x) => x.e.extra?.namngiven !== false).sort((a, b) => b.km - a.km)[0] ?? null;
  const tatPar = [...nn].filter((x) => x.p.kommun === k.namn && x.e.extra?.namngiven !== false && x.p.extra?.namngiven !== false).sort((a, b) => a.km - b.km)[0] ?? null;
  const inom300 = nn.filter((x) => x.km <= 0.3).length;
  const park = geo.map((e) => narmast(PARK, e, 2)).filter((x) => x && x.km <= 0.3);
  const parkGratis = park.filter((x) => x.p.gratis).length;
  const ytor = {}; for (const e of alla) { const u = underlag(e.extra?.underlag ?? e.extra?.surface); if (u) for (const d of u.toLowerCase().split(", ")) ytor[d] = (ytor[d] ?? 0) + 1; }
  const ytKanda = alla.filter((e) => underlag(e.extra?.underlag ?? e.extra?.surface)).length;
  const ljusJa = alla.filter((e) => e.extra?.belysning === true || e.extra?.lit === true).length;
  const ljusNej = alla.filter((e) => (e.extra?.belysning === false || e.extra?.lit === false) && !(e.extra?.belysning === true || e.extra?.lit === true)).length;
  const stangsel = alla.filter((e) => e.extra?.fenced === true || e.extra?.inhagnad === true).length;
  const tg = { a: 0, d: 0, e: 0 }; for (const e of alla) { const t = e.extra?.tillganglighet; if (t === "tillgänglighetsanpassad") tg.a++; else if (t === "delvis tillgänglighetsanpassad") tg.d++; else if (t === "ej tillgänglighetsanpassad") tg.e++; }
  const rull = { ja: alla.filter((e) => e.extra?.wheelchair === "yes").length, delvis: alla.filter((e) => e.extra?.wheelchair === "limited").length, nej: alla.filter((e) => e.extra?.wheelchair === "no").length };
  const red = alla.filter((e) => utrustning(e).length);
  const redskap = Object.keys(UTRUSTNING).map((u) => ({ u, n: red.filter((e) => e.extra?.utrustning?.includes(u)).length })).filter((x) => x.n).sort((a, b) => b.n - a.n)
    .map((x) => ({ ...x, andel: x.n / red.length, riket: andelRiket[x.u] }));
  // Redskap som är klart vanligare respektive ovanligare än i landet (bara när minst 10 lekplatser har kända redskap).
  const utmarkande = red.length >= 10 ? redskap.filter((x) => x.n >= 3 && x.andel >= 2 * x.riket && x.andel - x.riket >= 0.08) : [];
  const renov = alla.filter((e) => /^\d{4}$/.test(e.extra?.senast_renoverad ?? "")).map((e) => ({ e, ar: +e.extra.senast_renoverad })).sort((a, b) => b.ar - a.ar);
  const storlek = {}; for (const e of alla) { const s = e.extra?.storlek; if (s) storlek[s] = (storlek[s] ?? 0) + 1; }
  const huvudman = {}; for (const e of alla) { const o = e.extra?.operator; if (o) { const key = /kommun|stad\b/i.test(o) ? "kommunen" : o; huvudman[key] = (huvudman[key] ?? 0) + 1; } }
  const orter = {}; for (const e of alla) { const o = e.ort ?? k.namn; orter[o] = (orter[o] ?? 0) + 1; }
  const ortLista = Object.entries(orter).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "sv"));
  const tema = alla.filter((e) => e.typ !== "lekplats" || e.extra?.tema);
  const lekland = LEKLAND.filter((x) => x.kommun === k.namn && x.typ !== "inomhuslekplats");
  const leklandNara = !lekland.length && k.lat != null
    ? LEKLAND.filter((x) => x.typ !== "inomhuslekplats").map((x) => ({ x, km: avstandKm(k, x) })).sort((a, b) => a.km - b.km)[0] ?? null : null;
  const grannar = grannkommuner(k, KAT.kommuner, 6).map((g) => ({ k: g, n: g.enheter.length, per: per10k(g) }));
  const utflykt = k.lat == null ? [] : UTFLYKT.filter((e) => e.kommun !== k.namn).map((e) => ({ e, km: avstandKm(k, e), vad: [e.extra?.tema, e.typ === "naturlekplats" ? "naturlek" : null, ...SARSKILT.filter((u) => e.extra?.utrustning?.includes(u)).map((u) => UTRUSTNING[u].toLowerCase())].filter(Boolean) }))
    .filter((x) => x.km <= 40).sort((a, b) => a.km - b.km).slice(0, 8);
  const f = {
    n, lan, folk: k.folk, per: per10k(k), riketPer: RIKET_PER10K, lanPer: lan?.folk ? (10000 * lan.antal) / lan.folk : null,
    plats: RANG.indexOf(k) + 1, antal: RANG.length, lanPlats: lanRang.indexOf(k) + 1, lanAntal: lanRang.length,
    geo: geo.length, nnMedian, riketNn: RIKET_NN_MEDIAN, ensam, tatPar, inom300,
    park: park.length, parkGratis, ytor: Object.entries(ytor).sort((a, b) => b[1] - a[1]), ytKanda, ljusJa, ljusNej, stangsel,
    tg, rull, red: red.length, redskap, utmarkande, renov, storlek, huvudman: Object.entries(huvudman).sort((a, b) => b[1] - a[1]),
    ortLista, tema, lekland, leklandNara, grannar, utflykt,
    namngivna: alla.filter((e) => e.extra?.namngiven !== false).length,
    officiell: alla.filter((e) => e.extra?.officiell_kalla).length,
    harOfficiell: alla.some((e) => e.extra?.kommun_har_officiell_data),
    toa: { ja: alla.filter((e) => e.extra?.toalett === true).length, nej: alla.filter((e) => e.extra?.toalett === false).length },
  };
  cache.set(k, f);
  return f;
}
