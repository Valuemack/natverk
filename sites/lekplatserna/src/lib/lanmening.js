// En mening per kommunavsnitt på länssidan (2026-12-11): de två uppgifter som sticker ut mest för just den kommunen
// jämfört med länet, i den ordningen. Vilka två och i vilken ordning avgör meningstypen, så kommunerna får olika
// meningar efter sina egna siffror. En meningstyp får stå på högst TAK länssidor (flera kommuner på samma länssida
// räknas en gång).
import { KAT, UTRUSTNING } from "../site.js";
import { kommunFakta } from "./kommunfakta.js";
import { avstandFakta, aggLan } from "./fordjupning.js";
import { kolFakta, barnFakta, desoFakta, badFakta, resFakta } from "./omg3.js";
import { dec, meter } from "./kommuntext.js";
import { TAK } from "./varianter.js";

const SPEC = ["linbana", "vattenlek", "studsmatta", "kompisgunga", "klättervägg", "hinderbana", "skatepark"];
const ab = (x) => Math.abs(Math.log(x));

/** Uppgifterna för en kommun: { id, s (hur mycket den sticker ut), v2 (verb först, efter "I K"), sv (subjekt först) }. */
function fakta(k) {
  const f = { ...kommunFakta(k), ...avstandFakta(k) };
  const ut = [];
  const kol = kolFakta(k);
  if (kol && kol.lanV != null) {
    const d = kol.V - kol.lanV, hog = d >= 0;
    ut.push({ id: hog ? "kolhog" : "kollag", s: Math.abs(d) / 8,
      v2: `svarade ${dec(kol.V)} procent i SCB:s medborgarundersökning ${kol.Y} att utbudet av lekplatser och parklekar är bra, ${hog ? "fler" : "färre"} än i länet (${dec(kol.lanV)})`,
      sv: `${dec(kol.V)} procent av de svarande är nöjda med utbudet av lekplatser och parklekar, ${hog ? "över" : "under"} länets ${dec(kol.lanV)}` });
  }
  const b = barnFakta(k);
  if (b && b.lanPer) {
    const hog = b.per > b.lanPer;
    ut.push({ id: hog ? "barnhog" : "barnlag", s: ab(b.per / b.lanPer) * 1.5,
      v2: `går det ${Math.round(b.per)} barn i åldern 0–12 år på varje lekplats i listan, ${hog ? "fler" : "färre"} än länets ${Math.round(b.lanPer)}`,
      sv: `${hog ? "fler barn delar på varje lekplats" : "färre barn delar på varje lekplats"} än i länet, ${Math.round(b.per)} mot ${Math.round(b.lanPer)}` });
  }
  const d = desoFakta(k);
  if (d && d.barnTot) {
    const a = Math.round((100 * d.barnUtan) / d.barnTot);
    if (d.utan === 0) ut.push({ id: "desoalla", s: 1.2, v2: `har alla ${d.antal} DeSO-områden minst en lekplats i listan`, sv: `alla ${d.antal} DeSO-områden har minst en lekplats i listan` });
    else ut.push({ id: a >= 25 ? "desohog" : "desolag", s: a >= 25 ? a / 40 : (25 - a) / 30,
      v2: `bor ${a} procent av barnen i åldern 0–14 år i ett DeSO-område utan lekplats i listan (${d.utan} av ${d.antal} områden)`,
      sv: `${d.utan} av ${d.antal} DeSO-områden saknar lekplats i listan, och där bor ${a} procent av barnen i åldern 0–14 år` });
  }
  const bad = badFakta(k);
  if (bad.antal) {
    const x = bad.rader[0];
    ut.push({ id: bad.antal === 1 ? "bad1" : "badn", s: Math.min(2, (bad.antal / Math.max(1, bad.geo)) * 8),
      v2: bad.antal === 1 ? `ligger en lekplats inom 500 meter från en badplats, ${x.e.namn} vid ${x.n.q.namn}` : `ligger ${bad.antal} lekplatser inom 500 meter från en badplats, närmast ${x.e.namn} vid ${x.n.q.namn}`,
      sv: bad.antal === 1 ? `${x.e.namn} är den enda lekplatsen inom 500 meter från en badplats (${x.n.q.namn})` : `${x.e.namn} ligger närmast vatten av de ${bad.antal} lekplatserna inom 500 meter från en badplats, ${meter(x.n.km)} från ${x.n.q.namn}` });
  }
  const res = resFakta(k);
  if (res.rader.length) {
    const x = res.rader[0];
    ut.push({ id: "res", s: Math.min(1.5, res.rader.length / 4 + (x.n.km < 0.5 ? 0.5 : 0)),
      v2: `har ${x.n.e.namn} ${meter(x.n.km)} till mitten av naturreservatet ${x.r.namn}`,
      sv: `naturreservatet ${x.r.namn} har ${x.n.e.namn} ${meter(x.n.km)} från sin mitt` });
  }
  if (f.per && f.lanPer) {
    const hog = f.per > f.lanPer;
    ut.push({ id: hog ? "tathog" : "tatlag", s: ab(f.per / f.lanPer),
      v2: `finns det ${dec(f.per)} lekplatser per 10 000 invånare, ${hog ? "fler" : "färre"} än länets ${dec(f.lanPer)}`,
      sv: `lekplatserna är ${hog ? "fler" : "färre"} per invånare än i länet, ${dec(f.per)} mot ${dec(f.lanPer)} per 10 000` });
  }
  const l = KAT.lan.find((x) => x.slug === k.lanSlug);
  const lnn = l ? aggLan(l).nn : null;
  if (f.nnMedian && f.geo >= 3 && lnn) {
    const lang = f.nnMedian > lnn;
    ut.push({ id: lang ? "nnlang" : "nnkort", s: ab(f.nnMedian / lnn) * 0.8,
      v2: `är det ${meter(f.nnMedian)} från en typisk lekplats till nästa, ${lang ? "längre" : "kortare"} än länets ${meter(lnn)}`,
      sv: `avståndet mellan lekplatserna är ${lang ? "längre" : "kortare"} än i länet, ${meter(f.nnMedian)} mot ${meter(lnn)}` });
  }
  const spec = SPEC.map((u) => ({ u, n: k.enheter.filter((e) => e.extra?.utrustning?.includes(u)).length })).filter((x) => x.n).sort((a, b) => b.n - a.n)[0];
  if (spec) ut.push({ id: `spec`, s: 0.6 + Math.min(0.6, spec.n / 5),
    v2: `finns ${UTRUSTNING[spec.u].toLowerCase()} på ${spec.n === 1 ? "en lekplats" : `${spec.n} lekplatser`}`,
    sv: `${UTRUSTNING[spec.u].toLowerCase()} finns på ${spec.n === 1 ? "en lekplats" : `${spec.n} lekplatser`}` });
  if (f.ortLista?.length > 1) {
    const [o, c] = f.ortLista[0];
    ut.push({ id: c * 2 > f.n ? "ortmest" : "ortflest", s: c * 2 > f.n ? 0.5 : 0.3,
      v2: c * 2 > f.n ? `ligger ${c} av de ${f.n} lekplatserna i ${o}` : `är lekplatserna spridda på ${f.ortLista.length} orter, flest i ${o} (${c})`,
      sv: c * 2 > f.n ? `${o} har ${c} av de ${f.n} lekplatserna` : `lekplatserna är spridda på ${f.ortLista.length} orter, med flest i ${o} (${c})` });
  }
  if (f.harOfficiell) ut.push({ id: "reg", s: 0.4, v2: `publicerar kommunen ett eget lekplatsregister som öppna data`, sv: `kommunen publicerar ett eget lekplatsregister som öppna data` });
  return ut.sort((a, b) => b.s - a.s || (a.id < b.id ? -1 : 1));
}

let PLAN = null;
function plan() {
  if (PLAN) return PLAN;
  PLAN = new Map();
  const sidor = new Map(); // typ -> Set(län)
  for (const k of KAT.kommuner.filter((x) => x.sammanslagen).sort((a, b) => (a.slug < b.slug ? -1 : 1))) {
    const fs = fakta(k).slice(0, 4);
    if (fs.length < 2) { if (fs.length) PLAN.set(k, { typ: fs[0].id, text: `I ${k.namn} ${fs[0].v2}.` }); continue; }
    const par = [];
    for (let i = 0; i < fs.length; i++) for (let j = 0; j < fs.length; j++) if (i !== j) par.push([fs[i], fs[j], i + j + (i > j ? 0.5 : 0)]);
    par.sort((a, b) => a[2] - b[2]);
    const ledig = (t) => { const s = sidor.get(t); return !s || s.has(k.lanSlug) || s.size < TAK; };
    const [A, B] = par.find(([a, b]) => ledig(`${a.id}+${b.id}`)) ?? par[0];
    const t = `${A.id}+${B.id}`;
    if (!sidor.has(t)) sidor.set(t, new Set());
    sidor.get(t).add(k.lanSlug);
    PLAN.set(k, { typ: t, text: `I ${k.namn} ${A.v2}, och ${B.sv}.` });
  }
  return PLAN;
}
export const lanMening = (k) => plan().get(k)?.text ?? null;
