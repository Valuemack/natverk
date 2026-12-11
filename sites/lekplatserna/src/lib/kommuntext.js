// Kommunsidans löptext. Varje mening bärs av ett faktum som skiljer sig mellan kommuner (se kommunfakta.js),
// och meningarna byggs av delar som bara tas med när faktumet finns. Ingen text här delas med andra sajter.
import { talText, avstandKm } from "@natverk/core/katalog.js";
import { UTRUSTNING, KAT } from "../site.js";
import { kommunFakta } from "./kommunfakta.js";
import { avstandFakta, aggLan } from "./fordjupning.js";
import { fordela } from "./varianter.js";
import { rang } from "./rang.js";
import SKYDDADE from "./skyddade.json";

export const dec = (x, d = 1) => (x == null ? "–" : x.toFixed(d).replace(".", ","));
export const meter = (km) => (km < 1 ? `${Math.round((km * 1000) / 10) * 10} meter` : `${dec(km)} km`);
export const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
const lista = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} och ${xs.at(-1)}`);
const ord = (n, en, fler) => (n === 1 ? en : fler);
// Fakta som hör ihop skrivs som en mening med semikolon i stället för flera korta mallmeningar.
// Vilka delar som finns styrs av kommunens fakta, så meningen blir olika mellan kommuner.
const STARTORD = /^(Räknat|Med|I|Bara|Ingen|Det|De|Snittet|Grannen|Mer|Från|Mest|Vanligast|Jämfört|Även|Avståndet|Lekplatserna|Bland|Några|Närliggande|Ungefär|Här|Glest|Tätt|Var|Nästan|Knappt|Drygt|Över|Under|Andelen|Kommunen|Sett|Åker|Av|Inom|Vill|Lite|Få|Per|För|Varken|Medianavståndet)\b/;
const sammanfoga = (s) => s.map((x, i) => (i ? x.replace(STARTORD, (m) => m.toLowerCase()) : x).replace(/\.$/, "")).join("; ") + ".";

// ---------- formuleringar med tak (2026-12-11, granskning omg 2) ----------
// Meningarna om täthet, närliggande kommuner och avstånd stod med samma ordalydelse på 90–281 kommunsidor. Nu har varje
// mening flera formuleringar som bär det som sticker ut i kommunen (läge mot länet, avstånd till den närliggande
// kommunen, andel inom 300 m), och varje formulering står på högst cirka 3 % av sajtens sidor (lib/varianter.js).
// Planen räknas en gång för alla kommuner. Skyddade sidor (src/lib/skyddade.json) är bara berörda längre ned.
const kmT = (km) => (km < 10 ? dec(km) : String(Math.round(km)));
const rangText = (f) => `plats ${f.plats} av ${f.antal} kommuner med lekplatser i listan`;

function tathetKand(k, f) {
  if (!f.per) return [];
  const kvot = f.per / f.riketPer, P = dec(f.per), R = dec(f.riketPer), L = f.lanPer ? dec(f.lanPer) : null, ln = f.lan?.namn;
  const c = (typ, vikt, text) => ({ typ, vikt, text });
  if (kvot >= 1.4) return [
    c("hog-a", 3, `Räknat per invånare är ${k.namn} en av de lekplatstätaste kommunerna: ${P} lekplatser per 10 000 invånare ger ${rangText(f)}, långt över riksnivån på ${R}.`),
    c("hog-b", 2, `${P} lekplatser per 10 000 invånare är mycket för en svensk kommun; riksnivån är ${R}, och ${k.namn} hamnar på plats ${f.plats} av ${f.antal}.`),
    L && c("hog-c", 2, `Få kommuner har så många lekplatser per invånare som ${k.namn}, ${P} per 10 000, mot ${L} i ${ln} och ${R} i hela landet.`),
    c("hog-d", 1, `Med ${P} per 10 000 invånare ligger ${k.namn} långt över riket (${R}) och på plats ${f.plats} bland de ${f.antal} kommunerna med lekplatser i listan.`),
  ].filter(Boolean);
  if (kvot >= 1.1) return [
    c("over-a", 3, `${k.namn} har något fler lekplatser per invånare än landet i stort, ${P} per 10 000 mot ${R}, och hamnar på ${rangText(f)}.`),
    L && c("over-b", 2, `Per invånare räknat ligger ${k.namn} över riksnivån: ${P} lekplatser per 10 000, mot ${R} i landet och ${L} i ${ln}.`),
    c("over-c", 1, `${P} lekplatser per 10 000 invånare placerar ${k.namn} på plats ${f.plats} av ${f.antal}, en bit över riket (${R}).`),
    c("over-d", 1, `Lite fler lekplatser per invånare än genomsnittet har ${k.namn}: ${P} per 10 000 invånare, där riket ligger på ${R}.`),
  ].filter(Boolean);
  if (kvot >= 0.9) return [
    c("lik-a", 3, `Med ${P} lekplatser per 10 000 invånare ligger ${k.namn} mycket nära riksnivån (${R}); det räcker till ${rangText(f)}.`),
    L && c("lik-b", 2, `${k.namn} har ungefär lika många lekplatser per invånare som landet, ${P} per 10 000 mot ${R}; i ${ln} är snittet ${L}.`),
    c("lik-c", 1, `Ungefär som riket i stort: ${P} lekplatser per 10 000 invånare i ${k.namn}, mot ${R}, vilket ger plats ${f.plats} av ${f.antal}.`),
    c("lik-d", 1, `Lekplatserna i ${k.namn} räcker till ${P} per 10 000 invånare, nästan exakt riksnivån på ${R} (plats ${f.plats} av ${f.antal}).`),
  ].filter(Boolean);
  if (kvot >= 0.6) return [
    c("under-a", 3, `I våra källor har ${k.namn} färre lekplatser per invånare än genomsnittet: ${P} per 10 000, mot ${R} i hela Sverige (${rangText(f)}).`),
    L && c("under-b", 2, `${P} lekplatser per 10 000 invånare är under riksnivån (${R}) och ${f.per < f.lanPer ? "under" : "över"} snittet i ${ln} (${L}); ${k.namn} hamnar på plats ${f.plats} av ${f.antal}.`),
    c("under-c", 1, `Per invånare har ${k.namn} färre registrerade lekplatser än landet: ${P} per 10 000 invånare, där riket har ${R}.`),
    c("under-d", 1, `Knappt ${Math.round((100 * f.per) / f.riketPer)} procent av riksnivån: så många lekplatser per invånare har ${k.namn} i våra källor, ${P} per 10 000 mot ${R}.`),
    c("under-e", 1, `Sett till folkmängden ligger ${k.namn} under snittet med ${P} lekplatser per 10 000 invånare, plats ${f.plats} av ${f.antal} (riket ${R}).`),
  ].filter(Boolean);
  const ner = f.plats > f.antal * 0.9 ? "bland den lägsta tiondelen" : "långt ner";
  return [
    c("lag-a", 3, `Bara ${P} lekplatser per 10 000 invånare finns registrerade i ${k.namn}, vilket placerar kommunen ${ner}, på ${rangText(f)}; riksnivån är ${R}${f.harOfficiell ? "" : ", och kommunen publicerar inget eget lekplatsregister som öppna data"}.`),
    !f.harOfficiell && c("lag-b", 3, `${k.namn} har inget eget lekplatsregister som öppna data, och i öppna kartdata blir det bara ${P} lekplatser per 10 000 invånare, mot ${R} i riket (plats ${f.plats} av ${f.antal}).`),
    L && c("lag-c", 2, `${P} lekplatser per 10 000 invånare är långt under både ${ln} (${L}) och riket (${R}); ${k.namn} hamnar på plats ${f.plats} av ${f.antal}.`),
    c("lag-d", 1, `Räknat per invånare är ${k.namn} ${ner === "långt ner" ? "en av de glesare kommunerna" : "en av de glesaste kommunerna"} i listan, med ${P} lekplatser per 10 000 mot ${R} i riket.`),
    c("lag-e", 1, `Under hälften av riksnivån: ${P} lekplatser per 10 000 invånare är vad våra källor visar för ${k.namn}, där landet har ${R}.`),
    c("lag-f", 1, `Det finns få lekplatser registrerade i ${k.namn} i förhållande till folkmängden, ${P} per 10 000 invånare (plats ${f.plats} av ${f.antal}, riket ${R}).`),
  ].filter(Boolean);
}

function narliggandeKand(k, f) {
  const g = f.grannar.filter((x) => x.per);
  if (!g.length) return [];
  const hog = [...g].sort((a, b) => b.per - a.per)[0], lag = [...g].sort((a, b) => a.per - b.per)[0];
  const km = (x) => (k.lat != null && x.k.lat != null ? avstandKm(k, x.k) : null);
  const c = (typ, vikt, text) => ({ typ, vikt, text });
  if (hog.per > f.per * 1.25) {
    const d = km(hog), H = hog.k.namn, p = dec(hog.per);
    return [
      c("hog-a", 2, `Närliggande ${H} har betydligt fler, ${p} per 10 000.`),
      d && c("hog-b", 3, `${H}, ungefär ${kmT(d)} km bort räknat mellan kommunernas mitt, har ${p} per 10 000.`),
      c("hog-c", 2, `Bland de närliggande kommunerna sticker ${H} ut med ${p} per 10 000.`),
      c("hog-d", 1, `Det är klart färre än i ${H} närmast, med ${p} per 10 000.`),
      hog.per > f.per * 2 && c("hog-e", 3, `${H} i närheten har mer än dubbelt så många per invånare, ${p} per 10 000.`),
      d && c("hog-f", 2, `Åker man ${kmT(d)} km till ${H} är tätheten högre, ${p} lekplatser per 10 000 invånare.`),
      c("hog-g", 1, `Av kommunerna runt omkring har ${H} flest per invånare, ${p} per 10 000.`),
    ].filter(Boolean);
  }
  if (lag.per < f.per * 0.75) {
    const d = km(lag), Lg = lag.k.namn, p = dec(lag.per);
    return [
      c("lag-a", 2, `Det är fler än i närliggande ${Lg}, som har ${p} per 10 000.`),
      d && c("lag-b", 3, `${Lg}, ungefär ${kmT(d)} km bort räknat mellan kommunernas mitt, har bara ${p} per 10 000.`),
      c("lag-c", 2, `Bland de närliggande kommunerna har ${Lg} lägst täthet, ${p} per 10 000.`),
      lag.per * 2 < f.per && c("lag-d", 3, `Det är mer än dubbelt så många per invånare som i ${Lg} i närheten (${p} per 10 000).`),
      c("lag-e", 1, `Av kommunerna runt omkring har ${Lg} färst per invånare, ${p} per 10 000.`),
      d && c("lag-f", 2, `I ${Lg}, ${kmT(d)} km bort, är det glesare: ${p} lekplatser per 10 000 invånare.`),
    ].filter(Boolean);
  }
  return [];
}

function avstandKand(k, f) {
  if (!f.nnMedian || f.geo < 3) return [];
  const m = meter(f.nnMedian), rm = meter(f.riketNn), K = k.namn;
  const lanNn = f.lan ? aggLan(KAT.lan.find((l) => l.slug === k.lanSlug)).nn : null;
  const lm = lanNn ? meter(lanNn) : null, ln = f.lan?.kortnamn;
  const c = (typ, vikt, text) => ({ typ, vikt, text });
  if (f.nnMedian < f.riketNn * 0.8) return [
    c("kort-a", 2, `Från en typisk lekplats i ${K} är det ${m} till nästa, kortare än riksmedianen på ${rm}.`),
    c("kort-b", 2, `Lekplatserna i ${K} ligger tätt: i mitten av fördelningen är det ${m} till närmaste andra lekplats, mot ${rm} i landet.`),
    lanNn && f.nnMedian < lanNn && c("kort-c", 3, `${m} skiljer en typisk lekplats i ${K} från nästa, kortare än både ${ln} (${lm}) och riket (${rm}).`),
    c("kort-d", 1, `Avståndet till nästa lekplats är kort i ${K}, ${m} i ett typiskt fall mot ${rm} i hela landet.`),
    c("kort-e", 1, `I ${K} har en typisk lekplats en annan lekplats ${m} bort, tätare än riksmedianen på ${rm}.`),
    lanNn && c("kort-f", 2, `Medianavståndet mellan lekplatserna i ${K} är ${m}; i ${ln} är det ${lm} och i landet ${rm}.`),
    c("kort-g", 1, `Det är nära mellan lekplatserna i ${K}: ${m} till nästa i mitten av fördelningen, där riket ligger på ${rm}.`),
  ].filter(Boolean);
  if (f.nnMedian > f.riketNn * 1.25) return [
    c("lang-a", 2, `Från en typisk lekplats i ${K} är det ${m} till nästa, längre än riksmedianen på ${rm}.`),
    c("lang-b", 2, `Det är glest mellan lekplatserna i ${K}: i mitten av fördelningen är det ${m} till närmaste andra, mot ${rm} i landet.`),
    lanNn && f.nnMedian > lanNn && c("lang-c", 3, `${m} skiljer en typisk lekplats i ${K} från nästa, längre än både ${ln} (${lm}) och riket (${rm}).`),
    c("lang-d", 1, `Avståndet till nästa lekplats är långt i ${K}, ${m} i ett typiskt fall mot ${rm} i hela landet.`),
    c("lang-e", 1, `I ${K} har en typisk lekplats närmaste andra lekplats ${m} bort, glesare än riksmedianen på ${rm}.`),
    lanNn && c("lang-f", 2, `Medianavståndet mellan lekplatserna i ${K} är ${m}; i ${ln} är det ${lm} och i landet ${rm}.`),
  ].filter(Boolean);
  return [
    c("lika-a", 2, `Från en typisk lekplats i ${K} är det ${m} till nästa, ungefär som i landet i stort.`),
    c("lika-b", 2, `Lekplatserna i ${K} ligger ungefär lika tätt som i resten av landet: ${m} till närmaste andra i mitten av fördelningen, mot ${rm} i riket.`),
    lanNn && c("lika-c", 3, `${m} skiljer en typisk lekplats i ${K} från nästa; ${ln} har ${lm} och riket ${rm}.`),
    c("lika-d", 1, `Avståndet till nästa lekplats är i ${K} ${m} i ett typiskt fall, nära riksmedianen på ${rm}.`),
    c("lika-e", 1, `I ${K} har en typisk lekplats en annan lekplats ${m} bort, som i landet i stort (${rm}).`),
    c("lika-f", 1, `Varken tätt eller glest: i mitten av fördelningen är det ${m} mellan lekplatserna i ${K} (riket ${rm}).`),
  ].filter(Boolean);
}

function inom300Kand(k, f) {
  if (!f.nnMedian || f.geo < 3) return [];
  const a = f.inom300 / f.geo, P = pct(f.inom300, f.geo), K = k.namn, n = f.inom300, g = f.geo;
  const c = (typ, vikt, text) => ({ typ, vikt, text });
  if (a > 0.7) return [
    c("hog-a", 2, `${P} procent av lekplatserna har en annan lekplats inom 300 meter, så det är lätt att byta om barnen tröttnar.`),
    c("hog-b", 2, `${n} av ${g} lekplatser har en annan inom 300 meter, så det går att gå mellan flera på en förmiddag.`),
    c("hog-c", 1, `Inom 300 meter från ${P} procent av lekplatserna finns ytterligare en.`),
    c("hog-d", 1, `Nästan alltid finns en till inom gångavstånd: ${n} av ${g} lekplatser har en annan inom 300 meter.`),
    c("hog-e", 1, `Det gäller de flesta: ${P} procent har en annan lekplats högst 300 meter bort.`),
  ];
  if (a < 0.35) return [
    c("lag-a", 2, `${P} procent av lekplatserna har en annan lekplats inom 300 meter, så räkna med en promenad eller cykeltur mellan dem.`),
    c("lag-b", 2, `Bara ${n} av ${g} lekplatser har en annan inom 300 meter, så de flesta ligger för sig själva.`),
    c("lag-c", 1, `Det är ovanligt med en till lekplats inom 300 meter; så är det för ${P} procent av dem.`),
    c("lag-d", 1, `Vill barnen byta lekplats blir det oftast en bit att gå: ${n} av ${g} har en annan inom 300 meter.`),
    c("lag-e", 1, `Inom 300 meter från en lekplats finns det sällan en till, bara för ${P} procent.`),
  ];
  return [
    c("mitt-a", 2, `${P} procent av lekplatserna har en annan lekplats inom 300 meter.`),
    c("mitt-b", 2, `${n} av ${g} lekplatser har en annan inom 300 meter.`),
    c("mitt-c", 1, `Ungefär ${a >= 0.5 ? "varannan eller fler" : "var tredje till varannan"} lekplats har en till inom 300 meter (${P} procent).`),
    c("mitt-d", 1, `Inom 300 meter från ${P} procent av lekplatserna finns ytterligare en.`),
    c("mitt-e", 1, `För ${n} av de ${g} lekplatserna med känt läge ligger nästa lekplats högst 300 meter bort.`),
    c("mitt-f", 1, `Andelen med en annan lekplats inom 300 meter är ${P} procent.`),
  ];
}

// Svaret överst på kommunsidan: vem som står för uppgiften och hur många. text = [före, efter] runt "<strong>N lekplatser</strong>".
// Skyddade sidor får alltid den gamla formuleringen (första kandidaten).
function svarKand(k, f) {
  const K = k.namn, c = (typ, vikt, fore, efter = ` i ${K}`) => ({ typ, vikt, text: [fore, efter] });
  if (f.harOfficiell) return [
    c("reg-a", 1, "Kommunens eget register och öppna kartdata visar"),
    c("reg-b", 1, `${K} kommuns register över lekplatser, kompletterat med öppna kartdata, har`, ""),
    c("reg-c", 1, "Tillsammans visar kommunens öppna data och öppna kartdata", ` i ${K}`),
    c("reg-d", 1, `I ${K} finns`, " enligt kommunens eget register och öppna kartdata"),
  ];
  if (f.n < 15) return [
    c("fa-a", 1, "Öppna kartdata har bara"),
    c("fa-b", 1, `I ${K} känner vi bara till`, ", alla från öppna kartdata"),
    c("fa-c", 1, "Bara", ` i ${K} finns med i öppna kartdata`),
    c("fa-d", 1, `Öppna kartdata, vår enda källa för ${K}, visar`, ""),
    c("fa-e", 1, `Kommunen publicerar inget eget register, och i öppna kartdata finns`, ` i ${K}`),
  ];
  return [
    c("osm-a", 1, "Öppna kartdata visar"),
    c("osm-b", 1, "I öppna kartdata finns"),
    c("osm-c", 1, `Vi känner till`, ` i ${K}, alla från öppna kartdata`),
    c("osm-d", 1, "Öppna kartdata räknar"),
    c("osm-e", 1, `${K} publicerar inget eget lekplatsregister, men öppna kartdata har`, ""),
    c("osm-f", 1, "Enligt öppna kartdata finns det", ` i ${K}`),
    c("osm-g", 1, `Utan något eget register från kommunen bygger listan för ${K} på öppna kartdata:`, ""),
    c("osm-h", 1, "Kartläggningen i öppna kartdata ger"),
  ];
}


// ---------- fler meningstyper med trösklar (2026-12-11) ----------
// Nya jämförelser i stället för nya formuleringar: hur många närliggande kommuner som har fler, närmaste kommunen,
// rang i länet och landet. Varje typ står bara där tröskeln är uppfylld.
const iLan = (k) => { const l = KAT.lan.find((x) => x.slug === k.lanSlug); return l ? (l.kortnamn === "Gotland" ? "på Gotland" : `i ${l.namn}`) : null; };
function narlExtra(k, f) {
  const g = f.grannar.filter((x) => x.per);
  if (g.length < 3 || !f.per) return [];
  const K = k.namn, c = (typ, vikt, text) => ({ typ, vikt, text });
  const hog = g.filter((x) => x.per > f.per).length;
  const snitt = g.reduce((s, x) => s + x.per, 0) / g.length;
  const ut = [];
  if (hog === g.length) ut.push(c("x-allahog", 3, `Alla ${g.length} närliggande kommuner har fler lekplatser per invånare än ${K}.`));
  else if (hog === 0) ut.push(c("x-allalag", 3, `Ingen av de ${g.length} närliggande kommunerna har så många lekplatser per invånare som ${K}.`));
  else if (hog >= g.length * 0.66) ut.push(c("x-flestahog", 2, `${hog} av ${g.length} närliggande kommuner har fler lekplatser per invånare.`));
  else if (hog <= g.length * 0.34) ut.push(c("x-flestalag", 2, `Bara ${hog} av ${g.length} närliggande kommuner har fler lekplatser per invånare än ${K}.`));
  if (snitt > f.per * 1.15) ut.push(c("x-snitthog", 1, `Räknat som snitt har de närliggande kommunerna ${dec(snitt)} per 10 000 invånare, alltså fler än ${K}.`));
  if (snitt < f.per * 0.85) ut.push(c("x-snittlag", 1, `De närliggande kommunerna har i snitt ${dec(snitt)} per 10 000 invånare, färre än ${K}.`));
  const n0 = k.lat != null ? g.filter((x) => x.k.lat != null).map((x) => ({ ...x, d: avstandKm(k, x.k) })).sort((a, b) => a.d - b.d)[0] : null;
  if (n0) {
    if (n0.per > f.per * 1.1) ut.push(c("x-narmhog", 2, `Närmast ligger ${n0.k.namn}, cirka ${kmT(n0.d)} km mellan kommunernas mitt, med fler per invånare: ${dec(n0.per)} per 10 000.`));
    else if (n0.per < f.per * 0.9) ut.push(c("x-narmlag", 2, `Grannen närmast, ${n0.k.namn} cirka ${kmT(n0.d)} km bort, har färre: ${dec(n0.per)} per 10 000 invånare.`));
    else ut.push(c("x-narmlika", 1, `${n0.k.namn}, närmast av kommunerna runt omkring, ligger på ungefär samma nivå med ${dec(n0.per)} per 10 000.`));
  }
  return ut;
}
function avstandExtra(k, f) {
  if (!f.nnMedian || f.geo < 3) return [];
  const K = k.namn, m = meter(f.nnMedian), c = (typ, vikt, text) => ({ typ, vikt, text });
  const r = rang("nnMedian", k, (x) => { const a = faktaFor(x); return a.geo >= 3 && a.nnMedian ? a.nnMedian : null; });
  if (!r) return [];
  const ut = [], L = iLan(k);
  if (L && r.lanN >= 3 && r.lanR === 1) ut.push(c("x-langstlan", 3, `Ingen kommun ${L} har så långt mellan lekplatserna som ${K}, där en typisk lekplats har nästa ${m} bort.`));
  if (L && r.lanN >= 3 && r.lanSist) ut.push(c("x-kortastlan", 3, `Kortast avstånd mellan lekplatserna ${L} har ${K}: ${m} till nästa i ett typiskt fall.`));
  if (L && r.lanN >= 4 && r.lanR > 1 && !r.lanSist) ut.push(r.v > r.lanMed
    ? c("x-lanover", 1, `Bland länets ${r.lanN} kommuner med minst tre lekplatser hamnar ${K} på plats ${r.lanR} räknat från längst avstånd till nästa lekplats (${m}), längre än länets mittvärde ${meter(r.lanMed)}.`)
    : c("x-lanunder", 1, `Länets mittvärde för avståndet till nästa lekplats är ${meter(r.lanMed)}, och med ${m} ligger ${K} under det, på plats ${r.lanR} av ${r.lanN}.`));
  if (r.rikAndel <= 0.1) ut.push(c("x-rikglest", 2, `Bara ${r.rikR - 1} av landets ${r.rikN} kommuner har längre typiskt avstånd mellan lekplatserna än ${K}.`));
  if (r.rikAndel >= 0.9) ut.push(c("x-riktatt", 2, `Mätt i avstånd till nästa lekplats hör ${K} till den tiondel av landets kommuner där lekplatserna ligger tätast (${m}).`));
  return ut;
}
const LAN_INOM = new Map();
const aggLanInom = (l) => { if (!LAN_INOM.has(l)) { let i = 0, g = 0; for (const k of l.kommuner) { const a = faktaFor(k); if (a.geo >= 3 && a.nnMedian) { i += a.inom300; g += a.geo; } } LAN_INOM.set(l, g ? i / g : null); } return LAN_INOM.get(l); };
function inomExtra(k, f) {
  if (!f.nnMedian || f.geo < 3) return [];
  const K = k.namn, P = pct(f.inom300, f.geo), c = (typ, vikt, text) => ({ typ, vikt, text });
  const r = rang("inom300", k, (x) => { const a = faktaFor(x); return a.geo >= 3 && a.nnMedian ? a.inom300 / a.geo : null; });
  if (!r) return [];
  const ut = [], L = iLan(k);
  if (L && r.lanN >= 3 && r.lanR === 1) ut.push(c("x-lanforst", 3, `Störst andel lekplatser med en annan inom 300 meter ${L} har ${K}, ${P} procent.`));
  if (L && r.lanN >= 3 && r.lanSist) ut.push(c("x-lansist", 3, `${L.replace(/^./, (x) => x.toUpperCase())} har ingen kommun lägre andel lekplatser med en annan inom 300 meter än ${K} (${P} procent).`));
  const l = KAT.lan.find((x) => x.slug === k.lanSlug), la = l ? aggLanInom(l) : null;
  if (la != null && f.inom300 / f.geo > la + 0.1) ut.push(c("x-lanover2", 1, `Fler lekplatser än i länet har en granne inom 300 meter: ${P} procent i ${K} mot ${Math.round(la * 100)} procent ${L}.`));
  if (la != null && f.inom300 / f.geo < la - 0.1) ut.push(c("x-lanunder2", 1, `${L.replace(/^./, (x) => x.toUpperCase())} har ${Math.round(la * 100)} procent av lekplatserna en annan inom 300 meter, men i ${K} bara ${P} procent.`));
  if (f.inom300 >= 50) ut.push(c("x-manga", 1, `Hela ${f.inom300} lekplatser i ${K} har en annan lekplats högst 300 meter bort.`));
  if (r.rikAndel <= 0.1) ut.push(c("x-riktopp", 2, `Med ${P} procent som har en annan lekplats inom 300 meter hör ${K} till den tiondel av landets kommuner där det är tätast mellan lekplatserna.`));
  if (r.rikAndel >= 0.9) ut.push(c("x-rikbotten", 2, `Andelen lekplatser med en annan inom 300 meter, ${P} procent, är bland de lägsta i landet; bara ${r.rikN - r.rikR} kommuner har lägre.`));
  if (r.rikAndel > 0.1 && r.rikAndel < 0.9) ut.push(r.v > r.rikMed
    ? c("x-rikover", 1, `Mittvärdet för landets kommuner är ${Math.round(r.rikMed * 100)} procent med en annan lekplats inom 300 meter; ${K} ligger över med ${P}.`)
    : c("x-rikunder", 1, `I ${K} har ${P} procent av lekplatserna en annan inom 300 meter, under mittvärdet ${Math.round(r.rikMed * 100)} procent för landets kommuner.`));
  return ut;
}
const EXTRA_K = { narl: narlExtra, avstand: avstandExtra, inom: inomExtra };
const faktaFor = (k) => ({ ...kommunFakta(k), ...avstandFakta(k) });
let PLAN = null;
function plan() {
  if (PLAN) return PLAN;
  const skydd = new Set(SKYDDADE.sidor);
  const fam = { tathet: tathetKand, narl: narliggandeKand, avstand: avstandKand, inom: inom300Kand, svar: svarKand };
  PLAN = {};
  for (const [namn, fn] of Object.entries(fam)) {
    // Skyddade sidor behåller sin formulering (första kandidaten = den gamla) och räknas först mot taket.
    const poster = KAT.kommuner.map((k) => { const kand = [...fn(k, faktaFor(k)), ...(EXTRA_K[namn] ? EXTRA_K[namn](k, faktaFor(k)) : [])]; return { id: k, nyckel: k.slug, last: namn === "svar" && skydd.has(k.href), fri: k.sammanslagen ? k.lanSlug : null, kand: namn === "svar" && skydd.has(k.href) ? kand.slice(0, 1) : kand.map((c) => ({ ...c, typ: `${namn}-${c.typ}` })) }; });
    for (const p of poster) if (p.last) p.kand = p.kand.map((c) => ({ ...c, typ: `${namn}-${c.typ}` }));
    PLAN[namn] = fordela(poster, { utelamna: namn !== "svar" && namn !== "tathet" });
  }
  return PLAN;
}
const valt = (fam, k) => plan()[fam].get(k)?.text ?? null;

/** Täthet: kommunen mot riket, länet och den närliggande kommun som skiljer mest. */
export function tathetText(k, f) {
  if (!f.per) return null;
  const s = [valt("tathet", k)];
  if (f.lanAntal > 1 && f.lanPer) {
    if (f.lanPlats === 1) s.push(`Ingen annan kommun i ${f.lan.namn} har så många lekplatser per invånare.`);
    else if (f.lanPlats === f.lanAntal) s.push(`Det är lägst av kommunerna med lekplatser i listan i ${f.lan.namn}, där snittet är ${dec(f.lanPer)}.`);
    else if (f.per > f.lanPer * 1.1) s.push(`${f.lan.kortnamn} ligger lägre, ${dec(f.lanPer)}, så ${k.namn} hör till länets lekplatstätare kommuner (${f.lanPlats} av ${f.lanAntal}).`);
    else if (f.per < f.lanPer * 0.9 && f.lanPlats > f.lanAntal * 0.66) s.push(`Även i ${f.lan.namn} hör kommunen till de glesaste, plats ${f.lanPlats} av ${f.lanAntal} mot ett länssnitt på ${dec(f.lanPer)}.`);
    else if (f.per < f.lanPer * 0.9) s.push(`Snittet i ${f.lan.namn} är ${dec(f.lanPer)}, och bland länets ${f.lanAntal} kommuner med lekplatser i listan hamnar ${k.namn} på plats ${f.lanPlats}.`);
    else s.push(`Det motsvarar ungefär snittet i ${f.lan.namn} (${dec(f.lanPer)}).`);
  }
  const g = valt("narl", k);
  if (g) s.push(g);
  return sammanfoga(s.filter(Boolean));
}

/** Orter: hur lekplatserna fördelar sig. */
export function orterText(k, f) {
  const [forsta, antal] = f.ortLista[0] ?? [];
  if (!forsta || f.ortLista.length < 2) return f.n > 1 ? `Alla ${f.n} lekplatser vi känner till ligger i ${forsta ?? k.namn}.` : null;
  const andel = pct(antal, f.n);
  const ettor = f.ortLista.filter(([, c]) => c === 1).length;
  const s = [];
  // 2026-12-10: "Mer än hälften, 1 stycken" rättat. Exakt hälften skrivs som hälften, och meningen skiljer på
  // centralorten (samma namn som kommunen) och en annan ort, så att samma mening inte står på över 3 % av sidorna.
  s.push(antal * 2 === f.n ? `Hälften av lekplatserna, ${antal} av ${f.n}, ligger i ${forsta}.`
    : andel > 50 ? (forsta === k.namn ? [`Centralorten ${forsta} har ${antal} av de ${f.n} lekplatserna.`, `${antal} av de ${f.n} lekplatserna ligger i centralorten.`, `I centralorten finns ${antal} av kommunens ${f.n} lekplatser.`][f.n % 3] : `Mer än hälften, ${antal} av ${f.n}, finns i ${forsta}.`)
    : andel >= 25 ? `${forsta} har flest, ${antal} eller ${andel} procent.` : andel < 15 ? (f.ortLista.length > 15 ? `Med lekplatser på ${f.ortLista.length} olika orter är spridningen stor; störst andel har ${forsta}, ${antal} stycken.` : `Lekplatserna är jämnt spridda; störst andel har ${forsta}, ${antal} stycken.`) : f.ortLista[1] && f.ortLista[1][1] >= antal * 0.8 ? `${forsta} och ${f.ortLista[1][0]} har nästan lika många lekplatser, ${antal} och ${f.ortLista[1][1]}, så ingen ort dominerar.` : f.ortLista.length > 15 ? `Lekplatserna fördelar sig på ${f.ortLista.length} orter utan att någon dominerar; flest har ${forsta} med ${antal}.` : `Ingen enskild ort dominerar; flest har ${forsta} med ${antal}.`);
  if (ettor >= 3) s.push(ettor >= f.ortLista.length / 2 ? `De flesta orterna, ${ettor} av ${f.ortLista.length}, har bara en lekplats var i våra källor.` : `${ettor} orter har ${ord(ettor, "en", "bara en")} lekplats var i våra källor.`);
  return sammanfoga(s);
}

/** Avstånd mellan lekplatser. */
export function avstandText(k, f) {
  if (!f.nnMedian || f.geo < 3) return null;
  const s = [valt("avstand", k), valt("inom", k)].filter(Boolean);
  if (f.ensam && f.ensam.km >= 1) s.push(`Mest avsides ligger ${f.ensam.e.namn}, där närmaste lekplats är ${meter(f.ensam.km)} bort.`);
  if (f.tatPar && f.tatPar.km >= 0.04 && f.tatPar.km <= 0.25) s.push(`${f.tatPar.e.namn} och ${f.tatPar.p.namn} ligger bara ${meter(f.tatPar.km)} från varandra.`);
  if (f.park) s.push(`${f.park} ${ord(f.park, "lekplats har", "lekplatser har")} en registrerad parkering inom 300 meter.`);
  return sammanfoga(s);
}

/** Svarets inledning på kommunsidan: [före, efter] runt antalet. */
export const svarDelar = (k) => valt("svar", k);

/** Planens överskridanden (för kontroll): familj -> antal kommuner där alla formuleringar var fulla. */
export const planOver = () => Object.fromEntries(Object.entries(plan()).map(([k, p]) => [k, p.over.length]));

/** Redskap: vad som utmärker kommunen. */
export function redskapText(k, f) {
  if (f.red < 3) return null;
  const s = [`Vi vet vilka redskap som finns på ${f.red} av ${f.n} lekplatser${f.officiell ? ", främst tack vare kommunens öppna data" : ""}.`];
  const topp = f.redskap.slice(0, 3).map((x) => `${UTRUSTNING[x.u].toLowerCase()} (${x.n})`);
  s.push(`Vanligast är ${lista(topp)}.`);
  const utm = f.utmarkande.slice(0, 3);
  if (utm.length) s.push(`Jämfört med landet sticker ${lista(utm.map((x) => `${UTRUSTNING[x.u].toLowerCase()} (${pct(x.n, f.red)} procent mot ${Math.round(x.riket * 100)})`))} ut.`);
  const sarsk = ["linbana", "vattenlek", "studsmatta", "klättervägg", "hinderbana", "skatepark"].filter((u) => f.redskap.some((x) => x.u === u));
  if (!sarsk.length && f.red >= 10) s.push(`Ingen av lekplatserna med kända redskap har linbana, vattenlek eller studsmatta registrerad.`);
  return sammanfoga(s);
}

/** Underlag, belysning, stängsel, tillgänglighet. */
export function miljoText(k, f) {
  const s = [];
  if (f.ytKanda >= 3) s.push(`Underlaget är känt för ${f.ytKanda} lekplatser, och ${f.ytor[0][0]} är vanligast (${f.ytor[0][1]})${f.ytor[1] ? `, följt av ${f.ytor[1][0]} (${f.ytor[1][1]})` : ""}.`);
  if (f.ljusJa + f.ljusNej >= 5) s.push(`${f.ljusJa} av ${f.ljusJa + f.ljusNej} lekplatser med uppgift om belysning är upplysta${f.ljusJa / (f.ljusJa + f.ljusNej) < 0.3 ? ", så under vinterhalvåret är de flesta mörka efter skymningen" : ""}.`);
  if (f.toa.ja + f.toa.nej >= 5) s.push(f.toa.ja ? `Toalett finns vid ${f.toa.ja} av de ${f.toa.ja + f.toa.nej} lekplatser där kommunen anger det.` : `Ingen av de ${f.toa.nej} lekplatser där kommunen anger toalett har någon, så planera toalettbesöket innan.`);
  if (f.stangsel >= 2) s.push(`${f.stangsel} lekplatser är inhägnade, bra för de minsta.`);
  const tgSum = f.tg.a + f.tg.d + f.tg.e;
  if (tgSum >= 3) s.push(`Kommunen har bedömt tillgängligheten för ${tgSum} lekplatser: ${f.tg.a} är tillgänglighetsanpassade${f.tg.d ? `, ${f.tg.d} delvis` : ""}${f.tg.e ? ` och ${f.tg.e} inte` : ""}.`);
  else if (f.rull.ja + f.rull.delvis >= 2) s.push(`I öppna kartdata är ${f.rull.ja + f.rull.delvis} lekplatser markerade som helt eller delvis framkomliga med rullstol.`);
  if (f.renov.length >= 5) {
    const sen = f.renov.filter((x) => x.ar >= 2020).length;
    s.push(`${f.renov.length} lekplatser har ett år för senaste upprustning, och ${sen} av dem är upprustade 2020 eller senare${f.renov[0] ? `, den senaste ${f.renov[0].e.namn} (${f.renov[0].ar})` : ""}.`);
  }
  return s.length ? s.join(" ") : null;
}

/** Lekland och inomhuslek. */
export function leklandText(k, f) {
  if (f.lekland.length) {
    const typer = f.lekland.map((x) => `${x.namn ?? "ett namnlöst ställe"}${x.typ === "trampolinpark" ? " (trampolinpark)" : x.typ === "parkourhall" ? " (parkourhall)" : ""}`);
    return `För regniga dagar finns ${f.lekland.length === 1 ? "ett inomhusställe" : `${f.lekland.length} inomhusställen`} i kommunen enligt öppna kartdata: ${lista(typer)}.`;
  }
  // Utan eget lekland visar kommunsidan närmaste lekland som tabellrad (f.leklandNara) i stället för en mening,
  // eftersom samma mening annars stod på över 150 kommunsidor.
  return null;
}

export { talText };
