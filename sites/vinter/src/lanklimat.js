// Länssidornas avsnitt om temperatur, meteorologisk vinter och nederbörd (SMHI metobs via 05-smhi-klimat.mjs,
// egen beräkning 1991–2020). Underlaget är länets ortssidor och deras närmaste temperatur- och nederbördsstation.
// Meningstypen väljs med trösklar (skillnad mellan orterna, andel orter utan meteorologisk vinter …) och varje
// formulering (normaliserad som i sidsparr.mjs) får stå på högst fyra länssidor.
import { LAN, PLATSER, MANADER, sasongsdagText, datumText, tal, iOrt } from "./site.js";
import { normalForm } from "./avsnitt.js";

const TAK = 4;
const grad = (v) => `${v < 0 ? "−" : v > 0 ? "+" : ""}${Math.abs(v).toLocaleString("sv-SE", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} °C`;
const median = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); const h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
const VINTER = [10, 11, 0, 1, 2];

function fakta(l) {
  const orter = PLATSER.filter((p) => p.lan === l.namn && p.s.klimat);
  const F = [];
  const add = (vikt, ...v) => F.push({ vikt, v });
  const T = orter.filter((p) => p.s.klimat.temp?.normal?.[0] != null).map((p) => ({ p, jan: p.s.klimat.temp.normal[0], t: p.s.klimat.temp }));
  if (T.length === 1) {
    const x = T[0];
    add(0.9, `Januari har i medeltal ${grad(x.jan)} vid ${x.t.namn} (1991–2020), som är länets temperaturstation närmast ${x.p.namn}.`,
      `Vid ${x.t.namn} är januarimedlet ${grad(x.jan)}, räknat på åren 1991–2020.`);
  }
  // Länets plats bland länen: median av januarimedlet vid orternas temperaturstationer.
  if (T.length) {
    const lm = median(T.map((x) => x.jan));
    const alla = LAN.map((y) => median(PLATSER.filter((p) => p.lan === y.namn && p.s.klimat?.temp?.normal?.[0] != null).map((p) => p.s.klimat.temp.normal[0]))).filter((v) => v != null).sort((a, b) => b - a);
    const plats = alla.indexOf(lm) + 1;
    if (plats === 1) add(1.1, `Bland länen har ${l.namn} den mildaste januari, ${grad(lm)} i median vid orternas stationer.`, `Inget län har mildare januari än ${l.namn}: ${grad(lm)} i median.`);
    else if (plats <= 4) add(0.8, `${l.namn} hör till de mildaste länen i januari, plats ${plats} av ${alla.length} med ${grad(lm)} i median.`);
    else if (plats === alla.length) add(1.1, `${l.namn} har den kallaste januari av alla län, ${grad(lm)} i median vid orternas temperaturstationer.`);
    else if (plats > alla.length - 4) add(0.8, `Med ${grad(lm)} i januari (median) är ${l.namn} ett av de kallaste länen, plats ${plats} av ${alla.length} räknat från det mildaste.`);
    const kall = T.filter((x) => x.t.manadMin && x.t.vintrar >= 30).sort((a, b) => a.t.manadMin.v - b.t.manadMin.v)[0];
    if (kall) add(0.6, `Kallaste månaden vid någon av länets stationer var ${MANADER[+kall.t.manadMin.manad.slice(5, 7) - 1]} ${kall.t.manadMin.manad.slice(0, 4)} vid ${kall.t.namn}, ${grad(kall.t.manadMin.v)} i medeltal.`,
      `${MANADER[+kall.t.manadMin.manad.slice(5, 7) - 1].replace(/^./, (c) => c.toUpperCase())} ${kall.t.manadMin.manad.slice(0, 4)} gav ${grad(kall.t.manadMin.v)} vid ${kall.t.namn}, den kallaste månaden i länets serier.`);
    const mild = T.filter((x) => x.t.hogst && x.t.vintrar >= 30).sort((a, b) => b.t.hogst.v - a.t.hogst.v)[0];
    if (mild) add(0.5, `Mildaste vintern i länets serier var ${mild.t.hogst.s}/${String(mild.t.hogst.s + 1).slice(2)}, då december–februari hade ${grad(mild.t.hogst.v)} vid ${mild.t.namn}.`,
      `Vintern ${mild.t.hogst.s}/${String(mild.t.hogst.s + 1).slice(2)} var den mildaste: ${grad(mild.t.hogst.v)} i medeltal vid ${mild.t.namn}.`);
  }
  if (T.length >= 2) {
    const s = [...T].sort((a, b) => a.jan - b.jan), k = s[0], m = s.at(-1), df = Math.round((m.jan - k.jan) * 10) / 10;
    if (df >= 5) add(1,
      `Skillnaden i vinterkyla är stor inom länet: januari har ${grad(k.jan)} i medeltal vid ${k.t.namn} (${k.p.namn}) men ${grad(m.jan)} vid ${m.t.namn} (${m.p.namn}).`,
      `${k.p.namn} har länets kallaste januari bland orterna på sajten, ${grad(k.jan)}, medan ${m.p.namn} har ${grad(m.jan)}.`);
    else if (df >= 2) add(0.7,
      `Kallast i januari är ${k.p.namn} med ${grad(k.jan)} och mildast ${m.p.namn} med ${grad(m.jan)} (medel 1991–2020).`,
      `Januarimedlet varierar från ${grad(k.jan)} i ${k.p.namn} till ${grad(m.jan)} i ${m.p.namn}.`);
    else add(0.6,
      `Vinterkylan är jämn över länet: januarimedlet ligger mellan ${grad(k.jan)} och ${grad(m.jan)} vid orternas temperaturstationer.`,
      `Orterna skiljer sig lite åt i januari, från ${grad(k.jan)} (${k.p.namn}) till ${grad(m.jan)} (${m.p.namn}).`);
    const plus = T.filter((x) => x.jan > 0);
    if (plus.length) add(0.8, `${plus.length === T.length ? "Alla" : tal(plus.length) + " av " + tal(T.length)} orter i länet har plusgrader i januari i medeltal.`);
    const tr = T.map((x) => { const d = x.t.decennier ?? []; const a = d.find((y) => y.dec === 1960), b = d.find((y) => y.dec === 2010); return a && b ? b.v - a.v : null; }).filter((x) => x != null);
    if (tr.length >= 2) {
      const md = Math.round(median(tr) * 10) / 10;
      if (md >= 2) add(0.8, `Vintrarna (december–februari) är i median ${grad(md).replace(/^\+/, "")} mildare på 2010-talet än på 1960-talet vid länets temperaturstationer.`, `Från 1960-talet till 2010-talet har vintermedlet i länet stigit med ${grad(md).replace(/^\+/, "")}.`);
      else add(0.5, `Vintermedlet har stigit ${grad(md).replace(/^\+/, "")} från 1960-talet till 2010-talet, i median över länets stationer.`);
    }
    const aldst = [...T].sort((a, b) => (a.t.fran < b.t.fran ? -1 : 1))[0];
    if (aldst.t.fran && +aldst.t.fran.slice(0, 4) < 1900) add(0.4, `Längst temperaturserie har ${aldst.t.namn}, med månadsvärden sedan ${aldst.t.fran.slice(0, 4)}.`, `Temperaturen har mätts vid ${aldst.t.namn} sedan ${aldst.t.fran.slice(0, 4)}.`);
  }
  const V = orter.filter((p) => p.s.klimat.vinter?.normal).map((p) => ({ p, n: p.s.klimat.vinter.normal }));
  {
    const VV = orter.filter((p) => p.s.klimat.vinter).map((p) => ({ p, v: p.s.klimat.vinter }));
    const dagI = (iso) => { const m = +iso.slice(5, 7); return (m >= 8 ? m - 8 : m + 4) * 31 + +iso.slice(8, 10); }; // dag i säsongen, för sortering
    const tid = VV.filter((x) => x.v.tidigast).sort((a, b) => dagI(a.v.tidigast) - dagI(b.v.tidigast))[0];
    if (tid) add(0.45, `Tidigast i länets serier kom vintern ${datumText(tid.v.tidigast)} till ${tid.p.namn}.`, `Rekordtidig vinter i länet: ${datumText(tid.v.tidigast)} i ${tid.p.namn}.`);
    const utan = VV.flatMap((x) => (x.v.utanVinter ?? []).map((s) => ({ s, p: x.p }))).sort((a, b) => b.s - a.s)[0];
    if (utan) add(0.6, `Senast någon av länets orter helt saknade meteorologisk vinter var ${utan.s}/${String(utan.s + 1).slice(2)} (${utan.p.namn}).`,
      `Vintern ${utan.s}/${String(utan.s + 1).slice(2)} kom ingen meteorologisk vinter alls till ${utan.p.namn}.`);
    else if (VV.length) add(0.6, `Varje fullständigt mätt vinter har haft meteorologisk vinter vid länets stationer.`);
    const kd = VV.filter((x) => x.v.normal?.kallaDygn != null).map((x) => x.v.normal.kallaDygn);
    if (kd.length) {
      const mk = Math.round(median(kd));
      if (mk >= 120) add(0.5, `En normal vinter har i median ${tal(mk)} dygn med minusgrader i dygnsmedel vid länets stationer.`);
      else if (mk <= 45) add(0.7, `Dygn med medeltemperatur under noll är få i länet, i median ${tal(mk)} per vinter.`);
      else add(0.4, `Omkring ${tal(mk)} dygn per vinter har dygnsmedel under noll, i median för länets stationer.`);
    }
  }
  if (V.length >= 2) {
    const utan = V.filter((x) => x.n.medVinter / x.n.vintrar < 0.5);
    if (utan.length === V.length) add(1.2, `Ingen av länets orter får normalt någon meteorologisk vinter enligt SMHI:s definition; den uteblir minst varannan vinter överallt.`);
    else if (utan.length) add(1, `${tal(utan.length)} av ${tal(V.length)} orter får normalt ingen meteorologisk vinter, bland dem ${utan[0].p.namn}.`, `I ${utan.map((x) => x.p.namn).slice(0, 3).join(", ")} uteblir den meteorologiska vintern minst varannan vinter.`);
    const med = V.filter((x) => x.n.ankomstMedian != null).sort((a, b) => a.n.ankomstMedian - b.n.ankomstMedian);
    if (med.length >= 2) {
      const f = med[0], s = med.at(-1), d = s.n.ankomstMedian - f.n.ankomstMedian;
      if (d >= 30) add(0.9, `Vintern kommer med över en månads mellanrum i länet: runt ${sasongsdagText(f.n.ankomstMedian)} i ${f.p.namn} och runt ${sasongsdagText(s.n.ankomstMedian)} i ${s.p.namn}.`);
      else if (d >= 7) add(0.6, `Först kommer vintern till ${f.p.namn}, normalt runt ${sasongsdagText(f.n.ankomstMedian)}, och sist till ${s.p.namn}, runt ${sasongsdagText(s.n.ankomstMedian)}.`);
      else add(0.5, `Meteorologisk vinter kommer nästan samtidigt i hela länet, runt ${sasongsdagText(f.n.ankomstMedian)}–${sasongsdagText(s.n.ankomstMedian)}.`);
    }
  }
  const N = orter.filter((p) => VINTER.every((m) => p.s.klimat.nbd?.normal?.[m] != null)).map((p) => ({ p, sum: Math.round(VINTER.reduce((a, m) => a + p.s.klimat.nbd.normal[m], 0)), nb: p.s.klimat.nbd }));
  if (N.length === 1) add(0.6, `November–mars ger normalt ${tal(N[0].sum)} mm nederbörd vid ${N[0].nb.namn}.`);
  if (N.length >= 2) {
    const s = [...N].sort((a, b) => b.sum - a.sum), b = s[0], t = s.at(-1);
    if (b.sum >= 1.4 * t.sum) add(0.8, `Nederbörden skiljer mycket: ${b.p.namn} får ${tal(b.sum)} mm november–mars, ${t.p.namn} bara ${tal(t.sum)} mm.`, `Blötast vinterhalvår har ${b.p.namn} (${tal(b.sum)} mm) och torrast ${t.p.namn} (${tal(t.sum)} mm).`);
    else add(0.5, `Vinterhalvårets nederbörd ligger mellan ${tal(t.sum)} och ${tal(b.sum)} mm vid orternas stationer.`, `November–mars ger ${tal(t.sum)}–${tal(b.sum)} mm nederbörd runt om i länet.`);
    const tr = N.map((x) => { const d = x.nb.decennier ?? []; const a = d.find((y) => y.dec === 1960), b2 = d.find((y) => y.dec === 2010); return a && b2 && a.v > 0 ? (b2.v - a.v) / a.v : null; }).filter((x) => x != null);
    if (tr.length) {
      const mp = Math.round(median(tr) * 100);
      if (mp >= 15) add(0.6, `Vintrarna har blivit blötare: december–februari ger i median ${tal(mp)} procent mer nederbörd på 2010-talet än på 1960-talet.`);
      else if (mp <= -15) add(0.6, `Vinternederbörden har minskat med ${tal(-mp)} procent från 1960-talet till 2010-talet (median).`);
      else add(0.35, `Nederbörden december–februari är ungefär densamma på 2010-talet som på 1960-talet vid länets stationer.`);
    }
    const mx = N.filter((x) => x.nb.manadMax).sort((a, b2) => b2.nb.manadMax.v - a.nb.manadMax.v)[0];
    if (mx) add(0.4, `Blötaste vintermånaden vid någon av stationerna var ${MANADER[+mx.nb.manadMax.manad.slice(5, 7) - 1]} ${mx.nb.manadMax.manad.slice(0, 4)} vid ${mx.nb.namn}, ${tal(Math.round(mx.nb.manadMax.v))} mm.`);
  }
  return F;
}

const UT = new Map();
{
  const forms = new Map();
  for (const l of LAN) {
    const ut = [];
    for (const f of fakta(l).sort((a, b) => b.vikt - a.vikt)) {
      const m = f.v.find((x) => (forms.get(normalForm(x)) ?? 0) < TAK);
      if (!m) continue;
      forms.set(normalForm(m), (forms.get(normalForm(m)) ?? 0) + 1);
      ut.push(m);
    }
    UT.set(l.slug, ut);
  }
}
/** Meningar om länets temperatur, vinter och nederbörd (tom lista om underlag saknas). */
export const lanKlimatFor = (l) => UT.get(l.slug) ?? [];
export const lanKlimatRubrik = (l) => `Temperatur och nederbörd ${iOrt(l.kortnamn)}`;
