// Meningar som bara skrivs där de säger något om just den här kommunen, stadsdelen eller länet.
// Varje kandidat har en typ och ett värde (hur mycket den sticker ut). Samma typ får användas på högst
// MAX_PER_TYP sidor (ägarens regel: samma meningstyp på högst cirka 3 % av sidorna), och de sidor där typen
// säger mest får den. Mönster: sites/brevladorna/src/brevsidor/components/postombud/oppet.tsx.
import {
  KOMMUNER, KOMMUNSIDOR, ORTER, LAN, ALLA, RIKET, TOTALT, TACKNING_SVERIGE, grannar,
  tal, pct, procent, lista, plats, iOrt, datumText, median,
  iHela, kmText, periodAndelar,
} from "../site.js";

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
// Sveriges 50 största skyddsrum (för "ett av de största i landet").
const STORSTA = [...ALLA].sort((a, b) => b.platser - a.platser).slice(0, 50);
const storstRank = new Map(STORSTA.map((s, i) => [s.nr, i + 1]));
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
  const top = sr.filter((s) => storstRank.has(s.nr));
  if (top.length) c.push({ typ: "storst-riket", v: 2 + top.length + (51 - storstRank.get(top[0].nr)) / 25, m: top.length === 1
    ? `Skyddsrummet på ${plats(top[0])} är det ${storstRank.get(top[0].nr)}:e största i Sverige räknat i platser${begrNot(top[0])}.`
    : `${tal(top.length)} av Sveriges 50 största skyddsrum finns i kommunen, bland dem ${plats(top[0])} (${tal(top[0].platser)} platser)${begrNot(top[0])}.` });
  const konc = s1.platser / k.platser;
  if (n >= 3 && konc >= 0.25) c.push({ typ: "koncentration", v: konc * 6, m: `Ett enda skyddsrum, ${plats(s1)}, rymmer ${procent(konc)} av alla skyddsrumsplatser i kommunen.` });
  const o0 = k.orter[0];
  if (k.orter.length >= 3 && o0.namn !== "Övriga" && o0.platser / k.platser >= 0.75) c.push({ typ: "ort-dominans", v: (o0.platser / k.platser) * 4, m: `${procent(o0.platser / k.platser)} av platserna finns ${iOrt(o0.namn)}; resten fördelas på ${tal(k.orter.length - 1)} andra orter.` });
  const begr = sr.filter((s) => s.begransad);
  if (begr.length >= 2 && begr.length / n >= 3 * RIKET.begr) c.push({ typ: "begr-hog", v: (begr.length / n / RIKET.begr) / 2, m: `${tal(begr.length)} av skyddsrummen har tillfällig begränsning i registret, en betydligt högre andel än i landet (${pct(RIKET.begr, 1)}).` });
  const slut = begr.filter((s) => s.begrTom).sort((a, b) => a.begrTom.localeCompare(b.begrTom))[0];
  if (slut) c.push({ typ: "begr-slut", v: 1.2, m: `Begränsningen för skyddsrummet på ${plats(slut)} gäller enligt registret till och med ${datumText(slut.begrTom)}.` });
  const sr_ = andel(sr, (s) => s.grupp === "sr");
  if (n >= 5 && sr_ >= RIKET.sr + 0.15) c.push({ typ: "regel-ny", v: (sr_ - RIKET.sr) * 8, m: `${procent(sr_)} av skyddsrummen är byggda efter de senaste reglerna (SR), mot ${procent(RIKET.sr)} i hela landet.` });
  const ald = andel(sr, (s) => s.grupp === "aldst");
  if (n >= 5 && ald >= RIKET.aldst + 0.15) c.push({ typ: "regel-aldst", v: (ald - RIKET.aldst) * 8, m: `Hela ${procent(ald)} av skyddsrummen följer de äldsta byggreglerna i registret (S3, S7 eller A6).` });
  const sand = andel(sr, (s) => s.luft === "Sandfilter");
  if (n >= 5 && sand >= RIKET.sand + 0.25) c.push({ typ: "sandfilter", v: (sand - RIKET.sand) * 6, m: `Luften renas med sandfilter i ${procent(sand)} av skyddsrummen här, jämfört med ${procent(RIKET.sand)} i landet.` });
  const sma = andel(sr, (s) => s.platser < 60);
  if (n >= 5 && sma >= RIKET.sma + 0.2) c.push({ typ: "sma", v: (sma - RIKET.sma) * 6, m: `Skyddsrummen är ovanligt små: ${procent(sma)} har färre än 60 platser.` });
  const stora = sr.filter((s) => s.platser >= 500).length;
  if (stora >= 2 && stora / n >= RIKET.stora + 0.08) c.push({ typ: "stora", v: (stora / n - RIKET.stora) * 10, m: `Hela ${tal(stora)} skyddsrum rymmer 500 personer eller fler.` });
  const g = grannar(k, 6);
  if (g.length === 6 && g.every(({ k: x }) => x.tackning < k.tackning)) c.push({ typ: "granne-hogst", v: 1 + k.tackning / Math.max(...g.map(({ k: x }) => x.tackning)), m: `Jämfört med de sex närmaste kommunerna har ${K} högst andel skyddsrumsplatser per invånare.` });
  if (g.length === 6 && g.every(({ k: x }) => x.tackning > k.tackning)) c.push({ typ: "granne-lagst", v: 1 + Math.min(...g.map(({ k: x }) => x.tackning)) / Math.max(k.tackning, 0.01), m: `Alla sex grannkommuner i tabellen nedan har en högre andel platser per invånare än ${K}.` });
  if (k.tackning >= 1) c.push({ typ: "fler-an-invanare", v: 2 + k.tackning, m: `Det finns fler skyddsrumsplatser än folkbokförda invånare: ${tal(k.platser)} platser på ${tal(k.folkmangd)} personer.` });
  const lanFlest = [...l.kommuner].sort((a, b) => b.antal - a.antal)[0];
  const lanStorstFolk = [...l.kommuner].sort((a, b) => (b.folkmangd ?? 0) - (a.folkmangd ?? 0))[0];
  if (lanFlest === k && k.lanRank !== 1 && lanStorstFolk !== k) c.push({ typ: "lan-flest", v: 1 + k.antal / l.antal * 2, m: `${K} har flest skyddsrum av kommunerna i ${l.namn}, ${tal(n)} stycken.` });
  if (k.platser / l.platser >= 0.4 && l.kommuner.length >= 4) c.push({ typ: "lan-andel", v: (k.platser / l.platser) * 4, m: `${procent(k.platser / l.platser)} av alla skyddsrumsplatser i ${l.namn} finns i ${K}.` });
  const regler = new Set(sr.map((s) => s.regel).filter(Boolean));
  if (n >= 5 && regler.size === 1) c.push({ typ: "en-regel", v: 1.5 + n / 50, m: `Samtliga skyddsrum i kommunen är byggda efter samma regelverk, ${[...regler][0]}.` });
  if (n >= 5 && k.median >= 2 * TOTALT.median) c.push({ typ: "median-stor", v: k.median / TOTALT.median, m: `Ett typiskt skyddsrum här rymmer ${tal(k.median)} personer, mer än dubbelt så många som i Sverige som helhet (${tal(TOTALT.median)}).` });
  if (n >= 5 && k.median <= 0.5 * TOTALT.median) c.push({ typ: "median-liten", v: TOTALT.median / k.median, m: `Medianskyddsrummet här har bara ${tal(k.median)} platser, mindre än hälften av rikets ${tal(TOTALT.median)}.` });
  const fg = flestPaGata(sr, 4);
  if (fg) c.push({ typ: "gata", v: 1 + fg.n / 4, m: `Ingen gata har fler skyddsrum än ${fg.gata}, där registret har ${tal(fg.n)} stycken.` });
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
  if (n >= 8 && o120 <= RIKET_120 - 0.2) c.push({ typ: "under-120", v: (RIKET_120 - o120) * 8, m: `Bara ${procent(o120)} av skyddsrummen är större än 120 platser, mot ${procent(RIKET_120)} i hela landet.` });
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
  if (begr.length) c.push({ typ: "o-begr", v: 1 + begr.length, m: `${begr.length === 1 ? `Ett skyddsrum, ${plats(begr[0])},` : `${tal(begr.length)} skyddsrum`} har tillfällig begränsning i registret.` });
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
function fordela(objekt, kand, nyckel, maxPerSida) {
  const alla = objekt.flatMap((o) => kand(o).map((c) => ({ ...c, id: nyckel(o) })))
    .sort((a, b) => b.v - a.v || a.id.localeCompare(b.id) || a.typ.localeCompare(b.typ));
  const ok = new Map(), perTyp = new Map(), perSida = new Map();
  for (let varv = 1; varv <= maxPerSida; varv++) for (const c of alla) {
    const tagna = ok.get(c.id) ?? [];
    if (tagna.includes(c) || (perTyp.get(c.typ) ?? 0) >= MAX_PER_TYP || (perSida.get(c.id) ?? 0) >= varv) continue;
    ok.set(c.id, [...tagna, c]);
    perTyp.set(c.typ, (perTyp.get(c.typ) ?? 0) + 1);
    perSida.set(c.id, (perSida.get(c.id) ?? 0) + 1);
  }
  return ok;
}
const K_OK = fordela(KOMMUNSIDOR, kommunKandidater, (k) => k.kommunkod, 4);
const O_OK = fordela(ORTER, ortKandidater, (o) => `${o.kommun.kommunkod}/${o.slug}`, 3);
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

/** Utvalda meningar, starkast först. */
export const utmarkandeKommun = (k) => (K_OK.get(k.kommunkod) ?? []).map((c) => c.m);
export const utmarkandeOrt = (o) => (O_OK.get(`${o.kommun.kommunkod}/${o.slug}`) ?? []).map((c) => c.m);
export const utmarkandeLan = (l) => (L_OK.get(l.slug) ?? []).map((c) => c.m);
export { gata, flestPaGata, STORSTA, median };
