// Fördjupning 2026-12-09: mer belagd fakta längre ned på datum- och namnsidorna. Titel, H1, meta och svaret högst
// upp rörs inte. Allt räknas ur data som redan finns i data/:
//   wikipedia-namnsdagshistorik.json  almanackans perioder per dag (svenska Wikipedia, CC BY-SA 4.0)
//   wikidata-namnsdagar.json          namnsdag i andra länder (Wikidata P1750, CC0)
//   wikidata-namn.json                kön och språk för förnamnet (Wikidata, CC0)
//   scb-alla.json, nyfodda-alla.json  antal bärare 2000/2020 och nyfödda 1998–2022 (SCB, CC0)
// Meningar används bara där dagen eller namnet sticker ut mot alla andra (högst cirka 3 % av sidorna per
// meningstyp); resten visas som tabeller.
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { DAGAR, ALLA_NAMN, AR, SAMMANSLAGNA, giltigt, namnPaDag, kommandeNamnPaDag, dagText, tal, lista } from "../site.js";
import { scb, nyfodda, medelalder, trend, utlandskaDagar, ursprung } from "./namndata.js";
import { perioder } from "./dagnamn.js";
import { historikDag, VAG1_NAMN, faktaNamn } from "./vag1.js";

const las = (f, std) => { const p = join(process.cwd(), "data", f); return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : std; };
const WDN = las("wikidata-namn.json", { namn: {}, hamtad: null });
export const WDN_KALLA_HAMTAD = WDN.hamtad;

// ---------- Ett namns dagar i almanackan sedan 1901 (ur alla 366 datumartiklar) ----------
// PER_NAMN: namn → [{ k, fran, till }] (till null = pågår). FORE_1901: namn → Set(k) för dagar där namnet stod före 1901.
const PER_NAMN = new Map();
const FORE_1901 = new Map();
const lagg = (m, n, v) => (m.get(n) ?? m.set(n, []).get(n)).push(v);
const NAMN_RE = /^[A-ZÅÄÖ][a-zåäöéüè]+(?:-[A-ZÅÄÖ][a-zåäöéüè]+)?$/;
for (const k of DAGAR) {
  for (const p of perioder(k)) for (const n of p.namn) lagg(PER_NAMN, n, { k, fran: p.fran, till: p.till });
  for (const p of historikDag(k)?.perioder ?? []) {
    const ar = p.period.match(/(\d{4})/g)?.map(Number) ?? [];
    const fore = /^Före 1901$/.test(p.period) || (ar.length && Math.max(...ar) <= 1900 && !/^Från/.test(p.period));
    if (!fore) continue;
    for (const n of p.namn.split(/\s*,\s*(?:och\s+)?|\s+och\s+|\s+samt\s+|\s+eller\s+/).map((x) => x.trim()).filter((x) => NAMN_RE.test(x)))
      (FORE_1901.get(n) ?? FORE_1901.set(n, new Set()).get(n)).add(k);
  }
}
// Perioder som följer direkt på varandra på samma dag slås ihop (1901–1985 + 1986–1992 → 1901–1992).
for (const [n, xs] of PER_NAMN) {
  const ut = [];
  for (const p of [...xs].sort((a, b) => a.k.localeCompare(b.k) || a.fran - b.fran)) {
    const f = ut.at(-1);
    if (f && f.k === p.k && f.till !== null && p.fran <= f.till + 1) f.till = p.till === null ? null : Math.max(f.till, p.till);
    else ut.push({ ...p });
  }
  PER_NAMN.set(n, ut.sort((a, b) => a.fran - b.fran || a.k.localeCompare(b.k)));
}
// Året namnet först infördes i almanackan enligt Wikipedias noter. Bara tre säkra mönster i samma mening som ordet
// "infördes" (inte "återinfördes"): "1772 infördes det …", "infördes … på dagens datum 1812" och "infördes [där/det]
// [definitivt] 1901". Årtal med "-tal" (1400-talsupprorsledaren, 1100-talet) och årtal i inskott om helgon, kungar och
// händelser (till minne av …, som …, den 24 april 1880) tas aldrig. Hellre inget år än ett osäkert.
const INFORT_RAD = new Map();
const AR_RE = "(1[5-9][0-9][0-9]|20[0-9][0-9])(?![0-9-])";
const MENING = /(?<=[.])\s+/;
const INF_A = new RegExp(`(?<![0-9])${AR_RE} infördes`);
const INF_B = new RegExp(`(?<![\\p{L}])infördes[^.]*?på dagens datum ${AR_RE}`, "u");
const INF_C = new RegExp(`(?<![\\p{L}])infördes(?:(?:det|där|definitivt|i almanackan))* ${AR_RE}`, "u");
for (const k of DAGAR) for (const x of historikDag(k)?.noter ?? []) {
  for (const men of x.text.split(MENING)) {
    if (!/(?<![\p{L}])infördes/u.test(men)) continue;
    const m = men.match(INF_A) ?? men.match(INF_B) ?? men.match(INF_C);
    if (!m) continue;
    const ar = +m[1];
    if (ar > AR + 1) continue;
    const f = INFORT_RAD.get(x.namn);
    if (!f || ar < f.ar) INFORT_RAD.set(x.namn, { ar, text: String(ar), k });
  }
}
// "Före 1901" ur noterna också: "Namnet fanns före 1901 tidvis på 17 februari."
const MANAD = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];
const DAG_RE = new RegExp(`på ([0-9]{1,2}) (${MANAD.join("|")})`, "g");
const NOT_FORE = new Map();
for (const k of DAGAR) for (const x of historikDag(k)?.noter ?? []) {
  for (const men of x.text.split(MENING)) {
    if (!/före 1901/.test(men)) continue;
    for (const d of men.matchAll(DAG_RE)) {
      const kk = `${String(MANAD.indexOf(d[2]) + 1).padStart(2, "0")}-${d[1].padStart(2, "0")}`;
      if (DAGAR.includes(kk)) (NOT_FORE.get(x.namn) ?? NOT_FORE.set(x.namn, new Set()).get(x.namn)).add(kk);
    }
  }
}
const tid = (p) => (p.till === null ? (p.fran > AR ? `från ${p.fran}` : `sedan ${p.fran}`) : p.till === p.fran ? `${p.fran}` : `${p.fran}–${p.till}`);

/** Namnets dagar i almanackan: { rader: [{ k, tid }], fore: [k], infort } eller null om namnet aldrig stått där. */
// Svenska Wikipedia saknar periodtabell för några dagar (bl.a. 11–22 mars och 1–14 september). Står namnet i dagens
// namnlängd på en sådan dag läggs dagen till som "i dag" (Isof), utan startår.
const ALM = new Map(ALLA_NAMN.map((n) => [n.namn, n]));
export const DAGAR_UTAN_PERIODER = DAGAR.filter((k) => !(historikDag(k)?.perioder?.length));
export function almanacksHistorik(namn) {
  const rader = (PER_NAMN.get(namn) ?? []).map((p) => ({ k: p.k, tid: tid(p), fran: p.fran, till: p.till }));
  const a = ALM.get(namn);
  if (a && !rader.some((r) => r.k === a.datum && r.till === null))
    rader.push({ k: a.datum, tid: a.fran && a.fran > AR ? `från ${a.fran}` : "i dag", fran: a.fran ?? null, till: null, utanStart: true });
  const fore = [...new Set([...(FORE_1901.get(namn) ?? []), ...(NOT_FORE.get(namn) ?? [])])].sort();
  // Infördesåret visas bara när det säger något som perioderna inte säger: att namnet kom in före den första perioden
  // (oftast 1901). Ett år som krockar med perioderna, eller ett år från 1901 för ett namn som stod där före 1901, tas bort.
  const minFran = Math.min(...rader.filter((r) => r.fran).map((r) => r.fran));
  const v = INFORT_RAD.get(namn);
  const infort = v && v.ar < minFran && !(v.ar >= 1901 && fore.length) ? v : null;
  if (!rader.length && !fore.length) return null;
  return { rader, fore, infort, dagar: new Set(rader.map((r) => r.k)).size };
}

// ---------- Wikipedias noter om namnen på en dag ----------
// Noterna är fria texter (CC BY-SA 4.0). Många är nästan likadana ("Namnet infördes på dagens datum 1901 och har
// funnits där sedan dess."), så en not visas bara när varje mening i den är ovanlig: samma meningstyp (egennamn → X,
// siffror → #, som i kvalitetsspärren) finns i högst 8 av alla noter. Då säger noten något som bara gäller det namnet.
const normal = (s) => s.split(/\s+/).map((w, i) => (i > 0 && /^[A-ZÅÄÖÉ]/.test(w) ? "X" : w)).join(" ").toLowerCase()
  .replace(/\d+([.,:]\d+)*/g, "#").replace(/x( x)+/g, "x").replace(/[^\p{L}#x ]/gu, "").replace(/\s+/g, " ").trim();
const meningarI = (t) => t.split(/(?<=[.!?])\s+/).filter(Boolean);
const TYPER = new Map();
for (const k of DAGAR) for (const x of historikDag(k)?.noter ?? []) for (const m of meningarI(x.text)) TYPER.set(normal(m), (TYPER.get(normal(m)) ?? 0) + 1);
const ovanlig = (text) => meningarI(text).every((m) => (TYPER.get(normal(m)) ?? 0) <= 8 || normal(m).split(" ").length < 6);
// Noten visas bara när den förklarar varför namnet kom till dagen (till minne av, för att hedra …), högst 60 ord.
const VARFOR = /till minne av|för att hedra|hedersbetygelse|som en hyllning|till ära|på grund av|eftersom|som ersättning för|personifikation/;
/** Wikipedias not om namnet på dagen k, om den är ovanlig: { namn, text, url } eller null. */
export function notOm(namn, k) {
  const d = historikDag(k);
  const x = d?.noter?.find((y) => y.namn === namn);
  return x && ovanlig(x.text) && VARFOR.test(x.text) && x.text.trim().split(/[ ]+/).length <= 60 ? { namn, text: x.text.trim(), url: d.url, k } : null;
}
// Noten citeras på ETT ställe: namnsidan, och datumsidan länkar dit. Datumsidorna har redan mycket ordagrann
// Wikipediatext (Födda, Det hände), så där skulle en not ta dem över taket på 15 procent ordagrann text per sida.
// På namnsidan räknas citatet om namnets ursprung med, mot sidans ord vid omskrivningen 2026-12-03 (sidorna kan bara
// växa, så det är en undre gräns). Namn utan egen sida (sammanslagna) och testsidor där våg 1-texten redan berättar
// varför namnet kom till dagen får ingen not.
const ORD_SIDA = las("namnsidor-ord.json", { ord: {} }).ord;
const antalOrd = (t) => (t ?? "").split(/[ ]+/).filter(Boolean).length;
export function notPaNamnsida(namn, k, slug) {
  if (SAMMANSLAGNA.has(namn) || (VAG1_NAMN.has(slug) && faktaNamn(namn)?.almanacka)) return null;
  const x = notOm(namn, k), sida = ORD_SIDA[`/namn/${slug}/`];
  if (!x || !sida) return null;
  return antalOrd(ursprung(namn)?.ursprung) + antalOrd(x.text) <= 0.15 * sida ? x : null;
}
/** Dagens namn (och 2027-namnen) vars not visas på namnsidan: datumsidan länkar dit. */
export const noterPaDag = (k) => [...namnPaDag(k), ...kommandeNamnPaDag(k)].filter((n) => notPaNamnsida(n.namn, k, n.slug)).map((n) => n.namn);

// ---------- Namnet i Wikidata ----------
/** { kon, sprak } ur Wikidata (CC0) eller null. */
export function wikidataNamn(namn) {
  const x = WDN.namn[namn];
  if (!x) return null;
  const KON = { man: "mansnamn", kvinna: "kvinnonamn" };
  const kon = [...new Set((x.kon ?? []).map((k) => KON[k] ?? null).filter(Boolean))];
  // Språken visas bara när de säkert gäller samma namn: ett enda förnamnsobjekt i Wikidata, eller svenska bland språken.
  // Samma stavning kan annars vara flera olika namn (Dan: koreanska, kinesiska och japanska).
  const sprak = (x.wikidata?.length === 1 || (x.sprak ?? []).includes("svenska")) ? x.sprak ?? [] : [];
  return kon.length || sprak.length ? { kon: kon.length === 2 ? "både mans- och kvinnonamn" : kon[0] ?? null, sprak } : null;
}

// ---------- Nyfödda per kön ----------
/** Andel flickor bland nyfödda 1998–2022 när båda könen förekommer: { K, M, andelK } eller null. */
export function nyfoddaKon(namn) {
  const s = nyfodda(namn);
  const K = s.reduce((a, r) => a + r.K, 0), M = s.reduce((a, r) => a + r.M, 0);
  return K && M ? { K, M, andelK: K / (K + M) } : null;
}

// ---------- Datumsidor: namnen i siffror ----------
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const NYF_SIST = (namn) => nyfodda(namn).at(-1) ?? null;
/** Siffror för ett namn på datumsidan. */
export function namnSiffror(n) {
  const s = scb(n.namn), serie = nyfodda(n.namn), a = medelalder(n.namn);
  const topp = serie.reduce((x, r) => (r.x > (x?.x ?? 0) ? r : x), null);
  return {
    n, s, alder: a?.total ?? null, nyfSist: serie.at(-1) ?? null, topp, tr: trend(serie),
    forandring: s?.t2000 && s.tilltal ? (s.tilltal - s.t2000) / s.t2000 : null,
  };
}
// Mått per dag (dagens namn, inte 2027-namnen), för att välja meningar som bara står på de mest utmärkande dagarna.
const MATT = new Map(DAGAR.map((k) => {
  const ns = namnPaDag(k).filter((n) => scb(n.namn));
  const t20 = sum(ns.map((n) => scb(n.namn).tilltal)), t00 = sum(ns.map((n) => scb(n.namn).t2000));
  const nyf = sum(ns.map((n) => NYF_SIST(n.namn)?.x ?? 0));
  const vikt = ns.map((n) => ({ a: medelalder(n.namn)?.total, b: scb(n.namn).tilltal })).filter((x) => x.a && x.b);
  const alder = vikt.length && sum(vikt.map((x) => x.b)) >= 1000 ? sum(vikt.map((x) => x.a * x.b)) / sum(vikt.map((x) => x.b)) : null;
  return [k, { t20, t00, nyf, alder, utv: t00 >= 1000 ? (t20 - t00) / t00 : null }];
}));
const GRANS = 10; // högst 10 av 366 dagar per meningstyp (2,7 %)
const rangAv = (falt, stigande = false) => {
  const xs = [...MATT].filter(([, m]) => m[falt] !== null && m[falt] > 0 || (falt === "utv" && m[falt] !== null)).sort((a, b) => (stigande ? a[1][falt] - b[1][falt] : b[1][falt] - a[1][falt]));
  return { plats: new Map(xs.map(([k], i) => [k, i + 1])), av: xs.length };
};
const R_T20 = rangAv("t20"), R_NYF = rangAv("nyf"), R_GAML = rangAv("alder"), R_UNG = rangAv("alder", true), R_UPP = rangAv("utv"), R_NER = rangAv("utv", true);
const ORD = ["", "en", "två", "tre", "fyra", "fem", "sex", "sju", "åtta", "nio", "tio"];
const bara = (p) => (p === 1 ? null : p - 1);
/** Förändring i hela procent utan tecken, samma avrundning i meningar och tabeller (−37,5 % → 38). */
export const pctTal = (x) => Math.round(Math.abs(x) * 100);
/** Förändring med tecken för tabeller: under en halv procent med en decimal (−0,4 %), noll som "oförändrat". */
export const pctText = (x) => {
  const p = Math.abs(x) * 100, t = x < 0 ? "−" : "+";
  if (p < 0.05) return "oförändrat";
  return p < 0.5 ? `${t}${p.toFixed(1).replace(".", ",")} %` : `${t}${Math.round(p)} %`;
};
const procentTal = (x) => `${pctTal(x)} procent`;
const DAGAR_MED_NAMN = DAGAR.filter((k) => namnPaDag(k).length).length;

/** Upp till två meningar om vad som utmärker dagens namn jämfört med årets alla dagar. */
export function dagensUtmarkande(k) {
  const m = MATT.get(k), dt = dagText(k), kand = [];
  const fler = (p, av) => (bara(p) === null ? `ingen annan av årets ${tal(DAGAR_MED_NAMN)} dagar med namn har högre` : `bara ${ORD[bara(p)] ?? tal(bara(p))} av årets ${tal(DAGAR_MED_NAMN)} dagar med namn har högre`);
  const p1 = R_T20.plats.get(k);
  if (p1 && p1 <= GRANS) kand.push({ v: GRANS - p1 + 2, m: `Namnen den ${dt} bärs som tilltalsnamn av ${tal(m.t20)} personer (SCB 2020) – ${fler(p1, R_T20.av).replace("högre", "fler")}.` });
  const p2 = R_NYF.plats.get(k);
  if (p2 && p2 <= GRANS) kand.push({ v: GRANS - p2 + 1.5, m: `År 2022 fick ${tal(m.nyf)} nyfödda ett av namnen som tilltalsnamn – ${p2 === 1 ? "fler än för någon annan dag i almanackan" : `bara ${ORD[p2 - 1] ?? tal(p2 - 1)} ${p2 === 2 ? "dag" : "dagar"} i almanackan hade fler`} (SCB).` });
  const p3 = R_GAML.plats.get(k), p4 = R_UNG.plats.get(k);
  if (p3 && p3 <= GRANS) kand.push({ v: GRANS - p3 + 1, m: `Medelåldern bland dem som bär namnen den ${dt} är ${String(Math.round(m.alder * 10) / 10).replace(".", ",")} år (SCB 2020), ${p3 === 1 ? "högst av alla dagar i almanackan" : `${p3 === 2 ? "näst" : `${tal(p3)}:e`} högst av alla dagar i almanackan`}.` });
  if (p4 && p4 <= GRANS) kand.push({ v: GRANS - p4 + 1, m: `Den som bär ett av namnen den ${dt} är i snitt ${String(Math.round(m.alder * 10) / 10).replace(".", ",")} år (SCB 2020), ${p4 === 1 ? "lägst medelålder av alla dagar i almanackan" : `${p4 === 2 ? "näst" : `${tal(p4)}:e`} lägst av alla dagar i almanackan`}.` });
  const p5 = R_UPP.plats.get(k), p6 = R_NER.plats.get(k);
  if (p5 && p5 <= GRANS && m.utv > 0) kand.push({ v: GRANS - p5 + 1, m: `Från 2000 till 2020 ökade antalet bärare av namnen den ${dt} med ${procentTal(m.utv)}, från ${tal(m.t00)} till ${tal(m.t20)} – ${p5 === 1 ? "mest av alla dagar" : `${p5 === 2 ? "näst" : `${tal(p5)}:e`} mest av alla dagar`} i almanackan.` });
  if (p6 && p6 <= GRANS && m.utv < 0) kand.push({ v: GRANS - p6 + 1, m: `Från 2000 till 2020 minskade antalet bärare av namnen den ${dt} med ${procentTal(m.utv)}, från ${tal(m.t00)} till ${tal(m.t20)} – ${p6 === 1 ? "störst minskning av alla dagar" : `${p6 === 2 ? "näst" : `${tal(p6)}:e`} störst minskning av alla dagar`} i almanackan.` });
  return kand.sort((a, b) => b.v - a.v).slice(0, 2).map((x) => x.m);
}

// ---------- Datumsidor: namnsdag samma datum i andra länder (Wikidata P1750) ----------
const PER_DAG_UTL = new Map();
for (const n of ALLA_NAMN) for (const x of utlandskaDagar(n.namn)) if (x.land !== "Sverige") lagg(PER_DAG_UTL, x.datum, { land: x.land, namn: n.namn });
/** Almanacksnamn som enligt Wikidata har namnsdag samma datum i andra länder: [{ land, namn: [..] }] */
export function andraLanderPaDag(k) {
  const xs = PER_DAG_UTL.get(k) ?? [];
  const lander = [...new Set(xs.map((x) => x.land))].sort((a, b) => a.localeCompare(b, "sv"));
  return lander.map((land) => ({ land, namn: [...new Set(xs.filter((x) => x.land === land).map((x) => x.namn))] }));
}

/** Dagens namn (och 2027-namnen) som har haft andra dagar i almanackan: [{ namn, rader, fore, infort }] */
export function dagensNamnFlyttade(k) {
  return [...namnPaDag(k), ...kommandeNamnPaDag(k)].map((n) => ({ n, h: almanacksHistorik(n.namn) }))
    .filter((x) => x.h && (x.h.rader.some((r) => r.k !== k) || x.h.fore.some((d) => d !== k) || x.h.infort || notPaNamnsida(x.n.namn, k, x.n.slug)))
    .map((x) => ({ ...x, not: !!notPaNamnsida(x.n.namn, k, x.n.slug) }));
}

export { giltigt };

// ---------- Månadssidor ----------
const manadAv = (k) => +k.slice(0, 2);
/** Fördjupning för en månad: nyfödda 2022, störst förändring 2000–2020, dagar med flest bärare, namn som flyttats. */
export function manadsFordjupning(m) {
  const namn = ALLA_NAMN.filter((n) => manadAv(n.datum) === m);
  const nyf = namn.map((n) => ({ n, x: NYF_SIST(n.namn)?.x ?? 0 })).filter((x) => x.x > 0).sort((a, b) => b.x - a.x).slice(0, 10);
  const utv = namn.filter((n) => giltigt(n)).map((n) => ({ n, s: scb(n.namn) })).filter((x) => x.s && x.s.t2000 >= 500 && x.s.tilltal > 0)
    .map((x) => ({ ...x, f: (x.s.tilltal - x.s.t2000) / x.s.t2000 }));
  const upp = [...utv].sort((a, b) => b.f - a.f).slice(0, 5), ner = [...utv].sort((a, b) => a.f - b.f).slice(0, 5);
  const dagar = DAGAR.filter((k) => manadAv(k) === m).map((k) => ({ k, ns: namnPaDag(k), t: sum(namnPaDag(k).map((n) => scb(n.namn)?.tilltal ?? 0)) }))
    .filter((d) => d.t > 0).sort((a, b) => b.t - a.t).slice(0, 5);
  // Namn som i dag har dag i månaden men sedan 1901 haft en dag i en annan månad, och tvärtom.
  const flytt = [];
  for (const [nm, rader] of PER_NAMN) {
    const nu = ALM.get(nm);
    const iManad = rader.filter((r) => manadAv(r.k) === m && r.till !== null);
    if (nu && manadAv(nu.datum) === m) {
      const forr = rader.filter((r) => manadAv(r.k) !== m && r.till !== null);
      if (forr.length) flytt.push({ namn: nm, forr: forr.map((r) => ({ k: r.k, tid: tid(r) })), nu: nu.datum, riktning: "in" });
    } else if (iManad.length) {
      // Står namnet inte i almanackan men är en stavning av ett almanacksnamn (Christer – Krister) visas den dagen.
      const hv = nu ? null : VARIANTER.find((v) => v.namn === nm)?.huvud ?? null;
      flytt.push({ namn: nm, forr: iManad.map((r) => ({ k: r.k, tid: tid(r) })), nu: nu?.datum ?? null, variant: hv ? { namn: hv.namn, datum: ALM.get(hv.namn)?.datum ?? hv.datum } : null, riktning: "ut" });
    }
  }
  const b = (x) => scb(x.namn)?.tilltal ?? 0;
  const flyttIn = flytt.filter((x) => x.riktning === "in").sort((a, c) => b(c) - b(a));
  const flyttUt = flytt.filter((x) => x.riktning === "ut").sort((a, c) => b(c) - b(a));
  return { nyf, upp, ner, dagar, flyttIn, flyttUt, barare: b };
}

// ---------- Firas samma dag (korsordsfrågor som "firar med Jonatan", "jämte Yngve 4 bokstäver") ----------
import { VARIANTER } from "../site.js";
const bokstaver = (n) => n.replace(/[^\p{L}]/gu, "").length;
/** Namn som firas samma dag som almanacksnamnet alm på dag k, delat i två: i dag (dagens namn, 2027-namn och stavningar
 *  som firas på dagen) och förr (namn som delat dagen med alm under en avslutad period sedan 1901).
 *  { idag: [{ namn, bokstaver, varfor }], forr: [{ namn, bokstaver, tid }] } */
export function firasSamma(alm, k, utom) {
  const idag = new Map(), forr = new Map();
  const lagg2 = (namn, varfor) => { if (namn !== utom && !idag.has(namn)) idag.set(namn, { namn, bokstaver: bokstaver(namn), varfor }); };
  for (const n of namnPaDag(k, Math.max(AR, ALM.get(alm)?.fran ?? 0))) lagg2(n.namn, "namnsdag samma dag");
  for (const n of kommandeNamnPaDag(k)) lagg2(n.namn, `samma dag från ${n.fran}`);
  for (const n of [alm, ...namnPaDag(k).map((x) => x.namn)]) for (const v of VARIANTER.filter((x) => x.huvud.namn === n)) lagg2(v.namn, `stavning av ${n}`);
  for (const p of perioder(k)) if (p.namn.includes(alm) && p.till !== null) for (const n of p.namn) {
    if (n === utom || n === alm || idag.has(n)) continue;
    const f = forr.get(n) ?? forr.set(n, { namn: n, bokstaver: bokstaver(n), p: [] }).get(n);
    const sist = f.p.at(-1);
    // Perioder som följer direkt på varandra slås ihop (1986–1992 + 1993–2000 → 1986–2000).
    if (sist && p.fran <= sist.till + 1) sist.till = Math.max(sist.till, p.till); else f.p.push({ fran: p.fran, till: p.till });
  }
  return { idag: [...idag.values()], forr: [...forr.values()].map(({ p, ...x }) => ({ ...x, tid: p.map(tid).join(", ") })) };
}

// ---------- Stavningen med accent (Jose – José) ----------
// Bara för namn som saknar egna personer i Wikidata men har en stavning med accent med minst 500 bärare: där lånas
// personerna från den stavningen, och sidan visar båda stavningarnas siffror bredvid varandra (SCB).
import { SCB_ALLA, ALLA_NAMN as ALM_LISTA } from "../site.js";
import { accentForm, ursprungRa } from "./namndata.js";
let MAN2000 = null;
/** Placering bland mansnamn år 2000: namn med fler män än kvinnor bland bärarna 2020, ordnade efter tilltalsnamn 2000. */
function mansPlats2000(namn) {
  MAN2000 ??= new Map(Object.entries(SCB_ALLA).filter(([, x]) => x[1] > 0 && x[1] >= x[0] && x[4] > 0).sort((a, b) => b[1][4] - a[1][4]).map(([n], i) => [n, i + 1]));
  return MAN2000.get(namn) ?? null;
}
let MAN2020 = null;
function mansPlats2020(namn) {
  MAN2020 ??= new Map(Object.entries(SCB_ALLA).filter(([, x]) => x[1] > 0 && x[1] >= x[0]).sort((a, b) => b[1][1] - a[1][1]).map(([n], i) => [n, i + 1]));
  return MAN2020.get(namn) ?? null;
}
export function stavningMedAccent(namn) {
  const form = accentForm(namn);
  const a = form ? scb(form) : null, b = scb(namn);
  if (!a || !b || (a.tilltal ?? 0) < 500) return null;
  const rad = (n, s) => ({ namn: n, s, p2000: s.M >= s.K ? mansPlats2000(n) : null, p2020: s.M >= s.K ? mansPlats2020(n) : null });
  const nyf = nyfodda(form).filter((r) => r.x > 0);
  // "José kan också vara en vänskaplig kortform för kvinnonamnet Josefina" – bara om det namnet står i almanackan.
  const kf = (ursprungRa(namn) ?? ursprungRa(form) ?? "").match(/kortform för kvinnonamnet ([A-ZÅÄÖ][a-zåäö]+) i ([a-zåäö]+ länder)/);
  const kort = kf ? ALM_LISTA.find((n) => n.namn === kf[1]) : null;
  return { form, rader: [rad(namn, b), rad(form, a)], nyf, kortform: kort ? { namn: kort.namn, datum: kort.datum, var: kf[2] } : null };
}
