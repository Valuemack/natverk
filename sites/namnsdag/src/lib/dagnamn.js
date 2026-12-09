// Namnen som har haft namnsdag på ett datum sedan 1901, och var de finns i almanackan i dag.
// Bygger på periodtabellen ur svenska Wikipedias datumartiklar (data/wikipedia-namnsdagshistorik.json, CC BY-SA 4.0),
// dagens namnlängd (Isof) och SCB:s namnstatistik 2020. Meningarna väljs efter hur mycket de säger om just det här
// datumet (högst tre), så att datumsidorna inte får samma meningar med nya namn: en mening tas bara med när datan för
// dagen sticker ut, och jämförelser görs mot årets alla dagar.
import { DAGAR, ALLA_NAMN, AR, VARIANTER, SCB_ALLA, dagText, lista, tal, genitiv } from "../site.js";
import { scb, lankTill } from "./namndata.js";
import { historikDag } from "./vag1.js";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

// Datumsidor i tidigare tester i seo-test.json (test- och kontrollsidor) får inte de här ändringarna, så att de
// pågående mätningarna inte störs. Gäller alla grupper utom den här ändringens egen.
const EGEN_GRUPP = "datumsidor-historia-2026-12-08";
const MAN = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];
const TESTFIL = join(process.cwd(), "seo-test.json");
const FRYSTA = new Set((existsSync(TESTFIL) ? JSON.parse(readFileSync(TESTFIL, "utf8")) : [])
  .filter((g) => g.namn !== EGEN_GRUPP).flatMap((g) => [...g.test, ...g.kontroll])
  .map((u) => new URL(u).pathname.match(/^\/(\d+)-([a-z]+)\/$/)).filter(Boolean)
  .map((m) => `${String(MAN.indexOf(m[2]) + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}`));
/** Får datumsidan den nya titeln, svaret och avsnittet om namnens historia? */
export const nyDatumsida = (k) => !FRYSTA.has(k);

// Wikidata (CC0): förnamn som räknas som samma namn, bara namnets egen post ("said to be the same as", P460).
const WDN = (() => { const f = join(process.cwd(), "data", "wikidata-namn.json"); return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")).namn : {}; })();
// Ilse (kortform av Elisabet) står i Wikidata som samma namn som Isabella – granskaren bedömde paret som tveksamt.
const EJ_SAMMA = new Set(["Ilse"]);
const prefix = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i; };
const samma = (n) => (EJ_SAMMA.has(n) ? [] : WDN[n]?.samma ?? []);
const NAMN = /^[A-ZÅÄÖ][a-zåäöéüè]+(?:-[A-ZÅÄÖ][a-zåäöéüè]+)?$/;
// Bara riktiga förnamn: finns i namnlängden eller i SCB:s namnstatistik. Högtider som Wikipedia listar i samma
// kolumn ("Valborgsmässoafton", "Juldagen", "(vart fjärde år) Skottdagen") räknas inte.
const ALMANACKA = new Map(ALLA_NAMN.map((n) => [n.namn, n]));
const arNamn = (x) => NAMN.test(x) && (ALMANACKA.has(x) || !!SCB_ALLA[x]);
const VARIANT = new Map(VARIANTER.map((v) => [v.namn, v.huvud]));
const namnI = (s) => s.split(/\s*,\s*(?:och\s+)?|\s+och\s+|\s+samt\s+/).map((x) => x.trim()).filter(arNamn);

// Perioder från 1901 (då den moderna namnlängden började). Wikipedia skriver dem på flera sätt: "1901–1985",
// "2000", "Från 2001" och "Från–1993" (= från 1993). Äldre perioder ("Före 1901", "1700-talet–1900") tas inte med.
function tolka(p) {
  const fran = p.period.match(/^Från\s*[–-]?\s*(\d{4})$/);
  if (fran) return { period: p.period, fran: +fran[1], till: null, namn: namnI(p.namn) };
  const r = p.period.match(/^(\d{4})(?:\s*[–-]\s*(\d{4}))?$/);
  if (r) return { period: p.period, fran: +r[1], till: +(r[2] ?? r[1]), namn: namnI(p.namn) };
  return null;
}
/** Perioder från 1901 för en dag, med överlapp rättade: [{ fran, till, namn: [..] }] (till null = pågår). */
export function perioder(k) {
  const per = (historikDag(k)?.perioder ?? []).map(tolka).filter((p) => p && p.fran >= 1901);
  // Överlapp i Wikipedias tabell: "2001–2026: Sibylla" + "Från 2001: Sibylla och Cassandra" betyder från 2027;
  // "2001–2027: Erika" + "Från 2027: Erika och Eira" betyder att den första perioden slutar 2026.
  for (const f of per.filter((p) => p.till === null)) {
    for (const r of per) if (r !== f && r.till !== null && r.fran >= f.fran) f.fran = Math.max(f.fran, r.till + 1);
    for (const r of per) if (r !== f && r.till !== null && r.fran < f.fran && r.till >= f.fran) r.till = f.fran - 1;
  }
  return per.sort((a, b) => a.fran - b.fran);
}
const ORDTAL = ["noll", "ett", "två", "tre", "fyra", "fem", "sex", "sju", "åtta", "nio", "tio"];
const ord = (n) => ORDTAL[n] ?? String(n);
// Dagens namn enligt namnlängden (Isof), också namn som tillkommer 2027 (fran).
const PA_DAG = new Map(DAGAR.map((k) => [k, new Set(ALLA_NAMN.filter((n) => n.datum === k).map((n) => n.namn))]));

// Perioder som följer direkt på varandra slås ihop: 1901–1985, 1986–1992 och 1993–2000 blir 1901–2000.
const tidsrum = (xs) => {
  const ihop = [];
  for (const p of [...xs].sort((a, b) => a.fran - b.fran)) {
    const f = ihop.at(-1);
    if (f && f.till !== null && p.fran === f.till + 1) f.till = p.till; else ihop.push({ fran: p.fran, till: p.till });
  }
  return lista(ihop.map((p) => (p.till ? (p.till === p.fran ? `${p.fran}` : `${p.fran}–${p.till}`) : `sedan ${p.fran}`)));
};

/** Namn som har haft dagen sedan 1901 men inte har den i dag: [{ namn, tid, idag, fran, variant, href, barare }] */
function lamnade(k) {
  const nu = PA_DAG.get(k);
  const per = perioder(k);
  // En stavningsvariant vars huvudform har dagen i dag (Kristofer – Kristoffer 15 mars) har inte lämnat dagen.
  return [...new Set(per.flatMap((p) => p.namn))].filter((n) => !nu.has(n) && !(ALMANACKA.has(n) ? false : nu.has(VARIANT.get(n)?.namn))).map((n) => {
    const a = ALMANACKA.get(n), v = VARIANT.get(n);
    return { namn: n, tid: tidsrum(per.filter((p) => p.namn.includes(n))), idag: a?.datum ?? null, fran: a?.fran ?? null,
      variant: !a && v ? v : null,
      // Ett namn utanför almanackan kan firas inofficiellt samma dag bara när namnets egen Wikidata-post (inte den
      // omvända riktningen) räknar ett av dagens almanacksnamn som samma namn (Marie – Maria, Tommy – Tomas). Ingen
      // annan dag anges: den omvända riktningen och andra dagar gav fel par (Lola – Ola, Tina – Elsa).
      // Har dagen flera sådana namn väljs det som liknar namnet mest (längst gemensam början): Sofie – Sofia, inte Sonja.
      inofficiell: !a && !v ? samma(n).filter((x) => nu.has(x)).sort((x, y) => prefix(n, y) - prefix(n, x)).map((x) => ({ namn: x, datum: k }))[0] ?? null : null,
      href: lankTill(n), barare: scb(n)?.tilltal ?? 0 };
  }).sort((a, b) => b.barare - a.barare);
}

// Jämförelser mot årets alla dagar. Meningarna nedan tas bara med när dagen hör till de mest utmärkande, så att
// samma mening inte står på många sidor. Tabellen bär resten.
const ANTAL = new Map(DAGAR.map((k) => [k, new Set(perioder(k).flatMap((p) => p.namn)).size]));
const FLER = (k) => [...ANTAL.values()].filter((x) => x > ANTAL.get(k)).length;
const OFORANDRAD = new Set(DAGAR.filter((k) => {
  const p = perioder(k);
  return p.length >= 3 && p[0].fran === 1901 && p[0].namn.length > 0 && p.every((x) => x.namn.join() === p[0].namn.join());
}));
const LAMNADE = new Map(DAGAR.map((k) => [k, lamnade(k)]));
// Gränser som gör att bara de mest utmärkande dagarna får meningen (räknat över alla dagar, inte en fast siffra).
const topp = (xs, n) => [...xs].sort((a, b) => b - a)[n - 1] ?? Infinity;
const GRANS_FLYTT = topp([...LAMNADE.values()].map((l) => l.find((r) => r.idag && !r.fran)?.barare ?? 0), 15);
const GRANS_BORTA = topp([...LAMNADE.values()].map((l) => l.find((r) => !r.idag && !r.variant && !r.inofficiell)?.barare ?? 0), 15);

/** Namnen på dagen sedan 1901: { rader, meningar } eller null. */
export function dagensNamnHistoria(k) {
  const per = perioder(k);
  if (per.length < 2) return null;
  const dt = dagText(k);
  const rader = LAMNADE.get(k);
  const kand = [];
  const flytt = rader.find((r) => r.idag && !r.fran);
  if (flytt && flytt.barare >= GRANS_FLYTT && flytt.barare > 0)
    kand.push({ v: Math.log10(flytt.barare), m: `${flytt.namn}, som ${tal(flytt.barare)} personer har som tilltalsnamn (SCB 2020), hade namnsdag den ${dt} ${flytt.tid} och har i dag namnsdag den ${dagText(flytt.idag)}.` });
  const borta = rader.find((r) => !r.idag && !r.variant && !r.inofficiell);
  if (borta && borta.barare >= GRANS_BORTA && borta.barare > 0)
    kand.push({ v: Math.log10(borta.barare), m: `${borta.namn} hade namnsdag den ${dt} ${borta.tid} och finns inte i dagens namnlängd. ${tal(borta.barare)} personer har ${borta.namn} som tilltalsnamn (SCB 2020).` });
  const fler = FLER(k);
  if (fler <= 3) kand.push({ v: 5 - fler, m: `Sedan 1901 har ${ord(ANTAL.get(k))} olika namn haft namnsdag den ${dt}. ${fler === 0 ? "Ingen annan dag har haft fler." : `Bara ${ord(fler)} av årets dagar har haft fler.`}` });
  if (OFORANDRAD.has(k) && OFORANDRAD.size <= 20) kand.push({ v: 4, m: `${lista(per[0].namn)} har haft dagen sedan 1901 utan att något namn har lagts till eller tagits bort, som på bara ${ord(OFORANDRAD.size)} av årets dagar.` });
  return { rader, meningar: kand.sort((a, b) => b.v - a.v).slice(0, 2).map((x) => x.m) };
}

/** Krok till titeln ("förr Melkers dag"): ett enda namn som hade dagen från 1901, inte har den i dag och har minst
 *  2 000 bärare. Annars null. */
export function tidigareNamn(k) {
  const p = perioder(k).find((x) => x.fran === 1901);
  if (!p) return null;
  // Samma varianttest som i lamnade: Kristofer har inte lämnat 15 mars, där Kristoffer har dagen.
  const gamla = p.namn.filter((n) => !PA_DAG.get(k).has(n) && !(!ALMANACKA.has(n) && PA_DAG.get(k).has(VARIANT.get(n)?.namn)));
  if (gamla.length !== 1 || (scb(gamla[0])?.tilltal ?? 0) < 2000) return null;
  return { namn: gamla[0], krok: `förr ${genitiv(gamla[0])} dag` };
}
