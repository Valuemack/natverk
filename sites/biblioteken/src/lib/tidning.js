// Tidningsdesignen (ombyggnaden 2026-12-17): fakta och löptext för kommun-, enhets- och länssidorna.
//
// Allt räknas ur sajtens egna data: KB:s officiella statistik (data/kb-statistik.json), KB:s biblioteksdatabas med
// rättelser (src/site.js), SCB:s tätorter och OpenStreetMaps hållplatser (src/data/narhet.json). Ingen mening står
// utan en siffra eller en uppgift som gäller just den sidan.
//
// Löptexten byggs av satser med flera formuleringar. Vilken formulering en sida får avgörs av datan (över eller under
// riket, plats i länet, storlek) och av en fast nyckel (kommunkoden), så att samma byggnad inte står på mer än cirka
// 3 % av sidorna (SIDSTANDARD avsnitt 3). Kontrollen görs efter bygget med scripts/seo/kvalitet.mjs --andel 0.03.
import { KAT } from "../site.js";
import { KB, AR, RIKET, kbRad, nyckeltal, plats, lanTal, komma, heltal } from "./kb.js";
import { DAGAR, tolkaIntervall, harOppettider, oppetHelg, avstandKm, talText } from "@natverk/core/katalog.js";
import { fullVecka, veckoTimmar, senast, tidigast, kvallar, narhetFor, tatortFor, huvudbiblioteket, RIKET_TIDER, helgTimmar,
  medianTimmar, klock, timText, narmasteAndra, NARHET } from "./djup.js";

// ---- Format och val --------------------------------------------------------------------------------------------
export const t1 = (x) => komma(x, 1);
export const t0 = (x) => heltal(x);
export const hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return h >>> 0; };
/** Ett av alternativen, fast för nyckeln. */
export const valj = (nyckel, ...alt) => { const a = alt.flat().filter(Boolean); return a[hash(nyckel) % a.length]; };
export const forsta = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
export const lista = (x) => (x.length <= 1 ? x.join("") : `${x.slice(0, -1).join(", ")} och ${x.at(-1)}`);
export const procent = (a, b) => Math.round((a / b - 1) * 100);
export const kod = (k) => k.enheter.find((e) => e.extra?.kommunkod)?.extra.kommunkod ?? k.slug;
const ORDTAL = ["noll", "ett", "två", "tre", "fyra", "fem", "sex", "sju", "åtta", "nio", "tio", "elva", "tolv"];
export const antalOrd = (n, en = false) => (n >= 0 && n <= 12 ? (n === 1 && en ? "en" : ORDTAL[n]) : t0(n));

// ---- KB-mått ---------------------------------------------------------------------------------------------------
/** Måtten i nyckeltalsrutorna och länsjämförelsen. */
export const MATT = [
  { id: "besok", namn: "Besök per invånare", kort: "besök per invånare", fmt: t1 },
  { id: "lan", namn: "Lån per invånare", kort: "fysiska lån per invånare", fmt: t1 },
  { id: "kostnad", namn: "Kronor per invånare", kort: "kronor per invånare och år", fmt: (x) => `${t0(x)} kr` },
  { id: "eLan", namn: "E-lån per 1 000 invånare", kort: "e-lån per 1 000 invånare", fmt: t0 },
  { id: "aktiviteter", namn: "Aktiviteter per 1 000 invånare", kort: "programtillfällen per 1 000 invånare", fmt: t1 },
];
const KODER = JSON.parse(JSON.stringify(KAT.kommuner.map((k) => ({ namn: k.namn, lan: k.lanSlug }))));
const NT = new Map(KAT.kommuner.map((k) => [k.namn, nyckeltal(kbRad(k.namn))]));

/** Plats i länet (1 = högst) bland länets kommuner med uppgiften. */
export function lanPlats(k, falt) {
  const mitt = NT.get(k.namn)?.[falt];
  if (mitt == null) return null;
  const v = KODER.filter((x) => x.lan === k.lanSlug).map((x) => NT.get(x.namn)?.[falt]).filter((x) => x != null);
  return { plats: v.filter((x) => x > mitt).length + 1, av: v.length };
}
/** KB-uppgifterna för en kommun med jämförelser, eller null. */
export function kbKommun(k) {
  const r = kbRad(k.namn);
  const t = nyckeltal(r);
  if (!r || !t) return null;
  const lan = KAT.lan.find((l) => l.slug === k.lanSlug);
  return { r, t, lan, L: lan ? lanTal(lan.namn) : null, riket: (f) => plats(k.namn, f), lanet: (f) => lanPlats(k, f) };
}
/** Länsjämförelsen: varje mått med länets kommuner sorterade, högst först. */
export function lanJamforelse(lanSlug) {
  const lan = KAT.lan.find((l) => l.slug === lanSlug);
  return MATT.map((m) => ({
    ...m,
    rader: lan.kommuner.map((k) => ({ namn: k.namn, href: k.href, v: NT.get(k.namn)?.[m.id] ?? null })).filter((x) => x.v != null).sort((a, b) => b.v - a.v),
    riket: RIKET[m.id],
  }));
}

// ---- Ord för jämförelser -----------------------------------------------------------------------------------------
/** "38 procent fler än i riket" / "ungefär lika många som i riket". */
export function motRiket(v, ref, { mer = "fler", mindre = "färre", som = "som", nyckel = "" } = {}) {
  const p = procent(v, ref);
  if (Math.abs(p) < 4) return valj(nyckel + "lika", `ungefär lika många ${som} i riket`, `nästan exakt rikets nivå`, `i nivå med landet som helhet`);
  if (p >= 90) return valj(nyckel + "dubbel", `ungefär dubbelt så många ${som} i riket`, `nära det dubbla mot riket`);
  if (p <= -45) return valj(nyckel + "halv", `ungefär hälften så många ${som} i riket`, `runt halva rikets nivå`);
  return p > 0 ? `${p} procent ${mer} än i riket` : `${-p} procent ${mindre} än i riket`;
}
/** Plats i landet som ord, eller null nära mitten. */
export function landetOrd(p, nyckel) {
  if (!p) return null;
  const a = p.plats / p.av;
  if (p.plats === 1) return "högst i hela landet";
  if (p.plats === p.av) return "lägst i hela landet";
  if (a <= 0.05) return valj(nyckel, `bland de högsta i landet, plats ${p.plats} av ${p.av}`, `plats ${p.plats} bland landets ${p.av} kommuner`);
  if (a <= 0.25) return valj(nyckel, `i översta fjärdedelen av landets kommuner`, `plats ${p.plats} av ${p.av} i landet`);
  if (a >= 0.95) return valj(nyckel, `bland de lägsta i landet, plats ${p.plats} av ${p.av}`, `plats ${p.plats} av ${p.av}, nära botten i landet`);
  if (a >= 0.75) return valj(nyckel, `i nedersta fjärdedelen av landets kommuner`, `plats ${p.plats} av ${p.av} i landet`);
  return null;
}
/** Plats i länet som ord. */
export function lanetOrd(p, lan) {
  if (!p || p.av < 3) return null;
  if (p.plats === 1) return `högst i ${lan}`;
  if (p.plats === 2) return `näst högst i ${lan}`;
  if (p.plats === p.av) return `lägst i ${lan}`;
  if (p.plats === p.av - 1) return `näst lägst i ${lan}`;
  return `plats ${p.plats} av ${p.av} i ${lan}`;
}

// ---- Bibliotekskort: det som skiljer biblioteken åt -------------------------------------------------------------
const iv = (e, d) => tolkaIntervall(e.oppettider?.[d]);
const harHel = (e, d) => (iv(e, d) ?? []).length > 0;
const DAGORD = ["måndagar", "tisdagar", "onsdagar", "torsdagar", "fredagar", "lördagar", "söndagar"];
/** Etikett och särdrag för ett bibliotek jämfört med de andra i kommunen. */
export function sardrag(e, k) {
  const ut = [];
  const n = narhetFor(e), tat = tatortFor(e);
  const andra = k.enheter.filter((x) => x !== e);
  const medTider = k.enheter.filter(fullVecka);
  const status = e.extra?.status_kort ?? e.extra?.status ?? (e.extra?.tillfalligt_stangt ? "Tillfälligt stängt" : null);
  if (status) ut.push({ etikett: "Stängt", text: status });
  if (e.typ === "huvudbibliotek" && k.enheter.length > 1) ut.push({ etikett: "Huvudbibliotek" });
  if (e.extra?.meroppet === true) ut.push({ etikett: "Meröppet", text: typeof e.extra.meroppet_tider === "string" ? `Meröppet ${e.extra.meroppet_tider}` : "Meröppet med lånekort och kod" });
  if (fullVecka(e) && medTider.length >= 2) {
    const h = veckoTimmar(e);
    const max = Math.max(...medTider.map(veckoTimmar));
    if (h === max && medTider.filter((x) => veckoTimmar(x) === max).length === 1) ut.push({ etikett: "Längst öppet", text: `${timText(h)} tim/vecka, längst i kommunen` });
  }
  for (const [d, namn] of [["sun", "Söndagsöppet"], ["sat", "Lördagsöppet"]]) {
    if (harHel(e, d) && k.enheter.length >= 2 && andra.every((x) => iv(x, d) !== null && !harHel(x, d))) ut.push({ etikett: namn, text: d === "sun" ? "Enda söndagsöppna i kommunen" : "Enda lördagsöppna i kommunen" });
  }
  if (n.kb?.skol) ut.push({ etikett: "Folk- och skolbibliotek", text: n.kb.skola ? `Delar lokal med ${n.kb.skola}` : "Fungerar också som skolbibliotek" });
  const st = (n.hall ?? []).find((h) => h.typ === "tåg" || h.typ === "tunnelbana" || h.typ === "spårvagn");
  if (st && st.m <= 300) ut.push({ etikett: st.typ === "tåg" ? "Vid stationen" : st.typ === "tunnelbana" ? "Vid tunnelbanan" : "Vid spårvagnen", text: `${st.namn}, ${st.m} meter bort` });
  if (tat && k.enheter.length > 1) {
    const iTat = (NARHET.kommuner[tat.kod.slice(0, 4)] ?? []).find((x) => x.kod === tat.kod)?.bib ?? [];
    if (iTat.length === 1) ut.push({ etikett: "Ortens bibliotek", text: `Enda biblioteket i ${tat.namn}` });
  }
  const na = e.lat != null ? narmasteAndra(e) : null;
  if (na && na.km >= 15) ut.push({ etikett: "Långt till nästa", text: `Närmaste annat bibliotek: ${Math.round(na.km)} km` });
  if (fullVecka(e) && senast(e) >= 20 * 60) ut.push({ etikett: "Kvällsöppet", text: `Öppet till ${klock(senast(e))} som senast` });
  return ut;
}
/** Kort fakta för ett bibliotek: timmar, öppna dagar, senast, hållplats. */
export function kortFakta(e) {
  const f = [];
  if (fullVecka(e)) {
    const h = veckoTimmar(e);
    const dagar = DAGAR.filter((d) => harHel(e, d)).length;
    f.push(`${timText(h)} tim/vecka`, `${dagar} ${dagar === 1 ? "dag" : "dagar"} i veckan`);
  }
  const hp = (narhetFor(e).hall ?? [])[0];
  if (hp) f.push(`${hp.namn} ${hp.m} m`);
  return f;
}

// ---- Veckobilden ---------------------------------------------------------------------------------------------------
/** Meröppettider per dag ur en sträng som "alla dagar 7–22" eller ett tidsobjekt. */
export function meroppetPerDag(e) {
  const m = e.extra?.meroppet === true ? e.extra.meroppet_tider : null;
  if (!m) return null;
  if (typeof m === "object") return Object.fromEntries(DAGAR.map((d) => [d, tolkaIntervall(m[d]) ?? []]));
  const s = String(m).toLowerCase();
  const tid = s.match(/(\d{1,2})(?:[.:](\d{2}))?\s*[–-]\s*(\d{1,2})(?:[.:](\d{2}))?/);
  if (!tid) return null;
  const iv2 = [[+tid[1] * 60 + +(tid[2] ?? 0), +tid[3] * 60 + +(tid[4] ?? 0)]];
  if (/alla dagar|varje dag|årets alla/.test(s)) return Object.fromEntries(DAGAR.map((d) => [d, iv2]));
  return null;
}
/** Rader för veckobilden: [{ dag, namn, bemannat: [[a,b]], mer: [[a,b]], text }], skalan (start, slut) i minuter. */
export function veckobild(e) {
  if (!harOppettider(e)) return null;
  const mer = meroppetPerDag(e);
  const NAMN = { mon: "Mån", tue: "Tis", wed: "Ons", thu: "Tor", fri: "Fre", sat: "Lör", sun: "Sön" };
  const rader = DAGAR.map((d) => {
    const b = iv(e, d);
    const m = mer?.[d] ?? [];
    const txt = b === null ? "Okänt" : !b.length ? (m.length ? `Meröppet ${klock(m[0][0])}–${klock(m[0][1])}` : "Stängt") : b.map(([x, y]) => `${klock(x)}–${klock(y)}`).join(", ");
    return { dag: d, namn: NAMN[d], bemannat: b ?? [], mer: m, text: txt };
  });
  const alla = rader.flatMap((r) => [...r.bemannat, ...r.mer]);
  if (!alla.length) return null;
  const start = Math.min(8 * 60, Math.floor(Math.min(...alla.map(([a]) => a)) / 60) * 60);
  const slut = Math.max(20 * 60, Math.ceil(Math.min(24 * 60, Math.max(...alla.map(([, b]) => b))) / 60) * 60);
  return { rader, start, slut, harMer: rader.some((r) => r.mer.length) };
}

// ---- Senaste kontroll ---------------------------------------------------------------------------------------------
/** Datum då uppgifterna senast stämdes av mot källorna (scripts/datakonflikter.mjs, ombyggnaden 2026-12-17). */
export const KONTROLL = "2026-12-17";
export const KONTROLL_TEXT = "17 december 2026";
