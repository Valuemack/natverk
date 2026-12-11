// Namnsdagssajten: data, slugs och hjälpfunktioner för alla sidor.
import { idagStockholm, iso, datum, plusDagar, veckodag, MANADER, VECKODAGAR, dagarMellan, isoVecka } from "@natverk/core/datum.js";
// Datan importeras som JSON så att Vite buntar in den (filerna kan bytas ut utan kodändringar).
import NL from "../data/namnlangd.json";
import SCB from "../data/scb.json";
// De stora SCB-filerna läses med fs vid bygget (en Vite-import av dem gav "heap out of memory").
import { readFileSync } from "node:fs";
import { join } from "node:path";
const lasData = (f) => JSON.parse(readFileSync(join(process.cwd(), "data", f), "utf8"));
/** Alla tilltals- och förnamn 2020 (SCB): { namn: [tilltalK, tilltalM, förnamnK, förnamnM, tilltal2000] } */
export const SCB_ALLA = lasData("scb-alla.json").namn;

export const IDAG = idagStockholm();
export const AR = IDAG.getUTCFullYear();
export const UPPDATERAD = iso(IDAG);
export { MANADER, VECKODAGAR };

export const SITE = {
  tema: "namnsdag",
  tagline: "Vem har namnsdag idag?",
  tjanstText: "Oberoende namnsdagskalender · Namnlängden enligt Isof · Namnstatistik från SCB",
  kallor: ["Institutet för språk och folkminnen (namnlängden)", "SCB:s statistikdatabas (namnstatistik, CC0)"],
  namn: "Namnsdagar idag",
  visningsnamn: "namnsdagaridag.se",
  url: "https://namnsdagaridag.se",
  beskrivning: "Vem har namnsdag idag? Alla namnsdagar i den svenska almanackan dag för dag, när varje namn har namnsdag och hur många som bär namnet enligt SCB.",
  organisation: "namnsdagaridag.se",
  kontakt: "info@namnsdagaridag.se",
  farg: "#7a2e5a",
  meny: [
    { namn: "Idag", href: "/" },
    { namn: "Alla namn A–Ö", href: "/alla-namn/" },
    { namn: "Månader", href: "/januari/" },
    { namn: "Nya namn", href: "/nya-namn/" },
    { namn: "Namn utan namnsdag", href: "/namn-utan-namnsdag/" },
    { namn: "Om namnsdagar", href: "/namnsdag/" },
  ],
  sidfot: [
    { namn: "Om namnsdagaridag.se", href: "/om/" },
    { namn: "Källor och metod", href: "/om/#kallor" },
    { namn: "Integritet och cookies", href: "/om/#integritet" },
  ],
  sidfotText: "Namnlängden fastställs av Namnlängdskommittén och publiceras av Institutet för språk och folkminnen. Antal bärare kommer från SCB. Sajten är en oberoende tjänst och inte knuten till Svenska Akademien, Isof eller SCB.",
  natverk: [],
};

// ---------- Slugs ----------
const TRANSLIT = { å: "a", ä: "a", ö: "o", é: "e", è: "e", ü: "u", æ: "a", ø: "o" };
export const slug = (s) => s.toLowerCase().replace(/[åäöéèüæø]/g, (c) => TRANSLIT[c]).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const pad = (n) => String(n).padStart(2, "0");
/** "03-01" → { m: 3, d: 1 } */
export const delMmdd = (k) => { const [m, d] = k.split("-").map(Number); return { m, d }; };
export const mmddAv = (dt) => `${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
/** "3 januari" */
export const dagText = (k) => { const { m, d } = delMmdd(k); return `${d} ${MANADER[m - 1]}`; };
/** URL för en dag: /3-januari/ */
export const dagHref = (k) => { const { m, d } = delMmdd(k); return `/${d}-${MANADER[m - 1]}/`; };
export const manadHref = (m) => `/${MANADER[m - 1]}/`;
export const namnHref = (n) => (samman2Mal(n) ?? (SAMMANSLAGNA.has(n) ? `${dagHref(SAMMANSLAGNA.get(n))}#${SLUG_AV.get(n) ?? slug(n)}` : `/namn/${SLUG_AV.get(n) ?? slug(n)}/`));

// ---------- Namnlängden ----------
/** Alla namn, även de som tillkommer senare (fran = första året). */
// Marta/Märta och Marit/Märit skulle få samma slug – namnet med prickar får då ae/oe/aa (/namn/maerta/).
const LANG_TRANSLIT = { å: "aa", ä: "ae", ö: "oe" };
const enkla = new Set(NL.namn.filter((n) => slug(n.namn) === n.namn.toLowerCase()).map((n) => slug(n.namn)));
const unikSlug = (namn) => {
  const s = slug(namn);
  return s !== namn.toLowerCase() && enkla.has(s) ? slug(namn.toLowerCase().replace(/[åäö]/g, (c) => LANG_TRANSLIT[c])) : s;
};
export const ALLA_NAMN = NL.namn.map((n) => ({ ...n, slug: unikSlug(n.namn), scb: SCB.namn[n.namn] ?? null }));
const SLUG_AV = new Map(ALLA_NAMN.map((n) => [n.namn, n.slug]));
/** Almanacksnamn utan egen namnsida – sidan skulle bli tunn. De visas i ett eget avsnitt (#slug) på sin datumsida,
 *  och den gamla adressen 301-omdirigeras dit. Gäller namn som SCB inte redovisar alls och namn med högst två datablock. */
// Dessutom almanacksnamn med högst två unika datablock (beräknas av scripts/11-omdirigeringar.mjs före bygget).
const SAMMAN_FIL = (() => { try { return lasData("sammanslagna.json").namn ?? {}; } catch { return {}; } })();
// Sammanslagning efter Search Console (ägaren 2026-12-03): namnsidor utan visningar på 90 dagar som inte är test- eller
// kontrollsidor. Listan tas fram av scripts/16-sammanslagning.mjs och ligger fryst i data/sammanslagning-gsc.json.
// NAMNSDAG_FORE_GSC=1 ger sajten som den var före sammanslagningen (används av skriptet när förslaget räknas om).
// Sammanslagning omgång 2 (ägaren 2026-12-11, .hemligt/analys/SAMMANSLAGNING-2-BRIEF.md): dubbelnamn och ovanliga namnformer
// som inte når 1 000 ord blir avsnitt (#slug) på dubbelnamnssidan eller på sidan där huvudformen finns. src/data/sammanslagningar.json.
export const SAMMAN2 = (() => { if (process.env.NAMNSDAG_FORE_GSC) return []; try { return JSON.parse(readFileSync(join(process.cwd(), "src", "data", "sammanslagningar.json"), "utf8")); } catch { return []; } })();
export const GSC_SAMMAN = (() => {
  if (process.env.NAMNSDAG_FORE_GSC) return {};
  let o; try { o = lasData("sammanslagning-gsc.json").namn ?? {}; } catch { o = {}; }
  const alm = new Set(ALLA_NAMN.map((n) => n.namn));
  for (const s of SAMMAN2) o[s.namn] ??= { typ: alm.has(s.namn) ? "namn" : "sida", mal: s.till, omg2: true };
  return o;
})();
/** Målet (sida#ankare) för ett namn som slagits ihop i omgång 2, eller null. */
export const samman2Mal = (n) => (GSC_SAMMAN[n]?.typ === "sida" ? GSC_SAMMAN[n].mal : null);
/** Almanacksnamn som slagits ihop med datumsidan efter Search Console-granskningen. */
export const GSC_ALM = new Set(Object.entries(GSC_SAMMAN).filter(([, x]) => x.typ === "namn").map(([n]) => n));
export const SAMMANSLAGNA = new Map(ALLA_NAMN.filter((n) => !SCB_ALLA[n.namn] || SAMMAN_FIL[n.namn] || GSC_ALM.has(n.namn)).map((n) => [n.namn, n.datum]));
export const NAMN_KALLA = NL.kalla;
export const ANDRINGAR = NL.andringar;
export const UTAN_NAMN = NL.utanNamn;
/** Dagens namn mitt i en mening: "juldagen", men "Marie bebådelsedag (vårfrudagen)" och "Johannes Döparens dag". */
export const helgnamn = (s) => (s ?? "").replace(/^(?!Marie |Johannes |Kristi |Sveriges |Gustav |Nelson |FN|EU)./, (c) => c.toLowerCase()).replace(/\((\p{Lu})/u, (_, c) => `(${c.toLowerCase()}`);

/** Gäller namnet ett visst år? */
export const giltigt = (n, ar = AR) => !n.fran || ar >= n.fran;

/** Alla 366 dagar (mm-dd) i kalenderordning. */
export const DAGAR = Array.from({ length: 366 }, (_, i) => mmddAv(plusDagar(datum(2024, 1, 1), i)));

/** Namn på en dag ett visst år (bara de som gäller det året). */
export const namnPaDag = (k, ar = AR) => ALLA_NAMN.filter((n) => n.datum === k && giltigt(n, ar));
/** Namn som tillkommer på dagen efter det aktuella året. */
export const kommandeNamnPaDag = (k, ar = AR) => ALLA_NAMN.filter((n) => n.datum === k && !giltigt(n, ar));

/** "Alfred och Alfrida", "Kasper, Melker och Baltsar" */
export const lista = (xs) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} och ${xs.at(-1)}`);

/** Nästa förekomst av mm-dd från ett datum (idag räknas). Skottdagen hoppar till nästa skottår. */
export function nastaDatum(k, fran = IDAG) {
  const { m, d } = delMmdd(k);
  for (let ar = fran.getUTCFullYear(); ar < fran.getUTCFullYear() + 9; ar++) {
    const dt = datum(ar, m, d);
    if (dt.getUTCMonth() !== m - 1) continue; // 29 feb finns inte detta år
    if (dt >= fran) return dt;
  }
  return null;
}

/** Veckodag för dagen under kommande år: [{ ar, dag }] */
export function kommandeAr(k, antal = 6) {
  const { m, d } = delMmdd(k);
  const ut = [];
  for (let ar = AR; ut.length < antal && ar < AR + 30; ar++) {
    const dt = datum(ar, m, d);
    if (dt.getUTCMonth() !== m - 1) continue;
    ut.push({ ar, dag: veckodag(dt), dt });
  }
  return ut;
}

export const fore = (k) => DAGAR[(DAGAR.indexOf(k) + 365) % 366];
export const efter = (k) => DAGAR[(DAGAR.indexOf(k) + 1) % 366];

// ---------- Allmänna flaggdagar och helgdagar som infaller på fast datum ----------
// Förordning (1982:270) om allmänna flaggdagar och lag (1989:253) om allmänna helgdagar.
export const FASTA_DAGAR = {
  "01-01": "nyårsdagen (röd dag och allmän flaggdag)",
  "01-06": "trettondedag jul (röd dag)",
  "01-28": "kungens namnsdag (allmän flaggdag)",
  "03-12": "kronprinsessans namnsdag (allmän flaggdag)",
  "04-30": "kungens födelsedag (allmän flaggdag) och valborgsmässoafton",
  "05-01": "första maj (röd dag och allmän flaggdag)",
  "06-06": "Sveriges nationaldag (röd dag och allmän flaggdag)",
  "07-14": "kronprinsessans födelsedag (allmän flaggdag)",
  "08-08": "drottningens namnsdag (allmän flaggdag)",
  "10-24": "FN-dagen (allmän flaggdag)",
  "11-06": "Gustav Adolfsdagen (allmän flaggdag)",
  "12-10": "Nobeldagen (allmän flaggdag)",
  "12-23": "drottningens födelsedag (allmän flaggdag)",
  "12-24": "julafton",
  "12-25": "juldagen (röd dag och allmän flaggdag)",
  "12-26": "annandag jul (röd dag)",
  "12-31": "nyårsafton",
};

// ---------- SCB ----------
export const SCB_KALLA = SCB.kalla;
export const SCB_TOTALT = { namn: SCB.antalTilltalsnamn2020, personer: SCB.personerMedTilltalsnamn2020 };
const summa = (x) => (x ? (x.K ?? 0) + (x.M ?? 0) : 0);
/** Antal med namnet som tilltalsnamn 2020 (kvinnor + män). */
export const barare = (n) => summa(n.scb?.tilltal2020);
export const tal = (x) => Number(x).toLocaleString("sv-SE");
export const st = (x, en, fler) => `${tal(x)} ${x === 1 ? en : fler}`;

/** Kort mening om antal bärare, eller null. */
export function bararText(n) {
  const b = barare(n);
  if (!b) return null;
  return `${tal(b)} personer i Sverige har ${n.namn} som tilltalsnamn (SCB 2020)`;
}

// ---------- Namn som saknas i almanackan ----------
// Alla tilltalsnamn med minst 1 000 bärare 2020 som inte står i almanackan får en egen sida.
// Stavningsvarianter (Thomas/Tomas, Carl/Karl, Sarah/Sara) kan firas på almanacksnamnets dag
// (språkligt samhöriga namn, jfr Isofs utökade namnlista). Övriga har gemensam namnsdag 1 januari.
export const MIN_BARARE = 1000;
const norm = (s) => s.toLowerCase().replace(/chr/g, "kr").replace(/th/g, "t").replace(/ph/g, "f")
  .replace(/ck/g, "k").replace(/c(?![eiy])/g, "k").replace(/h$/, "").replace(/w/g, "v");
const ALM_NORM = new Map();
for (const n of ALLA_NAMN) if (!ALM_NORM.has(norm(n.namn))) ALM_NORM.set(norm(n.namn), n);
/** Stavningsnyckel för att hitta liknande namn (Matilda/Mathilda, Rebecka/Rebecca, Gustav/Gustaf). */
// Dubbla bokstäver slås ihop utom ii/ee (finska Riitta och Leena är egna namn, inte Rita och Lena).
export const stavNyckel = (s) => norm(slug(s)).replace(/([^ie])\1/g, "$1").replace(/-/g, "").replace(/f$/, "v");
const ALM_NYCKEL = new Map();
for (const n of ALLA_NAMN) if (!ALM_NYCKEL.has(stavNyckel(n.namn))) ALM_NYCKEL.set(stavNyckel(n.namn), n);
const ALM_VARIANT = new Map(ALLA_NAMN.flatMap((n) => (n.varianter ?? []).map((v) => [v, n])));
// En variant måste oftast bäras av samma kön som almanacksnamnet (Janne är inte en form av Jane).
const sammaKon = (x, n) => {
  if (!n) return null;
  const t = n.scb?.tilltal2020;
  if (!t) return n;
  return (x.kvinnor >= x.man) === ((t.K ?? 0) >= (t.M ?? 0)) ? n : null;
};
const ALM_NAMN = new Set(ALLA_NAMN.map((n) => n.namn));
const anvSlug = new Set(ALLA_NAMN.map((n) => n.slug));
/** Alla vanliga namn utan egen namnsdag, flest bärare först: { namn, antal, kvinnor, man, slug, huvud|null } */
export const UTAN_NAMNSDAG = Object.entries(SCB_ALLA)
  .map(([namn, a]) => ({ namn, kvinnor: a[0], man: a[1], antal: a[0] + a[1] }))
  .filter((x) => x.antal >= MIN_BARARE && !x.namn.includes(" ") && !ALM_NAMN.has(x.namn))
  .sort((a, b) => b.antal - a.antal || a.namn.localeCompare(b.namn, "sv"))
  .map((x) => ({ ...x, slug: slug(x.namn), huvud: ALM_VARIANT.get(x.namn) ?? sammaKon(x, ALM_NORM.get(norm(x.namn)) ?? ALM_NYCKEL.get(stavNyckel(x.namn))) }))
  // Två namn med samma slug (René/Rene): bara det vanligaste får sida, det andra nämns som stavning.
  .filter((x) => x.slug && !anvSlug.has(x.slug) && anvSlug.add(x.slug));
/** Stavningsvarianter av almanacksnamn (kan firas på huvudnamnets dag). */
export const VARIANTER = UTAN_NAMNSDAG.filter((x) => x.huvud);
/** Namn utan namnsdag som inte är en stavningsvariant (gemensam namnsdag 1 januari). */
export const UTAN_VARIANT = UTAN_NAMNSDAG.filter((x) => !x.huvud);
/** Variant för ett almanacksnamn: [{ namn, antal }] */
export const varianterTill = (n) => VARIANTER.filter((v) => v.huvud.namn === n.namn);

// ---------- Antal namn i almanackan ----------
export const ANTAL_NU = ALLA_NAMN.filter((n) => giltigt(n)).length;
export const ANTAL_SEN = ALLA_NAMN.length;
export const NYA_AR = Math.max(...ALLA_NAMN.map((n) => n.fran ?? 0));

// ---------- Språkhjälp ----------
/** Genitiv: Linus → Linus, Max → Max, Inez → Inez, Anna → Annas. */
export const genitiv = (namn) => (/[sxz]$/i.test(namn) ? namn : `${namn}s`);
/** Andel i hela procent ("under 1" för små andelar). */
export const procent = (del, hel) => { const p = (del / hel) * 100; return p > 0 && p < 1 ? "under 1" : String(Math.round(p)); };
/** Kön som andelar: "92 procent kvinnor och 8 procent män". */
export function konAndel(K = 0, M = 0) {
  const s = K + M;
  if (!s) return null;
  if (!M) return "100 procent kvinnor";
  if (!K) return "100 procent män";
  return K >= M ? `${procent(K, s)} procent kvinnor och ${procent(M, s)} procent män` : `${procent(M, s)} procent män och ${procent(K, s)} procent kvinnor`;
}

export { iso, datum, plusDagar, veckodag, dagarMellan, isoVecka };

/**
 * Metabeskrivning på 140–160 tecken: delarna läggs till i ordning så länge texten ryms inom 160
 * tecken, och slutar när den nått 145. Längre första del kortas av Layout (kortaBesk).
 */
export function beskriv(...delar) {
  const d = delar.flat().filter(Boolean).map((x) => String(x).trim());
  let t = d.shift() ?? "";
  for (const x of d) {
    if (t.length >= 145) break;
    if ((t + " " + x).length <= 160) t += " " + x;
  }
  return t;
}

/** Året för den utskrivbara kalendern som länkas: nästa år från oktober, annars innevarande. */
export const KALENDER_AR = IDAG.getUTCMonth() >= 9 ? AR + 1 : AR;
export const kalenderHref = (y = KALENDER_AR) => `/namnsdagar-${y}/`;
