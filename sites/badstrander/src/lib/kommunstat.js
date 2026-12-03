// Siffror för kommun- och länssidorna, räknade ur HaV:s öppna data i KAT.
// Allt räknas lat (vid första anrop), eftersom rost.js importerar den här filen och site.js i sin tur importerar
// rost.js. Därför används KAT aldrig på modulnivå här.
import { KAT, IDAG } from "../site.js";
import { iso } from "@natverk/core/datum.js";
import { grannkommuner, invanarePer, FOLK_SVERIGE } from "@natverk/core/katalog.js";

export const text = (e) => [e.extra?.beskrivning, e.extra?.sammanfattning].filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
const alla = (e) => [e.extra?.klassificering, ...(e.extra?.klassificeringar ?? [])].filter(Boolean);
export const klassAr = (e, ar) => alla(e).find((k) => k.ar === ar)?.klass ?? null;
export const kortKlass = (k) => (k ?? "–").replace(/ kvalitet$/i, "").replace("Tillfredställande", "Tillfredsställande").replace("Klassificering pågår", "Pågår");
const RIKTIG = /utmärkt|bra kvalitet|tillfreds|tillfredställ|dålig/i;
export const giltigTemp = (t) => typeof t === "number" && t >= 1 && t <= 32;
export const median = (v) => {
  if (!v.length) return null;
  const s = [...v].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
export const grad = (t, d = 1) => (t == null ? "–" : `${t.toFixed(d).replace(".", ",")} °C`);
export const pct = (a, b, d = 0) => (b ? `${((100 * a) / b).toFixed(d).replace(".", ",")} %` : "–");
export const andel = (a, b) => (b ? a / b : null);
export const tal = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const MAN = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];
export const datumText = (d) => (d ? `${+d.slice(8, 10)} ${MAN[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}` : "–");
export const datumKort = (d) => (d ? `${+d.slice(8, 10)} ${MAN[+d.slice(5, 7) - 1]}` : "–");

// Det kommunerna själva nämner i sina beskrivningar. Negationer ("ingen brygga", "toalett saknas") räknas bort.
const nej = (ord) => new RegExp(`(ingen|inga|inget|saknar|ej|inte)\\s+(\\S+\\s+){0,2}${ord}|${ord}\\S*\\s+(saknas|finns (ej|inte))`, "i");
const har = (re, neg) => (e) => re.test(text(e)) && !(neg && nej(neg).test(text(e)));
export const SAKER = [
  { id: "sand", namn: "Sandstrand", test: har(/sandstrand|sandig strand|sandbotten/i) },
  { id: "klippor", namn: "Klippbad", test: har(/klippbad|klippor|klipphällar|berghällar|hällar/i) },
  { id: "brygga", namn: "Brygga", test: har(/brygga|bryggor/i, "brygg") },
  { id: "hopptorn", namn: "Hopptorn", test: har(/hopptorn/i, "hopptorn") },
  { id: "langgrunt", namn: "Långgrunt", test: har(/långgrund|grunt vatten|grund strand|barnvänlig/i) },
  { id: "toalett", namn: "Toalett", test: har(/toalett|wc\b|torrdass|utedass|dass/i, "toalett") },
  { id: "tillganglig", namn: "Tillgänglighetsanpassad", test: har(/tillgänglighetsanpassad|handikappanpassad|rullstol|\bramp(en|er)?\b|badramp|badrullstol|tillgänglig för (rörelsehindrade|funktionsnedsatta|personer med|rullstol)/i) },
  { id: "grill", namn: "Grillplats", test: har(/grill/i, "grill") },
  { id: "servering", namn: "Kiosk/servering", test: har(/kiosk|servering|kafé|café|restaurang/i, "kiosk") },
  { id: "livboj", namn: "Räddningsutrustning", test: har(/livboj|räddningsstege|livräddningsutrustning|räddningsutrustning|hjärtstartare/i) },
  { id: "camping", namn: "Camping", test: har(/camping/i) },
  { id: "bastu", namn: "Bastu", test: har(/bastu/i, "bastu") },
];
export const HUNDBAD = /hundbad|hundstrand|hundbadplats|badplats för hundar|hundar får bada|kopplade hundar är välkomna/i;
export const HUNDFORBUD = /hundförbud|förbud för hundar|hundar (är )?(förbjudna|inte tillåtna|ej tillåtna)|förbjudet att (bada|ta med|rasta) hund|hundar får (ej|inte)|inga hundar/i;
// Kommunens text nämner Blå flagg (Håll Sverige Rents miljömärkning). Året står oftast inte, så det redovisas bara som omnämnande.
export const BLAFLAGG = /blå flagg|blue flag/i;
export const NAKEN =/nakenbad|naturistbad|nudistbad|naturister/i;
export const KALLBADHUS = /kallbadhus|kallis\b/i;
export const LIVRADDARE = (e) => /livräddare|badvakter|havslivräddare|livräddarbevakad|livräddarbevakning/i.test(text(e)) && !/förekommer ej|obevakad/i.test(text(e));

/** Prov med giltiga datum, med badplatsen bifogad. */
const prov = (e) => (e.extra?.senaste_prov ?? []).filter((p) => p.datum).map((p) => ({ ...p, e }));
const blom = (p) => p.algblomning === "Blomning";
const algBedomd = (p) => p.algblomning === "Blomning" || p.algblomning === "Ingen blomning";
const utmarktAndel = (lista, ar) => {
  const kl = lista.map((e) => klassAr(e, ar)).filter((k) => k && RIKTIG.test(k));
  return { n: kl.length, utm: kl.filter((k) => /utmärkt/i.test(k)).length, dalig: kl.filter((k) => /dålig/i.test(k)).length };
};
const manadsMedian = (pp, m) => median(pp.filter((p) => p.datum.slice(5, 7) === m && giltigTemp(p.vattentemp)).map((p) => p.vattentemp));

let G = null;
/** Riks- och länssiffror, räknade en gång. */
export function globalt() {
  if (G) return G;
  const E = KAT.enheter;
  const klassAren = [...new Set(E.flatMap((e) => alla(e).filter((k) => RIKTIG.test(k.klass)).map((k) => k.ar)))].sort((a, b) => b - a);
  const ar = klassAren[0];
  const P = E.flatMap(prov);
  const provAr = [...new Set(P.map((p) => +p.datum.slice(0, 4)))].sort((a, b) => a - b);
  const otjAr = Object.fromEntries(provAr.map((y) => { const q = P.filter((p) => +p.datum.slice(0, 4) === y && p.bedomning); return [y, { n: q.length, otj: q.filter((p) => /otjänligt/i.test(p.bedomning)).length, anm: q.filter((p) => /anmärkning/i.test(p.bedomning)).length }]; }));
  const A = P.filter(algBedomd);
  const lan = Object.fromEntries(KAT.lan.map((l) => {
    const le = l.kommuner.flatMap((k) => k.enheter);
    const lp = le.flatMap(prov);
    return [l.slug, { u: utmarktAndel(le, ar), juli: manadsMedian(lp, "07"), juni: manadsMedian(lp, "06"), aug: manadsMedian(lp, "08"), per: invanarePer(l.folk, l.antal) }];
  }));
  const MANADER = ["05", "06", "07", "08", "09"];
  const manad = (pp) => Object.fromEntries(MANADER.map((m) => { const t = pp.filter((p) => p.datum.slice(5, 7) === m && giltigTemp(p.vattentemp)).map((p) => p.vattentemp); return [m, { m: median(t), n: t.length }]; }));
  const utmarkta = E.filter((e) => e.extra?.eu_badplats && /utmärkt/i.test(klassAr(e, ar) ?? "") && e.lat && e.lon);
  G = {
    ar, klassAren, provAr, otjAr, senasteProvAr: provAr.at(-1), MANADER, manad, utmarkta, riketManad: manad(P),
    riketKlass: Object.fromEntries(klassAren.map((y) => [y, utmarktAndel(E, y)])),
    riket: { u: utmarktAndel(E, ar), juli: manadsMedian(P, "07"), juni: manadsMedian(P, "06"), aug: manadsMedian(P, "08"), alg: { n: A.length, b: A.filter(blom).length }, per: invanarePer(FOLK_SVERIGE, E.length), n: E.length },
    lan,
  };
  return G;
}

const cache = new Map();
/** Allt kommunsidan behöver om en kommun. */
export function kommunData(k) {
  if (cache.has(k.slug)) return cache.get(k.slug);
  const g = globalt();
  const E = k.enheter;
  const P = E.flatMap(prov);
  const lan = KAT.lan.find((l) => l.slug === k.lanSlug);
  const ar = g.ar, tre = g.klassAren.slice(0, 3);
  const u = utmarktAndel(E, ar);
  const uFor = g.klassAren[1] ? utmarktAndel(E, g.klassAren[1]) : null;
  const typ = (v) => E.filter((e) => e.extra?.vattentyp === v).length;
  const eu = E.filter((e) => e.extra?.eu_badplats);
  // Klassning per badplats, senaste tre åren.
  const rader = E.map((e) => ({ e, kl: tre.map((y) => klassAr(e, y)), senaste: prov(e).filter((p) => p.bedomning && !/uppgift saknas/i.test(p.bedomning)).sort((a, b) => b.datum.localeCompare(a.datum))[0] ?? null }));
  const forbattrad = rader.filter((r) => r.kl[0] && r.kl[1] && RIKTIG.test(r.kl[0]) && RIKTIG.test(r.kl[1]) && rang(r.kl[0]) < rang(r.kl[1]));
  const forsamrad = rader.filter((r) => r.kl[0] && r.kl[1] && RIKTIG.test(r.kl[0]) && RIKTIG.test(r.kl[1]) && rang(r.kl[0]) > rang(r.kl[1]));
  const utmTre = rader.filter((r) => r.kl.length === 3 && r.kl.every((x) => /utmärkt/i.test(x ?? "")));
  // Prov per år.
  const perAr = g.provAr.map((y) => {
    const q = P.filter((p) => +p.datum.slice(0, 4) === y && p.bedomning);
    return { y, n: q.length, tj: q.filter((p) => /^tjänligt$/i.test(p.bedomning)).length, anm: q.filter((p) => /anmärkning/i.test(p.bedomning)).length, otj: q.filter((p) => /otjänligt/i.test(p.bedomning)).length, platser: new Set(q.map((p) => p.e.id)).size };
  }).filter((r) => r.n);
  const sistaAr = perAr.at(-1) ?? null;
  const iAr = sistaAr ? P.filter((p) => +p.datum.slice(0, 4) === sistaAr.y).sort((a, b) => a.datum.localeCompare(b.datum)) : [];
  const otjanliga = P.filter((p) => /otjänligt/i.test(p.bedomning ?? "")).sort((a, b) => b.datum.localeCompare(a.datum));
  const anmPer = [...E].map((e) => ({ e, n: prov(e).filter((p) => /anmärkning|otjänligt/i.test(p.bedomning ?? "")).length, tot: prov(e).filter((p) => p.bedomning).length })).filter((x) => x.tot >= 4).sort((a, b) => b.n / b.tot - a.n / a.tot);
  // Temperatur.
  const T = P.filter((p) => giltigTemp(p.vattentemp));
  const juni = manadsMedian(P, "06"), juli = manadsMedian(P, "07"), aug = manadsMedian(P, "08");
  const max = [...T].sort((a, b) => b.vattentemp - a.vattentemp)[0] ?? null;
  const somrig = (p) => ["07", "08"].includes(p.datum.slice(5, 7));
  const perPlats = E.map((e) => { const t = prov(e).filter((p) => somrig(p) && giltigTemp(p.vattentemp)).map((p) => p.vattentemp); return { e, n: t.length, m: median(t) }; }).filter((x) => x.n >= 3).sort((a, b) => b.m - a.m);
  const sjoT = T.filter((p) => p.e.extra?.vattentyp === "Sjö" && somrig(p)).map((p) => p.vattentemp);
  const havT = T.filter((p) => p.e.extra?.vattentyp === "Hav" && somrig(p)).map((p) => p.vattentemp);
  const ar20 = T.filter(somrig);
  const prognos = E.map((e) => ({ e, p: e.extra?.vattentemp?.prognos })).filter((x) => x.p?.varden?.length).map((x) => ({ e: x.e, grader: x.p.varden[0].grader, hamtad: x.p.hamtad })).sort((a, b) => b.grader - a.grader);
  const senastUppmatt = E.map((e) => ({ e, s: e.extra?.vattentemp?.senast_uppmatt })).filter((x) => x.s?.datum && giltigTemp(x.s.grader)).sort((a, b) => b.s.datum.localeCompare(a.s.datum));
  // Alger.
  const A = P.filter(algBedomd);
  const blomP = A.filter(blom).sort((a, b) => b.datum.localeCompare(a.datum));
  const risk = E.filter((e) => e.extra?.blomningsrisk?.cyanobakterier || e.extra?.blomningsrisk?.alger);
  // Avrådan som gäller nu.
  const idag = iso(IDAG);
  const avradan = E.flatMap((e) => (e.extra?.avradan ?? []).filter((a) => !a.till || a.till >= idag).map((a) => ({ e, ...a })));
  // Saker kommunen nämner.
  const saker = SAKER.map((s) => ({ ...s, lista: E.filter(s.test) })).filter((s) => s.lista.length);
  const hundbad = E.filter((e) => HUNDBAD.test(text(e)));
  const hundforbud = E.filter((e) => HUNDFORBUD.test(text(e)));
  const naken = E.filter((e) => NAKEN.test(text(e)));
  const kallbad = E.filter((e) => KALLBADHUS.test(`${e.namn} ${text(e)}`));
  const livraddare = E.filter(LIVRADDARE);
  const kallor = {};
  E.forEach((e) => (e.extra?.fororeningskallor ?? []).forEach((x) => (kallor[x] = (kallor[x] ?? 0) + 1)));
  // Säsong och provtagning.
  const sasong = E.map((e) => e.extra?.badsasong).find((s) => s?.start);
  // Grannar.
  const grannar = grannkommuner(k, KAT.kommuner, 5).map((x) => {
    const xp = x.enheter.flatMap(prov);
    const xu = utmarktAndel(x.enheter, ar);
    return { k: x, n: x.enheter.length, per: invanarePer(x.folk, x.enheter.length), u: xu, juli: manadsMedian(xp, "07") };
  });
  const km = (a, b) => { const R = 6371, r = Math.PI / 180, dl = (b.lat - a.lat) * r, dn = (b.lon - a.lon) * r; const x = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
  const narmast = k.lat && k.lon ? g.utmarkta.filter((e) => e.kommun !== k.namn).map((e) => ({ e, km: km(k, e) })).filter((x) => x.km <= 60).sort((a, b) => a.km - b.km).slice(0, 5) : [];
  const d = {
    k, lan, n: E.length, hav: typ("Hav"), sjo: typ("Sjö"), vattendrag: typ("Vattendrag") + typ("Delta"), eu, ar, tre, u, uFor,
    rader, forbattrad, forsamrad, utmTre, perAr, sistaAr, iAr, otjanliga, anmPer,
    T, juni, juli, aug, max, perPlats, sjoT: median(sjoT), havT: median(havT), nSjoT: sjoT.length, nHavT: havT.length, over20: ar20.filter((p) => p.vattentemp >= 20).length, nSommar: ar20.length,
    prognos, senastUppmatt, A, blomP, risk, avradan, saker, hundbad, hundforbud, naken, kallbad, livraddare, kallor, sasong, grannar,
    per: invanarePer(k.folk, E.length), g, gl: g.lan[k.lanSlug], narmast,
  };
  cache.set(k.slug, d);
  return d;
}

const RANG = ["utmärkt", "bra", "tillfred", "dålig"];
function rang(k) { const s = (k ?? "").toLowerCase(); return RANG.findIndex((r) => s.includes(r)); }

/** Jämförelse i ord: "högre än", "lägre än", "samma som". Toleransen anges i samma enhet som värdena. */
export const jamfor = (a, b, tol = 0) => (a == null || b == null ? null : a > b + tol ? "högre än" : a < b - tol ? "lägre än" : "ungefär samma som");

const lanCache = new Map();
/** Länssidans siffror: summor av kommunerna plus rangordning mot andra län. */
export function lanData(l) {
  if (lanCache.has(l.slug)) return lanCache.get(l.slug);
  const g = globalt();
  const K = l.kommuner.map((k) => kommunData(k));
  const E = K.flatMap((d) => d.k.enheter);
  const P = K.flatMap((d) => d.T);
  const somrig = (p) => ["07", "08"].includes(p.datum.slice(5, 7));
  const sum = (f) => K.reduce((s, d) => s + f(d), 0);
  const perAr = g.provAr.map((y) => {
    const r = K.map((d) => d.perAr.find((x) => x.y === y)).filter(Boolean);
    return { y, n: r.reduce((s, x) => s + x.n, 0), tj: r.reduce((s, x) => s + x.tj, 0), anm: r.reduce((s, x) => s + x.anm, 0), otj: r.reduce((s, x) => s + x.otj, 0), platser: r.reduce((s, x) => s + x.platser, 0) };
  }).filter((r) => r.n);
  const lp = E.flatMap(prov);
  const manad = g.manad(lp);
  const klassPerAr = g.klassAren.slice(0, 3).map((y) => {
    const kl = E.map((e) => klassAr(e, y)).filter((k) => k && RIKTIG.test(k));
    return { y, n: kl.length, utm: kl.filter((k) => /utmärkt/i.test(k)).length, bra: kl.filter((k) => /^bra/i.test(k)).length, tf: kl.filter((k) => /tillfred/i.test(k)).length, dalig: kl.filter((k) => /dålig/i.test(k)).length, riket: g.riketKlass[y] };
  }).filter((r) => r.n);
  const lanRang = KAT.lan.map((x) => ({ l: x, a: andel(g.lan[x.slug].u.utm, g.lan[x.slug].u.n) ?? -1 })).sort((a, b) => b.a - a.a);
  const juliRang = KAT.lan.map((x) => ({ l: x, t: g.lan[x.slug].juli ?? -99 })).sort((a, b) => b.t - a.t);
  const kommunJuli = K.filter((d) => d.T.filter((p) => p.datum.slice(5, 7) === "07").length >= 10).sort((a, b) => b.juli - a.juli);
  const kommunAndel = K.filter((d) => d.u.n >= 3).sort((a, b) => andel(b.u.utm, b.u.n) - andel(a.u.utm, a.u.n) || b.u.n - a.u.n);
  const otjSenast = K.flatMap((d) => d.otjanliga).sort((a, b) => b.datum.localeCompare(a.datum));
  const sistaAr = perAr.at(-1) ?? null;
  const otjKommun = sistaAr ? K.map((d) => ({ d, otj: d.perAr.find((x) => x.y === sistaAr.y)?.otj ?? 0 })).filter((x) => x.otj > 0).sort((a, b) => b.otj - a.otj) : [];
  const blomKommun = K.filter((d) => d.blomP.length).sort((a, b) => b.blomP.length - a.blomP.length);
  const sjo = P.filter((p) => somrig(p) && p.e.extra?.vattentyp === "Sjö").map((p) => p.vattentemp);
  const hav = P.filter((p) => somrig(p) && p.e.extra?.vattentyp === "Hav").map((p) => p.vattentemp);
  const r = {
    l, K, E, n: E.length, eu: sum((d) => d.eu.length), hav: sum((d) => d.hav), sjo: sum((d) => d.sjo), g, gl: g.lan[l.slug],
    rang: lanRang.findIndex((x) => x.l === l) + 1, juliRang: juliRang.findIndex((x) => x.l === l) + 1, antalLan: KAT.lan.length,
    perAr, sistaAr, otjSenast, otjKommun, kommunJuli, kommunAndel,
    dalig: K.flatMap((d) => d.rader.filter((x) => /dålig/i.test(x.kl[0] ?? "")).map((x) => x.e)),
    utmTre: K.flatMap((d) => d.utmTre.map((x) => x.e)),
    avradan: K.flatMap((d) => d.avradan),
    max: K.map((d) => d.max).filter(Boolean).sort((a, b) => b.vattentemp - a.vattentemp)[0] ?? null,
    nT: P.length, sjoT: median(sjo), havT: median(hav), nSjoT: sjo.length, nHavT: hav.length,
    over20: P.filter((p) => somrig(p) && p.vattentemp >= 20).length, nSommar: P.filter(somrig).length,
    prognos: K.flatMap((d) => d.prognos).sort((a, b) => b.grader - a.grader),
    A: sum((d) => d.A.length), blom: sum((d) => d.blomP.length), blomKommun, risk: K.flatMap((d) => d.risk),
    sand: K.flatMap((d) => d.saker.find((s) => s.id === "sand")?.lista ?? []),
    hundbad: K.flatMap((d) => d.hundbad), hundforbud: K.flatMap((d) => d.hundforbud), naken: K.flatMap((d) => d.naken), kallbad: K.flatMap((d) => d.kallbad), livraddare: K.flatMap((d) => d.livraddare),
    sasong: K.map((d) => d.sasong).find(Boolean), manad, klassPerAr,
  };
  lanCache.set(l.slug, r);
  return r;
}
