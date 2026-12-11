// Första meningen på ortssidorna: svaret (dagens snödjup med ort och station) följt av de två jämförelser som sticker
// ut mest för just den här stationen idag, mätt mot det normala, länet, landet, förra veckan och grannstationen
// (@natverk/core/stickerut.js). Meningen byggs av ett läge och två jämförelser; varje kombination (meningsform) får stå
// på högst TAK sidor (3 % av ortssidorna), så att ingen ingress blir en mall. Samma siffror som i rutan under.
import { jamfor } from "@natverk/core/stickerut.js";
import {
  PLATSER, AKTUELLA, LAN, UPPDATERAD, normalNu, avvikelse, vardeFore, rang, halvText, HALV_NU, datumText, cm, tal, st, km, iOrt,
  sasongsdag, sasongsdagText, avstandKm, JULTID,
  vitJulLan, dagens, forstaKand } from "./site.js";

const TAK = Math.max(1, Math.floor(0.03 * PLATSER.length));
const farsk = (s) => s.aktuell && s.senaste?.datum >= UPPDATERAD;
const lanVarden = new Map();
const lanCm = (lan) => {
  if (!lanVarden.has(lan)) lanVarden.set(lan, AKTUELLA.filter((x) => x.lan === lan && farsk(x)).map((x) => x.senaste.cm));
  return lanVarden.get(lan);
};
const RIKET_CM = AKTUELLA.filter(farsk).map((x) => x.senaste.cm);

/** Ort nummer två i titel, rubrik och första mening: bara en ort (inte skidort) inom 20 km, eller en skidort som ligger
 *  intill stationen (högst 3 km). En skidort längre bort mäts inte representativt av en dalstation; den står i
 *  avsnittet om orterna i stället, med stationens höjd. Alla orter i platser.json har efterfrågan i Googles sökförslag. */
export const ort2 = (p) => { const o = p.orter[1]; return o && (o.typ === "skidort" ? o.km <= 3 : o.km <= 20) ? o : null; };
/** Ortnamnen på sidan: första orten och (se ort2) den andra. Högst två ortnamn. */
export const ortDel = (p) => (ort2(p) ? `${p.orter[0].namn} och ${ort2(p).namn}` : p.orter[0].namn);
/** "i Örebro och Kumla", "på Ekerö och Huddinge". */
export const ortFras = (p) => iOrt(p.orter[0].namn) + (ort2(p) ? ` och ${ort2(p).namn}` : "");
/** Stationens namn står i rubriken (aldrig i titeln) när det inte börjar med något av ortnamnen och är ett vanligt ortnamn. */
export const visaStation = (p) => !p.orter.some((o) => p.s.namn.startsWith(o.namn)) && !/[\d-]/.test(p.s.namn);

// Läget idag (alltid först i meningen).
function lage(p) {
  const s = p.s, nu = s.senaste, io = ortFras(p);
  const huvud = p.orter[0];
  const var_ = huvud.namn !== s.namn ? `, ${km(huvud.km)} från ${huvud.namn}` : "";
  if (!nu) return { id: "ingen", text: `Snödjupet ${io} mäts vid SMHI:s station ${s.namn}${var_}, som just nu saknar aktuell mätning` };
  if (!farsk(s)) return { id: "gammal", text: `Snödjupet ${io} var ${cm(nu.cm)} vid senaste mätningen ${datumText(nu.datum)} vid SMHI:s station ${s.namn}${var_}` };
  if (nu.cm < 1) return { id: "bar", text: `Snödjupet ${io} var 0 cm när SMHI mätte kl 06 den ${datumText(nu.datum, true)} vid stationen ${s.namn}${var_}, så marken var bar`,
    alt: [`Snödjupet ${io} var noll – barmark – vid SMHI:s station ${s.namn}${var_} på morgonen den ${datumText(nu.datum, true)}`,
      `Snödjupet ${io} mättes till 0 cm vid ${s.namn}${var_} klockan 06 den ${datumText(nu.datum, true)}, alltså ingen snö på marken`] };
  return { id: "sno", text: `Snödjupet ${io} var ${cm(nu.cm)} när SMHI mätte kl 06 den ${datumText(nu.datum, true)} vid stationen ${s.namn}${var_}`,
    alt: [`Snödjupet ${io} låg på ${cm(nu.cm)} vid SMHI:s station ${s.namn}${var_} på morgonen den ${datumText(nu.datum, true)}`] };
}

// Jämförelser: typ, vikt (hur mycket det sticker ut) och text som går att sätta efter komma eller semikolon.
function jamforelser(p) {
  const s = p.s, nu = s.senaste, ut = [];
  // Jämförelser kräver en mätning de senaste tre dygnen; placeringar i länet och landet bara samma morgon som de andra.
  if (!nu || !s.aktuell) return ut;
  const n = normalNu(s), a = avvikelse(s);
  if (n && a != null && s.stat?.antalSasonger >= 5) {
    if (a >= 1) ut.push({ typ: "overNormal", vikt: Math.min(1.25, a / Math.max(5, n.p90Cm || 5)), text: `${cm(a)} mer än normalt för ${halvText(HALV_NU)}` });
    else if (a <= -1) ut.push({ typ: "underNormal", vikt: Math.min(1.25, -a / Math.max(5, n.medianCm || 5)), text: `${cm(-a)} mindre än normalt för ${halvText(HALV_NU)}` });
    else if (n.andelSno < 50) {
      // Tre formuleringar efter hur ovanlig snön är just nu, så att samma bisats inte står på många sidor.
      const v = n.andelSno < 15 ? { typ: "somNormaltSallan", text: `så brukar det se ut ${halvText(HALV_NU)}, när snö ligger bara ${n.andelSno} procent av morgnarna` }
        : n.andelSno < 32 ? { typ: "somNormaltOfta", text: `inget ovanligt för ${halvText(HALV_NU)}, då barmark råder ungefär ${100 - n.andelSno} procent av dagarna` }
        : { typ: "somNormaltHalv", text: `ungefär som vanligt, eftersom snötäcke ${halvText(HALV_NU)} finns knappt varannan dag (${n.andelSno} procent)` };
      ut.push({ ...v, vikt: 0.2 + (50 - n.andelSno) / 250 });
    }
  }
  const f7 = vardeFore(s, 7);
  if (f7 != null) {
    const d = nu.cm - f7;
    if (d >= 1) ut.push({ typ: "upp7", vikt: Math.min(1.2, d / 10), text: `upp ${cm(d)} på en vecka` });
    else if (d <= -1) ut.push({ typ: "ned7", vikt: Math.min(1.2, -d / 10), text: `ned ${cm(-d)} sedan samma dag förra veckan` });
    else if (nu.cm >= 1) ut.push({ typ: "samma7", vikt: 0.25, text: `lika mycket som för en vecka sedan` });
  }
  const f30 = vardeFore(s, 30);
  if (f30 != null && Math.abs(nu.cm - f30) >= 3) ut.push({ typ: "f30", vikt: Math.min(1, Math.abs(nu.cm - f30) / 20), text: `mot ${cm(f30)} för 30 dagar sedan` });
  if (nu.cm >= 1 && farsk(s)) {
    const lanV = lanCm(s.lan);
    const j = jamfor(nu.cm, { lan: lanV, riket: RIKET_CM }, { hog: "mest", lag: "minst" });
    const rl = rang(s, AKTUELLA.filter((x) => x.lan === s.lan && farsk(x)));
    if (rl?.plats === 1 && rl.av >= 3) ut.push({ typ: "lanEtta", vikt: (j.nivaer.lan?.styrka ?? 0.5) + 0.2, text: `mest av alla ${rl.av} stationer i ${s.lan}` });
    else if (rl && rl.av >= 3) ut.push({ typ: "lanPlats", vikt: j.nivaer.lan?.styrka ?? 0, text: `plats ${rl.plats} av ${rl.av} bland stationerna i ${s.lan}` });
    const rr = rang(s, AKTUELLA.filter(farsk));
    if (rr) ut.push({ typ: "riketPlats", vikt: j.nivaer.riket?.styrka ?? 0, text: `plats ${tal(rr.plats)} av ${tal(rr.av)} i landet` });
  }
  const fs = s.sasong?.forstaSno, fn = s.stat?.forstaSnodag;
  if (fs && fn != null) {
    const d = Math.round(fn - sasongsdag(fs));
    if (Math.abs(d) >= 7) ut.push({ typ: d > 0 ? "forstaTidig" : "forstaSen", vikt: Math.min(1, Math.abs(d) / 30), text: `vinterns första snö kom ${datumText(fs, true)}, ${st(Math.abs(d), "dag", "dagar")} ${d > 0 ? "före" : "efter"} det normala datumet` });
    else ut.push({ typ: "forstaNormal", vikt: 0.3, text: `vinterns första snö kom ${datumText(fs, true)}, nästan på dagen när den brukar` });
  } else if (!fs && forstaKand(s) && fn != null && sasongsdag(nu.datum) > fn) {
    ut.push({ typ: "ingenSno", vikt: Math.min(1.2, (sasongsdag(nu.datum) - fn) / 20), text: `vinterns första snö har inte kommit än, fast den normalt kommer runt ${sasongsdagText(fn)}` });
  }
  const mx = s.sasong?.maxCm, md = s.sasong?.maxDatum;
  if (mx >= 5 && md && mx - nu.cm >= 5) ut.push({ typ: "maxHittills", vikt: Math.min(1, (mx - nu.cm) / 20), text: `vinterns största snödjup hittills är ${cm(mx)} från ${datumText(md, true)}` });
  // Närmaste andra station med mätning samma morgon, inom 30 km.
  const g = AKTUELLA.filter((x) => x.id !== s.id && farsk(x)).map((x) => ({ x, d: avstandKm(s, x) })).filter((x) => x.d <= 30).sort((a, b) => a.d - b.d)[0];
  if (g && farsk(s) && Math.abs(g.x.senaste.cm - nu.cm) >= 3) ut.push({ typ: "granne", vikt: Math.min(1, Math.abs(g.x.senaste.cm - nu.cm) / 15), text: `medan ${g.x.namn}, ${tal(Math.round(g.d))} km bort, mätte ${cm(g.x.senaste.cm)}` });
  if (JULTID && s.stat?.vitJul && s.stat.vitJul.ar >= 10) {
    const v = s.stat.vitJul.andel;
    ut.push({ typ: v >= 50 ? "julVit" : "julGron", vikt: Math.abs(v - 50) / 60, text: `inför en jul som har varit vit ${v} procent av åren i stationens serie` });
  }
  // Vinterns snö i serien: senaste morgonen med snö och hur många morgnar i vinter som varit vita (bara obrutna serier).
  if (forstaKand(s) && s.sasong?.matdagar >= 20) {
    const v = s.serie.filter(([d]) => d >= `${+UPPDATERAD.slice(5, 7) >= 8 ? UPPDATERAD.slice(0, 4) : +UPPDATERAD.slice(0, 4) - 1}-08-01`);
    const senast = [...v].reverse().find(([, c]) => c >= 1);
    if (nu.cm < 1 && senast) ut.push({ typ: "senastSno", vikt: 0.35, text: `senast låg det snö ${datumText(senast[0], true)}, ${cm(senast[1])}` });
    const vita = v.filter(([, c]) => c >= 1).length;
    if (vita > 0 && vita < v.length) ut.push({ typ: "vitaMorgnar", vikt: 0.25, text: `${tal(vita)} av vinterns ${tal(v.length)} morgnar sedan augusti har haft snö` });
  }
  if (n && n.andelSno >= 1 && !ut.some((x) => x.typ === "somNormalt")) ut.push({ typ: "andelNu", vikt: 0.1, text: `under ${halvText(HALV_NU)} brukar marken vara vit ${n.andelSno} procent av dagarna` });
  return ut.filter((x) => Number.isFinite(x.vikt));
}

// Tilldelning: sidorna i ordning efter hur starkt deras bästa jämförelse sticker ut; varje sida får den starkaste
// kombinationen (läge + två jämförelser) vars form ännu inte används på TAK sidor. Samma data ger alltid samma utfall.
const UTFALL = new Map();
{
  const forms = new Map(), typAnv = new Map();
  const LANGA = new Set(["somNormaltSallan", "somNormaltOfta", "somNormaltHalv", "andelNu", "maxHittills", "ingenSno", "julVit", "julGron", "forstaNormal"]);
  const kand = PLATSER.map((p) => ({ p, l: lage(p), j: jamforelser(p).sort((a, b) => b.vikt - a.vikt || (a.typ < b.typ ? -1 : 1)) }));
  kand.sort((a, b) => (b.j[0]?.vikt ?? 0) - (a.j[0]?.vikt ?? 0) || (a.p.slug < b.p.slug ? -1 : 1));
  for (const { p, l, j } of kand) {
    const par = [];
    for (let i = 0; i < j.length; i++) for (let k = i + 1; k < j.length; k++) par.push([j[i], j[k]]);
    par.sort((a, b) => b[0].vikt + b[1].vikt - (a[0].vikt + a[1].vikt));
    const alternativ = [...par, ...j.map((x) => [x]), []];
    const form = (val) => [l.id, p.orter[0].namn !== p.s.namn ? "km" : "", p.orter.length > 1 ? "och" : "", ...val.map((x) => x.typ)].join("|");
    // Långa bisatser (samma ord på varje sida) får dessutom stå på högst TAK sidor var, oavsett kombination.
    const ledig = (v) => (forms.get(form(v)) ?? 0) < TAK && v.every((x) => !LANGA.has(x.typ) || (typAnv.get(x.typ) ?? 0) < TAK);
    const val = alternativ.find(ledig) ?? alternativ.at(-1);
    forms.set(form(val), (forms.get(form(val)) ?? 0) + 1);
    for (const x of val) if (LANGA.has(x.typ)) typAnv.set(x.typ, (typAnv.get(x.typ) ?? 0) + 1);
    // Blir det bara läget kvar och den formen redan är använd TAK gånger, används en annan formulering av läget.
    let lt = l.text;
    if (!val.length && (forms.get(form(val)) ?? 0) > TAK && l.alt) for (const [i, a] of l.alt.entries()) { const f = `${form(val)}|alt${i}`; if ((forms.get(f) ?? 0) < TAK) { forms.set(f, (forms.get(f) ?? 0) + 1); lt = a; break; } }
    const text = `${lt}${val[0] ? ` – ${val[0].text}` : ""}${val[1] ? `; ${val[1].text}` : ""}.`;
    UTFALL.set(p.slug, text.charAt(0).toUpperCase() + text.slice(1));
  }
}

export const ingressFor = (p) => UTFALL.get(p.slug);

// ---------------------------------------------------------------- länssidorna
// Samma princip: läget i länet i morse plus de två jämförelser som sticker ut mest, och varje meningsform på högst en
// länssida (en av 21 = under 5 %; färre går inte).
const LAN_MED_AKT = LAN.filter((l) => l.stationer.some((s) => s.aktuell));
const medianAv = (a) => { if (!a.length) return null; const x = [...a].sort((p, q) => p - q); const h = x.length >> 1; return x.length % 2 ? x[h] : (x[h - 1] + x[h]) / 2; };
const andelLan = (l) => { const a = l.stationer.filter(farsk); return a.length ? a.filter((s) => s.senaste.cm >= 1).length / a.length : null; };
const RIKET_ANDEL = RIKET_CM.length ? RIKET_CM.filter((x) => x >= 1).length / RIKET_CM.length : 0;

function lanLage(l) {
  const a = l.stationer.filter(farsk).sort((x, y) => y.senaste.cm - x.senaste.cm || x.namn.localeCompare(y.namn, "sv"));
  const d = datumText(UPPDATERAD, true);
  if (!a.length) return { id: "ingen", text: `Snödjupet i ${l.namn} mäts vid ${st(l.stationer.filter((s) => s.aktuell).length, "station", "stationer")} som inte har rapporterat ${d}` };
  const sno = a.filter((s) => s.senaste.cm >= 1);
  if (!sno.length) return { id: "bar", text: `Snödjupet i ${l.namn} var 0 cm vid alla ${tal(a.length)} stationer som mätte kl 06 den ${d}` };
  if (sno.length === a.length && a.length >= 2) return { id: "alla", text: `Snödjupet i ${l.namn} var minst ${cm(a.at(-1).senaste.cm)} vid alla ${tal(a.length)} stationer som mätte kl 06 den ${d}, mest vid ${a[0].namn} med ${cm(a[0].senaste.cm)}` };
  return { id: "delvis", text: `Snödjupet i ${l.namn} var störst vid ${a[0].namn} med ${cm(a[0].senaste.cm)} när SMHI mätte kl 06 den ${d}, och ${tal(sno.length)} av ${tal(a.length)} stationer hade snö` };
}
function lanJamf(l) {
  const a = l.stationer.filter(farsk), ut = [];
  if (!a.length) return ut;
  const andel = andelLan(l);
  const jl = jamfor(andel, { riket: LAN_MED_AKT.map(andelLan).filter((x) => x != null) });
  if (andel > 0 && andel < 1) ut.push({ typ: "andel", vikt: jl.vikt, text: `${Math.round(andel * 100)} procent av länets stationer mot ${Math.round(RIKET_ANDEL * 100)} procent i hela landet` });
  const av = a.map(avvikelse).filter((x) => x != null);
  if (av.length >= 2) {
    const m = Math.round(medianAv(av)), over = av.filter((x) => x >= 1).length, under = av.filter((x) => x <= -1).length;
    if (m >= 1) ut.push({ typ: "overNormal", vikt: Math.min(1.2, m / 10), text: `medianstationen låg ${cm(m)} över det normala för ${halvText(HALV_NU)}` });
    else if (m <= -1) ut.push({ typ: "underNormal", vikt: Math.min(1.2, -m / 10), text: `medianstationen låg ${cm(-m)} under det normala för ${halvText(HALV_NU)}` });
    if (over && under) ut.push({ typ: "blandat", vikt: Math.min(over, under) / av.length + 0.1, text: `${tal(over)} stationer låg över sitt normala snödjup och ${tal(under)} under` });
    else if (over === av.length && av.length >= 3) ut.push({ typ: "allaOver", vikt: 0.9, text: `samtliga ${tal(av.length)} stationer med normalvärden hade mer snö än normalt` });
    else if (under === av.length && av.length >= 3) ut.push({ typ: "allaUnder", vikt: 0.9, text: `samtliga ${tal(av.length)} stationer med normalvärden hade mindre snö än normalt` });
  }
  const vk = a.map((s) => ({ s, f: vardeFore(s, 7) })).filter((x) => x.f != null).map((x) => ({ ...x, d: x.s.senaste.cm - x.f })).sort((x, y) => y.d - x.d || x.s.namn.localeCompare(y.s.namn, "sv"));
  if (vk[0]?.d >= 3) ut.push({ typ: "okning", vikt: Math.min(1.1, vk[0].d / 15), text: `störst ökning på en vecka hade ${vk[0].s.namn}, plus ${cm(vk[0].d)}` });
  if (vk.at(-1)?.d <= -3) ut.push({ typ: "minskning", vikt: Math.min(1.1, -vk.at(-1).d / 15), text: `störst minskning på en vecka hade ${vk.at(-1).s.namn}, minus ${cm(-vk.at(-1).d)}` });
  const ak = a.filter(forstaKand), haft = ak.filter((s) => s.sasong.forstaSno).length;
  if (ak.length && haft < ak.length) ut.push({ typ: "forstaSno", vikt: 0.3 + (1 - haft / ak.length) * 0.6, text: `${tal(haft)} av ${tal(ak.length)} stationer${ak.length < a.length ? " med obrutna mätningar sedan hösten" : ""} har haft vinterns första snö` });
  else if (ak.length) ut.push({ typ: "forstaAlla", vikt: 0.4, text: `alla ${tal(ak.length)} stationer${ak.length < a.length ? " med obrutna mätningar sedan hösten" : ""} har redan haft vinterns första snö` });
  const tidig = a.filter((s) => s.sasong?.forstaSno && s.stat?.forstaSnodag != null).map((s) => ({ s, d: s.stat.forstaSnodag - sasongsdag(s.sasong.forstaSno) })).sort((x, y) => y.d - x.d)[0];
  if (tidig && tidig.d >= 10) ut.push({ typ: "tidigast", vikt: Math.min(1, tidig.d / 40), text: `${tidig.s.namn} fick sin första snö ${st(Math.round(tidig.d), "dag", "dagar")} tidigare än normalt` });
  const normalt = a.filter((s) => (normalNu(s)?.andelSno ?? 0) >= 50).length;
  ut.push({ typ: "normaltSno", vikt: 0.15, text: `${tal(normalt)} av dem brukar ha snö mer än varannan dag under ${halvText(HALV_NU)}` });
  const m = vitJulLan(l.namn);
  if (JULTID && m != null) { ut.push({ typ: "jul", vikt: Math.abs(m - 50) / 60, text: `inför en jul som har varit vit ${m} procent av åren vid länets medianstation` }); }
  return ut.filter((x) => Number.isFinite(x.vikt));
}
const LAN_UT = new Map();
{
  const forms = new Map();
  const kand = LAN_MED_AKT.map((l) => ({ l, g: lanLage(l), j: lanJamf(l).sort((a, b) => b.vikt - a.vikt || (a.typ < b.typ ? -1 : 1)) }))
    .sort((a, b) => (b.j[0]?.vikt ?? 0) - (a.j[0]?.vikt ?? 0) || (a.l.slug < b.l.slug ? -1 : 1));
  for (const { l, g, j } of kand) {
    const par = [];
    for (let i = 0; i < j.length; i++) for (let k = i + 1; k < j.length; k++) par.push([j[i], j[k]]);
    par.sort((a, b) => b[0].vikt + b[1].vikt - (a[0].vikt + a[1].vikt));
    const alt = [...par, ...j.map((x) => [x]), []];
    const form = (v) => [g.id, ...v.map((x) => x.typ)].join("|");
    const v = alt.find((x) => !forms.has(form(x))) ?? alt.at(-1);
    forms.set(form(v), 1);
    LAN_UT.set(l.slug, `${g.text}${v[0] ? ` – ${v[0].text}` : ""}${v[1] ? `; ${v[1].text}` : ""}.`);
  }
}
export const lanIngressFor = (l) => LAN_UT.get(l.slug);
