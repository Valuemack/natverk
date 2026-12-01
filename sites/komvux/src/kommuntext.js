// komvux.nu: brödtext för kommunsidorna, räknad ur Skolverkets kommunala jämförelsetal och Skolenhetsregistret.
// Varje mening väljs av kommunens egna värden (nivå mot riket, plats i länet, grannkommunen), så texten skiljer sig
// åt där siffrorna skiljer sig åt. Sajtens egen text – inget här hör hemma i packages/core.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { FOLKMANGD } from "@natverk/core/folkmangd.js";
import { FOLK_SVERIGE } from "@natverk/core/katalog.js";

const STAT = JSON.parse(readFileSync(resolve(process.cwd(), "../skolor/data/kommunstatistik.json"), "utf8")).kommuner;
const RK = STAT["00"].komvux, RS = STAT["00"].sfi;

const tal = (v, d = 1) => Number(v).toLocaleString("sv-SE", { maximumFractionDigits: d });
const pc = (v) => `${tal(v)} %`;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const lista = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} och ${xs.at(-1)}`);
const ORDTAL = { 2: "andra", 3: "tredje", 4: "fjärde", 5: "femte", 6: "sjätte", 7: "sjunde", 8: "åttonde", 9: "nionde", 10: "tionde" };
/** "var tredje" när andelen ligger nära 1/n, annars null. */
const varNte = (p) => { const n = Math.round(100 / p); return ORDTAL[n] && Math.abs(100 / n - p) <= 100 / n * 0.12 ? `var ${ORDTAL[n]}` : null; };
/** Bråkord för andelar som ligger nära ett jämnt bråk. */
const brak = (p) => [[48, 53, "ungefär hälften"], [31, 35, "ungefär en tredjedel"], [64, 69, "ungefär två tredjedelar"], [23, 27, "ungefär en fjärdedel"], [73, 77, "ungefär tre fjärdedelar"], [18.5, 21.5, "ungefär en femtedel"], [8.5, 11.5, "ungefär en tiondel"]].find(([a, b]) => p >= a && p <= b)?.[2] ?? null;

// Alla 290 kommuner (även de utan egen skolenhet) för placeringar i län och riket.
const RADER = Object.entries(STAT).filter(([kod]) => kod !== "00").map(([kod, v]) => {
  const folk = FOLKMANGD[v.namn] ?? null, kv = v.komvux ?? {}, sf = v.sfi ?? {};
  const tot = kv.elever_grundlaggande != null && kv.elever_gymnasial != null ? kv.elever_grundlaggande + kv.elever_gymnasial : null;
  return {
    kod, lanKod: kod.slice(0, 2), namn: v.namn, kv, sf, tot,
    perTusen: tot != null && folk ? (tot / folk) * 1000 : null,
    sfiPerTusen: sf.elever != null && folk ? (sf.elever / folk) * 1000 : null,
    grundAndel: tot ? (kv.elever_grundlaggande / tot) * 100 : null,
  };
});
const RIKS = {
  perTusen: ((RK.elever_grundlaggande + RK.elever_gymnasial) / FOLK_SVERIGE) * 1000,
  sfiPerTusen: (RS.elever / FOLK_SVERIGE) * 1000,
  grundAndel: (RK.elever_grundlaggande / (RK.elever_grundlaggande + RK.elever_gymnasial)) * 100,
};
const radFor = (k) => RADER.find((r) => r.kod === k.enheter[0]?.kommunkod) ?? null;
/** Placering bland kommunerna i urvalet: forst/sist räknar lika värden som delad plats. */
const placering = (rad, f, urval) => {
  const v = f(rad); if (v == null) return null;
  const l = urval.filter((x) => f(x) != null);
  return { plats: 1 + l.filter((x) => f(x) > v).length, av: l.length, forst: l.every((x) => f(x) <= v), sist: l.every((x) => f(x) >= v) };
};
const iLanet = (rad) => RADER.filter((x) => x.lanKod === rad.lanKod);

const f = {
  per: (r) => r.perTusen, grund: (r) => r.grundAndel, distG: (r) => r.kv.andel_distans_gymnasial ?? null,
  sfiPer: (r) => r.sfiPerTusen, godk: (r) => r.sf.andel_godkanda_av_avslutade_eller_avbrutna ?? null,
};

/** Stycket om hur många som läser komvux, nivåerna, inflyttade elever och könsfördelning. */
function elever(k, rad, lan) {
  const ut = [];
  const a = tal(rad.perTusen), b = tal(RIKS.perTusen), q = rad.perTusen / RIKS.perTusen;
  const pl = placering(rad, f.per, iLanet(rad));
  const ln = lan?.namn ?? "länet";
  if (rad.perTusen != null) {
    const del1 = q >= 1.4 ? `Komvux i ${k.namn} har ${a} elever per 1 000 invånare, betydligt fler än landet som helhet (${b})`
      : q >= 1.1 ? `${k.namn} har ${a} komvuxelever per 1 000 invånare, något fler än rikets ${b}`
      : q >= 0.9 ? `Antalet elever motsvarar ${a} per 1 000 invånare, ungefär som rikets ${b}`
      : q >= 0.65 ? `Räknat per 1 000 invånare har kommunens komvux ${a} elever, färre än rikets ${b}`
      : `Komvux i ${k.namn} har bara ${a} elever per 1 000 invånare, långt under rikets ${b}`;
    const del2 = !pl || pl.av < 3 ? ""
      : pl.forst ? `, och ingen annan kommun i ${ln} har fler elever i förhållande till folkmängden`
      : pl.sist ? `, och ingen kommun i ${ln} har färre i förhållande till folkmängden`
      : pl.plats <= 3 ? `. Bara ${pl.plats === 2 ? "en kommun" : "två kommuner"} i ${ln} har fler`
      : pl.plats >= pl.av - 2 ? `. Det är nära botten i ${ln}, plats ${pl.plats} av ${pl.av}`
      : pl.plats <= pl.av / 3 ? `. Det hör till de högre talen i ${ln}, plats ${pl.plats} av ${pl.av}`
      : pl.plats > (pl.av * 2) / 3 ? `. I ${ln} hamnar kommunen bland de lägre, på plats ${pl.plats} av ${pl.av}`
      : pl.plats <= pl.av / 2 ? `. Kommunen ligger strax över mitten i ${ln} (plats ${pl.plats} av ${pl.av})`
      : `. Bland kommunerna i ${ln} är det plats ${pl.plats} av ${pl.av}, strax under mitten`;
    ut.push(`${del1}${del2}.`);
    if (k.enheter.some((e) => e.extra?.huvudmanstyp === "kommunalförbund")) ut.push("Talen per invånare blir svåra att jämföra när ett kommunalförbund driver utbildningen för flera kommuner, eftersom eleverna då kan redovisas på en annan av förbundets kommuner.");
  }
  if (rad.grundAndel != null) {
    const g = rad.grundAndel, r = RIKS.grundAndel, d = g - r;
    ut.push(d >= 8 ? `En stor del av eleverna läser på grundläggande nivå, ${pc(g)} mot ${pc(r)} i riket. Grundläggande nivå motsvarar grundskolans ämnen.`
      : d >= 3 ? `Grundläggande nivå väger lite tyngre än i landet: ${pc(g)} av eleverna läser där, jämfört med ${pc(r)}.`
      : d >= 1 ? `Något fler än i riket läser på grundläggande nivå, ${pc(g)}.`
      : d > -1 ? `Fördelningen mellan nivåerna är nästan densamma som i riket, med ${pc(g)} på grundläggande nivå.`
      : d > -3 ? `Något färre än i riket läser på grundläggande nivå, ${pc(g)}, och resten på gymnasial.`
      : d > -8 ? `Tyngdpunkten ligger på gymnasial nivå; ${pc(g)} av eleverna läser grundläggande kurser (riket ${pc(r)}).`
      : `Nästan alla läser på gymnasial nivå. Grundläggande nivå står för ${pc(g)} av eleverna, mot ${pc(r)} i landet.`);
  }
  const fa = rad.kv.andel_fran_annan_kommun_gymnasial;
  if (fa != null) {
    const n = varNte(fa);
    ut.push(fa >= 40 ? `Hela ${pc(fa)} av eleverna på gymnasial nivå kom från andra kommuner, så utbildningen i ${k.namn} används av många som bor på annat håll.`
      : fa >= 27 ? `${n ? `Ungefär ${n} elev` : `En stor andel`} på gymnasial nivå kom från en annan kommun (${pc(fa)}), fler än i riket (${pc(RK.andel_fran_annan_kommun_gymnasial)}).`
      : fa >= RK.andel_fran_annan_kommun_gymnasial ? `Andelen elever från andra kommuner, ${pc(fa)}, ligger strax över riksnivån på ${pc(RK.andel_fran_annan_kommun_gymnasial)}.`
      : fa >= 14 ? `${n ? `Ungefär ${n} elev på gymnasial nivå` : `${pc(fa)} av eleverna på gymnasial nivå`} hade en annan hemkommun${n ? ` (${pc(fa)})` : ""}, något färre än i riket.`
      : fa >= 9 ? `Få elever kommer utifrån: ${pc(fa)} av dem på gymnasial nivå hade en annan hemkommun.`
      : fa >= 5 ? `Ytterst få elever på gymnasial nivå, ${pc(fa)}, kom från en annan kommun.`
      : `Nästan alla elever på gymnasial nivå är kommunens egna invånare; ${pc(fa)} kom från en annan kommun.`);
  }
  const w = rad.kv.andel_kvinnor_gymnasial;
  if (w != null) {
    ut.push(w >= 70 ? `Kvinnorna dominerar tydligt, ${pc(w)} av eleverna på gymnasial nivå.`
      : w >= 67.5 ? `Kvinnorna är i klar majoritet med ${pc(w)} på gymnasial nivå (riket ${pc(RK.andel_kvinnor_gymnasial)}).`
      : w >= 65 ? `Andelen kvinnor på gymnasial nivå, ${pc(w)}, är något högre än i riket.`
      : w >= 60 ? null // som i riket – inget att säga
      : w >= 55 ? `Kvinnorna är färre än i landet i stort, ${pc(w)} av eleverna på gymnasial nivå mot ${pc(RK.andel_kvinnor_gymnasial)}.`
      : `Könsfördelningen är jämnare än i riket: ${pc(w)} kvinnor på gymnasial nivå, mot ${pc(RK.andel_kvinnor_gymnasial)}.`);
  }
  return ut.filter(Boolean);
}

/** Distans och anordnare. */
function distans(k, rad, lan) {
  const ut = [];
  const d = rad.kv.andel_distans_gymnasial, r = RK.andel_distans_gymnasial;
  const ln = lan?.namn ?? "länet";
  if (d != null) {
    const n = varNte(d), br = brak(d);
    ut.push(d === 0 ? `Skolverket redovisar inga distansstudier på gymnasial nivå i ${k.namn}, så undervisningen sker på plats.`
      : d >= 60 ? `Distans är huvudspåret: ${pc(d)} av eleverna på gymnasial nivå läste på distans, långt över rikets ${pc(r)}.`
      : d >= 50 ? `Mer än hälften av eleverna på gymnasial nivå, ${pc(d)}, läste på distans.`
      : d > r * 1.15 ? `Distans är vanligt: ${br ?? pc(d)} av eleverna på gymnasial nivå läste på distans${br ? ` (${pc(d)})` : ""}, jämfört med ${pc(r)} i riket.`
      : d >= r * 0.85 ? `${n ? `Ungefär ${n} elev` : `${pc(d)} av eleverna`} på gymnasial nivå läste på distans${n ? ` (${pc(d)})` : ""}, i nivå med riket.`
      : d >= r * 0.5 ? `${pc(d)} av gymnasieeleverna på komvux läste på distans, under rikets ${pc(r)}.`
      : `Distans är ovanligt i ${k.namn}: ${pc(d)} av eleverna på gymnasial nivå läste på distans, mot ${pc(r)} i riket.`);
    const pl = placering(rad, f.distG, iLanet(rad));
    if (pl && pl.av >= 3 && d > 0) ut.push(pl.forst ? `Ingen annan kommun i ${ln} har högre andel.` : pl.sist ? `Det är lägst i ${ln}.` : null);
    const dg = rad.kv.andel_distans_grundlaggande;
    if (dg != null) ut.push(dg === 0 ? "På grundläggande nivå läste ingen på distans."
      : dg > d + 5 ? `På grundläggande nivå är distans ännu vanligare, ${pc(dg)}.`
      : dg < d / 2 ? `På grundläggande nivå är andelen betydligt lägre, ${pc(dg)}.`
      : null);
    if (d > 0 && d < r * 0.5) ut.push("Vill du läsa på distans är det därför klokt att fråga kommunens studievägledare vilka kurser som går att läsa så.");
  }
  const a = rad.kv.andel_annan_anordnare_gymnasial, ra = RK.andel_annan_anordnare_gymnasial;
  if (a != null) {
    ut.push(a === 0 ? `All undervisning på gymnasial nivå sker i kommunens egen regi.`
      : a < 20 ? `Kommunen undervisar de flesta själv; ${pc(a)} av eleverna på gymnasial nivå läste hos en annan anordnare.`
      : a < 45 ? `${pc(a)} av eleverna på gymnasial nivå läste hos en annan anordnare än kommunen, färre än rikets ${pc(ra)}.`
      : a <= 60 ? `Ungefär hälften av eleverna på gymnasial nivå, ${pc(a)}, läste hos en annan anordnare än kommunen.`
      : a < 75 ? `Kommunen köper en stor del av utbildningen: ${pc(a)} av eleverna på gymnasial nivå läste hos en annan anordnare (riket ${pc(ra)}).`
      : `Nästan all utbildning på gymnasial nivå är upphandlad; ${pc(a)} av eleverna läste hos en annan anordnare än kommunen.`);
  }
  return ut.filter(Boolean);
}

/** Anordnare på entreprenad enligt Skolenhetsregistret, med vilka nivåer de har. */
function anordnarText(anordnare) {
  const ut = [];
  const namn = anordnare.map((x) => esc(x.anordnare));
  if (namn.length === 1) ut.push(`Enda anordnaren på entreprenad i Skolenhetsregistret är ${namn[0]}.`);
  else if (namn.length >= 2 && namn.length <= 3) ut.push(`Skolenhetsregistret anger ${lista(namn)} som anordnare på entreprenad.`);
  else if (namn.length > 3) ut.push(`Skolenhetsregistret listar ${namn.length} anordnare på entreprenad, däribland ${lista(namn.slice(0, 3))}.`);
  const sfiHos = anordnare.filter((x) => x.nivaer?.includes("sfi")).map((x) => esc(x.anordnare));
  if (sfiHos.length && sfiHos.length < anordnare.length) ut.push(`Sfi finns hos ${lista(sfiHos)}${sfiHos.length === 1 ? ", de övriga har andra nivåer" : ""}.`);
  else if (sfiHos.length > 1) ut.push("Alla har sfi bland sina utbildningar.");
  return ut;
}

/** Sfi: omfattning, resultat, avbrott, distans och anordnare. */
function sfi(k, rad, lan) {
  const ut = [], s = rad.sf, ln = lan?.namn ?? "länet";
  if (rad.sfiPerTusen != null) {
    const a = tal(rad.sfiPerTusen), b = tal(RIKS.sfiPerTusen), q = rad.sfiPerTusen / RIKS.sfiPerTusen;
    ut.push(q >= 1.5 ? `${k.namn} har många sfi-elever, ${a} per 1 000 invånare mot ${b} i riket.`
      : q >= 1.1 ? `Antalet sfi-elever motsvarar ${a} per 1 000 invånare, något över riket (${b}).`
      : q >= 0.9 ? `Med ${a} sfi-elever per 1 000 invånare ligger kommunen nära riksgenomsnittet.`
      : q >= 0.75 ? `Sfi-eleverna är ${a} per 1 000 invånare, färre än rikets ${b}.`
      : q >= 0.6 ? `Med ${a} sfi-elever per 1 000 invånare har kommunen klart färre än riket.`
      : `Sfi är litet räknat på folkmängden: ${a} elever per 1 000 invånare (riket ${b}).`);
  }
  const g = s.andel_godkanda_av_avslutade_eller_avbrutna, rg = RS.andel_godkanda_av_avslutade_eller_avbrutna;
  if (g != null) {
    ut.push(g >= 70 ? `Resultaten är mycket starka: ${pc(g)} av de avslutade eller avbrutna kurserna slutade med godkänt betyg.`
      : g >= 65 ? `Resultaten är starka: ${pc(g)} av de avslutade eller avbrutna kurserna slutade med godkänt betyg, mot ${pc(rg)} i riket.`
      : g >= 60 ? `${pc(g)} av kurserna som avslutades eller avbröts gav godkänt, bättre än rikets ${pc(rg)}.`
      : g >= 56 ? `Andelen godkända är något högre än i riket, ${pc(g)} av de avslutade eller avbrutna kurserna.`
      : g >= 48 ? `Andelen godkända, ${pc(g)}, ligger nära riket (${pc(rg)}).`
      : g >= 40 ? `Färre klarar kurserna än i riket: ${pc(g)} godkända mot ${pc(rg)}.`
      : `Bara ${pc(g)} av de avslutade eller avbrutna kurserna gav godkänt, långt under rikets ${pc(rg)}.`);
    const pl = placering(rad, f.godk, iLanet(rad));
    if (pl && pl.av >= 3) ut.push(pl.forst ? `Ingen annan kommun i ${ln} har högre andel godkända.` : pl.sist ? `Ingen kommun i ${ln} har lägre andel godkända.` : null);
  }
  const av = s.andel_avbrutna;
  if (av != null) ut.push(av <= 30 ? `Avbrotten är relativt få, ${pc(av)} av kurserna.` : av >= 55 ? `Mer än hälften av kurserna avbröts (${pc(av)}), att jämföra med ${pc(RS.andel_avbrutna)} i riket.` : null);
  const sd = s.andel_distans;
  if (sd != null) ut.push(sd >= 20 ? `Sfi går också att läsa på distans, vilket ${pc(sd)} av eleverna gjorde.` : sd > 0 && sd < 5 ? `Nästan all sfi sker på plats, bara ${pc(sd)} på distans.` : null);
  const sa = s.andel_annan_anordnare;
  if (sa != null && sa > 0) ut.push(sa >= 50 ? `Merparten av sfi-eleverna, ${pc(sa)}, läste hos en annan anordnare än kommunen.` : `${pc(sa)} av sfi-eleverna läste hos en annan anordnare än kommunen.`);
  return ut.filter(Boolean);
}

/** Jämförelse med närmaste grannkommunen: tre värden, högre eller lägre. */
function grannText(k, rad, grannar) {
  const g = grannar.find((x) => radFor(x)); if (!g) return [];
  const gr = radFor(g), del = [];
  if (rad.perTusen != null && gr.perTusen != null) {
    const q = rad.perTusen / gr.perTusen;
    del.push(`${q > 1.05 ? "fler" : q < 0.95 ? "färre" : "ungefär lika många"} komvuxelever per invånare (${tal(rad.perTusen)} mot ${tal(gr.perTusen)} per 1 000)`);
  }
  const d1 = rad.kv.andel_distans_gymnasial, d2 = gr.kv.andel_distans_gymnasial;
  if (d1 != null && d2 != null) del.push(`${d1 - d2 > 2 ? "större" : d2 - d1 > 2 ? "mindre" : "ungefär samma"} andel distansstudier (${tal(d1)} mot ${pc(d2)})`);
  const s1 = f.godk(rad), s2 = f.godk(gr);
  if (s1 != null && s2 != null) del.push(`${s1 - s2 > 2 ? "fler" : s2 - s1 > 2 ? "färre" : "ungefär lika många"} godkända i sfi (${tal(s1)} mot ${pc(s2)})`);
  if (!del.length) return [];
  const ut = [`Jämfört med ${g.namn}, den närmaste grannkommunen, har ${k.namn} ${lista(del)}.`];
  // Vilken av kommunerna i tabellen har flest elever per invånare?
  const alla = [k, ...grannar].map((x) => ({ x, r: radFor(x) })).filter((o) => o.r?.perTusen != null);
  if (alla.length >= 4) {
    const top = alla.reduce((m, o) => (o.r.perTusen > m.r.perTusen ? o : m));
    const kv = rad.perTusen, tv = top.r.perTusen;
    ut.push(top.x === k ? `Av kommunerna i tabellen har ${k.namn} flest komvuxelever i förhållande till folkmängden.`
      : top.x === g ? `${g.namn} har också flest elever per invånare av kommunerna i tabellen.`
      : kv != null && tv >= kv * 2 ? `${top.x.namn} har mer än dubbelt så många komvuxelever per invånare (${tal(tv)} per 1 000) och ligger högst i tabellen.`
      : kv != null && tv < kv * 1.25 ? `${top.x.namn} ligger högst i tabellen, men bara något över ${k.namn}, med ${tal(tv)} elever per 1 000 invånare.`
      : top.x.lanSlug !== k.lanSlug ? `Högst i tabellen ligger ${top.x.namn} i ${top.x.lan} med ${tal(tv)} elever per 1 000 invånare.`
      : `Högst i tabellen ligger ${top.x.namn} med ${tal(tv)} elever per 1 000 invånare.`);
  }
  return ut;
}

/** Vem som driver skolenheterna: kommunalförbund, region eller fristående. */
function huvudman(k, kat) {
  const ut = [];
  const kf = [...new Set(k.enheter.filter((e) => e.extra?.huvudmanstyp === "kommunalförbund" && e.kedja).map((e) => e.kedja))];
  for (const namn of kf) {
    const andra = kat.kommuner.filter((x) => x !== k && x.enheter.some((e) => e.kedja === namn && e.extra?.huvudmanstyp === "kommunalförbund")).map((x) => x.namn);
    const egna = k.enheter.filter((e) => e.kedja === namn).length;
    ut.push(`${egna === k.enheter.length ? (egna === 1 ? "Enheten" : "Alla enheterna") : `${egna} av enheterna`} i ${k.namn} har ${esc(namn.replace(/,.*$/, ""))} som huvudman, ett kommunalförbund${andra.length ? ` som enligt registret också har enheter i ${lista(andra)}` : ""}.`);
  }
  const region = k.enheter.filter((e) => e.extra?.huvudmanstyp === "region");
  if (region.length) ut.push(`${lista(region.map((e) => esc(e.namn)))} drivs av en region${region.every((e) => e.extra?.ovriga_skolformer?.includes("GY")) ? " och hör ihop med en gymnasieskola" : ""}.`);
  const ensk = k.enheter.filter((e) => e.extra?.huvudmanstyp === "enskild");
  if (ensk.length) ut.push(`${lista(ensk.map((e) => esc(e.namn)))} är ${ensk.length === 1 ? "fristående" : "fristående enheter"} med enskild huvudman.`);
  // Enheter som tillkommit de senaste åren (registret startade 2013, så äldre datum säger inget).
  const nya = k.enheter.filter((e) => (e.extra?.startdatum ?? "") >= "2023").sort((a, b) => b.extra.startdatum.localeCompare(a.extra.startdatum));
  const MAN = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];
  if (nya.length === 1) ut.push(`${esc(nya[0].namn)} är den nyaste i registret, med startdatum i ${MAN[+nya[0].extra.startdatum.slice(5, 7) - 1]} ${nya[0].extra.startdatum.slice(0, 4)}.`);
  else if (nya.length > 1) ut.push(`${nya.length} av enheterna har registrerats sedan 2023, senast ${esc(nya[0].namn)} (${nya[0].extra.startdatum.slice(0, 4)}).`);
  return ut;
}

/** Hela kommuntexten. Returnerar stycken (html) per avsnitt; tomma avsnitt utelämnas av sidan. */
export function kommunText(k, { kat, lan, grannar, anordnare }) {
  const rad = radFor(k);
  if (!rad) return { intro: huvudman(k, kat), komvux: [], distans: [], sfi: [], grannar: [], anordnare: anordnarText(anordnare) };
  return {
    intro: huvudman(k, kat),
    komvux: elever(k, rad, lan),
    distans: distans(k, rad, lan),
    anordnare: anordnarText(anordnare),
    sfi: sfi(k, rad, lan),
    grannar: grannText(k, rad, grannar),
  };
}
