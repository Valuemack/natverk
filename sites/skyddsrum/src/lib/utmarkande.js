// Meningar som bara skrivs där de säger något om just den här kommunen, stadsdelen eller länet.
// Varje kandidat har en typ och ett värde (hur mycket den sticker ut). Samma typ får användas på högst
// MAX_PER_TYP sidor (ägarens regel: samma meningstyp på högst cirka 3 % av sidorna), och de sidor där typen
// säger mest får den. Mönster: sites/brevladorna/src/brevsidor/components/postombud/oppet.tsx.
import {
  KOMMUNER, KOMMUNSIDOR, ORTER, LAN, ALLA, RIKET, TOTALT, TACKNING_SVERIGE, grannar,
  tal, pct, procent, lista, plats, iOrt, datumText, median,
  iHela, kmText, periodAndelar, UTAN, narmast, LUFT_STATUS, SCB, scbKommun, AVST_RANG, regsoForOrt,
} from "../site.js";
import { dec } from "../site.js";

const ANTAL_SIDOR = KOMMUNSIDOR.length + ORTER.length + LAN.length + 12;
export const MAX_PER_TYP = Math.max(3, Math.floor(ANTAL_SIDOR * 0.03));

const andel = (a, f) => (a.length ? a.filter(f).length / a.length : 0);
const gata = (adress) => adress?.replace(/\s+\d.*$/, "").trim() || null;
/** Gatan med flest skyddsrum bland a (minst min). */
function flestPaGata(a, min = 3) {
  const m = new Map();
  for (const s of a) { const g = gata(s.adress); if (g && g.length > 2) m.set(g, (m.get(g) ?? 0) + 1); }
  const [g, n] = [...m].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0], "sv"))[0] ?? [];
  return n >= min ? { gata: g, n } : null;
}
// Sveriges 50 största skyddsrum (listan på /skyddsrum-i-sverige/).
const STORSTA = [...ALLA].sort((a, b) => b.platser - a.platser).slice(0, 50);
// "Bland de största i landet": skyddsrum med fler än 400 platser. Plats 50 delas av många med exakt 400 platser,
// så gränsen sätts strikt över 400 (granskning omg 2). Rangen räknas som 1 + antalet strikt större.
const STORA400 = ALLA.filter((s) => s.platser > 400);
const N400 = STORA400.length;
const rangAv = (s) => 1 + STORRE(s.platser);
const ensamRang = (s) => ALLA.filter((x) => x.platser === s.platser).length === 1;
/** Varianter av samma faktatyp: var formulering har eget tak (MAX_PER_TYP), men en sida får bara en per bas. */
const V = (c, bas, v, texter) => texter.forEach((m, i) => c.push({ typ: `${bas}/${i}`, bas, v: v - i * 0.001, m }));
const andelIn = (a, b) => (b ? a / b : 0);
// Närmaste skyddsrum från mitten av varje kommun utan skyddsrum (räknas en gång).
const UTAN_NARMAST = UTAN.map((u) => ({ u, n: u.mitt ? narmast(u.mitt, 1)[0] : null }));
const STORRE = (() => { const m = new Map(); const sorted = ALLA.map((x) => x.platser).sort((a, b) => b - a); return (p) => { if (!m.has(p)) m.set(p, sorted.filter((x) => x > p).length); return m.get(p); }; })();
const lanStorst = new Map(LAN.map((l) => [l.namn, [...l.skyddsrum].sort((a, b) => b.platser - a.platser)[0]]));
const MED_SR = KOMMUNER.filter((k) => k.antal > 0).length;

const over120 = (a) => andel(a, (s) => s.platser > 120);
const RIKET_120 = over120(ALLA);
const begrNot = (s) => (s.begransad ? `, som just nu har tillfällig begränsning${s.begrTom ? ` till ${datumText(s.begrTom)}` : ""}` : "");
// ---------- Kommuner ----------
function kommunKandidater(k) {
  const sr = k.skyddsrum, n = sr.length, l = k.lanObj, K = k.namn;
  if (!n) return [];
  const c = [];
  const s1 = sr[0];
  const lanMed = l.kommuner.filter((x) => x.antal > 0).length;
  if (k.rank <= 15) c.push({ typ: "rank-topp", v: 3 + (16 - k.rank) / 5, m: `Räknat per invånare har bara ${k.rank - 1 === 0 ? "ingen" : tal(k.rank - 1)} av landets 290 kommuner fler skyddsrumsplatser än ${K}.` });
  if (k.rank > MED_SR - 15) c.push({ typ: "rank-botten", v: 3 + (k.rank - (MED_SR - 15)) / 5, m: `När platserna delas med folkmängden hamnar ${K} på plats ${k.rank} av 290 kommuner, bland de lägsta i landet.` });
  if (k.lanRank === 1 && lanMed >= 3) c.push({ typ: "lan-forst", v: 1 + k.tackning / l.tackning, m: `Ingen annan kommun i ${l.namn} har så många skyddsrumsplatser per invånare som ${K} (${pct(k.tackning)} mot länets ${pct(l.tackning)}).` });
  if (k.lanRank === lanMed && lanMed >= 3) c.push({ typ: "lan-sist", v: 1 + l.tackning / Math.max(k.tackning, 0.01), m: `Av kommunerna med skyddsrum i ${l.namn} har ${K} lägst andel platser i förhållande till folkmängden.` });
  const lika = l.skyddsrum.filter((s) => s.platser === s1.platser).length;
  if (lanStorst.get(l.namn)?.platser === s1.platser) c.push({ typ: "storst-lan", v: 2 + s1.platser / 2000, m: lika === 1
    ? `Länets största skyddsrum ligger här: ${plats(s1)} med ${tal(s1.platser)} platser.`
    : `${plats(s1)} har ${tal(s1.platser)} platser, lika många som ${lika === 2 ? "ett annat skyddsrum" : `${tal(lika - 1)} andra skyddsrum`} i länet. Inget skyddsrum i länet är större.` });
  const top = sr.filter((s) => s.platser > 400);
  if (top.length) c.push({ typ: "storst-riket", v: 2 + Math.min(top.length, 8) + (N400 - Math.min(rangAv(top[0]), N400)) / 25, m: top.length === 1
    ? `Skyddsrummet på ${plats(top[0])} i ${K}, med ${tal(top[0].platser)} platser, är ett av bara ${tal(N400)} skyddsrum i Sverige med fler än 400 platser${ensamRang(top[0]) ? ` (det ${rangAv(top[0])}:e största)` : ""}${begrNot(top[0])}.`
    : `${tal(top.length)} av Sveriges ${tal(N400)} skyddsrum med fler än 400 platser finns i ${K}, bland dem ${plats(top[0])} (${tal(top[0].platser)} platser)${begrNot(top[0])}.` });
  const konc = s1.platser / k.platser;
  if (n >= 3 && konc >= 0.25) c.push({ typ: "koncentration", v: konc * 6, m: `Ett enda skyddsrum, ${plats(s1)}, rymmer ${procent(konc)} av alla skyddsrumsplatser i ${K}.` });
  const o0 = k.orter[0];
  if (k.orter.length >= 3 && o0.namn !== "Övriga" && o0.platser / k.platser >= 0.75) c.push({ typ: "ort-dominans", v: (o0.platser / k.platser) * 4, m: `${procent(o0.platser / k.platser)} av platserna finns ${iOrt(o0.namn)}; resten fördelas på ${tal(k.orter.length - 1)} andra orter.` });
  const begr = sr.filter((s) => s.begransad);
  if (begr.length >= 2 && begr.length / n >= 3 * RIKET.begr) c.push({ typ: "begr-hog", v: (begr.length / n / RIKET.begr) / 2, m: `${tal(begr.length)} av skyddsrummen i ${K} har tillfällig begränsning i registret, en betydligt högre andel än i landet (${pct(RIKET.begr, 1)}).` });
  const slut = begr.filter((s) => s.begrTom).sort((a, b) => a.begrTom.localeCompare(b.begrTom))[0];
  if (slut) c.push({ typ: "begr-slut", v: 1.2, m: `Begränsningen för skyddsrummet på ${plats(slut)} gäller enligt registret till och med ${datumText(slut.begrTom)}.` });
  const sr_ = andel(sr, (s) => s.grupp === "sr");
  if (n >= 5 && sr_ >= RIKET.sr + 0.15) c.push({ typ: "regel-ny", v: (sr_ - RIKET.sr) * 8, m: `${procent(sr_)} av skyddsrummen i ${K} är byggda efter de senaste reglerna (SR), mot ${procent(RIKET.sr)} i hela landet.` });
  const ald = andel(sr, (s) => s.grupp === "aldst");
  if (n >= 5 && ald >= RIKET.aldst + 0.15) c.push({ typ: "regel-aldst", v: (ald - RIKET.aldst) * 8, m: `Hela ${procent(ald)} av skyddsrummen i ${K} följer de äldsta byggreglerna i registret (S3, S7 eller A6).` });
  const sand = andel(sr, (s) => s.luft === "Sandfilter");
  if (n >= 5 && sand >= RIKET.sand + 0.25) c.push({ typ: "sandfilter", v: (sand - RIKET.sand) * 6, m: `Luften renas med sandfilter i ${procent(sand)} av skyddsrummen i ${K}, jämfört med ${procent(RIKET.sand)} i landet.` });
  const sma = andel(sr, (s) => s.platser < 60);
  if (n >= 5 && sma >= RIKET.sma + 0.2) V(c, "sma", (sma - RIKET.sma) * 6, [
    `Skyddsrummen i ${K} är ovanligt små: ${procent(sma)} har färre än 60 platser.`,
    `${procent(sma)} av skyddsrummen i ${K} har under 60 platser, mot ${procent(RIKET.sma)} i riket.`,
    `Små skyddsrum dominerar i ${K}, där ${tal(Math.round(sma * n))} av ${tal(n)} har färre än 60 platser.`,
  ]);
  const stora = sr.filter((s) => s.platser >= 500).length;
  if (stora >= 2 && stora / n >= RIKET.stora + 0.08) c.push({ typ: "stora", v: (stora / n - RIKET.stora) * 10, m: `Hela ${tal(stora)} skyddsrum i ${K} rymmer 500 personer eller fler.` });
  const g = grannar(k, 6);
  if (g.length === 6 && g.every(({ k: x }) => x.tackning < k.tackning)) c.push({ typ: "granne-hogst", v: 1 + k.tackning / Math.max(...g.map(({ k: x }) => x.tackning)), m: `Jämfört med de sex närmaste kommunerna har ${K} högst andel skyddsrumsplatser per invånare.` });
  if (g.length === 6 && g.every(({ k: x }) => x.tackning > k.tackning)) c.push({ typ: "granne-lagst", v: 1 + Math.min(...g.map(({ k: x }) => x.tackning)) / Math.max(k.tackning, 0.01), m: `Alla sex grannkommuner i tabellen nedan har en högre andel platser per invånare än ${K}.` });
  if (k.tackning >= 1) c.push({ typ: "fler-an-invanare", v: 2 + k.tackning, m: `Det finns fler skyddsrumsplatser än folkbokförda invånare: ${tal(k.platser)} platser på ${tal(k.folkmangd)} personer.` });
  const lanFlest = [...l.kommuner].sort((a, b) => b.antal - a.antal)[0];
  const lanStorstFolk = [...l.kommuner].sort((a, b) => (b.folkmangd ?? 0) - (a.folkmangd ?? 0))[0];
  if (lanFlest === k && k.lanRank !== 1 && lanStorstFolk !== k) c.push({ typ: "lan-flest", v: 1 + k.antal / l.antal * 2, m: `${K} har flest skyddsrum av kommunerna i ${l.namn}, ${tal(n)} stycken.` });
  if (k.platser / l.platser >= 0.4 && l.kommuner.length >= 4) c.push({ typ: "lan-andel", v: (k.platser / l.platser) * 4, m: `${procent(k.platser / l.platser)} av alla skyddsrumsplatser i ${l.namn} finns i ${K}.` });
  const regler = new Set(sr.map((s) => s.regel).filter(Boolean));
  if (n >= 5 && regler.size === 1) c.push({ typ: "en-regel", v: 1.5 + n / 50, m: `Samtliga skyddsrum i ${K} är byggda efter samma regelverk, ${[...regler][0]}.` });
  if (n >= 5 && k.median >= 2 * TOTALT.median) c.push({ typ: "median-stor", v: k.median / TOTALT.median, m: `Ett typiskt skyddsrum i ${K} rymmer ${tal(k.median)} personer, mer än dubbelt så många som i Sverige som helhet (${tal(TOTALT.median)}).` });
  if (n >= 5 && k.median <= 0.5 * TOTALT.median) c.push({ typ: "median-liten", v: TOTALT.median / k.median, m: `Medianskyddsrummet i ${K} har bara ${tal(k.median)} platser, mindre än hälften av rikets ${tal(TOTALT.median)}.` });
  const fg = flestPaGata(sr, 4);
  if (fg) c.push({ typ: "gata", v: 1 + fg.n / 4, m: `Ingen gata i ${K} har fler skyddsrum än ${fg.gata}, där registret har ${tal(fg.n)} stycken.` });
  const aldsta = sr.filter((s) => s.regel === "A6" || s.regel === "S3");
  if (aldsta.length) c.push({ typ: "aldsta-enskilt", v: 1.5 + aldsta.length / 5, m: aldsta.length === 1
    ? `Ett av landets äldsta skyddsrum finns här: ${plats(aldsta[0])}, byggt efter ${aldsta[0].regel === "A6" ? "A6 (1938–1940)" : "S3 (1940–1945)"}.`
    : `${tal(aldsta.length)} skyddsrum här följer de allra äldsta reglerna, A6 eller S3, som gällde 1938–1945.` });
  const lanMedian = median(l.skyddsrum.map((s) => s.platser));
  if (n >= 5 && k.median >= 1.5 * lanMedian && k.median < 2 * TOTALT.median) c.push({ typ: "median-lan", v: k.median / lanMedian, m: `Skyddsrummen är större än i resten av ${l.namn}: medianen är ${tal(k.median)} platser mot länets ${tal(lanMedian)}.` });
  if (k.orter.length === 1 && k.orter[0].namn !== "Övriga" && n >= 5) c.push({ typ: "en-ort", v: 1.3, m: `Alla ${tal(n)} skyddsrum ligger ${iOrt(k.orter[0].namn)}.` });
  // SCB:s tätorter i kommunen (bara kommunens egna, inte en storstadstätort som sträcker sig in i kommunen).
  const egnaT = k.tatorter.filter((t) => t.kommunkod === k.kommunkod);
  const tomT = egnaT.filter((t) => !t.antal && t.narmast && t.bef >= 1000);
  if (tomT.length) { const t = tomT[0]; c.push({ typ: "t-utan-storst", v: 1 + t.bef / 3000, m: `${t.namn}, med ${tal(t.bef)} invånare, har inget skyddsrum innanför tätortsgränsen; det närmaste ligger ${kmText(t.narmast.km)} från tätortens mitt, på ${plats(t.narmast.s)}${t.narmast.s.kommunkod !== k.kommunkod ? ` i ${t.narmast.s.kommun}` : ""}.` }); }
  if (egnaT.length >= 4 && egnaT.every((t) => t.antal)) c.push({ typ: "t-alla", v: 1 + egnaT.length / 4, m: `Var och en av kommunens ${tal(egnaT.length)} tätorter har minst ett skyddsrum innanför tätortsgränsen.` });
  const utanfor = n - k.iTatort;
  if (n >= 10 && utanfor / n >= 0.1) c.push({ typ: "t-utanfor", v: (utanfor / n) * 10, m: `${tal(utanfor)} av skyddsrummen (${procent(utanfor / n)}) ligger utanför SCB:s tätortsgränser, vilket är ovanligt: i hela landet ligger nästan alla skyddsrum i en tätort.` });
  const o120 = over120(sr);
  if (n >= 8 && o120 >= RIKET_120 + 0.2) c.push({ typ: "over-120", v: (o120 - RIKET_120) * 8, m: `${procent(o120)} av skyddsrummen har fler än 120 platser, alltså fler än ett nytt skyddsrum får byggas för i dag (${procent(RIKET_120)} i landet).` });
  if (n >= 8 && o120 <= RIKET_120 - 0.2) c.push({ typ: "under-120", v: (RIKET_120 - o120) * 8, m: `Bara ${procent(o120)} av skyddsrummen i ${K} är större än 120 platser, mot ${procent(RIKET_120)} i hela landet.` });

  // ---- Omgång 2: fler faktatyper ur sidans egna tabeller (granskning: 3–5 meningar per sida) ----
  const kt = k.tackning, lt = l.tackning;
  if (kt >= lt * 1.15) V(c, "tack-lan-hog", 1 + Math.min(kt / lt, 3) / 2, [
    `Skyddsrummen i ${K} har plats för ${pct(kt)} av invånarna, mer än ${l.namn} som helhet (${pct(lt)}).`,
    `I ${K} räcker skyddsrumsplatserna till ${pct(kt)} av de ${tal(k.folkmangd)} invånarna, medan länet ligger på ${pct(lt)}.`,
    `${K} ligger över länet: skyddsrumsplatser för ${pct(kt)} av invånarna mot ${pct(lt)} i ${l.namn}.`,
    `Jämfört med ${l.namn} (${pct(lt)}) har ${K} gott om skyddsrumsplatser: ${tal(k.platser)} platser på ${tal(k.folkmangd)} invånare.`,
    `Fler får plats i skyddsrummen i ${K} än i länet i genomsnitt, ${pct(kt)} mot ${pct(lt)}.`,
    `${tal(k.platser)} skyddsrumsplatser i ${K} räcker till ${pct(kt)} av befolkningen, en högre andel än i ${l.namn} (${pct(lt)}).`,
  ]);
  if (kt <= lt * 0.85) V(c, "tack-lan-lag", 1 + Math.min(lt / Math.max(kt, 0.01), 3) / 2, [
    `Skyddsrummen i ${K} har plats för ${pct(kt)} av invånarna, mindre än ${l.namn} som helhet (${pct(lt)}).`,
    `Skyddsrumsplatserna i ${K} räcker bara till ${pct(kt)} av de ${tal(k.folkmangd)} invånarna, under länets ${pct(lt)}.`,
    `${K} ligger under länet: skyddsrumsplatser för ${pct(kt)} av invånarna mot ${pct(lt)} i ${l.namn}.`,
    `Jämfört med ${l.namn} (${pct(lt)}) har ${K} ont om skyddsrumsplatser: ${tal(k.platser)} platser på ${tal(k.folkmangd)} invånare.`,
    `Färre får plats i skyddsrummen i ${K} än i länet i genomsnitt, ${pct(kt)} mot ${pct(lt)}.`,
    `${tal(k.platser)} skyddsrumsplatser i ${K} räcker till ${pct(kt)} av befolkningen, en lägre andel än i ${l.namn} (${pct(lt)}).`,
  ]);
  if (k.rank > 15 && k.rank <= MED_SR - 15) V(c, "rank-mitt", 0.6, [
    `Räknat i skyddsrumsplatser per invånare hamnar ${K} på plats ${k.rank} av 290 kommuner.`,
    `${K} är kommun nummer ${k.rank} av 290 när skyddsrumsplatserna delas med folkmängden.`,
    `Med ${pct(kt)} av invånarna i skyddsrummen ligger ${K} på plats ${k.rank} i landet.`,
    `I landets jämförelse av skyddsrumsplatser per invånare har ${K} placering ${k.rank} av 290.`,
    `${k.rank - 1} kommuner har en högre andel skyddsrumsplatser per invånare än ${K}, ${290 - k.rank} en lägre eller inga skyddsrum alls.`,
  ]);
  if (lanMed >= 4 && k.lanRank > 1 && k.lanRank < lanMed) V(c, "lan-rank", 0.5, [
    `Av de ${tal(lanMed)} kommunerna med skyddsrum i ${l.namn} har ${K} den ${k.lanRank}:e högsta andelen platser per invånare.`,
    `I ${l.namn} ligger ${K} på plats ${k.lanRank} av ${tal(lanMed)} räknat i skyddsrumsplatser per invånare.`,
    `Inom ${l.namn} placerar sig ${K} som nummer ${k.lanRank} av ${tal(lanMed)} kommuner med skyddsrum, räknat per invånare.`,
    `${k.lanRank - 1} av kommunerna i ${l.namn} har en högre andel skyddsrumsplatser per invånare än ${K}.`,
  ]);
  const pAndel = andelIn(k.platser, l.platser), fAndel = andelIn(k.folkmangd, l.folk);
  if (l.kommuner.length >= 4 && pAndel >= 0.05 && Math.abs(pAndel - fAndel) >= 0.04) V(c, "lan-andel-folk", 1 + Math.abs(pAndel - fAndel) * 8, [
    `${K} har ${procent(pAndel)} av skyddsrumsplatserna i ${l.namn} men ${procent(fAndel)} av länets invånare.`,
    `Av länets skyddsrumsplatser ligger ${procent(pAndel)} i ${K}, där ${procent(fAndel)} av invånarna i ${l.namn} bor.`,
    `Räknat mot folkmängden har ${K} ${pAndel > fAndel ? "mer" : "mindre"} än sin andel av länets skyddsrum: ${procent(pAndel)} av platserna och ${procent(fAndel)} av invånarna.`,
    `${procent(fAndel)} av invånarna i ${l.namn} bor i ${K}, som har ${procent(pAndel)} av länets skyddsrumsplatser.`,
  ]);
  const tUtan = egnaT.filter((t) => !t.antal);
  const bUtan = tUtan.reduce((a, t) => a + t.bef, 0);
  if (tUtan.length >= 2 && bUtan >= 300) V(c, "t-utan-sum", 1 + Math.min(bUtan / Math.max(k.folkmangd, 1), 0.5) * 6, [
    `${tal(bUtan)} invånare i ${K} bor i någon av ${tal(tUtan.length)} tätorter utan eget skyddsrum, störst av dem ${tUtan[0].namn} (${tal(tUtan[0].bef)}).`,
    `${tal(tUtan.length)} av tätorterna i ${K} saknar skyddsrum innanför tätortsgränsen; tillsammans bor där ${tal(bUtan)} personer.`,
    `I ${K} har ${lista(tUtan.slice(0, 3).map((t) => t.namn))}${tUtan.length > 3 ? ` och ${tal(tUtan.length - 3)} till` : ""} inget eget skyddsrum, med sammanlagt ${tal(bUtan)} invånare.`,
    `Tätortsbor utan skyddsrum i sin egen tätort: ${tal(bUtan)} i ${K}, fördelade på ${tal(tUtan.length)} tätorter.`,
    `${tUtan[0].namn} är den största tätorten i ${K} utan eget skyddsrum, med ${tal(tUtan[0].bef)} invånare; ${tal(tUtan.length - 1)} ${tUtan.length === 2 ? "tätort till saknar" : "tätorter till saknar"} också skyddsrum.`,
    `Av invånarna i ${K} bor ${procent(bUtan / Math.max(k.folkmangd, 1))} i tätorter där registret inte har något skyddsrum.`,
  ]);
  const tEn = egnaT.filter((t) => t.skyddsrum.filter((s) => s.kommunkod === k.kommunkod).length === 1);
  if (tEn.length >= 2) V(c, "t-ensam", 1 + tEn.length / 4, [
    `${lista(tEn.slice(0, 4).map((t) => t.namn))} har ett enda skyddsrum var i ${K}.`,
    `I ${tal(tEn.length)} av tätorterna i ${K} finns bara ett skyddsrum, bland dem ${lista(tEn.slice(0, 3).map((t) => t.namn))}.`,
  ]);
  const tHog = egnaT.filter((t) => t.antal && t.bef >= 200 && !t.flerKommuner && t.kommunkod === k.kommunkod && t.tackning >= 1).sort((a, b) => b.tackning - a.tackning)[0];
  if (tHog) V(c, "t-over", 1 + Math.min(tHog.tackning, 4) / 2, [
    `I tätorten ${tHog.namn} i ${K} finns fler skyddsrumsplatser (${tal(tHog.platser)}) än invånare (${tal(tHog.bef)}).`,
    `${tHog.namn} har skyddsrumsplatser för ${pct(tHog.tackning)} av sina ${tal(tHog.bef)} invånare, högst bland tätorterna i ${K}.`,
    `Räknat per invånare har ${tHog.namn} flest skyddsrumsplatser av tätorterna i ${K}: ${tal(tHog.platser)} platser på ${tal(tHog.bef)} personer.`,
    `Alla ${tal(tHog.bef)} invånare i ${tHog.namn} skulle rymmas i tätortens skyddsrum, som har ${tal(tHog.platser)} platser – ovanligt i ${K}.`,
    `${tHog.namn} sticker ut i ${K} med ${pct(tHog.tackning)} skyddsrumsplatser per invånare.`,
  ]);
  // Tätorter med egna namn: den som har längst till ett skyddsrum, och den största tätortens skyddsrum.
  const tLangst = egnaT.filter((t) => !t.antal && t.narmast && t.bef >= 200).sort((a, b) => b.narmast.km - a.narmast.km)[0];
  if (tLangst && tLangst.narmast.km >= 3) {
    const ns = tLangst.narmast.s, nOrt = ns.ort && ns.ort !== "Övriga" && ns.ort !== tLangst.namn ? ` i ${ns.ort}` : "";
    V(c, "t-langst-utan", 0.9 + Math.min(tLangst.narmast.km, 30) / 15, [
      `Från tätorten ${tLangst.namn} (${tal(tLangst.bef)} invånare) i ${K} är det ${kmText(tLangst.narmast.km)} fågelvägen till närmaste skyddsrum, ${plats(ns)}${nOrt}.`,
      `${tLangst.namn} har inget skyddsrum; närmast för de ${tal(tLangst.bef)} invånarna är ${plats(ns)}${nOrt}, ${kmText(tLangst.narmast.km)} bort.`,
      `Längst till ett skyddsrum bland tätorterna i ${K} har ${tLangst.namn}: ${kmText(tLangst.narmast.km)} till ${plats(ns)}${nOrt}.`,
      `Invånarna i ${tLangst.namn} har ${kmText(tLangst.narmast.km)} till skyddsrummet på ${plats(ns)}${nOrt}, det närmaste från tätortens mitt.`,
      `Skyddsrummet på ${plats(ns)}${nOrt} är det närmaste för ${tLangst.namn} i ${K}, men ligger ${kmText(tLangst.narmast.km)} fågelvägen bort.`,
      `I ${tLangst.namn} bor ${tal(tLangst.bef)} personer utan eget skyddsrum i tätorten; ${kmText(tLangst.narmast.km)} bort finns ${plats(ns)}${nOrt}.`,
      `Tätorten ${tLangst.namn} saknar skyddsrum, och vägen fågelvägen till det närmaste, ${plats(ns)}${nOrt}, är ${kmText(tLangst.narmast.km)}.`,
      `${kmText(tLangst.narmast.km)}: så långt är det från ${tLangst.namn} i ${K} till ett skyddsrum (${plats(ns)}${nOrt}).`,
      `Den som bor i ${tLangst.namn} har närmast till skyddsrummet ${plats(ns)}${nOrt}, ${kmText(tLangst.narmast.km)} bort räknat från tätortens mitt.`,
      `Inget skyddsrum finns i ${tLangst.namn}, en av tätorterna i ${K}; närmaste är ${plats(ns)}${nOrt} på ${kmText(tLangst.narmast.km)} avstånd.`,
    ]);
  }
  const tBef = egnaT.filter((t) => !t.flerKommuner).sort((a, b) => b.bef - a.bef)[0];
  const tBefSr = tBef ? sr.filter((x) => x.ort === tBef.namn) : [];
  if (tBef && tBef.bef >= 1000 && tBef.antal >= 1 && tBef.antal <= 2 && tBef.tackning < 0.15 && tBefSr.length) V(c, "t-storst-fa", 1.2 + (0.15 - tBef.tackning) * 8, [
    `${tBef.namn}, den största tätorten i ${K} med ${tal(tBef.bef)} invånare, har ${tBef.antal === 1 ? "ett enda skyddsrum" : "bara två skyddsrum"}: ${plats(tBefSr[0])} med ${tal(tBefSr[0].platser)} platser.`,
    `I kommunens största tätort ${tBef.namn} räcker skyddsrumsplatserna till ${pct(tBef.tackning)} av invånarna; ${plats(tBefSr[0])} har ${tal(tBefSr[0].platser)} platser.`,
    `Trots att ${tBef.namn} är störst i ${K} (${tal(tBef.bef)} invånare) finns där bara ${tal(tBef.platser)} skyddsrumsplatser, på ${plats(tBefSr[0])}.`,
  ]);
  const tSt = egnaT.filter((t) => t.antal && !t.flerKommuner).sort((a, b) => b.antal - a.antal || b.bef - a.bef)[0];
  const tStSr = tSt ? sr.filter((x) => x.ort === tSt.namn).sort((a, b) => b.platser - a.platser) : [];
  if (tSt && tStSr.length >= 2 && tSt.namn !== K) V(c, "t-storsta-sr", 0.5 + tSt.antal / Math.max(n, 1), [
    `${tal(tSt.antal)} av de ${tal(n)} skyddsrummen i ${K} ligger i ${tSt.namn}, där ${plats(tStSr[0])} är störst med ${tal(tStSr[0].platser)} platser.`,
    `I ${tSt.namn}, tätorten med flest skyddsrum i kommunen, finns ${tal(tSt.platser)} skyddsrumsplatser för ${tal(tSt.bef)} invånare; ${plats(tStSr[0])} har flest.`,
    `Tätorten ${tSt.namn} har ${tal(tSt.antal)} skyddsrum, bland dem ${plats(tStSr[0])} (${tal(tStSr[0].platser)} platser) och ${plats(tStSr[1])} (${tal(tStSr[1].platser)}).`,
    `Flest skyddsrum i ${K} har ${tSt.namn}: ${tal(tSt.antal)} stycken, varav det största på ${plats(tStSr[0])}.`,
  ]);
  const forUtan = UTAN_NARMAST.filter((x) => x.n && x.n.s.kommunkod === k.kommunkod);
  if (forUtan.length) V(c, "narmast-for-utan", 3, [
    `För invånarna i ${lista(forUtan.map((x) => x.u.namn))}, som saknar skyddsrum, ligger det närmaste i ${K}: ${plats(forUtan[0].n.s)}, ${kmText(forUtan[0].n.km)} från kommunens mitt.`,
  ]);
  const gd = g.map(({ k: x }) => ({ x, d: x.tackning - kt })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d))[0];
  if (gd && Math.abs(gd.d) >= 0.25) V(c, "granne-diff", 1 + Math.min(Math.abs(gd.d), 2), [
    `Störst skillnad mot grannkommunerna: i ${K} får ${pct(kt)} av invånarna plats i skyddsrummen, i ${gd.x.namn} ${pct(gd.x.tackning)}.`,
    `Grannkommunen ${gd.x.namn} har skyddsrumsplatser för ${pct(gd.x.tackning)} av invånarna, ${K} för ${pct(kt)}.`,
    `Mellan ${K} (${pct(kt)}) och ${gd.x.namn} (${pct(gd.x.tackning)}) skiljer det mest i skyddsrumsplatser per invånare bland grannarna.`,
    `Ingen av de sex närmaste kommunerna skiljer sig så mycket från ${K} i skyddsrumsplatser per invånare som ${gd.x.namn}: ${pct(gd.x.tackning)} mot ${pct(kt)}.`,
    `${gd.x.namn}, en av grannkommunerna, har ${gd.d > 0 ? "betydligt fler" : "betydligt färre"} skyddsrumsplatser per invånare än ${K} (${pct(gd.x.tackning)} mot ${pct(kt)}).`,
  ]);
  const mel = andel(sr, (s) => s.platser > 120 && s.platser < 500), Rmel = andel(ALLA, (s) => s.platser > 120 && s.platser < 500);
  if (n >= 8 && mel >= Rmel + 0.15) V(c, "storlek-121", (mel - Rmel) * 6, [
    `${procent(mel)} av skyddsrummen i ${K} har mellan 121 och 499 platser, mot ${procent(Rmel)} i riket.`,
    `Mellanstora skyddsrum dominerar i ${K}: ${procent(mel)} rymmer 121–499 personer (riket ${procent(Rmel)}).`,
  ]);
  const p60 = andel(sr, (s) => s.platser >= 60 && s.platser <= 120), R60 = andel(ALLA, (s) => s.platser >= 60 && s.platser <= 120);
  if (n >= 8 && p60 >= R60 + 0.15) V(c, "storlek-60", (p60 - R60) * 6, [
    `${procent(p60)} av skyddsrummen i ${K} har 60–120 platser, inom spannet 30–120 som SR 15 anger för nya skyddsrum (riket ${procent(R60)}).`,
    `I ${K} ligger ${procent(p60)} av skyddsrummen i spannet 60–120 platser, mot ${procent(R60)} i landet.`,
  ]);
  const gasdim = andel(sr, (s) => s.luft === "Gas- och dimfilter"), Rgd = andel(ALLA, (s) => s.luft === "Gas- och dimfilter");
  if (n >= 5 && gasdim >= Rgd + 0.15) V(c, "gasdim", (gasdim - Rgd) * 6, [
    `${procent(gasdim)} av skyddsrummen i ${K} har gas- och dimfilter, som enligt handboken SK 16 inte längre godtas (riket ${procent(Rgd)}).`,
    `I ${K} är gas- och dimfilter vanligast i skyddsrummen, ${procent(gasdim)} mot ${procent(Rgd)} i landet; filtertypen godtas inte längre enligt SK 16.`,
  ]);
  const fag = andel(sr, (s) => s.luft === "FAG"), Rfag = andel(ALLA, (s) => s.luft === "FAG");
  if (n >= 5 && fag >= Rfag + 0.15) V(c, "fag", (fag - Rfag) * 5, [
    `${procent(fag)} av skyddsrummen i ${K} har FAG-filter, den enda luftrenartyp som SK 16 godkänner för normalskyddsrum (riket ${procent(Rfag)}).`,
    `Luftrenaren FAG, som infördes 1972, finns i ${procent(fag)} av skyddsrummen i ${K}, mot ${procent(Rfag)} i landet.`,
    `I ${K} har ${procent(fag)} av skyddsrummen luftrenaren FAG, i hela Sverige ${procent(Rfag)}.`,
    `FAG-filtret är vanligare i ${K} än i riket: ${procent(fag)} av skyddsrummen mot ${procent(Rfag)}.`,
  ]);
  const per = periodAndelar(sr), R = RIKET.perioder;
  if (n >= 5 && per[1] >= R[1] + 0.2) V(c, "period-mellan", (per[1] - R[1]) * 5, [
    `${procent(per[1])} av skyddsrummen i ${K} byggdes efter reglerna som gällde 1961–1992 (NSKR till TB78), mot ${procent(R[1])} i riket.`,
    `De flesta skyddsrummen i ${K} är från perioden 1961–1992: ${procent(per[1])}, jämfört med ${procent(R[1])} i hela landet.`,
  ]);
  if (n >= 5 && per[0] >= R[0] + 0.2) V(c, "period-gammal", (per[0] - R[0]) * 5, [
    `I ${K} följer ${procent(per[0])} av skyddsrummen byggregler från tiden före 1961; i riket är andelen ${procent(R[0])}.`,
    `I ${K} är skyddsrummen äldre än i landet i stort: ${procent(per[0])} följer regler från 1938–1961 (riket ${procent(R[0])}).`,
  ]);
  if (n >= 5 && k.median <= 0.67 * lanMedian && k.median > 0.5 * TOTALT.median) V(c, "median-lan-liten", lanMedian / k.median, [
    `Skyddsrummen i ${K} är mindre än i resten av ${l.namn}: medianen är ${tal(k.median)} platser mot länets ${tal(lanMedian)}.`,
    `Ett typiskt skyddsrum i ${K} har ${tal(k.median)} platser, färre än länets median på ${tal(lanMedian)}.`,
    `Medianskyddsrummet i ${K} rymmer ${tal(k.median)} personer; i ${l.namn} som helhet ${tal(lanMedian)}.`,
    `${K} har mindre skyddsrum än länet: hälften har högst ${tal(k.median)} platser, mot ${tal(lanMedian)} i ${l.namn}.`,
  ]);
  const spec = sr.filter((s) => s.special).length;
  if (spec >= 1) V(c, "special", 0.9 + spec / 10, [
    `Registret märker ${spec === 1 ? "ett av skyddsrummen" : `${tal(spec)} av skyddsrummen`} i ${K} som specialskyddsrum; de kontrolleras av Myndigheten för civilt försvar även efter 2026.`,
  ]);
  if (k.sr15.length) V(c, "sr15", 1.4 + k.sr15.length / 4, [
    `${lista(k.sr15)} i ${K} ${k.sr15.length === 1 ? "är skyddsrumstätort" : "är skyddsrumstätorter"} enligt SR 15, där skyddsrummen ska underhållas och bara undantagsvis avvecklas.`,
    `Skyddsrummen i ${lista(k.sr15)} ligger i ${k.sr15.length === 1 ? "en av landets" : `${tal(k.sr15.length)} av landets`} 140 skyddsrumstätorter (SR 15, bilaga A), vilket gör avveckling i ${K} till ett undantag.`,
  ]);
  // Största skyddsrummet är en egen uppgift för varje kommun. Låg vikt: meningen tas bara
  // där starkare meningar saknas.
  if (n >= 3) V(c, "storst-egen", 0.35 + s1.platser / 5000, [
    `Största skyddsrummet i ${K} är ${plats(s1)} med ${tal(s1.platser)} platser, ${procent(s1.platser / k.platser)} av kommunens skyddsrumsplatser.`,
    `${plats(s1)} rymmer flest i ${K}: ${tal(s1.platser)} av kommunens ${tal(k.platser)} skyddsrumsplatser.`,
    `Av de ${tal(k.platser)} skyddsrumsplatserna i ${K} finns ${tal(s1.platser)} i ett och samma skyddsrum, ${plats(s1)}.`,
    `Det största av de ${tal(n)} skyddsrummen i ${K} ligger på ${plats(s1)} och har ${tal(s1.platser)} platser.`,
    `${tal(s1.platser)} platser har skyddsrummet på ${plats(s1)}, det största i ${K}.`,
    `Flest platser i ${K} har ${plats(s1)}, där ${tal(s1.platser)} personer ska få plats i skyddsrummet.`,
  ]);
  const st = egnaT[0];
  if (st && st.bef >= 10000 && !k.sr15.length && !st.sr15.length) V(c, "ej-sr15", 1 + st.bef / 40000, [
    `${st.namn} har ${tal(st.bef)} invånare men finns inte bland de 140 skyddsrumstätorterna i SR 15, så skyddsrummen i ${K} omfattas inte av det särskilda skyddet mot avveckling.`,
  ]);
  // ---- Omgång 3: SCB:s 1 km-rutor och kommuntabeller 2025 (CC0) ----
  const sg = scbKommun(k), R2 = SCB?.riket;
  if (sg && R2) {
    const km = (x) => (x < 1 ? "under en kilometer" : `${dec(x, 1)} km`);
    const bort20 = 1 - sg.inom[20], n20 = Math.round(sg.bef * bort20);
    if (bort20 >= 0.04 && n20 >= 100) V(c, "avst-20", 1.5 + bort20 * 8, [
      `${procent(bort20)} av invånarna i ${K}, ungefär ${tal(n20)} personer, bor mer än 20 km fågelvägen från närmaste skyddsrum.`,
      `För ungefär ${tal(n20)} invånare i ${K} är närmaste skyddsrum över 20 km bort räknat fågelvägen, ${procent(bort20)} av kommunen.`,
      `I ${K} har ${procent(bort20)} av befolkningen mer än två mil fågelvägen till ett skyddsrum.`,
      `Över 20 km till närmaste skyddsrum: så långt har ungefär ${tal(n20)} av invånarna i ${K}.`,
      `Längst bort i ${K} bor folk ${km(sg.langstKm)} från ett skyddsrum, och ${procent(bort20)} av invånarna har mer än 20 km.`,
    ]);
    const d2 = R2.inom[2] - sg.inom[2];
    if (sg.medianKm >= 1) V(c, "avst-median", 0.9 + Math.min(sg.medianKm, 10) / 5, [
      `Hälften av invånarna i ${K} bor längre än ${km(sg.medianKm)} fågelvägen från närmaste skyddsrum.`,
      `Medianinvånaren i ${K} har ${km(sg.medianKm)} till ett skyddsrum, i riket under en kilometer.`,
      `För var tionde invånare i ${K} är det mer än ${km(sg.p90Km)} till ett skyddsrum, och hälften har över ${km(sg.medianKm)}.`,
    ]);
    if (d2 >= 0.2) V(c, "avst-2-lag", 1 + d2 * 4, [
      `Inom 2 km från ett skyddsrum bor ${pct(sg.inom[2])} av invånarna i ${K}, mot ${pct(R2.inom[2])} i hela landet.`,
      `${K} har långt till skyddsrummen: bara ${pct(sg.inom[2])} av befolkningen bor inom 2 km fågelvägen, i riket ${pct(R2.inom[2])}.`,
      `Medan ${pct(R2.inom[2])} av Sveriges invånare har högst 2 km till ett skyddsrum gäller det ${pct(sg.inom[2])} i ${K}.`,
      `Räknat på var folk bor har ${K} placering ${AVST_RANG[k.kommunkod]} av 290: ${pct(sg.inom[2])} bor inom 2 km från ett skyddsrum.`,
      `Färre än i de flesta kommuner har nära till skyddsrum i ${K}, där ${pct(sg.inom[2])} bor inom 2 km.`,
      `I ${K} bor ${pct(1 - sg.inom[2])} av invånarna mer än 2 km från närmaste skyddsrum, mot ${pct(1 - R2.inom[2])} i riket.`,
      `Hälften av invånarna i ${K} har ${km(sg.medianKm)} eller kortare till ett skyddsrum, men bara ${pct(sg.inom[2])} bor inom 2 km.`,
    ]);
    if (AVST_RANG[k.kommunkod] <= 20) V(c, "avst-topp", 1.2 + (21 - AVST_RANG[k.kommunkod]) / 10, [
      `${pct(sg.inom[2])} av invånarna i ${K} bor inom 2 km från ett skyddsrum, plats ${AVST_RANG[k.kommunkod]} bland landets 290 kommuner.`,
      `Nästan alla i ${K} har nära till ett skyddsrum: ${pct(sg.inom[1])} bor inom en kilometer fågelvägen.`,
      `Få kommuner har så nära till skyddsrum som ${K}, där ${pct(sg.inom[2])} av befolkningen bor inom 2 km.`,
    ]);
    const e10 = sg.inom[10] - sg.inomEgna[10];
    if (e10 >= 0.04) V(c, "avst-granne", 1 + e10 * 10, [
      `Skyddsrum i grannkommunerna är närmast för en del av ${K}: inom 10 km når ${pct(sg.inom[10])} ett skyddsrum, men bara ${pct(sg.inomEgna[10])} om man räknar kommunens egna.`,
      `Utan grannkommunernas skyddsrum skulle ${pct(sg.inomEgna[10])} av invånarna i ${K} ha högst 10 km till ett skyddsrum; med dem är det ${pct(sg.inom[10])}.`,
      `För ${procent(e10)} av invånarna i ${K} ligger närmaste skyddsrum inom 10 km men i en annan kommun.`,
    ]);
    const a65 = sg.o65inom2 - sg.inom[2];
    if (Math.abs(a65) >= 0.05 && sg.o65 >= 300) V(c, a65 > 0 ? "avst-65-nara" : "avst-65-langt", 0.8 + Math.abs(a65) * 8, a65 > 0 ? [
      `Äldre bor närmare skyddsrummen i ${K}: ${pct(sg.o65inom2)} av dem som är 65 år eller äldre har högst 2 km, mot ${pct(sg.inom[2])} av alla invånare.`,
      `Av de ${tal(sg.o65)} invånarna i ${K} som fyllt 65 bor ${pct(sg.o65inom2)} inom 2 km från ett skyddsrum, fler än i befolkningen som helhet.`,
      `I ${K} har pensionärerna oftare nära till skyddsrum än andra: ${pct(sg.o65inom2)} av 65-plussarna bor inom 2 km.`,
    ] : [
      `Äldre har längre till skyddsrummen i ${K}: ${pct(sg.o65inom2)} av invånarna över 65 bor inom 2 km, mot ${pct(sg.inom[2])} av alla.`,
      `Av de ${tal(sg.o65)} invånarna i ${K} som fyllt 65 bor bara ${pct(sg.o65inom2)} inom 2 km från ett skyddsrum.`,
      `I ${K} bor 65-plussarna oftare långt från skyddsrum än andra, ${pct(1 - sg.o65inom2)} av dem har mer än 2 km.`,
    ]);
    const a15 = sg.u15inom2 - sg.inom[2];
    if (Math.abs(a15) >= 0.05 && sg.u15 >= 300) V(c, a15 > 0 ? "avst-barn-nara" : "avst-barn-langt", 0.7 + Math.abs(a15) * 8, [
      `${pct(sg.u15inom2)} av barnen under 15 år i ${K} bor inom 2 km från ett skyddsrum, ${a15 > 0 ? "fler" : "färre"} än bland alla invånare (${pct(sg.inom[2])}).`,
      `Barnfamiljerna i ${K} bor ${a15 > 0 ? "närmare" : "längre från"} skyddsrummen än genomsnittet: ${pct(sg.u15inom2)} av barnen har högst 2 km.`,
      `Räknat på de ${tal(sg.u15)} barnen under 15 år i ${K} har ${pct(sg.u15inom2)} ett skyddsrum inom 2 km.`,
    ]);
    const ut = sg.utanTatort / sg.folk2025;
    if (ut >= 0.35) V(c, "utanfor-tatort", 0.8 + ut * 2, [
      `${procent(ut)} av invånarna i ${K} bor utanför tätort, medan skyddsrummen främst byggdes i tätorterna.`,
      `Utanför tätorterna i ${K} bor ${tal(sg.utanTatort)} personer enligt SCB, ${procent(ut)} av befolkningen i kommunen.`,
      `Var ${ut >= 0.5 ? "annan" : "tredje"} invånare i ${K} bor utanför tätort enligt SCB.`,
      `I ${K} bor ${tal(sg.utanTatort)} av ${tal(sg.folk2025)} invånare på landsbygden utanför tätorterna.`,
    ]);
    const f = (sg.folk2025 - sg.folk2002) / sg.folk2002;
    if (f <= -0.1) V(c, "folk-minus", 0.7 + -f * 4, [
      `Sedan 2002, då de sista skyddsrumsplatserna byggdes, har folkmängden i ${K} minskat med ${procent(-f)}, till ${tal(sg.folk2025)} invånare.`,
      `${K} har ${tal(sg.folk2002 - sg.folk2025)} färre invånare än 2002, och samma skyddsrum delas därför av färre.`,
      `Befolkningen i ${K} har krympt med ${procent(-f)} sedan inga nya skyddsrumsplatser längre byggs (2002).`,
    ]);
    if (f >= 0.25) V(c, "folk-plus", 0.7 + f * 3, [
      `Sedan 2002, då de sista skyddsrumsplatserna byggdes, har ${K} vuxit med ${procent(f)} till ${tal(sg.folk2025)} invånare.`,
      `${K} har ${tal(sg.folk2025 - sg.folk2002)} fler invånare än 2002, men inga nya skyddsrumsplatser har tillkommit sedan dess.`,
      `Befolkningen i ${K} har ökat med ${procent(f)} sedan 2002, året då skyddsrumsbyggandet upphörde.`,
    ]);
  }
  return c;
}

// ---------- Stadsdelar ----------
function ortKandidater(o) {
  const k = o.kommun, sr = o.skyddsrum, n = sr.length, c = [];
  const s1 = [...sr].sort((a, b) => b.platser - a.platser)[0];
  if (s1.nr === k.skyddsrum[0].nr) c.push({ typ: "o-storst-kommun", v: 3, m: `Det största skyddsrummet ${iHela(k.namn)}, ${plats(s1)} med ${tal(s1.platser)} platser, ligger här.` });
  const a = o.platser / k.platser;
  if (a >= 0.08) c.push({ typ: "o-andel", v: a * 20, m: `Stadsdelen har ${procent(a)} av alla skyddsrumsplatser ${iOrt(k.namn)}.` });
  if (o.median >= 1.5 * k.median) c.push({ typ: "o-stora", v: o.median / k.median, m: `Skyddsrummen här är större än i resten av ${k.namn}: medianen är ${tal(o.median)} platser mot kommunens ${tal(k.median)}.` });
  if (o.median <= 0.67 * k.median) c.push({ typ: "o-sma", v: k.median / o.median, m: `Medianen på ${tal(o.median)} platser är lägre än ${iOrt(k.namn)} totalt (${tal(k.median)}), så skyddsrummen här är i regel mindre.` });
  const sr_ = andel(sr, (s) => s.grupp === "sr"), ksr = andel(k.skyddsrum, (s) => s.grupp === "sr");
  if (sr_ >= ksr + 0.15) c.push({ typ: "o-regel-ny", v: (sr_ - ksr) * 8, m: `${procent(sr_)} av skyddsrummen följer de senaste byggreglerna (SR), fler än i kommunen i övrigt.` });
  const ald = andel(sr, (s) => s.grupp === "aldst" || s.grupp === "mellan"), kald = andel(k.skyddsrum, (s) => s.grupp === "aldst" || s.grupp === "mellan");
  if (ald >= kald + 0.15) c.push({ typ: "o-regel-gammal", v: (ald - kald) * 8, m: `Här är ${procent(ald)} av skyddsrummen byggda efter de äldre reglerna ASKR, NSKR eller tidigare, mot ${procent(kald)} ${iHela(k.namn)}.` });
  const fg = flestPaGata(sr, 3);
  if (fg) c.push({ typ: "o-gata", v: 1 + fg.n / 3, m: `Tätast med skyddsrum är det längs ${fg.gata} (${tal(fg.n)} stycken).` });
  const begr = sr.filter((s) => s.begransad);
  const o120 = over120(sr), k120 = over120(k.skyddsrum);
  if (o120 >= k120 + 0.15) c.push({ typ: "o-over-120", v: (o120 - k120) * 8, m: `${procent(o120)} av skyddsrummen här är större än 120 platser, fler än ${iHela(k.namn)} (${procent(k120)}).` });
  if (begr.length) c.push({ typ: "o-begr", v: 1 + begr.length, m: `${begr.length === 1 ? `Ett skyddsrum ${iOrt(o.namn)}, ${plats(begr[0])},` : `${tal(begr.length)} skyddsrum ${iOrt(o.namn)}`} har tillfällig begränsning i registret.` });
  // ---- Omgång 2 ----
  const O = o.namn, io = iOrt(O);
  const orter = k.orter.filter((x) => x.namn !== "Övriga").sort((a, b) => b.antal - a.antal);
  const rank = orter.indexOf(o) + 1;
  if (rank >= 1 && orter.length >= 5) V(c, "o-rank", rank <= 3 ? 1.5 : 0.6, [
    `Med ${tal(n)} skyddsrum har ${O} ${rank === 1 ? "flest" : `${rank}:e flest`} av de ${tal(orter.length)} stadsdelar och orter i ${k.namn} som registret går att koppla till.`,
    `${io} finns ${tal(n)} skyddsrum, plats ${rank} av ${tal(orter.length)} bland stadsdelarna i ${k.namn}.`,
    `Räknat i antal skyddsrum ligger ${O} på plats ${rank} av ${tal(orter.length)} i ${k.namn}.`,
  ]);
  const sAndel = s1.platser / o.platser;
  V(c, "o-storst", 0.7 + sAndel * 2, [
    `Största skyddsrummet ${io} är ${plats(s1)} med ${tal(s1.platser)} platser, ${procent(sAndel)} av stadsdelens platser.`,
    `${plats(s1)} rymmer flest ${io}: ${tal(s1.platser)} personer av stadsdelens ${tal(o.platser)} skyddsrumsplatser.`,
    `Av de ${tal(o.platser)} skyddsrumsplatserna ${io} finns ${tal(s1.platser)} på ${plats(s1)}.`,
  ]);
  const gr = o.nara?.[0];
  if (gr) V(c, "o-granne", 0.8, [
    `Grannområdet ${gr.namn}, inom 2 km, har ${tal(gr.antal)} skyddsrum och ${tal(gr.platser)} platser, medan ${O} har ${tal(n)} skyddsrum och ${tal(o.platser)} platser.`,
    `${O} har ${tal(n)} skyddsrum mot ${tal(gr.antal)} i grannområdet ${gr.namn}.`,
  ]);
  const p = periodAndelar(sr), pk = periodAndelar(k.skyddsrum);
  const pi = p.indexOf(Math.max(...p));
  if (p[pi] >= 0.5) V(c, "o-period", 0.5 + p[pi], [
    `${procent(p[pi])} av skyddsrummen ${io} är byggda efter regler från ${["1938–1961", "1961–1992", "1992 och senare"][pi]}, mot ${procent(pk[pi])} ${iHela(k.namn)}.`,
    `De flesta skyddsrummen ${io} följer reglerna från ${["1938–1961", "1961–1992", "1992 och senare"][pi]} (${procent(p[pi])}; kommunen ${procent(pk[pi])}).`,
  ]);
  const fagO = andel(sr, (s) => s.luft === "FAG"), fagK = andel(k.skyddsrum, (s) => s.luft === "FAG");
  if (Math.abs(fagO - fagK) >= 0.15) V(c, "o-fag", 0.6 + Math.abs(fagO - fagK) * 3, [
    `${procent(fagO)} av skyddsrummen ${io} har FAG-filter, den luftrenare som SK 16 godkänner, mot ${procent(fagK)} ${iHela(k.namn)}.`,
    `Andelen skyddsrum med FAG-filter är ${procent(fagO)} ${io} och ${procent(fagK)} ${iHela(k.namn)}.`,
  ]);
  // ---- Omgång 3: SCB:s statistikområden (RegSO 2025) som har ortens skyddsrum ----
  const rs = regsoForOrt(o).filter((x) => x.bef >= 500);
  const lag = [...rs].sort((a, b) => a.platser / a.bef - b.platser / b.bef)[0];
  const hog = [...rs].sort((a, b) => b.platser / b.bef - a.platser / a.bef)[0];
  if (rs.length >= 2 && lag && hog && hog.platser / hog.bef - lag.platser / lag.bef >= 0.5) V(c, "o-regso-spann", 1 + Math.min(hog.platser / hog.bef - lag.platser / lag.bef, 3) / 2, [
    `Inom ${O} skiljer det mycket: i SCB-området ${hog.namn} finns skyddsrumsplatser för ${pct(hog.platser / hog.bef)} av invånarna, i ${lag.namn} för ${pct(lag.platser / lag.bef)}.`,
    `Skyddsrummen ${io} är ojämnt fördelade, från ${pct(lag.platser / lag.bef)} platser per invånare i ${lag.namn} till ${pct(hog.platser / hog.bef)} i ${hog.namn}.`,
    `${lag.namn} har ${tal(lag.bef)} invånare men bara ${tal(lag.platser)} skyddsrumsplatser, medan ${hog.namn} har ${tal(hog.platser)} platser på ${tal(hog.bef)} invånare.`,
  ]);
  else if (rs.length === 1) V(c, "o-regso-ett", 0.6, [
    `Skyddsrummen ${io} ligger i SCB-området ${rs[0].namn}, som har ${tal(rs[0].bef)} invånare och ${tal(rs[0].platser)} platser.`,
    `I SCB:s statistikområde ${rs[0].namn}, där skyddsrummen ${io} finns, räcker platserna till ${pct(rs[0].platser / rs[0].bef)} av de ${tal(rs[0].bef)} invånarna.`,
  ]);
  return c;
}

// ---------- Län ----------
function lanKandidater(l) {
  const c = [], med = l.kommuner.filter((k) => k.antal > 0);
  const r = [...med].sort((a, b) => b.tackning - a.tackning);
  const utan = l.kommuner.filter((k) => k.antal === 0);
  if (l.rank <= 4) c.push({ typ: "l-topp", v: 5 - l.rank, m: `Bara ${l.rank === 1 ? "inget annat län" : `${tal(l.rank - 1)} ${l.rank === 2 ? "län" : "län"}`} har fler skyddsrumsplatser per invånare än ${l.namn}.` });
  if (l.rank >= LAN.length - 3) c.push({ typ: "l-botten", v: l.rank - LAN.length + 5, m: `${l.namn} har en av de lägsta andelarna skyddsrumsplatser per invånare bland Sveriges ${LAN.length} län.` });
  if (utan.length) c.push({ typ: "l-utan", v: 1 + utan.length, m: `${lista(utan.map((k) => k.namn))} ${utan.length === 1 ? "saknar" : "saknar alla"} skyddsrum enligt registret.` });
  if (r.length >= 3 && r[0].tackning >= 3 * r.at(-1).tackning) c.push({ typ: "l-spridning", v: r[0].tackning / r.at(-1).tackning / 3, m: `Skillnaden inom länet är stor: ${r[0].namn} har plats för ${pct(r[0].tackning)} av invånarna, ${r.at(-1).namn} för ${pct(r.at(-1).tackning)}.` });
  const st = [...l.kommuner].sort((a, b) => b.platser - a.platser)[0];
  if (st.platser / l.platser >= 0.5) c.push({ typ: "l-dominans", v: (st.platser / l.platser) * 3, m: `Mer än hälften av länets platser, ${procent(st.platser / l.platser)}, finns i ${st.namn}.` });
  const s1 = [...l.skyddsrum].sort((a, b) => b.platser - a.platser)[0];
  const lika = s1 ? l.skyddsrum.filter((s) => s.platser === s1.platser) : [];
  if (s1) c.push({ typ: "l-storst", v: s1.platser / 1000, m: lika.length === 1
    ? `Länets största skyddsrum är ${plats(s1)} ${iOrt(s1.kommun)} med ${tal(s1.platser)} platser.`
    : `De största skyddsrummen i länet har ${tal(s1.platser)} platser vardera, och ${tal(lika.length)} skyddsrum delar den platsen${lika.length > 4 ? ", bland dem" : ":"} ${lista(lika.slice(0, 4).map((s) => `${plats(s)} ${iOrt(s.kommun)}`))}.` });
  const sr_ = andel(l.skyddsrum, (s) => s.grupp === "sr");
  if (sr_ >= RIKET.sr + 0.08) c.push({ typ: "l-regel-ny", v: (sr_ - RIKET.sr) * 10, m: `Andelen skyddsrum byggda efter de senaste reglerna (SR) är ${procent(sr_)}, högre än rikets ${procent(RIKET.sr)}.` });
  const tt = l.tatorter.filter((t) => t.bef >= 1000), tom = tt.filter((t) => !t.antal);
  if (tt.length >= 5 && tom.length / tt.length >= 0.2) c.push({ typ: "l-tatort-utan", v: (tom.length / tt.length) * 6, m: `${tal(tom.length)} av länets ${tal(tt.length)} tätorter med minst 1 000 invånare saknar skyddsrum innanför tätortsgränsen; störst av dem är ${tom[0].namn} (${tal(tom[0].bef)} invånare).` });
  if (tt.length >= 5 && tom.length === 0) c.push({ typ: "l-tatort-alla", v: 2 + tt.length / 10, m: `Alla ${tal(tt.length)} tätorter i länet med minst 1 000 invånare har skyddsrum innanför tätortsgränsen.` });
  if (l.tackning >= TACKNING_SVERIGE * 1.15) c.push({ typ: "l-over-riket", v: l.tackning / TACKNING_SVERIGE, m: `Med plats för ${pct(l.tackning)} av invånarna ligger länet klart över rikets ${pct(TACKNING_SVERIGE)}.` });
  return c;
}

// ---------- Fördelning: typen till de sidor där den säger mest, i varv (en mening per sida först) ----------
function fordela(objekt, kand, nyckel, maxPerSida, takFor = () => maxPerSida, forst = () => 1, grupp = () => null) {
  const tak = new Map(objekt.map((o) => [nyckel(o), takFor(o)]));
  // Samma formulering (variant) högst en gång per grupp (län): grannsidor ska inte läsas som kopior av varandra.
  const gruppAv = new Map(objekt.map((o) => [nyckel(o), grupp(o)])), iGrupp = new Set();
  // forst: sidor med lite egen text i övrigt får välja före andra när samma meningstyp passar flera.
  const alla = objekt.flatMap((o) => kand(o).map((c) => ({ ...c, id: nyckel(o), prio: c.v * forst(o) })))
    .sort((a, b) => b.prio - a.prio || a.id.localeCompare(b.id) || a.typ.localeCompare(b.typ));
  const ok = new Map(), perTyp = new Map(), perSida = new Map();
  const bas = (c) => c.bas ?? c.typ;
  const varvMax = Math.max(maxPerSida, ...tak.values());
  for (let varv = 1; varv <= varvMax; varv++) for (const c of alla) {
    const tagna = ok.get(c.id) ?? [];
    const gk = c.bas && gruppAv.get(c.id) != null ? `${gruppAv.get(c.id)}|${c.typ}` : null;
    if ((gk && iGrupp.has(gk)) || varv > tak.get(c.id) || tagna.includes(c) || tagna.some((x) => bas(x) === bas(c)) || (perTyp.get(c.typ) ?? 0) >= MAX_PER_TYP || (perSida.get(c.id) ?? 0) >= varv) continue;
    ok.set(c.id, [...tagna, c]);
    if (gk) iGrupp.add(gk);
    perTyp.set(c.typ, (perTyp.get(c.typ) ?? 0) + 1);
    perSida.set(c.id, (perSida.get(c.id) ?? 0) + 1);
  }
  return ok;
}
const K_OK = fordela(KOMMUNER.filter((k) => k.egenSida || k.sammanslagen), kommunKandidater, (k) => k.kommunkod, 6, (k) => (k.antal < 40 ? 8 : 6), (k) => (k.antal < 25 ? 3 : k.antal < 40 ? 2 : 1), (k) => k.lan);
// Små kommuner har minst egen text i tabellerna, så de får fler meningar om det som sticker ut (taket per typ gäller ändå).
const O_OK = fordela([...ORTER, ...KOMMUNER.flatMap((k) => k.orter.filter((o) => o.sammanslagen))], ortKandidater, (o) => `${o.kommun.kommunkod}/${o.slug}`, 4);
const L_OK = fordela(LAN, lanKandidater, (l) => l.slug, 3);

// ---------- Kommunerna på länssidan ----------
// En mening per kommun och högst en per meningstyp och länssida, bara där kommunen avviker tydligt från riket.
// Varje typ används på högst L_MAX_TYP av de 21 länssidorna (under 1 % av sajtens sidor), de mest avvikande först.
const L_MAX_TYP = 3, L_MAX_SIDA = 6;
function lanKommunKandidater(k) {
  const sr = k.skyddsrum, n = sr.length, K = k.namn, c = [];
  if (!n) return c;
  const TS = TACKNING_SVERIGE, per = periodAndelar(sr), R = RIKET.perioder;
  if (k.tackning >= 1.5 * TS) c.push({ typ: "lk-tack-hog", v: k.tackning / TS, m: `${K} har skyddsrumsplatser för ${pct(k.tackning)} av invånarna, mer än en och en halv gång rikets ${pct(TS)}.` });
  if (k.tackning <= TS / 4) c.push({ typ: "lk-tack-lag", v: TS / Math.max(k.tackning, 0.005) / 4, m: `I ${K} räcker platserna till ${pct(k.tackning)} av de ${tal(k.folkmangd)} invånarna, högst en fjärdedel av rikets nivå.` });
  if (n >= 5 && per[0] >= R[0] + 0.3) c.push({ typ: "lk-gammal", v: (per[0] - R[0]) * 5, m: `${procent(per[0])} av skyddsrummen i ${K} byggdes efter regler som gällde före 1961, mot ${procent(R[0])} i riket.` });
  if (n >= 5 && per[1] >= R[1] + 0.3) c.push({ typ: "lk-mellan", v: (per[1] - R[1]) * 5, m: `Nästan hela beståndet i ${K} är från åren 1961–1992 (NSKR till TB78): ${procent(per[1])} av ${tal(n)} skyddsrum.` });
  const nya = sr.filter((s) => s.grupp === "sr").length;
  if (n >= 3 && nya / n >= R[2] + 0.15) c.push({ typ: "lk-ny", v: (nya / n - R[2]) * 8, m: `I ${K} är ${tal(nya)} av ${tal(n)} skyddsrum byggda efter dagens regelverk SR (från 1992), mot ${procent(R[2])} i riket.` });
  if (k.sr15.length >= 2) c.push({ typ: "lk-sr15", v: 1 + k.sr15.length / 2, m: `${K} har ${tal(k.sr15.length)} av landets 140 skyddsrumstätorter: ${lista(k.sr15)}.` });
  const egna = k.tatorter.filter((t) => t.kommunkod === k.kommunkod);
  const storT = egna[0];
  if (storT && storT.bef >= 10000 && !storT.sr15.length && !k.sr15.length) c.push({ typ: "lk-ej-sr15", v: storT.bef / 10000, m: `${storT.namn} har ${tal(storT.bef)} invånare men finns inte bland skyddsrumstätorterna i SR 15.` });
  const tom = egna.find((t) => !t.antal && t.bef >= 2000);
  if (tom) c.push({ typ: "lk-tatort-utan", v: tom.bef / 2000, m: `${tom.namn} i ${K} (${tal(tom.bef)} invånare) har inget skyddsrum innanför tätortsgränsen.` });
  if (n === 1) c.push({ typ: "lk-ensam", v: 2, m: `Hela ${K} har ett enda skyddsrum: ${plats(sr[0])} med ${tal(sr[0].platser)} platser.` });
  if (n >= 5 && k.median >= 2 * TOTALT.median) c.push({ typ: "lk-median-stor", v: k.median / TOTALT.median, m: `Skyddsrummen i ${K} är stora: hälften har ${tal(k.median)} platser eller fler, mot ${tal(TOTALT.median)} i riket.` });
  if (n >= 5 && k.median <= 0.5 * TOTALT.median) c.push({ typ: "lk-median-liten", v: TOTALT.median / k.median, m: `I ${K} har hälften av skyddsrummen högst ${tal(k.median)} platser, inte ens hälften av rikets median (${tal(TOTALT.median)}).` });
  const sand = andel(sr, (s) => s.luft === "Sandfilter");
  if (n >= 5 && sand >= RIKET.sand + 0.3) c.push({ typ: "lk-sand", v: (sand - RIKET.sand) * 5, m: `I ${K} har ${procent(sand)} av skyddsrummen sandfilter, som enligt handboken SK 16 ska bytas (riket ${procent(RIKET.sand)}).` });
  return c;
}
const LK_OK = (() => {
  const alla = LAN.flatMap((l) => l.kommuner.flatMap((k) => lanKommunKandidater(k).map((c) => ({ ...c, k, l: l.slug }))))
    .sort((a, b) => b.v - a.v || a.k.kommunkod.localeCompare(b.k.kommunkod) || a.typ.localeCompare(b.typ));
  const ok = new Map(), perTyp = new Map(), tagenKommun = new Set();
  for (const c of alla) {
    const sida = ok.get(c.l) ?? [];
    if (tagenKommun.has(c.k.kommunkod) || sida.length >= L_MAX_SIDA || sida.some((x) => x.typ === c.typ)) continue;
    const typSidor = perTyp.get(c.typ) ?? new Set();
    if (typSidor.size >= L_MAX_TYP) continue;
    typSidor.add(c.l); perTyp.set(c.typ, typSidor);
    tagenKommun.add(c.k.kommunkod); ok.set(c.l, [...sida, c]);
  }
  return ok;
})();
/** Länssidan: utvalda meningar om enskilda kommuner, [{ k, m }]. */
export const utmarkandeLanKommuner = (l) => (LK_OK.get(l.slug) ?? []).map((c) => ({ k: c.k, m: c.m }));

// Ledmeningen: den starkaste valda meningen som nämner sidans namn och ett skyddsrumsord (sökordet i första meningen).
// Saknas en sådan returneras den starkaste ändå, och sidan får en kort ledrad i stället (se sidmallarna).
// Namnet som eget ord (genitiv-s tillåtet), ett skyddsrumsord, och inte inledande "Av …" (läses som byline av verktygen).
const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const harSokord = (m, namn) => new RegExp(`(?<![\\p{L}])${esc(namn)}s?(?![\\p{L}])`, "u").test(m) && /skyddsrum/i.test(m) && !/^Av /.test(m);
function ledForst(val, namn) {
  const i = val.findIndex((c) => harSokord(c.m, namn));
  return i > 0 ? [val[i], ...val.slice(0, i), ...val.slice(i + 1)] : val;
}
/** Utvalda meningar, ledmeningen först, sedan starkast först. Varje post: { m, bas, v, led }. */
export const utmarkandeKommunFull = (k) => ledForst(K_OK.get(k.kommunkod) ?? [], k.namn).map((c) => ({ m: c.m, bas: c.bas ?? c.typ, v: c.v, led: harSokord(c.m, k.namn) }));
export const utmarkandeOrtFull = (o) => ledForst(O_OK.get(`${o.kommun.kommunkod}/${o.slug}`) ?? [], o.namn).map((c) => ({ m: c.m, bas: c.bas ?? c.typ, v: c.v, led: harSokord(c.m, o.namn) }));
export const utmarkandeKommun = (k) => utmarkandeKommunFull(k).map((c) => c.m);
export const utmarkandeOrt = (o) => utmarkandeOrtFull(o).map((c) => c.m);
export const utmarkandeLan = (l) => (L_OK.get(l.slug) ?? []).map((c) => c.m);
export { gata, flestPaGata, STORSTA, median };
