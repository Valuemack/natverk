// Första meningen i svaret på kommunsidorna (granskningen 2026-12-10: "<kommun>: N brevlådor i PostNords lista, på N orter"
// stod på 58 % av sidorna). Meningen behåller antalet lådor och orter men byggs kring det som sticker ut i just den
// kommunen, jämfört med länet. Mönstret är detsamma som i postombud/oppet.tsx: varje kandidat har en typ och ett värde,
// och bara de fyra kommuner där en typ säger mest får använda den (cirka 3 % av sajten). Övriga behåller grundmeningen.
// Gäller inte test- och kontrollsidor under mätperioden eller skyddade sidor (frys.ts): där står svaret kvar som det var.
import type { Kommun } from "../../data/types";
import { KOMMUNER, harSida, ladorI, statistik } from "./data";
import { fryst, skyddad } from "../../frys";
import { url } from "../../lib/seo";

const MAX_PER_TYP = 4;
const tal = (n: number) => n.toLocaleString("sv-SE");
const pct = (a: number, b: number) => (b ? Math.round((100 * a) / b) : 0);
const ladorOrd = (n: number) => (n === 1 ? "brevlåda" : "brevlådor");
type Kand = { typ: string; v: number; m: string };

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
    ut.push({ typ: "lanets-flest", v: 1 + pct(n, L.antal) / 15, m: `Ingen kommun i ${k.lan} har fler brevlådor än ${k.namn}: ${tal(n)} i PostNords lista${orter}.` });
  }
  // Andel som töms varje vardag mot länet.
  const p = pct(s.dagliga, n), pl = pct(L.dagliga, L.antal);
  if (p - pl >= 15) ut.push({ typ: "daglig-hog", v: 1 + (p - pl) / 10, m: `Av de ${tal(n)} brevlådorna i ${k.namn} töms ${tal(s.dagliga)} varje vardag, ${p} procent mot ${pl} procent i länet.` });
  if (pl - p >= 15) ut.push({ typ: "daglig-lag", v: 1 + (pl - p) / 10, m: `Bara ${tal(s.dagliga)} av ${k.namn}s ${tal(n)} brevlådor töms varje vardag (${p} procent, länet ${pl} procent).`.replace(/ss /, "s ") });
  // Sista tömningen: länets senaste (ensam) eller ovanligt tidig.
  if (s.senaste && L.senaste === s.senaste && L.kommuner.filter((x) => x !== k && statistik(ladorI(x.kommunkod)).senaste === s.senaste).length === 0) {
    ut.push({ typ: "lanets-sista", v: 2.5, m: `Den sista tömningen i ${k.lan} sker i ${k.namn}, kl. ${s.senaste}. Kommunen har ${tal(n)} ${ladorOrd(n)} i PostNords lista${orter}.` });
  }
  if (s.senaste && s.senaste <= "15:00") ut.push({ typ: "tidig-sista", v: 1 + (15 * 60 - (+s.senaste.slice(0, 2) * 60 + +s.senaste.slice(3, 5))) / 60, m: `Redan kl. ${s.senaste} har den sista av ${k.namn}s ${tal(n)} brevlådor tömts en vanlig vardag.`.replace(/ss /, "s ") });
  // Hur lådorna fördelar sig på orterna.
  if (o.length >= 12) ut.push({ typ: "manga-orter", v: o.length / 8, m: `${k.namn} har sina ${tal(n)} brevlådor utspridda på ${tal(o.length)} orter enligt PostNords lista; flest står i ${o[0][0]} (${tal(o[0][1])}).` });
  if (o.length >= 2 && o[0][1] / n >= 0.75) ut.push({ typ: "en-ort-dominerar", v: 1 + (o[0][1] / n - 0.75) * 8, m: `${pct(o[0][1], n)} procent av brevlådorna i ${k.namn} har orten ${o[0][0]} i PostNords lista: ${tal(o[0][1])} av ${tal(n)}.` });
  // Stor del av länets lådor (men inte flest).
  const andel = pct(n, L.antal);
  if (L.kommuner.length >= 5 && andel >= 20 && iLan[0] !== k) ut.push({ typ: "lanets-andel", v: andel / 10, m: `Var ${andel >= 33 ? "tredje" : andel >= 25 ? "fjärde" : "femte"} brevlåda i ${k.lan} står i ${k.namn}, som har ${tal(n)} i PostNords lista${orter}.` });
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
