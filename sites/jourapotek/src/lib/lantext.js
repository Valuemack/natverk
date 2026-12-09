// Länssidorna i våg 3: det som sticker ut i länet jämfört med riket, kommuner som saknar söndags- eller
// kvällsöppet apotek (med närmaste alternativ) och helgdagarna framåt.
// Svaret börjar med en mening om kvällsöppet (formen följer läget: inget, ett, flera, lika tider). Därefter tas
// högst två iakttagelser med, och bara de som skiljer länet tydligt från riket (värde ≥ TROSKEL), så att
// länssidorna inte får samma meningar med nya namn (mönster: brevladorna postombud/oppet.tsx).
import { MED_TIDER, KOMMUNER, HELGDAGAR, helgStatus, senastVardag, tidigastVardag, oppetDag, efterStangning, narmasteMed, klSlut, kl, st, lista, kmText } from "../site.js";
import { sistGrupp, medOrt } from "./lika.js";

const andel = (xs, f) => (xs.length ? xs.filter(f).length / xs.length : 0);
const pct = (x) => `${Math.round(x * 100)} procent`;
const sen = (a) => senastVardag(a) >= 21 * 60;
const son = (a) => oppetDag(a, "sun");
const butik = (a) => /\b(ica (maxi|kvantum)|coop|stormarknad)\b/i.test(a.namn);
const MAXKM = 150;
const TROSKEL = 1.8;
const kommunerText = (xs, n = 4) => (xs.length > n + 1 ? `${xs.slice(0, n).join(", ")} och ${xs.length - n} kommuner till` : lista(xs));

// Riket som jämförelse, ur samma data.
const KOM_MED = KOMMUNER.filter((k) => k.medTider.length);
const JULAFTON = HELGDAGAR.find((h) => h.slug === "julafton");
const RIKET = {
  sen: andel(MED_TIDER, sen),
  son: andel(MED_TIDER, son),
  komUtanSon: andel(KOM_MED, (k) => !k.medTider.some(son)),
  komUtanKvall: andel(KOM_MED, (k) => !k.medTider.some((a) => senastVardag(a) >= 20 * 60)),
  senIButik: andel(MED_TIDER.filter(sen), butik),
  jul: (() => { const s = JULAFTON ? helgStatus(JULAFTON.nasta) : []; return s.length >= 50 ? andel(s, (x) => x.oppet) : null; })(),
};

export function lanLage(l) {
  const ap = l.kommuner.flatMap((k) => k.medTider);
  const kom = l.kommuner.filter((k) => k.medTider.length);
  const sena = ap.filter(sen).sort((x, y) => senastVardag(y) - senastVardag(x));
  const sondag = ap.filter(son).sort(efterStangning("sun"));
  const dygnet = ap.filter((a) => a.dygnet);
  const avst = (x) => x.n?.km ?? Infinity; // ingen träff inom 150 km = längst bort

  // Kommuner utan söndagsöppet: närmaste söndagsöppna apotek, även utanför länet.
  const utanSon = kom.filter((k) => !k.medTider.some(son))
    .map((k) => ({ k, n: narmasteMed(k, son, 1, new Set(k.apotek), MAXKM)[0] ?? null }))
    .sort((x, y) => avst(y) - avst(x) || x.k.namn.localeCompare(y.k.namn, "sv"));
  // Kommuner där alla apotek stänger före 20 på vardagar: sista stängning och närmaste med öppet till 21.
  const utanKvall = kom.filter((k) => !k.medTider.some((a) => senastVardag(a) >= 20 * 60))
    .map((k) => ({ k, sist: Math.max(0, ...k.medTider.map(senastVardag)), n: narmasteMed(k, sen, 1, new Set(k.apotek), MAXKM)[0] ?? null }))
    .sort((x, y) => avst(y) - avst(x) || x.k.namn.localeCompare(y.k.namn, "sv"));

  // 1. Svaret: kvällsöppet i länet.
  const ej = sena.filter((a) => !a.dygnet);
  const g = sistGrupp(ej, senastVardag);
  let svar;
  if (!sena.length) svar = `Inget apotek i ${l.namn} har öppet till 21 eller senare på vardagar.`;
  else if (sena.length === 1) svar = `Bara ${medOrt(sena[0])} har öppet till 21 eller senare på vardagar, till ${klSlut(senastVardag(sena[0]))}.`;
  else {
    const komN = new Set(sena.map((a) => a.kommun)).size;
    svar = `${sena.length} apotek i ${komN === 1 ? sena[0].kommun : `${komN} av länets kommuner`} har öppet till 21 eller senare på vardagar` +
      (!g ? "." : g.antal === 1 ? `; längst öppet har ${g.lika[0].namn}, till ${g.tid}.` : g.antal === ej.length ? `, ${g.antal === 2 ? "båda" : "alla"} till ${g.tid}.` : `; ${g.antal} av dem till ${g.tid}${g.antal <= 2 ? ": " : ", bland annat "}${lista(g.lika.slice(0, 2).map((a) => a.namn))}.`);
  }

  // 2. Iakttagelser som skiljer länet från riket.
  const kand = [];
  if (dygnet.length) kand.push({ v: 5, m: `${lista(dygnet.map((a) => medOrt(a)))} har öppet dygnet runt, alla dagar.` });
  const utom = utanSon.filter((x) => !x.n);
  if (utom.length) kand.push({ v: 4, m: `${st(utom.length, "kommun", "kommuner")} har inget söndagsöppet apotek inom ${MAXKM} km fågelvägen: ${lista(utom.map((x) => x.k.namn))}.` });
  else if (utanSon[0]?.n && utanSon[0].n.km >= 80) kand.push({ v: 2 + utanSon[0].n.km / 80, m: `Längst till ett söndagsöppet apotek har ${utanSon[0].k.namn}: ${kmText(utanSon[0].n.km)} fågelvägen till ${medOrt(utanSon[0].n.a)}.` });
  if (ap.length >= 10) {
    const aSen = andel(ap, sen), aSon = andel(ap, son);
    const dSen = aSen - RIKET.sen, dSon = aSon - RIKET.son;
    kand.push({ v: 1 + Math.abs(dSen) * 10, m: `${pct(aSen)} av länets apotek har öppet till 21 eller senare, ${dSen > 0 ? "fler" : "färre"} än i riket (${pct(RIKET.sen)}).` });
    kand.push({ v: 1 + Math.abs(dSon) * 6, m: `På söndagar har ${pct(aSon)} av apoteken i länet öppet, mot ${pct(RIKET.son)} i riket.` });
  }
  if (kom.length >= 4) {
    const aUs = utanSon.length / kom.length, aUk = utanKvall.length / kom.length;
    if (aUs === 1) kand.push({ v: 4, m: `Ingen av länets ${kom.length} kommuner har ett söndagsöppet apotek.` });
    else if (!utom.length && Math.abs(aUs - RIKET.komUtanSon) >= 0.25) kand.push({ v: 1.5 + Math.abs(aUs - RIKET.komUtanSon) * 4, m: aUs === 0
      ? `Varje kommun i länet har minst ett söndagsöppet apotek.`
      : `${aUs < RIKET.komUtanSon ? "Bara " : ""}${utanSon.length} av länets ${kom.length} kommuner saknar söndagsöppet apotek, mot ${pct(RIKET.komUtanSon)} av kommunerna i riket.` });
    if (utanKvall.length >= 2) kand.push({ v: 1 + Math.abs(aUk - RIKET.komUtanKvall) * 4, m: `I ${kommunerText(utanKvall.map((x) => x.k.namn))} stänger alla apotek före klockan 20 på vardagar.` });
  }
  if (sena.length >= 3) {
    const aB = andel(sena, butik);
    kand.push({ v: 1 + Math.abs(aB - RIKET.senIButik) * 3, m: aB === 1
      ? `Samtliga kvällsöppna apotek i länet ligger i en matbutik.`
      : aB === 0 ? `Inget av de kvällsöppna apoteken i länet ligger i en matbutik, vilket annars är det vanliga.`
      : `${Math.round(aB * sena.length)} av de ${sena.length} kvällsöppna apoteken ligger i en matbutik.` });
  }
  // Tidigast öppning (lika tider: alla som öppnar samtidigt nämns, eller antalet).
  const morgon = ap.filter((a) => !a.dygnet && tidigastVardag(a) < Infinity);
  const tg = sistGrupp(morgon, (a) => -tidigastVardag(a));
  if (tg && -tg.min < 7 * 60) {
    const t = kl(-tg.min), vem = (a) => medOrt(a);
    kand.push({ v: 1.5 + (8 * 60 + tg.min) / 60, m: tg.antal === 1 ? `Tidigast på morgonen öppnar ${vem(tg.lika[0])}, redan ${t} på vardagar.`
      : tg.antal === 2 ? `Tidigast på morgonen öppnar ${lista(tg.lika.map(vem))}, båda redan ${t} på vardagar.`
      : `${tg.antal} apotek öppnar redan ${t} på vardagar, bland annat ${lista(tg.lika.slice(0, 2).map(vem))}.` });
  }
  const sjukSon = sondag.filter((a) => a.sjukhus);
  if (sjukSon.length >= 2) kand.push({ v: 1.9, m: `Vid länets sjukhus har ${lista(sjukSon.slice(0, 3).map((a) => (a.namn.includes(a.kommun) ? a.namn : `${a.namn} (${a.kommun})`)))} öppet även på söndagar.` });
  else if (sjukSon.length === 1) kand.push({ v: 1.6, m: `${sjukSon[0].namn} vid sjukhuset i ${sjukSon[0].kommun} har öppet även på söndagar.` });
  if (JULAFTON && RIKET.jul != null) {
    const s = helgStatus(JULAFTON.nasta, ap);
    if (s.length >= 10) {
      const a = andel(s, (x) => x.oppet);
      kand.push({ v: 1 + Math.abs(a - RIKET.jul) * 6, m: `På julafton har ${s.filter((x) => x.oppet).length} av länets ${s.length} apotek med publicerade tider öppet, ${a > RIKET.jul ? "en större" : "en mindre"} andel än i riket (${pct(RIKET.jul)}).` });
    }
  }
  const meningar = [svar, ...kand.filter((x) => x.v >= TROSKEL).sort((x, y) => y.v - x.v).slice(0, 2).map((x) => x.m)];

  // Helgdagarna framåt i länet.
  const helger = HELGDAGAR.slice(0, 6).map((h) => {
    const s = helgStatus(h.nasta, ap);
    const o = s.filter((x) => x.oppet);
    return { h, kanda: s.length, oppna: o.length, sist: sistGrupp(o, (x) => x.stanger) };
  });

  return { ap, sena, sondag, dygnet, utanSon, utanKvall, meningar, helger };
}

export { st };
