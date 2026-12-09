// Ortsfakta ur Naturhistoriska riksmuseets uppmätta dygnsvärden (src/data/pollenfakta.json, skapad av
// scripts/pollenfakta.mjs). "Höga halter" = dygnsvärde över NRM:s gräns för måttliga halter för pollenslaget
// (100 korn/m³ för träd, 30 för gräs, gråbo och ambrosia). Gran och tall räknas inte (de ger sällan besvär).
// År med klart ofullständiga mätningar räknas inte i snitten.
import FAKTA from "../data/pollenfakta.json";
import { REGIONER, TYPER, KALENDER, KALENDER_AR, kalenderFor, datumText, TUNN_SUMMA } from "../site.js";

export const FAKTA_AR = FAKTA._meta.ar;
const arSpann = (a) => (a.length ? (a[0] === a.at(-1) ? `${a[0]}` : `${a[0]}–${a.at(-1)}`) : "");
export const FAKTA_AR_TEXT = arSpann(FAKTA_AR);
export const MANADER = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];
const stor = (s) => s[0].toUpperCase() + s.slice(1);

/** Fakta för en ort, eller null. */
export const fakta = (r) => FAKTA.orter[r.slug] ?? null;

/** Åren som räknas: minst 75 procent av ortens bästa år i antal mätdagar (ett år med halva säsongen borta ger fel bild). */
export const fullaAr = (f) => {
  if (!f) return [];
  const max = Math.max(...Object.values(f.ar).map((a) => a.matdagar));
  return Object.entries(f.ar).filter(([, a]) => a.matdagar >= 0.75 * max).map(([ar, a]) => ({ ar: +ar, ...a }));
};
/** Ortens egna år med mätningar ("2025–2026" för Storuman) respektive åren som ingår i snitten. */
export const ortAr = (r) => arSpann(Object.keys(fakta(r)?.ar ?? {}).map(Number).sort());
export const ortSnittAr = (r) => arSpann(fullaAr(fakta(r)).map((a) => a.ar).sort());

const snitt = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
/** Snitt per år (oavrundat): dagar med höga halter av något allergiframkallande pollenslag. */
const hogaExakt = (r) => { const a = fullaAr(fakta(r)); return a.length ? snitt(a.map((x) => x.hoga)) : null; };
const mattligaExakt = (r) => { const a = fullaAr(fakta(r)); return a.length ? snitt(a.map((x) => x.mattliga)) : null; };
export const hogaPerAr = (r) => { const x = hogaExakt(r); return x == null ? null : Math.round(x); };

/** Orterna sorterade på oavrundat snitt. Plats räknas på det avrundade talet, så lika avrundade värden delar plats. */
export const RANKING = (() => {
  const l = REGIONER.map((r) => ({ r, exakt: hogaExakt(r), mattligaExakt: mattligaExakt(r) })).filter((x) => x.exakt != null)
    .map((x) => ({ ...x, hoga: Math.round(x.exakt), mattliga: Math.round(x.mattligaExakt) }))
    .sort((a, b) => b.exakt - a.exakt);
  return l.map((x) => ({ ...x, plats: 1 + l.filter((y) => y.hoga > x.hoga).length, delad: l.filter((y) => y.hoga === x.hoga).length > 1 }));
})();
export const plats = (r) => RANKING.find((x) => x.r === r)?.plats ?? 0;
/** "3" eller "delad 2:a" för tabeller. */
export const platsText = (x) => (x.delad ? `${x.plats} (delad)` : `${x.plats}`);
const medianTal = (a) => { const s = a.filter((x) => x != null).sort((x, y) => x - y); if (!s.length) return null; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export const RIKET_HOGA = Math.round(medianTal(RANKING.map((x) => x.exakt)));

/** Pollenslagen som gav flest dagar med höga halter på orten (snitt över de fulla åren). */
export const hogaPerSlag = (r) => {
  const sum = {};
  for (const a of fullaAr(fakta(r))) for (const [s, n] of Object.entries(a.hogaSlag)) sum[s] = (sum[s] ?? 0) + n;
  const n = fullaAr(fakta(r)).length || 1;
  return Object.entries(sum).map(([slug, v]) => ({ t: TYPER.find((t) => t.slug === slug), dagar: Math.round(v / n), exakt: v / n }))
    .filter((x) => x.t && x.dagar > 0).sort((a, b) => b.exakt - a.exakt);
};

/** Värsta månaden (flest dagar med höga halter i snitt). */
export const varstaManad = (r) => {
  const m = fakta(r)?.manad ?? [];
  let b = -1;
  m.forEach((v, i) => { if (v != null && (b < 0 || v > m[b])) b = i; });
  return b < 0 || !m[b] ? null : { i: b, namn: MANADER[b], dagar: m[b] };
};

/** Landsdelar efter mätortens latitud (samma indelning som pollenkalenderns månadstabeller). */
export const DELAR = [
  { id: "sodra", namn: "Skåne och Blekinge", i: "Skåne och Blekinge", orter: REGIONER.filter((r) => r.lat < 57) },
  { id: "mellersta", namn: "Övriga Götaland och Svealand", i: "övriga Götaland och Svealand", orter: REGIONER.filter((r) => r.lat >= 57 && r.lat < 61) },
  { id: "norra", namn: "Norrland", i: "Norrland", orter: REGIONER.filter((r) => r.lat >= 61) },
];
export const delFor = (r) => DELAR.find((d) => d.orter.includes(r));
/** Median per månad för orterna i en landsdel, och för alla orter. */
export const delManad = (d) => MANADER.map((_, i) => medianTal(d.orter.map((r) => fakta(r)?.manad?.[i])));
export const RIKET_MANAD = MANADER.map((_, i) => medianTal(REGIONER.map((r) => fakta(r)?.manad?.[i])));

/** Första dagen med minst måttliga halter av ett pollenslag per år, på en ort. */
export const forstaMattlig = (r, slug) => fakta(r)?.forstaMattlig?.[slug] ?? {};

/** Månad och dag → dag i referensåret 2025 (UTC-midnatt). Skottår påverkar inte jämförelser mellan år. */
export const dagNr = (d) => (Date.UTC(2025, +d.slice(5, 7) - 1, +d.slice(8, 10)) - Date.UTC(2025, 0, 1)) / 864e5;
export const dagTillText = (n) => { const d = new Date(Date.UTC(2025, 0, 1) + Math.floor(n) * 864e5); return `${d.getUTCDate()} ${MANADER[d.getUTCMonth()]}`; };

/**
 * Per år för ett pollenslag: median över orterna för start, topp och slut, och summan av säsongens dygnsvärden
 * för de orter som har mätningar alla år (så att åren jämförs på samma orter).
 */
export const perArNationellt = (t) => {
  const rader = KALENDER.filter((k) => k.pollen_slug === t.slug);
  const ar = [...new Set(rader.flatMap((k) => k.ar.map((a) => a.ar)))].sort();
  const jmf = arJmf(t);
  // Riktig median av datum (medel av de två mittersta vid jämnt antal), avrundad nedåt till hel dag.
  const md = (lista) => {
    const s = lista.filter(Boolean).map((d) => Date.parse(d + "T00:00:00Z")).sort((x, y) => x - y);
    if (!s.length) return null;
    const m = s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
    return new Date(Math.floor(m / 864e5) * 864e5).toISOString().slice(0, 10);
  };
  return ar.map((a) => {
    const s = rader.map((k) => k.ar.find((x) => x.ar === a)).filter(Boolean);
    // Datum bara från orter med en säsongssumma på minst TUNN_SUMMA det året (samma tunnregel som per ort).
    const d = s.filter((x) => x.summa >= TUNN_SUMMA);
    const ok = d.length >= 5;
    return { ar: a, orter: s.length, orterDatum: d.length, start: ok ? md(d.map((x) => x.start)) : null, topp: ok ? md(d.map((x) => x.topp_datum)) : null, slut: ok ? md(d.map((x) => x.slut)) : null,
      summa: jmf.perAr.find((y) => y.ar === a)?.summa ?? null, summaOrter: jmf.n };
  }).filter((x) => x.orter >= 10);
};

/**
 * Samma urval för alla jämförelser mellan år, på alla sidor: orter med mätningar alla år i pollenkalendern.
 * Ger antalet orter (n) och per år summan av säsongens dygnsvärden, dagar med höga och med minst måttliga halter.
 */
export const arJmf = (t) => {
  const alla = KALENDER.filter((k) => k.pollen_slug === t.slug && KALENDER_AR.every((a) => k.ar.some((x) => x.ar === a)));
  const perAr = KALENDER_AR.map((ar) => { const l = alla.map((k) => k.ar.find((x) => x.ar === ar));
    return { ar, summa: l.reduce((s, x) => s + x.summa, 0), hoga: l.reduce((s, x) => s + x.dagar_over_mattlig, 0), mattliga: l.reduce((s, x) => s + x.dagar_over_lag, 0) }; });
  return { n: alla.length, slugs: alla.map((k) => k.region_slug), perAr };
};

/** Klass för ett dygnsvärde enligt NRM:s gränser: 0 inga, 1 låga, 2 måttliga, 3 höga, 4 mycket höga. */
export const klass = (t, v) => { const g = t.gransvarden ?? {}; return !v ? 0 : v > g.hog ? 4 : v > g.mattlig ? 3 : v > g.lag ? 2 : 1; };
export const KLASSNAMN = ["Inga", "Låga", "Måttliga", "Höga", "Mycket höga"];
/** Klass → färgklassen som prognosnivåerna använder (0–7). */
export const KLASSFARG = [0, 1, 3, 5, 7];

/** ISO-vecka → månad (0–11), räknat på veckans torsdag ett normalår. */
export const veckaManad = (v) => new Date(Date.UTC(2025, 0, 2 + (v - 1) * 7)).getUTCMonth();

/** Högsta veckomedian per månad för ett pollenslag i en grupp orter (median över orterna för varje vecka). */
export const manadsniva = (orter, t) => {
  const veckor = new Map();
  for (const r of orter) for (const [v, x] of kalenderFor(r, t)?.veckor ?? []) { if (!veckor.has(v)) veckor.set(v, []); veckor.get(v).push(x); }
  const m = Array(12).fill(0);
  // Enstaka korn (median under 2 per dygn) räknas inte, så att långväga pollen en enda vecka inte syns som säsong.
  for (const [v, a] of veckor) { const x = medianTal(a) ?? 0; const i = veckaManad(v); m[i] = Math.max(m[i], x < 2 ? 0 : klass(t, x)); }
  return m;
};

export const tal = (n) => (n == null ? "–" : Number(n).toLocaleString("sv-SE"));
export const lista = (x) => (x.length <= 1 ? x.join("") : `${x.slice(0, -1).join(", ")} och ${x.at(-1)}`);
const avr = (x) => Math.round(x * 10) / 10;

/** Första dagen med måttliga halter av hassel eller al: median över ortens år (dag i referensåret). */
const forstaVar = (r) => {
  const h = forstaMattlig(r, "hassel"), a = forstaMattlig(r, "al");
  const d = [...new Set([...Object.keys(h), ...Object.keys(a)])].map((y) => Math.min(...[h[y], a[y]].filter(Boolean).map(dagNr)));
  return d.length >= 2 ? medianTal(d) : null;
};

/**
 * Meningarna i avsnittet "Pollenåret" på ortsidorna. Varje sorts mening står på högst tre orter: de där
 * fakta skiljer ut orten mest. Det ger inga mallmeningar, och orter utan något som sticker ut får bara tabellerna.
 */
export const ORT_MENINGAR = (() => {
  const N = RANKING.length;
  const per = new Map(REGIONER.map((r) => [r.slug, []]));
  const lagg = (sort, lista) => lista.filter(Boolean).sort((a, b) => b.styrka - a.styrka).slice(0, 3)
    .forEach((x) => per.get(x.r.slug).push({ sort, v: x.v, m: x.m, manad: x.manad }));
  const ORD = ["flest", "näst flest", "tredje flest"], ORDF = ["färst", "näst färst", "tredje färst"];

  // 1. Flest och färst dagar med höga halter (plats räknas på avrundat snitt; lika värden delar plats).
  const delas = (x) => RANKING.filter((y) => y !== x && y.hoga === x.hoga).map((y) => y.r.namn);
  lagg("topp", RANKING.filter((x) => x.plats <= 3).map((x) => ({ r: x.r, styrka: x.exakt, v: 3.5,
    m: `${x.r.namn} hade ${ORD[x.plats - 1]} dagar med höga pollenhalter av de ${N} mätorterna${x.delad ? `, på delad plats med ${lista(delas(x))}` : ""}: i snitt ${x.hoga} per år ${ortSnittAr(x.r)}, mot ${RIKET_HOGA} som median för orterna.` })));
  const botten = RANKING.filter((x) => x.plats > RANKING.at(-1).plats - 3 && x.plats > 3);
  lagg("botten", botten.map((x) => { const nr = N - RANKING.indexOf(x); return { r: x.r, styrka: -x.exakt, v: 3.4,
    m: `Bara ${x.hoga} dagar per år med höga halter av allergipollen gör ${x.r.namn} till den mätort som hade ${ORDF[Math.min(2, nr - 1)]} sådana dagar (${ortSnittAr(x.r)}).` }; }));

  // 2. Ett annat allergipollen än björk och gräs gav flest dagar med höga halter.
  lagg("slag", REGIONER.map((r) => { const s = hogaPerSlag(r); const a = s[0];
    return a && a.dagar >= 3 && !["bjork", "gras"].includes(a.t.slug) && { r, styrka: a.dagar, v: 2.4,
      m: `Ovanligt nog gav ${a.t.namn.toLowerCase()} flest dagar med höga halter i ${r.namn}, i snitt ${a.dagar} per år.` }; }));

  // 3. Tall eller gran gav klart fler dagar med höga halter än något allergipollen.
  lagg("barr", REGIONER.map((r) => {
    const t0 = hogaPerSlag(r)[0], top = t0?.dagar ?? 0;
    const b = ["tall", "gran"].map((slug) => ({ t: TYPER.find((t) => t.slug === slug), k: kalenderFor(r, TYPER.find((t) => t.slug === slug)) }))
      .filter((x) => x.k).sort((p, q) => q.k.dagar_over_mattlig_snitt - p.k.dagar_over_mattlig_snitt)[0];
    const marg = b ? b.k.dagar_over_mattlig_snitt - top : 0;
    return b && marg >= 5 && { r, styrka: marg, v: 2.6,
      m: `${b.t.namn} gav fler dagar med höga halter än något allergipollen i ${r.namn}: i snitt ${b.k.dagar_over_mattlig_snitt} per år, mot ${top}${t0 ? ` för ${t0.t.namn.toLowerCase()}` : ""}.` };
  }));

  // 4. Värsta månaden skiljer sig från den vanligaste i landsdelen.
  lagg("manad", REGIONER.map((r) => {
    const d = delFor(r), vm = varstaManad(r);
    if (!d || !vm) return null;
    const vanl = d.orter.map((x) => varstaManad(x)?.i).filter((x) => x != null);
    const mode = [...new Set(vanl)].map((i) => ({ i, n: vanl.filter((x) => x === i).length })).sort((a, b) => b.n - a.n)[0];
    if (!mode || vm.i === mode.i) return null;
    const egenMode = fakta(r).manad[mode.i] ?? 0;
    return { r, styrka: vm.dagar - egenMode + 0.01 * vm.dagar, v: 2.5,
      m: `I ${r.namn} är ${vm.namn} värst, med ${tal(avr(vm.dagar))} dagar med höga halter i snitt, medan ${MANADER[mode.i]} är värst på ${mode.n} av ${d.orter.length} orter i ${d.i}.` };
  }));

  // 5. En månad med klart fler dagar med höga halter än i resten av landsdelen.
  lagg("sticker", REGIONER.map((r) => {
    const d = delFor(r); if (!d) return null;
    const med = delManad(d), m = fakta(r).manad;
    const b = m.map((v, i) => ({ i, diff: (v ?? 0) - (med[i] ?? 0), v })).sort((a, c) => c.diff - a.diff)[0];
    return b && b.diff >= 4 && { r, styrka: b.diff, v: 2.2, manad: b.i,
      m: `${stor(MANADER[b.i])} sticker ut med ${tal(avr(b.v))} dagar med höga halter per år, mot ${tal(avr(med[b.i] ?? 0))} som median för orterna i ${d.i}.` };
  }));

  // 5b. Månadsrekord: orten med flest dagar med höga halter en viss månad (minst 5, ingen delad plats).
  //     Månadsnamnet skiljer meningarna åt, så den kan stå på en ort per månad.
  MANADER.forEach((namn, i) => {
    const l = REGIONER.map((r) => ({ r, v: fakta(r)?.manad?.[i] ?? 0 })).sort((a, b) => b.v - a.v);
    if (l[0].v >= 5 && l[0].v > l[1].v) per.get(l[0].r.slug).push({ sort: "rekord", v: 2.3, manad: i,
      m: `Ingen mätort hade fler dagar med höga halter i ${namn} än ${l[0].r.namn}: ${tal(avr(l[0].v))} per år, mot ${tal(avr(l[1].v))} i ${l[1].r.namn}.` });
  });

  // 5c. Flest dagar med höga halter av gräs respektive björk. Plats räknas på oavrundade snitt; orter som delar
  //     en av de tre främsta platserna (samma snitt) nämns alla, med de andra orterna utskrivna.
  for (const slug of ["gras", "bjork"]) {
    const l = REGIONER.map((r) => { const x = hogaPerSlag(r).find((y) => y.t.slug === slug); return { r, d: x?.exakt ?? 0 }; })
      .filter((x) => x.d >= 5).sort((a, b) => b.d - a.d);
    const lika = (x) => l.filter((y) => y !== x && Math.abs(y.d - x.d) < 1e-9);
    const plats = (x) => 1 + l.filter((y) => y.d > x.d + 1e-9).length;
    for (const x of l.filter((y) => plats(y) <= 3)) {
      const p = plats(x), andra = lika(x).map((y) => y.r.namn), n = tal(avr(x.d));
      const m = slug === "gras"
        ? `Av alla mätorter hade ${x.r.namn} ${ORD[p - 1]} dagar med höga halter av gräs${andra.length ? `, lika många som ${lista(andra)}` : ""}: i snitt ${n} per år.`
        : `Björk gav höga halter i snitt ${n} dagar per år i ${x.r.namn}, ${ORD[p - 1]} av alla mätorter${andra.length ? ` tillsammans med ${lista(andra)}` : ""}.`;
      per.get(x.r.slug).push({ sort: `slag-${slug}`, v: p === 1 ? 2.15 : 2.1, m });
    }
  }

  // 6. Den högsta toppen i förhållande till gränsen för höga halter: bara de tre högsta orterna.
  lagg("topdag", REGIONER.map((r) => { const vd = fakta(r)?.varstaDag; return vd && { r, styrka: vd.ggrHog, v: 3, vd }; })
    .filter(Boolean).sort((a, b) => b.styrka - a.styrka).slice(0, 3)
    .map((x, i) => ({ ...x, m: `Den ${datumText(x.vd.datum)} uppmättes ${tal(x.vd.varde)} pollenkorn ${x.vd.pollen.toLowerCase()} per kubikmeter luft, ${tal(x.vd.ggrHog)} gånger gränsen för höga halter. ${["Det är den högsta toppen", "Bara en mätort hade en högre topp", "Bara två mätorter hade en högre topp"][i]} i förhållande till gränsen ${FAKTA_AR_TEXT}.` })));

  // 7. Ambrosia: flera dagar med höga halter i september.
  lagg("ambrosia", REGIONER.map((r) => {
    const d = (fakta(r)?.ambrosiaHoga ?? []).filter((x) => x.slice(5, 7) === "09");
    return d.length >= 2 && { r, styrka: d.length + dagNr(d.at(-1)) / 1000, v: 2.8,
      m: `Ambrosia gav höga halter den ${lista(d.map((x) => `${+x.slice(8, 10)}`))} september ${[...new Set(d.map((x) => x.slice(0, 4)))].join(" och ")}.` };
  }));

  // 8. Höga halter av gräs eller gråbo sent på sommaren (ambrosia har en egen mening).
  lagg("sent", REGIONER.map((r) => {
    const s = fullaAr(fakta(r)).filter((a) => a.sistaHog && a.sistaHog.slice(5) >= "08-01" && a.sistaHogSlag.some((x) => x !== "malortsambrosia"))
      .sort((x, y) => y.sistaHog.slice(5).localeCompare(x.sistaHog.slice(5)))[0];
    const namn = { grabo: "gråbo", gras: "gräs" };
    return s && { r, styrka: dagNr(s.sistaHog), v: 2,
      m: `Gräs- och gråbosäsongen kan dra ut här: ${datumText(s.sistaHog)} gav ${lista(s.sistaHogSlag.filter((x) => namn[x]).map((x) => namn[x]))} fortfarande höga halter.` };
  }));

  // 9. Stor skillnad mellan åren.
  lagg("ar", REGIONER.map((r) => {
    const a = fullaAr(fakta(r)); if (a.length < 2) return null;
    const s = [...a].sort((x, y) => x.hoga - y.hoga), min = s[0], max = s.at(-1);
    return max.hoga - min.hoga >= 15 && { r, styrka: (max.hoga - min.hoga) / Math.max(1, max.hoga), v: 1.8,
      m: `Antalet dagar med höga halter svängde från ${max.hoga} år ${max.ar} till ${min.hoga} år ${min.ar}.` };
  }));

  // 10. Tidig eller sen vår (första måttliga halter av hassel eller al).
  const var_ = REGIONER.map((r) => ({ r, d: forstaVar(r) })).filter((x) => x.d != null).sort((a, b) => a.d - b.d);
  lagg("tidig", var_.slice(0, 3).map((x) => ({ r: x.r, styrka: -x.d, v: 2,
    m: `Vårens första pollen kommer tidigt till ${x.r.namn}: måttliga halter av hassel eller al brukar uppmätas runt ${dagTillText(x.d)}, bland de tre tidigaste av ${var_.length} orter.` })));
  lagg("sen", var_.slice(-3).map((x) => ({ r: x.r, styrka: x.d, v: 2,
    m: `Hassel och al når måttliga halter först runt ${dagTillText(x.d)} i ${x.r.namn}, bland de tre senaste av ${var_.length} orter.` })));

  // En månad nämns bara en gång per ort: har orten månadsrekordet stryks meningen om att samma månad sticker ut.
  for (const l of per.values()) for (const x of l.filter((y) => y.sort === "rekord")) { const j = l.findIndex((y) => y.sort === "sticker" && y.manad === x.manad); if (j >= 0) l.splice(j, 1); }

  return Object.fromEntries([...per].map(([slug, l]) => [slug, l.sort((a, b) => b.v - a.v).slice(0, 4).map((x) => x.m)]));
})();
