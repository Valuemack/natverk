// Meningar som väljs efter vad som sticker ut på just den här kommunen eller det här länet.
// Ägarens regel 2026-12-09: samma meningstyp på högst cirka 3 % av sidorna. Varje kandidat har en typ och ett värde
// (hur mycket den säger om området, jämfört med riket). Bland alla kommun- och länssidor får bara de MAX_PER_TYP
// sidor där typen säger mest använda den. Ingen mening skrivs utan belagd siffra från OSM, Trafikanalys eller SCB.
import { ST, KOMMUNER_MED_SIDA, KAT, RIKET, VAGAR, DC, PLATSER, orterI, lanFor, narmasteDc, avstandKm, rakna, sumUttag, tal, procent, lista, st, kommunNamn, ortFor } from "./site.js";

const MAX_PER_TYP = 3;
const MAX_PER_SIDA = 4;
const r = RIKET;
const andel = (a, b) => (b ? a / b : 0);
const dcAndelRiket = andel(r.dc, r.n), hpcAndelRiket = andel(r.hpc, r.n);
const elAndelRiket = andel(r.bilar.el, r.bilar.alla);
const tillvaxtRiket = andel(r.bilar.el, r.bilar.elForra) - 1;
const perStRiket = andel(r.bilar.el, r.n);
const per10kRiket = andel(r.n * 1e4, r.folk);
const nyregRiket = andel(r.bilar.elNyreg, r.bilar.allaNyreg);
const p = (x) => `${tal(x * 100)} %`;
const ARTAL = 2025;

/** Ett område: kommun (med egen sida) eller län. */
function omrade(x, slag) {
  const n = x.enheter.length;
  return {
    id: `${slag}:${x.slug}`, slag, x, namn: x.namn, n,
    // Länets kortform ("Stockholm") används inte när den är samma som en kommuns namn.
    i: slag === "kommun" ? `i ${x.namn}` : `i ${x.kortForm && !KAT.kommuner.some((k) => k.namn === x.kortForm) ? x.kortForm : x.namn}`,
    har: slag === "kommun" ? `${x.namn} har` : `${x.namn} har`,
    bilar: x.bilar, folk: x.folk,
  };
}

function kandidater(o) {
  const { x, n, bilar } = o;
  const k = [];
  const add = (typ, v, m) => { if (v > 0 && m) k.push({ typ: `${o.slag}-${typ}`, v, m }); };
  const dc = x.dc, hpc = x.hpc;
  const kw = [...dc].filter((e) => e.extra.maxKw).sort((a, b) => b.extra.maxKw - a.extra.maxKw);
  const ops = rakna(x.enheter.filter((e) => e.kedja), (e) => e.kedja);
  const medOp = x.enheter.filter((e) => e.kedja).length;

  // Snabbladdning
  const hpcA = andel(hpc.length, n);
  if (hpc.length >= 3 && hpcA > hpcAndelRiket * 1.6)
    add("hpc-andel", (hpcA - hpcAndelRiket) * 8, `Hela ${hpc.length} av de ${n} laddstationerna ${o.i} klarar 150 kW eller mer. Det är ${p(hpcA)}, mot ${p(hpcAndelRiket)} i landet som helhet.`);
  if (kw[0]?.extra.maxKw >= 300)
    add("starkast", kw[0].extra.maxKw / 200, `Kraftigast ${o.i} är ${kw[0].namn}${kw[0].ort && !kw[0].namn.includes(kw[0].ort) ? ` i ${kw[0].ort}` : ""}, som är registrerad för upp till ${kw[0].extra.maxKw} kW.`);
  const dcA = andel(dc.length, n);
  if (dc.length >= 3 && dcA > dcAndelRiket + 0.14)
    add("dc-hog", (dcA - dcAndelRiket) * 6, `Snabbladdarna är ovanligt många här: ${dc.length} av ${n} stationer laddar med likström, ${p(dcA)} jämfört med ${p(dcAndelRiket)} i riket.`);
  if (dc.length >= 1 && n >= 30 && dcA < dcAndelRiket - 0.1)
    add("dc-lag", (dcAndelRiket - dcA) * 6, `De flesta laddstationerna ${o.i} är för normalladdning. Bara ${dc.length} av ${n} är snabbladdare, ${p(dcA)} mot ${p(dcAndelRiket)} i hela Sverige.`);
  if (dc.length === 0 && o.slag === "kommun") {
    const nd = narmasteDc(x, 1, (e) => e.kommun === x.namn)[0];
    if (nd) add("ingen-dc", 2.5, `Ingen snabbladdare finns registrerad ${o.i}. Närmaste ligger i ${nd.e.ort ?? nd.e.kommun}, cirka ${tal(nd.km)} km fågelvägen från mittpunkten av kommunens laddstationer.`);
  }
  const n300 = x.enheter.filter((e) => e.extra.maxKw >= 300).length;
  if (n300 >= 3) add("300kw", n300 / 3, `${n300} av laddarna ${o.i} är registrerade för 300 kW eller mer, så bilar som tar emot hög effekt kan ladda med full fart.`);

  // Elbilar (Trafikanalys) – extremvärden från leasingbolag (andel över 25 %) används inte i text.
  if (bilar?.el && bilar.alla) {
    const elA = andel(bilar.el, bilar.alla);
    const tillvaxt = bilar.elForra ? andel(bilar.el, bilar.elForra) - 1 : null;
    const perSt = andel(bilar.el, n);
    if (elA < 0.25) {
      if (elA > elAndelRiket * 1.25)
        add("elandel-hog", (elA / elAndelRiket - 1) * 3, `Elbilarna är fler än i genomsnitt: ${p(elA)} av personbilarna i trafik ${o.i} gick på el vid slutet av ${ARTAL}, mot ${p(elAndelRiket)} i hela landet.`);
      if (elA < elAndelRiket * 0.65)
        add("elandel-lag", (1 - elA / elAndelRiket) * 3, `Här är elbilarna färre än i resten av landet. Vid slutet av ${ARTAL} var ${tal(bilar.el)} av ${tal(bilar.alla)} personbilar i trafik elbilar, alltså ${p(elA)} mot ${p(elAndelRiket)} i riket.`);
      if (tillvaxt != null && tillvaxt > tillvaxtRiket + 0.06)
        add("tillvaxt", (tillvaxt - tillvaxtRiket) * 10, `Antalet elbilar ${o.i} växte snabbt under ${ARTAL}, från ${tal(bilar.elForra)} till ${tal(bilar.el)}. Ökningen på ${p(tillvaxt)} kan jämföras med ${p(tillvaxtRiket)} i Sverige.`);
      if (tillvaxt != null && tillvaxt < tillvaxtRiket - 0.07)
        add("tillvaxt-lag", (tillvaxtRiket - tillvaxt) * 10, `Elbilsparken ${o.i} växte långsammare än landets under ${ARTAL}: ${p(tillvaxt)} fler elbilar, mot ${p(tillvaxtRiket)} i riket.`);
      if (bilar.laddhybrid > bilar.el)
        add("laddhybrid", andel(bilar.laddhybrid, bilar.el), `${o.i[0].toUpperCase()}${o.i.slice(1)} rullar fler laddhybrider (${tal(bilar.laddhybrid)}) än rena elbilar (${tal(bilar.el)}), och ${x.enheter.filter((e) => e.extra.kontakter.typ2).length} av ${n} laddstationer har Typ 2-uttag för växelström.`);
      if (bilar.elNyreg && bilar.allaNyreg >= 300) {
        const ny = andel(bilar.elNyreg, bilar.allaNyreg);
        if (Math.abs(ny - nyregRiket) > 0.1)
          add(ny > nyregRiket ? "nyreg-hog" : "nyreg-lag", Math.abs(ny - nyregRiket) * 6, `Av de ${tal(bilar.allaNyreg)} personbilar som nyregistrerades ${o.i} under ${ARTAL} var ${tal(bilar.elNyreg)} elbilar, ${p(ny)} mot ${p(nyregRiket)} i hela landet.`);
      }
    }
    if (perSt > 0 && perSt < 400) {
      // if (perSt > perStRiket * 1.3)
        // Avstängd efter granskning: OSM saknar ungefär två tredjedelar av stationerna, så "få stationer" säger mer om kartan än om orten.
        // add("perst-hog", (perSt / perStRiket - 1) * 2, `Det går ${tal(perSt)} elbilar på varje laddstation som finns registrerad ${o.i}, fler än riksgenomsnittet på ${tal(perStRiket)}.`);
      if (perSt < perStRiket * 0.35)
        add("perst-lag", (1 - perSt / perStRiket) * 3, `Jämfört med hur få elbilar som finns här är laddstationerna många: ${tal(bilar.el)} elbilar delar på ${n} stationer, ungefär ${tal(perSt)} per station mot ${tal(perStRiket)} i riket.`);
    }
  }
  // Folkmängd (SCB)
  if (o.folk) {
    const per10k = (n * 1e4) / o.folk;
    if (per10k > per10kRiket * 3)
      add("per10k-hog", Math.log2(per10k / per10kRiket), `Med ${tal(o.folk)} invånare har ${x.namn} ${tal(per10k, 1)} laddstationer per 10 000 invånare, flera gånger mer än riksgenomsnittet på ${tal(per10kRiket, 1)}.`);
    // if (per10k < per10kRiket * 0.6 && n >= 20)
      // Avstängd efter granskning: OSM saknar ungefär två tredjedelar av stationerna, så "få stationer" säger mer om kartan än om orten.
      // add("per10k-lag", (1 - per10k / per10kRiket) * 2, `Räknat per invånare finns få registrerade laddstationer: ${tal(per10k, 1)} per 10 000 invånare, mot ${tal(per10kRiket, 1)} i riket.`);
  }
  // Operatörer
  if (ops[0] && medOp >= 10 && ops[0][1] / medOp >= 0.35)
    add("op-dominant", ops[0][1] / medOp * 2, `${ops[0][0]} är den största operatören ${o.i} med ${ops[0][1]} av de ${medOp} stationer som har en angiven operatör.`);
  if (ops.length >= 20)
    add("op-manga", ops.length / 20, `Hela ${ops.length} olika operatörer har laddstationer ${o.i}. Flest har ${lista(ops.slice(0, 3).map(([namn, c]) => `${namn} (${c})`))}.`);
  const tesla = x.enheter.filter((e) => e.kedja === "Tesla");
  if (tesla.length >= 3) {
    const orter = [...new Set(tesla.map((e) => ortFor(e)))];
    add("tesla", tesla.length / 3, `Tesla har ${tesla.length} registrerade Supercharger-platser ${o.i}${orter.length >= 2 ? `, i ${lista(orter.slice(0, 4))}` : ""}.`);
  }
  const ionity = x.enheter.filter((e) => e.kedja === "Ionity");
  if (ionity.length >= 1 && o.slag === "kommun") add("ionity", 1.2, `Ionity, som bara bygger snabbladdare, finns ${o.i} vid ${lista(ionity.map((e) => e.ort ?? e.kommun).filter((v, i, a) => a.indexOf(v) === i))}${ionity[0].extra.maxKw ? ` med upp till ${ionity[0].extra.maxKw} kW` : ""}.`);
  if (ionity.length >= 2 && o.slag === "lan") add("ionity", ionity.length / 2, `Ionity har ${ionity.length} snabbladdningsstationer ${o.i}: ${lista(ionity.map((e) => e.ort ?? e.kommun).filter((v, i, a) => a.indexOf(v) === i))}.`);

  // Kontakter
  const cha = x.enheter.filter((e) => e.extra.kontakter.chademo).length;
  if (dc.length >= 6 && cha === 0) add("chademo-ingen", 1.5, `Ingen snabbladdare ${o.i} har CHAdeMO registrerad. Den som kör en äldre bil med den kontakten, som många Nissan Leaf, behöver planera laddningen.`);
  if (dc.length >= 5 && andel(cha, dc.length) > 0.6) add("chademo-manga", andel(cha, dc.length) * 1.5, `${cha} av de ${dc.length} snabbladdarna ${o.i} har även CHAdeMO, vilket passar äldre Nissan Leaf och andra bilar med den kontakten.`);
  const schuko = x.enheter.filter((e) => e.extra.kontakter.schuko).length;
  if (schuko >= 4) add("schuko", schuko / 4, `${schuko} platser ${o.i} har vanliga eluttag (Schuko). De ger långsam laddning och är mest till för laddhybrider eller laddning över natten.`);

  // Plats och tillgång (OSM)
  const kund = x.enheter.filter((e) => e.extra.kund).length;
  if (kund >= 5 && andel(kund, n) > 0.2) add("kund", andel(kund, n) * 4, `${kund} av laddstationerna ${o.i} är märkta som bara för kunder, till exempel på butiks-, hotell- och restaurangparkeringar.`);
  const gratis = x.enheter.filter((e) => e.extra.avgift === false).length;
  if (gratis >= 2) add("gratis", gratis / 2, `${gratis} laddstationer ${o.i} är märkta som avgiftsfria i OpenStreetMap. Kontrollera på plats, eftersom villkoren kan ha ändrats.`);
  const dygn = x.enheter.filter((e) => e.extra.dygnetRunt).length;
  if (dygn >= 4) add("dygnet-runt", dygn / 4, `${dygn} av stationerna ${o.i} är uttryckligen märkta som öppna dygnet runt.`);
  const park = x.enheter.filter((e) => e.extra.parkeringsavgift).length;
  if (park >= 6 && andel(park, n) > 0.35) add("parkering", andel(park, n) * 3, `Vid ${park} av ${n} laddstationer ${o.i} tillkommer parkeringsavgift enligt OpenStreetMap.`);

  // Orter
  const orter = orterI(x.enheter);
  if (o.slag === "kommun" && orter.length >= 15) add("orter-manga", orter.length / 15, `Laddstationerna är utspridda på ${orter.length} orter och områden, så det finns laddning även utanför centralorten.`);
  if (o.slag === "kommun" && orter[0] && andel(orter[0].st.length, n) >= 0.75 && orter.length >= 2) add("orter-samlade", andel(orter[0].st.length, n) * 2, `Nästan alla laddstationer finns i ${orter[0].namn}: ${orter[0].st.length} av ${n}.`);

  // Största plats
  const plats = PLATSER.find((pl) => pl.e.kommun === x.namn || (o.slag === "lan" && pl.e.lan === x.namn));
  if (plats && plats.uttag >= 16) add("storsta-plats", plats.uttag / 16, `Den största snabbladdningsplatsen ${o.i} är ${plats.e.namn}${plats.st.length > 1 ? ` med grannar` : ""}, med ${plats.uttag} registrerade uttag${plats.ops.length > 1 ? ` från ${lista(plats.ops)}` : ""}.`);

  // Vägar
  for (const v of VAGAR) {
    const stopp = v.stopp.filter((s) => s.st.some((rr) => (o.slag === "kommun" ? rr.e.kommun === x.namn : rr.e.lan === x.namn)));
    if (stopp.length >= 2) add(`vag-${v.slug}`, stopp.length / 2, `Längs ${v.namn} ${o.i} finns ${stopp.length} laddstopp med snabbladdare, mellan kilometer ${tal(stopp[0].km)} och ${tal(stopp.at(-1).km)} räknat från ${v.strack.split(" – ")[0]}.`);
  }

  // Effekt och värdplatser
  if (dc.length >= 3 && hpc.length === 0 && kw[0]) add("hpc-ingen", 1.6, `Ingen av de ${dc.length} snabbladdarna ${o.i} är registrerad för 150 kW eller mer. Den starkaste, ${kw[0].namn}, ger upp till ${kw[0].extra.maxKw} kW.`);
  const dc50 = dc.filter((e) => e.extra.maxKw >= 40 && e.extra.maxKw <= 60).length;
  if (dc.length >= 5 && andel(dc50, dc.length) >= 0.5) add("dc50", andel(dc50, dc.length) * 2, `Hälften eller fler av snabbladdarna ${o.i} är äldre 50 kW-laddare (${dc50} av ${dc.length}), där en elbil med 64 kWh batteri behöver drygt en timme från 10 till 80 procent.`);
  const ac22 = x.enheter.filter((e) => !e.extra.dc && e.extra.maxKw > 11 && e.extra.maxKw <= 22).length;
  const ac22Riket = andel(ST.filter((e) => !e.extra.dc && e.extra.maxKw > 11 && e.extra.maxKw <= 22).length, r.n);
  if (n >= 20 && andel(ac22, n) > ac22Riket + 0.15) add("ac22", (andel(ac22, n) - ac22Riket) * 5, `${ac22} av stationerna ${o.i} är Typ 2-stolpar på upp till 22 kW. I riket är andelen ${p(ac22Riket)}.`);
  const butik = x.enheter.filter((e) => /\b(ICA|Coop|Lidl|Willys|Hemköp|City Gross|Netto|Maxi)\b/.test(e.namn)).length;
  if (butik >= 5) add("butik", butik / 5, `${butik} av laddstationerna ${o.i} ligger vid matbutiker som ICA, Coop, Lidl och Willys, där du kan ladda medan du handlar.`);
  const turism = x.enheter.filter((e) => /(Scandic|[Hh]otell|[Hh]otel|[Rr]esort|[Cc]amping|[Ss]tugby|[Ff]jäll|[Ss]kistar|[Ll]ift)/.test(e.namn)).length;
  if (turism >= 4) add("turism", turism / 4, `${turism} laddstationer ${o.i} finns vid hotell, campingplatser, stugbyar eller skidanläggningar.`);
  const lokal = ops.find(([namn]) => /(Energi|Kraft|energi|kraft)/.test(namn) && !/Vattenfall|E\.ON/.test(namn));
  if (lokal && lokal[1] >= 6) add("lokalt-energibolag", lokal[1] / 6, `Det lokala energibolaget ${lokal[0]} driver ${lokal[1]} av laddstationerna ${o.i}.`);
  if (bilar?.el && o.folk) {
    const per1000 = (bilar.el * 1000) / o.folk, per1000Riket = (r.bilar.el * 1000) / r.folk;
    if (per1000 < 60 && (per1000 > per1000Riket * 1.4 || per1000 < per1000Riket * 0.55))
      add(per1000 > per1000Riket ? "per1000-hog" : "per1000-lag", Math.abs(Math.log2(per1000 / per1000Riket)), `Räknat per invånare finns ${tal(per1000)} elbilar per 1 000 personer ${o.i}, mot ${tal(per1000Riket)} i hela landet.`);
  }
  if (n >= 40 && !x.enheter.some((e) => e.kedja === "Tesla") && new Set(dc.filter((e) => e.extra.kontakter.ccs).map((e) => e.kedja)).size >= 2) add("tesla-ingen", 1.1, `Tesla har ingen registrerad Supercharger ${o.i}, men flera andra operatörer har snabbladdare med CCS som även Teslas bilar kan använda.`);

  // Jämförelse med länet / rang
  if (o.slag === "kommun") {
    const l = lanFor(x);
    if (l?.bilar?.el && bilar?.el) {
      const a = andel(n, l.enheter.length), b = andel(bilar.el, l.bilar.el);
      if (a - b > 0.15 || b - a > 0.2) add("lan-andel", Math.abs(a - b) * 4, `${x.namn} har ${p(a)} av laddstationerna i ${l.namn} men ${p(b)} av länets elbilar.`);
    }
    const rangDc = 1 + KAT.kommuner.filter((kk) => kk.dc.length > dc.length).length;
    if (rangDc === 1) add("rang-dc-1", 3, `Ingen annan kommun i Sverige har lika många registrerade snabbladdare som ${x.namn}, som har ${dc.length}.`);
    else if (rangDc <= 6) add("rang-dc", 2 - rangDc / 6, `Bara ${rangDc - 1} kommuner i Sverige har fler registrerade snabbladdare än ${x.namn}.`);
  } else {
    // Avstängd efter granskning: OSM saknar ungefär två tredjedelar av stationerna, så "få stationer" säger mer om kartan än om orten.
    // if (x.utanStation?.length) add("utan-station", 1 + x.utanStation.length / 2, `I ${x.utanStation.length === 1 ? "en" : x.utanStation.length} av länets ${x.allaKommuner.length} kommuner finns ingen laddstation registrerad i OpenStreetMap: ${lista(x.utanStation.map((u) => u.namn))}.`);
    const topp = [...x.kommuner].sort((a, b) => b.enheter.length - a.enheter.length)[0];
    if (topp && andel(topp.enheter.length, n) >= 0.35) add("lan-topp", andel(topp.enheter.length, n) * 2, `${p(andel(topp.enheter.length, n))} av länets laddstationer ligger i ${kommunNamn(topp.namn)}.`);
    const utanDc = x.kommuner.filter((kk) => kk.dc.length === 0);
    if (utanDc.length >= 2) add("lan-utan-dc", utanDc.length / 3, `${utanDc.length} av länets kommuner med laddstationer saknar registrerad snabbladdare: ${lista(utanDc.map((kk) => kk.namn))}.`);
  }
  return k;
}

const OMRADEN = [...KOMMUNER_MED_SIDA.map((k) => omrade(k, "kommun")), ...KAT.lan.map((l) => omrade(l, "lan"))];
const KAND = new Map(OMRADEN.map((o) => [o.id, kandidater(o)]));
const VALDA = (() => {
  const alla = OMRADEN.flatMap((o) => KAND.get(o.id).map((c) => ({ ...c, id: o.id }))).sort((a, b) => b.v - a.v || a.id.localeCompare(b.id) || a.typ.localeCompare(b.typ));
  const ok = new Map(OMRADEN.map((o) => [o.id, []]));
  const perTyp = new Map();
  // Typen räknas utan prefix (kommun-/lan-): samma meningstyp får användas på högst MAX_PER_TYP sidor totalt.
  const bas = (t) => t.replace(/^(kommun|lan)-/, "").replace(/^vag-.*/, "vag");
  for (let varv = 1; varv <= MAX_PER_SIDA; varv++) for (const c of alla) {
    const valda = ok.get(c.id);
    if (valda.length >= varv || valda.includes(c) || (perTyp.get(bas(c.typ)) ?? 0) >= MAX_PER_TYP) continue;
    if (valda.some((x) => x.typ === c.typ)) continue;
    valda.push(c);
    perTyp.set(bas(c.typ), (perTyp.get(bas(c.typ)) ?? 0) + 1);
  }
  return ok;
})();

/** Valda meningar för en kommun (med egen sida) eller ett län, starkast först. */
export const meningarFor = (x, slag) => (VALDA.get(`${slag}:${x.slug}`) ?? []).map((c) => c.m);
/** För kontroll: hur många sidor varje typ används på. */
export const typStatistik = () => { const m = {}; for (const v of VALDA.values()) for (const c of v) m[c.typ] = (m[c.typ] ?? 0) + 1; return m; };
export const kandidatStatistik = () => Object.fromEntries([...VALDA].map(([id, v]) => [id, `${v.length}/${KAND.get(id).length}`]));
