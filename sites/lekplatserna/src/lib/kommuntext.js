// Kommunsidans löptext. Varje mening bärs av ett faktum som skiljer sig mellan kommuner (se kommunfakta.js),
// och meningarna byggs av delar som bara tas med när faktumet finns. Ingen text här delas med andra sajter.
import { talText } from "@natverk/core/katalog.js";
import { UTRUSTNING } from "../site.js";

export const dec = (x, d = 1) => (x == null ? "–" : x.toFixed(d).replace(".", ","));
export const meter = (km) => (km < 1 ? `${Math.round((km * 1000) / 10) * 10} meter` : `${dec(km)} km`);
export const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
const lista = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} och ${xs.at(-1)}`);
const ord = (n, en, fler) => (n === 1 ? en : fler);
// Fakta som hör ihop skrivs som en mening med semikolon i stället för flera korta mallmeningar.
// Vilka delar som finns styrs av kommunens fakta, så meningen blir olika mellan kommuner.
const STARTORD = /^(Räknat|Med|I|Bara|Ingen|Det|De|Snittet|Grannen|Mer|Från|Mest|Vanligast|Jämfört|Även)\b/;
const sammanfoga = (s) => s.map((x, i) => (i ? x.replace(STARTORD, (m) => m.toLowerCase()) : x).replace(/\.$/, "")).join("; ") + ".";

/** Täthet: kommunen mot riket, länet och den grannkommun som skiljer mest. */
export function tathetText(k, f) {
  if (!f.per) return null;
  const kvot = f.per / f.riketPer;
  const s = [];
  if (kvot >= 1.4) s.push(`Räknat per invånare är ${k.namn} en av de lekplatstätaste kommunerna: ${dec(f.per)} lekplatser per 10 000 invånare ger plats ${f.plats} av ${f.antal}, långt över riksnivån på ${dec(f.riketPer)}.`);
  else if (kvot >= 1.1) s.push(`${k.namn} har något fler lekplatser per invånare än landet i stort, ${dec(f.per)} per 10 000 mot ${dec(f.riketPer)}, och hamnar på plats ${f.plats} av ${f.antal} kommuner.`);
  else if (kvot >= 0.9) s.push(`Med ${dec(f.per)} lekplatser per 10 000 invånare ligger ${k.namn} mycket nära riksnivån (${dec(f.riketPer)}); det räcker till plats ${f.plats} av ${f.antal}.`);
  else if (kvot >= 0.6) s.push(`I våra källor har ${k.namn} färre lekplatser per invånare än genomsnittet: ${dec(f.per)} per 10 000, mot ${dec(f.riketPer)} i hela Sverige (plats ${f.plats} av ${f.antal}).`);
  else s.push(`Bara ${dec(f.per)} lekplatser per 10 000 invånare finns registrerade i ${k.namn}, vilket placerar kommunen ${f.plats > f.antal * 0.9 ? "bland den lägsta tiondelen" : "långt ner"}, på plats ${f.plats} av ${f.antal}; riksnivån är ${dec(f.riketPer)}${f.harOfficiell ? "" : ", och kommunen publicerar inget eget lekplatsregister som öppna data"}.`);
  if (f.lanAntal > 1 && f.lanPer) {
    if (f.lanPlats === 1) s.push(`Ingen annan kommun i ${f.lan.namn} har så många lekplatser per invånare.`);
    else if (f.lanPlats === f.lanAntal) s.push(`Det är lägst av kommunerna i ${f.lan.namn}, där snittet är ${dec(f.lanPer)}.`);
    else if (f.per > f.lanPer * 1.1) s.push(`${f.lan.kortnamn} ligger lägre, ${dec(f.lanPer)}, så ${k.namn} hör till länets lekplatstätare kommuner (${f.lanPlats} av ${f.lanAntal}).`);
    else if (f.per < f.lanPer * 0.9 && f.lanPlats > f.lanAntal * 0.66) s.push(`Även i ${f.lan.namn} hör kommunen till de glesaste, plats ${f.lanPlats} av ${f.lanAntal} mot ett länssnitt på ${dec(f.lanPer)}.`);
    else if (f.per < f.lanPer * 0.9) s.push(`Snittet i ${f.lan.namn} är ${dec(f.lanPer)}, och bland länets ${f.lanAntal} kommuner hamnar ${k.namn} på plats ${f.lanPlats}.`);
    else s.push(`Det motsvarar ungefär snittet i ${f.lan.namn} (${dec(f.lanPer)}).`);
  }
  const g = f.grannar.filter((x) => x.per);
  if (g.length) {
    const hog = [...g].sort((a, b) => b.per - a.per)[0], lag = [...g].sort((a, b) => a.per - b.per)[0];
    if (hog.per > f.per * 1.25) s.push(`Grannen ${hog.k.namn} har betydligt fler, ${dec(hog.per)} per 10 000.`);
    else if (lag.per < f.per * 0.75) s.push(`Det är fler än i grannkommunen ${lag.k.namn}, som har ${dec(lag.per)} per 10 000.`);
  }
  return sammanfoga(s);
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
    : andel > 50 ? (forsta === k.namn ? `Centralorten ${forsta} har ${antal} av de ${f.n} lekplatserna.` : `Mer än hälften, ${antal} av ${f.n}, finns i ${forsta}.`)
    : andel >= 25 ? `${forsta} har flest, ${antal} eller ${andel} procent.` : `Ingen enskild ort dominerar; flest har ${forsta} med ${antal}.`);
  if (ettor >= 3) s.push(ettor >= f.ortLista.length / 2 ? `De flesta orterna, ${ettor} av ${f.ortLista.length}, har bara en lekplats var i våra källor.` : `${ettor} orter har ${ord(ettor, "en", "bara en")} lekplats var i våra källor.`);
  return sammanfoga(s);
}

/** Avstånd mellan lekplatser. */
export function avstandText(k, f) {
  if (!f.nnMedian || f.geo < 3) return null;
  const s = [];
  const jmf = f.nnMedian < f.riketNn * 0.8 ? `kortare än riksmedianen på ${meter(f.riketNn)}` : f.nnMedian > f.riketNn * 1.25 ? `längre än riksmedianen på ${meter(f.riketNn)}` : `ungefär som i landet i stort`;
  s.push(`Från en typisk lekplats i ${k.namn} är det ${meter(f.nnMedian)} till nästa, ${jmf}.`);
  s.push(`${pct(f.inom300, f.geo)} procent av lekplatserna har en annan lekplats inom 300 meter${f.inom300 / f.geo > 0.7 ? ", så det är lätt att byta om barnen tröttnar" : f.inom300 / f.geo < 0.35 ? ", så räkna med en promenad eller cykeltur mellan dem" : ""}.`);
  if (f.ensam && f.ensam.km >= 1) s.push(`Mest avsides ligger ${f.ensam.e.namn}, där närmaste lekplats är ${meter(f.ensam.km)} bort.`);
  if (f.tatPar && f.tatPar.km >= 0.04 && f.tatPar.km <= 0.25) s.push(`${f.tatPar.e.namn} och ${f.tatPar.p.namn} ligger bara ${meter(f.tatPar.km)} från varandra.`);
  if (f.park) s.push(`${f.park} ${ord(f.park, "lekplats har", "lekplatser har")} en registrerad parkering inom 300 meter.`);
  return sammanfoga(s);
}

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
