// Ortsfakta ur Naturhistoriska riksmuseets uppmätta dygnsvärden (src/data/pollenfakta.json, skapad av
// scripts/pollenfakta.mjs). "Höga halter" = dygnsvärde över NRM:s gräns för måttliga halter för pollenslaget
// (100 korn/m³ för träd, 30 för gräs, gråbo och ambrosia). Gran och tall räknas inte (de ger sällan besvär).
// År med klart ofullständiga mätningar räknas inte i snitten.
import FAKTA from "../data/pollenfakta.json";
import { REGIONER, TYPER, KALENDER, KALENDER_AR, kalenderFor, kalenderFullFor, datumText, mmdd, TUNN_SUMMA, MIN_AR_MEDIAN } from "../site.js";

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
    const s = rader.map((k) => k.ar.find((x) => x.ar === a)).filter((x) => x && !x.bortfall);
    // Datum bara från orter med en säsongssumma på minst TUNN_SUMMA det året (samma tunnregel som per ort).
    const d = s.filter((x) => x.summa >= TUNN_SUMMA);
    const ok = d.length >= 5;
    return { ar: a, orter: s.length, orterDatum: d.length, start: ok ? md(d.map((x) => x.start)) : null, topp: ok ? md(d.map((x) => x.topp_datum)) : null, slut: ok ? md(d.map((x) => x.slut)) : null,
      summa: jmf.perAr.find((y) => y.ar === a)?.summa ?? null, summaOrter: jmf.n };
  }).filter((x) => x.orter >= 10);
};

/**
 * Samma urval för alla jämförelser mellan år, på alla sidor: orter med mätningar alla år i pollenkalendern, utan mätuppehåll i säsongen.
 * Ger antalet orter (n) och per år summan av säsongens dygnsvärden, dagar med höga och med minst måttliga halter.
 */
export const arJmf = (t) => {
  const alla = KALENDER.filter((k) => k.pollen_slug === t.slug && KALENDER_AR.every((a) => k.ar.some((x) => x.ar === a && !x.bortfall)));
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
  return d.length >= MIN_AR_MEDIAN ? medianTal(d) : null;
};

/**
 * Meningarna i avsnittet "Pollenåret" på ortsidorna. Varje sorts mening står på högst två orter, och bara där
 * orten är etta eller tvåa i landet på det som meningen mäter. Det ger inga mallmeningar, och orter utan något som sticker ut får bara tabellerna.
 */
export const ORT_MENINGAR = (() => {
  const N = RANKING.length;
  const per = new Map(REGIONER.map((r) => [r.slug, []]));
  const lagg = (sort, lista) => lista.filter(Boolean).sort((a, b) => b.styrka - a.styrka).slice(0, 2)
    .forEach((x) => per.get(x.r.slug).push({ sort, v: x.v, m: x.m, manad: x.manad }));
  const ORD = ["flest", "näst flest", "tredje flest"], ORDF = ["färst", "näst färst", "tredje färst"];

  // 1. Flest och färst dagar med höga halter (plats räknas på avrundat snitt; lika värden delar plats).
  const delas = (x) => RANKING.filter((y) => y !== x && y.hoga === x.hoga).map((y) => y.r.namn);
  lagg("topp", RANKING.filter((x) => x.plats <= 2).map((x) => ({ r: x.r, styrka: x.exakt, v: 3.5,
    m: `${x.r.namn} hade ${ORD[x.plats - 1]} dagar med höga pollenhalter av de ${N} mätorterna${x.delad ? `, på delad plats med ${lista(delas(x))}` : ""}: i snitt ${x.hoga} per år ${ortSnittAr(x.r)}, mot ${RIKET_HOGA} som median för orterna.` })));
  const botten = RANKING.filter((x) => N - RANKING.indexOf(x) <= 2 && x.plats > 2);
  lagg("botten", botten.map((x) => { const nr = N - RANKING.indexOf(x); return { r: x.r, styrka: -x.exakt, v: 3.4,
    m: `Bara ${x.hoga} dagar per år med höga halter av allergipollen gör ${x.r.namn} till den mätort som hade ${ORDF[Math.min(1, nr - 1)]} sådana dagar (${ortSnittAr(x.r)}).` }; }));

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
  //     Högst två månader (störst försprång före tvåan), så att meningen står på högst två orter.
  MANADER.map((namn, i) => {
    const l = REGIONER.map((r) => ({ r, v: fakta(r)?.manad?.[i] ?? 0 })).sort((a, b) => b.v - a.v);
    return l[0].v >= 5 && l[0].v > l[1].v ? { namn, i, l, marg: l[0].v - l[1].v } : null;
  }).filter(Boolean).sort((a, b) => b.marg - a.marg).slice(0, 2).forEach(({ namn, i, l }) => {
    per.get(l[0].r.slug).push({ sort: "rekord", v: 2.3, manad: i,
      m: `Ingen mätort hade fler dagar med höga halter i ${namn} än ${l[0].r.namn}: ${tal(avr(l[0].v))} per år, mot ${tal(avr(l[1].v))} i ${l[1].r.namn}.` });
  });

  // 5c. Flest dagar med höga halter av gräs respektive björk. Plats räknas på oavrundade snitt; orter som delar
  //     en av de tre främsta platserna (samma snitt) nämns alla, med de andra orterna utskrivna.
  for (const slug of ["gras", "bjork"]) {
    const l = REGIONER.map((r) => { const x = hogaPerSlag(r).find((y) => y.t.slug === slug); return { r, d: x?.exakt ?? 0 }; })
      .filter((x) => x.d >= 5).sort((a, b) => b.d - a.d);
    const lika = (x) => l.filter((y) => y !== x && Math.abs(y.d - x.d) < 1e-9);
    const plats = (x) => 1 + l.filter((y) => y.d > x.d + 1e-9).length;
    let antal = 0, delad2 = false;
    for (const x of l.filter((y) => plats(y) <= 2)) {
      if (antal >= 2) break;
      if (plats(x) === 2 && lika(x).length) { if (delad2) continue; delad2 = true; }
      antal++;
      const p = plats(x), andra = lika(x).map((y) => y.r.namn), n = tal(avr(x.d));
      const m = slug === "gras"
        ? `Av alla mätorter hade ${x.r.namn} ${ORD[p - 1]} dagar med höga halter av gräs${andra.length ? `, lika många som ${lista(andra)}` : ""}: i snitt ${n} per år.`
        : `Björk gav höga halter i snitt ${n} dagar per år i ${x.r.namn}, ${ORD[p - 1]} av alla mätorter${andra.length ? ` tillsammans med ${lista(andra)}` : ""}.`;
      per.get(x.r.slug).push({ sort: `slag-${slug}`, v: p === 1 ? 2.15 : 2.1, m });
    }
  }

  // 6. Den högsta toppen i förhållande till gränsen för höga halter: bara de två högsta orterna.
  lagg("topdag", REGIONER.map((r) => { const vd = fakta(r)?.varstaDag; return vd && { r, styrka: vd.ggrHog, v: 3, vd }; })
    .filter(Boolean).sort((a, b) => b.styrka - a.styrka).slice(0, 2)
    .map((x, i) => ({ ...x, m: `Den ${datumText(x.vd.datum)} uppmättes ${tal(x.vd.varde)} pollenkorn ${x.vd.pollen.toLowerCase()} per kubikmeter luft, ${tal(x.vd.ggrHog)} gånger gränsen för höga halter. ${["Det är den högsta toppen för allergipollen", "Bara en mätort hade en högre topp för allergipollen", "Bara två mätorter hade en högre topp för allergipollen"][i]} i förhållande till gränsen ${FAKTA_AR_TEXT}.` })));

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
  lagg("tidig", var_.slice(0, 2).map((x, i) => ({ r: x.r, styrka: -x.d, v: 2,
    m: `Vårens första pollen kommer tidigt till ${x.r.namn}: måttliga halter av hassel eller al brukar uppmätas runt ${dagTillText(x.d)}, ${i ? "näst tidigast" : "tidigast"} av de ${var_.length} orter som mätt alla tre åren.` })));
  lagg("sen", var_.slice(-2).reverse().map((x, i) => ({ r: x.r, styrka: x.d, v: 2,
    m: `Hassel och al når måttliga halter först runt ${dagTillText(x.d)} i ${x.r.namn}, ${i ? "näst senast" : "senast"} av de ${var_.length} orter som mätt alla tre åren.` })));

  // En månad nämns bara en gång per ort: har orten månadsrekordet stryks meningen om att samma månad sticker ut.
  for (const l of per.values()) for (const x of l.filter((y) => y.sort === "rekord")) { const j = l.findIndex((y) => y.sort === "sticker" && y.manad === x.manad); if (j >= 0) l.splice(j, 1); }

  return Object.fromEntries([...per].map(([slug, l]) => [slug, l.sort((a, b) => b.v - a.v).slice(0, 4).map((x) => x.m)]));
})();

// ---------------------------------------------------------------------------------------------
// Fördjupning 2026-12-09: mätperiod, mögelsporer, grannorter, rekorddagar och fler utvalda meningar.

/** Var proverna från varje mätort analyseras. Källa: NRM, "Mätstationer och laboratorium" (uppdaterad 2026-02-24, hämtad 2026-12-09). */
export const LAB_KALLA = { namn: "Naturhistoriska riksmuseet – Mätstationer och laboratorium", url: "https://www.nrm.se/natur--och-miljoovervakning/pollenovervakning/pollenrapporten/matstationer-och-laboratorium", hamtad: "2026-12-09" };
const LAB_GBG = "Pollenlaboratoriet, Göteborgs universitet", LAB_STH = "Palynologiska laboratoriet, Naturhistoriska riksmuseet", LAB_UME = "Miljöarkeologiska laboratoriet, Umeå universitet";
export const LAB = {
  goteborg: LAB_GBG, malmo: LAB_GBG, kristianstad: LAB_GBG, hassleholm: LAB_GBG, "brakne-hoby": LAB_GBG, skovde: LAB_GBG, ostersund: LAB_GBG,
  stockholm: LAB_STH, kiruna: LAB_STH, ljusdal: LAB_STH, borlange: LAB_STH, forshaga: LAB_STH, gavle: LAB_STH, jonkoping: LAB_STH, visby: LAB_STH,
  umea: LAB_UME, sundsvall: LAB_UME, pitea: LAB_UME, storuman: LAB_UME, nassjo: LAB_UME,
  vastervik: "på plats: Västerviks sjukhus, Region Kalmar län", norrkoping: "på plats: Vrinnevisjukhuset, Region Östergötland", eskilstuna: "på plats: Unilabs vid Mälarsjukhuset, Region Sörmland",
};

/** Rådata för mätningarna hämtades för januari–oktober; en mätperiod som slutar 31 oktober kan ha fortsatt längre. */
export const UNDERLAG_SLUT = "10-31";
export const matperiod = (r) => fakta(r)?.matperiod ?? {};

const avstand = (a, b) => {
  const k = Math.PI / 180, dLat = (b.lat - a.lat) * k, dLon = (b.lon - a.lon) * k;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * k) * Math.cos(b.lat * k) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
};
/** De närmaste andra mätorterna med avstånd fågelvägen i km. */
export const grannar = (r, n = 3) => REGIONER.filter((x) => x !== r).map((x) => ({ r: x, km: Math.round(avstand(r, x)) })).sort((a, b) => a.km - b.km).slice(0, n);

/** Rekorddagarna för ett pollenslag (de tio högsta dygnsvärdena i underlaget). */
export const rekord = (t) => (FAKTA.rekord?.[t.slug] ?? []).map((x) => ({ ...x, r: REGIONER.find((r) => r.slug === x.ort) })).filter((x) => x.r);
/** Ortens högsta dygnsvärde för ett pollenslag, med datum. */
export const slagTopp = (r, t) => fakta(r)?.slagTopp?.[t.slug] ?? null;
/** Mögelsporer som uppmätts på orten (minst 30 dagar med sporer). */
export const sporer = (r) => Object.entries(fakta(r)?.sporer ?? {}).map(([slug, s]) => ({ slug, ...s }));

/** Median av säsongssumman över åren (korn/m³ summerat över säsongen) för ett pollenslag på en ort. */
export const summaMedian = (r, t) => { const k = kalenderFor(r, t); return k && k.ar.length >= MIN_AR_MEDIAN ? medianTal(k.ar.map((a) => a.summa)) : null; };

/** Mätortens startdag (median över åren, dag i referensåret). */
const startMedian = (r) => { const p = Object.values(matperiod(r)); return p.length >= MIN_AR_MEDIAN ? medianTal(p.map((x) => dagNr(x.forsta))) : null; };

/**
 * Fler utvalda meningar för ortsidornas fördjupning. Varje sorts mening står på EN ort: den där fakta
 * sticker ut mest i hela landet. Nyckeln är avsnittet där meningen visas.
 */
export const ORT_DJUP = (() => {
  const per = new Map(REGIONER.map((r) => [r.slug, {}]));
  const satt = (r, avsnitt, m) => { const o = per.get(r.slug); (o[avsnitt] ??= []).push(m); };
  const typ = (slug) => TYPER.find((t) => t.slug === slug);
  const bj = typ("bjork"), tall = typ("tall"), ek = typ("ek"), bok = typ("bok"), al = typ("al");

  // "Mest"/"flest" räknas bland orter med minst tre mätår. Har en ort med färre år ett högre värde läggs
  // "av orterna med tre mätår" till, så att meningen inte påstår mer än underlaget visar.
  const raSumma = (r, t) => { const k = kalenderFor(r, t); return k?.ar.length ? medianTal(k.ar.map((a) => a.summa)) : null; };
  const fler = (top, varde, ftop) => REGIONER.some((r) => r !== top && (kalenderFor(r, ftop.t)?.ar.length ?? 3) < MIN_AR_MEDIAN && (varde(r) ?? -1) > ftop.v);
  // Mest björkpollen över en hel säsong (median över åren).
  if (bj) {
    const l = REGIONER.map((r) => ({ r, s: summaMedian(r, bj) })).filter((x) => x.s != null).sort((a, b) => b.s - a.s);
    if (l.length > 1) satt(l[0].r, "slagen", `Ingen mätort${fler(l[0].r, (r) => raSumma(r, bj), { t: bj, v: l[0].s }) ? " av dem med tre mätår" : ""} fick mer björkpollen under en säsong än ${l[0].r.namn}: summan av dygnsvärdena låg i mitten av åren på ${tal(Math.round(l[0].s))} korn/m³, mot ${tal(Math.round(l[1].s))} i ${l[1].r.namn} som kom tvåa.`);
    // Störst skillnad mellan ett stort och ett litet björkår (minst 500 korn det minsta året, så att mätbortfall inte räknas).
    const sv = REGIONER.map((r) => { const k = kalenderFor(r, bj); const a = (k?.ar ?? []).filter((x) => x.summa >= 500).sort((p, q) => p.summa - q.summa);
      return a.length >= 2 ? { r, min: a[0], max: a.at(-1), kvot: a.at(-1).summa / a[0].summa } : null; }).filter(Boolean).sort((a, b) => b.kvot - a.kvot);
    if (sv[0]) satt(sv[0].r, "slagen", `Björkåren skiljer sig mest i ${sv[0].r.namn}: ${sv[0].max.ar} gav ${tal(sv[0].max.summa)} korn/m³ över säsongen och ${sv[0].min.ar} bara ${tal(sv[0].min.summa)}, ${tal(Math.round(sv[0].kvot * 10) / 10)} gånger mindre.`);
  }
  // Mest tallpollen (ger sällan allergi men syns som gult damm).
  if (tall) {
    const l = REGIONER.map((r) => ({ r, s: summaMedian(r, tall) })).filter((x) => x.s != null).sort((a, b) => b.s - a.s);
    if (l[0]) satt(l[0].r, "slagen", `Tallen släpper mer pollen här än vid någon annan ${fler(l[0].r, (r) => raSumma(r, tall), { t: tall, v: l[0].s }) ? "av orterna med tre mätår" : "mätort"}, i mitten av åren ${tal(Math.round(l[0].s))} korn/m³ under säsongen. Enligt Naturhistoriska riksmuseet är allergi mot tallpollen ovanlig, men mängderna kan täcka ytor utomhus med gult damm.`);
  }
  // Flest dagar med höga halter av ek respektive bok.
  for (const [t, ord] of [[ek, "ekpollen"], [bok, "bokpollen"]]) {
    if (!t) continue;
    const l = REGIONER.map((r) => ({ r, k: kalenderFor(r, t) })).filter((x) => x.k && x.k.ar.length >= MIN_AR_MEDIAN && x.k.dagar_over_mattlig_snitt >= 2).sort((a, b) => b.k.dagar_over_mattlig_snitt - a.k.dagar_over_mattlig_snitt || b.k.hogsta_dygnsvarde - a.k.hogsta_dygnsvarde);
    if (l[0]) { const tp = slagTopp(l[0].r, t);
      satt(l[0].r, "slagen", `Av alla mätorter${fler(l[0].r, (r) => kalenderFor(r, t)?.dagar_over_mattlig_snitt, { t, v: l[0].k.dagar_over_mattlig_snitt }) ? " med tre mätår" : ""} har ${l[0].r.namn} flest dagar med höga halter av ${ord}: i snitt ${l[0].k.dagar_over_mattlig_snitt} per år${tp ? `, och den ${datumText(tp.datum)} uppmättes ${tal(tp.varde)} korn/m³` : ""}.`); }
  }
  // Alternaria: flest dagar över NRM:s gräns för måttliga halter (100 sporer/m³), snitt per år med mätningar.
  const alt = REGIONER.map((r) => { const s = fakta(r)?.sporer?.alternaria; if (!s) return null; const a = Object.values(s.ar).filter((x) => x.matdagar >= 100);
    return a.length ? { r, snitt: a.reduce((n, x) => n + x.over, 0) / a.length, s } : null; }).filter(Boolean).sort((a, b) => b.snitt - a.snitt);
  // Åren skrivs ut ett och ett, eftersom orterna har olika många mätår för Alternaria.
  const arLista = (x) => lista(Object.entries(x.s.ar).filter(([, v]) => v.matdagar >= 100).map(([ar, v]) => `${v.over} dagar ${ar}`));
  if (alt[0] && alt[0].snitt >= 5) { const x = alt[0], y = alt[1], m = x.s.manad.indexOf(Math.max(...x.s.manad));
    const yUte = y?.s.uteslutna?.length ? ` (${lista(y.s.uteslutna)} finns inga Alternariavärden där)` : "";
    satt(x.r, "sporer", `Mögelsvampen Alternaria passerade gränsen för höga halter, 100 sporer per kubikmeter, i ${x.r.namn} ${arLista(x)}. Ingen annan mätort har så många sådana dagar räknat per mätår${y ? `; närmast kommer ${y.r.namn} med ${arLista(y)}${yUte}` : ""}. Flest dagar över gränsen kom i ${MANADER[m]}, och toppen var ${tal(x.s.topp.varde)} sporer den ${datumText(x.s.topp.datum)}.`); }
  // Cladosporium uppmäts i någon mängd bara på en ort.
  const cl = REGIONER.filter((r) => fakta(r)?.sporer?.cladosporium);
  if (cl.length === 1) { const s = fakta(cl[0]).sporer.cladosporium, over = Object.values(s.ar).reduce((n, a) => n + a.over, 0);
    satt(cl[0], "sporer", `${cl[0].namn} är den enda mätorten där mögelsvampen Cladosporium uppmäts i någon mängd. Dess sporer räknas i tusental: gränsen för höga halter är 4 000 sporer per kubikmeter, och den passerades ${over} dagar ${FAKTA_AR_TEXT}. Högst var det den ${datumText(s.topp.datum)}, med ${tal(s.topp.varde)} sporer.`); }
  // Tidigast igång med mätningarna om våren (median av första mätdagen).
  const st = REGIONER.map((r) => ({ r, d: startMedian(r) })).filter((x) => x.d != null).sort((a, b) => a.d - b.d);
  if (st.length > 2) {
    const nyar = Object.entries(matperiod(st[0].r)).filter(([, p]) => p.forsta.slice(5) === "01-01").map(([a]) => a);
    const sena = st.filter((x) => x.d >= 31).length; // första mätdagen i februari eller senare
    satt(st[0].r, "matning", nyar.length
      ? `I ${st[0].r.namn} finns mätvärden redan från årets första dag ${lista(nyar)}, och räknat över alla år kommer mätningarna här i gång tidigast av alla orter. På ${sena} av de ${st.length} orter som mätt alla tre åren kommer mätningarna i gång först i februari eller senare.`
      : `Mätningarna i ${st[0].r.namn} kommer i gång tidigast av alla orter, i mitten av åren runt ${dagTillText(st[0].d)}. På ${sena} av de ${st.length} orter som mätt alla tre åren startar de först i februari eller senare.`);
    satt(st.at(-1).r, "matning", `Fällan i ${st.at(-1).r.namn} startar senast av alla mätorter, i mitten av åren runt ${dagTillText(st.at(-1).d)}.`); }
  // Största skillnaden i björkstart ett enskilt år mot den närmaste mätorten (år då båda orterna har giltiga data). Åren skrivs ut.
  if (bj) {
    const g = REGIONER.map((r) => { const n = grannar(r, 1)[0], a = kalenderFullFor(r, bj), b = n && kalenderFullFor(n.r, bj);
      if (!a || !b) return null;
      const ar = (a.datumAr ?? []).map((x) => ({ ar: x.ar, a: x.start, b: (b.datumAr ?? []).find((y) => y.ar === x.ar)?.start })).filter((x) => x.b);
      if (!ar.length) return null;
      const d = ar.map((x) => dagNr(x.b) - dagNr(x.a));
      const i = d.reduce((m, v, j) => (Math.abs(v) > Math.abs(d[m]) ? j : m), 0);
      return { r, n, ar, diff: d[i], storst: ar[i].ar };
    }).filter(Boolean).sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));
    if (g[0] && Math.abs(g[0].diff) >= 7) { const x = g[0];
      satt(x.r, "grannar", `Björken kom till ${x.r.namn} den ${lista(x.ar.map((y) => datumText(y.a)))} och till ${x.n.r.namn} den ${lista(x.ar.map((y) => datumText(y.b)))}, trots att orterna bara ligger ${x.n.km} km från varandra. År ${x.storst} skilde det ${Math.abs(x.diff)} dagar, den största skillnaden ett enskilt år mellan två grannorter i mätnätet.`); }
  }
  // Hassel: den tidigaste säsongsstarten ett enskilt år i hela underlaget, om den ligger minst en vecka före nästa ort samma år.
  const ha = typ("hassel");
  if (ha) {
    const l = REGIONER.flatMap((r) => (kalenderFullFor(r, ha)?.datumAr ?? []).map((a) => ({ r, a }))).sort((x, y) => dagNr(x.a.start) - dagNr(y.a.start) || x.a.ar - y.a.ar);
    const x = l[0], y = x && l.find((z) => z.r !== x.r && z.a.ar === x.a.ar);
    if (x && y && dagNr(y.a.start) - dagNr(x.a.start) >= 7) {
      const andra = (kalenderFullFor(x.r, ha).datumAr ?? []).filter((a) => a.ar !== x.a.ar);
      satt(x.r, "slagen", `Den tidigaste hasselstarten i hela underlaget kom i ${x.r.namn} den ${datumText(x.a.start)}, ${dagNr(y.a.start) - dagNr(x.a.start)} dagar före ${y.r.namn} samma år.${andra.length ? ` ${andra.length === 1 ? `År ${andra[0].ar}` : `Åren ${lista(andra.map((a) => a.ar))}`} började hasseln här den ${lista(andra.map((a) => mmdd(a.start.slice(5))))}.` : ""}`);
    }
  }
  // Al: högsta enskilda dygnsvärdet.
  if (al) { const rk = rekord(al)[0]; if (rk) satt(rk.r, "slagen", `Det högsta dygnsvärdet av alpollen i hela underlaget uppmättes i ${rk.r.namn} den ${datumText(rk.datum)}: ${tal(rk.varde)} korn/m³, långt över gränsen för höga halter på 100.`); }
  return per;
})();
export const ortDjup = (r, avsnitt) => ORT_DJUP.get(r.slug)?.[avsnitt] ?? [];

// ---------------------------------------------------------------------------------------------
// Vårens första pollen (2026-12-10): hassel och al per år, ur src/data/pollenfakta.json (varStart, skapad av
// scripts/pollenfakta.mjs). Inför prognosfrågorna i februari. Första pollen räknas som osäkert ("censurerat") när
// det uppmättes redan första mätdagen: då kan pollen ha funnits i luften innan fällan startade.

/** Per år: mätstart och för hassel och al första dagen med pollen, om den var första mätdagen, och dagar med minst måttliga halter jan–mars. */
export const varStart = (r) => {
  const f = fakta(r); if (!f?.varStart) return [];
  return Object.keys(f.ar).sort().map((ar) => {
    const start = f.matperiod?.[ar]?.forsta ?? null, v = f.varStart[ar] ?? {};
    const slag = (s) => { const x = v[s]; return x ? { ...x, censur: !!x.forsta && x.forsta === start } : null; };
    return { ar, start, hassel: slag("hassel"), al: slag("al") };
  });
};

/**
 * Utvalda meningar för avsnittet om vårens första pollen. Varje sorts mening står på EN ort (den där fakta sticker ut
 * mest i hela mätnätet), så ingen meningstyp står på fler än en av ortsidorna.
 */
export const ORT_VAR = (() => {
  const per = new Map(REGIONER.map((r) => [r.slug, []]));
  const rader = REGIONER.map((r) => ({ r, v: varStart(r) })).filter((x) => x.v.length);
  const anvand = new Set();
  const satt = (r, m) => { per.get(r.slug).push(m); anvand.add(r.slug); };
  const arDagar = (x, s, m) => x.v.filter((a) => a[s]).map((a) => ({ ar: a.ar, n: a[s][m] }));
  // 1–2. Flest februaridagar med minst måttliga halter av al respektive hassel (snitt per år med mätningar), en ort per slag.
  for (const [s, namn] of [["al", "al"], ["hassel", "hassel"]]) {
    const l = rader.map((x) => { const d = arDagar(x, s, "feb"); return d.length >= 2 ? { ...x, d, snitt: d.reduce((n, y) => n + y.n, 0) / d.length } : null; })
      .filter(Boolean).sort((a, b) => b.snitt - a.snitt);
    const x = l.find((y) => !anvand.has(y.r.slug));
    if (x && x.snitt >= 3) {
      const tva = l.find((y) => y !== x), avr1 = (v) => Math.round(v * 10) / 10;
      const tvaAlla = tva ? l.filter((y) => y !== x && avr1(y.snitt) === avr1(tva.snitt)).map((y) => y.r.namn) : [];
      satt(x.r, `Räknat i snitt per år hade ingen mätort fler februaridagar med minst måttliga halter av ${namn} än ${x.r.namn}: ${lista(x.d.map((y) => `${y.n} ${y.n === 1 ? "dag" : "dagar"} ${y.ar}`))}.${tva ? ` Därefter kom ${lista(tvaAlla)} med ${tal(avr1(tva.snitt))} dagar per år.` : ""}`);
    }
  }
  // 3. Tidigaste säkra fynd av hasselpollen (inte första mätdagen), räknat som dag på året.
  const tidig = rader.flatMap((x) => x.v.filter((a) => a.hassel?.forsta && !a.hassel.censur).map((a) => ({ ...x, a })))
    .sort((p, q) => dagNr(p.a.hassel.forsta) - dagNr(q.a.hassel.forsta));
  const t0 = tidig.find((y) => !anvand.has(y.r.slug));
  if (t0 && dagNr(t0.a.hassel.forsta) < 31) {
    const dgr = Math.round((Date.parse(t0.a.hassel.forsta) - Date.parse(t0.a.start)) / 864e5);
    satt(t0.r, `Tidigast på året i hela underlaget ${FAKTA_AR_TEXT} uppmättes hasselpollen i ${t0.r.namn}, redan den ${datumText(t0.a.hassel.forsta)}, ${dgr} ${dgr === 1 ? "dag" : "dagar"} efter att mätningarna där kom i gång det året.`);
  }
  // 4. Orten där hassel eller al fanns i luften redan första mätdagen flest år (fällan startade efter att pollen kommit).
  const cens = rader.map((x) => ({ ...x, n: x.v.filter((a) => a.hassel?.censur || a.al?.censur).length, ar: x.v.filter((a) => a.hassel?.censur || a.al?.censur).map((a) => a.ar) }))
    .filter((x) => x.n >= 2 && !anvand.has(x.r.slug)).sort((a, b) => b.n - a.n || dagNr(a.v[0].start) - dagNr(b.v[0].start));
  if (cens[0]) satt(cens[0].r, `I ${cens[0].r.namn} fanns hassel- eller alpollen i luften redan första mätdagen ${lista(cens[0].ar)}. De åren kan säsongen alltså ha börjat innan fällan startade, och datumen i tabellen är den senaste möjliga starten.`);
  // 5. Ingen hassel alls under åren (bara orter där al uppmätts, så att mätningarna pågick under våren).
  const ingen = rader.filter((x) => x.v.every((a) => !a.hassel?.forsta) && x.v.some((a) => a.al?.forsta) && !anvand.has(x.r.slug));
  if (ingen.length === 1) satt(ingen[0].r, `Inget hasselpollen alls uppmättes i ${ingen[0].r.namn} ${ortAr(ingen[0].r)}. Här är det alen som först ger pollen i luften, de här åren den ${lista(ingen[0].v.filter((a) => a.al?.forsta).map((a) => `${mmdd(a.al.forsta.slice(5))} ${a.ar}`))}.`);
  return per;
})();
export const ortVar = (r) => ORT_VAR.get(r.slug) ?? [];
