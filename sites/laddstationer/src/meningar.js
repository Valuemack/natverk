// Meningar som väljs efter vad som sticker ut på just den här kommunen eller det här länet.
// Ägarens regel 2026-12-09: samma meningstyp på högst cirka 3 % av sidorna. Varje kandidat har en typ och ett värde
// (hur mycket den säger om området, jämfört med riket). Bland alla kommun- och länssidor får bara de MAX_PER_TYP
// sidor där typen säger mest använda den. Ingen mening skrivs utan belagd siffra från OSM, Trafikanalys eller SCB.
import { typTak } from "@natverk/core/stickerut.js";
import { ST, KOMMUNER_MED_SIDA, KAT, RIKET, VAGAR, DC, HPC, PLATSER, OPERATORER, orterI, lanFor, narmasteDc, avstandKm, rakna, sumUttag, tal, procent, lista, st, kommunNamn, ortFor } from "./site.js";

// Taket per typ räknas med stickerut.typTak (golv av 3 % av sidorna som får meningarna, minst 1). Med 77 kommun- och
// länssidor blir det 2. Tidigare stod det fast på 3, vilket var precis den gräns där sidspärren räknar en mening som mall
// (på minst 3 sidor), så 53 meningar räknades som mallmeningar (sidspärren 2026-12-11).
let MAX_PER_TYP = 2;
const MAX_PER_SIDA = 7;
const r = RIKET;
const andel = (a, b) => (b ? a / b : 0);
const dcAndelRiket = andel(r.dc, r.n), hpcAndelRiket = andel(r.hpc, r.n);
const elAndelRiket = andel(r.bilar.el, r.bilar.alla);
const tillvaxtRiket = andel(r.bilar.el, r.bilar.elForra) - 1;
const perStRiket = andel(r.bilar.el, r.n);
const per10kRiket = andel(r.n * 1e4, r.folk);
const nyregRiket = andel(r.bilar.elNyreg, r.bilar.allaNyreg);
const p = (x) => `${tal(x * 100)} %`;
const bilars = (b) => b?.el >= 100 && b.laddhybrid != null && b.el / b.alla < 0.22;
const ARTAL = 2025;
/** "på Gotland", annars "i X". */
export const pa = (namn) => (/^Gotland$/.test(namn) ? `på ${namn}` : `i ${namn}`);
// Riksnivåer för kandidaterna som lades till 2026-12-10 (operatörsandelar, betalsätt, uttag, effekt, uppgiftsläge).
const KORT_RE = /^(cards|credit_cards|debit_cards|visa|visa_debit|mastercard|contactless|apple_pay|google_pay)$/;
const harKort = (e) => (e.extra.betalning ?? []).some((b) => KORT_RE.test(b));
const harApp = (e) => (e.extra.betalning ?? []).includes("app") || (e.extra.app ?? []).includes("app");
const andelRiket = (f) => andel(ST.filter(f).length, r.n);
const kortRiket = andelRiket(harKort), appRiket = andelRiket(harApp), avgiftRiket = andelRiket((e) => e.extra.avgift === true);
const utanOpRiket = andelRiket((e) => !e.kedja), utanKwRiket = andelRiket((e) => !e.extra.maxKw);
const ac11 = (e) => !e.extra.dc && e.extra.maxKw != null && e.extra.maxKw <= 11;
const ac11Riket = andelRiket(ac11);
const medUttag = ST.filter((e) => e.extra.uttag);
const uttagRiket = andel(sumUttag(medUttag), medUttag.length);
const median = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null; };
const dcKwRiket = median(DC.filter((e) => e.extra.maxKw).map((e) => e.extra.maxKw));
const medOpRiket = ST.filter((e) => e.kedja).length;
// Kommuner där Trafikanalys siffror troligen styrs av leasing- och företagsbilar (hög elbilsandel eller krympande
// elbilspark) används inte i jämförelserna mellan länets kommuner.
const palitlig = (b) => b?.alla && b.el / b.alla < 0.22 && (!b.elForra || b.el >= b.elForra);
// Bara operatörer med minst 20 stationer i landet; lokala bolag har egna typer (lokalt-energibolag, op-dominant).
const opAndelRiket = new Map(OPERATORER.filter((o) => o.antal >= 20).map((o) => [o.namn, andel(o.antal, medOpRiket)]));

/** Ett område: kommun (med egen sida) eller län. */
function omrade(x, slag) {
  const n = x.enheter.length;
  return {
    id: `${slag}:${x.slug}`, slag, x, namn: x.namn, n,
    // Länets kortform ("Stockholm") används inte när den är samma som en kommuns namn.
    i: slag === "kommun" ? pa(x.namn) : `i ${x.kortForm && !KAT.kommuner.some((k) => k.namn === x.kortForm) ? x.kortForm : x.namn}`,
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
  // Orten nämns bara när den inte heter som kommunen ("finns i Falkenberg vid Falkenberg").
  const ionOrter = ionity.map((e) => e.ort ?? e.kommun).filter((v, i, a) => a.indexOf(v) === i && v !== x.namn);
  if (ionity.length >= 1 && o.slag === "kommun") add("ionity", 1.2, `Ionity, som bara bygger snabbladdare, finns ${o.i}${ionOrter.length ? ` vid ${lista(ionOrter)}` : ""}${ionity[0].extra.maxKw ? ` med upp till ${ionity[0].extra.maxKw} kW` : ""}.`);
  if (ionity.length >= 2 && o.slag === "lan") add("ionity", ionity.length / 2, `Ionity har ${ionity.length} snabbladdningsstationer ${o.i}: ${lista(ionity.map((e) => e.ort ?? e.kommun).filter((v, i, a) => a.indexOf(v) === i))}.`);

  // Kontakter
  const cha = x.enheter.filter((e) => e.extra.kontakter.chademo).length;
  if (dc.length >= 6 && cha === 0) add("chademo-ingen", 1.5, `Ingen snabbladdare ${o.i} har CHAdeMO registrerad. Den som kör en äldre bil med den kontakten, som många Nissan Leaf, behöver planera laddningen.`);
  if (dc.length >= 5 && andel(cha, dc.length) > 0.6) add("chademo-manga", andel(cha, dc.length) * 1.5, `${cha === dc.length ? `Alla ${cha}` : `${cha} av de ${dc.length}`} snabbladdarna ${o.i} har även CHAdeMO, vilket passar äldre Nissan Leaf och andra bilar med den kontakten.`);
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
  const ac22 = x.enheter.filter((e) => !e.extra.dc && !e.extra.dcLag && e.extra.maxKw > 11 && e.extra.maxKw <= 22).length;
  const ac22Riket = andel(ST.filter((e) => !e.extra.dc && !e.extra.dcLag && e.extra.maxKw > 11 && e.extra.maxKw <= 22).length, r.n);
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
    else if (rangDc <= 6) add("rang-dc", 2 - rangDc / 6, `Bara ${rangDc - 1 === 1 ? "en kommun" : `${rangDc - 1} kommuner`} i Sverige har fler registrerade snabbladdare än ${x.namn}.`);
  } else {
    // Avstängd efter granskning: OSM saknar ungefär två tredjedelar av stationerna, så "få stationer" säger mer om kartan än om orten.
    // if (x.utanStation?.length) add("utan-station", 1 + x.utanStation.length / 2, `I ${x.utanStation.length === 1 ? "en" : x.utanStation.length} av länets ${x.allaKommuner.length} kommuner finns ingen laddstation registrerad i OpenStreetMap: ${lista(x.utanStation.map((u) => u.namn))}.`);
    const topp = [...x.kommuner].sort((a, b) => b.enheter.length - a.enheter.length)[0];
    if (topp && x.kommuner.length >= 2 && andel(topp.enheter.length, n) >= 0.35) add("lan-topp", andel(topp.enheter.length, n) * 2, `${p(andel(topp.enheter.length, n))} av länets laddstationer ligger i ${kommunNamn(topp.namn)}.`);
    const utanDc = x.kommuner.filter((kk) => kk.dc.length === 0);
    if (utanDc.length >= 2) add("lan-utan-dc", utanDc.length / 3, `${utanDc.length} av länets kommuner med laddstationer saknar registrerad snabbladdare: ${lista(utanDc.map((kk) => kk.namn))}.`);
  }
  // ---- Kandidater tillagda 2026-12-10 (granskning: skelettlikhet 67–75 %). Varje typ väljs bara där området
  // avviker tydligt från riket eller länet, och som alla andra typer på högst MAX_PER_TYP sidor.
  // Operatör som är överrepresenterad jämfört med sin andel i hela landet (inte den största, den har op-dominant).
  const over = ops.slice(1).filter(([namn, c]) => c >= 5 && medOp >= 15).map(([namn, c]) => ({ namn, c, a: andel(c, medOp), ar: opAndelRiket.get(namn) ?? 0 }))
    .filter((y) => y.ar > 0 && y.a >= y.ar * 3).sort((a, b) => b.a / b.ar - a.a / a.ar)[0];
  if (over) add("op-overrep", Math.log2(over.a / over.ar), `${over.namn} är vanligare ${o.i} än i landet i stort: ${over.c} av ${medOp} stationer med angiven operatör (${p(over.a)}), mot ${tal(Math.round(over.ar * medOpRiket))} av ${tal(medOpRiket)} i hela Sverige.`);
  const utanOp = n - medOp;
  if (n >= 20 && andel(utanOp, n) > utanOpRiket + 0.2) add("op-utan", (andel(utanOp, n) - utanOpRiket) * 4, `För ${utanOp} av de ${n} laddstationerna ${o.i} saknas operatör i OpenStreetMap, ${p(andel(utanOp, n))} mot ${p(utanOpRiket)} i riket, så operatörstabellen nedan visar bara en del av utbudet.`);
  const utanKw = x.enheter.filter((e) => !e.extra.maxKw).length;
  if (n >= 20 && andel(utanKw, n) > utanKwRiket + 0.2) add("kw-utan", (andel(utanKw, n) - utanKwRiket) * 4, `Effekten är okänd för ovanligt många stationer ${o.i}: ${utanKw} av ${n} saknar angiven effekt, mot ${p(utanKwRiket)} av stationerna i landet. De står som ”effekt ej angiven” i tabellerna.`);
  const kortN = x.enheter.filter(harKort).length;
  if (kortN >= 4 && andel(kortN, n) > kortRiket * 3) add("kort", andel(kortN, n) / kortRiket / 3, `Betalkort eller kontaktlös betalning är angivet för ${kortN} av laddstationerna ${o.i}, ${p(andel(kortN, n))} mot ${p(kortRiket)} i landet. Andelen är låg överallt eftersom uppgiften är frivillig i kartan.`);
  const appN = x.enheter.filter(harApp).length;
  if (appN >= 5 && andel(appN, n) > appRiket * 3) add("app", andel(appN, n) / appRiket / 3, `Hos ${appN} av stationerna ${o.i} är det angivet att laddningen startas med en app, ${p(andel(appN, n))} mot ${p(appRiket)} i hela landet.`);
  const avg = x.enheter.filter((e) => e.extra.avgift === true).length;
  if (avg >= 8 && andel(avg, n) > avgiftRiket * 2) add("avgift", (andel(avg, n) / avgiftRiket - 1), `${avg} av ${n} laddstationer ${o.i} är uttryckligen märkta med avgift för laddningen, ${p(andel(avg, n))} mot ${p(avgiftRiket)} i riket.`);
  const a11 = x.enheter.filter(ac11).length;
  if (n >= 20 && andel(a11, n) > ac11Riket + 0.2) add("ac11", (andel(a11, n) - ac11Riket) * 4, `Många av laddarna ${o.i} är långsamma: ${a11} av ${n} är registrerade för högst 11 kW växelström, ${p(andel(a11, n))} mot ${p(ac11Riket)} i landet. På en sådan laddare tar en full laddning flera timmar.`);
  const xu = x.enheter.filter((e) => e.extra.uttag);
  const uSnitt = andel(sumUttag(xu), xu.length);
  if (xu.length >= 10 && uSnitt > uttagRiket * 1.5) add("uttag-snitt", uSnitt / uttagRiket - 1, `Stationerna ${o.i} är större än genomsnittet: ${tal(uSnitt, 1)} angivna uttag per station mot ${tal(uttagRiket, 1)} i riket, räknat på de ${xu.length} stationer som har antalet kontakter angivet.`);
  const storAc = [...x.enheter].filter((e) => !e.extra.dc && e.extra.uttag >= 20).sort((a, b) => b.extra.uttag - a.extra.uttag)[0];
  if (storAc) add("storsta-ac", storAc.extra.uttag / 20, `Flest uttag för normalladdning på en och samma station ${o.i} har ${storAc.namn}${storAc.ort && !storAc.namn.includes(storAc.ort) ? ` i ${storAc.ort}` : ""}, med ${storAc.extra.uttag} registrerade uttag.`);
  const dcKw = median(dc.filter((e) => e.extra.maxKw).map((e) => e.extra.maxKw));
  if (dc.filter((e) => e.extra.maxKw).length >= 5 && dcKw && (dcKw >= dcKwRiket * 1.5 || dcKw <= dcKwRiket * 0.6))
    add(dcKw > dcKwRiket ? "dc-median-hog" : "dc-median-lag", Math.abs(Math.log2(dcKw / dcKwRiket)) * 2, `Medianen för snabbladdarnas registrerade effekt ${o.i} är ${dcKw} kW, mot ${dcKwRiket} kW i hela landet. Minst hälften av snabbladdarna här har alltså ${dcKw > dcKwRiket ? "minst" : "högst"} den effekten.`);
  if (dc.length >= 5) {
    const ccsA = andel(dc.filter((e) => e.extra.kontakter.ccs).length, dc.length), ccsR = andel(DC.filter((e) => e.extra.kontakter.ccs).length, DC.length);
    if (ccsA < ccsR - 0.2) add("ccs-lag", (ccsR - ccsA) * 4, `Bara ${dc.filter((e) => e.extra.kontakter.ccs).length} av de ${dc.length} snabbladdarna ${o.i} har CCS angivet, ${p(ccsA)} mot ${p(ccsR)} i riket. Kontrollera kontakten innan du åker om bilen laddar med CCS.`);
  }
  // Vägar: det längsta avståndet till nästa snabbladdare från ett laddstopp i området.
  {
    let langst = null;
    for (const v of VAGAR) for (const s of v.stopp) {
      if (s.tillNasta == null || s.tillNasta <= 60) continue;
      if (!s.st.some((rr) => (o.slag === "kommun" ? rr.e.kommun === x.namn : rr.e.lan === x.namn))) continue;
      if (!langst || s.tillNasta > langst.s.tillNasta) langst = { v, s };
    }
    if (langst) {
      const { v, s } = langst; const e0 = s.st[0].e; const nasta = v.stopp[v.stopp.indexOf(s) + 1]; const e1 = nasta.st[0].e;
      add("vag-glapp", s.tillNasta / 60, `Från laddstoppet vid ${e0.ort ?? e0.kommun} på ${v.namn} (km ${tal(s.km)}) är det ${tal(s.tillNasta)} km längs vägen till nästa snabbladdare, vid ${e1.ort ?? e1.kommun}, i riktning mot ${v.strack.split(" – ").at(-1)}.`);
    }
  }
  if (o.slag === "kommun") {
    // Ingen laddare på 150 kW eller mer i kommunen: hur långt till närmaste?
    if (hpc.length === 0 && dc.length > 0) {
      const nh = HPC.filter((e) => e.kommun !== x.namn).map((e) => ({ e, km: avstandKm(x, e) })).sort((a, b) => a.km - b.km)[0];
      if (nh && nh.km >= 25) add("hpc-narmast", nh.km / 25, `${x.namn} saknar registrerad laddare på 150 kW eller mer. Närmaste finns hos ${nh.e.namn} i ${nh.e.ort ?? nh.e.kommun}, cirka ${tal(nh.km)} km fågelvägen från kommunens laddstationer.`);
    }
    const ort = orterI(x.enheter);
    // Näst största laddorten utan snabbladdare.
    const utanDcOrt = ort.slice(1).find((y) => y.st.length >= 5 && !y.st.some((e) => e.extra.dc));
    if (utanDcOrt) {
      // Avståndet räknas från ortens mittpunkt (medelvärdet av dess stationer), samma punkt som resmålsavsnitten använder.
      const mp = { lat: utanDcOrt.st.reduce((s, e) => s + e.lat, 0) / utanDcOrt.st.length, lon: utanDcOrt.st.reduce((s, e) => s + e.lon, 0) / utanDcOrt.st.length };
      const nd = narmasteDc(mp, 1)[0];
      if (nd && nd.km >= 3) add("ort-utan-dc", (utanDcOrt.st.length / 5) * (nd.km / 3), `I ${utanDcOrt.namn}, med ${utanDcOrt.st.length} registrerade laddstationer, finns ingen snabbladdare. Närmaste är ${nd.e.namn} i ${nd.e.ort ?? nd.e.kommun}, cirka ${tal(nd.km)} km fågelvägen.`);
    }
    // Orten med flest snabbladdare är inte orten med flest stationer.
    const dcOrt = [...ort].sort((a, b) => b.st.filter((e) => e.extra.dc).length - a.st.filter((e) => e.extra.dc).length)[0];
    if (ort[0] && dcOrt && dcOrt !== ort[0] && dcOrt.st.filter((e) => e.extra.dc).length > ort[0].st.filter((e) => e.extra.dc).length)
      add("ort-dc", 1.5, `Flest snabbladdare finns i ${dcOrt.namn} (${dcOrt.st.filter((e) => e.extra.dc).length}), fast ${ort[0].namn} har flest laddstationer totalt (${ort[0].st.length}, varav ${ort[0].st.filter((e) => e.extra.dc).length} snabbladdare).`);
    const l = lanFor(x);
    if (l) {
      // Fler stationer än länets folkrikaste kommun.
      const folkrik = [...l.kommuner].filter((kk) => kk.folk).sort((a, b) => b.folk - a.folk)[0];
      if (folkrik && folkrik !== x && n > folkrik.enheter.length && x.folk) add("fler-an-storst", 2 + Math.log2(folkrik.folk / x.folk) / 4, `${x.namn} har fler registrerade laddstationer (${n}) än ${folkrik.namn} (${folkrik.enheter.length}), länets folkrikaste kommun, trots ${tal(folkrik.folk)} invånare där mot ${tal(x.folk)} här.`);
      if (x.folk && l.folk) {
        const pk = (n * 1e4) / x.folk, pl = (l.enheter.length * 1e4) / l.folk;
        if (pk > pl * 2 && pk <= per10kRiket * 3) add("per10k-lan", Math.log2(pk / pl), `Räknat per invånare har ${x.namn} mer än dubbelt så många registrerade laddstationer som ${l.namn} i stort: ${tal(pk, 1)} per 10 000 invånare mot ${tal(pl, 1)} i länet.`);
      }
    }
  } else {
    // Länet: var de kraftigaste laddarna står, och skillnader mellan kommunerna i elbilar.
    if (hpc.length >= 5) {
      const hk = rakna(hpc, (e) => e.kommun)[0];
      if (hk && andel(hk[1], hpc.length) >= 0.5) add("lan-hpc-kommun", andel(hk[1], hpc.length) * 2, `${hk[1]} av länets ${hpc.length} laddare på 150 kW eller mer står i ${kommunNamn(hk[0])}.`);
    }
    const kb = (x.allaKommuner ?? []).filter((y) => y.bilar?.alla >= 2000 && palitlig(y.bilar)).map((y) => ({ namn: y.namn, a: y.bilar.el / y.bilar.alla, t: y.bilar.elForra ? y.bilar.el / y.bilar.elForra - 1 : null }));
    if (kb.length >= 3) {
      const s2 = [...kb].sort((a, b) => b.a - a.a);
      const hi = s2[0], lo = s2.at(-1);
      if (hi.a - lo.a > elAndelRiket * 0.8) add("lan-elandel-spann", (hi.a - lo.a) / elAndelRiket * 2, `Andelen elbilar skiljer sig mycket mellan kommunerna i länet: från ${p(hi.a)} av personbilarna i ${hi.namn} till ${p(lo.a)} i ${lo.namn} vid slutet av ${ARTAL}.`);
      const t2 = kb.filter((y) => y.t != null).sort((a, b) => b.t - a.t)[0];
      if (t2 && t2.t > tillvaxtRiket + 0.15) add("lan-tillvaxt-kommun", (t2.t - tillvaxtRiket) * 6, `Snabbast ökade elbilarna i ${t2.namn}, med ${p(t2.t)} under ${ARTAL} mot ${p(tillvaxtRiket)} i hela landet.`);
    }
    // Störst andel elbilar bland de nya bilarna (kommuner med minst 200 nyregistreringar, utan leasingsäten).
    const nyk = (x.allaKommuner ?? []).filter((y) => y.bilar?.allaNyreg >= 200 && palitlig(y.bilar)).map((y) => ({ namn: y.namn, a: y.bilar.elNyreg / y.bilar.allaNyreg }));
    if (nyk.length >= 3) {
      const t3 = [...nyk].sort((a, b) => b.a - a.a)[0];
      if (t3.a > nyregRiket + 0.1) add("lan-nyreg-kommun", (t3.a - nyregRiket) * 6, `Bland länets kommuner var andelen elbilar bland de nya bilarna störst i ${t3.namn}: ${p(t3.a)} av nyregistreringarna under ${ARTAL}, mot ${p(nyregRiket)} i riket.`);
    }
    // Hur stor del av länets snabbladdare som står vid E-vägarna.
    const vid = new Set(VAGAR.flatMap((v) => v.rader.map((rr) => rr.e)).filter((e) => e.lan === x.namn && e.extra.dc));
    if (dc.length >= 10 && vid.size >= 5) {
      const va = andel(vid.size, dc.length);
      if (va >= 0.35) add("lan-vag-andel", va * 3, `${vid.size} av länets ${dc.length} snabbladdare ligger inom 2 km från ${lista(VAGAR.filter((v) => v.rader.some((rr) => rr.e.lan === x.namn && rr.e.extra.dc)).map((v) => v.namn))}, ${p(va)} av alla.`);
      if (va <= 0.15) add("lan-vag-fa", (0.15 - va) * 10 + 0.5, `Bara ${vid.size} av länets ${dc.length} snabbladdare ligger inom 2 km från en av E-vägarna; de flesta står i tätorterna.`);
    }
    // Laddhybrider fler än elbilar i flera av länets kommuner.
    const hyb = (x.allaKommuner ?? []).filter((y) => y.bilar?.el >= 100 && y.bilar.laddhybrid > y.bilar.el).map((y) => ({ namn: y.namn, h: y.bilar.laddhybrid, e: y.bilar.el }));
    if (hyb.length >= 3) {
      const mest = [...hyb].sort((a, b) => b.h / b.e - a.h / a.e)[0];
      add("lan-hybrid-kommuner", hyb.length / 3, `I ${hyb.length === x.allaKommuner.length ? `alla länets ${hyb.length}` : `${hyb.length} av länets ${x.allaKommuner.length}`} kommuner fanns fler laddhybrider än elbilar vid slutet av ${ARTAL}, tydligast i ${mest.namn} med ${tal(mest.h)} laddhybrider mot ${tal(mest.e)} elbilar.`);
    }
    // Operatören som finns i flest av länets kommuner.
    if (x.kommuner.length >= 4) {
      const spridd = rakna(x.enheter.filter((e) => e.kedja), (e) => e.kedja).map(([namn]) => [namn, new Set(x.enheter.filter((e) => e.kedja === namn).map((e) => e.kommun)).size]).sort((a, b) => b[1] - a[1])[0];
      if (spridd && spridd[1] >= 4 && andel(spridd[1], x.kommuner.length) >= 0.5) add("lan-op-spridd", andel(spridd[1], x.kommuner.length) * 2, `${spridd[0]} finns i ${spridd[1] === x.kommuner.length ? `alla de ${spridd[1]}` : `${spridd[1]} av de ${x.kommuner.length}`} kommuner i länet som har registrerade laddstationer, fler än någon annan operatör.`);
    }
    // Hur många av länets kommuner som har en laddare på 150 kW eller mer.
    if (x.kommuner.length >= 4) {
      const mh = x.kommuner.filter((kk) => kk.hpc.length > 0).length, ah = andel(mh, x.kommuner.length);
      if (ah <= 0.3 || ah >= 0.85) add("lan-hpc-kommuner", Math.abs(ah - 0.55) * 4, `${mh === x.kommuner.length ? `Alla de ${mh}` : `${mh} av de ${x.kommuner.length}`} kommuner i länet som har registrerade laddstationer har ${mh === x.kommuner.length ? "" : "minst "}en laddare på 150 kW eller mer${ah <= 0.3 ? ", så i resten av länet är 50–149 kW det snabbaste som finns registrerat" : ""}.`);
    }
    // Längst till närmaste snabbladdare bland länets kommuner utan egen snabbladdare.
    const glesast = x.kommuner.filter((kk) => kk.dc.length === 0).map((kk) => ({ kk, nd: narmasteDc(kk, 1, (e) => e.kommun === kk.namn)[0] })).filter((y) => y.nd).sort((a, b) => b.nd.km - a.nd.km)[0];
    if (glesast && glesast.nd.km >= 20) add("lan-langst-dc", glesast.nd.km / 20, `Längst till en snabbladdare bland länets kommuner har ${glesast.kk.namn}, som saknar egen registrerad snabbladdare: närmaste är ${glesast.nd.e.namn} i ${glesast.nd.e.ort ?? glesast.nd.e.kommun}, cirka ${tal(glesast.nd.km)} km fågelvägen.`);
    // Långsammast växande elbilspark bland länets kommuner.
    {
      const lv = (x.allaKommuner ?? []).filter((y) => y.bilar?.elForra >= 100 && palitlig(y.bilar)).map((y) => ({ namn: y.namn, t: y.bilar.el / y.bilar.elForra - 1 })).sort((a, b) => a.t - b.t)[0];
      if (lv && lv.t < tillvaxtRiket - 0.08) add("lan-tillvaxt-lag-kommun", (tillvaxtRiket - lv.t) * 8, `Långsammast växte elbilsparken i ${lv.namn}, med ${p(lv.t)} under ${ARTAL}, mot ${p(tillvaxtRiket)} i landet.`);
    }
    // Operatören med flest snabbladdare är inte den med flest stationer.
    {
      const opDc = rakna(dc.filter((e) => e.kedja), (e) => e.kedja)[0];
      if (ops[0] && opDc && opDc[0] !== ops[0][0] && opDc[1] >= 4) add("lan-op-dc", 1.4 + opDc[1] / 40, `Flest snabbladdare i länet har ${opDc[0]} (${opDc[1]}), medan ${ops[0][0]} har flest stationer totalt (${ops[0][1]}).`);
    }
    // Kommunen med störst andel snabbladdare.
    {
      const da = x.kommuner.filter((kk) => kk.enheter.length >= 10).map((kk) => ({ kk, a: andel(kk.dc.length, kk.enheter.length) })).sort((a, b) => b.a - a.a)[0];
      if (da && da.a >= dcAndelRiket + 0.2) add("lan-dc-andel-kommun", (da.a - dcAndelRiket) * 4, `Störst andel snabbladdare i länet har ${da.kk.namn}, där ${da.kk.dc.length} av ${da.kk.enheter.length} registrerade stationer laddar med likström, mot ${p(dcAndelRiket)} i hela landet.`);
    }
    // Kommunen med flest elbilar per invånare.
    {
      const per1000Riket = (r.bilar.el * 1000) / r.folk;
      const eb = x.kommuner.filter((kk) => kk.folk && kk.bilar?.el && palitlig(kk.bilar)).map((kk) => ({ kk, v: (kk.bilar.el * 1000) / kk.folk })).sort((a, b) => b.v - a.v)[0];
      if (eb && eb.v > per1000Riket * 1.3) add("lan-per1000-kommun", eb.v / per1000Riket, `Flest elbilar per invånare i länet har ${eb.kk.namn}, med ${tal(eb.v)} elbilar per 1 000 invånare vid slutet av ${ARTAL}, mot ${tal(per1000Riket)} i riket.`);
    }
    // Flera lokala energibolag som laddoperatörer.
    {
      const lok = ops.filter(([namn, c]) => /(Energi|Kraft|energi|kraft|Elnät|elnät)/.test(namn) && !/Vattenfall|E\.ON|Fortum/.test(namn) && c >= 2);
      if (lok.length >= 3) add("lan-energibolag", lok.length / 3, `${lok.length} lokala energibolag driver laddstationer i länet${lok.length > 5 ? `, de fem största ${lista(lok.slice(0, 5).map(([namn, c]) => `${namn} (${c})`))}` : `: ${lista(lok.map(([namn, c]) => `${namn} (${c})`))}`}.`);
    }
    // Snabbladdare vid snabbmatsrestauranger och rastplatser (efter stationens namn i kartan).
    {
      const MARKEN = [["McDonald's", /McDonald/], ["Max", /Max|MAX/], ["Burger King", /Burger King/], ["rastplatser", /[Rr]astplats|[Rr]astställe/]];
      const traff = dc.filter((e) => MARKEN.some(([, re]) => re.test(e.namn)));
      const marken = MARKEN.filter(([, re]) => traff.some((e) => re.test(e.namn))).map(([namn]) => namn);
      if (traff.length >= 4) add("lan-rast", traff.length / 4, `${traff.length} av länets snabbladdare står enligt sina namn i kartan vid ${lista(marken)}, där det går att äta eller rasta medan bilen laddar.`);
    }
    // Länet domineras av en eller två kommuner: hur mycket finns utanför?
    {
      const sk = [...x.kommuner].sort((a, b) => b.enheter.length - a.enheter.length);
      const a0 = sk[0] ? andel(sk[0].enheter.length, n) : 0;
      if (sk.length >= 3 && a0 >= 0.5) {
        const ut = x.enheter.filter((e) => e.kommun !== sk[0].namn);
        add("lan-utanfor", a0 * 2, `Utanför ${kommunNamn(sk[0].namn)} finns ${ut.length} av länets ${n} registrerade laddstationer och ${ut.filter((e) => e.extra.dc).length} av dess ${dc.length} snabbladdare, fördelade på ${sk.length - 1} kommuner.`);
      }
      if (sk.length >= 4 && a0 < 0.5 && sk[1] && andel(sk[1].enheter.length, n) >= 0.2 && a0 + andel(sk[1].enheter.length, n) >= 0.55)
        add("lan-tva-storsta", (a0 + andel(sk[1].enheter.length, n)) * 2, `${sk[0].namn} och ${sk[1].namn} har tillsammans ${p(a0 + andel(sk[1].enheter.length, n))} av länets laddstationer, ${sk[0].enheter.length} respektive ${sk[1].enheter.length} av ${n}.`);
    }
    // Orten med flest stationer i länet.
    const lo = orterI(x.enheter)[0];
    if (lo && n >= 40 && andel(lo.st.length, n) >= 0.2 && x.kommuner.length > 1) add("lan-ort-flest", andel(lo.st.length, n) * 3, `Ingen ort i länet har fler registrerade laddstationer än ${lo.namn} i ${kommunNamn(lo.st[0].kommun)}, med ${lo.st.length} av länets ${n}.`);
    // Kommunen med flest stationer per invånare.
    const pk = x.kommuner.filter((kk) => kk.folk && kk.enheter.length >= 5).map((kk) => ({ kk, per: (kk.enheter.length * 1e4) / kk.folk })).sort((a, b) => b.per - a.per)[0];
    if (pk && x.folk) {
      const pl = (n * 1e4) / x.folk;
      if (pk.per > pl * 2.5) add("lan-per10k-kommun", Math.log2(pk.per / pl), `Flest registrerade laddstationer per invånare i länet har ${pk.kk.namn}: ${tal(pk.per, 1)} per 10 000 invånare mot ${tal(pl, 1)} i länet som helhet.`);
    }
    const flestDc = [...x.kommuner].sort((a, b) => b.dc.length - a.dc.length)[0];
    const flestSt = [...x.kommuner].sort((a, b) => b.enheter.length - a.enheter.length)[0];
    if (flestDc && flestSt && flestDc !== flestSt && flestDc.dc.length > flestSt.dc.length) add("lan-dc-kommun", 1.6, `${kommunNamn(flestDc.namn)} har flest snabbladdare i länet (${flestDc.dc.length}), fler än ${flestSt.namn} som har flest laddstationer totalt (${flestSt.enheter.length}).`);
  }
  // ---- Kandidater tillagda 2026-12-11 (taket blev 2 sidor per typ, så fler typer behövs för att varje sida ska få
  // sina egna meningar). Alla bygger på operatörens eller ortens fördelning i datan.
  // Operatörer som bara finns i det här området (minst 6 stationer, ingen station någon annanstans i landet).
  {
    const endast = ops.filter(([namn, c]) => c >= 6 && ST.every((e) => e.kedja !== namn || (o.slag === "kommun" ? e.kommun === x.namn : e.lan === x.namn)));
    if (endast.length) {
      const [namn, c] = endast[0];
      const dcN = x.enheter.filter((e) => e.kedja === namn && e.extra.dc).length;
      if (o.slag === "kommun") add("op-endast-kommun", 1 + c / 10 + andel(c, n), `${namn} har alla sina ${c} registrerade laddstationer ${o.i}${dcN ? `, varav ${dcN} snabbladdare` : " och ingen av dem är snabbladdare"}.${endast.length > 1 ? ` Samma sak gäller ${lista(endast.slice(1, 3).map(([nn, cc]) => `${nn} (${cc})`))}.` : ""}`);
      else {
        const km = new Set(x.enheter.filter((e) => e.kedja === namn).map((e) => e.kommun));
        add("op-endast-lan", 1 + c / 10 + andel(c, n) * 2, `Bland laddoperatörerna med minst sex stationer finns ${lista(endast.slice(0, 3).map(([nn, cc]) => `${nn} (${cc})`))} bara i det här länet${km.size === 1 ? `; ${namn} har alla sina i ${kommunNamn([...km][0])}` : `; ${namn} finns i ${km.size} av länets kommuner`}.`);
      }
    }
  }
  // Snabbladdarna samlade på en ort.
  if (o.slag === "kommun" && dc.length >= 4) {
    const dcOrter = rakna(dc, (e) => ortFor(e));
    if (dcOrter.length === 1 && orterI(x.enheter).length >= 3) add("dc-en-ort", 1.3 + dc.length / 10, `Alla ${dc.length} snabbladdare ${o.i} står i ${dcOrter[0][0]}, medan stationerna i kommunens övriga orter är för normalladdning.`);
  }
  // Två nästan lika stora operatörer.
  if (ops[1] && ops[0][1] >= 6 && ops[1][1] >= ops[0][1] * 0.8 && ops[1][1] < ops[0][1])
    add("op-jamnt", 1 + ops[1][1] / ops[0][1] + ops[0][1] / 40, `Två operatörer är nästan lika stora ${o.i}: ${ops[0][0]} har ${ops[0][1]} stationer och ${ops[1][0]} ${ops[1][1]}.`);
  // Få av snabbladdarna klarar 150 kW (men minst en gör det).
  if (dc.length >= 10 && hpc.length > 0 && andel(hpc.length, dc.length) < 0.3)
    add("hpc-fa", 1 + (0.3 - andel(hpc.length, dc.length)) * 4, `Bara ${hpc.length} av de ${dc.length} snabbladdarna ${o.i} är registrerade för 150 kW eller mer, så de flesta snabbladdningsstopp här går i 50–149 kW.`);
  // Teslas andel av snabbladdarna.
  {
    const tdc = dc.filter((e) => e.kedja === "Tesla").length;
    if (dc.length >= 8 && tdc >= 3 && andel(tdc, dc.length) >= 0.25)
      add("tesla-andel", andel(tdc, dc.length) * 4, `Teslas Supercharger-platser är ${tdc} av de ${dc.length} snabbladdarna ${o.i}, alltså ${p(andel(tdc, dc.length))}.`);
  }
  // Var stationerna står enligt sina namn i kartan: bensinstationer, parkeringshus, bilhandlare.
  {
    const mack = x.enheter.filter((e) => /(OKQ8|Circle K|Preem|St1|Ingo|Shell|Tanka|Qstar|Gulf)/.test(e.namn) || /^(OKQ8|Circle K|Preem|St1|Ingo)$/.test(e.kedja ?? ""));
    if (mack.length >= 5) add("mack", mack.length / 5, `${mack.length} av laddstationerna ${o.i} ligger enligt namnet eller operatören vid en bensinstation, till exempel ${lista([...new Set(mack.map((e) => (e.namn.match(/(OKQ8|Circle K|Preem|St1|Ingo|Shell|Tanka|Qstar|Gulf)/) ?? [e.kedja])[0]))].slice(0, 3))}.`);
    const phus = x.enheter.filter((e) => /([Pp]-hus|[Pp]arkeringshus|[Gg]arage|[Pp]arkering|P-däck)/.test(e.namn));
    if (phus.length >= 5) add("p-hus", phus.length / 5, `${phus.length} laddstationer ${o.i} står enligt namnet i parkeringshus, garage eller på parkeringar, där det ofta tillkommer en parkeringsavgift.`);
    const bil = x.enheter.filter((e) => /(Bilia|Hedin|Möller Bil|Kvarnstrands|Bra Bil|Bilmetro|Riddermark|Volvo|Toyota|Kia|Skoda|Volkswagen|Renault|Hyundai)/.test(e.namn));
    if (bil.length >= 4) add("bilhandel", bil.length / 4, `${bil.length} av stationerna ${o.i} står hos bilhandlare och verkstäder enligt namnet i kartan, bland andra ${lista([...new Set(bil.map((e) => e.namn.match(/(Bilia|Hedin|Möller Bil|Kvarnstrands|Bra Bil|Bilmetro|Riddermark|Volvo|Toyota|Kia|Skoda|Volkswagen|Renault|Hyundai)/)[0]))].slice(0, 3))}.`);
  }
  // Få laddhybrider jämfört med elbilar.
  if (bilars(bilar) && bilar.laddhybrid / bilar.el < (r.bilar.laddhybrid / r.bilar.el) * 0.7)
    add("hybrid-fa", 1 + (1 - (bilar.laddhybrid / bilar.el) / (r.bilar.laddhybrid / r.bilar.el)) * 2, `Elbilarna är många jämfört med laddhybriderna ${o.i}: ${tal(bilar.el)} elbilar mot ${tal(bilar.laddhybrid)} laddhybrider vid slutet av ${ARTAL}, medan fördelningen i riket var ${tal(r.bilar.el)} mot ${tal(r.bilar.laddhybrid)}.`);
  // Orten med flest laddare på 150 kW eller mer i länet.
  if (o.slag === "lan" && hpc.length >= 6) {
    const ho = rakna(hpc, (e) => ortFor(e))[0];
    if (ho && ho[1] >= 3 && andel(ho[1], hpc.length) >= 0.2) add("lan-hpc-ort", andel(ho[1], hpc.length) * 3, `Ingen ort i länet har fler laddare på 150 kW eller mer än ${ho[0]} i ${kommunNamn(hpc.find((e) => ortFor(e) === ho[0]).kommun)}, med ${ho[1]} av länets ${hpc.length}.`);
  }
  return k;
}

const OMRADEN = [...KOMMUNER_MED_SIDA.map((k) => omrade(k, "kommun")), ...KAT.lan.map((l) => omrade(l, "lan"))];
const KAND = new Map(OMRADEN.map((o) => [o.id, kandidater(o)]));

// ------------------------------------------------------------------ Det som sticker ut mest (granskning 2026-12-11)
// Varje mått jämför området med riket som en kvot. Sidans första mening (svaret) byggs av måttet med störst kvot,
// så att det som verkligen skiljer området från resten av landet öppnar sidan. Varje mått har flera egna
// formuleringar; en formulering används på högst två sidor (sidspärrens mallgräns är tre). Är alla formuleringar för
// sidans starkaste mått upptagna tas näst starkaste mått. Samma mått visas sedan med alla andra som en tabell längre
// ned ("Det som sticker ut"), så ingen belagd uppgift försvinner från sidan.
const ggr = (k) => (k >= 10 ? tal(k) : tal(k, 1));
const var_ = (a) => Math.max(2, Math.round(1 / a)); // "var 12:e personbil"
const pct = (x) => `${tal(x * 100, x < 0.1 ? 1 : 0)} %`;
const per10kTxt = (x) => tal(x, 1);

/** Alla mått för ett område, med kvot mot riket (≥ 1, åt det håll området avviker). */
function matt(o) {
  const { x, n, bilar, folk } = o;
  const N = x.namn, ii = pa(N), dc = x.dc, hpc = x.hpc;
  const ut = [];
  const add = (m) => { if (m.kvot >= (m.min ?? 1.3) && Number.isFinite(m.kvot)) ut.push({ raa: m.kvot, ...m }); };
  if (folk) {
    const v = (n * 1e4) / folk, rv = per10kRiket;
    add({ id: "per10k", bas: ["per10k-hog", "per10k-lan"], rad: "Laddstationer per 10 000 invånare", x: per10kTxt(v), r: per10kTxt(rv), kvot: v / rv, lead: v / rv >= 1.7, min: 1.5,
      t: [
        () => `${N} har ${n} registrerade laddstationer, ${per10kTxt(v)} per 10 000 invånare, vilket är ${ggr(v / rv)} gånger riksgenomsnittet på ${per10kTxt(rv)}.`,
        () => `Räknat per invånare finns många laddstationer ${ii}: de ${n} som är registrerade motsvarar ${per10kTxt(v)} per 10 000 invånare, mot ${per10kTxt(rv)} i hela Sverige.`,
        () => `Med ${n} laddstationer på ${tal(folk)} invånare ligger ${N} långt över landets nivå, ${per10kTxt(v)} mot ${per10kTxt(rv)} per 10 000 invånare.`,
        () => `Det finns ${ggr(v / rv)} gånger så många registrerade laddstationer per invånare ${ii} som i Sverige i stort: ${n} stationer, eller ${per10kTxt(v)} på varje 10 000 invånare.`,
      ] });
  }
  if (hpc.length >= 3) {
    const a = andel(hpc.length, n), ra = hpcAndelRiket;
    add({ id: "hpc", bas: ["hpc-andel"], rad: "Andel 150 kW+", x: pct(a), r: pct(ra), kvot: a / ra, lead: a / ra >= 1.6,
      t: [
        () => `${hpc.length} av de ${n} laddstationerna ${ii} klarar 150 kW eller mer, ${pct(a)} mot ${pct(ra)} i landet som helhet.`,
        () => `Andelen kraftiga laddare är hög ${ii}: av ${n} registrerade laddstationer ger ${hpc.length} minst 150 kW, alltså ${pct(a)} jämfört med ${pct(ra)} i Sverige.`,
        () => `Bland de ${n} laddstationerna ${ii} finns ${hpc.length} som laddar med 150 kW eller mer, ${ggr(a / ra)} gånger rikets andel på ${pct(ra)}.`,
      ] });
  }
  const kwDc = dc.filter((e) => e.extra.maxKw).map((e) => e.extra.maxKw);
  if (kwDc.length >= 5) {
    const v = median(kwDc), rv = dcKwRiket, hog = v > rv;
    add({ id: "dckw", bas: ["dc-median-hog", "dc-median-lag", "dc50"], rad: "Median för snabbladdarnas effekt", x: `${v} kW`, r: `${rv} kW`, kvot: (hog ? v / rv : rv / v) ** 0.7, raa: hog ? v / rv : rv / v, hog, lead: (hog ? v / rv : rv / v) >= 1.5, // dämpad: medianen tar stora steg (50/100/150 kW)
      t: hog ? [
        () => `Av de ${n} laddstationerna ${ii} är ${dc.length} snabbladdare, och medianen för deras registrerade effekt är ${v} kW, mot ${rv} kW i hela landet.`,
        () => `Snabbladdarna ${ii} är kraftigare än i resten av landet: hälften av dem med angiven effekt ger minst ${v} kW, ${ggr(v / rv)} gånger rikets median på ${rv} kW, och totalt finns ${n} laddstationer.`,
        () => `${N} har ${n} registrerade laddstationer, och den typiska snabbladdaren där är på ${v} kW, där landets median ligger på ${rv} kW.`,
        () => `Mittvärdet för effekten hos snabbladdarna ${ii} är ${v} kW, högre än rikets ${rv} kW, räknat på ${kwDc.length} av de ${n} laddstationerna.`,
      ] : [
        () => `Av de ${n} laddstationerna ${ii} är ${dc.length} snabbladdare, men medianen för deras effekt är bara ${v} kW, mot ${rv} kW i hela landet.`,
        () => `Snabbladdarna ${ii} är svagare än i resten av landet: hälften av dem med angiven effekt ger högst ${v} kW, medan rikets median är ${rv} kW, och totalt finns ${n} laddstationer.`,
        () => `${N} har ${n} registrerade laddstationer, och den typiska snabbladdaren där är på ${v} kW, mindre än landets median på ${rv} kW.`,
        () => `Mittvärdet för effekten hos snabbladdarna ${ii} är ${v} kW, lägre än rikets ${rv} kW, räknat på ${kwDc.length} av de ${n} laddstationerna.`,
        () => `Snabbladdning finns ${ii}, men mest i form av äldre och mindre laddare: av ${n} registrerade laddstationer är ${dc.length} snabbladdare, och hälften av dem med känd effekt ger ${v} kW eller mindre.`,
      ] });
  }
  if (bilar?.el && bilar.alla && palitlig(bilar)) {
    const a = andel(bilar.el, bilar.alla), ra = elAndelRiket, hog = a > ra;
    add({ id: "elandel", bas: ["elandel-hog", "elandel-lag", "per1000-hog", "per1000-lag"], rad: `Andel elbilar av personbilarna ${ARTAL}`, x: pct(a), r: pct(ra), kvot: hog ? a / ra : ra / a, hog, lead: (hog ? a / ra : ra / a) >= 1.3,
      t: hog ? [
        () => `${N} har ${n} registrerade laddstationer och fler elbilar än genomsnittet: ${pct(a)} av personbilarna i trafik gick på el vid slutet av ${ARTAL}, mot ${pct(ra)} i riket.`,
        () => `Elbilarna är många ${ii}, ${tal(bilar.el)} av ${tal(bilar.alla)} personbilar (${pct(a)} mot ${pct(ra)} i hela landet), och de delar på ${n} registrerade laddstationer.`,
        () => `Var ${var_(a)}:e personbil ${ii} var en elbil vid slutet av ${ARTAL}, mot var ${var_(ra)}:e i landet, och här finns ${n} registrerade laddstationer.`,
        () => `Trafikanalys räknade ${tal(bilar.el)} elbilar ${ii} vid slutet av ${ARTAL}, en högre andel av bilparken än i riket (${pct(a)} mot ${pct(ra)}), och kartan visar ${n} laddstationer.`,
      ] : [
        () => `Elbilarna är färre än i resten av landet ${ii}: ${pct(a)} av personbilarna mot ${pct(ra)} i riket, och här finns ${n} registrerade laddstationer.`,
        () => `${N} har ${n} registrerade laddstationer men bara ${tal(bilar.el)} elbilar i trafik, ${pct(a)} av personbilarna mot ${pct(ra)} i hela Sverige.`,
        () => `Bara var ${var_(a)}:e personbil ${ii} var en elbil vid slutet av ${ARTAL}, mot var ${var_(ra)}:e i riket, och laddstationerna här är ${n}.`,
        () => `Trafikanalys räknade ${tal(bilar.el)} elbilar ${ii} vid slutet av ${ARTAL}, en lägre andel av bilparken än i riket (${pct(a)} mot ${pct(ra)}), och kartan visar ${n} laddstationer.`,
      ] });
  }
  if (bilar?.el && n && palitlig(bilar)) {
    const v = andel(bilar.el, n), rv = perStRiket;
    if (v < rv) add({ id: "perst", bas: ["perst-lag"], rad: "Elbilar per laddstation", x: tal(v), r: tal(rv), kvot: (rv / v) ** 0.8, raa: rv / v, hog: false, lead: rv / v >= 2.5, min: 1.3, // dämpad: säger nästan samma sak som stationer per invånare
      t: [
        () => `${n} laddstationer är registrerade ${ii}, och det blir bara ${tal(v)} elbilar per station, mot ${tal(rv)} i riket.`,
        () => `Jämfört med antalet elbilar finns många laddstationer ${ii}: ${tal(bilar.el)} elbilar delar på ${n} stationer, ${tal(v)} per station mot ${tal(rv)} i landet.`,
        () => `På varje registrerad laddstation ${ii} går ${tal(v)} elbilar, långt under rikets ${tal(rv)}, eftersom ${N} har ${n} stationer men ${tal(bilar.el)} elbilar.`,
        () => `Elbilarna är få i förhållande till laddstationerna ${ii}: ${n} stationer på ${tal(bilar.el)} elbilar ger ${tal(v)} bilar per station, där riket har ${tal(rv)}.`,
      ] });
  }
  if (n >= 20) {
    const a11 = x.enheter.filter(ac11).length, a = andel(a11, n), ra = ac11Riket;
    add({ id: "ac11", bas: ["ac11"], rad: "Andel för högst 11 kW", x: pct(a), r: pct(ra), kvot: a / ra, hog: true, lead: a / ra >= 1.5,
      t: [
        () => `Många av de ${n} laddstationerna ${ii} är långsamma: ${a11} är registrerade för högst 11 kW, ${pct(a)} mot ${pct(ra)} i landet.`,
        () => `${N} har ${n} registrerade laddstationer, och ${pct(a)} av dem ger högst 11 kW växelström, mot ${pct(ra)} i hela Sverige.`,
        () => `Laddstationerna ${ii} är ofta små stolpar för normalladdning: ${a11} av ${n} är på 11 kW eller mindre, ${ggr(a / ra)} gånger rikets andel.`,
      ] });
  }
  {
    const avg = x.enheter.filter((e) => e.extra.avgift === true).length, a = andel(avg, n), ra = avgiftRiket;
    if (avg >= 8) add({ id: "avgift", bas: ["avgift"], rad: "Märkta med avgift för laddningen", x: pct(a), r: pct(ra), kvot: a / ra, hog: true, lead: a / ra >= 2,
      t: [
        () => `${avg} av ${n} laddstationer ${ii} är uttryckligen märkta med avgift, ${pct(a)} mot ${pct(ra)} i riket.`,
        () => `Avgiften är ovanligt ofta angiven ${ii}: för ${avg} av de ${n} registrerade laddstationerna står det att laddningen kostar, mot ${pct(ra)} av stationerna i landet.`,
        () => `${N} har ${n} registrerade laddstationer, och ${pct(a)} av dem är märkta med avgift i kartan, ${ggr(a / ra)} gånger rikets andel.`,
      ] });
  }
  {
    const kund = x.enheter.filter((e) => e.extra.kund).length, a = andel(kund, n), ra = andelRiket((e) => e.extra.kund);
    if (kund >= 5) add({ id: "kund", bas: ["kund"], rad: "Bara för kunder", x: pct(a), r: pct(ra), kvot: a / ra, hog: true, lead: kund >= 8 && a / ra >= 2,
      t: [
        () => `${kund} av de ${n} laddstationerna ${ii} är märkta som bara för kunder, ${pct(a)} mot ${pct(ra)} i landet.`,
        () => `Många laddstationer ${ii} står på parkeringar för kunder till butiker, hotell och restauranger: ${kund} av ${n}, mot ${pct(ra)} i riket.`,
        () => `${N} har ${n} registrerade laddstationer, men ${pct(a)} av dem är reserverade för kunder enligt kartan.`,
      ] });
  }
  {
    const k = x.enheter.filter(harKort).length, a = andel(k, n);
    if (k >= 4) add({ id: "kort", bas: ["kort"], rad: "Betalkort eller kontaktlöst angivet", x: pct(a), r: pct(kortRiket), kvot: a / kortRiket, hog: true, lead: a / kortRiket >= 1.9,
      t: [
        () => `Betalkort eller kontaktlös betalning är angivet för ${k} av de ${n} laddstationerna ${ii}, ${pct(a)} mot ${pct(kortRiket)} i landet, där uppgiften oftast saknas.`,
        () => `${N} har ${n} registrerade laddstationer, och för ${k} av dem står det i kartan att du kan betala med kort, ${ggr(a / kortRiket)} gånger rikets andel.`,
      ] });
  }
  {
    const k = x.enheter.filter(harApp).length, a = andel(k, n);
    if (k >= 5) add({ id: "app", bas: ["app"], rad: "Start med app angivet", x: pct(a), r: pct(appRiket), kvot: a / appRiket, hog: true, lead: a / appRiket >= 2,
      t: [
        () => `Hos ${k} av de ${n} laddstationerna ${ii} är det angivet att laddningen startas med en app, ${pct(a)} mot ${pct(appRiket)} i hela landet.`,
        () => `${N} har ${n} registrerade laddstationer, och för ${pct(a)} av dem anger kartan att du startar laddningen i en app, mot ${pct(appRiket)} i riket.`,
      ] });
  }
  if (n >= 20) {
    const u = x.enheter.filter((e) => !e.extra.maxKw).length, a = andel(u, n);
    add({ id: "kwutan", bas: ["kw-utan"], rad: "Effekt ej angiven", x: `${u} av ${n}`, r: pct(utanKwRiket), kvot: a / utanKwRiket, hog: true, lead: a / utanKwRiket >= 1.5,
      t: [
        () => `För ${u} av de ${n} laddstationerna ${ii} saknas angiven effekt, ${pct(a)} mot ${pct(utanKwRiket)} i landet, så tabellerna nedan visar dem som ”effekt ej angiven”.`,
        () => `${N} har ${n} registrerade laddstationer, men effekten är okänd för ${pct(a)} av dem, en större andel än rikets ${pct(utanKwRiket)}.`,
        () => `Hur kraftiga laddstationerna ${ii} är går ofta inte att se i kartan: ${u} av ${n} saknar uppgift om effekt, ${ggr(a / utanKwRiket)} gånger rikets andel.`,
      ] });
  }
  {
    const xu = x.enheter.filter((e) => e.extra.uttag), v = andel(sumUttag(xu), xu.length);
    if (xu.length >= 10) add({ id: "uttag", bas: ["uttag-snitt"], rad: "Angivna uttag per station", x: tal(v, 1), r: tal(uttagRiket, 1), kvot: v >= uttagRiket ? v / uttagRiket : uttagRiket / v, hog: v >= uttagRiket, lead: v / uttagRiket >= 1.5,
      t: [
        () => `Laddstationerna ${ii} är större än genomsnittet: de ${xu.length} av ${n} som har antalet kontakter angivet har ${tal(v, 1)} uttag var, mot ${tal(uttagRiket, 1)} i riket.`,
        () => `${N} har ${n} registrerade laddstationer med i snitt ${tal(v, 1)} uttag per station där antalet är angivet, ${ggr(v / uttagRiket)} gånger landets snitt.`,
      ] });
  }
  {
    const g = x.enheter.filter((e) => e.extra.avgift === false).length, a = andel(g, n), ra = andelRiket((e) => e.extra.avgift === false);
    if (g >= 3) add({ id: "gratis", bas: ["gratis"], rad: "Märkta som avgiftsfria", x: `${g} av ${n}`, r: pct(ra), kvot: a / ra, hog: true, lead: g >= 5 && a / ra >= 2.5,
      t: [
        () => `${g} av de ${n} laddstationerna ${ii} är märkta som avgiftsfria i kartan, ${pct(a)} mot ${pct(ra)} i landet. Kontrollera på plats, villkoren kan ha ändrats.`,
        () => `${N} har ${n} registrerade laddstationer, och ${g} av dem är märkta som gratis att ladda vid, en ovanligt stor andel jämfört med rikets ${pct(ra)}.`,
      ] });
  }
  {
    const d = x.enheter.filter((e) => e.extra.dygnetRunt).length, a = andel(d, n), ra = andelRiket((e) => e.extra.dygnetRunt);
    if (d >= 4) add({ id: "dygn", bas: ["dygnet-runt"], rad: "Märkta öppna dygnet runt", x: `${d} av ${n}`, r: pct(ra), kvot: a / ra, hog: true, lead: d >= 6 && a / ra >= 2.5,
      t: [
        () => `${d} av de ${n} laddstationerna ${ii} är uttryckligen märkta som öppna dygnet runt, ${pct(a)} mot ${pct(ra)} i landet.`,
        () => `${N} har ${n} registrerade laddstationer, och ${pct(a)} av dem är märkta som öppna dygnet runt, ${ggr(a / ra)} gånger rikets andel.`,
      ] });
  }
  if (dc.length >= 8) {
    const t = dc.filter((e) => e.kedja === "Tesla").length, a = andel(t, dc.length), ra = andel(DC.filter((e) => e.kedja === "Tesla").length, DC.length);
    if (t >= 3) add({ id: "tesla", bas: ["tesla-andel", "tesla"], rad: "Teslas andel av snabbladdarna", x: pct(a), r: pct(ra), kvot: a / ra, hog: true, lead: a / ra >= 2,
      t: [
        () => `Teslas Supercharger-platser är ${t} av de ${dc.length} snabbladdarna bland ${n} laddstationer ${ii}, ${pct(a)} mot ${pct(ra)} i landet.`,
        () => `${N} har ${n} registrerade laddstationer, och Tesla står för ${pct(a)} av snabbladdarna där, ${ggr(a / ra)} gånger så stor andel som i riket.`,
      ] });
  }
  {
    const a = andel(dc.length, n), ra = dcAndelRiket, hog = a > ra;
    if (dc.length >= 3 && (hog || n >= 30)) add({ id: "dcandel", bas: ["dc-hog", "dc-lag"], rad: "Andel snabbladdare", x: pct(a), r: pct(ra), kvot: hog ? a / ra : ra / a, hog, lead: (hog ? a / ra : ra / a) >= 1.5,
      t: hog ? [
        () => `${dc.length} av de ${n} laddstationerna ${ii} är snabbladdare, ${pct(a)} mot ${pct(ra)} i riket.`,
        () => `${N} har ${n} registrerade laddstationer, och ovanligt många av dem laddar med likström: ${pct(a)} är snabbladdare, mot ${pct(ra)} i hela landet.`,
      ] : [
        () => `Bara ${dc.length} av de ${n} laddstationerna ${ii} är snabbladdare, ${pct(a)} mot ${pct(ra)} i riket; resten är för normalladdning.`,
        () => `${N} har ${n} registrerade laddstationer, men snabbladdarna är få: ${pct(a)} av stationerna, jämfört med ${pct(ra)} i hela landet.`,
      ] });
  }
  // Bara i tabellen (ingen formulering för svaret).
  if (bilar?.elForra && palitlig(bilar)) {
    const t = andel(bilar.el, bilar.elForra) - 1;
    add({ id: "tillvaxt", bas: [], rad: `Ökning av elbilarna under ${ARTAL}`, x: pct(t), r: pct(tillvaxtRiket), kvot: t > tillvaxtRiket ? t / tillvaxtRiket : tillvaxtRiket / Math.max(t, 0.01), hog: t > tillvaxtRiket, lead: false, min: 1.5 });
  }
  if (bilar?.elNyreg && bilar.allaNyreg >= 300 && palitlig(bilar)) {
    const a = andel(bilar.elNyreg, bilar.allaNyreg);
    const hog = a > nyregRiket;
    add({ id: "nyreg", bas: ["nyreg-hog", "nyreg-lag"], rad: `Elbilar av nyregistreringarna ${ARTAL}`, x: pct(a), r: pct(nyregRiket), kvot: hog ? a / nyregRiket : nyregRiket / a, hog, lead: true,
      t: [
        () => `${N} har ${n} registrerade laddstationer, och av de ${tal(bilar.allaNyreg)} personbilar som nyregistrerades där under ${ARTAL} var ${pct(a)} elbilar, mot ${pct(nyregRiket)} i hela landet.`,
        () => `Elbilarna tar ${hog ? "större" : "mindre"} plats bland de nya bilarna ${ii} än i riket: ${tal(bilar.elNyreg)} av ${tal(bilar.allaNyreg)} nyregistreringar under ${ARTAL}, och kartan visar ${n} laddstationer.`,
      ] });
  }
  {
    const b = x.enheter.filter((e) => /\b(ICA|Coop|Lidl|Willys|Hemköp|City Gross|Netto|Maxi)\b/.test(e.namn)).length;
    const rb = andelRiket((e) => /\b(ICA|Coop|Lidl|Willys|Hemköp|City Gross|Netto|Maxi)\b/.test(e.namn));
    if (b >= 5) add({ id: "butik", bas: [], rad: "Vid matbutiker enligt namnet", x: `${b} av ${n}`, r: pct(rb), kvot: andel(b, n) / rb, hog: true, lead: false, min: 1 });
  }
  // Placering bland kommunerna (eller länen). Inget riksvärde att dela med, så kvoten är låg och placeringen öppnar
  // bara sidor där inget mått avviker tydligt; den står alltid i tabellen när området ligger högt.
  {
    const alla = o.slag === "kommun" ? KAT.kommuner : KAT.lan;
    const ord = o.slag === "kommun" ? "kommuner" : "län";
    const rang = (f) => 1 + alla.filter((y) => f(y) > f(x)).length;
    const plats = (k) => (k === 1 ? "1:a" : k === 2 ? "2:a" : `${k}:e`);
    const rn = rang((y) => y.enheter.length), rd = rang((y) => y.dc.length), rh = rang((y) => y.hpc.length);
    const gr = o.slag === "kommun" ? 15 : 5;
    if (rn <= gr) ut.push({ id: "rang-n", bas: ["rang-dc", "rang-dc-1"], rad: "Placering, laddstationer", x: plats(rn), r: `av ${alla.length}`, kvot: 1.25 - rn / 100, hog: true, lead: true,
      t: [
        () => (rn === 1 ? `${N} har ${n} registrerade laddstationer, flest av alla ${ord} i Sverige.` : `${N} har ${n} registrerade laddstationer, fler än alla utom ${rn - 1 === 1 ? (o.slag === "kommun" ? "en kommun" : "ett län") : `${rn - 1} ${ord}`} i landet.`),
        () => `Med ${n} registrerade laddstationer ligger ${N} på ${plats(rn)} plats bland Sveriges ${ord}, och ${dc.length} av stationerna är snabbladdare.`,
        () => (rn === 1 ? `Inget ${o.slag === "kommun" ? "annan kommun" : "annat län"} har så många registrerade laddstationer som ${N}, ${n} stycken.` : `Bara ${rn - 1} ${ord} i Sverige har fler registrerade laddstationer än ${N}, som har ${n}, varav ${hpc.length} på 150 kW eller mer.`),
      ] });
    if (rd <= (o.slag === "kommun" ? 10 : 4) && dc.length) ut.push({ id: "rang-dc", bas: ["rang-dc", "rang-dc-1"], rad: "Placering, snabbladdare", x: plats(rd), r: `av ${alla.length}`, kvot: 1.22 - rd / 100, hog: true, lead: true,
      t: [
        () => `Av de ${n} laddstationerna ${ii} är ${dc.length} snabbladdare, ${rd === 1 ? `flest av alla ${ord}` : `fler än i alla utom ${rd - 1} ${ord}`} i landet.`,
        () => `${N} har ${n} registrerade laddstationer, och med ${dc.length} snabbladdare ligger ${o.slag === "kommun" ? "kommunen" : "länet"} på ${plats(rd)} plats i Sverige räknat i snabbladdning.`,
      ] });
    if (rh <= (o.slag === "kommun" ? 10 : 4) && hpc.length) ut.push({ id: "rang-hpc", bas: [], rad: "Placering, 150 kW+", x: plats(rh), r: `av ${alla.length}`, kvot: 1.2 - rh / 100, hog: true, lead: true,
      t: [
        () => `${hpc.length} av de ${n} laddstationerna ${ii} klarar 150 kW eller mer, och bara ${rh - 1} ${ord} har fler sådana laddare.`,
        () => `${N} har ${n} registrerade laddstationer, varav ${hpc.length} för minst 150 kW, vilket ger ${plats(rh)} plats bland landets ${ord}.`,
      ] });
  }
  return ut.sort((a, b) => b.kvot - a.kvot);
}

const MATT = new Map(OMRADEN.map((o) => [o.id, matt(o)]));
/** Svaret överst: måttet med störst kvot, med en formulering som används på högst två sidor. */
const LEDARE = (() => {
  const ut = new Map(), anv = new Map(); // "id:variant" -> antal sidor
  const kand = OMRADEN.map((o) => ({ o, m: MATT.get(o.id).filter((m) => m.lead && m.t) })).filter((y) => y.m.length);
  // Sidor med starkast avvikelse väljer först.
  kand.sort((a, b) => b.m[0].kvot - a.m[0].kvot || a.o.id.localeCompare(b.o.id));
  for (const { o, m } of kand) for (const mm of m) {
    // Hög och låg avvikelse har olika formuleringar och räknas var för sig.
    const nyck = (i) => `${mm.id}${mm.hog === false ? "-lag" : ""}:${i}`;
    const v = mm.t.findIndex((_, i) => (anv.get(nyck(i)) ?? 0) < 2);
    if (v < 0) continue;
    anv.set(nyck(v), (anv.get(nyck(v)) ?? 0) + 1);
    ut.set(o.id, { m: mm, text: mm.t[v](), bas: mm.bas });
    break;
  }
  return ut;
})();
// Kandidater av samma slag som svaret överst upprepas inte i resten av sidans meningar.
for (const [id, l] of LEDARE) KAND.set(id, KAND.get(id).filter((c) => !l.bas.includes(c.typ.replace(/^(kommun|lan)-/, ""))));
MAX_PER_TYP = typTak(OMRADEN, (o) => KAND.get(o.id).map((c) => ({ typ: c.typ, vikt: c.v, text: c.m })), { andel: 0.03, nyckel: (o) => o.id }).tak;
const VALDA = (() => {
  // Fördelning med tak per typ (MAX_PER_TYP sidor). Steg för steg höjs nivån: varje sida som har färre än `niva`
  // meningar försöker få en till. Är typen redan fullbelagd letar en utökande väg upp en sida som har typen och kan byta
  // till en annan av sina egna kandidater med ledig plats (även i flera led). Ingen sida förlorar en mening på det,
  // så sidor med få kandidater får sina meningar i stället för att de starkaste sidorna tar alla platser.
  // Typen räknas utan prefix (kommun-/lan-); typer som ger samma mening med "över"/"under" räknas som en typ.
  const bas = (t) => t.replace(/^(kommun|lan)-/, "").replace(/^vag-(?!glapp).*/, "vag").replace(/^(nyreg|per1000|dc-median)-(hog|lag)$/, "$1");
  const kand = new Map(OMRADEN.map((o) => [o.id, [...KAND.get(o.id)].sort((a, b) => b.v - a.v || a.typ.localeCompare(b.typ))]));
  const ok = new Map(OMRADEN.map((o) => [o.id, []]));
  const hallare = new Map(); // bas-typ -> Set av sid-id
  const har = (id, c) => ok.get(id).some((x) => bas(x.typ) === bas(c.typ));
  const ledig = (b) => (hallare.get(b)?.size ?? 0) < MAX_PER_TYP;
  const satt = (id, c) => { ok.get(id).push(c); const b = bas(c.typ); if (!hallare.has(b)) hallare.set(b, new Set()); hallare.get(b).add(id); };
  const tabort = (id, b) => { const v = ok.get(id); v.splice(v.findIndex((x) => bas(x.typ) === b), 1); hallare.get(b).delete(id); };
  // Försök ge sidan `id` en ny typ. `sett` hindrar att samma typ prövas två gånger i samma sökning.
  function ge(id, sett, djup) {
    const lista = kand.get(id).filter((c) => !har(id, c));
    for (const c of lista) { const b = bas(c.typ); if (ledig(b)) { satt(id, c); return true; } }
    if (djup <= 0) return false;
    for (const c of lista) {
      const b = bas(c.typ);
      if (sett.has(b)) continue;
      sett.add(b);
      for (const q of [...(hallare.get(b) ?? [])].sort()) {
        // q lämnar typen b om q kan få en annan typ i stället.
        tabort(q, b);
        hallare.get(b).add("__lås__"); // b hålls upptagen medan q söker ersättning
        const klar = ge(q, sett, djup - 1);
        hallare.get(b).delete("__lås__");
        if (klar) { satt(id, c); return true; }
        satt(q, kand.get(q).find((x) => bas(x.typ) === b));
      }
    }
    return false;
  }
  const ordning = [...OMRADEN].map((o) => o.id).sort((a, b) => kand.get(a).length - kand.get(b).length || a.localeCompare(b));
  for (let niva = 1; niva <= MAX_PER_SIDA; niva++) for (const id of ordning) if (ok.get(id).length < niva) ge(id, new Set(), 4);
  // Lediga platser som ingen utökande väg använde: starkaste kandidaten först, oavsett sida.
  const rest = OMRADEN.flatMap((o) => kand.get(o.id).map((c) => ({ id: o.id, c }))).sort((x, y) => y.c.v - x.c.v || x.id.localeCompare(y.id));
  for (const { id, c } of rest) if (ok.get(id).length < MAX_PER_SIDA && !har(id, c) && ledig(bas(c.typ))) satt(id, c);
  for (const v of ok.values()) v.sort((a, b) => b.v - a.v);
  return ok;
})();

/**
 * Sidans svar överst: först måttet där området skiljer sig mest från riket (med antal laddstationer och platsens namn
 * i en naturlig mening), sedan den starkaste av sidans övriga meningar.
 */
export const inledningFor = (x, slag) => {
  const l = LEDARE.get(`${slag}:${x.slug}`), m = meningarFor(x, slag);
  const forsta = l?.text ?? null;
  return forsta ? [forsta, ...m.slice(0, 1)].join(" ") : null;
};
/** Alla mått för området mot riket, starkast avvikelse först (tabellen "Det som sticker ut"). */
export const mattFor = (x, slag) => MATT.get(`${slag}:${x.slug}`) ?? [];
/** Måttet som öppnar sidan (id), för att styra avsnittens ordning. */
export const ledareFor = (x, slag) => LEDARE.get(`${slag}:${x.slug}`)?.m.id ?? null;

/** Valda meningar för en kommun (med egen sida) eller ett län, starkast först. */
export const meningarFor = (x, slag) => (VALDA.get(`${slag}:${x.slug}`) ?? []).map((c) => c.m);
/** För kontroll: hur många sidor varje typ används på. */
export const typStatistik = () => { const m = {}; for (const v of VALDA.values()) for (const c of v) m[c.typ] = (m[c.typ] ?? 0) + 1; return m; };
/** För kontroll: alla kandidater för ett område med typ och värde. */
export const kandidaterFor = (id) => (KAND.get(id) ?? []).map((c) => `${c.typ} ${c.v.toFixed(2)}`);
export const kandidatStatistik = () => Object.fromEntries([...VALDA].map(([id, v]) => [id, `${v.length}/${KAND.get(id).length}`]));
