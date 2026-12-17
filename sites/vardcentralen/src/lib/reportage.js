// Löptext med egen röst för kommun- och länssidorna (ombyggnaden 2026-12-17).
//
// Texten skrivs ur kommunens egna nyckeltal (lib/nyckeltal.js) och säger bara det som går att belägga i datan.
// Varje mening är en kandidat med en vikt (hur mycket uppgiften sticker ut mot länet och riket). Ordvalet följer
// datan: "dubbelt så många", "näst flest i länet", "drygt två mil" väljs efter värdet, inte slumpvis, och det ger
// naturligt olika meningar på olika sidor.
//
// Sajttäckande tak: en mening räknas som samma typ när den är lika efter normaliseringen i scripts/seo/sidsparr.mjs
// (egennamn → X, siffror → #). Varje sådan meningsform får stå på högst TAK sidor; de sidor där den väger mest får
// den. Allt är deterministiskt (sortering på vikt och slug), så att bygget blir detsamma varje gång.
//
// Inga medicinska råd: texten beskriver var vården finns och hur tillgänglig den är. Vad man ska göra vid sjukdom
// hänvisas till 1177 och 112 i guiderna.
import { KAT } from "../site.js";
import { kommunMatt, lanMatt, riketMatt, MATT, platsILan, fmt, lanOrdning } from "./nyckeltal.js";
import { kommunExtra, info, NPE_PERIOD } from "./kommun.js";
import { tatorterIKommun } from "./lage.js";
import { oppetHelg, harOppettider, DAGAR, tolkaIntervall, veckoSammanfattning, rakna } from "@natverk/core/katalog.js";

// Högst så här många sidor per meningsform (cirka 2 % av sajtens drygt 400 indexerbara sidor).
export const TAK = 12; // ombyggnaden 2026-12-17: under 3 % av 416 sidor (12,5)

const VERSAL = /^[A-ZÅÄÖÉÜ]/;
export const normalMening = (s) => s.split(/\s+/).map((w, i) => (i > 0 && VERSAL.test(w) ? "X" : w)).join(" ")
  .toLowerCase().replace(/\d+([.,:]\d+)*/g, "#").replace(/x( x)+/g, "x").replace(/[^\p{L}#x ]/gu, "").replace(/\s+/g, " ").trim();

// ---- Ordval ur datan ----
const MANAD = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];
const manad = (ym) => { const [a, m] = String(ym).split("-"); return `${MANAD[+m - 1]} ${a}`; };
const tal = (x, d = 0) => fmt(x, d);
const ord = ["noll", "en", "två", "tre", "fyra", "fem", "sex", "sju", "åtta", "nio", "tio", "elva", "tolv"];
const antalOrd = (n) => (n <= 12 ? ord[n] : tal(n));
const ungefar = (x) => { const r = Math.round(x / 10) * 10; return x < r - 2 ? `knappt ${tal(r)}` : x > r + 2 ? `drygt ${tal(r)}` : `omkring ${tal(r)}`; };
const avrundaInv = (x) => (x >= 10000 ? Math.round(x / 500) * 500 : x >= 2000 ? Math.round(x / 100) * 100 : Math.round(x / 10) * 10);
const km = (x) => (x < 1 ? `${Math.round(x * 10) * 100} meter` : x < 10 ? `${tal(x, 1)} kilometer` : `${tal(x)} kilometer`);
function avstandOrd(x) {
  // Granskningen 2026-12-17: intervallen säger nu det avståndet faktiskt är ("tre mil eller mer" gällde även 26 km).
  if (x < 2) return "bara ett par kilometer bort";
  if (x < 10) return "inom en mil";
  if (x < 15) return "drygt en mil bort";
  if (x < 25) return "ett par mil bort";
  if (x < 35) return "omkring tre mil bort";
  if (x < 45) return "omkring fyra mil bort";
  if (x < 70) return "fem till sju mil bort";
  if (x < 100) return "sju till tio mil bort";
  return "mer än tio mil bort";
}
/** Jämförelse av två kvoter i ord. */
function kvotOrd(a, b, fler = "fler", farre = "färre") {
  if (a == null || b == null || !b) return null;
  const r = a / b;
  if (r >= 2) return `mer än dubbelt så många`;
  if (r >= 1.5) return `ungefär hälften ${fler}`;
  if (r >= 1.15) return fler;
  if (r > 0.87) return "ungefär lika många";
  if (r > 0.67) return farre;
  if (r > 0.5) return `en tredjedel ${farre} eller mer`;
  return "hälften så många eller färre";
}
const somAn = (o) => (/lika|dubbelt|hälften så/.test(o) ? "som" : "än");
function andelOrd(a, b) {
  const d = a - b;
  if (d >= 25) return "betydligt högre än";
  if (d >= 8) return "högre än";
  if (d > -8) return "i nivå med";
  if (d > -25) return "lägre än";
  return "betydligt lägre än";
}
function rangOrd(p, flest = "flest", farst = "färst") {
  if (!p || p.av < 4) return null;
  if (p.plats === 1) return `${flest} i länet`;
  if (p.plats === 2) return `näst ${flest} i länet`;
  if (p.plats === 3 && p.av >= 8) return `tredje ${flest} i länet`;
  if (p.plats === p.av) return `${farst} i länet`;
  if (p.plats === p.av - 1) return `näst ${farst} i länet`;
  return null;
}
const DAGNAMN = { mon: "måndagar", tue: "tisdagar", wed: "onsdagar", thu: "torsdagar", fri: "fredagar", sat: "lördagar", sun: "söndagar" };
const klText = (m) => { const h = Math.floor(m / 60), mm = m % 60; return mm ? `${h}.${String(mm).padStart(2, "0")}` : `${h}`; };
const kortNamn = (e) => e.namn.replace(/,.*$/, "");
const iv = (e, d) => tolkaIntervall(e.oppettider?.[d]) ?? [];
const lanKort = (k) => KAT.lan.find((l) => l.slug === k.lanSlug);
const mittText = (M, k) => (M.mitt?.typ === "tatort" && M.mitt.namn ? M.mitt.namn : k.namn);

// ---- Kandidater för en kommun ----
// add(avsnitt, vikt, ...formuleringar): flera sanna formuleringar av samma uppgift. Fördelningen i valAlla() ger varje
// sida den formulering som används minst, så att ingen meningsform hamnar över taket.
const Stor = (s) => s[0].toUpperCase() + s.slice(1);
function kandidater(k) {
  const M = kommunMatt(k);
  const lan = lanKort(k);
  const L = lanMatt(lan);
  const R = riketMatt();
  const n = M.n;
  const K = k.namn;
  const Ln = lan.namn, Lk = lan.kortnamn;
  const ut = [];
  const add = (avsnitt, vikt, ...texter) => { const v = texter.filter(Boolean); if (v.length && Number.isFinite(vikt) && vikt >= 0.05) ut.push({ avsnitt, vikt, varianter: v }); };
  const mitt = mittText(M, k);
  const vc = n === 1 ? "vårdcentralen" : "vårdcentralerna";

  // ---- Tillgången ----
  const pT = platsILan(k, MATT[0]);
  if (M.per10k != null && L.per10k) {
    const r = M.per10k / L.per10k;
    const rang = rangOrd(pT);
    const o = kvotOrd(M.per10k, L.per10k);
    const x = tal(M.per10k, 1), y = tal(L.per10k, 1), z = tal(R.per10k, 1);
    const vikt = Math.min(1.5, Math.abs(Math.log(r)) * 2 + (rang ? 0.5 : 0));
    if (rang) add("tillgang", vikt + 0.2,
      `Räknat per invånare har ${K} ${rang}: ${x} vårdcentraler per 10 000 invånare, mot ${y} i ${Lk} och ${z} i hela landet.`,
      `Bland kommunerna i ${Lk} har ${K} ${rang.replace(" i länet", "")} vårdcentraler per invånare, ${x} per 10 000.`,
      `${x} vårdcentraler per 10 000 invånare gör ${K} till kommunen med ${rang.replace(" i länet", "")} mottagningar per invånare i länet; snittet där är ${y}.`,
      `Sett till folkmängden ligger ${K} ${rang}, med ${x} mottagningar per 10 000 invånare mot länets ${y}.`);
    else if (o) add("tillgang", vikt,
      `Med ${x} vårdcentraler per 10 000 invånare har ${K} ${o} mottagningar per invånare ${somAn(o)} snittet i ${Ln}, där siffran är ${y}.`,
      `Per 10 000 invånare finns ${x} vårdcentraler i ${K}, ${o} ${somAn(o)} i länet (${y}) och i riket (${z}).`.replace(` ${somAn(o)} i länet (${y}) och i riket (${z})`, ` ${somAn(o)} i länet, där talet är ${y}`),
      `Tätheten är ${x} vårdcentraler per 10 000 invånare; för ${Lk} som helhet är den ${y} och för landet ${z}.`,
      `Kommunen har ${x} mottagningar per 10 000 invånare, alltså ${o} per invånare ${somAn(o)} genomsnittet för ${Lk}.`);
    const per = M.folk / n;
    if (n === 1) add("tillgang", 0.6 + (M.folk > 15000 ? 0.4 : 0),
      `Hela kommunens ${tal(avrundaInv(M.folk))} invånare delar på en enda vårdcentral${M.folk > 15000 ? ", vilket är ovanligt många för en mottagning" : ""}.`,
      `En vårdcentral ska räcka till ${tal(avrundaInv(M.folk))} invånare${M.folk < 5000 ? ", ett litet upptagningsområde" : ""}.`,
      `Alla ${tal(avrundaInv(M.folk))} som bor i ${K} har samma vårdcentral i kommunen att lista sig på, om de inte väljer en i grannkommunen.`,
      `${K} har ${tal(avrundaInv(M.folk))} invånare och en vårdcentral.`,
      `Med en mottagning på ${tal(avrundaInv(M.folk))} invånare finns inget val inom kommungränsen.`,
      `Upptagningsområdet är hela kommunen, ${tal(avrundaInv(M.folk))} personer.`);
    else add("tillgang", 0.3 + Math.min(0.6, Math.abs(r - 1)),
      `Varje mottagning har i genomsnitt ${ungefar(avrundaInv(per))} invånare att ta emot${r < 0.8 ? ", alltså fler än i länet som helhet" : r > 1.25 ? ", färre än i länet som helhet" : ""}.`,
      `Delar man folkmängden lika blir det ${ungefar(avrundaInv(per))} invånare per vårdcentral.`,
      `Fördelat på ${antalOrd(n)} mottagningar blir det ${ungefar(avrundaInv(per))} invånare på var och en.`,
      `Om alla listade sig i kommunen skulle varje vårdcentral få ${ungefar(avrundaInv(per))} patienter.`);
  }
  const givare = rakna(k.enheter, (e) => e.extra?.vardgivare || e.kedja).filter(([g]) => g);
  if (n >= 2 && M.privat === n) add("tillgang", 0.9,
    `${n === 2 ? "Båda" : `Alla ${antalOrd(n)}`} vårdcentraler drivs av privata vårdgivare inom vårdvalet; regionen har ingen egen mottagning i kommunen.`,
    `Regionen har ingen egen vårdcentral här: alla ${antalOrd(n)} drivs privat med avtal i vårdvalet.`,
    `Alla ${antalOrd(n)} mottagningar är privata, men vården är offentligt finansierad och kostar samma patientavgift som hos regionen.`);
  else if (n >= 2 && M.region === n) add("tillgang", 0.9,
    `Regionen driver alla ${antalOrd(n)} vårdcentraler själv, och ingen privat vårdgivare har en mottagning i kommunen.`,
    `Privata alternativ saknas: ${n === 2 ? "båda" : `alla ${antalOrd(n)}`} mottagningarna drivs av regionen.`,
    `Varje vårdcentral i kommunen drivs av regionen; någon privat vårdgivare finns inte här.`);
  else if (n === 1) add("tillgang", 0.5,
    M.privat === 1 ? `Kommunens enda vårdcentral drivs av ${givare[0]?.[0] ?? "en privat vårdgivare"}, som är privat och har avtal med regionen.` : `Den enda vårdcentralen i kommunen drivs av regionen.`,
    M.privat === 1 ? `Mottagningen drivs privat, av ${givare[0]?.[0] ?? "en privat vårdgivare"}, inom regionens vårdval.` : `Regionen är huvudman för kommunens enda mottagning.`,
    M.privat === 1 ? `Vårdcentralen i ${K} är privat och drivs av ${givare[0]?.[0] ?? "en privat vårdgivare"}.` : `Vårdcentralen i ${K} är regionens egen.`,
    M.privat === 1 ? `Huvudman är en privat vårdgivare, ${givare[0]?.[0] ?? "enligt 1177"}.` : `Det är regionen som driver vårdcentralen i ${K}.`,
    M.privat === 1 ? `${K} har ingen regiondriven vårdcentral; den enda är privat.` : `${K} saknar privat vårdcentral.`);
  else if (M.privatAndel != null && L.privatAndel != null) {
    const o = andelOrd(M.privatAndel, L.privatAndel);
    add("tillgang", Math.min(1.2, Math.abs(M.privatAndel - L.privatAndel) / 25),
      `Andelen privat drivna mottagningar är ${tal(M.privatAndel)} procent, ${o} i ${Lk} (${tal(L.privatAndel)} procent).`,
      `${Stor(antalOrd(M.privat))} av ${antalOrd(n)} vårdcentraler drivs privat och ${antalOrd(M.region)} av regionen, en andel privata som är ${o} länets.`,
      `Fördelningen mellan regionen och de privata är ${antalOrd(M.region)} mot ${antalOrd(M.privat)}; i länet drivs ${tal(L.privatAndel)} procent privat.`);
  }
  if (givare[0] && givare[0][1] >= 2 && givare[0][1] / n >= 0.4 && n >= 3) add("tillgang", 0.5 + givare[0][1] / n / 2,
    `Störst i kommunen är ${givare[0][0]} med ${antalOrd(givare[0][1])} av ${antalOrd(n)} mottagningar.`,
    `${givare[0][0]} har ${antalOrd(givare[0][1])} av kommunens ${antalOrd(n)} vårdcentraler och är därmed den största vårdgivaren.`,
    `Ingen vårdgivare har fler mottagningar här än ${givare[0][0]}, som driver ${antalOrd(givare[0][1])}.`);
  if (M.a65PerVc && R.a65PerVc) {
    const r = M.a65PerVc / R.a65PerVc;
    const x = tal(avrundaInv(M.a65PerVc)), y = tal(avrundaInv(R.a65PerVc));
    if (r >= 1.3) add("tillgang", Math.min(1.1, Math.log(r) * 2),
      `De äldre blir många per mottagning: ${x} invånare som fyllt 65 på varje vårdcentral, mot ${y} i riket.`,
      `Räknat på invånare över 65 år har varje vårdcentral ${x} att ta hand om, fler än rikets ${y}.`,
      `Varje vårdcentral har ${x} invånare över 65 år, mot ${y} i landet.`,
      `${x} personer som fyllt 65 går på varje mottagning, betydligt fler än rikssnittet ${y}.`,
      `Många äldre per vårdcentral: ${x}, att jämföra med ${y} i hela landet.`);
    else if (r <= 0.7) add("tillgang", Math.min(1.1, -Math.log(r) * 2),
      `På varje vårdcentral går det ${x} invånare som fyllt 65, färre än rikets ${y}.`,
      `Antalet äldre per mottagning är lågt: ${x} personer över 65 år per vårdcentral, mot ${y} i landet.`);
  }
  // Största tätorten och tätorter utan egen vårdcentral (SCB 2025).
  const tat = tatorterIKommun(k).filter((r) => !r.annan);
  const utan = tat.find((r) => r.antal === 0 && r.t.folk >= 700 && r.nara?.km != null);
  if (utan) add("tillgang", 0.4 + Math.min(0.8, utan.t.folk / 6000),
    `${utan.t.namn}, med ${tal(avrundaInv(utan.t.folk))} invånare, har ingen egen vårdcentral; närmaste är ${kortNamn(utan.nara.e)}, ${km(utan.nara.km)} bort.`,
    `Den största tätorten utan vårdcentral är ${utan.t.namn} (${tal(avrundaInv(utan.t.folk))} invånare), där det är ${km(utan.nara.km)} fågelvägen till ${kortNamn(utan.nara.e)}.`,
    `Den som bor i ${utan.t.namn} får åka till ${kortNamn(utan.nara.e)}, ${km(utan.nara.km)} bort, eftersom tätortens ${tal(avrundaInv(utan.t.folk))} invånare saknar egen mottagning.`);
  if (n >= 3 && tat[0] && tat[0].antal >= 2 && tat[0].antal < n) add("tillgang", 0.3 + Math.abs(tat[0].antal / n - 0.5) / 2,
    `${Stor(antalOrd(tat[0].antal))} av de ${antalOrd(n)} mottagningarna ligger i ${tat[0].t.namn}, kommunens största tätort.`,
    `I ${tat[0].t.namn} finns ${antalOrd(tat[0].antal)} vårdcentraler; resten ligger i mindre orter.`);

  // ---- Tiderna ----
  const tider = k.enheter.filter(harOppettider);
  const helgE = tider.filter((e) => oppetHelg(e, "sat") === true || oppetHelg(e, "sun") === true);
  if (tider.length) {
    // Granskningen 2026-12-17: närmaste helgöppna nämns bara inom sex mil; längre bort säger avståndet inget användbart.
    if (helgE.length === 0 && M.helgNara && M.helgNara.km > 60) add("tider", 0.6,
      `Ingen vårdcentral i ${K} har helgöppet enligt 1177, och ingen annan inom sex mil heller.`,
      `Helgöppet saknas både i ${K} och inom sex mil från ${mitt}.`,
      `På helgen finns ingen öppen vårdcentral i ${K} eller inom sex mil; då gäller ${M.jour[0] ? "jouren" : "1177"}.`,
      `Inom sex mil från ${mitt} har ingen vårdcentral helgtider enligt 1177.`);
    else if (helgE.length === 0 && M.helgNara) {
      const h = M.helgNara, ao = avstandOrd(h.km);
      add("tider", 0.5 + Math.min(0.6, h.km / 80),
        `Ingen av kommunens vårdcentraler har öppet på helgen, och närmaste som har det är ${kortNamn(h.e)} i ${h.e.kommun}, ${ao} från ${mitt}.`,
        `På lördagar och söndagar är ${vc} i ${K} ${n === 1 ? "stängd" : "stängda"}; ${kortNamn(h.e)} i ${h.e.kommun}, ${km(h.km)} bort, är närmaste med helgöppet.`,
        `Helgöppet får man söka utanför kommunen, och närmast är ${kortNamn(h.e)} i ${h.e.kommun}, ${ao}.`,
        `Vill man träffa en vårdcentral på helgen är ${kortNamn(h.e)} närmast, i ${h.e.kommun} och ${km(h.km)} fågelvägen från ${mitt}.`,
        `Inga helgtider finns i kommunen enligt 1177, men ${kortNamn(h.e)} i ${h.e.kommun} har det, ${ao}.`,
        `Närmaste helgöppna vårdcentral från ${mitt} ligger i ${h.e.kommun}: ${kortNamn(h.e)}, ${km(h.km)} bort.`,
        `${Stor(km(h.km))} är det till närmaste helgöppna mottagning, ${kortNamn(h.e)} i ${h.e.kommun}.`,
        `Helgtider saknas i ${K}; ${kortNamn(h.e)} (${h.e.kommun}) är närmast med öppet lördag eller söndag.`,
        `Lördag och söndag får man åka till ${h.e.kommun}, där ${kortNamn(h.e)} har öppet, ${km(h.km)} fågelvägen.`);
    } else if (helgE.length === 1) {
      const e = helgE[0];
      const dagar = ["sat", "sun"].filter((d) => oppetHelg(e, d) === true);
      const v = dagar.map((d) => `${d === "sat" ? "lördag" : "söndag"} ${String(e.oppettider[d]).replace(/:00/g, "").replace(/-/g, "–")}`).join(" och ");
      add("tider", 1.0,
        `Helgöppet finns bara hos ${kortNamn(e)}: ${v}.`,
        `En enda mottagning har helgtider, ${kortNamn(e)}, med öppet ${v}.`,
        `Behöver man en vårdcentral på helgen är det ${kortNamn(e)} som gäller, ${v}.`);
    } else if (helgE.length >= 2) {
      const lor = helgE.filter((e) => oppetHelg(e, "sat") === true).length, son = helgE.filter((e) => oppetHelg(e, "sun") === true).length;
      add("tider", 1.2,
        `Helgen är ovanligt väl täckt: ${antalOrd(lor)} vårdcentraler har öppet på lördagar och ${antalOrd(son)} på söndagar, medan bara ${tal(R.helgAndel, 0)} procent av landets vårdcentraler har någon helgtid.`,
        `${Stor(antalOrd(helgE.length))} mottagningar har helgtider, ${antalOrd(lor)} på lördagar och ${antalOrd(son)} på söndagar.`,
        `Här finns helgöppna vårdcentraler, något som bara ${tal(R.helgAndel, 0)} procent av mottagningarna i landet har.`);
    }
    const sen = tider.map((e) => { let best = null; for (const d of DAGAR.slice(0, 5)) for (const [, b] of iv(e, d)) if (!best || b > best.b) best = { b, dagar: [d] }; else if (b === best.b) best.dagar.push(d); return { e, ...best }; }).filter((x) => x.b).sort((a, b) => b.b - a.b);
    if (sen[0]) {
      const s = sen[0];
      const dagText = s.dagar.length === 5 ? "alla vardagar" : s.dagar.length === 1 ? DAGNAMN[s.dagar[0]] : `${s.dagar.slice(0, -1).map((d) => DAGNAMN[d]).join(", ")} och ${DAGNAMN[s.dagar.at(-1)]}`;
      const kvall = tider.filter((e) => DAGAR.slice(0, 5).some((d) => iv(e, d).some(([, b]) => b > 18 * 60)));
      const kl = klText(s.b), nm = kortNamn(s.e);
      if (s.b > 18 * 60 && kvall.length >= 2) add("tider", 0.8 + kvall.length / n / 2,
        `${Stor(antalOrd(kvall.length))} av ${antalOrd(tider.length)} mottagningar har öppet efter klockan 18 minst en vardag; längst håller ${nm} öppet, till ${kl} på ${dagText}.`,
        `Kvällstider är vanligare än i de flesta kommuner: ${antalOrd(kvall.length)} vårdcentraler har öppet efter 18, och ${nm} stänger först ${kl} på ${dagText}.`,
        `Senast på kvällen har ${nm} öppet, till ${kl} på ${dagText}, och ytterligare ${antalOrd(kvall.length - 1)} har öppet efter klockan 18.`);
      else if (s.b > 18 * 60) add("tider", 0.9,
        `Den som behöver komma efter jobbet kan gå till ${nm}, som har öppet till ${kl} på ${dagText}.`,
        `Kvällsöppet finns hos ${nm}: till klockan ${kl} på ${dagText}.`,
        `Bara ${nm} har öppet efter klockan 18, närmare bestämt till ${kl} på ${dagText}.`);
      // Granskningen 2026-12-17: en enda mottagning eller flera som stänger samtidigt får egna formuleringar.
      const lika = sen.filter((x) => x.b === s.b).length;
      if (s.b <= 18 * 60 && tider.length === 1) add("tider", 0.6,
        `Kvällsöppet saknas: ${nm} stänger klockan ${kl} på ${dagText}.`,
        `${nm} har öppet till ${kl} på ${dagText}, och någon kvällsmottagning finns inte i kommunen.`,
        `Efter klockan ${kl} på ${dagText} är ${nm} stängd.`,
        `Senast man kan komma till ${nm} en vardag är före ${kl} (${dagText}).`);
      else if (s.b <= 18 * 60 && lika >= 2) add("tider", 0.6,
        `${lika === tider.length ? (lika === 2 ? "Båda mottagningarna" : `Alla ${antalOrd(lika)} mottagningarna`) : `${Stor(antalOrd(lika))} av ${antalOrd(tider.length)} mottagningar`} stänger senast klockan ${kl}, och ingen har öppet längre.`,
        `Ingen vårdcentral i ${K} har öppet efter ${kl}; ${antalOrd(lika)} stänger just då.`,
        `Klockan ${kl} stänger ${lika === tider.length ? (lika === 2 ? "båda mottagningarna" : `alla ${antalOrd(lika)} mottagningarna`) : `${antalOrd(lika)} av mottagningarna`} i ${K}, och då är alla stängda.`,
        `Senaste stängningstid i ${K} är ${kl}, och den delar ${antalOrd(lika)} mottagningar.`);
      else if (s.b <= 17 * 60) add("tider", 0.7,
        `Kvällsöppet saknas helt: senast stänger ${nm}, klockan ${kl} på ${dagText}.`,
        `Ingen mottagning har öppet efter fem på eftermiddagen; ${nm} stänger senast, ${kl} på ${dagText}.`,
        `Efter klockan ${kl} på ${dagText} är alla stängda, och då är det ${nm} som har hållit öppet längst.`,
        `Den sena tiden i kommunen är ${kl}, då ${nm} stänger på ${dagText}.`,
        `Senaste stängningstid i ${K} är ${kl}, hos ${nm} på ${dagText}.`,
        `${nm} har öppet längst, till ${kl} på ${dagText}; kvällsmottagning finns inte.`,
        `Ingen kvällsöppen vårdcentral finns i ${K}, och ${nm} stänger sist, klockan ${kl}.`,
        `Klockan ${kl} stänger ${nm}, som är den som har öppet längst i ${K} (${dagText}).`);
      else if (lika === 1) add("tider", 0.25,
        `Senast en vardag stänger ${nm}, klockan ${kl} på ${dagText}.`,
        `Längst öppet en vardag har ${nm}, till ${kl} på ${dagText}.`,
        `Klockan ${kl} på ${dagText} stänger ${nm}, och det är kommunens senaste tid.`,
        `Ingen har öppet efter klockan 18, men ${nm} håller öppet till ${kl} på ${dagText}.`);
    }
    const tidig = tider.map((e) => { let a = null; for (const d of DAGAR.slice(0, 5)) for (const [x] of iv(e, d)) if (a == null || x < a) a = x; return { e, a }; }).filter((x) => x.a != null).sort((a, b) => a.a - b.a)[0];
    if (tidig && tidig.a <= 7 * 60 + 30) add("tider", 0.35 + (7.5 * 60 - tidig.a) / 120,
      `Tidigast på morgonen öppnar ${kortNamn(tidig.e)}, redan klockan ${klText(tidig.a)}.`,
      `${kortNamn(tidig.e)} öppnar först av alla, klockan ${klText(tidig.a)}.`,
      `Morgonpigga kan ringa eller gå till ${kortNamn(tidig.e)} från klockan ${klText(tidig.a)}.`);
  }
  if (M.dropinAndel != null && L.dropinAndel != null && n >= 2) {
    const d = M.dropinAndel - L.dropinAndel;
    if (Math.abs(d) >= 20) add("tider", 0.4 + Math.abs(d) / 60,
      `Drop-in till läkare eller sjuksköterska har ${tal(M.dropinAndel)} procent av mottagningarna, mot ${tal(L.dropinAndel)} procent i ${Lk}.`,
      `${d > 0 ? "Drop-in är vanligt" : "Drop-in är ovanligt"} här: ${tal(M.dropinAndel)} procent av vårdcentralerna tar emot utan tidsbokning, länet ${tal(L.dropinAndel)} procent.`);
  }

  // ---- Avstånden ----
  const A = M.avst;
  if (A && L.avst) {
    if (A.o10 >= 15) add("avstand", 1.0 + Math.min(0.5, A.o10 / 100),
      `Avstånden är långa: ${tal(A.o10, 0)} procent av invånarna har mer än en mil fågelvägen till närmaste vårdcentral, och för dem som bor längst bort är det ${tal(A.max)} kilometer.`,
      `Mer än en mil till vårdcentralen har ${tal(A.o10, 0)} procent av kommunens invånare, och den längsta sträckan är ${tal(A.max)} kilometer.`,
      `Glesbygden syns i siffrorna: ${tal(A.o10, 0)} procent bor över en mil från närmaste mottagning, mot ${tal(L.avst.o10, 1)} procent i länet.`,
      `Var ${A.o10 >= 50 ? "annan" : A.o10 >= 30 ? "tredje" : A.o10 >= 22 ? "fjärde" : "femte eller sjätte"} invånare har över en mil till vårdcentralen (${tal(A.o10, 0)} procent).`,
      `Längsta avståndet till en vårdcentral är ${tal(A.max)} kilometer, och ${tal(A.o10, 0)} procent har längre än en mil.`,
      `${tal(A.o10, 0)} procent av invånarna har mer än tio kilometer till vårdcentralen, mot ${tal(L.avst.o10, 1)} procent i länet.`);
    else if (A.o10 >= 5) add("avstand", 0.6 + Math.abs(A.o10 - L.avst.o10) / 30,
      `${tal(A.o10, 1)} procent av invånarna bor mer än en mil från en vårdcentral; i ${Lk} är andelen ${tal(L.avst.o10, 1)} procent.`,
      `En mindre del av befolkningen, ${tal(A.o10, 1)} procent, har längre än en mil till närmaste mottagning.`,
      `Hälften har högst ${km(A.med)} till vårdcentralen, men ${tal(A.o10, 1)} procent har mer än en mil.`);
    else if (A.p90 <= 4) add("avstand", 0.5 + (4 - A.p90) / 8,
      `Nästan alla bor nära: hälften har högst ${km(A.med)} till en vårdcentral och nio av tio högst ${km(A.p90)}.`,
      `Avstånden är korta, nio av tio invånare har högst ${km(A.p90)} fågelvägen till närmaste mottagning.`,
      `Ingen behöver resa långt: medianavståndet till en vårdcentral är ${km(A.med)}.`);
    else add("avstand", 0.2,
      `Nio av tio invånare har högst ${km(A.p90)} fågelvägen till närmaste vårdcentral, och den längsta sträckan i kommunen är ${km(A.max)}.`,
      `Hälften av invånarna bor högst ${km(A.med)} från en vårdcentral; för nio av tio är det högst ${km(A.p90)}.`,
      `Längst till vårdcentralen har den som bor ${km(A.max)} bort, medan medianen ligger på ${km(A.med)}.`);
  }
  const J = M.jour[0];
  if (M.jourIKommun > 0 && J) add("avstand", 0.6,
    `Jourmottagning finns i kommunen enligt 1177: ${M.jour.find((j) => j.km < 15)?.namn ?? J.namn}.`,
    `När vårdcentralen har stängt finns jour i kommunen, hos ${M.jour.find((j) => j.km < 15)?.namn ?? J.namn}.`);
  else if (J) {
    const pJ = platsILan(k, MATT.find((m) => m.id === "jour"));
    const lang = pJ && pJ.plats <= 2 && pJ.av >= 5;
    const ao = avstandOrd(J.km);
    add("avstand", 0.4 + Math.min(1, J.km / 60) + (lang ? 0.3 : 0),
      `Närmaste jourmottagning eller närakut i 1177:s register är ${J.namn}, ${ao} från ${mitt}${lang ? ", en av de längsta sträckorna i länet" : ""}.`,
      `Kvällar och helger är ${J.namn} närmast, ${km(J.km)} fågelvägen från ${mitt}.`,
      `Jour finns inte i kommunen; ${J.namn} ligger ${ao}.`,
      `Utanför vårdcentralens tider gäller ${J.namn}, ${ao} räknat från ${mitt}.`,
      `Från ${mitt} är det ${km(J.km)} till närmaste jour eller närakut, ${J.namn}.`);
  }
  if (M.akut) {
    const ao = avstandOrd(M.akut.km);
    // Sjukhusakuten klart närmare än jouren (Gotland, Kiruna m.fl.): uppgiften väger tungt så att den alltid kommer med.
    add("avstand", 0.2 + Math.min(1, M.akut.km / 80) + (M.jour[0] && M.akut.km + 5 < M.jour[0].km ? 1.5 : 0),
      `Till akutmottagningen på sjukhus, ${M.akut.namn}, är det ${km(M.akut.km)} fågelvägen.`,
      `Närmaste sjukhusakut är ${M.akut.namn}, ${ao}.`,
      `Akutsjukhuset som ligger närmast är ${M.akut.namn}, ${km(M.akut.km)} bort.`,
      `Vid livshotande tillstånd gäller 112, och närmaste akutmottagning är ${M.akut.namn}, ${ao}.`);
  }

  // ---- Barn och unga ----
  if (M.barn) {
    if (M.bvc === 0) add("barn", 0.8,
      `1177:s register har ingen barnavårdscentral med besöksadress i ${K}, så barnfamiljerna går till BVC i en grannkommun.`,
      `Någon barnavårdscentral med adress i kommunen finns inte i 1177:s register.`);
    else if (M.bvcPer1000Barn != null && L.bvcPer1000Barn) {
      const r = M.bvcPer1000Barn / L.bvcPer1000Barn;
      const o = kvotOrd(M.bvcPer1000Barn, L.bvcPer1000Barn);
      const b = antalOrd(M.bvc), bb = M.bvc === 1 ? "barnavårdscentral" : "barnavårdscentraler", barn = tal(avrundaInv(M.barn));
      add("barn", 0.3 + Math.min(1, Math.abs(Math.log(r)) * 1.5),
        `${K} har ${b} ${bb} för ${barn} barn under sex år, ${o} per barn ${somAn(o)} i länet.`,
        `För kommunens ${barn} barn under sex år finns ${b} ${bb} i 1177:s register.`,
        `Barnhälsovården har ${b} ${M.bvc === 1 ? "mottagning" : "mottagningar"} i kommunen, en på var ${ungefar(avrundaInv(M.barn / M.bvc))} barn i förskoleåldern.`,
        `Räknat per barn under sex år finns ${o} barnavårdscentraler ${somAn(o)} i länet: ${b} för ${barn} barn.`);
    }
  }
  if (M.umo === 0 && M.umoNara) add("barn", 0.4 + Math.min(0.8, M.umoNara.km / 50),
    `Någon egen ungdomsmottagning har kommunen inte i 1177:s register; närmaste är ${M.umoNara.namn}, ${avstandOrd(M.umoNara.km)}.`,
    `Unga får vända sig till ${M.umoNara.namn}, ${km(M.umoNara.km)} bort, eftersom kommunen saknar egen ungdomsmottagning.`,
    `Ungdomsmottagning saknas i kommunen, och den närmaste, ${M.umoNara.namn}, ligger ${avstandOrd(M.umoNara.km)}.`);
  else if (M.umo >= 2) add("barn", 0.5,
    `Unga har ${antalOrd(M.umo)} ungdomsmottagningar att välja mellan i kommunen.`,
    `Det finns ${antalOrd(M.umo)} ungdomsmottagningar i kommunen.`);
  else if (M.umo === 1 && n >= 1) add("barn", 0.2, `Kommunen har en ungdomsmottagning, ${narvardNamn(k, "umo")}.`, `För unga finns ${narvardNamn(k, "umo")}.`, `Ungdomsmottagningen i ${K} heter ${narvardNamn(k, "umo")}.`, `Unga i ${K} kan gå till ${narvardNamn(k, "umo")}.`, `${narvardNamn(k, "umo")} är kommunens ungdomsmottagning.`);
  if (M.mvc === 0) add("barn", 0.6,
    `Barnmorskemottagning saknas i kommunen enligt 1177, så gravida går till en mottagning i en annan kommun.`,
    `1177 visar ingen barnmorskemottagning i kommunen.`);
  else if (M.mvc >= 3) add("barn", 0.35,
    `För gravida och för preventivmedel finns ${antalOrd(M.mvc)} barnmorskemottagningar i kommunen.`,
    `${Stor(antalOrd(M.mvc))} barnmorskemottagningar finns i kommunen.`);
  else if (M.mvc >= 1) add("barn", 0.2, `Barnmorskemottagning finns: ${narvardNamn(k, "mvc")}.`, `Gravida kan gå till ${narvardNamn(k, "mvc")}.`, `I ${K} finns ${narvardNamn(k, "mvc")} för gravida och preventivmedel.`, `Mödrahälsovården sköts av ${narvardNamn(k, "mvc")}.`, `${narvardNamn(k, "mvc")} tar emot gravida i ${K}.`);

  // ---- Väntan och betyg ----
  // Ombyggnaden 2026-12-17: patientenkäten per mottagning (Vårdbetyg, CC BY 4.0) och andelen äldre (SCB 2024).
  const npeE = k.enheter.map((e) => ({ e, x: info(e).npe })).filter((r) => r.x && r.x.till != null && r.x.svar >= 30).sort((a, b) => b.x.till - a.x.till);
  if (npeE.length >= 2 && npeE[0].x.till - npeE.at(-1).x.till >= 5) add("vantan", 0.45 + Math.min(0.6, (npeE[0].x.till - npeE.at(-1).x.till) / 30),
    `I patientenkäten ${NPE_PERIOD} får ${kortNamn(npeE[0].e)} ${tal(npeE[0].x.till, 1)} av 100 för tillgänglighet och ${kortNamn(npeE.at(-1).e)} ${tal(npeE.at(-1).x.till, 1)}.`,
    `Skillnaden mellan mottagningarna är tydlig i enkäten: ${tal(npeE[0].x.till, 1)} för ${kortNamn(npeE[0].e)} mot ${tal(npeE.at(-1).x.till, 1)} för ${kortNamn(npeE.at(-1).e)}.`,
    `Högst betyg för tillgänglighet har ${kortNamn(npeE[0].e)} (${tal(npeE[0].x.till, 1)}), lägst ${kortNamn(npeE.at(-1).e)} (${tal(npeE.at(-1).x.till, 1)}).`);
  else if (npeE.length === 1 && L.till != null) add("vantan", 0.3,
    `${kortNamn(npeE[0].e)} fick ${tal(npeE[0].x.till, 1)} av 100 för tillgänglighet i patientenkäten ${NPE_PERIOD}, från ${npeE[0].x.svar} svar.`,
    `${npeE[0].x.svar} patienter svarade på enkäten om ${kortNamn(npeE[0].e)}, som fick ${tal(npeE[0].x.till, 1)} för tillgänglighet.`,
    `Tillgängligheten hos ${kortNamn(npeE[0].e)} får ${tal(npeE[0].x.till, 1)} av 100 i Nationell patientenkät ${NPE_PERIOD}.`);
  if (M.a65 && M.folk && L.a65 && L.folk) {
    const a = (100 * M.a65) / M.folk, b = (100 * L.a65) / L.folk;
    if (Math.abs(a - b) >= 3) add("tillgang", 0.3 + Math.min(0.5, Math.abs(a - b) / 20),
      `${tal(a)} procent av invånarna är 65 år eller äldre, mot ${tal(b)} procent i länet.`,
      `Befolkningen är ${a > b ? "äldre" : "yngre"} än i länet: ${tal(a)} procent har fyllt 65 (länet ${tal(b)}).`,
      `Andelen invånare över 65 år är ${tal(a)} procent, ${a > b ? "högre" : "lägre"} än länets ${tal(b)}.`,
      `${a > b ? "Fler" : "Färre"} äldre än i länet: ${tal(a)} procent är minst 65 år, mot ${tal(b)}.`,
      `I ${K} har ${tal(a)} procent fyllt 65, i länet ${tal(b)} procent.`,
      `Var ${a >= 30 ? "tredje" : a >= 23 ? "fjärde" : a >= 18 ? "femte" : "sjätte eller sjunde"} invånare är 65 år eller äldre (${tal(a)} procent; länet ${tal(b)}).`,
      `SCB:s siffror för 2024 visar ${tal(a)} procent invånare över 65 år, ${a > b ? "över" : "under"} länets ${tal(b)}.`);
  }
  if (M.vt && L.vt) {
    const d = M.vt.v - L.vt.v;
    const o = andelOrd(M.vt.v, L.vt.v).replace("betydligt ", "klart ");
    add("vantan", 0.4 + Math.min(1, Math.abs(d) / 10),
      `I ${manad(M.vt.man)} fick ${tal(M.vt.v)} procent av patienterna en medicinsk bedömning inom tre dagar, ${o} länets ${tal(L.vt.v)} procent.`,
      `Inom tre dagar fick ${tal(M.vt.v)} procent en medicinsk bedömning under ${manad(M.vt.man)}, att jämföra med ${tal(L.vt.v)} procent i länet.`,
      `Väntetiden mäts som andelen som bedöms inom tre dagar, och i ${manad(M.vt.man)} var den ${tal(M.vt.v)} procent här.`,
      `${tal(M.vt.v)} procent fick bedömning inom tre dagar i ${manad(M.vt.man)}, länet ${tal(L.vt.v)} procent.`,
      `Vårdgarantins tre dagar till bedömning klarades för ${tal(M.vt.v)} procent i ${manad(M.vt.man)}, ${o} länets ${tal(L.vt.v)}.`,
      `Senaste mätningen, ${manad(M.vt.man)}: ${tal(M.vt.v)} procent bedömda inom tre dagar (länet ${tal(L.vt.v)}).`);
    ut.at(-1).id = "vt";
    // Granskningen 2026-12-17: förändringsmeningen står bara direkt efter huvudmeningen (ordna), aldrig ensam.
    if (M.vt.forr != null && Math.abs(M.vt.v - M.vt.forr) >= 4) {
      add("vantan", 0.3,
        `Andelen har ${M.vt.v > M.vt.forr ? "ökat" : "minskat"} från ${tal(M.vt.forr)} procent i ${manad(M.vt.forrMan)}.`,
        `Ett år tidigare, i ${manad(M.vt.forrMan)}, var andelen ${tal(M.vt.forr)} procent.`,
        `Samma månad året innan låg den på ${tal(M.vt.forr)} procent.`,
        `${M.vt.v > M.vt.forr ? "Uppgången" : "Nedgången"} är ${tal(Math.abs(M.vt.v - M.vt.forr))} procentenheter jämfört med ${manad(M.vt.forrMan)}.`);
      ut.at(-1).foljer = "vt";
    }
  }
  if (M.till != null && M.nNpe >= 1 && R.till) {
    const d = M.till - R.till;
    if (Math.abs(d) >= 4) add("vantan", 0.4 + Math.min(1, Math.abs(d) / 12),
      `Patienterna ger ${vc} ${tal(M.till, 1)} av 100 för tillgänglighet i Nationell patientenkät, ${d > 0 ? "över" : "under"} rikets ${tal(R.till, 1)}.`,
      `I Nationell patientenkät får ${vc} ${tal(M.till, 1)} av 100 för tillgänglighet; rikets snitt är ${tal(R.till, 1)}.`);
  }
  return ut;
}
const narvardNamn = (k, typ) => { const l = kommunExtra(k)[typ] ?? []; return l[0]?.namn ?? "enligt 1177"; };

// ---- Kandidater för ett län ----
// Ombyggnaden 2026-12-17: varje uppgift har flera formuleringar, så att taket (TAK) inte stryker den på de flesta
// av de 21 länssidorna.
function lanKandidater(lan) {
  const L = lanMatt(lan), R = riketMatt();
  const ut = [];
  const add = (avsnitt, vikt, ...texter) => { const v = texter.filter(Boolean); if (v.length) ut.push({ avsnitt, vikt, varianter: v }); };
  const kom = KAT.kommuner.filter((k) => k.lanSlug === lan.slug).map((k) => ({ k, M: kommunMatt(k) }));
  const o = kvotOrd(L.per10k, R.per10k);
  if (o) add("tillgang", 1,
    `${lan.namn} har ${tal(L.per10k, 1)} vårdcentraler per 10 000 invånare, ${o} ${somAn(o)} riket med ${tal(R.per10k, 1)}.`,
    `Räknat per 10 000 invånare har länet ${tal(L.per10k, 1)} vårdcentraler; riket har ${tal(R.per10k, 1)}.`,
    `Med ${tal(L.per10k, 1)} vårdcentraler på 10 000 invånare har ${lan.kortnamn} ${o} ${somAn(o)} landet i snitt.`);
  const sort = kom.filter((x) => x.M.per10k).sort((a, b) => b.M.per10k - a.M.per10k);
  if (sort.length >= 3) add("tillgang", 0.9,
    `Skillnaden inom länet är stor: ${sort[0].k.namn} har ${tal(sort[0].M.per10k, 1)} per 10 000 invånare och ${sort.at(-1).k.namn} ${tal(sort.at(-1).M.per10k, 1)}.`,
    `Tätast med vårdcentraler är det i ${sort[0].k.namn} (${tal(sort[0].M.per10k, 1)} per 10 000) och glesast i ${sort.at(-1).k.namn} (${tal(sort.at(-1).M.per10k, 1)}).`,
    `Mellan kommunerna varierar tätheten från ${tal(sort.at(-1).M.per10k, 1)} i ${sort.at(-1).k.namn} till ${tal(sort[0].M.per10k, 1)} i ${sort[0].k.namn}.`);
  add("tillgang", 0.8,
    `Privata vårdgivare driver ${tal(L.privatAndel)} procent av mottagningarna, ${andelOrd(L.privatAndel, R.privatAndel)} riket där andelen är ${tal(R.privatAndel)} procent.`,
    `Andelen privata vårdcentraler är ${tal(L.privatAndel)} procent, mot ${tal(R.privatAndel)} procent i landet.`,
    `Av länets mottagningar är ${tal(L.privatAndel)} procent privata; rikssnittet ligger på ${tal(R.privatAndel)}.`);
  const medHelg = kom.filter((x) => x.M.helg > 0);
  const utanHelg = kom.filter((x) => x.M.helg === 0 && x.M.nTider).length;
  if (utanHelg === kom.length) add("tider", 0.8,
    `Ingen kommun i länet har en vårdcentral med helgöppet enligt 1177.`,
    `Helgöppna vårdcentraler saknas i hela länet, enligt tiderna hos 1177.`,
    `På lördagar och söndagar har ingen vårdcentral i länet ordinarie öppettider.`);
  else add("tider", 0.8,
    `I ${antalOrd(kom.length - utanHelg)} av länets ${antalOrd(kom.length)} kommuner finns minst en vårdcentral med öppet på lördag eller söndag.`,
    `Helgöppet finns i ${medHelg.length <= 3 ? medHelg.map((x) => x.k.namn).join(", ").replace(/, ([^,]*)$/, " och $1") : `${antalOrd(medHelg.length)} kommuner`}.`,
    `${Stor(antalOrd(L.helg))} av länets vårdcentraler har öppet någon helgdag, ${tal(L.helgAndel)} procent mot ${tal(R.helgAndel)} i riket.`);
  if (L.kvall != null && L.nTider) add("tider", 0.6,
    L.kvall > 0 && `Efter klockan 18 har ${antalOrd(L.kvall)} av länets vårdcentraler öppet minst en vardag.`,
    `Kvällsöppet efter 18 erbjuder ${tal(L.kvallAndel)} procent av mottagningarna i länet, mot ${tal(R.kvallAndel)} procent i riket.`,
    L.kvall > 0 ? `${Stor(antalOrd(L.kvall))} ${L.kvall === 1 ? "mottagning" : "mottagningar"} i ${lan.kortnamn} håller öppet efter 18 någon vardag.` : `Ingen vårdcentral i ${lan.kortnamn} har öppet efter 18 enligt 1177.`);
  const utanUmo = kom.filter((x) => x.M.umo === 0).map((x) => x.k.namn);
  if (utanUmo.length) add("barn", 0.7,
    utanUmo.length === 1 ? `Bara ${utanUmo[0]} saknar egen ungdomsmottagning i 1177:s register.` : `${Stor(antalOrd(utanUmo.length))} av kommunerna saknar egen ungdomsmottagning i 1177:s register.`,
    utanUmo.length <= 3 ? `Ungdomsmottagning saknas enligt 1177 i ${utanUmo.join(", ").replace(/, ([^,]*)$/, " och $1")}.` : `I ${antalOrd(utanUmo.length)} kommuner finns ingen ungdomsmottagning hos 1177.`,
    `${utanUmo.length === 1 ? "En kommun" : `${Stor(antalOrd(utanUmo.length))} kommuner`} av ${antalOrd(kom.length)} har ingen egen ungdomsmottagning registrerad.`);
  if (L.bvcPer1000Barn != null && R.bvcPer1000Barn != null) add("barn", 0.5,
    `Länet har ${tal(L.bvc)} barnavårdscentraler, ${tal(L.bvcPer1000Barn, 1)} per 1 000 barn under sex år, mot ${tal(R.bvcPer1000Barn, 1)} i riket.`,
    `Räknat per 1 000 barn upp till fem år finns ${tal(L.bvcPer1000Barn, 1)} BVC i länet; i landet ${tal(R.bvcPer1000Barn, 1)}.`,
    `${tal(L.bvc)} BVC i 1177:s register ger ${tal(L.bvcPer1000Barn, 1)} per 1 000 småbarn, att jämföra med ${tal(R.bvcPer1000Barn, 1)} för hela landet.`);
  // Kommuner där sjukhusakuten ligger klart närmare än jour/närakut (Gotland, Kiruna m.fl.) räknas inte.
  const langst = kom.filter((x) => x.M.jourKm != null && !x.M.jourIKommun && !(x.M.akut && x.M.akut.km + 5 < x.M.jourKm)).sort((a, b) => b.M.jourKm - a.M.jourKm)[0];
  if (langst) add("avstand", 0.9,
    `Längst till jour eller närakut har ${langst.k.namn}: ${km(langst.M.jourKm)} fågelvägen från ${mittText(langst.M, langst.k)}.`,
    `Från ${mittText(langst.M, langst.k)} i ${langst.k.namn} är det ${km(langst.M.jourKm)} till närmaste jour eller närakut, längst i länet.`,
    `${langst.k.namn} ligger längst från jouren: ${km(langst.M.jourKm)} fågelvägen.`);
  if (L.avst && R.avst) add("avstand", 0.7,
    `I länet har ${tal(L.avst.o10, 1)} procent av invånarna mer än en mil till närmaste vårdcentral, mot ${tal(R.avst.o10, 1)} procent i hela landet.`,
    `Mer än tio kilometer till vårdcentralen har ${tal(L.avst.o10, 1)} procent av länets invånare; i riket ${tal(R.avst.o10, 1)} procent.`,
    `Var ${L.avst.o10 >= 1 ? `${Math.max(2, Math.round(100 / L.avst.o10))}:e` : "hundrade"} invånare i länet har över en mil till vårdcentralen (${tal(L.avst.o10, 1)} procent).`);
  if (L.vt && R.vt) add("vantan", 0.8,
    `I ${manad(L.vt.man)} fick ${tal(L.vt.v)} procent av patienterna i länet en medicinsk bedömning inom tre dagar; riksgenomsnittet var ${tal(R.vt.v)} procent.`,
    `Inom tre dagar bedömdes ${tal(L.vt.v)} procent av patienterna i länet under ${manad(L.vt.man)}, mot ${tal(R.vt.v)} procent i landet.`,
    `Vårdgarantins tre dagar till medicinsk bedömning klarades för ${tal(L.vt.v)} procent i ${manad(L.vt.man)} (riket ${tal(R.vt.v)}).`);
  return ut;
}

// ---- En rad per kommun på länssidan ----
// Ombyggnaden 2026-12-17: för varje kommun det eller de två mått där den ligger längst från mitten av länet, med
// formuleringar efter mått och riktning. En form får stå på högst TAK_RAD länssidor (mall räknas per sida).
const TAK_RAD = 10;
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
function radKandidater(k, M, m, med, riket = false) {
  const K = k.namn, v = M[m.f], hi = v > med, n = M.n;
  // Län med en eller två kommuner jämförs med riket i stället för med mitten av länet.
  const mitten = riket ? "riket" : "mitten av länet", deFlesta = riket ? "i landet i snitt" : "i de flesta kommuner i länet", iLanet = riket ? "i landet" : "i länet";
  const vcOrd = n === 1 ? "vårdcentral" : "vårdcentraler";
  const inv = M.per10k ? avrundaInv(10000 / M.per10k) : null;
  switch (m.id) {
    case "tathet": return hi
      ? [`${K} har ${tal(v, 1)} vårdcentraler per 10 000 invånare, mer än ${mitten} (${tal(med, 1)}).`, `Räknat per invånare ligger ${K} högt i länet med ${tal(v, 1)} vårdcentraler per 10 000.`, inv && `I ${K} går det ${tal(inv)} invånare på varje vårdcentral, färre än ${deFlesta}.`]
      : [`${K} har ${tal(v, 1)} vårdcentraler per 10 000 invånare, under ${mitten} (${tal(med, 1)}).`, inv && `I ${K} går det ${tal(inv)} invånare på varje vårdcentral, fler än ${deFlesta}.`, `Glesare mellan vårdcentralerna än ${deFlesta}: ${K} har ${antalOrd(n)} ${vcOrd} på ${tal(M.folk ?? 0)} invånare.`];
    case "privat": return hi
      ? [`${tal(v)} procent av vårdcentralerna i ${K} är privata.`, `I ${K} driver privata vårdgivare ${M.privat === n ? (n === 2 ? "båda" : `alla ${antalOrd(n)}`) + " mottagningarna" : `${antalOrd(M.privat)} av ${antalOrd(n)} mottagningar`}.`, `${K} har en högre andel privata vårdcentraler än ${mitten}, ${tal(v)} procent.`]
      : M.privat === 0 ? (n === 1 ? [`Den enda vårdcentralen i ${K} drivs av regionen.`, `I ${K} är vårdcentralen regionens egen.`] : [`Alla ${antalOrd(n)} vårdcentraler i ${K} drivs av regionen.`, `${K} har inga privata vårdcentraler, bara regionens ${antalOrd(n)}.`, `Regionen driver ${n === 2 ? "båda" : `alla ${antalOrd(n)}`} mottagningarna i ${K}.`])
      : [`Regionen driver ${antalOrd(M.region)} av ${antalOrd(n)} vårdcentraler i ${K}.`, `Privata vårdgivare står för ${tal(v)} procent av mottagningarna i ${K}.`, `I ${K} är ${antalOrd(M.region)} av ${antalOrd(n)} vårdcentraler regiondrivna.`];
    case "helg": return hi && M.helg > 0
      ? [`${K} har ${antalOrd(M.helg)} ${M.helg === 1 ? "vårdcentral" : "vårdcentraler"} med helgöppet.`, `I ${K} går det att besöka vårdcentralen även på helgen, på ${M.helg === 1 ? "ett ställe" : `${antalOrd(M.helg)} ställen`}.`, `Helgöppet finns i ${K}: ${antalOrd(M.helg)} av ${antalOrd(M.nTider)} mottagningar.`]
      : M.helg === 0 && M.nTider ? [`Ingen vårdcentral i ${K} har helgöppet enligt 1177.`, `${K} saknar helgöppna vårdcentraler.`, `På helgen är ${n === 1 ? "vårdcentralen" : "alla vårdcentraler"} i ${K} ${n === 1 ? "stängd" : "stängda"}.`] : null;
    case "kvall": return hi && M.kvall > 0
      ? [`${K} har ${M.kvall === 1 ? "en mottagning" : `${antalOrd(M.kvall)} mottagningar`} som håller öppet efter klockan 18 någon vardag.`, `Kvällsöppet finns hos ${antalOrd(M.kvall)} av vårdcentralerna i ${K}.`, `I ${K} går det att komma till vårdcentralen efter 18 på ${M.kvall === 1 ? "ett ställe" : `${antalOrd(M.kvall)} ställen`}.`]
      : M.kvall === 0 && M.nTider ? [`Ingen vårdcentral i ${K} har öppet efter 18 enligt 1177.`, `${K} saknar kvällsöppna vårdcentraler.`, `Efter klockan 18 är vårdcentralerna i ${K} stängda alla vardagar.`] : null;
    case "bvc": return M.bvc === 0
      ? [`1177 visar ingen egen BVC i ${K}.`, `${K} saknar BVC i 1177:s register.`, `Barnavården i ${K} står inte som egen BVC hos 1177.`]
      : hi ? [`${K} har ${antalOrd(M.bvc)} BVC, ${tal(v, 1)} per 1 000 barn under sex år.`, `För småbarnsfamiljer finns ${antalOrd(M.bvc)} barnavårdscentraler i ${K}.`, `Räknat per barn under sex år har ${K} gott om BVC, ${tal(v, 1)} per 1 000.`]
      : [`${K} har ${antalOrd(M.bvc)} BVC på ${tal(M.barn ?? 0)} barn under sex år.`, `Per 1 000 småbarn har ${K} ${tal(v, 1)} BVC, färre än ${mitten}.`, `Barnavårdscentralerna i ${K} är ${antalOrd(M.bvc)} till antalet, ${tal(v, 1)} per 1 000 barn.`];
    case "avst": return hi
      ? [`${tal(v, 1)} procent av invånarna i ${K} har mer än en mil till vårdcentralen.`, `I ${K} bor ${tal(v, 1)} procent längre än tio kilometer från närmaste vårdcentral.`, `Längre till vården än ${deFlesta}: i ${K} har ${tal(v, 1)} procent över en mil.`]
      : [v < 1 ? `Nästan alla i ${K} har mindre än en mil till vårdcentralen.` : `I ${K} har ${tal(v, 1)} procent över en mil till närmaste vårdcentral.`, `${K} har kortare avstånd än ${deFlesta}: ${tal(v, 1)} procent bor mer än tio kilometer bort.`, `Färre än ${deFlesta} har över en mil till vårdcentralen i ${K}: ${tal(v, 1)} procent.`];
    case "vantetid": return hi
      ? [`I ${K} fick ${tal(v)} procent bedömning inom tre dagar.`, `Kortare väntan än ${deFlesta}: i ${K} bedöms ${tal(v)} procent inom tre dagar.`, `${K} ligger högt ${iLanet} för bedömning inom tre dagar, ${tal(v)} procent.`]
      : [`I ${K} fick ${tal(v)} procent bedömning inom tre dagar, under ${mitten}.`, `${K} har längre väntan än ${riket ? "riket" : "de flesta i länet"}: ${tal(v)} procent bedöms inom tre dagar.`, `Bedömning inom tre dagar fick ${tal(v)} procent i ${K}.`];
    case "jour": { const j = M.jour?.[0]; if (!j) return null;
      if (M.akut && M.akut.km + 5 < v) return [`Jour eller närakut i 1177:s register ligger ${km(v)} från ${K}, men sjukhusakuten ${M.akut.namn} finns ${km(M.akut.km)} bort.`, `För ${K} är ${M.akut.namn} närmast vid akuta besvär (${km(M.akut.km)}); närmaste jourmottagning ligger ${km(v)} bort.`, `${K} har sjukhusakut inom ${km(M.akut.km)}, ${M.akut.namn}, medan jourmottagningen är ${km(v)} bort.`];
      return M.jourIKommun ? [`${K} har egen jourmottagning eller närakut, ${j.namn}.`, `I ${K} finns ${j.namn} för kvällar och helger.`, `Jouren ligger i kommunen för ${K}: ${j.namn}.`]
        : hi ? [`Från ${K} är det ${km(v)} till närmaste jour eller närakut, ${j.namn}.`, `Närmaste jour för ${K} är ${j.namn}, ${km(v)} bort.`, `${K} har ${km(v)} fågelvägen till jouren.`]
        : [`Närmaste jour för ${K}, ${j.namn}, ligger ${km(v)} bort.`, `Till ${j.namn} är det ${km(v)} från ${K}.`, `${K} har jouren inom ${km(v)}.`]; }
    default: return null;
  }
}
let _rader;
function allaRader() {
  if (_rader) return _rader;
  const sidor = new Map(); // form -> antal länssidor
  _rader = new Map();
  for (const lan of KAT.lan) {
    const kom = KAT.kommuner.filter((k) => k.lanSlug === lan.slug);
    const fa = kom.length <= 2; // Gotland m.fl.: fler rader per kommun när länet har få kommuner
    const RM = riketMatt();
    const meds = new Map(MATT.map((m) => [m.id, fa ? (m.id === "jour" ? median(KAT.kommuner.map((x) => kommunMatt(x).jourKm).filter((x) => x != null)) : RM[m.f]) : median(lanOrdning(lan.slug, m).map((r) => r.v))]));
    const anvant = new Set(); const ut = [];
    for (const k of kom) {
      const M = kommunMatt(k);
      const val = MATT.map((m) => { const o = lanOrdning(lan.slug, m); const i = o.findIndex((r) => r.k === k);
        return i < 0 ? null : { m, avvik: o.length > 1 ? Math.abs(i / (o.length - 1) - 0.5) * 2 : 1 }; })
        .filter(Boolean).sort((a, b) => b.avvik - a.avvik);
      const valda = [];
      for (const { m } of val) {
        if (valda.length >= (fa ? 8 : kom.length <= 6 ? 4 : kom.length <= 10 ? 3 : 2)) break;
        const v = (radKandidater(k, M, m, meds.get(m.id), fa) ?? []).filter(Boolean).map((t) => ({ t, f: normalMening(`x ${t}`) })) // formen räknas med namnet först som X (så som bytestestet ser den)
          .filter((x) => !anvant.has(x.f) && (sidor.get(x.f) ?? 0) < TAK_RAD).sort((a, b) => (sidor.get(a.f) ?? 0) - (sidor.get(b.f) ?? 0))[0];
        if (!v) continue;
        anvant.add(v.f); valda.push(v.t);
      }
      if (valda.length) ut.push({ k, text: valda.join(" ") });
    }
    for (const f of anvant) sidor.set(f, (sidor.get(f) ?? 0) + 1);
    _rader.set(lan.slug, ut);
  }
  return _rader;
}
const paO = (t) => t.replace(/\bi Gotland\b/g, "på Gotland").replace(/\bI Gotland\b/g, "På Gotland");
export const kommunRader = (lan) => (allaRader().get(lan.slug) ?? []).map((r) => ({ ...r, text: paO(r.text) }));

// ---- Taket över hela sajten ----
let _val;
function valAlla() {
  if (_val) return _val;
  const sidor = [
    ...KAT.kommuner.map((k) => ({ nyckel: `k:${k.slug}`, c: kandidater(k) })),
    ...KAT.lan.map((l) => ({ nyckel: `l:${l.slug}`, c: lanKandidater(l) })),
  ];
  // Girig fördelning: uppgifterna med störst vikt först; var och en får den formulering vars form används minst
  // (och inte nått taket). Får ingen formulering plats stryks uppgiften på den sidan.
  // Ombyggnaden 2026-12-17: rättvis fördelning. Sidorna turas om (den med minst text först) att ta sin viktigaste
  // återstående uppgift, så att små kommuner inte förlorar formuleringarna till de stora.
  const ko = new Map(sidor.map((s) => [s.nyckel, s.c.map((c) => ({ ...c, nyckel: s.nyckel })).sort((a, b) => b.vikt - a.vikt)]));
  const ordAv = (l) => l.reduce((n, x) => n + x.text.split(" ").length, 0);
  const alla = [];
  const antal = new Map();
  const valda = new Map(sidor.map((s) => [s.nyckel, []]));
  // Formuleringar som redan står på en annan sida i samma län väljs sist (grannsidor ska inte låta likadant).
  const lanAv = new Map([...KAT.kommuner.map((k) => [`k:${k.slug}`, k.lanSlug]), ...KAT.lan.map((l) => [`l:${l.slug}`, `lan`])]);
  const iLan = new Map();
  const valjEn = (c) => {
    const lf = iLan.get(lanAv.get(c.nyckel)) ?? iLan.set(lanAv.get(c.nyckel), new Set()).get(lanAv.get(c.nyckel));
    const val = c.varianter.map((t, i) => ({ t, f: normalMening(t), i })).map((x) => ({ ...x, n: antal.get(x.f) ?? 0, l: lf.has(normalMening(`x ${x.t}`)) ? 1 : 0 }))
      .filter((x) => x.n < TAK).sort((a, b) => a.l - b.l || a.n - b.n || a.i - b.i)[0];
    if (!val) return;
    lf.add(normalMening(`x ${val.t}`));
    antal.set(val.f, val.n + 1);
    valda.get(c.nyckel).push({ avsnitt: c.avsnitt, vikt: c.vikt, text: val.t, form: val.f, id: c.id, foljer: c.foljer });
  };
  for (;;) {
    const kvar = [...ko].filter(([, l]) => l.length);
    if (!kvar.length) break;
    kvar.sort(([a], [b]) => ordAv(valda.get(a)) - ordAv(valda.get(b)) || (a < b ? -1 : 1));
    for (const [, l] of kvar) valjEn(l.shift());
  }
  for (const c of alla) {
    const val = c.varianter.map((t, i) => ({ t, f: normalMening(t), i })).map((x) => ({ ...x, n: antal.get(x.f) ?? 0 }))
      .filter((x) => x.n < TAK).sort((a, b) => a.n - b.n || a.i - b.i)[0];
    if (!val) continue;
    antal.set(val.f, val.n + 1);
    valda.get(c.nyckel).push({ avsnitt: c.avsnitt, vikt: c.vikt, text: val.t, form: val.f, id: c.id, foljer: c.foljer });
  }
  _val = valda;
  return _val;
}

export const AVSNITT = {
  tillgang: "Tillgången",
  tider: "Tiderna",
  avstand: "Avstånden",
  barn: "Barn och unga",
  vantan: "Väntan och betyg",
};

/** Kommunens löptext: avsnitt i den ordning de sticker ut, med högst fyra meningar per avsnitt. */
export function reportage(k) {
  return ordna(valAlla().get(`k:${k.slug}`) ?? []);
}
export function lanReportage(lan) {
  return ordna(valAlla().get(`l:${lan.slug}`) ?? []);
}
function ordna(c) {
  const per = new Map();
  for (const x of c) (per.get(x.avsnitt) ?? per.set(x.avsnitt, []).get(x.avsnitt)).push(x);
  // En mening med foljer står direkt efter sin huvudmening och stryks om huvudmeningen saknas.
  const kedja = (l) => { const ut = []; for (const x of l) { if (x.foljer) continue; ut.push(x); const f = l.find((y) => y.foljer && y.foljer === x.id); if (f) ut.push(f); } return ut; };
  return [...per].map(([id, l]) => ({ id, rubrik: AVSNITT[id], meningar: kedja(l.sort((a, b) => b.vikt - a.vikt).slice(0, 5)), vikt: Math.max(...l.map((x) => x.vikt)) }))
    .sort((a, b) => b.vikt - a.vikt || (a.id < b.id ? -1 : 1))
    .map((a) => ({ ...a, meningar: a.meningar.map((m) => ({ ...m, text: paO(m.text) })) }));
}
/** För rapporten: hur många meningar som valdes bort av taket. */
export function takStatistik() {
  const v = valAlla();
  const valda = [...v.values()].reduce((s, l) => s + l.length, 0);
  return { valda, sidor: v.size };
}
export const _kandidater = (k) => kandidater(k); // för felsökning och rapporten
