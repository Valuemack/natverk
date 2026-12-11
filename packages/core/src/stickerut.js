// "Personlighet ur datan" – gemensamt bibliotek för alla sajter i nätverket (SIDSTANDARD avsnitt 3).
//
// En sidas vinkel ska styras av vad som sticker ut i datan, mätt mot kommun, län och riket. Meningar väljs från
// kandidater med trösklar, och samma meningstyp får stå på högst cirka 3 % av sajtens sidor. Mönstret kommer från
// sites/brevladorna/src/brevsidor/components/postombud/oppet.tsx och är här gjort generellt.
//
//   import { jamfor, valjKandidater, typTak, ordnaAvsnitt } from "@natverk/core/stickerut.js";
//
//   // 1. Hur avviker värdet? Referenserna är arrayer med alla enheters värden (värdet självt ingår) eller
//   //    sammanfattningar { median, p10, p90, n, min?, max? }.
//   const j = jamfor(14, { kommun: [14, 3, 2], lan: lanVarden, riket: { median: 4, p10: 1, p90: 9, n: 2900 } },
//                    { hog: "flest", lag: "färst" });
//   j.vikt            // 0–1,5: hur mycket värdet sticker ut totalt (starkaste nivån)
//   j.riktning        // "hog" | "lag" | "normal" (starkaste nivån)
//   j.etiketter       // ["flest i kommunen", "topp 10 % i landet"]
//   j.nivaer.lan      // { n, percentil, z, kvot, riktning, rang, delad, sist, etiketter, styrka }
//
//   // 2. Välj sidans meningar: de starkaste, högst maxPerTyp av varje typ, högst antal totalt.
//   valjKandidater([{ typ: "sent", vikt: j.vikt, text: "…", krav: vSen >= 22 * 60 }], { antal: 3 })
//
//   // 3. Sajttäckande tak: kör kandidaterna för alla sidor i bygget. En typ får stå på högst andel × antal sidor
//   //    (minst 1); de sidor där typen väger mest får den. Samma indata ger alltid samma utfall.
//   const tak = typTak(kommuner, (k) => kandidater(k), { andel: 0.03, nyckel: (k) => k.kod });
//   tak.valj(k, { antal: 3 })     // sidans meningar, filtrerade mot taket
//   tak.tillatet(k.kod, "sent")   // true/false
//
//   // 4. Ordna sidans avsnitt efter vad som sticker ut (fasta avsnitt först/sist rörs inte).
//   ordnaAvsnitt(["tider", "karta", "jamforelse"], { jamforelse: 0.9, tider: 0.4 }, { forst: ["karta"] })
//
// Allt är deterministiskt: sortering sker på vikt, sedan på nyckel/typ/text med vanlig strängjämförelse (inte
// localeCompare), så att bygget blir detsamma på varje dator.

const NIVAER = [
  ["kommun", "i kommunen", 0.8],
  ["lan", "i länet", 0.9],
  ["riket", "i landet", 1],
];

const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const avrunda = (x, d = 3) => (Number.isFinite(x) ? Math.round(x * 10 ** d) / 10 ** d : x);

// Standardnormalens fördelningsfunktion (Abramowitz–Stegun 26.2.17, fel < 7,5e-8).
function phi(z) {
  if (!Number.isFinite(z)) return z > 0 ? 1 : 0;
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989422804014327 * Math.exp((-z * z) / 2);
  const p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z > 0 ? 1 - p : p;
}

function medianAv(s) {
  const n = s.length;
  return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null;
}

/** Jämför värdet mot en referens (array eller sammanfattning). Returnerar null om referensen saknas/är tom. */
function jamforNiva(varde, ref, { inkluderar = true, trosklar = { hog: 0.75, lag: 0.25 }, maxZ = 5 } = {}) {
  if (ref == null) return null;
  if (Array.isArray(ref)) {
    const xs = ref.filter((x) => typeof x === "number" && Number.isFinite(x));
    if (!xs.length && inkluderar) return null;
    // Värdet ska ingå en gång. Saknas det i arrayen (eller inkluderar: false) läggs det till.
    if (!inkluderar || !xs.includes(varde)) xs.push(varde);
    const n = xs.length;
    let over = 0, under = 0, lika = 0;
    for (const x of xs) x > varde ? over++ : x < varde ? under++ : lika++;
    const andra = lika - 1;
    const ovriga = n - 1;
    const percentil = ovriga > 0 ? (under + andra / 2) / ovriga : 0.5;
    const medel = xs.reduce((s, x) => s + x, 0) / xs.length;
    const sd = Math.sqrt(xs.reduce((s, x) => s + (x - medel) ** 2, 0) / xs.length);
    const z = sd > 0 ? Math.max(-maxZ, Math.min(maxZ, (varde - medel) / sd)) : 0;
    const median = medianAv([...xs].sort((a, b) => a - b));
    return {
      n,
      percentil,
      z,
      kvot: median ? varde / median : null,
      median,
      rang: over + 1, // 1 = högst
      rangNerifran: under + 1, // 1 = lägst
      delad: andra > 0,
      trosklar,
    };
  }
  const { median, p10, p90, n = null, min = null, max = null } = ref;
  if (typeof median !== "number") return null;
  // Tvådelad normalfördelning kring medianen: över medianen ligger p90 1,2816 standardavvikelser bort, under ligger
  // p10 lika långt. Snedfördelad data (vanligt för antal) blir då rätt i båda ändar: värdet p90 ger percentil 0,9.
  const kant = varde >= median ? p90 : p10;
  const sd = typeof kant === "number" ? Math.abs(kant - median) / 1.2816 : 0;
  const z = sd > 0 ? Math.max(-maxZ, Math.min(maxZ, (varde - median) / sd)) : varde === median ? 0 : Math.sign(varde - median) * maxZ;
  return {
    n,
    percentil: phi(z),
    z,
    kvot: median ? varde / median : null,
    median,
    rang: max != null && varde >= max ? 1 : null,
    rangNerifran: min != null && varde <= min ? 1 : null,
    delad: false,
    trosklar,
    p10,
    p90,
  };
}

/**
 * Hur sticker värdet ut mot kommun, län och riket?
 * @param {number} varde
 * @param {{kommun?: number[]|object, lan?: number[]|object, riket?: number[]|object}} referens
 * @param {{hog?: string, lag?: string, inkluderar?: boolean, trosklar?: {hog:number, lag:number}, topp?: number}} [opt]
 *   hog/lag: ord för etiketterna ("flest"/"färst", "senast"/"tidigast"); standard "högst"/"lägst".
 *   inkluderar: arrayerna innehåller värdet självt (standard true).
 *   topp: andel för "topp X %"/"botten X %" (standard 0,1).
 */
export function jamfor(varde, referens = {}, opt = {}) {
  const { hog = "högst", lag = "lägst", topp = 0.1 } = opt;
  const nivaer = {};
  const etiketter = [];
  let bast = null;
  for (const [nyckel, fras, vagning] of NIVAER) {
    const r = jamforNiva(varde, referens[nyckel], opt);
    if (!r) continue;
    const { hog: th, lag: tl } = r.trosklar;
    const riktning = r.percentil >= th ? "hog" : r.percentil <= tl ? "lag" : "normal";
    const e = [];
    if (r.n === 1) e.push(`enda ${fras}`);
    else {
      if (r.rang === 1 && !r.delad) e.push(`${hog} ${fras}`);
      else if (r.rang === 1 && r.delad) e.push(`delar ${hog} ${fras}`);
      if (r.rangNerifran === 1 && !r.delad && r.n >= 2) e.push(`${lag} ${fras}`);
      else if (r.rangNerifran === 1 && r.delad && r.n >= 2) e.push(`delar ${lag} ${fras}`);
      const tp = Math.round(topp * 100);
      const nOk = r.n == null || r.n >= Math.ceil(1 / topp);
      if (nOk && r.rang !== 1 && r.percentil >= 1 - topp) e.push(`topp ${tp} % ${fras}`);
      if (nOk && r.rangNerifran !== 1 && r.percentil <= topp) e.push(`botten ${tp} % ${fras}`);
    }
    // Styrka 0–1,25: avstånd från mitten (0 i mitten, 1 i ytterkant), viktad per nivå (riket väger mest), plus en
    // bonus för ett odelat ytterläge bland minst tre.
    const ytter = !r.delad && r.n >= 3 && (r.rang === 1 || r.rangNerifran === 1);
    const styrka = avrunda(Math.abs(2 * r.percentil - 1) * vagning + (ytter ? 0.25 : 0));
    nivaer[nyckel] = {
      n: r.n,
      percentil: avrunda(r.percentil),
      z: avrunda(r.z),
      kvot: avrunda(r.kvot),
      median: r.median,
      riktning,
      rang: r.rang,
      sist: r.rangNerifran,
      delad: r.delad,
      etiketter: e,
      styrka,
    };
    etiketter.push(...e);
    if (!bast || styrka > bast.styrka) bast = { nyckel, styrka, riktning };
  }
  return {
    varde,
    nivaer,
    etiketter,
    vikt: bast ? bast.styrka : 0,
    riktning: bast ? bast.riktning : "normal",
    starkast: bast ? bast.nyckel : null,
  };
}

const uppfyllt = (k) => (k.krav === undefined ? true : typeof k.krav === "function" ? !!k.krav() : !!k.krav);
const ordning = (a, b) => b.vikt - a.vikt || cmp(String(a.typ), String(b.typ)) || cmp(String(a.text), String(b.text));

/**
 * Väljer sidans starkaste kandidater.
 * @param {{typ: string, vikt: number, text: string, krav?: boolean|(() => boolean)}[]} kandidater
 * @param {{maxPerTyp?: number, antal?: number, minVikt?: number, tillatet?: (k) => boolean}} [opt]
 * @returns de valda kandidaterna, starkast först.
 */
export function valjKandidater(kandidater, { maxPerTyp = 1, antal = 3, minVikt = 0, tillatet = null } = {}) {
  const sett = new Set();
  const perTyp = new Map();
  const ut = [];
  const lista = (kandidater ?? []).filter((k) => k && Number.isFinite(k.vikt) && k.vikt > minVikt && uppfyllt(k)).sort(ordning);
  for (const k of lista) {
    if (ut.length >= antal) break;
    if (sett.has(k.text) || (perTyp.get(k.typ) ?? 0) >= maxPerTyp) continue;
    if (tillatet && !tillatet(k)) continue;
    sett.add(k.text);
    perTyp.set(k.typ, (perTyp.get(k.typ) ?? 0) + 1);
    ut.push(k);
  }
  return ut;
}

const standardNyckel = (s, i) => String(s?.id ?? s?.url ?? s?.kod ?? s?.slug ?? i);

/**
 * Sajttäckande tak för meningstyper.
 * @param {any[]} allaSidor alla sidor i bygget (ordningen spelar ingen roll)
 * @param {(sida) => {typ, vikt, text, krav?}[]} valjFn kandidaterna för en sida
 * @param {{andel?: number, min?: number, nyckel?: (sida, i) => string, undantag?: string[], minVikt?: number}} [opt]
 *   andel: högsta andel sidor per typ (standard 0,03); taket är max(min, floor(andel × antal sidor)).
 *   undantag: typer utan tak (t.ex. faktarader som ska stå på alla sidor).
 * @returns {{tak: number, tillatet(id, typ): boolean, valj(sida, opt?): object[], perTyp: Map<string, string[]>}}
 */
export function typTak(allaSidor, valjFn, { andel = 0.03, min = 1, nyckel = standardNyckel, undantag = [], minVikt = 0 } = {}) {
  const sidor = allaSidor ?? [];
  const tak = Math.max(min, Math.floor(andel * sidor.length));
  const fria = new Set(undantag);
  // Starkaste vikt per (typ, sida).
  const perTypSida = new Map();
  sidor.forEach((s, i) => {
    const id = String(nyckel(s, i));
    for (const k of valjFn(s) ?? []) {
      if (!k || !Number.isFinite(k.vikt) || k.vikt <= minVikt || !uppfyllt(k) || fria.has(k.typ)) continue;
      const m = perTypSida.get(k.typ) ?? new Map();
      if (!m.has(id) || k.vikt > m.get(id)) m.set(id, k.vikt);
      perTypSida.set(k.typ, m);
    }
  });
  const perTyp = new Map();
  for (const typ of [...perTypSida.keys()].sort(cmp)) {
    const vinnare = [...perTypSida.get(typ)].sort((a, b) => b[1] - a[1] || cmp(a[0], b[0])).slice(0, tak).map(([id]) => id);
    perTyp.set(typ, vinnare);
  }
  const ok = new Set([...perTyp].flatMap(([typ, ids]) => ids.map((id) => `${typ}\u0000${id}`)));
  const tillatet = (id, typ) => fria.has(typ) || ok.has(`${typ}\u0000${String(id)}`);
  const index = new Map(sidor.map((s, i) => [s, String(nyckel(s, i))]));
  return {
    tak,
    perTyp,
    tillatet,
    valj(sida, o = {}) {
      const id = index.get(sida) ?? String(nyckel(sida, -1));
      return valjKandidater(valjFn(sida), { minVikt, ...o, tillatet: (k) => tillatet(id, k.typ) && (!o.tillatet || o.tillatet(k)) });
    },
  };
}

/**
 * Ordnar avsnitten efter vikt (högst först). Lika vikt behåller ursprunglig ordning.
 * @param {(string|{id: string})[]} avsnitt
 * @param {Record<string, number>|Map<string, number>} vikter saknad vikt = 0
 * @param {{forst?: string[], sist?: string[]}} [opt] avsnitt som alltid står först/sist i given ordning
 *   (t.ex. svaret högst upp på en skyddad sida).
 */
export function ordnaAvsnitt(avsnitt, vikter = {}, { forst = [], sist = [] } = {}) {
  const id = (a) => (typeof a === "string" ? a : a?.id);
  const v = (a) => {
    const x = vikter instanceof Map ? vikter.get(id(a)) : vikter[id(a)];
    return Number.isFinite(x) ? x : 0;
  };
  const lista = [...(avsnitt ?? [])];
  const hitta = (ids) => ids.map((i) => lista.find((a) => id(a) === i)).filter(Boolean);
  const borjan = hitta(forst), slut = hitta(sist);
  const fasta = new Set([...borjan, ...slut]);
  const mitten = lista.map((a, i) => ({ a, i })).filter(({ a }) => !fasta.has(a))
    .sort((x, y) => v(y.a) - v(x.a) || x.i - y.i).map(({ a }) => a);
  return [...borjan, ...mitten, ...slut];
}
