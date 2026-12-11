// Fördjupning för kommunsidorna som inte ingår i SEO-testet (2026-12-09): jämförelse med länet och riket, veckans
// öppettimmar, tätorterna och avståndet till närmaste apotek, apoteken i registret och vart man vänder sig när allt
// har stängt. Allt räknas ur samma data som resten av sajten (site.js), SCB:s folkmängd och SCB:s tätorter.
//
// Meningarna väljs som i brevladorna (postombud/oppet.tsx): varje iakttagelse får ett värde för hur mycket den sticker
// ut, och en meningstyp används bara på de kommuner där den säger mest (högst TAK sidor per typ, cirka 3 % av sajten).
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { FOLKMANGD, FOLKMANGD_AR } from "@natverk/core/folkmangd.js";
import { avstandKm } from "@natverk/core/katalog.js";
import {
  APOTEK, MED_TIDER, KOMMUNER, LAN, DAGAR, VARDAGAR, senastVardag, tidigastVardag, oppetDag, klSlut, kl, lista, kmText,
} from "../site.js";
import { TEST_KOMMUNER, KONTROLL } from "./vag1.js";
import { medOrt } from "./lika.js";
import { fryst } from "./frys.js";

const las = (f, std) => { const p = resolve(process.cwd(), f); return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : std; };
const TAT = las("data/tatorter.json", { tatorter: {} });
export const TATORT_KALLA = TAT.kalla ?? null;
export { FOLKMANGD_AR };

const TAK = 10; // högst så många kommunsidor per meningstyp
const Stor = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const tal = (n) => Math.round(n).toLocaleString("sv-SE");
const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : 0; };
/** Timmar med en decimal när det behövs ("46,5", "40"), samma avrundning i text och tabeller. */
export const timText = (h) => (Math.round(h * 10) / 10).toLocaleString("sv-SE", { maximumFractionDigits: 1 });
const tim = (min) => timText(min / 60);
// Hela länsnamnet ("Stockholms län"), så att länet inte förväxlas med staden.
const lanKort = (lan) => lan;

/** Sidorna som får fördjupningen: alla kommunsidor utom test- och kontrollsidorna i våg 1 (de är frysta till utvärderingen).
 * 2026-12-10: kontrollsidorna får fördjupningen av sig själva när mätperioden är slut (lib/frys.js); testsidorna behåller
 * våg 1-mallen, som var det som testades. */
// 2026-12-11 (testerna avslutade, frystTill i seo-test.json): testkommunerna i våg 1 får också fördjupningen. De behåller
// våg 1-sidans titel, H1, meta och svar överst (KommunV1.astro); fördjupningen läggs till längre ned.
export const harDjup = (k) => !fryst(`/${k.slug}/`);

// ---------- Veckans timmar ----------
const VECKA = 7 * 1440;
/** Öppettimmar per vecka för ett apotek (ordinarie tider). */
export const timmarVecka = (a) => DAGAR.reduce((s, d) => s + (a.iv[d] ?? []).reduce((t, [x, y]) => t + (y - x), 0), 0) / 60;

/** Sammanslagna perioder på veckans tidslinje (mån 00.00 = 0) då minst ett av apoteken har öppet. */
function tackning(ap) {
  const iv = [];
  for (const a of ap) DAGAR.forEach((d, i) => { for (const [x, y] of a.iv[d] ?? []) {
    const s = i * 1440 + x, e = i * 1440 + y;
    if (e > VECKA) { iv.push([s, VECKA], [0, e - VECKA]); } else iv.push([s, e]);
  } });
  iv.sort((p, q) => p[0] - q[0]);
  const ut = [];
  for (const [s, e] of iv) { const sist = ut.at(-1); if (sist && s <= sist[1]) sist[1] = Math.max(sist[1], e); else ut.push([s, e]); }
  return ut;
}
const tackMin = (per) => per.reduce((s, [x, y]) => s + (y - x), 0);
/** Glappet (alla stängda) som innehåller en viss minut i veckan, med start och slut. */
function glappVid(per, minut) {
  if (!per.length) return null;
  if (per.some(([x, y]) => minut >= x && minut < y)) return null;
  const fore = [...per].reverse().find(([, y]) => y <= minut) ?? per.at(-1);
  const efter = per.find(([x]) => x > minut) ?? per[0];
  const start = fore[1], slut = efter[0];
  const langd = (slut - start + VECKA) % VECKA || VECKA;
  return { start, slut, langd };
}
const VDAG = ["måndag", "tisdag", "onsdag", "torsdag", "fredag", "lördag", "söndag"];
/** Stängning: 1440 (midnatt) visas som "24.00" samma dag. Öppning: vanlig tid. */
const stangTid = (m) => { const x = ((m - 1) % VECKA + VECKA) % VECKA; return { dag: VDAG[Math.floor(x / 1440)], kl: klSlut((x % 1440) + 1) }; };
const oppnaTid = (m) => { const x = m % VECKA; return { dag: VDAG[Math.floor(x / 1440)], kl: kl(x % 1440) }; };

// ---------- Nyckeltal per kommun, län och riket ----------
const SV_FOLK = Object.values(FOLKMANGD).reduce((a, b) => a + b, 0);
function nyckeltal(apAlla, medTider) {
  const per = tackning(medTider);
  return {
    antal: apAlla.length,
    medTider: medTider.length,
    son: medTider.filter((a) => oppetDag(a, "sun")).length,
    lor: medTider.filter((a) => oppetDag(a, "sat")).length,
    k20: medTider.filter((a) => senastVardag(a) >= 20 * 60).length,
    k21: medTider.filter((a) => senastVardag(a) >= 21 * 60).length,
    timMedian: median(medTider.map(timmarVecka)),
    per, tackning: tackMin(per),
  };
}
const NT = new Map(KOMMUNER.map((k) => [k, { ...nyckeltal(k.apotek, k.medTider), folk: FOLKMANGD[k.namn] ?? null }]));
const LAN_NT = new Map(LAN.map((l) => {
  const ap = APOTEK.filter((a) => a.lan === l.namn), mt = ap.filter((a) => a.harTider);
  const folk = l.kommuner.reduce((s, k) => s + (FOLKMANGD[k.namn] ?? 0), 0);
  const kTack = l.kommuner.filter((k) => k.medTider.length).map((k) => NT.get(k).tackning);
  const sist = mt.filter((a) => !a.dygnet).sort((x, y) => senastVardag(y) - senastVardag(x))[0] ?? null;
  return [l.namn, { ...nyckeltal(ap, mt), folk, kTackMedian: median(kTack), sist }];
}));
const R = (() => {
  const kTack = KOMMUNER.filter((k) => k.medTider.length).map((k) => NT.get(k).tackning);
  return { ...nyckeltal(APOTEK, MED_TIDER), folk: SV_FOLK, kTackMedian: median(kTack), dygnet: MED_TIDER.filter((a) => a.dygnet) };
})();
const invPer = (folk, n) => (folk && n ? folk / n : null);
const R_INV = invPer(R.folk, R.antal);

/** Plats i länet efter timmar med minst ett öppet apotek (1 = flest timmar). */
function lanPlats(k) {
  const l = KOMMUNER.filter((x) => x.lan === k.lan && x.medTider.length).sort((a, b) => NT.get(b).tackning - NT.get(a).tackning);
  const t = NT.get(k).tackning;
  return { plats: l.filter((x) => NT.get(x).tackning > t).length + 1, av: l.length, lika: l.filter((x) => x !== k && NT.get(x).tackning === t).length };
}

// ---------- Tätorter ----------
const MED_KOORD = APOTEK.filter((a) => a.lat != null);
const MED_KOORD_T = MED_TIDER.filter((a) => a.lat != null);
const narmast = (p, urval) => { let b = null, d = Infinity; for (const a of urval) { const x = avstandKm(p, a); if (x < d) { d = x; b = a; } } return b ? { a: b, km: d } : null; };
const kodFor = (k) => k.apotek.find((a) => a.kommunkod)?.kommunkod ?? null;
// Kommuner på ö utan fast förbindelse som också är eget län: närmaste apotek räknas bara på ön (inte fastlandet över havet).
export const PA_O = new Set(["gotland"]);
export const paOn = (k, a) => !PA_O.has(k.slug) || a.kommun === k.namn;
function tatorter(k) {
  const o = (a) => paOn(k, a);
  const kod = kodFor(k);
  return (TAT.tatorter[kod] ?? []).map((t) => ({
    ...t,
    nar: narmast(t, MED_KOORD.filter(o)),
    kvall: narmast(t, MED_KOORD_T.filter((a) => o(a) && senastVardag(a) >= 20 * 60)),
    son: narmast(t, MED_KOORD_T.filter((a) => o(a) && oppetDag(a, "sun"))),
  }));
}

// ---------- Kandidatmeningar ----------
// Varje funktion ger { v, m } eller null. v är ungefär 1–5: hur mycket iakttagelsen sticker ut.
const namnI = (a) => medOrt(a);
const JAMF = {
  invHog(k, n) {
    const p = invPer(n.folk, n.antal); if (!p || n.antal < 1) return null;
    const r = p / R_INV; if (r < 1.45) return null;
    return { v: 1 + r, m: `Varje apotek i ${k.namn} delas av ungefär ${tal(p)} invånare. I hela landet är det ${tal(R_INV)}, så trycket per apotek är ${r >= 2 ? "dubbelt så högt eller mer" : `cirka ${Math.round((r - 1) * 100)} procent högre`}.` };
  },
  invLag(k, n) {
    const p = invPer(n.folk, n.antal); if (!p || n.antal < 2) return null;
    const r = p / R_INV; if (r > 0.62) return null;
    return { v: 1 + 1 / r, m: `${k.namn} har gott om apotek i förhållande till folkmängden: ett på ${tal(p)} invånare, mot ett på ${tal(R_INV)} i landet.` };
  },
  tackTopp(k, n) {
    const p = lanPlats(k); if (p.plats !== 1 || p.lika || p.av < 4) return null;
    return { v: 1.5 + p.av / 6, m: `Ingen annan kommun i ${lanKort(k.lan)} har apotek öppna lika många timmar i veckan. Minst ett apotek i ${k.namn} har öppet ${tim(n.tackning)} av veckans 168 timmar.` };
  },
  tackBotten(k, n) {
    const p = lanPlats(k); if (p.plats !== p.av || p.lika || p.av < 4) return null;
    return { v: 1.5 + p.av / 6, m: `Räknat i timmar har ${k.namn} kortast apotekstid i ${lanKort(k.lan)}: något apotek har öppet ${tim(n.tackning)} timmar i veckan, medan mittenkommunen i länet har ${tim(LAN_NT.get(k.lan).kTackMedian)}.` };
  },
  helgStangd(k, n) {
    const g = glappVid(n.per, 6 * 1440 + 720); if (!g || g.langd < 55 * 60) return null;
    const s = stangTid(g.start), e = oppnaTid(g.slut);
    return { v: g.langd / 60 / 20, m: `Från ${s.dag} kl. ${s.kl} till ${e.dag} kl. ${e.kl} har inget apotek i ${k.namn} öppet. Det är ${tim(g.langd)} timmar i sträck utan apotek i kommunen varje helg.` };
  },
  nattLang(k, n) {
    const g = glappVid(n.per, 1440 + 180); if (!g || g.langd < 16 * 60) return null;
    // Alla stängda minuter en tisdag, inklusive lunchstängning.
    const oppetTis = n.per.reduce((s, [x, y]) => s + Math.max(0, Math.min(y, 2 * 1440) - Math.max(x, 1440)), 0);
    const stangt = 1440 - oppetTis, lunch = stangt > g.langd;
    return { v: g.langd / 60 / 5, m: `En vanlig vardag har inget apotek i ${k.namn} öppet från kl. ${klSlut(g.start % 1440 || 1440)} till kl. ${kl(g.slut % 1440)} nästa morgon${lunch ? `. Räknat med lunchstängningen är kommunen utan öppet apotek ${tim(stangt)} av dygnets 24 timmar` : `, alltså ${tim(g.langd)} av dygnets 24 timmar`}.` };
  },
  timLang(k, n) {
    if (n.medTider < 2) return null;
    const d = n.timMedian - R.timMedian; if (d < 12) return null;
    return { v: 1 + d / 10, m: `Apoteken i ${k.namn} har långa veckor: mittenapoteket har öppet ${tim(n.timMedian * 60)} timmar i veckan, mot ${tim(R.timMedian * 60)} för landets apotek.` };
  },
  timKort(k, n) {
    if (n.medTider < 1) return null;
    const d = R.timMedian - n.timMedian; if (d < 14) return null;
    return { v: 1 + d / 10, m: `${n.medTider === 1 ? "Apoteket" : "Apoteken"} i ${k.namn} har öppet ${n.medTider === 1 ? "" : "i mitten "}${tim(n.timMedian * 60)} timmar i veckan, ${tim((R.timMedian - n.timMedian) * 60)} timmar mindre än det typiska apoteket i landet.` };
  },
  kvallAndel(k, n) {
    if (n.medTider < 3) return null;
    const a = pct(n.k21, n.medTider), r = pct(R.k21, R.medTider); if (a - r < 25) return null;
    return { v: 1 + (a - r) / 20, m: `${n.k21} av ${n.medTider} apotek i ${k.namn} har öppet till 21 eller senare på vardagar (${a} procent). I landet gäller det ${r} procent av apoteken.` };
  },
  sonLan(k, n) {
    if (n.medTider < 3) return null;
    const L = LAN_NT.get(k.lan); const a = pct(n.son, n.medTider), l = pct(L.son, L.medTider); const d = a - l;
    if (Math.abs(d) < 30) return null;
    return { v: 1 + Math.abs(d) / 20, m: d > 0 ? `Söndagar är en styrka här: ${a} procent av apoteken i ${k.namn} har öppet, mot ${l} procent i ${lanKort(k.lan)} som helhet.` : `Bara ${a} procent av apoteken i ${k.namn} har söndagsöppet. I ${lanKort(k.lan)} som helhet är andelen ${l} procent.` };
  },
  enHavare(k) {
    const h = new Set(k.apotek.map((a) => a.tillstandshavare).filter(Boolean)); if (k.apotek.length < 3 || h.size !== 1) return null;
    return { v: 1 + k.apotek.length / 3, m: `Alla ${k.apotek.length} apotek i ${k.namn} har samma tillståndshavare i Läkemedelsverkets register, ${[...h][0]}.` };
  },
  mangaHavare(k) {
    const h = new Set(k.apotek.map((a) => a.tillstandshavare).filter(Boolean)); if (h.size < 5) return null;
    return { v: h.size / 2, m: `${h.size} olika företag driver apotek i ${k.namn} enligt Läkemedelsverkets register, så valet av kedja är stort.` };
  },
  // Sverige har inget officiellt jourapotek (omregleringen 2009, se /om/). Meningen tas med där ett apotek i kommunen
  // har öppet sent nog att ta den rollen.
  jourRoll(k) {
    const s = k.medTider.filter((a) => !a.dygnet).sort((x, y) => senastVardag(y) - senastVardag(x))[0];
    if (!s || senastVardag(s) < 22 * 60) return null;
    const lika = k.medTider.filter((a) => senastVardag(a) === senastVardag(s)).length;
    return { v: 2 + (senastVardag(s) - 22 * 60) / 30 + lika / 10, m: `Något officiellt jourapotek finns inte i ${k.namn}, eftersom Sverige inte har haft utpekade jourapotek sedan omregleringen 2009. Närmast kommer ${lika > 1 ? `de ${lika} apotek som har öppet till ${klSlut(senastVardag(s))} på vardagar, bland annat ${s.namn}` : `${s.namn}, med öppet till ${klSlut(senastVardag(s))} på vardagar`}.` };
  },
  tidigLan(k) {
    const t = k.medTider.filter((a) => !a.dygnet && tidigastVardag(a) < Infinity).sort((x, y) => tidigastVardag(x) - tidigastVardag(y))[0];
    if (!t) return null;
    const l = MED_TIDER.filter((a) => a.lan === k.lan && !a.dygnet).map(tidigastVardag);
    const tt = tidigastVardag(t); if (tt > Math.min(...l) || tt > 8 * 60) return null;
    const lika = MED_TIDER.filter((a) => a.lan === k.lan && !a.dygnet && tidigastVardag(a) === tt && a.kommun !== k.namn).length;
    if (lika) return null;
    return { v: 2 + (8 * 60 - tt) / 30, m: `Tidigast i ${lanKort(k.lan)} öppnar ${medOrt(t)}, kl. ${kl(tt)} på vardagar.` };
  },
  sonSenLan(k) {
    const s = k.medTider.filter((a) => !a.dygnet && oppetDag(a, "sun")).sort((x, y) => y.stanger.sun - x.stanger.sun)[0];
    if (!s) return null;
    const l = MED_TIDER.filter((a) => a.lan === k.lan && !a.dygnet && oppetDag(a, "sun"));
    if (s.stanger.sun < Math.max(...l.map((a) => a.stanger.sun)) || l.filter((a) => a.stanger.sun === s.stanger.sun && a.kommun !== k.namn).length) return null;
    return { v: 1.5 + (s.stanger.sun - 18 * 60) / 60, m: `På söndagskvällen är ${medOrt(s)} sist att stänga i hela ${lanKort(k.lan)}, kl. ${klSlut(s.stanger.sun)}.` };
  },
};
const TATORT = {
  langt(k, n, t) {
    const x = t.filter((o) => o.bef >= 400 && o.nar && o.nar.km >= 12).sort((a, b) => b.bef * b.nar.km - a.bef * a.nar.km)[0];
    if (!x) return null;
    return { v: 1 + Math.min(4, (x.bef * x.nar.km) / 15000), m: `${x.namn} har ${tal(x.bef)} invånare men ${kmText(x.nar.km)} fågelvägen till närmaste apotek, ${namnI(x.nar.a, k)}.` };
  },
  andelLangt(k, n, t) {
    const folk = n.folk; if (!folk || t.length < 3) return null;
    const langt = t.filter((o) => o.nar && o.nar.km >= 8); const b = langt.reduce((s, o) => s + o.bef, 0);
    const a = pct(b, folk); if (a < 12) return null;
    return { v: 1 + a / 12, m: `${a} procent av kommunens invånare bor i tätorter som ligger minst 8 km från närmaste apotek: ${lista(langt.slice(0, 4).map((o) => o.namn))}${langt.length > 4 ? " med flera" : ""}.` };
  },
  allaNara(k, n, t) {
    if (t.length < 6 || t.some((o) => !o.nar || o.nar.km > 4)) return null;
    return { v: 1 + t.length / 6, m: `Alla ${t.length} tätorter i ${k.namn} har ett apotek inom 4 km från tätortens mitt.` };
  },
  kvallLangt(k, n, t) {
    const c = t[0]; if (!c?.kvall || c.kvall.km < 35) return null;
    return { v: 1 + c.kvall.km / 30, m: `Från ${c.namn} är det ${kmText(c.kvall.km)} till närmaste apotek som har öppet till 20 eller senare på vardagar, ${namnI(c.kvall.a, k)}.` };
  },
  sonLangt(k, n, t) {
    const c = t[0]; if (!c?.son || c.son.km < 40 || c.son.a === c.kvall?.a) return null;
    return { v: 1 + c.son.km / 35, m: `Söndagsöppet närmast ${c.namn} är ${namnI(c.son.a, k)}, ${kmText(c.son.km)} bort.` };
  },
};

// Välj meningarna för alla sidor på en gång, så att taket per meningstyp kan hållas.
// Stabilt urval: sidor som haft fördjupningen sedan 2026-12-09 väljs först, så att ingen av dem tappar en mening när
// kontrollsidorna tillkommer efter mätperioden. Kontrollsidorna får bara det som ryms under taket.
const harDjupBas = (k) => !TEST_KOMMUNER.has(k.slug) && !KONTROLL.includes(`/${k.slug}/`);
function valjAlla(typer, arg, maxPerSida) {
  const kand = new Map();
  for (const [typ, f] of Object.entries(typer)) {
    const rang = (urval) => urval.map((k) => ({ k, x: f(k, ...arg(k)) })).filter((r) => r.x).sort((a, b) => b.x.v - a.x.v);
    // Ordning: sidor med fördjupning sedan 2026-12-09, sedan kontrollsidorna (fördjupning sedan 2026-12-10), sist
    // testkommunerna i våg 1 (2026-12-11). Då tappar ingen sida en mening den redan har live.
    const r = [...rang(KOMMUNER.filter(harDjupBas)), ...rang(KOMMUNER.filter((k) => harDjup(k) && !harDjupBas(k) && !TEST_KOMMUNER.has(k.slug))),
      ...rang(KOMMUNER.filter((k) => harDjup(k) && TEST_KOMMUNER.has(k.slug)))].slice(0, TAK);
    for (const { k, x } of r) (kand.get(k) ?? kand.set(k, []).get(k)).push(x);
  }
  return new Map([...kand].map(([k, xs]) => [k, xs.sort((a, b) => b.v - a.v).slice(0, maxPerSida).map((x) => x.m)]));
}
const TAT_CACHE = new Map(KOMMUNER.map((k) => [k, tatorter(k)]));
const JAMF_VAL = valjAlla(JAMF, (k) => [NT.get(k)], 3);
const TAT_VAL = valjAlla(TATORT, (k) => [NT.get(k), TAT_CACHE.get(k)], 2);

/** Allt som fördjupningen på kommunsidan behöver. */
export function djup(k) {
  const n = NT.get(k), L = LAN_NT.get(k.lan), lp = lanPlats(k);
  const sist = k.medTider.filter((a) => !a.dygnet).sort((x, y) => senastVardag(y) - senastVardag(x))[0] ?? null;
  const dygnet = k.medTider.filter((a) => a.dygnet);
  const rad = (etikett, kommun, lan, riket) => ({ etikett, kommun, lan, riket });
  const andel = (x, nn) => (nn ? `${pct(x, nn)} %` : "inga tider");
  const rader = [
    rad("Apotek i registret", tal(n.antal), tal(L.antal), tal(R.antal)),
    n.folk && rad(`Invånare per apotek (${FOLKMANGD_AR})`, tal(invPer(n.folk, n.antal)), tal(invPer(L.folk, L.antal)), tal(R_INV)),
    n.medTider && rad("Söndagsöppna apotek", `${n.son} av ${n.medTider} (${pct(n.son, n.medTider)} %)`, andel(L.son, L.medTider), andel(R.son, R.medTider)),
    n.medTider && rad("Lördagsöppna apotek", `${n.lor} av ${n.medTider} (${pct(n.lor, n.medTider)} %)`, andel(L.lor, L.medTider), andel(R.lor, R.medTider)),
    n.medTider && rad("Öppet till 20 eller senare", `${n.k20} av ${n.medTider} (${pct(n.k20, n.medTider)} %)`, andel(L.k20, L.medTider), andel(R.k20, R.medTider)),
    n.medTider && rad("Sista stängning på vardagar", dygnet.length ? "dygnet runt" : sist ? `${klSlut(senastVardag(sist))}` : "stängt",
      L.sist ? `${klSlut(senastVardag(L.sist))} (${L.sist.kommun})` : "stängt", R.dygnet.length ? `dygnet runt (${lista([...new Set(R.dygnet.map((a) => a.kommun))])})` : "stängt"),
    n.medTider && rad("Timmar per apotek (median)", `${tim(n.timMedian * 60)} h`, `${tim(L.timMedian * 60)} h`, `${tim(R.timMedian * 60)} h`),
    n.medTider && rad("Timmar med något apotek öppet", `${tim(n.tackning)} h${lp.av > 1 ? ` (plats ${lp.plats} av ${lp.av} i länet)` : ""}`, `${tim(L.kTackMedian)} h i mittenkommunen`, `${tim(R.kTackMedian)} h i mittenkommunen`),
  ].filter(Boolean);

  // Veckan dag för dag: timmar med minst ett apotek öppet.
  const perDag = n.medTider ? DAGAR.map((d, i) => {
    const min = n.per.reduce((s, [x, y]) => s + Math.max(0, Math.min(y, (i + 1) * 1440) - Math.max(x, i * 1440)), 0);
    return { d, timmar: Math.round((min / 60) * 10) / 10, antal: k.medTider.filter((a) => oppetDag(a, d)).length };
  }) : [];

  const register = [...k.apotek].sort((x, y) => x.namn.localeCompare(y.namn, "sv")).map((a) => ({
    a, havare: a.tillstandshavare, fran: a.tillstandFran, timmar: a.harTider ? Math.round(timmarVecka(a) * 10) / 10 : null,
  }));
  const t = TAT_CACHE.get(k);
  return {
    jamforelse: JAMF_VAL.get(k) ?? [], rader, egetLan: LAN.find((l) => l.namn === k.lan)?.kommuner.length === 1, lanNamn: lanKort(k.lan), perDag, register,
    tatorter: t.slice(0, 15), tatorterAntal: t.length, tatortMeningar: TAT_VAL.get(k) ?? [],
    tatortBef: t.reduce((s, o) => s + o.bef, 0), folk: n.folk,
  };
}

export { Stor };

/** Nyckeltal per kommun (samma siffror som jämförelsetabellen), för lib/vinkel.js. */
export const nyckeltalFor = (k) => NT.get(k);
