// Omgång 4 (ägarens ja 2026-12-11): patientenkäten fråga för fråga och 2015–2025 (Vårdbetyg, CC BY 4.0),
// väntetid till medicinsk bedömning per vårdcentral (Socialstyrelsen) och antal listade (Region Blekinge och
// Region Dalarna). Data: data/patientdata.json (scripts/16-patientdata.mjs). Meningar skrivs bara om det som sticker
// ut (trösklar), och varje meningstyp får högst 3 % av sidorna av samma slag. Rubrikerna är verkliga frågor som
// fördelas jämnt över flera formuleringar så att ingen formulering hamnar på mer än 3 % av sidorna.
import P from "../data/patientdata.json";
import { KAT } from "../site.js";
import { valj } from "./rubrik.js";

export const PD = P;
const komma = (x, d = 1) => (x == null ? "–" : (Math.round(x * 10 ** d) / 10 ** d).toFixed(d).replace(".", ","));
export { komma };
const proc = (x) => `${komma(x)} %`;
export const ETIKETT = {
  "vard-upplevelse": "Vården vid besöket", fortroende: "Förtroende för läkaren", "vantetid-till-besok": "Väntetid till besöket",
  kontakt: "Att komma i kontakt", samordning: "Samordning med annan vård", "samma-personal": "Träffa samma läkare",
  "insatt-i-historik": "Läkaren insatt i historiken", "nasta-steg": "Information om nästa steg", "anpassad-information": "Information som passade",
  "stalla-fragor": "Möjlighet att ställa frågor", narstaende: "Närstående fick vara med", lyssnade: "Läkaren lyssnade",
  delaktig: "Delaktig i vården", "pa-allvar": "Tagen på allvar", bemotande: "Läkarens bemötande",
};
const RF = P.riket.fragor;
// Synonyma etiketter per fråga, valda per sida: samma frågeord på alla syskonsidor gör annars tabellerna identiska.
export const SYN = {
  "vard-upplevelse": ["Vården vid besöket", "Själva vårdbesöket", "Hur besöket upplevdes"], fortroende: ["Förtroende för läkaren", "Tillit till läkaren", "Litar på läkaren"],
  "vantetid-till-besok": ["Väntetid till besöket", "Tiden till besöket", "Rimlig väntan på tid"], kontakt: ["Att komma i kontakt", "Lätt att nå mottagningen", "Nå fram per telefon"],
  samordning: ["Samordning med annan vård", "Samspel med annan vård", "Kontakter med andra vårdgivare"], "samma-personal": ["Träffa samma läkare", "Samma läkare varje gång", "Kontinuitet hos läkaren"],
  "insatt-i-historik": ["Läkaren insatt i historiken", "Läkaren kände till tidigare vård", "Koll på sjukdomshistorien"], "nasta-steg": ["Information om nästa steg", "Besked om fortsättningen", "Vet vad som händer härnäst"],
  "anpassad-information": ["Information som passade", "Begriplig information", "Information anpassad efter patienten"], "stalla-fragor": ["Möjlighet att ställa frågor", "Fick fråga det man ville", "Utrymme för frågor"],
  narstaende: ["Närstående fick vara med", "Anhöriga fick delta", "Plats för närstående"], lyssnade: ["Läkaren lyssnade", "Blev lyssnad på", "Läkaren tog sig tid"],
  delaktig: ["Delaktig i vården", "Fick vara med och bestämma", "Inflytande över vården"], "pa-allvar": ["Tagen på allvar", "Besvären togs på allvar", "Blev trodd"],
  bemotande: ["Läkarens bemötande", "Bemötandet från läkaren", "Vänligt bemött"],
};
// Frågorna som substantivfras, för löptext.
export const FRAS = {
  "vard-upplevelse": "vården vid besöket", fortroende: "förtroendet för läkaren", "vantetid-till-besok": "väntetiden till besöket",
  kontakt: "möjligheten att komma i kontakt", samordning: "samordningen med annan vård", "samma-personal": "möjligheten att träffa samma läkare",
  "insatt-i-historik": "hur insatt läkaren är i historiken", "nasta-steg": "informationen om nästa steg", "anpassad-information": "hur väl informationen passade",
  "stalla-fragor": "möjligheten att ställa frågor", narstaende: "om närstående fick vara med", lyssnade: "hur väl läkaren lyssnade",
  delaktig: "delaktigheten i vården", "pa-allvar": "om patienten blev tagen på allvar", bemotande: "läkarens bemötande",
};
export const etikett = (k, sida) => valj(`${sida}#${k}`, SYN[k] ?? [ETIKETT[k]]);
export const data = (e) => P.enheter[e.extra?.hsa_id] ?? null;

const SIDOR = KAT.enheter.filter((e) => e.egenSida && (!e.sammanslagen || e.ensamSammanslagen)).sort((a, b) => (a.href < b.href ? -1 : 1));
const KSIDOR = [...KAT.kommuner].sort((a, b) => (a.href < b.href ? -1 : 1));

/** Jämn fördelning av rubrikformuleringar: sida nr i i listan får variant i mod antal. */
function rubrik(lista, x, alt) {
  const urval = lista.filter((y) => alt.ok(y));
  const i = urval.indexOf(x);
  const v = alt.v(x);
  return v[(i < 0 ? 0 : i) % v.length];
}

// ---------- A: patientenkäten fråga för fråga ----------
export function fragor(e) {
  const d = data(e); if (!d?.fr) return null;
  const rader = Object.entries(d.fr).filter(([k, v]) => ETIKETT[k] && v[0] != null).map(([k, v]) => ({ k, namn: etikett(k, e.href), betyg: v[0], ki: v[1], pos: v[2], n: v[3], riket: RF[k], diff: v[0] - RF[k] }));
  if (rader.length < 8) return null;
  rader.sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));
  return rader;
}
const n0 = (e) => e.namn.replace(/,.*$/, "");
const lc = (s) => s.charAt(0).toLowerCase() + s.slice(1);
function fragKand(e) {
  const R = fragor(e); if (!R) return [];
  const n = n0(e); const k = [];
  const bast = [...R].sort((a, b) => b.diff - a.diff)[0], samst = [...R].sort((a, b) => a.diff - b.diff)[0];
  if (bast.diff >= 5 && bast.diff > bast.ki) k.push({ typ: "frBast", v: bast.diff / 10, m: `Mest över landets mittenvärde ligger ${FRAS[bast.k]}: ${komma(bast.betyg)} mot ${komma(bast.riket)}.` });
  if (samst.diff <= -5 && -samst.diff > samst.ki) k.push({ typ: "frSamst", v: -samst.diff / 10, m: `Svagast jämfört med andra vårdcentraler är ${FRAS[samst.k]}, ${komma(samst.betyg)} där mittenvärdet i landet är ${komma(samst.riket)}.` });
  const over = R.filter((r) => r.diff > 0).length;
  if (over === R.length) k.push({ typ: "allaOver", v: 1.2, m: `Alla ${R.length} frågor hamnar över mittenvärdet för landets vårdcentraler.` });
  if (over === 0) k.push({ typ: "allaUnder", v: 1.2, m: `Ingen av de ${R.length} frågorna når upp till mittenvärdet för landets vårdcentraler.` });
  const f = R.find((r) => r.k === "fortroende"); if (f && f.betyg >= 92) k.push({ typ: "fortroende", v: (f.betyg - 85) / 10, m: `Förtroendet för läkaren får ${komma(f.betyg)} av 100, och ${proc(f.pos)} av de svarande var positiva.` });
  const kt = R.find((r) => r.k === "kontakt"); if (kt && kt.betyg < 60) k.push({ typ: "kontaktLag", v: (70 - kt.betyg) / 10, m: `Att komma i kontakt med ${n} får bara ${komma(kt.betyg)}; ${proc(kt.pos)} var nöjda med det.` });
  const sp = R.find((r) => r.k === "samma-personal"); if (sp && sp.diff >= 10) k.push({ typ: "kontinuitet", v: sp.diff / 10, m: `Patienterna här träffar oftare samma läkare än på andra håll: ${komma(sp.betyg)} mot ${komma(sp.riket)} i landet.` });
  const nmin = Math.min(...R.map((r) => r.n)); if (nmin < 35) k.push({ typ: "faSvar", v: 0.8, m: `Underlaget är litet, ner till ${nmin} svar per fråga, så osäkerheten (±) är stor.` });
  return k;
}

// ---------- B: historik ----------
export function historik(e) {
  const d = data(e); if (!d?.hist) return null;
  const ar = Object.keys(d.hist).sort();
  if (ar.length < 3) return null;
  return ar.map((a) => ({ ar: a, helhet: d.hist[a][0], till: d.hist[a][1], svar: d.hist[a][2] }));
}
function histKand(e) {
  const H = historik(e); if (!H) return [];
  const gammal = H.filter((r) => r.ar < "2025");
  if (gammal.length < 3) return [];
  const f = gammal[0], s = gammal.at(-1); const k = [];
  const dH = f.helhet != null && s.helhet != null ? s.helhet - f.helhet : null;
  const dT = f.till != null && s.till != null ? s.till - f.till : null;
  if (dH != null && dH >= 8) k.push({ typ: "helhetUpp", v: dH / 10, m: `Helhetsintrycket steg från ${komma(f.helhet)} år ${f.ar} till ${komma(s.helhet)} år ${s.ar}.` });
  if (dH != null && dH <= -8) k.push({ typ: "helhetNed", v: -dH / 10, m: `Helhetsintrycket föll från ${komma(f.helhet)} år ${f.ar} till ${komma(s.helhet)} år ${s.ar}.` });
  if (dT != null && dT >= 8) k.push({ typ: "tillUpp", v: dT / 10, m: `Tillgängligheten har lyft: ${komma(f.till)} år ${f.ar}, ${komma(s.till)} år ${s.ar}.` });
  if (dT != null && dT <= -8) k.push({ typ: "tillNed", v: -dT / 10, m: `Tillgängligheten sjönk från ${komma(f.till)} år ${f.ar} till ${komma(s.till)} år ${s.ar}.` });
  const toppar = gammal.filter((r) => r.helhet != null);
  if (toppar.length >= 4) { const max = toppar.reduce((a, b) => (b.helhet > a.helhet ? b : a)); const min = toppar.reduce((a, b) => (b.helhet < a.helhet ? b : a)); if (max.helhet - min.helhet >= 15) k.push({ typ: "svang", v: (max.helhet - min.helhet) / 12, m: `Betygen har svängt mycket: helhetsintrycket var högst ${max.ar} (${komma(max.helhet)}) och lägst ${min.ar} (${komma(min.helhet)}).` }); }
  return k;
}

// ---------- C: väntetider ----------
const regionLista = new Map();
for (const [h, d] of Object.entries(P.enheter)) if (d.vt?.["2025"] && d.vtReg) { if (!regionLista.has(d.vtReg)) regionLista.set(d.vtReg, []); regionLista.get(d.vtReg).push(d.vt["2025"][1]); }
const median = (l) => { const v = [...l].sort((a, b) => a - b); return v.length ? (v.length % 2 ? v[v.length >> 1] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2) : null; };
const RIKET_VT = median([...regionLista.values()].flat());
export function vantetid(e) {
  const d = data(e); if (!d?.vt) return null;
  const ar = Object.keys(d.vt).sort().reverse();
  const reg = regionLista.get(d.vtReg) ?? [];
  const v25 = d.vt["2025"];
  const plats = v25 ? 1 + reg.filter((x) => x > v25[1]).length : null;
  return { rader: ar.map((a) => ({ ar: a, noll: d.vt[a][0], tre: d.vt[a][1], med: d.vt[a][2], antal: d.vt[a][3] })), lanMed: median(reg), lanN: reg.length, riket: RIKET_VT, plats };
}
function vtKand(e) {
  const V = vantetid(e); if (!V) return [];
  const n = n0(e); const k = []; const r = V.rader.find((x) => x.ar === "2025"); if (!r) return [];
  if (r.tre >= 95) k.push({ typ: "vtHog", v: (r.tre - 90) / 5, m: `Nästan alla får snabb hjälp: ${proc(r.tre)} fick en medicinsk bedömning inom tre dagar under 2025.` });
  if (r.tre < 70) k.push({ typ: "vtLag", v: (80 - r.tre) / 10, m: `Bara ${proc(r.tre)} av patienterna hos ${n} fick en medicinsk bedömning inom tre dagar 2025, mot ${proc(V.riket)} för en typisk vårdcentral i landet.` });
  if (V.plats === 1 && V.lanN >= 5) k.push({ typ: "vtBastLan", v: 1.5, m: `Ingen vårdcentral i regionen hade högre andel bedömda inom tre dagar 2025 än ${n} (${proc(r.tre)}).` });
  if (V.plats === V.lanN && V.lanN >= 5) k.push({ typ: "vtSamstLan", v: 1.5, m: `${n} hade lägst andel bedömda inom tre dagar av regionens ${V.lanN} vårdcentraler 2025.` });
  const f = V.rader.find((x) => x.ar === "2024");
  if (f && r.tre - f.tre >= 8) k.push({ typ: "vtUpp", v: (r.tre - f.tre) / 8, m: `Väntetiden har kortats: andelen inom tre dagar gick från ${proc(f.tre)} 2024 till ${proc(r.tre)} 2025.` });
  if (f && f.tre - r.tre >= 8) k.push({ typ: "vtNed", v: (f.tre - r.tre) / 8, m: `Andelen som fick bedömning inom tre dagar sjönk från ${proc(f.tre)} 2024 till ${proc(r.tre)} 2025.` });
  if (r.noll >= 75) k.push({ typ: "sammaDag", v: (r.noll - 60) / 15, m: `${proc(r.noll)} fick sin medicinska bedömning samma dag som de hörde av sig.` });
  return k;
}

// ---------- H: listade ----------
export function listade(e) {
  const d = data(e); if (!d?.lista) return null;
  const m = Object.keys(d.lista.m).sort();
  if (!m.length) return null;
  return { region: d.lista.r, rader: m.map((x) => ({ manad: x, antal: d.lista.m[x] })) };
}
function listaKand(e) {
  const L = listade(e); if (!L || L.rader.length < 3) return [];
  const f = L.rader[0], s = L.rader.at(-1); const d = (100 * (s.antal - f.antal)) / f.antal; const k = [];
  const t = (x) => x.toLocaleString("sv-SE");
  if (d >= 1.5) k.push({ typ: "listaUpp", v: d, m: `Antalet listade växte från ${t(f.antal)} till ${t(s.antal)} mellan ${f.manad} och ${s.manad}.` });
  else if (d <= -1.5) k.push({ typ: "listaNed", v: -d, m: `Antalet listade minskade från ${t(f.antal)} till ${t(s.antal)} mellan ${f.manad} och ${s.manad}.` });
  else k.push({ typ: "listaStabil", v: 0.5, m: `Antalet listade har legat stilla runt ${t(s.antal)} under året.` });
  return k;
}

// ---------- grundmeningar (2026-12-11): en mening per avsnitt även när inget sticker ut ----------
// Formuleringen byggs av en inledning och en avslutning (5 x 5) som väljs per sida; varje kombination är en egen
// meningstyp med taket 3 %, och alternativen prövas i tur och ordning tills en ledig kombination hittas.
const hsh = (t) => { let h = 2166136261; for (const c of t) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
function kombo(e, namn, A, B, v = 0.1) {
  const h = hsh(e.href + namn), ut = [];
  for (let k = 0; k < A.length * B.length; k++) {
    const i = (h + k) % A.length, j = (Math.floor(h / 7) + k * 3) % B.length;
    if (A[i] == null || B[j] == null) continue;
    ut.push({ typ: `${namn}${i}-${j}`, slot: namn, v: v - k / 1000, m: A[i] + B[j] });
  }
  return ut;
}
const heltal = (x) => Math.round(x);
function fragBas(e) {
  const R = fragor(e); if (!R) return [];
  const t = R[0]; const lab = FRAS[t.k]; const d = heltal(Math.abs(t.diff)); const upp = t.diff >= 0;
  const inom = Math.abs(t.diff) <= t.ki;
  const A = [`Störst skillnad mot landet syns för ${lab}`, `Längst från mittenvärdet ligger frågan om ${lab}`, `Den fråga som skiljer ut mottagningen mest är ${lab}`, `Mest avvikande i enkäten är ${lab}`, `Tydligast sticker ${lab} ut`];
  const B = inom
    ? [`: ${komma(t.betyg)} mot ${komma(t.riket)}, men skillnaden ryms inom osäkerheten (±${komma(t.ki)}).`, `, ${d} poäng ${upp ? "över" : "under"} landet, vilket ändå ligger inom felmarginalen.`, ` med ${komma(t.betyg)} poäng; landets mittenvärde ${komma(t.riket)} ligger inom osäkerheten.`, `, men med ±${komma(t.ki)} i osäkerhet är skillnaden mot landets ${komma(t.riket)} inte säker.`, ` (${komma(t.betyg)} mot ${komma(t.riket)}), en skillnad som inte går att skilja från slumpen.`]
    : [`: ${komma(t.betyg)} mot ${komma(t.riket)} i landet.`, `, ${d} poäng ${upp ? "över" : "under"} landets mittenvärde.`, ` med ${komma(t.betyg)} poäng, där en typisk vårdcentral får ${komma(t.riket)}.`, `, och skillnaden mot landets ${komma(t.riket)} är större än osäkerheten.`, ` (${komma(t.betyg)}, ${upp ? "högre" : "lägre"} än landets ${komma(t.riket)}).`];
  const ut = kombo(e, "frb:" + t.k, A, B);
  // motpolen: frågan som avviker mest åt andra hållet
  const mot = [...R].sort((a, b) => (upp ? a.diff - b.diff : b.diff - a.diff))[0];
  if (mot && mot !== t && Math.sign(mot.diff) !== Math.sign(t.diff)) {
    const ml = FRAS[mot.k];
    const A2 = [upp ? `Svagast relativt landet är ${ml}` : `Bäst relativt landet klarar sig ${ml}`, upp ? `Lägst jämfört med andra vårdcentraler hamnar ${ml}` : `Högst jämfört med andra vårdcentraler hamnar ${ml}`, upp ? `Åt andra hållet drar ${ml}` : `Ljuspunkten är ${ml}`, upp ? `Under mittenvärdet ligger främst ${ml}` : `Över mittenvärdet ligger främst ${ml}`];
    const B2 = [`, ${komma(mot.betyg)} mot ${komma(mot.riket)}.`, ` med ${komma(mot.betyg)} poäng (landet ${komma(mot.riket)}).`, `: ${proc(mot.pos)} positiva svar.`, `, ${heltal(Math.abs(mot.diff))} poäng från landets mittenvärde.`];
    ut.push(...kombo(e, "frm:" + mot.k, A2, B2, 0.09));
  }
  return ut;
}
// landets mittenvärde per år (helhetsintryck), ur samma historikfil
const RIKE_AR = (() => { const m = {}; for (const d of Object.values(P.enheter)) for (const [a, v] of Object.entries(d.hist ?? {})) if (v[0] != null) (m[a] ??= []).push(v[0]); return Object.fromEntries(Object.entries(m).map(([a, l]) => [a, median(l)])); })();
export const rikeAr = (a) => RIKE_AR[a] ?? null;
function histBas(e) {
  const H = historik(e); if (!H) return [];
  const g = H.filter((r) => r.ar < "2025" && r.helhet != null); if (g.length < 3) return [];
  const max = g.reduce((a, b) => (b.helhet > a.helhet ? b : a)), min = g.reduce((a, b) => (b.helhet < a.helhet ? b : a));
  if (max === min) return [];
  const over = g.filter((r) => RIKE_AR[r.ar] != null && r.helhet > RIKE_AR[r.ar]).length;
  const A = [`Bäst helhetsintryck fick mottagningen ${max.ar} (${komma(max.helhet)})`, `Toppåret var ${max.ar} med ${komma(max.helhet)}`, `Högst helhetsbetyg noterades ${max.ar}, ${komma(max.helhet)}`, `Det starkaste enkätåret var ${max.ar} (${komma(max.helhet)})`, `Helhetsintrycket nådde ${komma(max.helhet)} år ${max.ar}, det högsta i serien`];
  const B = [`, det svagaste ${min.ar} (${komma(min.helhet)}).`, `, medan ${min.ar} var sämst med ${komma(min.helhet)}.`, ` och lägst låg det ${min.ar}, ${komma(min.helhet)}.`, `; ${over} av ${g.length} år låg över landets mittenvärde.`, `, och ${min.ar} gav det lägsta värdet, ${komma(min.helhet)}.`];
  const ut = kombo(e, "hib", A, B);
  const t = H.filter((r) => r.ar < "2025" && r.till != null);
  if (t.length >= 3) {
    const tx = t.reduce((a, b) => (b.till > a.till ? b : a)), tn = t.reduce((a, b) => (b.till < a.till ? b : a));
    if (tx !== tn) {
      const A2 = [`Tillgängligheten fick högst betyg ${tx.ar} (${komma(tx.till)})`, `För tillgängligheten var ${tx.ar} bäst, ${komma(tx.till)}`, `Lättast att nå mottagningen var det enligt enkäten ${tx.ar}`, `Tillgänglighetens toppnotering kom ${tx.ar} med ${komma(tx.till)}`, `${tx.ar} gav det högsta tillgänglighetsbetyget, ${komma(tx.till)}`];
      const B2 = [` och lägst ${tn.ar} (${komma(tn.till)}).`, `, medan ${tn.ar} var svagast med ${komma(tn.till)}.`, `; bottennoteringen ${komma(tn.till)} kom ${tn.ar}.`, `, att jämföra med ${komma(tn.till)} år ${tn.ar}.`, ` – ${komma(tx.till - tn.till)} poäng mer än ${tn.ar}.`];
      ut.push(...kombo(e, "hit", A2, B2, 0.09));
    }
  }
  return ut;
}
function vtBas(e) {
  const V = vantetid(e); if (!V) return [];
  const r = V.rader.find((x) => x.ar === "2025"); if (!r || V.lanMed == null) return [];
  const A = [`${proc(r.tre)} av patienterna fick en medicinsk bedömning inom tre dagar 2025`, `Inom tre dagar bedömdes ${proc(r.tre)} under 2025`, `Under 2025 fick ${proc(r.tre)} sin bedömning inom tre dagar`, `Andelen med bedömning inom tre dagar var ${proc(r.tre)} år 2025`, `År 2025 hann mottagningen bedöma ${proc(r.tre)} inom tre dagar`];
  const B = [V.plats ? `, plats ${V.plats} av ${V.lanN} i regionen.` : null, `; mittenvärdet i regionen var ${proc(V.lanMed)}.`, ` mot ${proc(V.lanMed)} för en typisk vårdcentral i regionen.`, r.med != null ? `, och medianväntan var ${r.med} dagar.` : null, r.antal ? `, räknat på ${r.antal.toLocaleString("sv-SE")} bedömningar.` : null];
  const ut = kombo(e, "vtb", A, B);
  const f = V.rader.find((x) => x.ar === "2024");
  if (f && f.tre != null) {
    const d = r.tre - f.tre, upp = d >= 0;
    const A2 = [`Året innan, 2024, var andelen ${proc(f.tre)}`, `2024 låg andelen på ${proc(f.tre)}`, `För 2024 var siffran ${proc(f.tre)}`, `Ett år tidigare var andelen ${proc(f.tre)}`, `Under 2024 bedömdes ${proc(f.tre)} inom tre dagar`];
    const B2 = Math.abs(d) < 1 ? [`, i stort sett samma nivå som 2025.`, ` – nästan exakt som 2025.`, `, så nivån har hållit sig.`, `, ingen märkbar skillnad mot 2025.`, `; läget är alltså stabilt.`]
      : [`, alltså ${komma(Math.abs(d))} procentenheter ${upp ? "lägre" : "högre"} än 2025.`, ` – ${komma(Math.abs(d))} enheter ${upp ? "under" : "över"} 2025 års nivå.`, `, så andelen har ${upp ? "ökat" : "minskat"} sedan dess.`, `, vilket gör 2025 till en ${upp ? "förbättring" : "försämring"}.`, `; sedan dess har andelen ${upp ? "stigit" : "sjunkit"} med ${komma(Math.abs(d))} enheter.`];
    ut.push(...kombo(e, "vtf", A2, B2, 0.09));
  }
  return ut;
}

// ---------- jämförelse med de närmaste i samma kommun ----------
import { narmaste } from "./grannar.js";
const vb = (y) => data(y)?.fr?.["vard-upplevelse"]?.[0] ?? null, kon = (y) => data(y)?.fr?.kontakt?.[0] ?? null, tre = (y) => data(y)?.vt?.["2025"]?.[1] ?? null;
export function grannJmf(e) {
  if (!data(e) || (vb(e) == null && tre(e) == null)) return null;
  let l = narmaste(e, 4, (y) => y.kommunSlug === e.kommunSlug && (vb(y) != null || tre(y) != null));
  if (l.length < 2) l = narmaste(e, 4, (y) => vb(y) != null || tre(y) != null).filter((x) => x.km <= 25);
  if (l.length < 2) return null;
  return [{ y: e, km: 0, sjalv: true }, ...l].map((x) => ({ ...x, vb: vb(x.y), kon: kon(x.y), tre: tre(x.y) }));
}
function grannBas(e) {
  const G = grannJmf(e); if (!G) return [];
  const s = G[0], andra = G.slice(1);
  const ut = [];
  const bk = andra.filter((x) => x.kon != null).sort((a, b) => b.kon - a.kon)[0];
  if (bk && s.kon != null) {
    const nb = n0(bk.y); const km = komma(bk.km);
    const A = bk.kon > s.kon ? [`Lättast att komma i kontakt med bland grannarna är ${nb}`, `Bland de närmaste har ${nb} bäst betyg för kontakt`, `${nb}, ${km} km bort, får högre betyg för att nå fram`, `Vill man lättare nå fram ligger ${nb} närmast till hands`, `Grannen ${nb} slår mottagningen på kontaktfrågan`]
      : [`Ingen av grannarna når högre för kontakt än mottagningen själv`, `På kontaktfrågan ligger mottagningen före alla grannar`, `Närmast efter i kontaktfrågan kommer ${nb}`, `Grannarna når inte upp till mottagningens kontaktbetyg`, `Bäst av grannarna på kontakt är ${nb}`];
    const B = [`: ${komma(bk.kon)} mot ${komma(s.kon)} här.`, ` (${komma(bk.kon)} jämfört med ${komma(s.kon)}).`, `, ${komma(bk.kon)} poäng mot ${komma(s.kon)}.`, `; skillnaden är ${komma(Math.abs(bk.kon - s.kon))} poäng.`, ` – ${komma(bk.kon)} mot ${komma(s.kon)} på enkätens skala.`];
    ut.push(...kombo(e, "grk", A, B));
  }
  const bt = andra.filter((x) => x.tre != null).sort((a, b) => b.tre - a.tre)[0];
  if (bt && s.tre != null) {
    const nb = n0(bt.y);
    const A = bt.tre > s.tre ? [`Snabbast bedömning bland grannarna ger ${nb}`, `Kortare väntan har ${nb}`, `Hos ${nb} fick fler hjälp inom tre dagar`, `Bland de närmaste ligger ${nb} bäst till på väntetid`, `Den som vill få hjälp fort kan jämföra med ${nb}`]
      : [`Ingen granne bedömde fler inom tre dagar än mottagningen`, `På väntetid ligger mottagningen före grannarna`, `Närmast i väntetid kommer ${nb}`, `Grannarna hann inte bedöma lika många inom tre dagar`, `Bäst av grannarna på väntetid är ${nb}`];
    const B = [`: ${proc(bt.tre)} inom tre dagar mot ${proc(s.tre)} här.`, ` (${proc(bt.tre)} jämfört med ${proc(s.tre)}).`, `, ${proc(bt.tre)} mot ${proc(s.tre)} år 2025.`, `; skillnaden är ${komma(Math.abs(bt.tre - s.tre))} procentenheter.`, ` – ${proc(bt.tre)} mot ${proc(s.tre)} under 2025.`];
    ut.push(...kombo(e, "grt", A, B, 0.095));
  }
  return ut;
}

// ---------- närområdet och kommunen på mottagningssidan (2026-12-11) ----------
import { nara, andelUnder } from "./naromrade.js";
function naraBas(e) {
  const r = nara(e); if (!r?.akut) return [];
  const ak = r.akut.x.namn, km = komma(r.akut.km), p = Math.round(100 * andelUnder("akut", r.akut.km));
  const A = [`Närmaste akutmottagning är ${ak}, ${km} km bort`, `Till akuten, ${ak}, är det ${km} km fågelvägen`, `Om det blir akut ligger ${ak} ${km} km bort`, `${ak} är närmaste akutmottagning, ${km} km från mottagningen`, `Akuten närmast är ${ak} på ${km} km avstånd`];
  const B = [`; ${p} % av landets vårdcentraler har närmare.`, `, ${p < 50 ? "närmare" : "längre bort"} än för en typisk vårdcentral.`, ` – ${100 - p} % av vårdcentralerna har längre dit.`,
    r.bvc ? `, och närmaste BVC ligger ${komma(r.bvc.km)} km bort.` : null, r.prov ? `, medan provtagning finns ${komma(r.prov.km)} km bort.` : null];
  return kombo(e, "nab", A, B);
}
export const naraBasMening = (e) => valt("na", naraBas, 1).get(e) ?? [];
export const kommunAv = (e) => KAT.kommuner.find((k) => k.slug === e.kommunSlug) ?? null;
function kommunBas(e) {
  const k = kommunAv(e); if (!k) return [];
  const V = kommunVt(k), a = kdata(k)?.avst; if (!V || V.length < 6) return [];
  const snitt = V.reduce((x, y) => x + y.v, 0) / V.length, rl = V.filter((x) => x.r != null), rs = rl.reduce((x, y) => x + y.r, 0) / (rl.length || 1);
  const A = [`Vårdcentralerna i ${k.namn} bedömde i snitt ${proc(snitt)} inom tre dagar det senaste året`, `Räknat på hela ${k.namn} låg andelen inom tre dagar på ${proc(snitt)} i snitt`, `För kommunen som helhet var snittet ${proc(snitt)} bedömda inom tre dagar`, `I ${k.namn} fick i genomsnitt ${proc(snitt)} en bedömning inom tre dagar`, `Kommunens vårdcentraler nådde i snitt ${proc(snitt)} inom tre dagar`];
  const B = [`, mot ${proc(rs)} i landet.`, `; landet låg på ${proc(rs)}.`, ` – ${snitt >= rs ? "över" : "under"} rikets ${proc(rs)}.`,
    a?.o10 != null ? `, och ${komma(a.o10)} % av invånarna bor mer än 10 km från en vårdcentral.` : null, a?.med != null ? `, medan hälften av invånarna har högst ${komma(a.med)} km till närmaste vårdcentral.` : null];
  return kombo(e, "kob", A, B);
}
export const kommunBasMening = (e) => valt("ko", kommunBas, 1).get(e) ?? [];
export const rubKommunDel = (e) => rubrik(SIDOR, e, { ok: (y) => !!kommunAv(y) && !!kommunVt(kommunAv(y)), v: (y) => { const k = kommunAv(y).namn; return [
  `Väntetid och avstånd i ${k}`, `Vårdcentralerna i ${k} i siffror`, `Hur går det i ${k}?`, `${k}: väntetid månad för månad`, `Kommunens väntetider`, `Väntan i ${k} jämfört med länet`,
  `Avstånd till vård i ${k}`, `${k} i jämförelse`, `Kommunen runt mottagningen`, `Så ser det ut i ${k}`, `Väntetid i hela ${k}`, `Kommunens siffror`,
  `${k} mot länet och landet`, `Hela kommunens väntetid`, `Bor man långt från vården i ${k}?`, `Snabb hjälp i ${k}?`, `Månadsvis i ${k}`, `${k}: kommunens läge`,
  `Vården i ${k} totalt`, `Kommunnivå: ${k}`, `Väntetider i kommunen`, `${k} som helhet`, `Läget i ${k}`, `Kommunen i siffror`]; } });

// ---------- urval av meningar med tak ----------
function tilldela(sidor, kandFn, maxPerSida) {
  const tak = Math.max(3, Math.floor(0.03 * sidor.length));
  const alla = sidor.flatMap((x) => kandFn(x).map((c) => ({ ...c, x }))).sort((a, b) => b.v - a.v);
  const antal = new Map(), ut = new Map();
  const platser = new Map();
  for (const c of alla) { const l = ut.get(c.x) ?? []; if (l.length >= maxPerSida) continue; const pk = c.slot ? `${c.slot}` : null; const ps = platser.get(c.x) ?? new Set(); if (pk && ps.has(pk)) continue; const n = antal.get(c.typ) ?? 0; if (n >= tak) continue; antal.set(c.typ, n + 1); l.push(c.m); ut.set(c.x, l); if (pk) { ps.add(pk); platser.set(c.x, ps); } }
  return ut;
}
const cache = {};
const valt = (namn, fn, max) => (cache[namn] ??= tilldela(SIDOR, fn, max));
export const fragMeningar = (e) => valt("fr", (x) => [...fragKand(x), ...fragBas(x)], 4).get(e) ?? [];
export const histMeningar = (e) => valt("hi", (x) => [...histKand(x), ...histBas(x)], 3).get(e) ?? [];
export const vtMeningar = (e) => valt("vt", (x) => [...vtKand(x), ...vtBas(x)], 4).get(e) ?? [];
export const grannMeningar = (e) => valt("gr", grannBas, 2).get(e) ?? [];
export const listaMeningar = (e) => valt("li", listaKand, 1).get(e) ?? [];

// ---------- rubriker ----------
export const rubFragor = (e) => rubrik(SIDOR, e, { ok: (y) => !!fragor(y), v: (y) => { const n = n0(y); return [
  `Omdömen om ${n}`, `Vad säger patienterna om ${n}?`, `Är patienterna nöjda med ${n}?`, `Recensioner av ${n}`,
  `Hur bra är ${n} enligt patienterna?`, `${n}: omdömen fråga för fråga`, `Patienternas omdöme om ${n}`, `Får man bra vård på ${n}?`, `Betyg och omdömen för ${n}`,
  `Hur nöjda är patienterna på ${n}?`, `${n} i patientenkäten, fråga för fråga`, `Vad tycker de som besökt ${n}?`, `Är ${n} bra?`, `Patienterna om ${n}`,
  `Hur upplever patienterna ${n}?`, `Så svarar patienterna om ${n}`, `Omdömen: ${n}`, `${n} – vad tycker patienterna?`, `Bra eller dåligt på ${n}?`,
  `Hur är det att gå till ${n}?`, `Patientenkätens frågor om ${n}`, `Vad får ${n} för betyg?`, `Är man nöjd med ${n}?`]; } });
export const rubHist = (e) => rubrik(SIDOR, e, { ok: (y) => !!historik(y), v: (y) => { const n = n0(y); return [
  `Har ${n} blivit bättre?`, `${n} år för år`, `Har betygen för ${n} förändrats?`, `${n} 2015–2025`, `Blir ${n} bättre eller sämre?`,
  `Så har ${n} utvecklats`, `Betygen för ${n} över tid`, `Hur har ${n} förändrats?`, `Tio år av patientenkäter: ${n}`, `${n} förr och nu`,
  `Går ${n} framåt?`, `Utvecklingen hos ${n}`, `Har patienterna blivit nöjdare med ${n}?`, `${n} i enkäterna sedan 2015`, `Trend för ${n}`,
  `Hur har betygen för ${n} gått?`, `${n} över åren`, `Bättre eller sämre: ${n}`, `Har ${n} tappat?`, `${n} jämfört med tidigare år`]; } });
export const rubVt = (e) => rubrik(SIDOR, e, { ok: (y) => !!vantetid(y), v: (y) => { const n = n0(y); return [
  `Hur lång är väntetiden på ${n}?`, `Väntetid på ${n}`, `Hur länge får man vänta på ${n}?`, `Hur snabbt får man hjälp på ${n}?`, `Får man tid snabbt på ${n}?`,
  `Väntetider hos ${n}`, `Hur lång tid tar det att få hjälp av ${n}?`, `${n}: väntetid till bedömning`, `Måste man vänta länge på ${n}?`, `Hur fort får man en bedömning på ${n}?`,
  `Väntetiden hos ${n} jämfört med andra`, `Lång eller kort väntetid på ${n}?`, `Bedömning inom tre dagar på ${n}?`, `${n} och vårdgarantin`, `Hur väl klarar ${n} vårdgarantin?`,
  `Så länge väntar patienterna på ${n}`, `Väntetid till ${n}`, `Snabb hjälp på ${n}?`, `Hur länge väntar man på ${n}?`, `${n}: hur lång är väntan?`,
  `Väntan på ${n} i siffror`, `Hur många får hjälp inom tre dagar på ${n}?`, `Väntetiderna på ${n}`, `Hur går det med väntetiderna på ${n}?`]; } });
export const rubGrann = (e) => rubrik(SIDOR, e, { ok: (y) => !!grannJmf(y), v: (y) => { const n = n0(y); return [
  `${n} mot grannarna`, `Bättre än grannarna?`, `Hur står sig ${n}?`, `Grannarnas betyg och väntetid`, `Jämför med närmaste vårdcentral`, `Närmaste alternativen i siffror`,
  `${n} bland de närmaste`, `Vem är bäst i närheten?`, `Grannarna i enkäten`, `Betyg i närheten`, `Väntetid hos grannarna`, `Andra vårdcentraler nära ${n}`,
  `Är grannen bättre?`, `${n} jämfört runt hörnet`, `Närområdets vårdcentraler i enkäten`, `Kontakt och väntan i närheten`, `Byta till en granne?`, `Så ligger grannarna till`,
  `Omdömen i grannskapet`, `De närmaste i jämförelse`, `${n} och dess grannar`, `Grannjämförelse`, `Närmaste konkurrenterna`, `Betyg runt ${n}`]; } });
export const rubLista = (e) => rubrik(SIDOR, e, { ok: (y) => !!listade(y), v: (y) => { const n = n0(y); return [`Hur många är listade hos ${n}?`, `Antal listade på ${n}`, `Hur stor är ${n}?`, `Listade patienter hos ${n}`]; } });

// ---------- kommuner ----------
export const kdata = (k) => P.kommuner[k.enheter[0]?.extra?.kommunkod] ?? null;
const lanKod = (k) => k.enheter[0]?.extra?.kommunkod?.slice(0, 2);
export const ldata = (k) => P.lan[lanKod(k)] ?? null;
export const AVST_RAD = [["o10", ["Över 10 km", "Längre än 1 mil", "Mer än 10 km bort"], "%"], ["o20", ["Över 20 km", "Längre än 2 mil", "Mer än 20 km bort"], "%"], ["o30", ["Över 30 km", "Längre än 3 mil", "Mer än 30 km bort"], "%"],
  ["a65", ["65+ över 20 km", "Äldre, längre än 2 mil", "Äldre, över 20 km"], "%"], ["med", ["Hälften inom", "Medianavstånd", "Halva befolkningen inom"], "km"], ["p90", ["Nio av tio inom", "90 procent inom", "Nästan alla inom"], "km"], ["max", ["Längst bort", "Största avståndet", "Den som bor längst bort"], "km"]];
export function avstand(k, nyckel = k.href) {
  const a = kdata(k)?.avst; if (!a) return null;
  const l = ldata(k)?.avst, r = P.riket.avst;
  return AVST_RAD.map(([f, nv, enh]) => ({ f, namn: valj(`${nyckel}#${f}`, nv), enh, k: a[f], l: l?.[f], r: r[f], v: Math.abs((a[f] ?? 0) - (r[f] ?? 0)) / ((r[f] ?? 0) + 1) })).filter((x) => x.k != null).sort((x, y) => y.v - x.v);
}
function avstKand(k) {
  const a = kdata(k)?.avst; if (!a) return [];
  const r = P.riket.avst; const c = []; const t = (x) => x.toLocaleString("sv-SE");
  if (a.o10 >= 20) c.push({ typ: "langt10", v: a.o10 / 20, m: `${komma(a.o10)} % av invånarna i ${k.namn}, ${t(a.n10)} personer, bor mer än 10 km från närmaste vårdcentral; i hela landet gäller det ${komma(r.o10)} %.` });
  if (a.a65 >= 10) c.push({ typ: "aldre20", v: a.a65 / 10, m: `Bland invånarna över 65 år har ${komma(a.a65)} % mer än 20 km till vårdcentralen.` });
  if (a.o10 === 0 && a.max <= 6) c.push({ typ: "nara", v: 1.2, m: `Ingen i ${k.namn} bor mer än ${komma(a.max)} km från en vårdcentral.` });
  if (a.max >= 60) c.push({ typ: "maxLangt", v: a.max / 60, m: `Längst bort bor den som har ${komma(a.max, 0)} km fågelvägen till närmaste vårdcentral.` });
  return c;
}
export function kommunVt(k) {
  const m = kdata(k)?.vtm; if (!m?.length) return null;
  const R = new Map(P.riket.vtm ?? []); const L = new Map(ldata(k)?.vtm ?? []);
  return m.slice(-12).map(([man, v]) => ({ man, v, l: L.get(man), r: R.get(man) }));
}
function kvtKand(k) {
  const V = kommunVt(k); if (!V || V.length < 6) return [];
  const s = V.at(-1), f = V[0]; const c = [];
  const snitt = V.reduce((a, b) => a + b.v, 0) / V.length, rs = V.filter((x) => x.r != null).reduce((a, b) => a + b.r, 0) / V.filter((x) => x.r != null).length;
  if (snitt - rs >= 5) c.push({ typ: "kvtBattre", v: (snitt - rs) / 5, m: `Vårdcentralerna i ${k.namn} låg i snitt på ${komma(snitt)} % bedömda inom tre dagar, över rikets ${komma(rs)} %.` });
  if (rs - snitt >= 5) c.push({ typ: "kvtSamre", v: (rs - snitt) / 5, m: `I ${k.namn} fick i snitt ${komma(snitt)} % en medicinsk bedömning inom tre dagar, under rikets ${komma(rs)} %.` });
  if (s.v - f.v >= 6) c.push({ typ: "kvtUpp", v: (s.v - f.v) / 6, m: `Andelen bedömda inom tre dagar steg från ${komma(f.v)} % i ${f.man} till ${komma(s.v)} % i ${s.man}.` });
  if (f.v - s.v >= 6) c.push({ typ: "kvtNed", v: (f.v - s.v) / 6, m: `Andelen bedömda inom tre dagar föll från ${komma(f.v)} % i ${f.man} till ${komma(s.v)} % i ${s.man}.` });
  return c;
}
export function bastPa(k) {
  const vc = k.enheter.filter((e) => fragor(e));
  if (vc.length < 2) return null;
  const rader = Object.keys(ETIKETT).map((q) => {
    const l = vc.map((e) => ({ e, v: data(e).fr[q]?.[0] })).filter((x) => x.v != null).sort((a, b) => b.v - a.v);
    return l.length >= 2 ? { q, namn: etikett(q, k.href), bast: l[0], samst: l.at(-1), spann: l[0].v - l.at(-1).v } : null;
  }).filter(Boolean).sort((a, b) => b.spann - a.spann);
  return rader.length ? rader : null;
}
function bastKand(k) {
  const B = bastPa(k); if (!B) return [];
  const c = []; const raknat = new Map();
  for (const r of B) raknat.set(r.bast.e, (raknat.get(r.bast.e) ?? 0) + 1);
  const [topp, n] = [...raknat].sort((a, b) => b[1] - a[1])[0];
  if (n >= Math.ceil(B.length * 0.6)) c.push({ typ: "bastFlest", v: n / B.length + 0.5, m: `${n0(topp)} har högst betyg i kommunen på ${n} av ${B.length} frågor.` });
  if (B[0].spann >= 20) c.push({ typ: "storSkillnad", v: B[0].spann / 20, m: `Störst skillnad mellan vårdcentralerna är det för ${FRAS[B[0].q]}: ${komma(B[0].bast.v)} hos ${n0(B[0].bast.e)} mot ${komma(B[0].samst.v)} hos ${n0(B[0].samst.e)}.` });
  return c;
}
const kvalt = (namn, fn, max) => (cache["k" + namn] ??= tilldela(KSIDOR, fn, max));
export const avstMeningar = (k) => kvalt("av", avstKand, 2).get(k) ?? [];
export const kvtMeningar = (k) => kvalt("vt", kvtKand, 1).get(k) ?? [];
export const bastMeningar = (k) => kvalt("ba", bastKand, 1).get(k) ?? [];
export const rubAvst = (k) => rubrik(KSIDOR, k, { ok: (y) => !!avstand(y), v: (y) => [
  `Hur långt har invånarna i ${y.namn} till vårdcentralen?`, `Avstånd till vårdcentral i ${y.namn}`, `Hur nära vårdcentralen bor man i ${y.namn}?`, `Långt till vårdcentralen i ${y.namn}?`,
  `${y.namn}: avståndet till vårdcentralen`, `Hur många i ${y.namn} bor långt från en vårdcentral?`, `Bor man nära en vårdcentral i ${y.namn}?`, `Så långt är det till vårdcentralen i ${y.namn}`,
  `Avståndet till vården i ${y.namn}`, `Hur långt till närmaste vårdcentral i ${y.namn}?`, `Nära eller långt till vårdcentral i ${y.namn}?`, `Vårdcentralen och avståndet, ${y.namn}`,
  `Avstånd i ${y.namn}`, `Avståndet till vården`, `Nära eller långt?`, `Kilometer till vårdcentralen`, `Resvägen till vården`] });
export const rubKvt = (k) => rubrik(KSIDOR, k, { ok: (y) => !!kommunVt(y), v: (y) => [
  `Hur lång är väntetiden på vårdcentralerna i ${y.namn}?`, `Väntetider på vårdcentral i ${y.namn}`, `Hur länge får man vänta på vårdcentralen i ${y.namn}?`, `Får man snabb hjälp på vårdcentralerna i ${y.namn}?`,
  `${y.namn}: väntetid månad för månad`, `Hur snabbt får man bedömning i ${y.namn}?`, `Väntetiden i ${y.namn} jämfört med landet`, `Klarar vårdcentralerna i ${y.namn} vårdgarantin?`,
  `Väntan på vårdcentralerna i ${y.namn}`, `Bedömning inom tre dagar i ${y.namn}?`] });
export const rubBast = (k) => rubrik(KSIDOR, k, { ok: (y) => !!bastPa(y), v: (y) => [
  `Vilken vårdcentral i ${y.namn} är bäst?`, `Bästa vårdcentralen i ${y.namn}`, `Vilken vårdcentral i ${y.namn} är bäst på vad?`, `Bäst och sämst i ${y.namn}, fråga för fråga`,
  `Vårdcentralerna i ${y.namn} jämförda`, `Vilken vårdcentral ska man välja i ${y.namn}?`, `Jämför vårdcentralerna i ${y.namn}`, `${y.namn}: vem får bäst betyg?`,
  `Patienternas favoriter i ${y.namn}`, `Bäst betyg i ${y.namn}`] });
