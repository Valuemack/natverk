// Meningar som väljs efter vad som sticker ut på varje sida (län, kommun, led, område).
// Varje kandidat får en poäng (hur mycket området avviker från riket). De starkaste väljs, och varje
// formulering används på högst MAX_PER_MALL sidor – sajten får inga mallmeningar (kvalitet.mjs, sidsparr.mjs).
// 2026-12-11: taket sänkt från 3 till 2 sidor per formulering (3 %-regeln: 78 sidor × 0,03 = 2,3).
// 2026-12-11 (varv 2): taket gäller också meningsTYPEN (typ + riktning, t.ex. "eld:hög"), inte bara formuleringen –
// samma påstående i ny ordalydelse räknas som samma typ (TYP_TAK). Kollektivtrafikmeningen kräver hållplats ≤ 150 m.
// Kommuner jämförs dessutom med sitt eget län (egna typer). Färre meningar i ingressen; vinkeln får i stället ett
// eget avsnitt ur sidans data (vinkel() nedan).
import { RIKET, statistik, tal, pct, mText, kmTal, reservatAv, LED_HUVUDMAN, ledNamn, medEld, parkNara, hallNara, LANSIDOR, KOMMUNSIDOR, LEDER, OMRADEN, iLan, iKommun, iOmrade, KOMMUNER, VS, lanRubrik, notering, avstand } from "./site.js";

const MAX_PER_MALL = 2;
const ANTAL = 3; // högst så många meningar per sida (de flesta får 1–2 under typtaket)
const resOrd = (id) => ({ nationalpark: "Nationalparken", kulturreservat: "Kulturreservatet" })[reservatAv(id)?.typ] ?? "Naturreservatet";
const andel = (a, b) => (b ? a / b : 0);
const R = { eld: andel(RIKET.eld, RIKET.n), vatten: andel(RIKET.vatten, RIKET.n), reservat: andel(RIKET.reservat, RIKET.n), led: andel(RIKET.led, RIKET.n), park: andel(RIKET.park500, RIKET.n), hall: andel(RIKET.hall1000, RIKET.n), namn: andel(RIKET.namngivna, RIKET.n) };
const P = (x) => Math.round(x * 100);
const hogre = (a, b) => (a > b ? "högre" : "lägre");
const fler = (a, b) => (a > b ? "fler" : "färre");

// Kandidattyper: villkor/poäng + formuleringar. s = statistik, p = sida ({namn, i, kind, rank, av}).
const TYPER = {
  eld: {
    dir: (s) => (andel(s.eld, s.n) > R.eld ? "hog" : "lag"),
    poang: (s) => (s.n >= 8 ? Math.abs(andel(s.eld, s.n) - R.eld) * 2 : 0),
    v: [
      (s, p) => `${s.eld} av ${s.n} vindskydd ${p.i} har eldstad eller grillplats intill, vilket ger en ${hogre(andel(s.eld, s.n), R.eld)} andel än landets ${P(R.eld)} procent.`,
      (s, p) => `Den som vill grilla har det ${andel(s.eld, s.n) > R.eld ? "lättare" : "svårare"} ${p.i}: ${pct(s.eld, s.n)} procent av vindskydden har eld i direkt anslutning, mot ${P(R.eld)} procent i hela Sverige.`,
      (s, p) => `Eldstad finns vid ${pct(s.eld, s.n)} procent av vindskydden ${p.i} – ${Math.abs(pct(s.eld, s.n) - P(R.eld))} procentenheter ${andel(s.eld, s.n) > R.eld ? "över" : "under"} riksnivån.`,
      (s, p) => `Räknat på hela landet har drygt hälften av vindskydden en eldplats, men ${p.i} gäller det ${s.eld} av ${s.n}.`,
      (s, p) => andel(s.eld, s.n) > R.eld ? `${andel(s.eld, s.n) >= 0.75 ? "Nästan alla" : "De flesta"} vindskydd ${p.i} går att kombinera med lägereld – ${s.eld} av ${s.n} har eldstad eller grill högst 60 meter bort.` : `Bara ${s.eld} av ${s.n} vindskydd ${p.i} har eldstad eller grill högst 60 meter bort, så lägereld går inte vid alla.`,
      (s, p) => `Andelen vindskydd med eldplats ${p.i} är ${pct(s.eld, s.n)} procent, att jämföra med ${P(R.eld)} procent i riket.`,
      (s, p) => `Vid ${s.eld} av ${p.namn}s ${s.n} vindskydd finns eldstad eller grill inom 60 meter; i riket är det ${P(R.eld)} procent.`.replace("ss ", "s "),
      (s, p) => `Elden är ${andel(s.eld, s.n) > R.eld ? "en styrka" : "en svaghet"} för vindskydden ${p.i}: ${pct(s.eld, s.n)} procent har eldplats, ${Math.abs(pct(s.eld, s.n) - P(R.eld))} procentenheter ${andel(s.eld, s.n) > R.eld ? "mer" : "mindre"} än i landet.`,
    ],
  },
  vatten: {
    dir: (s) => (andel(s.vatten, s.n) > R.vatten ? "hog" : "lag"),
    poang: (s) => (s.n >= 8 ? Math.abs(andel(s.vatten, s.n) - R.vatten) * 2 : 0),
    v: [
      (s, p) => `${s.vatten} av ${s.n} vindskydd ${p.i} ligger högst 150 meter från sjö, vattendrag eller hav – en ${hogre(andel(s.vatten, s.n), R.vatten)} andel än i landet som helhet (${P(R.vatten)} procent).`,
      (s, p) => `Vatten är ${andel(s.vatten, s.n) > R.vatten ? "nära regel" : "inte självklart"} ${p.i}: ${pct(s.vatten, s.n)} procent av vindskydden står vid en strand, jämfört med ${P(R.vatten)} procent nationellt.`,
      (s, p) => `Den som vill bada eller fiska från vindskyddet har ${s.vatten} att välja mellan ${p.i}, vilket motsvarar ${pct(s.vatten, s.n)} procent.`,
      (s, p) => `Strandnära vindskydd utgör ${pct(s.vatten, s.n)} procent ${p.i} men ${P(R.vatten)} procent i Sverige totalt.`,
      (s, p) => `Med ${s.vatten} vindskydd vid vatten av totalt ${s.n} ligger ${p.namn} ${andel(s.vatten, s.n) > R.vatten ? "över" : "under"} riksnivån för sjönära lägerplatser.`,
      (s, p) => `Sjö, å eller hav inom 150 meter har ${s.vatten} av de ${s.n} vindskydden ${p.i}, att jämföra med ${P(R.vatten)} procent i hela landet.`,
      (s, p) => `${andel(s.vatten, s.n) > R.vatten ? "Fler" : "Färre"} vindskydd än genomsnittet ${p.i} ligger vid vatten – ${pct(s.vatten, s.n)} procent, mot ${P(R.vatten)} procent i Sverige.`,
      (s, p) => `En strand inom 150 meter har ${s.vatten} av ${s.n} vindskydd ${p.i}, ${andel(s.vatten, s.n) >= 0.5 ? "alltså mer än hälften" : "alltså mindre än hälften"}.`,
    ],
  },
  hav: {
    poang: (s) => (s.hav >= 5 ? 0.35 + s.hav / 100 : 0),
    v: [
      (s, p) => `Hela ${s.hav} vindskydd ${p.i} står vid havet, ofta med utsikt över skärgården.`,
      (s, p) => `Kusten präglar utbudet ${p.i}: ${s.hav} av vindskydden ligger inom 150 meter från havet.`,
      (s, p) => `${s.hav} vindskydd ${p.i} har havet som närmaste vatten, vilket är ovanligt i ett land där de flesta ligger vid insjöar.`,
    ],
  },
  reservat: {
    dir: (s) => (andel(s.reservat, s.n) > R.reservat ? "hog" : "lag"),
    poang: (s) => (s.n >= 8 && s.reservat > 0 ? Math.abs(andel(s.reservat, s.n) - R.reservat) * 2.2 : 0),
    v: [
      (s, p) => `${s.reservat} av vindskydden ${p.i} ligger inne i naturreservat eller nationalpark, där reservatets föreskrifter gäller utöver allemansrätten.`,
      (s, p) => `Skyddad natur omger ${pct(s.reservat, s.n)} procent av vindskydden ${p.i}, mot ${P(R.reservat)} procent i landet.`,
      (s, p) => `Andelen vindskydd i naturreservat är ${andel(s.reservat, s.n) > R.reservat ? "hög" : "låg"} ${p.i}: ${s.reservat} av ${s.n}.`,
      (s, p) => `${s.reservat} vindskydd ${p.i} står i naturreservat eller nationalpark, ${andel(s.reservat, s.n) > R.reservat ? "fler" : "färre"} än riksnivån på ${P(R.reservat)} procent skulle ge.`,
      (s, p) => `Naturreservatens och nationalparkernas föreskrifter berör ${s.reservat} av de ${s.n} vindskydden ${p.i}, eller ${pct(s.reservat, s.n)} procent.`,
      (s, p) => `Inom gränsen för ett skyddat område står ${s.reservat} vindskydd ${p.i} – andelen är ${pct(s.reservat, s.n)} procent mot ${P(R.reservat)} i riket.`,
    ],
  },
  led: {
    dir: (s) => (andel(s.led, s.n) > R.led ? "hog" : "lag"),
    poang: (s) => (s.n >= 8 && s.led > 0 ? Math.abs(andel(s.led, s.n) - R.led) * 1.8 : 0),
    v: [
      (s, p) => `${s.led} av ${s.n} vindskydd ${p.i} ligger högst 150 meter från en märkt vandringsled.`,
      (s, p) => `Vandrare har nytta av ${pct(s.led, s.n)} procent av vindskydden ${p.i}, som ligger längs någon led – i riket är andelen ${P(R.led)} procent.`,
      (s, p) => `Ledanknutna vindskydd är ${andel(s.led, s.n) > R.led ? "vanliga" : "ovanliga"} ${p.i}: ${s.led} av ${s.n} ligger vid en vandringsled.`,
      (s, p) => `Det går att planera flerdagarsvandring ${p.i} – ${s.led} vindskydd står intill någon av de märkta lederna.`,
      (s, p) => `Märkt led inom 150 meter har ${s.led} av ${s.n} vindskydd ${p.i}, ${andel(s.led, s.n) > R.led ? "över" : "under"} rikets ${P(R.led)} procent.`,
      (s, p) => `Av vindskydden ${p.i} ligger ${pct(s.led, s.n)} procent intill en vandringsled, mot ${P(R.led)} procent i hela Sverige.`,
    ],
  },
  park: {
    dir: (s) => (andel(s.park500, s.n) > R.park ? "hog" : "lag"),
    poang: (s) => (s.n >= 8 && s.park500 > 0 && s.parkMedian != null ? Math.abs(andel(s.park500, s.n) - R.park) * 2 : 0),
    v: [
      (s, p) => `${s.park500} av vindskydden ${p.i} har en parkering inom 500 meter, och hälften har parkering närmare än ${mText(s.parkMedian)}.`,
      (s, p) => `Med bil kommer man ${andel(s.park500, s.n) > R.park ? "nära" : "sällan ända fram"}: ${pct(s.park500, s.n)} procent av vindskydden ${p.i} ligger högst 500 meter från en parkering, mot ${P(R.park)} procent i landet.`,
      (s, p) => `Typiskt avstånd från parkering till vindskydd ${p.i} är ${mText(s.parkMedian)} fågelvägen, jämfört med ${mText(RIKET.parkMedian)} i riket.`,
      (s, p) => `Kort promenad från bilen är ${andel(s.park500, s.n) > R.park ? "vanligt" : "ovanligt"} ${p.i}, där ${s.park500} av ${s.n} vindskydd har parkering inom en halv kilometer.`,
      (s, p) => `Parkering inom en halv kilometer finns vid ${s.park500} av ${s.n} vindskydd ${p.i} (${pct(s.park500, s.n)} procent, riket ${P(R.park)} procent).`,
      (s, p) => `Medianavståndet från bilen till vindskydden ${p.i} är ${mText(s.parkMedian)} fågelvägen, och ${s.park500} av dem ligger inom 500 meter från en parkering.`,
    ],
  },
  hall: {
    dir: (s) => (andel(s.hall1000, s.n) > R.hall ? "hog" : "lag"),
    poang: (s) => (s.n >= 8 && s.hall1000 > 0 ? Math.abs(andel(s.hall1000, s.n) - R.hall) * 2 : 0),
    v: [
      (s, p) => `Utan bil når man ${s.hall1000} av vindskydden ${p.i}, som har en buss- eller tåghållplats inom en kilometer.`,
      (s, p) => `Kollektivtrafiken går ${andel(s.hall1000, s.n) > R.hall ? "nära" : "sällan nära"} vindskydden ${p.i}: ${pct(s.hall1000, s.n)} procent har hållplats inom en kilometer, mot ${P(R.hall)} procent i riket.`,
      (s, p) => `${pct(s.hall1000, s.n)} procent av vindskydden ${p.i} går att nå med en promenad på högst en kilometer från närmaste hållplats.`,
      (s, p) => `Hållplats inom en kilometer finns vid ${s.hall1000} vindskydd ${p.i} – ${andel(s.hall1000, s.n) > R.hall ? "fler" : "färre"} än genomsnittet i landet.`,
      (s, p) => `Buss eller tåg inom en kilometer har ${s.hall1000} av de ${s.n} vindskydden ${p.i}, ${pct(s.hall1000, s.n)} procent mot rikets ${P(R.hall)}.`,
      (s, p) => `Med kollektivtrafik och en kort promenad nås ${s.hall1000} vindskydd ${p.i}, eftersom hållplatsen ligger högst en kilometer bort.`,
    ],
  },
  toppVatten: {
    poang: (s) => (s.toppVatten && s.toppVatten[1] >= 3 ? 0.3 + s.toppVatten[1] / 30 : 0),
    v: [
      (s, p) => `Flest vindskydd ${p.i} ligger vid ${s.toppVatten[0]}, där det finns ${s.toppVatten[1]} längs stränderna.`,
      (s, p) => `${s.toppVatten[0]} har ${s.toppVatten[1]} vindskydd inom 150 meter från vattnet, fler än någon annan sjö ${p.i}.`,
      (s, p) => `För den som vill paddla mellan lägerplatser är ${s.toppVatten[0]} ett naturligt val med ${s.toppVatten[1]} vindskydd vid stranden.`,
      (s, p) => `Inget vatten ${p.i} har fler vindskydd än ${s.toppVatten[0]} (${s.toppVatten[1]} stycken).`,
      (s, p) => `Vid ${s.toppVatten[0]} ligger ${s.toppVatten[1]} av vindskydden ${p.i}, flest vid något enskilt vatten.`,
      (s, p) => `${s.toppVatten[1]} vindskydd ${p.i} har ${s.toppVatten[0]} som närmaste vatten, och ingen annan sjö eller å där har lika många.`,
    ],
  },
  toppRes: {
    poang: (s) => (s.toppRes && s.toppRes[1] >= 3 ? 0.3 + s.toppRes[1] / 25 : 0),
    v: [
      (s, p) => `${resOrd(s.toppRes[0])} ${reservatAv(s.toppRes[0])?.namn} har flest vindskydd ${p.i}, ${s.toppRes[1]} stycken inom reservatets gränser.`,
      (s, p) => `${s.toppRes[1]} vindskydd ligger i ${reservatAv(s.toppRes[0])?.namn}, mer än i något annat skyddat område ${p.i}.`,
      (s, p) => `Det skyddade område som har flest vindskydd ${p.i} är ${reservatAv(s.toppRes[0])?.namn} med ${s.toppRes[1]}.`,
      (s, p) => `I ${reservatAv(s.toppRes[0])?.namn} finns ${s.toppRes[1]} av vindskydden ${p.i} – fler än i något annat skyddat område där.`,
      (s, p) => `Störst samling vindskydd i skyddad natur ${p.i} har ${reservatAv(s.toppRes[0])?.namn}: ${s.toppRes[1]} stycken.`,
      (s, p) => `${reservatAv(s.toppRes[0])?.namn} toppar ${p.i} bland de skyddade områdena med ${s.toppRes[1]} vindskydd innanför gränsen.`,
    ],
  },
  toppLed: {
    poang: (s) => (s.toppLed && s.toppLed[1] >= 4 ? 0.3 + s.toppLed[1] / 30 : 0),
    v: [
      (s, p) => `${s.toppLed[0]} passerar ${s.toppLed[1]} av vindskydden ${p.i} och är därmed den led som har flest.`,
      (s, p) => `Längs ${s.toppLed[0]} står ${s.toppLed[1]} vindskydd ${p.i}, fler än vid någon annan märkt led.`,
      (s, p) => `Den som vandrar ${s.toppLed[0]} har ${s.toppLed[1]} vindskydd att övernatta i på sträckan ${p.i}.`,
      (s, p) => `Flest vindskydd ${p.i} har ${s.toppLed[0]}, med ${s.toppLed[1]} stycken inom 150 meter från leden.`,
      (s, p) => `${s.toppLed[1]} vindskydd ${p.i} står vid ${s.toppLed[0]}, mer än vid någon annan led.`,
      (s, p) => `Ingen led ${p.i} har fler vindskydd intill sig än ${s.toppLed[0]}, som har ${s.toppLed[1]}.`,
    ],
  },
  toppOrt: {
    poang: (s) => (s.toppOrt && s.toppOrt[1] >= 4 ? 0.25 + s.toppOrt[1] / 40 : 0),
    v: [
      (s, p) => `Tätast ligger vindskydden kring ${s.toppOrt[0]}, som har ${s.toppOrt[1]} inom några kilometer.`,
      (s, p) => `Runt ${s.toppOrt[0]} finns ${s.toppOrt[1]} vindskydd, flest kring någon enskild ort ${p.i}.`,
      (s, p) => `${s.toppOrt[0]} är den ort ${p.i} som har flest vindskydd i närheten: ${s.toppOrt[1]}.`,
      (s, p) => `Närmaste ort för flest vindskydd ${p.i} är ${s.toppOrt[0]}, med ${s.toppOrt[1]} stycken.`,
      (s, p) => `Kring ${s.toppOrt[0]} står ${s.toppOrt[1]} vindskydd – ingen annan ort ${p.i} har så många i sin närhet.`,
      (s, p) => `Orten med flest vindskydd i närheten ${p.i} är ${s.toppOrt[0]} (${s.toppOrt[1]}).`,
    ],
  },
  stugor: {
    poang: (s) => (s.n >= 5 && s.stugor >= 5 ? Math.min(1, s.stugor / s.n) * 0.6 : 0),
    v: [
      (s, p) => `Utöver vindskydden finns ${s.stugor} raststugor, grillkåtor och öppna stugor ${p.i}, där man kan ta skydd med väggar på alla sidor.`,
      (s, p) => `${s.stugor} stugor och kåtor kompletterar vindskydden ${p.i} – bra att känna till en blåsig eller kall dag.`,
      (s, p) => `Den som vill ha fyra väggar har ${s.stugor} raststugor och kåtor att välja på ${p.i}.`,
      (s, p) => `Förutom vindskydd finns ${s.stugor} stugor och kåtor med väggar runt om ${p.i}, enligt kartdatan.`,
    ],
  },
  // ----- kommunen mot sitt eget län (egen meningstyp per mått och riktning)
  eldLan: {
    dir: (s, p) => (andel(s.eld, s.n) > p.lanA.eld ? "hog" : "lag"),
    poang: (s, p) => (p.kind === "kommun" && s.n >= 8 && p.lanA ? Math.abs(andel(s.eld, s.n) - p.lanA.eld) * 1.8 : 0),
    v: [
      (s, p) => `Jämfört med resten av ${p.lanNamn} har vindskydden ${p.i} ${andel(s.eld, s.n) > p.lanA.eld ? "oftare" : "mer sällan"} eldplats: ${pct(s.eld, s.n)} procent mot ${P(p.lanA.eld)} procent i länet.`,
      (s, p) => `${pct(s.eld, s.n)} procent av vindskydden ${p.i} har eldstad eller grill intill, medan länssnittet i ${p.lanNamn} är ${P(p.lanA.eld)} procent.`,
    ],
  },
  vattenLan: {
    dir: (s, p) => (andel(s.vatten, s.n) > p.lanA.vatten ? "hog" : "lag"),
    poang: (s, p) => (p.kind === "kommun" && s.n >= 8 && p.lanA ? Math.abs(andel(s.vatten, s.n) - p.lanA.vatten) * 1.8 : 0),
    v: [
      (s, p) => `${andel(s.vatten, s.n) > p.lanA.vatten ? "Fler" : "Färre"} vindskydd ${p.i} än i ${p.lanNamn} i stort ligger vid en strand: ${pct(s.vatten, s.n)} procent mot länets ${P(p.lanA.vatten)} procent.`,
      (s, p) => `Inom 150 meter från vatten ligger ${s.vatten} av ${s.n} vindskydd ${p.i}, en ${hogre(andel(s.vatten, s.n), p.lanA.vatten)} andel än länets ${P(p.lanA.vatten)} procent.`,
    ],
  },
  parkLan: {
    dir: (s, p) => (andel(s.park500, s.n) > p.lanA.park ? "hog" : "lag"),
    poang: (s, p) => (p.kind === "kommun" && s.n >= 8 && p.lanA ? Math.abs(andel(s.park500, s.n) - p.lanA.park) * 1.8 : 0),
    v: [
      (s, p) => `Parkering inom 500 meter har ${pct(s.park500, s.n)} procent av vindskydden ${p.i}, mot ${P(p.lanA.park)} procent i hela ${p.lanNamn}.`,
      (s, p) => `Bilburna kommer ${andel(s.park500, s.n) > p.lanA.park ? "närmare" : "inte lika nära"} vindskydden ${p.i} som i övriga ${p.lanNamn}: ${s.park500} av ${s.n} har parkering inom en halv kilometer.`,
    ],
  },
  hallLan: {
    dir: (s, p) => (andel(s.hall1000, s.n) > p.lanA.hall ? "hog" : "lag"),
    poang: (s, p) => (p.kind === "kommun" && s.n >= 8 && p.lanA ? Math.abs(andel(s.hall1000, s.n) - p.lanA.hall) * 1.8 : 0),
    v: [
      (s, p) => `Hållplats inom en kilometer har ${pct(s.hall1000, s.n)} procent av vindskydden ${p.i}, att jämföra med ${P(p.lanA.hall)} procent i ${p.lanNamn}.`,
      (s, p) => `Utan bil är vindskydden ${p.i} ${andel(s.hall1000, s.n) > p.lanA.hall ? "lättare" : "svårare"} att nå än i länet i övrigt: ${s.hall1000} av ${s.n} har buss eller tåg inom en kilometer.`,
    ],
  },
  ledLan: {
    dir: (s, p) => (andel(s.led, s.n) > p.lanA.led ? "hog" : "lag"),
    poang: (s, p) => (p.kind === "kommun" && s.n >= 8 && p.lanA ? Math.abs(andel(s.led, s.n) - p.lanA.led) * 1.6 : 0),
    v: [
      (s, p) => `Märkt vandringsled går förbi ${pct(s.led, s.n)} procent av vindskydden ${p.i}, mot ${P(p.lanA.led)} procent i ${p.lanNamn}.`,
      (s, p) => `${s.led} av ${s.n} vindskydd ${p.i} ligger vid en led – ${andel(s.led, s.n) > p.lanA.led ? "mer" : "mindre"} ledanknutet än länet som helhet (${P(p.lanA.led)} procent).`,
    ],
  },
  reservatLan: {
    dir: (s, p) => (andel(s.reservat, s.n) > p.lanA.reservat ? "hog" : "lag"),
    poang: (s, p) => (p.kind === "kommun" && s.n >= 8 && p.lanA && s.reservat > 0 ? Math.abs(andel(s.reservat, s.n) - p.lanA.reservat) * 1.8 : 0),
    v: [
      (s, p) => `${pct(s.reservat, s.n)} procent av vindskydden ${p.i} står i naturreservat eller nationalpark, mot ${P(p.lanA.reservat)} procent i ${p.lanNamn}.`,
      (s, p) => `Skyddad natur är ${andel(s.reservat, s.n) > p.lanA.reservat ? "vanligare" : "ovanligare"} runt vindskydden ${p.i} än i länet: ${s.reservat} av ${s.n} ligger i ett reservat.`,
    ],
  },
  kluster: {
    poang: (s) => (s.kluster ? 0.3 + s.kluster.n / 20 : 0),
    v: [
      (s, p) => `Tätast står vindskydden ${p.i} ${s.kluster.vid ? "vid" : "nära"} ${s.kluster.plats}: ${s.kluster.n} stycken inom ${mText(s.kluster.r)} från varandra.`,
      (s, p) => `${s.kluster.n} vindskydd ligger samlade ${s.kluster.vid ? "vid" : "nära"} ${s.kluster.plats}, alla inom ${mText(s.kluster.r)}, vilket är den tätaste samlingen ${p.i}.`,
      (s, p) => `${s.kluster.vid ? "Vid" : "Nära"} ${s.kluster.plats} finns ${s.kluster.n} vindskydd på nästan samma ställe, högst ${mText(s.kluster.r)} isär.`,
      (s, p) => `Den som vill ha flera vindskydd inom ropavstånd hittar ${s.kluster.n} stycken ${s.kluster.vid ? "vid" : "nära"} ${s.kluster.plats} ${p.i}, inom ${mText(s.kluster.r)}.`,
    ],
  },
  // ----- uppgifter om enskilda vindskydd (namn och avstånd), så att sidan svarar konkret
  buss: {
    // Bara när hållplatsen ligger riktigt nära (≤ 150 m); alla kommuner har en närmaste hållplats, så annars sticker den inte ut.
    poang: (s) => (s.buss && s.buss.hallplats.m <= 150 ? 0.5 : 0),
    v: [
      (s, p) => `Närmast kollektivtrafiken ${p.i} ligger ${s.buss.namn}, ${mText(s.buss.hallplats.m)} från hållplatsen ${s.buss.hallplats.namn ?? ""}.`.replace(" .", "."),
      (s, p) => `Utan bil är ${s.buss.namn} enklast att nå ${p.i}: ${s.buss.hallplats.slag === "tåg" ? "tågstationen" : "busshållplatsen"} ${s.buss.hallplats.namn ?? ""} ligger ${mText(s.buss.hallplats.m)} bort.`,
      (s, p) => `Kortast väg från ${s.buss.hallplats.slag === "tåg" ? "tåget" : "bussen"} ${p.i} har ${s.buss.namn}, som ligger ${mText(s.buss.hallplats.m)} från ${s.buss.hallplats.namn ?? "hållplatsen"}.`,
      (s, p) => `Från hållplatsen ${s.buss.hallplats.namn ?? ""} är det ${mText(s.buss.hallplats.m)} fågelvägen till ${s.buss.namn}, det vindskydd ${p.i} som ligger närmast kollektivtrafik.`,
      (s, p) => `${s.buss.namn} ligger bara ${mText(s.buss.hallplats.m)} från ${s.buss.hallplats.namn ?? "närmaste hållplats"} och är det vindskydd ${p.i} som är lättast att nå utan bil.`,
      (s, p) => `Den som åker kollektivt ${p.i} kommer närmast ${s.buss.namn}: hållplatsen ${s.buss.hallplats.namn ?? ""} ligger ${mText(s.buss.hallplats.m)} därifrån.`,
    ],
  },
  sov: {
    poang: (s) => (s.sovMax && s.sovMax.sovplatser >= 4 ? 0.45 : 0),
    v: [
      (s, p) => `Flest sovplatser ${p.i} enligt kartdatan har ${s.sovMax.namn}, med plats för ${s.sovMax.sovplatser}.`,
      (s, p) => `${s.sovMax.namn} rymmer ${s.sovMax.sovplatser} sovande, mest av de vindskydd ${p.i} där antalet är angivet.`,
      (s, p) => `Störst ${p.i} är ${s.sovMax.namn}, som enligt kartdatan har ${s.sovMax.sovplatser} sovplatser.`,
    ],
  },
  noter: {
    poang: (s) => (s.noter >= 3 ? 0.13 + s.noter / 100 : 0),
    v: [
      (s, p) => `${s.noter} av vindskydden ${p.i} har en notering från kartläggarna, till exempel om skick, ved eller utsikt, och den står på respektive kort.`,
      (s, p) => `Kartläggarna har skrivit egna noteringar om ${s.noter} vindskydd ${p.i}; de står under namnet på varje kort.`,
      (s, p) => `För ${s.noter} vindskydd ${p.i} finns en beskrivning i kartdatan, ofta om ved, dass eller hur många som får plats.`,
      (s, p) => `Kartläggarnas egna noteringar finns för ${s.noter} vindskydd ${p.i} och återges ordagrant på korten nedan.`,
    ],
  },
  kmPer: {
    poang: (s, p) => (p.kind === "led" && p.km > 0 && s.n > 0 ? 1.2 : 0),
    v: [
      (s, p) => `${s.n} vindskydd längs ${p.namn} fördelas på ${kmTal(p.km)} km kartlagd led${p.huvudKm ? ` (huvudmannen anger ${p.huvudKm} km)` : ""}, i snitt ett var ${kmTal(p.km / s.n)} km.`,
      (s, p) => `Vindskydd längs ${p.namn} finns det ${s.n} av på ${kmTal(p.km)} km led i kartdatan – ett per ${kmTal(p.km / s.n)} km i genomsnitt.`,
      (s, p) => `På ${p.namn}s ${kmTal(p.km)} km i kartdatan står ${s.n} vindskydd längs leden, ungefär ett var ${kmTal(p.km / s.n)} km.`,
      (s, p) => `Den som går ${p.namn} har ${s.n} vindskydd längs leden att välja på, fördelade på ${kmTal(p.km)} km i kartdatan${p.huvudKm ? ` (huvudmannen anger ${p.huvudKm} km)` : ""} – i snitt ${kmTal(p.km / s.n)} km mellan dem.`,
      (s, p) => `Med ${s.n} vindskydd på ${kmTal(p.km)} km kartlagd led${p.huvudKm ? ` (huvudmannen anger ${p.huvudKm} km)` : ""} blir det i snitt ett vindskydd per ${kmTal(p.km / s.n)} km.`,
      (s, p) => `Räknat på de ${kmTal(p.km)} km som finns i kartdatan står det ett vindskydd ungefär var ${kmTal(p.km / s.n)} km ${p.i}.`,
      (s, p) => `Delar man ledens ${kmTal(p.km)} km i kartdatan med ${s.n} vindskydd blir snittavståndet ${kmTal(p.km / s.n)} km.`,
    ],
  },
  ledKommun: {
    poang: (s, p) => (p.kind === "led" && p.kommunTopp ? 1.0 : 0),
    v: [
      (s, p) => `Vindskydden vid leden ligger i ${p.kommunAntal} kommuner, flest i ${p.kommunTopp[0]} med ${p.kommunTopp[1]}.`,
      (s, p) => `Flest vindskydd ${p.i} finns i ${p.kommunTopp[0]} (${p.kommunTopp[1]} stycken) av sammanlagt ${p.kommunAntal} kommuner längs leden.`,
      (s, p) => `Leden passerar vindskydd i ${p.kommunAntal} kommuner, och ${p.kommunTopp[0]} har flest av dem, ${p.kommunTopp[1]}.`,
    ],
  },
  rangLan: {
    dir: (s, p) => (p.lanRank === 1 ? "1" : "2"),
    poang: (s, p) => (p.kind === "kommun" && p.lanRank && p.lanRank <= 3 && p.lanAv >= 4 ? 0.5 - p.lanRank / 20 : 0),
    v: [
      (s, p) => p.lanRank === 1 ? `Ingen annan kommun i ${p.lanNamn} har fler vindskydd än ${p.namn}.` : `${p.namn} har ${p.lanRank === 2 ? "näst" : "tredje"} flest vindskydd av kommunerna i ${p.lanNamn}.`,
      (s, p) => `Bland länets ${p.lanAv} kommuner med vindskydd ligger ${p.namn} ${p.lanRank === 1 ? "först" : `på plats ${p.lanRank}`} räknat i antal.`,
      (s, p) => `I ${p.lanNamn} är ${p.namn} ${p.lanRank === 1 ? "den kommun som har flest vindskydd" : `nummer ${p.lanRank} i antal vindskydd`}, med ${s.n} stycken.`,
      (s, p) => p.lanRank === 1 ? `Flest vindskydd av alla kommuner i ${p.lanNamn} har ${p.namn}, ${s.n} stycken.` : `Räknat i antal vindskydd kommer ${p.namn} på plats ${p.lanRank} av ${p.lanAv} kommuner i ${p.lanNamn}.`,
    ],
  },
  rang: {
    dir: (s, p) => (p.rank === 1 ? "1" : p.rank <= 5 ? "5" : "10"),
    poang: (s, p) => (p.rank && p.rank <= 10 ? 0.6 - p.rank / 40 : 0),
    v: [
      (s, p) => `Med ${s.n} vindskydd är ${p.namn} nummer ${p.rank} av ${p.av} ${p.kind === "lan" ? "län" : "kommuner"} i landet.`,
      (s, p) => p.rank === 1 ? `Inget annat ${p.kind === "lan" ? "län" : "kommun"} i Sverige har fler vindskydd än ${p.namn}, som har ${s.n}.`.replace("Inget annat kommun", "Ingen annan kommun") : `Bara ${p.rank - 1} ${p.kind === "lan" ? "län" : p.rank - 1 === 1 ? "kommun" : "kommuner"} i Sverige har fler vindskydd än ${p.namn}, som har ${s.n}.`,
      (s, p) => `${p.namn} hör till landets vindskyddstätaste ${p.kind === "lan" ? "län" : "kommuner"} med ${s.n} stycken – plats ${p.rank} av ${p.av}.`,
      (s, p) => `I en rangordning av Sveriges ${p.kind === "lan" ? "län" : "kommuner"} efter antal vindskydd hamnar ${p.namn} på plats ${p.rank} med ${s.n}.`,
    ],
  },
};

// Sidorna i fast ordning så att valet blir detsamma varje bygge.
const rangKommun = new Map([...KOMMUNER].map((k) => [k.namn, VS.filter((o) => o.kommun === k.namn).length]).sort((a, b) => b[1] - a[1]).map(([n, c], i, a) => [n, a.filter((x) => x[1] > c).length + 1]));
const lanLista = [...LANSIDOR].map((l) => [l.namn, iLan(l, "vindskydd").length]).sort((a, b) => b[1] - a[1]);
const rangLan = new Map(lanLista.map(([n, c]) => [n, lanLista.filter((x) => x[1] > c).length + 1]));
// Extra uppgifter om enskilda platser i samlingen.
function extra(lista) {
  const vs = lista.filter((o) => o.typ === "vindskydd");
  const buss = vs.filter((o) => o.hallplats && o.hallplats.namn).sort((a, b) => a.hallplats.m - b.hallplats.m)[0] ?? null;
  const sovMax = vs.filter((o) => o.sovplatser).sort((a, b) => b.sovplatser - a.sovplatser)[0] ?? null;
  return { buss, sovMax, noter: vs.filter((o) => notering(o)).length, kluster: kluster(vs) };
}
// Tätaste samlingen: flest vindskydd inom 300 m från ett och samma vindskydd (minst fyra). Platsen anges med vattnet,
// annars orten. r = största avståndet från mitten till de andra i samlingen.
function kluster(vs) {
  let bast = null;
  for (const o of vs) {
    const nara = vs.filter((x) => x !== o && Math.abs(x.lat - o.lat) < 0.005 && avstand(o, x) <= 300);
    if (nara.length + 1 >= 4 && (!bast || nara.length + 1 > bast.n)) bast = { o, n: nara.length + 1, r: Math.max(...nara.map((x) => avstand(o, x))) };
  }
  if (!bast) return null;
  const plats = bast.o.vatten ? bast.o.vatten.namn : bast.o.ort ? bast.o.ort.namn : null;
  return plats ? { ...bast, plats, vid: !!bast.o.vatten } : null;
}
const ledExtra = (f) => { const m = new Map(); for (const o of f.vs) m.set(o.kommun, (m.get(o.kommun) ?? 0) + 1); const t = [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "sv")); return { km: f.km, huvudKm: LED_HUVUDMAN[f.slug]?.km ?? null, kommunAntal: t.length, kommunTopp: t.length > 1 ? t[0] : null }; };
// Kommunens plats i länet (tävlingsrang på antal vindskydd, bara kommuner med vindskydd).
function lanPlats(k) {
  const i = KOMMUNER.filter((x) => x.lan === k.lan).map((x) => [x.namn, VS.filter((o) => o.kommun === x.namn).length]).filter((x) => x[1] > 0);
  const n = i.find((x) => x[0] === k.namn)?.[1] ?? 0;
  const l = LANSIDOR.find((x) => x.namn === k.lan);
  const ls = l ? statistik(iLan(l)) : null;
  const lanA = ls && ls.n ? { eld: andel(ls.eld, ls.n), vatten: andel(ls.vatten, ls.n), park: andel(ls.park500, ls.n), hall: andel(ls.hall1000, ls.n), led: andel(ls.led, ls.n), reservat: andel(ls.reservat, ls.n) } : null;
  return { lanRank: i.filter((x) => x[1] > n).length + 1, lanAv: i.length, lanNamn: l ? lanRubrik(l) : k.lan, lanA };
}
// Leder och områden först: de har få andra texter. Sedan län och kommuner.
const SIDOR = [
  ...LEDER.map((f) => ({ nyckel: `led:${f.slug}`, s: { ...statistik(f.platser), ...extra(f.platser), toppLed: null, led: 0 }, p: { namn: f.namn, i: `längs ${f.namn}`, kind: "led", ...ledExtra(f) } })),
  ...OMRADEN.map((x) => ({ nyckel: `omr:${x.r.slug}`, s: { ...statistik(iOmrade(x.r)), ...extra(iOmrade(x.r)), toppRes: null, reservat: 0 }, p: { namn: x.r.namn, i: `i ${x.r.namn}`, kind: "omr" } })),
  ...LANSIDOR.map((l) => ({ nyckel: `lan:${l.slug}`, s: { ...statistik(iLan(l)), ...extra(iLan(l)) }, p: { namn: lanRubrik(l), i: `i ${lanRubrik(l)}`, kind: "lan", rank: rangLan.get(l.namn), av: 21 } })),
  ...KOMMUNSIDOR.map((k) => ({ nyckel: `kommun:${k.slug}`, s: { ...statistik(iKommun(k)), ...extra(iKommun(k)) }, p: { namn: k.namn, i: `i ${k.namn}`, kind: "kommun", rank: rangKommun.get(k.namn), av: 290, ...lanPlats(k) } })),
];
// Urvalet görs för hela sajten på en gång (som typTak i @natverk/core/stickerut.js): alla kandidater sorteras på
// poäng, och den sida där en typ sticker ut mest får den först. En formulering räknas som sidsparr.mjs gör
// (siffror → #, egennamn → X) och får stå på högst MAX_PER_MALL sidor. Varje sida får högst ANTAL meningar.
const VERSAL = /^[A-ZÅÄÖÉÜ]/;
// Strängare än sidsparr: också ett egennamn först i meningen ("Glaskogen toppar …") räknas som X, så att samma
// formulering inte smiter förbi taket bara för att den börjar med ett namn.
const normal = (s) => s.split(/\s+/).map((w) => (VERSAL.test(w) ? "X" : w)).join(" ")
  .toLowerCase().replace(/\d+([.,:]\d+)*/g, "#").replace(/x( x)+/g, "x").replace(/[^\p{L}#x ]/gu, "").replace(/\s+/g, " ").trim();
const anv = new Map();
const typAnv = new Map();
const TYP_TAK = Math.max(1, Math.floor(0.03 * SIDOR.length));
const VAL = new Map(SIDOR.map((s) => [s.nyckel, []]));
const kandidater = (golv) => SIDOR.flatMap((sida) => Object.entries(TYPER).map(([typ, t]) => ({ sida, typ, t, poang: t.poang(sida.s, sida.p) })).filter((x) => x.poang > golv))
  .sort((a, b) => b.poang - a.poang || (a.sida.nyckel < b.sida.nyckel ? -1 : a.sida.nyckel > b.sida.nyckel ? 1 : 0) || (a.typ < b.typ ? -1 : 1));
// Varv: först högst en mening per sida (så att så många sidor som möjligt får sin starkaste), sedan fylls på.
for (const [golv, max] of [[0.12, 1], [0.05, 1], [0.12, 2], [0.05, 2], [0.05, ANTAL]]) for (const { sida, typ, t, poang } of kandidater(golv)) {
  const valda = VAL.get(sida.nyckel);
  if (valda.length >= max || valda.some((v) => v.typ === typ)) continue;
  const mtyp = `${typ}:${t.dir ? t.dir(sida.s, sida.p) : ""}`;
  if ((typAnv.get(mtyp) ?? 0) >= TYP_TAK) continue;
  // Den formulering som använts minst hittills (först i listan vid lika).
  const ordning = t.v.map((f, i) => { const text = f(sida.s, sida.p); return { text, i, n: anv.get(normal(text)) ?? 0 }; }).sort((a, b) => a.n - b.n || a.i - b.i);
  const bast = ordning.find((x) => x.n < MAX_PER_MALL);
  if (!bast) continue;
  anv.set(normal(bast.text), bast.n + 1);
  typAnv.set(mtyp, (typAnv.get(mtyp) ?? 0) + 1);
  valda.push({ typ, text: bast.text, poang });
}
const oppning = { n: 0 };
for (const sida of SIDOR) {
  const valda = VAL.get(sida.nyckel).sort((a, b) => b.poang - a.poang);
  // Svaret först: den mening som nämner både vindskydd och sidans namn (ort, län, led) inleder ingressen.
  const namnDel = sida.p.namn.toLowerCase().replace(/s län$/, "").replace(/ län$/, "");
  const forst = valda.findIndex((v) => /vindskydd/i.test(v.text) && v.text.toLowerCase().includes(namnDel));
  if (forst > 0) valda.unshift(...valda.splice(forst, 1));
  // Saknas en sådan mening (få sidor) inleds ingressen med antalet – tre formuleringar som roteras.
  if (forst < 0) {
    const S = sida.s, p = sida.p, F = [
      () => `Vindskydd ${p.i} finns det ${S.n} av i kartdatan, ${S.eld} av dem med eldplats.`,
      () => `${S.n} vindskydd ${p.i} är kartlagda, och ${S.vatten} av dem ligger vid vatten.`,
      () => `I kartdatan står ${S.n} vindskydd ${p.i}; ${S.park500} har parkering inom en halv kilometer.`,
    ];
    const f = F[(oppning.n++) % F.length];
    valda.unshift({ typ: "oppning", text: f(), poang: 0 });
  }
}
/** Utvalda meningar för en sida: [{typ, text}]. */
export const framhav = (nyckel) => VAL.get(nyckel) ?? [];

// ---------- Vinkeln: första avsnittet efter ingressen handlar om det som samlar flest vindskydd på sidan
// (ett vatten, ett skyddat område, en led, en ort eller – på läns- och ledsidor – en kommun). Bara sidans egna
// platser och namn. Formuleringarna väljs för hela sajten på en gång: den som använts minst hittills (räknat som
// sidsparr.mjs normaliserar), så att ingen mening står på fler än ett par sidor.
const lista = (a) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} och ${a[a.length - 1]}`);
const DIM = {
  vatten: { nyckel: (o) => o.vatten?.namn, prep: "vid", ord: "något annat vatten", rubrik: (g) => `Vindskydden vid ${g}` },
  reservat: { nyckel: (o) => (o.reservat ? reservatAv(o.reservat)?.namn : null), prep: "i", ord: "något annat skyddat område", rubrik: (g) => `Vindskydd i ${g}` },
  led: { nyckel: (o) => (o.leder.length ? ledNamn(o.leder[0]) : null), prep: "längs", ord: "någon annan led", rubrik: (g) => `Vindskydd längs ${g}` },
  ort: { nyckel: (o) => o.ort?.namn, prep: "nära", ord: "någon annan ort", rubrik: (g) => `Vindskydden runt ${g}` },
  kommun: { nyckel: (o) => o.kommun, prep: "i", ord: "någon annan kommun", rubrik: (g) => `Vindskydden i ${g}`, vikt: 0.4 },
};
const TOPP = { vatten: "toppVatten", reservat: "toppRes", led: "toppLed", ort: "toppOrt", kommun: "ledKommun" };
const vAnv = new Map();
// Den formulering (bland kandidaterna) som använts minst; vid lika den första.
const minst = (alt) => {
  const ok = alt.filter(Boolean).map((f, i) => ({ s: f(), i })).filter((x) => x.s);
  if (!ok.length) return null;
  ok.sort((a, b) => (vAnv.get(normal(a.s)) ?? 0) - (vAnv.get(normal(b.s)) ?? 0) || a.i - b.i);
  // Högst två sidor per formulering (som ingressen); är alla förbrukade hoppas meningen över.
  if ((vAnv.get(normal(ok[0].s)) ?? 0) >= 2) return null;
  vAnv.set(normal(ok[0].s), (vAnv.get(normal(ok[0].s)) ?? 0) + 1);
  return ok[0].s;
};
const Versal = (s) => s.charAt(0).toUpperCase() + s.slice(1);
function bygg(nyckel, platser, { i, utan = [], minN = 8 }) {
  const vs = platser.filter((o) => o.typ === "vindskydd");
  if (vs.length < 6) return null;
  const ingress = new Set(framhav(nyckel).map((v) => v.typ));
  const grupper = [];
  for (const [dim, d] of Object.entries(DIM)) {
    if (utan.includes(dim)) continue;
    const m = new Map(); for (const o of vs) { const g = d.nyckel(o); if (g) m.set(g, [...(m.get(g) ?? []), o]); }
    const sort = [...m].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], "sv"));
    if (!sort.length) continue;
    const n0 = sort[0][1].length;
    if (n0 < 3 || (n0 / vs.length < 0.12 && n0 < minN)) continue;
    // Delad förstaplats: ingen "flest"-mening (ensam = false).
    grupper.push({ dim, d, g: sort[0][0], lista: sort[0][1], tvaa: sort[1] ?? null, ensam: !sort[1] || sort[1][1].length < n0, vikt: n0 * (d.vikt ?? 1), iIngress: ingress.has(TOPP[dim]) });
  }
  // Störst grupp vinner; en dimension som ingressen redan tagit upp väljs bara om inget annat finns.
  grupper.sort((a, b) => a.iIngress - b.iIngress || b.ensam - a.ensam || b.vikt - a.vikt || Object.keys(DIM).indexOf(a.dim) - Object.keys(DIM).indexOf(b.dim));
  const x = grupper[0];
  if (!x) return null;
  const { d, g, tvaa } = x, n = x.lista.length, N = vs.length;
  const e = x.lista.filter(medEld).length, pk = x.lista.filter((o) => parkNara(o)).length, hl = x.lista.filter((o) => hallNara(o)).length;
  const vg = `${d.prep} ${g}`, t2 = tvaa ? tvaa[1].length : 0;
  const s1 = x.ensam ? minst([
    () => `${g} har flest vindskydd ${i}: ${n} av ${N}${tvaa ? `, följt av ${tvaa[0]} med ${t2}` : ""}.`,
    () => `Flest vindskydd ${i} samlas ${vg} – ${n} stycken${tvaa ? `, medan ${tvaa[0]} har ${t2}` : ""}.`,
    () => `${n} av de ${N} vindskydden ${i} ligger ${vg}, fler än ${d.prep} ${d.ord}${tvaa ? ` (näst flest: ${tvaa[0]}, ${t2})` : ""}.`,
    () => `Störst samling ${i} finns ${vg}, där ${n} vindskydd ligger${tvaa ? `; ${tvaa[0]} kommer därefter med ${t2}` : ""}.`,
    () => `Ungefär ${pct(n, N)} procent av vindskydden ${i} – ${n} av ${N} – ligger ${vg}.`,
    () => `Inget annat ställe ${i} har så många vindskydd som ${g}, där det finns ${n}.`,
    tvaa && (() => `${Versal(vg)} ligger ${n} vindskydd, ${n - t2} fler än ${d.prep} ${tvaa[0]}, som kommer tvåa.`),
    (x.dim === "ort" || x.dim === "vatten") && (() => `${n} vindskydd ${i} har ${g} som närmaste ${x.dim}${tvaa ? `, mot ${t2} för ${tvaa[0]}` : ""}.`),
    () => `Den största gruppen vindskydd ${i} hittar du ${vg}: ${n} av ${N}.`,
    () => `${g} toppar ${i} med ${n} vindskydd${tvaa ? `; ${tvaa[0]} har ${t2}` : ""}.`,
    tvaa && (() => `Vindskydden ${i} samlas tätast ${vg} (${n}) och ${d.prep} ${tvaa[0]} (${t2}).`),
    () => `Räknat per ${({ kommun: "kommun", ort: "ort", led: "led", reservat: "skyddat område", vatten: "vatten" })[x.dim]} ligger flest vindskydd ${i} ${vg}, ${n} stycken.`,
    n / N >= 0.3 && (() => { const nm = i.replace(/^(i|längs) /, ""); return `Hela ${n} av ${nm}${/s$/.test(nm) ? "" : "s"} ${N} vindskydd ligger ${vg}.`; }),
    N / n >= 2.5 && (() => `Ungefär vart ${Math.round(N / n)}:e vindskydd ${i} ligger ${vg}, totalt ${n} av ${N}.`),
  ]) : minst([
    () => `${n} av de ${N} vindskydden ${i} ligger ${vg}${tvaa ? `, lika många som ${d.prep} ${tvaa[0]}` : ""}.`,
    () => `${Versal(vg)} ligger ${n} av vindskydden ${i}${tvaa ? ` – och lika många ${d.prep} ${tvaa[0]}` : ""}.`,
    () => `${g} delar förstaplatsen ${i}${tvaa ? ` med ${tvaa[0]}` : ""}: ${n} vindskydd var.`,
  ]);
  const s2 = minst([
    () => `Av vindskydden ${vg} har ${e ? tal(e) : "inget"} eldplats${pk ? ` och ${tal(pk)} parkering inom 500 meter` : ", och inget har parkering inom 500 meter"}.`,
    () => `${e === n ? "Alla" : e ? `${tal(e)} av dem` : "Inget av dem"} har eldstad eller grill intill${hl ? `, och ${tal(hl)} har buss eller tåg inom en kilometer` : ""}.`,
    () => `Eldplats finns vid ${e === n ? `alla ${n}` : `${e} av de ${n}`} ${vg}${pk ? `, och ${pk} nås med högst en halv kilometer från bilen` : ""}.`,
    () => `${pk ? `Parkering inom 500 meter har ${tal(pk)}` : "Inget har parkering inom 500 meter"}${e ? `, och ${tal(e)} har en eldplats vid skyddet` : ""}.`,
    () => `Den som vill göra upp eld ${vg} har ${e === n ? "eldplats vid samtliga" : e ? `${e} av ${n} att välja på` : "ingen eldplats vid något av dem"}.`,
    () => `${hl ? `Med buss eller tåg kommer man inom en kilometer från ${hl} av dem` : "Ingen av dem har buss eller tåg inom en kilometer"}, och ${e ? `${e} har eldstad eller grill` : "ingen har eldplats"}.`,
    () => `${e > n / 2 ? "De flesta" : e * 2 === n ? "Hälften" : e ? "Färre än hälften" : "Inget"} ${vg} har eld intill – ${e} av ${n}${pk ? ` – och ${pk} har parkering nära` : ""}.`,
    () => `Räknat på eldplats står det ${e} av ${n} ${vg}, och för bilen ${pk} av ${n} inom en halv kilometer.`,
  ]);
  const text = [s1, s2].filter(Boolean);
  const medP = x.lista.filter((o) => o.parkering).sort((a, b) => a.parkering.m - b.parkering.m || a.namn.localeCompare(b.namn, "sv"));
  const A = medP[0], B = medP[medP.length - 1];
  if (medP.length >= 2 && A.parkering.m < B.parkering.m && A.namn !== B.namn) {
    const a = A.rubrik ?? A.namn, b = B.rubrik ?? B.namn, ma = mText(A.parkering.m), mb = mText(B.parkering.m);
    text.push(minst([
      () => `Närmast en parkering ligger ${a}, ${ma} bort, och längst därifrån ${b}, ${mb}.`,
      () => `Från närmaste parkering är det ${ma} fågelvägen till ${a} men ${mb} till ${b}.`,
      () => `${a} ligger närmast en parkering, ${ma}; ${b} har längst dit, ${mb}.`,
      () => `Kortast avstånd till bilen har ${a}, ${ma}, och längst ${b}, ${mb}.`,
      () => `Med bil kommer man ${ma} från ${a}, men till ${b} är det ${mb} från parkeringen.`,
      () => `Avståndet till parkering varierar från ${ma} vid ${a} till ${mb} vid ${b}.`,
    ]));
  }
  const egna = [...new Set(x.lista.filter((o) => o.namngiven && o.namn !== g && o !== A && o !== B).map((o) => o.rubrik ?? o.namn))].slice(0, 4);
  if (egna.length >= 2) text.push(minst([
    () => `Andra namngivna platser ${vg} är ${lista(egna)}.`,
    () => `Här finns också ${lista(egna)}.`,
    () => `Bland de övriga märks ${lista(egna)}.`,
    () => `Till gruppen hör även ${lista(egna)}.`,
    () => `Övriga med eget namn: ${lista(egna)}.`,
    () => `Fler att välja på ${vg}: ${lista(egna)}.`,
  ]));
  return { id: "vinkel", rubrik: d.rubrik(g), text, dim: x.dim };
}
// Förberäknas i fast ordning (samma som SIDOR) så att urvalet inte beror på byggordningen.
const VINKEL = new Map();
for (const [nyckel, platser, o] of [
  ...LEDER.map((f) => [`led:${f.slug}`, f.platser, { i: `längs ${f.namn}`, utan: ["led"], minN: 5 }]),
  ...OMRADEN.map((x) => [`omr:${x.r.slug}`, iOmrade(x.r), { i: `i ${x.r.namn}`, utan: ["reservat"] }]),
  ...LANSIDOR.map((l) => [`lan:${l.slug}`, iLan(l), { i: `i ${lanRubrik(l)}` }]),
  ...KOMMUNSIDOR.map((k) => [`kommun:${k.slug}`, iKommun(k), { i: `i ${k.namn}`, utan: ["kommun"] }]),
]) VINKEL.set(nyckel, bygg(nyckel, platser, o));
/** Vinkelavsnittet för en sida: {id, rubrik, text[]} eller null. */
export const vinkel = (nyckel) => VINKEL.get(nyckel) ?? null;
