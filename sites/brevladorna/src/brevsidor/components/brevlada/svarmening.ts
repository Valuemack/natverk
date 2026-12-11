// Första meningen i svaret på kommunsidorna (granskningen 2026-12-10: "<kommun>: N brevlådor i PostNords lista, på N orter"
// stod på 58 % av sidorna). Meningen behåller antalet lådor och orter men byggs kring det som sticker ut i just den
// kommunen, jämfört med länet. Mönstret är detsamma som i postombud/oppet.tsx: varje kandidat har en typ och ett värde,
// och bara de fyra kommuner där en typ säger mest får använda den (cirka 3 % av sajten). Övriga behåller grundmeningen.
// Gäller inte test- och kontrollsidor under mätperioden eller skyddade sidor (frys.ts): där står svaret kvar som det var.
// 2026-12-11: kandidaterna säger postlådor (sökordet "postlåda <ort>" har minst lika stor volym); de gäller bara oskyddade sidor.
import type { Kommun } from "../../data/types";
import { KOMMUNER, harSida, ladorI, statistik, grannavstand, grannStat, NATIONELL } from "./data";
import { fryst, skyddad } from "../../frys";
import { url } from "../../lib/seo";

const MAX_PER_TYP = 4; // 4 av 137 sidor = 2,9 %
const tal = (n: number) => n.toLocaleString("sv-SE");
const pct = (a: number, b: number) => (b ? Math.round((100 * a) / b) : 0);
const ladorOrd = (n: number) => (n === 1 ? "postlåda" : "postlådor");
type Kand = { typ: string; v: number; m: string };
const km = (m: number) => (m < 1000 ? `${Math.round(m / 10) * 10} meter` : `${(m / 1000).toFixed(1).replace(".", ",")} km`);
// Rikets värden att jämföra med (räknas en gång).
let RIKE: { median: number; varannan: number; fran16: number; lordag: number } | null = null;
const rike = () => RIKE ??= {
  median: grannStat(KOMMUNER.flatMap((k) => grannavstand(k.kommunkod)))?.median ?? 0,
  varannan: pct(NATIONELL.varannan, NATIONELL.antal), fran16: pct(NATIONELL.fran16, NATIONELL.antal), lordag: pct(NATIONELL.medLordag, NATIONELL.antal),
};

const orterI = (kod: string) => {
  const m = new Map<string, number>();
  for (const b of ladorI(kod)) if (b.ort) m.set(b.ort, (m.get(b.ort) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "sv"));
};

const lanCache = new Map<string, { kommuner: Kommun[]; antal: number; dagliga: number; senaste: string | null }>();
function lanet(k: Kommun) {
  let d = lanCache.get(k.lan);
  if (!d) {
    const ks = KOMMUNER.filter((x) => x.lan === k.lan);
    const s = statistik(ks.flatMap((x) => ladorI(x.kommunkod)));
    d = { kommuner: ks, antal: s.antal, dagliga: s.dagliga, senaste: s.senaste };
    lanCache.set(k.lan, d);
  }
  return d;
}

function kandidater(k: Kommun): Kand[] {
  const l = ladorI(k.kommunkod);
  if (l.length < 5) return [];
  const s = statistik(l), L = lanet(k), o = orterI(k.kommunkod), n = s.antal;
  const orter = o.length > 1 ? `, på ${tal(o.length)} orter` : "";
  const ut: Kand[] = [];
  // Flest lådor i länet (län med minst tre kommuner).
  const iLan = [...L.kommuner].sort((a, b) => b.antalBrevlador - a.antalBrevlador);
  if (L.kommuner.length >= 3 && iLan[0] === k && iLan[1] && iLan[1].antalBrevlador < k.antalBrevlador) {
    ut.push({ typ: "lanets-flest", v: 1 + pct(n, L.antal) / 15, m: `Ingen kommun i ${k.lan} har fler postlådor än ${k.namn}: ${tal(n)} i PostNords lista${orter}.` });
  }
  // Andel som töms varje vardag mot länet.
  const p = pct(s.dagliga, n), pl = pct(L.dagliga, L.antal);
  if (p - pl >= 15) ut.push({ typ: "daglig-hog", v: 1 + (p - pl) / 10, m: `Av de ${tal(n)} postlådorna i ${k.namn} töms ${tal(s.dagliga)} varje vardag, ${p} procent mot ${pl} procent i länet.` });
  if (pl - p >= 15) ut.push({ typ: "daglig-lag", v: 1 + (pl - p) / 10, m: `Bara ${tal(s.dagliga)} av ${k.namn}s ${tal(n)} postlådor töms varje vardag (${p} procent, länet ${pl} procent).`.replace(/ss /, "s ") });
  // Sista tömningen: länets senaste (ensam) eller ovanligt tidig.
  if (s.senaste && L.senaste === s.senaste && L.kommuner.filter((x) => x !== k && statistik(ladorI(x.kommunkod)).senaste === s.senaste).length === 0) {
    ut.push({ typ: "lanets-sista", v: 2.5, m: `Den sista tömningen i ${k.lan} sker i ${k.namn}, kl. ${s.senaste}. Kommunen har ${tal(n)} ${ladorOrd(n)} i PostNords lista${orter}.` });
  }
  if (s.senaste && s.senaste <= "15:00") ut.push({ typ: "tidig-sista", v: 1 + (15 * 60 - (+s.senaste.slice(0, 2) * 60 + +s.senaste.slice(3, 5))) / 60, m: `Redan kl. ${s.senaste} har den sista av ${k.namn}s ${tal(n)} postlådor tömts en vanlig vardag.`.replace(/ss /, "s ") });
  // Hur lådorna fördelar sig på orterna.
  if (o.length >= 12) ut.push({ typ: "manga-orter", v: o.length / 8, m: `${k.namn} har sina ${tal(n)} postlådor utspridda på ${tal(o.length)} orter enligt PostNords lista; flest står i ${o[0][0]} (${tal(o[0][1])}).` });
  if (o.length >= 2 && o[0][1] / n >= 0.75) ut.push({ typ: "en-ort-dominerar", v: 1 + (o[0][1] / n - 0.75) * 8, m: `${pct(o[0][1], n)} procent av postlådorna i ${k.namn} har orten ${o[0][0]} i PostNords lista: ${tal(o[0][1])} av ${tal(n)}.` });
  // Stor del av länets lådor (men inte flest).
  const andel = pct(n, L.antal);
  if (L.kommuner.length >= 5 && andel >= 20 && iLan[0] !== k) ut.push({ typ: "lanets-andel", v: andel / 10, m: `Var ${andel >= 33 ? "tredje" : andel >= 25 ? "fjärde" : "femte"} postlåda i ${k.lan} står i ${k.namn}, som har ${tal(n)} i PostNords lista${orter}.` });
  // 2026-12-11 (granskningen: grundmeningen stod på 42 % av sidorna): fler slags meningar, var och en byggd på en egen uppgift.
  const R = rike(), g = grannStat(grannavstand(k.kommunkod));
  if (g && R.median && g.median <= R.median * 0.6) ut.push({ typ: "tatt", v: 1 + R.median / g.median / 2, m: `Tätt mellan lådorna: i ${k.namn} har hälften av de ${tal(n)} postlådorna en annan inom ${km(g.median)}, i landet är mittvärdet ${km(R.median)}.` });
  if (g && R.median && g.median >= R.median * 2) ut.push({ typ: "glest", v: 1 + g.median / R.median / 3, m: `Det är långt mellan postlådorna i ${k.namn}. Mittvärdet till nästa låda är ${km(g.median)}, mer än dubbelt så långt som i landet (${km(R.median)}).` });
  if (g && g.antal >= 10 && pct(g.inom500, g.antal) >= 35) ut.push({ typ: "inom500", v: pct(g.inom500, g.antal) / 20, m: `${pct(g.inom500, g.antal)} procent av postlådorna i ${k.namn} har en annan låda högst 500 meter bort; kommunen har ${tal(n)} lådor${orter}.` });
  const pv = pct(s.varannan, n);
  if (pv - R.varannan >= 20) ut.push({ typ: "varannan-hog", v: 1 + (pv - R.varannan) / 12, m: `Varannan vardag är det vanliga i ${k.namn}: så töms ${tal(s.varannan)} av ${tal(n)} postlådor, mot ${R.varannan} procent i hela landet.` });
  const p16 = pct(s.fran16, n);
  if (s.fran16 >= 3 && p16 - R.fran16 >= 5) ut.push({ typ: "sena-manga", v: 1 + (p16 - R.fran16) / 5, m: `Efter jobbet hinner du ofta i ${k.namn}, där ${tal(s.fran16)} av kommunens ${tal(n)} postlådor töms klockan 16 eller senare.` });
  const pl6 = pct(s.medLordag, n);
  if (s.medLordag >= 2 && pl6 - R.lordag >= 3) ut.push({ typ: "lordag", v: 1 + (pl6 - R.lordag) / 4, m: `Lördagstömning finns på ${tal(s.medLordag)} av de ${tal(n)} postlådorna i ${k.namn}, en större andel än i landet.` });
  const vt = s.vanligaste[0];
  if (vt && vt.antal / n >= 0.3 && n >= 15) ut.push({ typ: "en-tid", v: 1 + (vt.antal / n - 0.3) * 6, m: `Klockan ${vt.tid} står på luckan på ${tal(vt.antal)} av ${k.namn}s ${tal(n)} postlådor, oftare än någon annan tid.`.replace(/ss /, "s ") });
  if (s.dagliga === 0) ut.push({ typ: "ingen-daglig", v: 2, m: `Ingen av de ${tal(n)} postlådorna i ${k.namn} töms varje vardag enligt PostNords lista${orter ? `; de står${orter.slice(1)}` : ""}.` });
  const minst = [...L.kommuner].sort((a, b) => a.antalBrevlador - b.antalBrevlador);
  if (L.kommuner.length >= 4 && minst[0] === k && minst[1] && minst[1].antalBrevlador > k.antalBrevlador) ut.push({ typ: "lanets-farst", v: 1.2, m: `Med ${tal(n)} postlådor${orter} har ${k.namn} färst i ${k.lan}.` });
  if (o.length >= 2 && o.length <= 11 && o[1][1] >= 3 && o[0][1] / n < 0.75) ut.push({ typ: "tva-orter", v: 0.8 + o[1][1] / n, m: `Postlådorna i ${k.namn} delas mellan ${o[0][0]} (${tal(o[0][1])}), ${o[1][0]} (${tal(o[1][1])}) och ${tal(o.length - 2)} ${o.length - 2 === 1 ? "ort" : "orter"} till, ${tal(n)} i allt.` });
  if (s.medVardag && s.fore12 / s.medVardag >= 0.5) ut.push({ typ: "fore-lunch", v: 1 + (s.fore12 / s.medVardag - 0.5) * 5, m: `Före lunch töms ${tal(s.fore12)} av de ${tal(n)} postlådorna i ${k.namn}, så den som postar på eftermiddagen behöver leta upp rätt låda.` });
  if (s.medVardag && s.efter15 / s.medVardag >= 0.25) ut.push({ typ: "efter-tre", v: 1 + (s.efter15 / s.medVardag - 0.25) * 5, m: `Var ${s.efter15 / s.medVardag >= 0.33 ? "tredje" : "fjärde"} postlåda i ${k.namn} töms först efter klockan 15, sammanlagt ${tal(s.efter15)} av ${tal(n)}.` });
  if (s.medTid < n) ut.push({ typ: "okand-tid", v: 0.5 + (n - s.medTid) / n * 3, m: `PostNords lista har ${tal(n)} postlådor i ${k.namn}, och för ${tal(n - s.medTid)} av dem saknas tömningstid.` });
  return ut;
}

let VAL: Map<string, string> | null = null;
function valj(): Map<string, string> {
  if (VAL) return VAL;
  const kand = KOMMUNER.filter((k) => harSida(k) && !fryst(url(`/brevlada/${k.slug}`)) && !skyddad(url(`/brevlada/${k.slug}`)))
    .flatMap((k) => kandidater(k).map((c) => ({ ...c, kod: k.kommunkod })))
    .sort((a, b) => b.v - a.v || a.kod.localeCompare(b.kod) || a.typ.localeCompare(b.typ));
  const perTyp = new Map<string, number>();
  VAL = new Map();
  for (const c of kand) {
    if (VAL.has(c.kod) || (perTyp.get(c.typ) ?? 0) >= MAX_PER_TYP) continue;
    VAL.set(c.kod, c.m);
    perTyp.set(c.typ, (perTyp.get(c.typ) ?? 0) + 1);
  }
  return VAL;
}

/** Svarets första mening för kommunen, eller null när grundmeningen ska stå kvar. */
export const svarMening = (k: Kommun): string | null => valj().get(k.kommunkod) ?? null;
