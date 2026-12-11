// Ortssidornas avsnitt: ordning, rubrik och löptext styrs av vad som sticker ut för just den här stationen.
//  - Ordningen: varje avsnitt får en vikt ur @natverk/core/stickerut.js (jamfor mot länet och landet) eller ur
//    stationens egen serie; det som avviker mest kommer först (ordnaAvsnitt). Grannstationer och skidspår står sist.
//  - Rubriken väljs efter vinkeln (tidig snö, få snödagar, ofta vit jul …) och innehåller ofta ett månadsnamn eller
//    ett ord som följer datan, så att rubrikföljden skiljer sig mellan sidorna.
//  - Löptexten: 1–3 meningar per avsnitt ur stationens egen serie. Varje fakta har flera formuleringar; en
//    formulering (normaliserad som i scripts/seo/sidsparr.mjs: egennamn → X, siffror → #) får stå på högst TAK sidor
//    (3 % av ortssidorna). Tilldelningen sker över alla sidor på en gång, starkast först, och är deterministisk.
// Avsnitt utan innehåll för stationen (inga dagar med djup snö, ingen snö samma datum, inga spår) visas inte.
import { jamfor, ordnaAvsnitt } from "@natverk/core/stickerut.js";
import {
  PLATSER, STATIONER, MED_STAT, KOMMUNER, MANADER, UPPDATERAD, HALV_NU, normalNu, normalKalla, langSerie, vardeFore, forstaKand,
  sasongsdag, sasongsdagText, sasongText, datumText, cm, tal, st, km, iOrt, halvText, avstandKm, vitJulLan, dagens, lanAv,
} from "./site.js";

const TAK = Math.max(1, Math.floor(0.03 * PLATSER.length));
const MAX_PER_AVSNITT = 3;
const manad = (d) => MANADER[+d.slice(5, 7) - 1];
const median = (a) => { if (!a.length) return null; const x = [...a].sort((p, q) => p - q); const h = x.length >> 1; return x.length % 2 ? x[h] : (x[h - 1] + x[h]) / 2; };
const hash = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const VERSAL = /^[A-ZÅÄÖÉÜ]/;
/** Samma normalisering som sidsparr.mjs/kvalitet.mjs använder för meningsramar. */
export const normalForm = (m) => m.split(/\s+/).map((w, i) => (i > 0 && VERSAL.test(w) ? "X" : w)).join(" ")
  .toLowerCase().replace(/\d+([.,:]\d+)*/g, "#").replace(/x( x)+/g, "x").replace(/[^\p{L}#x ]/gu, "").replace(/\s+/g, " ").trim();
const stor = (t) => t.charAt(0).toUpperCase() + t.slice(1);
/** Temperatur med riktigt minustecken och en decimal: "−4,3 °C", "+0,8 °C". */
const grad = (v) => `${v < 0 ? "−" : v > 0 ? "+" : ""}${Math.abs(v).toLocaleString("sv-SE", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} °C`;

// Referensvärden för jamfor: alla stationer med lång serie, per län och i landet.
const LANGA = MED_STAT.filter(langSerie);
const refFor = (f) => {
  const riket = LANGA.map(f).filter((x) => x != null);
  const lan = new Map();
  for (const s of LANGA) { const v = f(s); if (v == null) continue; if (!lan.has(s.lan)) lan.set(s.lan, []); lan.get(s.lan).push(v); }
  return (s) => ({ riket, lan: lan.get(s.lan) ?? [] });
};
const MATT = {
  snodagar: refFor((s) => s.stat.snodagarPerSasong), forsta: refFor((s) => s.stat.forstaSnodag), d25: refFor((s) => s.stat.dagar25),
  jul: refFor((s) => s.stat.vitJul?.andel ?? null), rekord: refFor((s) => s.stat.rekord?.cm ?? null), hojd: refFor((s) => s.hojd),
  maxNormal: refFor((s) => s.stat.medianMaxCm), sista: refFor((s) => s.stat.sistaSnodag),
};
const vikt = (matt, v, s) => (v == null ? 0 : jamfor(v, MATT[matt](s))?.vikt ?? 0);
const lanMedian = (matt, s) => median(MATT[matt](s).lan);

/** Allt en ortssida behöver om sin normal: stationen själv eller närmaste långa serie (märkt). */
export function normalInfo(p) {
  const k = normalKalla(p.s);
  return k ? { s: k.s, stat: k.s.stat, egen: k.egen, km: k.km } : null;
}

// ---------------------------------------------------------------- fakta per avsnitt
// Varje fakta: { vikt, v: [formulering, formulering, …] }. Formuleringarna säger samma sak med olika ord.
function fakta(p) {
  const s = p.s, st0 = s.stat, nu = s.senaste, N = normalInfo(p), ns = N?.stat, io = iOrt(p.namn), ort = p.namn;
  const vid = N && !N.egen ? ` vid ${N.s.namn}` : "";
  const vintrar = st0?.sasonger ?? [];
  const F = { dag: [], hittills: [], normal: [], forsta: [], jamf: [], djup: [], vintrar: [], punkter: [], jul: [], rekord: [], arkiv: [], historik: [], temp: [], vinter: [], nbd: [], orter: [], grannar: [], spar: [] };
  const add = (sek, vikt, ...v) => { if (Number.isFinite(vikt) && v.length) F[sek].push({ vikt, v: v.filter(Boolean) }); };

  // --- senaste veckorna (serien) ---
  const sista21 = s.serie.slice(-21);
  if (sista21.length >= 7) {
    const mx = [...sista21].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? 1 : -1))[0];
    const vita = sista21.filter(([, v]) => v >= 1).length;
    const forst = sista21[0], senast = sista21.at(-1);
    if (mx[1] >= 1 && mx[0] !== senast[0]) add("dag", Math.min(1, (mx[1] - senast[1]) / 20) + 0.2,
      `Mest snö de senaste ${sista21.length} mätdagarna låg det den ${datumText(mx[0], true)}, ${cm(mx[1])}, och sedan dess har djupet ${mx[1] > senast[1] ? `minskat till ${cm(senast[1])}` : "legat kvar"}.`,
      `Toppen under perioden kom ${datumText(mx[0], true)} med ${cm(mx[1])}; vid senaste mätningen ${datumText(senast[0], true)} återstod ${cm(senast[1])}.`,
      `Under de här ${sista21.length} morgnarna var ${datumText(mx[0], true)} snörikast med ${cm(mx[1])}.`);
    if (vita > 0 && vita < sista21.length) add("dag", 0.3 + Math.abs(vita / sista21.length - 0.5) * 0.4,
      `Marken var vit ${vita} av ${sista21.length} morgnar sedan ${datumText(forst[0], true)}.`,
      `Sedan ${datumText(forst[0], true)} har snö legat ${st(vita, "morgon", "morgnar")} av ${sista21.length}, resten var barmark.`,
      `Av mätningarna från ${datumText(forst[0], true)} och framåt visade ${vita} snö och ${sista21.length - vita} barmark.`);
    else if (vita === 0) add("dag", 0.35,
      `Ingen av de ${sista21.length} mätningarna sedan ${datumText(forst[0], true)} har visat snö vid ${s.namn}.`,
      `Sedan ${datumText(forst[0], true)} har marken vid stationen varit bar varje morgon.`);
    else add("dag", 0.4,
      `Snö har legat varje morgon sedan ${datumText(forst[0], true)}, ${sista21.length} mätningar i rad.`,
      `Alla ${sista21.length} morgnar sedan ${datumText(forst[0], true)} har stationen haft snötäcke.`);
  }
  const f30 = vardeFore(s, 30);
  if (nu && f30 != null && Math.abs(nu.cm - f30) >= 3) add("dag", Math.min(1, Math.abs(nu.cm - f30) / 25),
    `För en månad sedan, ${datumText(new Date(Date.parse(nu.datum) - 30 * 864e5).toISOString().slice(0, 10), true)}, mätte stationen ${cm(f30)}, alltså ${nu.cm > f30 ? `${cm(nu.cm - f30)} mindre än nu` : `${cm(f30 - nu.cm)} mer än nu`}.`,
    `Snödjupet har ${nu.cm > f30 ? "vuxit" : "krympt"} med ${cm(Math.abs(nu.cm - f30))} på 30 dagar.`);
  const nN = N ? N.stat.halvmanad?.[HALV_NU] : null;
  if (nu && nN && !N.egen) add("dag", 0.5,
    `Stationen ${s.namn} har för kort serie för egna normalvärden, så jämförelsen görs med ${N.s.namn} (${km(N.km)} bort), där mediandjupet ${halvText(HALV_NU)} är ${cm(nN.medianCm)}.`,
    `Som normal används ${N.s.namn}, ${km(N.km)} från ${s.namn}: där brukar snödjupet ${halvText(HALV_NU)} vara ${cm(nN.medianCm)}.`);

  // --- vintern hittills ---
  if (s.sasong) {
    const fs = s.sasong.forstaSno, fn = ns?.forstaSnodag;
    if (!forstaKand(s)) add("hittills", 0.6,
      `Mätserien för vintern har luckor sedan hösten, så datumet för vinterns första snö går inte att avgöra här.`,
      `Eftersom stationen inte har mätt varje dag sedan i höstas anger vi inget datum för vinterns första snö.`);
    else if (fs && fn != null) {
      const d = Math.round(fn - sasongsdag(fs));
      if (Math.abs(d) <= 2) add("hittills", 0.3,
        `Vinterns första snö kom ${datumText(fs, true)}, nästan exakt när den brukar komma (${sasongsdagText(fn)}${vid}).`,
        `Snön kom i år ${datumText(fs, true)}, i stort sett på det normala datumet ${sasongsdagText(fn)}${vid}.`);
      else add("hittills", Math.min(1.2, Math.abs(d) / 25) + 0.1,
        d >= 0 ? `Vinterns första snö kom ${datumText(fs, true)}, ${st(d, "dag", "dagar")} före det normala datumet ${sasongsdagText(fn)}${vid}.`
          : `Vinterns första snö dröjde till ${datumText(fs, true)}, ${st(-d, "dag", "dagar")} efter det normala ${sasongsdagText(fn)}${vid}.`,
        d >= 0 ? `Snön kom tidigt i år: ${datumText(fs, true)} mot normalt ${sasongsdagText(fn)}${vid}.`
          : `I år kom snön sent, ${datumText(fs, true)}, när den normalt kommer runt ${sasongsdagText(fn)}${vid}.`);
    } else if (!fs && fn != null && nu) add("hittills", Math.min(1.2, Math.max(0, sasongsdag(nu.datum) - fn) / 20) + 0.2,
      `Ännu har ingen morgon i vinter haft snö, trots att första snön brukar komma runt ${sasongsdagText(fn)}${vid}.`,
      `Vintern har inte gett någon snö än; normalt kommer den första runt ${sasongsdagText(fn)}${vid}.`);
    if (s.sasong.maxCm >= 1 && s.sasong.maxDatum) {
      const nmax = ns?.medianMaxCm;
      add("hittills", nmax ? Math.min(1, s.sasong.maxCm / Math.max(10, nmax)) * 0.8 : 0.3,
        `Vinterns största snödjup hittills är ${cm(s.sasong.maxCm)}, uppmätt ${datumText(s.sasong.maxDatum, true)}${nmax ? `, att jämföra med ${cm(nmax)} som en normal vinter når som mest${vid}` : ""}.`,
        `Högst hittills i vinter: ${cm(s.sasong.maxCm)} den ${datumText(s.sasong.maxDatum, true)}${nmax ? ` (normalt vintermaximum ${cm(nmax)}${vid})` : ""}.`,
        `Den ${datumText(s.sasong.maxDatum, true)} mätte stationen vinterns hittills största snödjup, ${cm(s.sasong.maxCm)}.`);
    }
  }

  // --- normal vinter (stationens egen eller lånad) ---
  if (ns?.halvmanad) {
    // Halvmånaderna i säsongsordning (augusti först), så att "från … till …" följer vintern.
    const hm = ns.halvmanad.map((x, h) => ({ h, x })).filter((y) => y.x).sort((a, b) => ((a.h + 10) % 24) - ((b.h + 10) % 24));
    const topp = [...hm].sort((a, b) => b.x.medianCm - a.x.medianCm || b.x.andelSno - a.x.andelSno)[0];
    if (topp?.x.medianCm >= 1) add("normal", 0.5 + vikt("maxNormal", ns.medianMaxCm, N.s) * 0.5,
      `Snötäcket är normalt som djupast under ${halvText(topp.h)}, med mediandjupet ${cm(topp.x.medianCm)}${vid}.`,
      `Djupast brukar snön vara ${halvText(topp.h)}: då är mediandjupet ${cm(topp.x.medianCm)}${vid}.`,
      `Under ${halvText(topp.h)} når snödjupet sin normala topp, ${cm(topp.x.medianCm)} i median${vid}.`);
    const vita = hm.filter((y) => y.x.andelSno >= 50);
    const fran = (h) => `${h % 2 ? "mitten" : "början"} av ${MANADER[h >> 1]}`, till = (h) => `${h % 2 ? "slutet" : "mitten"} av ${MANADER[h >> 1]}`;
    if (vita.length >= 2) add("normal", 0.4 + vikt("snodagar", ns.snodagarPerSasong, N.s) * 0.6,
      `Mer än varannan dag ligger det snö från ${fran(vita[0].h)} till ${till(vita.at(-1).h)}${vid}.`,
      `Från ${fran(vita[0].h)} till ${till(vita.at(-1).h)} är marken${vid} oftare vit än bar.`,
      `Snötäcket är det vanliga${vid} mellan ${fran(vita[0].h)} och ${till(vita.at(-1).h)}.`);
    else if (ns.snodagarPerSasong != null) add("normal", 0.4 + vikt("snodagar", ns.snodagarPerSasong, N.s) * 0.6,
      `Ingen halvmånad har snö mer än varannan dag${vid}; en hel vinter ger normalt ${st(ns.snodagarPerSasong, "snödag", "snödagar")}.`,
      `Snön ligger sällan länge${vid}: ${st(ns.snodagarPerSasong, "dag", "dagar")} med snö en normal vinter, utspridda över flera perioder.`);
    const lm = lanMedian("snodagar", N.s);
    if (lm != null && ns.snodagarPerSasong != null && Math.abs(ns.snodagarPerSasong - lm) >= 8) add("normal", vikt("snodagar", ns.snodagarPerSasong, N.s),
      `Det är ${st(Math.round(Math.abs(ns.snodagarPerSasong - lm)), "dag", "dagar")} ${ns.snodagarPerSasong > lm ? "fler" : "färre"} snödagar än vid medianstationen i ${N.s.lan}.`,
      `Jämfört med länets medianstation har ${N.egen ? ort : N.s.namn} ${ns.snodagarPerSasong > lm ? "längre" : "kortare"} snösäsong, ${st(ns.snodagarPerSasong, "snödag", "snödagar")} mot ${tal(Math.round(lm))}.`);
  }

  // --- första och sista snön (stationens fullständigt mätta vintrar) ---
  const mf = vintrar.filter((v) => v.forsta);
  if (mf.length >= 3) {
    const tid = [...mf].sort((a, b) => sasongsdag(a.forsta) - sasongsdag(b.forsta)), sen = tid.at(-1);
    const spann = sasongsdag(sen.forsta) - sasongsdag(tid[0].forsta);
    add("forsta", Math.min(1, spann / 60) + 0.2,
      `Tidigast kom snön ${datumText(tid[0].forsta)} och senast ${datumText(sen.forsta)}, ett spann på ${st(spann, "dag", "dagar")} mellan vintrarna.`,
      `Första snön har som tidigast kommit i ${manad(tid[0].forsta)} (${datumText(tid[0].forsta)}) och som senast i ${manad(sen.forsta)} (${datumText(sen.forsta)}).`,
      `Vintern ${sasongText(tid[0].s)} gav den tidigaste snön, ${datumText(tid[0].forsta, true)}, medan ${sasongText(sen.s)} fick vänta till ${datumText(sen.forsta, true)}.`);
    const sistS = [...mf].sort((a, b) => sasongsdag(b.sista) - sasongsdag(a.sista))[0];
    if (sistS?.sista) add("forsta", 0.3 + vikt("sista", ns?.sistaSnodag ?? null, N?.s ?? s) * 0.5,
      `Längst in på våren låg snön kvar ${sistS.s + 1}, till ${datumText(sistS.sista, true)}.`,
      `Den senaste snön på våren i serien mättes ${datumText(sistS.sista)}.`,
      `Våren ${sistS.s + 1} dröjde snön kvar ända till ${datumText(sistS.sista, true)}.`);
  }
  if (ns?.forstaSnodag != null) add("forsta", vikt("forsta", ns.forstaSnodag, N.s),
    `Normalt kommer första snön runt ${sasongsdagText(ns.forstaSnodag)} och den sista går runt ${sasongsdagText(ns.sistaSnodag)}${vid}.`,
    `Mediandatumet för första snön är ${sasongsdagText(ns.forstaSnodag)}${vid}, för sista snön ${sasongsdagText(ns.sistaSnodag)}.`);
  const utan = vintrar.filter((v) => !v.forsta);
  if (utan.length) add("forsta", 0.6, `${utan.length === 1 ? `Vintern ${sasongText(utan[0].s)} kom ingen snö alls` : `${tal(utan.length)} av ${tal(vintrar.length)} vintrar var helt snöfria`} vid ${s.namn}.`);

  // --- mot länet och landet ---
  if (ns) {
    const lh = lanMedian("hojd", s);
    if (lh != null && Math.abs(s.hojd - lh) >= 40) add("jamf", vikt("hojd", s.hojd, s),
      `Stationen ligger ${tal(Math.round(Math.abs(s.hojd - lh)))} m ${s.hojd > lh ? "högre" : "lägre"} än medianstationen i ${s.lan}, ${tal(s.hojd)} m ö.h.`,
      `Med ${tal(s.hojd)} m över havet ligger ${s.namn} ${s.hojd > lh ? "högre" : "lägre"} än de flesta stationer i länet.`);
    const lr = lanMedian("rekord", N.s);
    if (ns.rekord && lr != null) add("jamf", vikt("rekord", ns.rekord.cm, N.s) * 0.8,
      `Rekordet${vid} är ${ns.rekord.cm >= lr ? "högre" : "lägre"} än länets median för stationsrekord, ${cm(ns.rekord.cm)} mot ${cm(Math.round(lr))}.`);
    const ld = lanMedian("d25", N.s);
    if (ns.dagar25 != null && ld != null && Math.abs(ns.dagar25 - ld) >= 5) add("jamf", vikt("d25", ns.dagar25, N.s) * 0.8,
      `Dagar med minst 25 cm snö är ${ns.dagar25 > ld ? "fler" : "färre"} här än i länet i stort: ${tal(ns.dagar25)} mot ${tal(Math.round(ld))} vid medianstationen.`);
  }

  // --- djup snö ---
  if (ns?.dagar10 != null) {
    const n50 = vintrar.filter((v) => (v.d50 ?? 0) > 0).length, n25 = vintrar.filter((v) => (v.d25 ?? 0) > 0).length;
    const b = [...vintrar].sort((a, c) => (c.d25 ?? 0) - (a.d25 ?? 0))[0];
    if (n50 > 0) add("djup", 0.4 + n50 / Math.max(1, vintrar.length) * 0.6,
      `Minst en halvmeter snö har legat under ${n50} av ${vintrar.length} vintrar i serien.`,
      `En halvmeter snö eller mer nåddes ${n50 === vintrar.length ? "varje vinter" : `${tal(n50)} vintrar av ${tal(vintrar.length)}`}.`);
    else if (n25 > 0) add("djup", 0.4,
      `Halvmetern har aldrig nåtts i serien, men 25 cm eller mer har legat under ${n25} av ${vintrar.length} vintrar.`,
      `${tal(n25)} av ${tal(vintrar.length)} vintrar gav minst 25 cm snö; ingen nådde 50 cm.`);
    if (b && (b.d25 ?? 0) > 0) add("djup", Math.min(1, (b.d25 ?? 0) / 100),
      `Flest dagar med minst 25 cm hade vintern ${sasongText(b.s)}, ${tal(b.d25)} dagar.`,
      `Vintern ${sasongText(b.s)} stack ut med ${st(b.d25, "dag", "dagar")} då snödjupet var minst 25 cm.`);
    if (ns.forsta10Dag != null) add("djup", 0.3,
      `Ett snötäcke på minst 10 cm brukar finnas från ${sasongsdagText(ns.forsta10Dag)}${vid}.`,
      `Tio centimeter snö ligger normalt från ungefär ${sasongsdagText(ns.forsta10Dag)}${vid}.`);
  }

  // --- vinter för vinter ---
  if (vintrar.length >= 5) {
    const rik = [...vintrar].sort((a, b) => b.maxCm - a.maxCm)[0], fattig = [...vintrar].sort((a, b) => a.snodagar - b.snodagar)[0];
    add("vintrar", 0.5,
      `Snörikast i serien var ${sasongText(rik.s)} med ${cm(rik.maxCm)} i ${manad(rik.maxDatum)}, snöfattigast ${sasongText(fattig.s)} med ${st(fattig.snodagar, "snödag", "snödagar")}.`,
      `Högst gick snön ${sasongText(rik.s)}, ${cm(rik.maxCm)} den ${datumText(rik.maxDatum, true)}; minst snö gav vintern ${sasongText(fattig.s)}, med ${st(fattig.snodagar, "snödag", "snödagar")}.`,
      `Vintern ${sasongText(rik.s)} toppade på ${cm(rik.maxCm)} i ${manad(rik.maxDatum)}, medan ${sasongText(fattig.s)} hade minst snö med ${st(fattig.snodagar, "snödag", "snödagar")}.`);
    if (vintrar.length >= 10) {
      const sort = [...vintrar].sort((a, b) => a.s - b.s), h = sort.length >> 1;
      const m1 = median(sort.slice(0, h).map((v) => v.snodagar)), m2 = median(sort.slice(-h).map((v) => v.snodagar));
      const d = Math.round(m2 - m1);
      if (Math.abs(d) >= 5) add("vintrar", Math.min(1.1, Math.abs(d) / 30),
        `De senaste ${h} vintrarna har haft ${st(Math.abs(d), "snödag", "snödagar")} ${d > 0 ? "fler" : "färre"} i median än de ${h} första i serien (${sasongText(sort[0].s)}–${sasongText(sort[h - 1].s)}).`,
        `Snödagarna har ${d > 0 ? "blivit fler" : "blivit färre"}: median ${tal(Math.round(m2))} de senaste ${h} vintrarna mot ${tal(Math.round(m1))} under seriens första ${h}.`);
      else add("vintrar", 0.2, `Antalet snödagar har inte förändrats mycket över serien: medianen är ${tal(Math.round(m1))} under den första hälften och ${tal(Math.round(m2))} under den andra.`);
    }
    const toppMan = new Map(); for (const v of vintrar) if (v.maxCm >= 1) { const m = manad(v.maxDatum); toppMan.set(m, (toppMan.get(m) ?? 0) + 1); }
    const tm = [...toppMan].sort((a, b) => b[1] - a[1])[0];
    if (tm) add("vintrar", 0.35,
      `Vinterns största snödjup har oftast uppmätts i ${tm[0]}, ${tal(tm[1])} av ${tal(vintrar.length)} vintrar.`,
      `${stor(tm[0])} är den månad då snön oftast når sitt största djup här (${tal(tm[1])} vintrar).`);
  }

  // --- samma datum tidigare vintrar ---
  const pv = vintrar.filter((v) => v.p && Object.keys(v.p).length >= 8);
  if (pv.length >= 5) {
    const PK = ["11-15", "12-01", "12-15", "01-01", "01-15", "02-01", "02-15", "03-01", "03-15", "04-01"];
    const ps = PK.map((k) => { const v = pv.map((x) => x.p[k]).filter((x) => x != null); return { k, sno: v.filter((x) => x >= 1).length, n: v.length }; }).filter((x) => x.n >= 5);
    const bast = [...ps].sort((a, b) => b.sno / b.n - a.sno / a.n)[0];
    const nyar = ps.find((x) => x.k === "01-01");
    const dt = (k) => `${+k.slice(3)} ${MANADER[+k.slice(0, 2) - 1]}`;
    if (bast?.sno > 0) add("punkter", 0.3,
      `Den ${dt(bast.k)} är det datum i tabellen då snö oftast legat, ${tal(bast.sno)} av ${tal(bast.n)} vintrar.`,
      `Säkrast snö av de jämförda datumen ger ${dt(bast.k)}: ${bast.sno} av ${bast.n} vintrar hade snötäcke.`);
    if (nyar) add("punkter", Math.abs(nyar.sno / nyar.n - 0.5) * 0.6 + 0.1,
      `Nyårsdagen har varit vit ${tal(nyar.sno)} av ${tal(nyar.n)} vintrar.`,
      `På nyårsdagens morgon har det legat snö ${st(nyar.sno, "gång", "gånger")} på ${nyar.n} vintrar.`);
  }

  // --- vit jul ---
  const vj = ns?.vitJul;
  if (vj) {
    const lj = vitJulLan(N.s.lan);
    if (lj != null && Math.abs(vj.andel - lj) >= 5) add("jul", vikt("jul", vj.andel, N.s),
      `Andelen vita jular${vid} är ${vj.andel} procent, ${vj.andel > lj ? "högre" : "lägre"} än länets median på ${lj} procent.`,
      `Julafton är ${vj.andel > lj ? "oftare" : "mer sällan"} vit${vid} än i ${N.s.lan} i stort: ${vj.andel} mot ${lj} procent.`);
    const jular = vintrar.filter((v) => v.julCm != null).sort((a, b) => b.s - a.s);
    const mest = [...jular].sort((a, b) => b.julCm - a.julCm)[0];
    if (mest?.julCm >= 1) add("jul", Math.min(1, mest.julCm / 50),
      `Mest snö på julaftons morgon låg det ${mest.s}, ${cm(mest.julCm)}.`,
      `Den snörikaste julafton i serien var ${mest.s} med ${cm(mest.julCm)} kl 06.`);
    const gron = jular.filter((v) => v.julCm < 1).map((v) => v.s);
    if (gron.length && gron.length < jular.length) add("jul", 0.3,
      `Grön jul blev det ${gron.length === 1 ? `bara ${gron[0]}` : `bland annat ${gron.slice(0, 3).join(", ")}`} vid ${s.namn}.`,
      `${gron.length === 1 ? `Enda gröna julen i serien var ${gron[0]}` : `Senaste gröna jularna var ${gron.slice(0, 3).join(", ")}`}.`);
  }

  // --- rekord ---
  if (st0?.rekord) {
    const r = st0.rekord, t2 = st0.toppArkiv?.[1];
    add("rekord", vikt("rekord", r.cm, s) + (+r.datum.slice(0, 4) >= 2016 ? 0.4 : 0),
      `Rekordet ${cm(r.cm)} sattes i ${manad(r.datum)} ${r.datum.slice(0, 4)}${st0.arkivFran ? `, i ett arkiv som börjar ${st0.arkivFran.slice(0, 4)}` : ""}.`,
      `Det största snödjupet i stationens arkiv mättes ${datumText(r.datum)}: ${cm(r.cm)}.`,
      `${datumText(r.datum)} är rekorddagen vid ${s.namn}, med ${cm(r.cm)} snö.`);
    if (t2 && st0.medianMaxCm) add("rekord", Math.min(1, r.cm / Math.max(10, st0.medianMaxCm) / 4),
      `Rekordet är ${(r.cm / Math.max(1, st0.medianMaxCm)).toLocaleString("sv-SE", { maximumFractionDigits: 1 })} gånger så högt som en normal vinters största snödjup, och näst högst kom ${cm(t2.cm)} i ${manad(t2.datum)} ${t2.datum.slice(0, 4)}.`,
      `Näst efter rekordet står ${cm(t2.cm)} från ${datumText(t2.datum)}.`);
  }

  // --- orterna som mäts här ---
  const skid = p.orter.filter((o) => o.typ === "skidort" && o.km > 3);
  if (skid.length) add("orter", 0.9,
    `Stationen ${s.namn} ligger på ${tal(s.hojd)} m ö.h.${p.slug === "salen" ? " nere i dalen" : ""}, medan ${lista2(skid.map((o) => o.namn))} ${skid.length === 1 ? `ligger ${km(skid[0].km)} bort` : "ligger längre bort"}; värdet är stationens och inget mått på snön i backarna, som ofta ligger på en annan höjd.`);
  if (p.orter.length > 1) {
    const l = [...p.orter].sort((a, b) => b.km - a.km)[0];
    add("orter", 0.2, `Längst från stationen av orterna ligger ${l.namn}, ${km(l.km)} bort.`);
  }

  // --- grannstationer idag ---
  if (nu && dagens(s)) {
    const g = STATIONER.filter((x) => x.id !== s.id && dagens(x)).map((x) => ({ x, d: avstandKm(s, x) })).sort((a, b) => a.d - b.d).slice(0, 8);
    const mer = g.filter((y) => y.x.senaste.cm > nu.cm), mest = [...g].sort((a, b) => b.x.senaste.cm - a.x.senaste.cm)[0];
    if (mest && mest.x.senaste.cm > nu.cm) add("grannar", 0.3,
      `Av de närmaste stationerna mätte ${mest.x.namn} mest snö ${datumText(UPPDATERAD, true)}, ${cm(mest.x.senaste.cm)}.`,
      `Bland grannstationerna hade ${mer.length} mer snö än ${s.namn} i morse, mest ${mest.x.namn} med ${cm(mest.x.senaste.cm)}.`);
    else if (g.length) add("grannar", 0.3, `Ingen av de ${g.length} närmaste stationerna hade mer snö än ${s.namn} den ${datumText(UPPDATERAD, true)}.`);
  }

  // --- arkivmått (2026-12-11): största dygnsökningen, längsta obrutna snötäcket, snödagar per decennium ---
  // Ur stationens eget kontrollerade arkiv (hela serien, inte bara 30 år). Meningstypen väljs med trösklar.
  const ok = st0?.storstaOkning, okm = st0?.okningMedianCm, lt = st0?.langstaTacke, tm = st0?.tackeMedianDagar;
  if (ok && ok.cm >= 1) {
    const ar = ok.datum.slice(0, 4), m = manad(ok.datum), d = datumText(ok.datum);
    if (ok.cm >= 40) add("arkiv", 1.1,
      `Det kraftigaste snöfallet i arkivet lade ${cm(ok.cm)} ny snö på ett dygn: morgonen ${d} var snötäcket så mycket djupare än dagen före.`,
      `På ett enda dygn växte snödjupet med ${cm(ok.cm)} i ${m} ${ar}, och det är den största ökningen som finns i arkivet.`,
      `Över en natt i ${m} ${ar} kom ${cm(ok.cm)} snö${st0.arkivFran ? `, det största dygnsfallet sedan arkivet började ${st0.arkivFran.slice(0, 4)}` : ""}.`);
    else if (ok.cm >= 25) add("arkiv", 0.7,
      `Största ökningen av snödjupet mellan två morgnar är ${cm(ok.cm)}, uppmätt ${d}.`,
      `Ett rejält snöfall i ${m} ${ar} gav ${cm(ok.cm)} mer snö på ett dygn, det mesta i arkivet.`,
      `Mest ny snö på ett dygn: ${cm(ok.cm)} till morgonen ${d}.`);
    else if (ok.cm >= 12) add("arkiv", 0.45,
      `Snöfallen är sällan stora här; den största ökningen mellan två morgnar i hela arkivet är ${cm(ok.cm)}, ${d}.`,
      `Inget dygn i arkivet har gett mer än ${cm(ok.cm)} ny snö, och den gränsen nåddes i ${m} ${ar}.`,
      `Även det största snöfallet i serien, ${cm(ok.cm)} på ett dygn i ${m} ${ar}, är måttligt.`);
    else add("arkiv", 0.6,
      `Snödjupet har aldrig ökat med mer än ${cm(ok.cm)} på ett dygn i arkivet, vilket visar hur små snöfallen brukar bli.`,
      `Här kommer snön i tunna lager: största ökningen mellan två morgnar är bara ${cm(ok.cm)} (${d}).`);
    if (okm != null && okm >= 3 && ok.cm >= 2 * okm) add("arkiv", 0.35,
      `En vanlig vinter ger det största snöfallet ungefär ${cm(okm)} på ett dygn, så rekordfallet var mer än dubbelt så stort.`,
      `Medianvintern har sitt största dygnsfall på ${cm(okm)}.`);
    else if (okm != null && okm >= 3) add("arkiv", 0.3,
      `Nästan varje vinter kommer något dygn med runt ${cm(okm)} ny snö; rekordet sticker alltså inte ut mycket.`,
      `Typiskt största dygnsfall per vinter: ${cm(okm)}.`);
  }
  if (lt && lt.dagar >= 2) {
    const fr = lt.fran, ti = lt.till, ar = +fr.slice(0, 4), v = lt.dagar;
    const veckor = Math.round(v / 7), man = Math.round(v / 30.4);
    if (v >= 200) add("arkiv", 1,
      `Längst låg snön kvar utan avbrott i ${st(v, "dag", "dagar")}, från ${datumText(fr)} till ${datumText(ti)}: mer än halva året.`,
      `Rekordet för obrutet snötäcke är ${st(v, "dag", "dagar")} i följd, med start i ${manad(fr)} ${ar} och slut i ${manad(ti)} ${ti.slice(0, 4)}.`,
      `Vintern ${sasongText(+fr.slice(0, 4) - (+fr.slice(5, 7) < 8 ? 1 : 0))} låg snön kvar varje morgon i ${st(v, "dag", "dagar")} i sträck.`);
    else if (v >= 120) add("arkiv", 0.7,
      `Det längsta snötäcket i arkivet höll i ${st(man, "månad", "månader")}, ${st(v, "dag", "dagar")} från ${datumText(fr)}.`,
      `Snön låg som längst kvar i ${st(v, "dag", "dagar")} i följd, från ${manad(fr)} till ${manad(ti)} ${ti.slice(0, 4)}.`,
      `Från ${datumText(fr)} till ${datumText(ti)} fanns snö varje morgon, ${st(v, "dag", "dagar")} i rad och längst i arkivet.`);
    else if (v >= 40) add("arkiv", 0.55,
      `Som längst har snön legat kvar ${st(veckor, "vecka", "veckor")} i följd (${datumText(fr)}–${datumText(ti)}).`,
      `Längsta perioden med snö varje morgon är ${st(v, "dag", "dagar")}, och den började ${datumText(fr)}.`,
      `Ett sammanhängande snötäcke längre än ${st(v, "dag", "dagar")} finns inte i arkivet; rekordet sattes vintern som började ${ar}.`);
    else add("arkiv", 0.8,
      `Snötäcket blir aldrig långvarigt här: som längst låg snön kvar ${st(v, "dag", "dagar")} i rad, från ${datumText(fr)}.`,
      `Inte ens rekordperioden med snö på marken varade mer än ${st(v, "dag", "dagar")} (${manad(fr)} ${ar}).`);
    if (tm != null) {
      if (tm >= 150) add("arkiv", 0.4,
        `En vanlig vinter ligger snön obruten i omkring ${st(tm, "dag", "dagar")}.`,
        `Medianvintern har ett sammanhängande snötäcke på ${st(tm, "dag", "dagar")}.`);
      else if (tm >= 45) add("arkiv", 0.35,
        `Normalt ligger snön kvar som längst ${st(Math.round(tm / 7), "vecka", "veckor")} i sträck per vinter.`,
        `Den längsta snöperioden en typisk vinter är ${st(tm, "dag", "dagar")}.`);
      else if (tm >= 1) add("arkiv", 0.5,
        `En typisk vinter smälter snön bort flera gånger; den längsta perioden med snö varje morgon är då bara ${st(tm, "dag", "dagar")}.`,
        `Snön kommer och går: medianvintern har som längst ${st(tm, "dag", "dagar")} med snö i följd.`);
      else add("arkiv", 0.6, `Hälften av vintrarna har inte en enda morgon med mätbar snö.`);
    }
    if (ar >= 2010) add("arkiv", 0.4, `Rekordperioden är ny, från vintern som började ${ar}.`, `Det längsta snötäcket är från de senaste åren (${ar}), trots att arkivet är äldre.`);
    else if (ar <= 1975 && st0.arkivFran && +st0.arkivFran.slice(0, 4) <= 1960) add("arkiv", 0.4,
      `Ingen vinter efter ${ar} har haft ett lika långt snötäcke.`, `Rekordet för snötäcke står sig sedan ${ar}.`);
  }
  const dec = (st0?.decennier ?? []).filter((x) => x.vintrar >= 5);
  if (dec.length >= 3 && dec.at(-1).dec >= 2010) {
    const forst = dec[0], sist = dec.at(-1), diff = sist.snodagar - forst.snodagar;
    const max = [...dec].sort((a, b) => b.snodagar - a.snodagar)[0], min = [...dec].sort((a, b) => a.snodagar - b.snodagar)[0];
    const dt = (x) => `${x.dec}-talet`;
    if (diff <= -25) add("arkiv", 1,
      `Snödagarna har blivit tydligt färre: ${dt(forst)} hade en vanlig vinter ${st(forst.snodagar, "snödag", "snödagar")}, ${dt(sist)} ${tal(sist.snodagar)}.`,
      `Från ${dt(forst)} till ${dt(sist)} har antalet snödagar per vinter minskat med ${tal(-diff)}.`,
      `Jämfört med ${dt(forst)} har en vanlig vinter i dag ${st(-diff, "snödag", "snödagar")} färre.`);
    else if (diff <= -8) add("arkiv", 0.6,
      `Snödagarna har minskat något sedan ${dt(forst)}, från ${tal(forst.snodagar)} till ${tal(sist.snodagar)} per vinter.`,
      `${stor(dt(sist))} gav ${st(-diff, "snödag", "snödagar")} färre per vinter än ${dt(forst)}.`);
    else if (diff >= 8) add("arkiv", 0.8,
      `Här har snödagarna inte blivit färre, tvärtom: ${dt(sist)} hade ${st(diff, "snödag", "snödagar")} fler per vinter än ${dt(forst)}.`,
      `Mot strömmen: fler snödagar på ${dt(sist)} (${tal(sist.snodagar)}) än på ${dt(forst)} (${tal(forst.snodagar)}).`);
    else add("arkiv", 0.5,
      `Antalet snödagar per vinter är nästan detsamma på ${dt(sist)} som på ${dt(forst)}, runt ${tal(sist.snodagar)}.`,
      `Över ${st(dec.length, "decennium", "decennier")} har snödagarna legat stilla kring ${tal(Math.round(median(dec.map((x) => x.snodagar))))} per vinter.`);
    if (max !== forst && max !== sist) add("arkiv", 0.35, `Snörikast var ${dt(max)}, med ${st(max.snodagar, "snödag", "snödagar")} en vanlig vinter.`);
    if (min !== sist && min !== forst) add("arkiv", 0.35, `Minst snö gav ${dt(min)}: ${st(min.snodagar, "snödag", "snödagar")} per vinter.`);
  } else if (dec.length === 2) add("arkiv", 0.3,
    `Arkivet räcker till två hela decennier: ${dec[0].dec}-talet med ${tal(dec[0].snodagar)} och ${dec[1].dec}-talet med ${tal(dec[1].snodagar)} snödagar per vinter.`);

  // --- stationens historik (SMHI:s stationsmetadata, redan hämtad i 01-smhi-stationer.mjs) ---
  if (s.fran) {
    const ar = +s.fran.slice(0, 4), aldr = +UPPDATERAD.slice(0, 4) - ar;
    const auto = / (A|Aut)$/.test(s.smhiNamn ?? "");
    if (ar < 1900) add("historik", 1.1,
      `Snödjupet har mätts här sedan 1800-talet: SMHI:s serie för stationen börjar ${datumText(s.fran)}.`,
      `Serien är en av landets äldsta och startar ${ar}, alltså för ${tal(aldr)} år sedan.`,
      `Redan ${ar} började man mäta snön på platsen, enligt SMHI:s stationsuppgifter.`);
    else if (ar < 1946) add("historik", 0.7,
      `Snödjupsserien började ${ar} och har snart ${tal(Math.floor(aldr / 10) * 10)} år på nacken.`,
      `Mätningarna startade ${datumText(s.fran)}, före andra världskrigets slut.`,
      `SMHI:s snödjupsserie här går tillbaka till ${ar}.`);
    else if (ar < 1990) add("historik", 0.4,
      `Stationen har mätt snödjup sedan ${ar}.`,
      `Snön har mätts på platsen sedan ${manad(s.fran)} ${ar}.`,
      `Serien startade ${ar}, för ${tal(aldr)} år sedan.`);
    else if (ar < 2010) add("historik", 0.6,
      `Stationen är ganska ny i sammanhanget: snödjupsserien börjar ${ar}.`,
      `Mätningarna här började först ${ar}, så jämförelser med äldre vintrar blir korta.`);
    else add("historik", 0.9,
      `SMHI:s snödjupsserie för den här stationen börjar först ${datumText(s.fran)}, så normalvärdena på sidan bygger på få vintrar eller på en grannstation.`,
      `Stationens snödjupsserie börjar ${ar} och hör till de yngre i SMHI:s nät.`);
    if (auto) add("historik", 0.3,
      `Namnet slutar på ${s.smhiNamn.endsWith("Aut") ? "Aut" : "A"}, vilket i SMHI:s namngivning betyder att det är en automatstation.`,
      `${s.smhiNamn} är enligt SMHI:s namngivning en automatisk station.`);
    if (s.agare && s.agare !== "SMHI") add("historik", 0.8,
      `Stationen ägs inte av SMHI utan av ${s.agare}, men mätningarna ingår i SMHI:s öppna data.`,
      `Ägare är ${s.agare}; SMHI publicerar mätningarna.`);
    if (s.hojd >= 500) add("historik", 0.7,
      `Med ${tal(s.hojd)} meter över havet hör stationen till de högst belägna i SMHI:s snödjupsnät.`,
      `Höjden, ${tal(s.hojd)} meter över havet, förklarar en stor del av snömängden.`);
    else if (s.hojd <= 15) add("historik", 0.5,
      `Stationen ligger bara ${tal(s.hojd)} meter över havet.`,
      `På ${tal(s.hojd)} meters höjd är stationen en av de lägst belägna.`);
    if (st0?.arkivFran && s.fran && +st0.arkivFran.slice(0, 4) - ar >= 5) add("historik", 0.4,
      `Det kvalitetskontrollerade arkivet börjar först ${st0.arkivFran.slice(0, 4)}, ${tal(+st0.arkivFran.slice(0, 4) - ar)} år efter seriens start.`);
  }

  // --- skidspårens preparering och svårighet (OSM-taggarna piste:grooming och piste:difficulty i kommunen) ---
  const kom = KOMMUNER.find((x) => x.namn === s.kommun);
  if (kom) {
    const pr = kom.sparPrep ?? {}, sv = kom.sparSvar ?? {}, bs = kom.backarSvar ?? {};
    const tot = Object.values(pr).reduce((a, b) => a + b, 0);
    const kn = kom.namn;
    if (tot >= 3) {
      const and = (k) => (pr[k] ?? 0) / tot;
      if (and("oppreparerat") >= 0.5) add("spar", 0.9,
        `Större delen av lederna i ${kn} är i OpenStreetMap märkta som skoterpreparerade eller opreparerade (${km(pr.oppreparerat)}), alltså fjälleder snarare än motionsspår.`,
        `I ${kn} dominerar leder som inte dras med spårmaskin: ${km(pr.oppreparerat)} av ${km(tot)} märkta spår.`);
      else if (and("bada") >= 0.5) add("spar", 0.7,
        `De flesta märkta spåren i ${kn} dras för både klassiskt och skate, ${km(pr.bada)} av ${km(tot)}.`,
        `Skatebana bredvid klassiska spår är det vanliga i ${kn}: ${km(pr.bada)} är märkta för båda stilarna.`);
      else if (and("klassisk") >= 0.5) add("spar", 0.7,
        `Klassisk stil gäller i ${kn}: ${km(pr.klassisk)} av spåren är märkta bara för klassiskt${pr.bada ? ` och ${km(pr.bada)} för båda stilarna` : ""}.`,
        `Den som åker skate har mindre att välja på i ${kn}, där ${km(pr.klassisk)} av ${km(tot)} märkta spår bara dras klassiskt.`);
      else add("spar", 0.5, `Spåren i ${kn} är blandade: ${[["bada", "för båda stilarna"], ["klassisk", "bara klassiskt"], ["skate", "bara skate"], ["oppreparerat", "opreparerade eller skoterdragna"]].filter(([k]) => pr[k]).map(([k, t]) => `${km(pr[k])} ${t}`).join(", ")}.`);
      if ((pr.skate ?? 0) >= 1) add("spar", 0.4, `Det finns också ${km(pr.skate)} spår märkta enbart för skate.`);
    }
    const svt = (sv.latt ?? 0) + (sv.medel ?? 0) + (sv.svar ?? 0);
    if (svt >= 2) {
      if ((sv.svar ?? 0) >= 2) add("spar", 0.6,
        `${km(sv.svar)} längdspår i ${kn} är märkta som svåra, bra att veta för den som vill ha backiga slingor.`,
        `Svåra spår finns: ${km(sv.svar)} har svårighetsgraden svår i OpenStreetMap.`);
      else if ((sv.latt ?? 0) / svt >= 0.7) add("spar", 0.45,
        `Spåren med angiven svårighet är mest lätta (${km(sv.latt)} av ${km(svt)}), så de passar nybörjare och barn.`,
        `Lättåkt terräng dominerar: ${km(sv.latt)} av de graderade spåren är märkta lätta.`);
      else add("spar", 0.4, `Av de graderade spåren är ${km(sv.medel ?? 0)} märkta medelsvåra och ${km(sv.latt ?? 0)} lätta.`);
    }
    const bt = Object.values(bs).reduce((a, b) => a + b, 0);
    if (bt >= 4) {
      if ((bs.svart ?? 0) >= 3) add("spar", 0.6,
        `Utförsåkarna har ${st(bs.svart, "svart nedfart", "svarta nedfarter")} att välja på i kommunen${bs.offpist ? `, och ${st(bs.offpist, "offpistområde", "offpistområden")} är utmärkta` : ""}.`,
        `Bland backarna i ${kn} finns ${tal(bs.svart)} som är märkta svarta.`);
      else if (!(bs.svart) && !(bs.rod)) add("spar", 0.5,
        `Backarna i ${kn} är snälla: alla ${tal(bt)} graderade nedfarter är gröna eller blå.`,
        `Inga röda eller svarta backar finns i ${kn} enligt OpenStreetMap, bara gröna och blå.`);
      else add("spar", 0.35, `Av ${tal(bt)} graderade nedfarter i ${kn} är ${tal((bs.rod ?? 0) + (bs.svart ?? 0))} röda eller svarta.`);
    }
  }

  // --- temperatur, meteorologisk vinter och nederbörd (05-smhi-klimat.mjs, SMHI metobs, egen beräkning) ---
  const K = s.klimat, T = K?.temp, MV = K?.vinter, NB = K?.nbd;
  const vidT = T ? (T.km >= 1 ? `vid ${T.namn}, ${km(T.km)} från snöstationen` : `vid ${T.namn}`) : "";
  if (T?.normal && T.normal[0] != null && T.normal[1] != null && T.normal[11] != null) {
    const [jan, feb, , ] = T.normal, dec = T.normal[11], mar = T.normal[2];
    const vm = Math.round(((dec + jan + feb) / 3) * 10) / 10;
    const kallast = [[jan, "januari"], [feb, "februari"], [dec, "december"]].sort((a, b) => a[0] - b[0])[0];
    if (jan >= 0.5) add("temp", 1.1,
      `Januari är i medeltal en plusgradsmånad ${vidT}: ${grad(jan)} under åren 1991–2020.`,
      `Mitt i vintern ligger medeltemperaturen över noll, ${grad(jan)} i januari 1991–2020 ${vidT}.`,
      `Här blir vintern sällan kall på riktigt: januari har normalt ${grad(jan)} ${vidT}.`);
    else if (jan >= -1.5) add("temp", 0.8,
      `Januari ligger normalt runt nollan, ${grad(jan)} ${vidT} (medel 1991–2020).`,
      `Vintertemperaturen pendlar kring noll grader; januarimedlet 1991–2020 är ${grad(jan)} ${vidT}.`,
      `Med ${grad(jan)} i januari ${vidT} växlar vintern ofta mellan tö och frost.`);
    else if (jan >= -5) add("temp", 0.5,
      `Medeltemperaturen i januari är ${grad(jan)} ${vidT}, räknat på åren 1991–2020.`,
      `En normal januari har ${grad(jan)} i medeltal ${vidT}.`,
      `Januari 1991–2020 gav i genomsnitt ${grad(jan)} ${vidT}.`);
    else if (jan >= -10) add("temp", 0.9,
      `Vintern är ordentligt kall: januari har i medeltal ${grad(jan)} ${vidT} (1991–2020).`,
      `Med ett januarimedel på ${grad(jan)} ${vidT} ligger snön sällan i fara mitt i vintern.`,
      `Kylan biter i januari, som 1991–2020 hade ${grad(jan)} i medeltal ${vidT}.`);
    else add("temp", 1.2,
      `Januarikylan är sträng: ${grad(jan)} i medeltal 1991–2020 ${vidT}.`,
      `Ett januarimedel på ${grad(jan)} ${vidT} betyder att tö mitt i vintern är ovanligt.`);
    if (kallast[1] !== "januari") add("temp", 0.5,
      `Kallast är inte januari utan ${kallast[1]}, med ${grad(kallast[0])} i medeltal.`,
      `Årets kallaste månad är normalt ${kallast[1]} (${grad(kallast[0])}).`);
    if (mar != null && mar > 0) add("temp", 0.35, `Redan mars har plusgrader i medeltal, ${grad(mar)}.`, `I mars är medeltemperaturen ${grad(mar)}, alltså över noll.`);
    else if (mar != null && mar <= -5) add("temp", 0.5, `Även mars är en riktig vintermånad med ${grad(mar)} i medeltal.`, `Mars håller kvar kylan: ${grad(mar)} i medeltal 1991–2020.`);
    // Grannorterna: januarimedel vid deras temperaturstationer.
    const gr = PLATSER.filter((q) => q.slug !== p.slug && q.s.klimat?.temp?.normal?.[0] != null && q.s.klimat.temp.id !== T.id)
      .map((q) => ({ q, d: avstandKm(s, q.s) })).filter((x) => x.d <= 120).sort((a, b) => a.d - b.d).slice(0, 3);
    if (gr.length >= 2) {
      const gm = Math.round(median(gr.map((x) => x.q.s.klimat.temp.normal[0])) * 10) / 10, df = Math.round((jan - gm) * 10) / 10;
      const namn = lista2(gr.map((x) => x.q.namn));
      if (df <= -1.5) add("temp", 0.9,
        `${ort} är kallare än grannarna: januari är ${grad(Math.abs(df)).replace(/^[+−]/, "")} kallare än medianen för ${namn}.`,
        `Jämfört med ${namn} har ${ort} en kallare januari, ${grad(jan)} mot ${grad(gm)}.`);
      else if (df >= 1.5) add("temp", 0.9,
        `${ort} har mildare vintrar än grannorterna ${namn}: ${grad(jan)} i januari mot deras ${grad(gm)}.`,
        `Mildare än ${namn}: januarimedlet ${vidT} är ${grad(df).replace(/^\+/, "")} högre.`);
      else add("temp", 0.25, `Januarikylan är ungefär densamma som i ${namn} (${grad(gm)}).`);
    }
    const dc = (T.decennier ?? []), f60 = dc.find((x) => x.dec === 1960) ?? dc[0], d10 = dc.find((x) => x.dec === 2010);
    if (f60 && d10 && f60 !== d10) {
      const dd = Math.round((d10.v - f60.v) * 10) / 10;
      if (dd >= 2.5) add("temp", 1,
        `Vintrarna har blivit betydligt mildare: december–februari hade ${grad(f60.v)} i medeltal på ${f60.dec}-talet och ${grad(d10.v)} på 2010-talet.`,
        `Från ${f60.dec}-talet till 2010-talet steg vintermedlet med ${grad(dd).replace(/^\+/, "")}, från ${grad(f60.v)} till ${grad(d10.v)}.`);
      else if (dd >= 1) add("temp", 0.7,
        `Vintrarna är mildare än förr, ${grad(d10.v)} på 2010-talet mot ${grad(f60.v)} på ${f60.dec}-talet (december–februari).`,
        `Vintermedlet har stigit med ${grad(dd).replace(/^\+/, "")} sedan ${f60.dec}-talet.`);
      else add("temp", 0.6, `Vintertemperaturen har ändrats lite här: ${grad(f60.v)} på ${f60.dec}-talet och ${grad(d10.v)} på 2010-talet.`);
    }
    if (T.lagst && T.vintrar >= 30) add("temp", 0.4,
      `Kallaste vintern i serien var ${T.lagst.s}/${String(T.lagst.s + 1).slice(2)} med ${grad(T.lagst.v)} i medeltal december–februari${T.hogst ? `, mildaste ${T.hogst.s}/${String(T.hogst.s + 1).slice(2)} med ${grad(T.hogst.v)}` : ""}.`);
    if (T.manadMin && T.vintrar >= 30) add("temp", 0.35, `Den kallaste månaden sedan mätningarna började ${T.fran.slice(0, 4)} var ${MANADER[+T.manadMin.manad.slice(5, 7) - 1]} ${T.manadMin.manad.slice(0, 4)}, ${grad(T.manadMin.v)}.`);
    void vm;
  }
  if (MV?.normal) {
    const n = MV.normal, a = n.medVinter / n.vintrar, fn2 = ns?.forstaSnodag;
    if (a < 0.5) add("vinter", 1.3,
      `Enligt SMHI:s definition får trakten normalt ingen meteorologisk vinter: bara ${n.medVinter} av ${n.vintrar} vintrar 1991–2020 hade fem dygn i följd med dygnsmedel under noll ${vidT}.`,
      `Meteorologisk vinter, fem dygn i rad med minusgrader i dygnsmedel, uteblev ${n.vintrar - n.medVinter} av ${n.vintrar} vintrar 1991–2020 ${vidT}.`);
    else if (a < 0.9) add("vinter", 1,
      `Vissa år kommer vintern aldrig: ${n.vintrar - n.medVinter} av ${n.vintrar} vintrar 1991–2020 saknade meteorologisk vinter ${vidT}.`,
      `Den meteorologiska vintern är inte självklar; den uteblev ${st(n.vintrar - n.medVinter, "gång", "gånger")} på ${n.vintrar} år ${vidT}.`);
    if (n.ankomstMedian != null) {
      const d = n.ankomstMedian, dt = sasongsdagText(d);
      if (d <= 91) add("vinter", 1.1, `Vintern kommer redan i oktober, normalt runt ${dt} ${vidT}.`, `Meteorologisk vinter brukar råda från ${dt}, redan på hösten.`);
      else if (d <= 121) add("vinter", 0.7, `Meteorologisk vinter kommer normalt i november, runt ${dt}.`, `Mediandatum för vinterns ankomst ${vidT} är ${dt}.`, `Runt ${dt} brukar fem dygn i rad med minusgrader inleda vintern.`);
      else if (d <= 152) add("vinter", 0.6, `Vintern anländer normalt i december, runt ${dt}.`, `Mediandagen för meteorologisk vinter är ${dt} ${vidT}.`, `Först runt ${dt} brukar vintern komma enligt SMHI:s definition.`);
      else add("vinter", 0.9, `Vintern kommer sent, i median först ${dt}.`, `Meteorologisk vinter dröjer normalt till ${dt}.`);
      if (fn2 != null && N?.egen) {
        const df = d - fn2;
        if (df >= 14) add("vinter", 0.7, `Snön kommer i regel ${st(df, "dag", "dagar")} före den meteorologiska vintern, så den första snön smälter ofta bort igen.`, `Första snön faller normalt långt innan vintern: ${st(df, "dag", "dagar")} tidigare.`);
        else if (df <= -14) add("vinter", 0.7, `Kylan kommer före snön: vintern anländer i median ${st(-df, "dag", "dagar")} innan första snön.`, `Här är det ofta frusen barmark först; den meteorologiska vintern kommer ${st(-df, "dag", "dagar")} före snön.`);
        else add("vinter", 0.4, `Vintern och den första snön kommer ungefär samtidigt, inom två veckor från varandra.`);
      }
    }
    const s10 = MV.senaste10;
    if (s10 && n.ankomstMedian != null && s10.ankomstMedian != null) {
      const df = s10.ankomstMedian - n.ankomstMedian;
      if (df >= 10) add("vinter", 0.8, `De senaste tio åren har vintern kommit senare, i median ${st(df, "dag", "dagar")} efter normalen.`, `Vinterns ankomst har förskjutits: ${sasongsdagText(s10.ankomstMedian)} de senaste tio åren mot ${sasongsdagText(n.ankomstMedian)} normalt.`);
      else if (df <= -10) add("vinter", 0.8, `Tvärtemot trenden har vintern kommit tidigare de senaste tio åren, runt ${sasongsdagText(s10.ankomstMedian)}.`);
    } else if (s10 && s10.medVinter < s10.vintrar) add("vinter", 0.6, `Under de senaste ${tal(s10.vintrar)} vintrarna uteblev den meteorologiska vintern ${st(s10.vintrar - s10.medVinter, "gång", "gånger")}.`);
    if (MV.utanVinter?.length && a >= 0.5) { const u = MV.utanVinter.at(-1); add("vinter", 0.5, `Senast vintern helt uteblev var ${u}/${String(u + 1).slice(2)}.`, `Vintern ${u}/${String(u + 1).slice(2)} kom aldrig någon meteorologisk vinter.`); }
    if (n.kallaDygn != null) {
      if (n.kallaDygn >= 150) add("vinter", 0.6, `En normal vinter har ${tal(n.kallaDygn)} dygn med dygnsmedel under noll, ungefär fem månader.`);
      else if (n.kallaDygn <= 40) add("vinter", 0.6, `Bara omkring ${tal(n.kallaDygn)} dygn per vinter har minusgrader i dygnsmedel.`, `Dygn med medeltemperatur under noll är få, runt ${tal(n.kallaDygn)} en normal vinter.`);
      else add("vinter", 0.3, `Normalt har ${tal(n.kallaDygn)} dygn per vinter ett dygnsmedel på noll eller lägre.`, `Ungefär ${tal(n.kallaDygn)} dygn med minusgrader i dygnsmedel ger en vanlig vinter.`);
    }
    if (MV.tidigast) add("vinter", 0.3, `Tidigast kom vintern ${datumText(MV.tidigast)}.`, `Rekordtidig vinter: ${datumText(MV.tidigast)}.`);
  }
  if (NB?.normal && [10, 11, 0, 1, 2].every((m) => NB.normal[m] != null)) {
    const v = [10, 11, 0, 1, 2].map((m) => NB.normal[m]), sum = Math.round(v.reduce((x, y) => x + y, 0));
    const vidN = NB.km >= 1 ? `vid ${NB.namn} (${km(NB.km)} bort)` : `vid ${NB.namn}`;
    const blotast = [10, 11, 0, 1, 2].map((m) => [NB.normal[m], MANADER[m]]).sort((a, b) => b[0] - a[0])[0];
    if (sum >= 400) add("nbd", 1.1, `Vinterhalvåret är blött: november–mars ger normalt ${tal(sum)} mm nederbörd ${vidN}.`, `Hela ${tal(sum)} mm nederbörd faller november–mars ett normalår ${vidN}.`);
    else if (sum >= 250) add("nbd", 0.6, `November–mars faller normalt ${tal(sum)} mm nederbörd ${vidN}.`, `Nederbörden under vinterhalvåret är ${tal(sum)} mm i medeltal 1991–2020 ${vidN}.`, `Ett normalt vinterhalvår ger ${tal(sum)} mm regn och snö ${vidN}.`);
    else if (sum >= 170) add("nbd", 0.6, `Vintrarna är ganska torra, med ${tal(sum)} mm nederbörd november–mars ${vidN}.`, `Från november till mars kommer i medeltal ${tal(sum)} mm ${vidN}.`);
    else add("nbd", 1, `Här är vintrarna torra: bara ${tal(sum)} mm faller november–mars ${vidN}.`, `Med ${tal(sum)} mm under vinterhalvåret är vintrarna torra här.`);
    add("nbd", 0.3, `Blötast av vintermånaderna är ${blotast[1]}, med ${tal(Math.round(blotast[0]))} mm.`, `Mest nederbörd av vintermånaderna får ${blotast[1]} (${tal(Math.round(blotast[0]))} mm).`);
    if (T?.normal) {
      const kalla = [10, 11, 0, 1, 2].filter((m) => T.normal[m] != null && T.normal[m] <= -3).length;
      const milda = [10, 11, 0, 1, 2].filter((m) => T.normal[m] != null && T.normal[m] > 0).length;
      if (kalla >= 4) add("nbd", 0.6, `Eftersom ${tal(kalla)} av de fem vintermånaderna har under minus tre grader i medeltal faller vinterns nederbörd till största delen som snö (uppskattning ur månadsmedlen).`);
      else if (milda >= 3) add("nbd", 0.8, `Med plusgrader i medeltal ${tal(milda)} av fem vintermånader faller mycket av nederbörden som regn (uppskattning ur månadsmedlen).`);
      else add("nbd", 0.4, `Temperaturen ligger nära noll stora delar av vintern, så nederbörden kommer både som regn och snö (uppskattning).`);
    }
    if (NB.manadMax && NB.vintrar >= 30) add("nbd", 0.4, `Blötaste vintermånaden i serien är ${MANADER[+NB.manadMax.manad.slice(5, 7) - 1]} ${NB.manadMax.manad.slice(0, 4)} med ${tal(Math.round(NB.manadMax.v))} mm.`, `Rekordet för en vintermånad är ${tal(Math.round(NB.manadMax.v))} mm, satt ${MANADER[+NB.manadMax.manad.slice(5, 7) - 1]} ${NB.manadMax.manad.slice(0, 4)}.`);
    const dc = NB.decennier ?? [], f = dc.find((x) => x.dec === 1960) ?? dc[0], l = dc.find((x) => x.dec === 2010);
    if (f && l && f !== l && f.v > 0) {
      const pr = Math.round(((l.v - f.v) / f.v) * 100);
      if (pr >= 15) add("nbd", 0.7, `Vintrarna har blivit blötare: december–februari gav ${tal(Math.round(l.v))} mm på 2010-talet mot ${tal(Math.round(f.v))} mm på ${f.dec}-talet.`);
      else if (pr <= -15) add("nbd", 0.7, `Vintrarna har blivit torrare, ${tal(Math.round(l.v))} mm december–februari på 2010-talet mot ${tal(Math.round(f.v))} mm på ${f.dec}-talet.`);
    }
  }
  // Snödjupsstationens flyttar (positionslistan i SMHI:s metadata för snödjup).
  const pos = (K?.positioner ?? []).filter((x) => x.fran);
  if (pos.length >= 2) {
    const flytt = pos.slice(1).filter((x, i) => Math.abs(x.hojd - pos[i].hojd) >= 5 || avstandKm({ lat: x.lat, lon: x.lon }, { lat: pos[i].lat, lon: pos[i].lon }) >= 0.3);
    if (flytt.length) {
      const sen = flytt.at(-1), fore = pos[pos.indexOf(sen) - 1];
      add("historik", 0.7,
        `Mätplatsen har flyttats ${st(flytt.length, "gång", "gånger")}, senast ${sen.fran.slice(0, 4)}${Math.abs(sen.hojd - fore.hojd) >= 5 ? ` från ${tal(fore.hojd)} till ${tal(sen.hojd)} meter över havet` : ""}.`,
        `Enligt SMHI:s stationsuppgifter står mätningen sedan ${sen.fran.slice(0, 4)} på en ny plats${flytt.length > 1 ? `, efter ${st(flytt.length, "flytt", "flyttar")} totalt` : ""}.`);
    }
  } else if (pos.length === 1 && s.fran && +s.fran.slice(0, 4) < 1990) add("historik", 0.5, `Stationen har stått på samma plats sedan ${pos[0].fran.slice(0, 4)} enligt SMHI:s positionsuppgifter.`);
  return F;
}
const lista2 = (a) => (a.length <= 1 ? a.join("") : `${a.slice(0, -1).join(", ")} och ${a.at(-1)}`);

// ---------------------------------------------------------------- rubriker
function rubriker(p) {
  const s = p.s, st0 = s.stat, nu = s.senaste, N = normalInfo(p), ns = N?.stat, io = iOrt(p.namn), ort = p.namn;
  const f7 = vardeFore(s, 7), d7 = nu && f7 != null ? nu.cm - f7 : 0;
  const R = {};
  R.dag = nu && nu.cm >= 1 && d7 >= 3 ? `Snödjupet ökar ${io}` : nu && d7 <= -3 ? `Snödjupet minskar ${io}` : nu && nu.cm < 1 && s.serie.slice(-21).every(([, v]) => v < 1) ? `Snödjup ${io}: barmark` : `${ort}: snödjup dag för dag`;
  const fs = s.sasong?.forstaSno, fn = ns?.forstaSnodag;
  R.hittills = !forstaKand(s) ? `Vintern ${sasongText(+UPPDATERAD.slice(0, 4) - (+UPPDATERAD.slice(5, 7) < 8 ? 1 : 0))} hittills`
    : fs && fn != null && fn - sasongsdag(fs) >= 10 ? `Tidig snö ${io}` : fs && fn != null && sasongsdag(fs) - fn >= 10 ? `Sen snö ${io}`
    : !fs ? `Väntan på snön ${io}` : `Vinterns snö ${io} hittills`;
  const topp = ns?.halvmanad ? ns.halvmanad.map((x, h) => ({ h, x })).filter((y) => y.x).sort((a, b) => b.x.medianCm - a.x.medianCm)[0] : null;
  R.normal = !ns ? null : !N.egen ? (s.namn.startsWith(N.s.namn) ? `Normal vinter enligt den manuella stationen` : `Normal vinter enligt ${N.s.namn}`) : ns.snodagarPerSasong >= 180 ? `Snö mer än halva året` : ns.snodagarPerSasong <= 45 ? `Kort snösäsong ${io}` : topp?.x.medianCm >= 1 ? `Djupast snö i ${MANADER[topp.h >> 1]}` : `Normal vinter ${io}`;
  R.forsta = fn != null ? (hash(p.slug) % 3 === 0 ? `När kommer snön till ${ort}?` : `Snön kommer runt ${sasongsdagText(fn)}`) : `När kommer snön till ${ort}?`;
  const lh = lanMedian("hojd", s), ls = ns ? lanMedian("snodagar", N.s) : null;
  R.jamf = lh != null && s.hojd - lh >= 100 ? `Högre upp än länet` : lh != null && lh - s.hojd >= 100 ? `Lägre än länet i övrigt` : ls != null && ns?.snodagarPerSasong - ls >= 15 ? `Fler snödagar än länet` : ls != null && ls - ns?.snodagarPerSasong >= 15 ? `Färre snödagar än länet` : `${ort} mot länet och landet`;
  R.djup = (ns?.dagar50 ?? 0) > 0 ? `Halvmeterdjup snö ${io}` : (ns?.dagar25 ?? 0) >= 20 ? `Djup snö ${io}` : `Hur djup blir snön?`;
  const sort = [...(st0?.sasonger ?? [])].sort((a, b) => a.s - b.s), h = sort.length >> 1;
  const trend = sort.length >= 10 ? median(sort.slice(-h).map((v) => v.snodagar)) - median(sort.slice(0, h).map((v) => v.snodagar)) : 0;
  R.vintrar = trend <= -10 ? `Färre snödagar än förr` : trend >= 10 ? `Fler snödagar senare år` : `Vinter för vinter ${io}`;
  R.punkter = `Samma datum tidigare vintrar`;
  const vj = ns?.vitJul?.andel;
  R.jul = vj == null ? null : vj >= 70 ? `Oftast vit jul ${io}` : vj <= 30 ? `Sällan vit jul ${io}` : `Vit jul ${io}?`;
  R.rekord = st0?.rekord ? (hash(p.slug + "r") % 2 ? `Rekordsnön kom i ${MANADER[+st0.rekord.datum.slice(5, 7) - 1]}` : `Snödjupsrekord vid ${s.namn}`) : null;
  const ok = st0?.storstaOkning, lt = st0?.langstaTacke, dec = (st0?.decennier ?? []).filter((x) => x.vintrar >= 5);
  const dd = dec.length >= 3 && dec.at(-1).dec >= 2010 ? dec.at(-1).snodagar - dec[0].snodagar : 0;
  R.arkiv = dd <= -25 ? `Snödagar per decennium ${io}` : lt?.dagar >= 200 ? `Längsta snötäcket ${io}` : ok?.cm >= 40 ? `Rekordsnöfallet ${io}` : lt && lt.dagar < 40 ? `Kortlivat snötäcke ${io}` : ok?.cm >= 25 ? `Största snöfallet ${io}` : `Nysnö och snötäcke ${io}`;
  const far = s.fran ? +s.fran.slice(0, 4) : null;
  R.historik = far == null ? null : far < 1900 ? `Snömätning sedan 1800-talet` : far >= 2010 ? `En ung mätserie` : `Snödjup ${io} sedan ${far}`;
  const T = s.klimat?.temp, MV = s.klimat?.vinter, NB = s.klimat?.nbd;
  const j0 = T?.normal?.[0], dk = T?.decennier ?? [], dk60 = dk.find((x) => x.dec === 1960) ?? dk[0], dk10 = dk.find((x) => x.dec === 2010);
  R.temp = j0 == null ? null : dk60 && dk10 && dk10.v - dk60.v >= 2.5 ? `Mildare vintrar ${io}` : j0 >= 0.5 ? `Plusgrader mitt i vintern` : j0 <= -10 ? `Sträng vinterkyla ${io}` : j0 <= -5 ? `Kalla vintrar ${io}` : j0 >= -1.5 ? `Vinter kring nollan ${io}` : `Vintertemperatur ${io}`;
  const mvA = MV?.normal ? MV.normal.medVinter / MV.normal.vintrar : null, mvD = MV?.normal?.ankomstMedian;
  R.vinter = mvA == null ? null : mvA < 0.5 ? `Ingen riktig vinter ${io}?` : mvD != null && mvD <= 91 ? `Vintern kommer i oktober` : mvD != null && mvD > 152 ? `Sen vinter ${io}` : `När börjar vintern ${io}?`;
  const nbS = NB?.normal ? [10, 11, 0, 1, 2].reduce((a, m) => a + (NB.normal[m] ?? 0), 0) : null;
  R.nbd = nbS == null ? null : nbS >= 400 ? `Blöta vintrar ${io}` : nbS < 170 ? `Torra vintrar ${io}` : `Regn och snö ${io}`;
  R.orter = null; // sätts på sidan (listar orterna)
  R.grannar = `Snödjup vid stationerna runt ${s.namn}`;
  R.spar = null;
  return R;
}

// ---------------------------------------------------------------- ordning
function ordning(p, F) {
  const s = p.s, N = normalInfo(p), ns = N?.stat, nu = s.senaste;
  const f7 = vardeFore(s, 7);
  const v = {
    dag: nu ? Math.min(1.2, Math.abs(nu.cm - (f7 ?? nu.cm)) / 15) + 0.2 : 0,
    hittills: Math.max(0, ...F.hittills.map((x) => x.vikt)),
    normal: ns ? vikt("snodagar", ns.snodagarPerSasong, N.s) : 0,
    forsta: ns?.forstaSnodag != null ? vikt("forsta", ns.forstaSnodag, N.s) : 0,
    jamf: vikt("hojd", s.hojd, s),
    djup: ns?.dagar25 != null ? vikt("d25", ns.dagar25, N.s) : 0,
    vintrar: Math.max(0, ...F.vintrar.map((x) => x.vikt)) * 0.9,
    punkter: 0.15,
    jul: ns?.vitJul ? vikt("jul", ns.vitJul.andel, N.s) : 0,
    rekord: s.stat?.rekord ? vikt("rekord", s.stat.rekord.cm, s) : 0,
    arkiv: Math.max(0, ...F.arkiv.map((x) => x.vikt)) * 0.85,
    historik: Math.max(0, ...F.historik.map((x) => x.vikt)) * 0.7,
    temp: Math.max(0, ...F.temp.map((x) => x.vikt)),
    vinter: Math.max(0, ...F.vinter.map((x) => x.vikt)),
    nbd: Math.max(0, ...F.nbd.map((x) => x.vikt)) * 0.8,
    orter: p.orter.some((o) => o.typ === "skidort" && o.km > 3) ? 0.95 : 0.1,
  };
  return ordnaAvsnitt(["dag", "hittills", "normal", "forsta", "jamf", "djup", "vintrar", "punkter", "jul", "rekord", "arkiv", "historik", "temp", "vinter", "nbd", "orter", "grannar", "spar"], v, { sist: ["grannar", "spar"] });
}

// ---------------------------------------------------------------- tilldelning över alla sidor
// En mening är antingen en fakta i en av dess formuleringar, eller två fakta ur samma avsnitt sammanfogade ("och",
// semikolon). Sammanfogningarna ger många fler former, så att fler sidor får löptext utan att någon form passerar taket.
const BINDNING = [" och ", "; "];
const ihop = (a, b, namn) => {
  const forsta = b.split(" ")[0];
  const b2 = namn.has(forsta.replace(/[,:;.]$/, "")) || /^[A-ZÅÄÖ]{2,}/.test(forsta) ? b : b.charAt(0).toLowerCase() + b.slice(1);
  return [a.replace(/\.$/, ""), b2];
};
const UT = new Map();
{
  const forms = new Map();
  const ledig = (m) => (forms.get(normalForm(m)) ?? 0) < TAK;
  const ta = (m) => forms.set(normalForm(m), (forms.get(normalForm(m)) ?? 0) + 1);
  const per = PLATSER.map((p) => ({ p, F: fakta(p), namn: new Set([p.s.namn, ...p.s.namn.split(" "), ...p.orter.map((o) => o.namn), normalInfo(p)?.s.namn].filter(Boolean)) }));
  const text = new Map(PLATSER.map((p) => [p.slug, {}]));
  const kvar = new Map(); // slug|sek -> fakta som inte använts, starkast först
  const enheter = [];
  for (const { p, F, namn } of per) for (const [sek, lista] of Object.entries(F)) {
    if (!lista.length) continue;
    const l = lista.map((f, i) => ({ ...f, i })).sort((a, b) => b.vikt - a.vikt || a.i - b.i);
    kvar.set(`${p.slug}|${sek}`, l);
    enheter.push({ slug: p.slug, sek, namn, vikt: l[0].vikt });
    text.get(p.slug)[sek] = [];
  }
  enheter.sort((a, b) => b.vikt - a.vikt || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0) || (a.sek < b.sek ? -1 : 1));
  // Varv: varje avsnitt på varje sida får högst en ny mening per varv, starkaste avsnitten först.
  for (let varv = 0; varv < MAX_PER_AVSNITT; varv++) {
    for (const e of enheter) {
      const l = kvar.get(`${e.slug}|${e.sek}`);
      if (!l.length) continue;
      const f = l[0], start = hash(e.slug + e.sek + f.i) % f.v.length;
      const varianter = f.v.map((_, k) => f.v[(start + k) % f.v.length]);
      let vald = null, med = null;
      // 1) ensam formulering
      for (const m of varianter) if (ledig(m)) { vald = m; break; }
      // 2) ihop med en annan fakta i samma avsnitt, i båda ordningarna
      if (!vald) {
        sok: for (const g of l.slice(1)) for (const ma of varianter) for (const mb of g.v) for (const [x, y] of [[ma, mb], [mb, ma]]) for (const bind of BINDNING) {
          const [a, b] = ihop(x, y, e.namn);
          const m = `${a}${bind}${b}`;
          if (m.split(/\s+/).length <= 48 && ledig(m)) { vald = m; med = g; break sok; }
        }
      }
      if (!vald) { l.shift(); continue; }
      ta(vald);
      text.get(e.slug)[e.sek].push({ i: Math.min(f.i, med?.i ?? f.i), m: vald });
      l.splice(l.indexOf(f), 1);
      if (med) l.splice(l.indexOf(med), 1);
    }
  }
  for (const { p, F } of per) {
    const t = text.get(p.slug);
    // Meningarna i avsnittet i den ordning faktan räknades upp (läsordning), inte i viktordning.
    for (const k of Object.keys(t)) t[k] = t[k].sort((a, b) => a.i - b.i).map((x) => x.m);
    UT.set(p.slug, { ordning: ordning(p, F), rubrik: rubriker(p), text: t });
  }
}
/** { ordning: [avsnitts-id], rubrik: { id: text|null }, text: { id: [meningar] } } för ortssidan. */
export const avsnittFor = (p) => UT.get(p.slug);
