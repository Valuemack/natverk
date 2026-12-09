// Meningar som väljs efter vad som sticker ut på varje sida (län, kommun, led, område).
// Varje kandidat får en poäng (hur mycket området avviker från riket). De starkaste väljs, och varje
// formulering används på högst MAX_PER_MALL sidor – sajten får inga mallmeningar (kvalitet.mjs).
import { RIKET, statistik, tal, pct, mText, reservatAv, LANSIDOR, KOMMUNSIDOR, LEDER, OMRADEN, iLan, iKommun, iOmrade, KOMMUNER, VS, lanRubrik } from "./site.js";

const MAX_PER_MALL = 3;
const andel = (a, b) => (b ? a / b : 0);
const R = { eld: andel(RIKET.eld, RIKET.n), vatten: andel(RIKET.vatten, RIKET.n), reservat: andel(RIKET.reservat, RIKET.n), led: andel(RIKET.led, RIKET.n), park: andel(RIKET.park500, RIKET.n), hall: andel(RIKET.hall1000, RIKET.n), namn: andel(RIKET.namngivna, RIKET.n) };
const P = (x) => Math.round(x * 100);
const hogre = (a, b) => (a > b ? "högre" : "lägre");
const fler = (a, b) => (a > b ? "fler" : "färre");

// Kandidattyper: villkor/poäng + formuleringar. s = statistik, p = sida ({namn, i, kind, rank, av}).
const TYPER = {
  eld: {
    poang: (s) => (s.n >= 8 ? Math.abs(andel(s.eld, s.n) - R.eld) * 2 : 0),
    v: [
      (s, p) => `${s.eld} av ${s.n} vindskydd ${p.i} har eldstad eller grillplats intill, vilket ger en ${hogre(andel(s.eld, s.n), R.eld)} andel än landets ${P(R.eld)} procent.`,
      (s, p) => `Den som vill grilla har det ${andel(s.eld, s.n) > R.eld ? "lättare" : "svårare"} ${p.i}: ${pct(s.eld, s.n)} procent av vindskydden har eld i direkt anslutning, mot ${P(R.eld)} procent i hela Sverige.`,
      (s, p) => `Eldstad finns vid ${pct(s.eld, s.n)} procent av vindskydden ${p.i} – ${Math.abs(pct(s.eld, s.n) - P(R.eld))} procentenheter ${andel(s.eld, s.n) > R.eld ? "över" : "under"} riksnivån.`,
      (s, p) => `Räknat på hela landet har drygt hälften av vindskydden en eldplats, men ${p.i} gäller det ${s.eld} av ${s.n}.`,
      (s, p) => andel(s.eld, s.n) > R.eld ? `${andel(s.eld, s.n) >= 0.75 ? "Nästan alla" : "De flesta"} vindskydd ${p.i} går att kombinera med lägereld – ${s.eld} av ${s.n} har eldstad eller grill högst 60 meter bort.` : `Bara ${s.eld} av ${s.n} vindskydd ${p.i} har eldstad eller grill högst 60 meter bort, så lägereld går inte vid alla.`,
      (s, p) => `Andelen vindskydd med eldplats ${p.i} är ${pct(s.eld, s.n)} procent, att jämföra med ${P(R.eld)} procent i riket.`,
    ],
  },
  vatten: {
    poang: (s) => (s.n >= 8 ? Math.abs(andel(s.vatten, s.n) - R.vatten) * 2 : 0),
    v: [
      (s, p) => `${s.vatten} av ${s.n} vindskydd ${p.i} ligger högst 150 meter från sjö, vattendrag eller hav – en ${hogre(andel(s.vatten, s.n), R.vatten)} andel än i landet som helhet (${P(R.vatten)} procent).`,
      (s, p) => `Vatten är ${andel(s.vatten, s.n) > R.vatten ? "nära regel" : "inte självklart"} ${p.i}: ${pct(s.vatten, s.n)} procent av vindskydden står vid en strand, jämfört med ${P(R.vatten)} procent nationellt.`,
      (s, p) => `Den som vill bada eller fiska från vindskyddet har ${s.vatten} att välja mellan ${p.i}, vilket motsvarar ${pct(s.vatten, s.n)} procent.`,
      (s, p) => `Strandnära vindskydd utgör ${pct(s.vatten, s.n)} procent ${p.i} men ${P(R.vatten)} procent i Sverige totalt.`,
      (s, p) => `Med ${s.vatten} vindskydd vid vatten av totalt ${s.n} ligger ${p.namn} ${andel(s.vatten, s.n) > R.vatten ? "över" : "under"} riksnivån för sjönära lägerplatser.`,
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
    poang: (s) => (s.n >= 8 ? Math.abs(andel(s.reservat, s.n) - R.reservat) * 2.2 : 0),
    v: [
      (s, p) => `${s.reservat} av vindskydden ${p.i} ligger inne i naturreservat eller nationalpark, där reservatets föreskrifter gäller utöver allemansrätten.`,
      (s, p) => `Skyddad natur omger ${pct(s.reservat, s.n)} procent av vindskydden ${p.i}, mot ${P(R.reservat)} procent i landet.`,
      (s, p) => `Andelen vindskydd i naturreservat är ${andel(s.reservat, s.n) > R.reservat ? "hög" : "låg"} ${p.i}: ${s.reservat} av ${s.n}.`,
      (s, p) => `${s.reservat} vindskydd ${p.i} står i naturreservat eller nationalpark, ${andel(s.reservat, s.n) > R.reservat ? "fler" : "färre"} än riksnivån på ${P(R.reservat)} procent skulle ge.`,
    ],
  },
  led: {
    poang: (s) => (s.n >= 8 ? Math.abs(andel(s.led, s.n) - R.led) * 1.8 : 0),
    v: [
      (s, p) => `${s.led} av ${s.n} vindskydd ${p.i} ligger högst 150 meter från en märkt vandringsled.`,
      (s, p) => `Vandrare har nytta av ${pct(s.led, s.n)} procent av vindskydden ${p.i}, som ligger längs någon led – i riket är andelen ${P(R.led)} procent.`,
      (s, p) => `Ledanknutna vindskydd är ${andel(s.led, s.n) > R.led ? "vanliga" : "ovanliga"} ${p.i}: ${s.led} av ${s.n} ligger vid en vandringsled.`,
      (s, p) => `Det går att planera flerdagarsvandring ${p.i} – ${s.led} vindskydd står intill någon av de märkta lederna.`,
    ],
  },
  park: {
    poang: (s) => (s.n >= 8 && s.parkMedian != null ? Math.abs(andel(s.park500, s.n) - R.park) * 2 : 0),
    v: [
      (s, p) => `${s.park500} av vindskydden ${p.i} har en parkering inom 500 meter, och hälften har parkering närmare än ${mText(s.parkMedian)}.`,
      (s, p) => `Med bil kommer man ${andel(s.park500, s.n) > R.park ? "nära" : "sällan ända fram"}: ${pct(s.park500, s.n)} procent av vindskydden ${p.i} ligger högst 500 meter från en parkering, mot ${P(R.park)} procent i landet.`,
      (s, p) => `Typiskt avstånd från parkering till vindskydd ${p.i} är ${mText(s.parkMedian)} fågelvägen, jämfört med ${mText(RIKET.parkMedian)} i riket.`,
      (s, p) => `Kort promenad från bilen är ${andel(s.park500, s.n) > R.park ? "vanligt" : "ovanligt"} ${p.i}, där ${s.park500} av ${s.n} vindskydd har parkering inom en halv kilometer.`,
    ],
  },
  hall: {
    poang: (s) => (s.n >= 8 ? Math.abs(andel(s.hall1000, s.n) - R.hall) * 2 : 0),
    v: [
      (s, p) => `Utan bil når man ${s.hall1000} av vindskydden ${p.i}, som har en buss- eller tåghållplats inom en kilometer.`,
      (s, p) => `Kollektivtrafiken går ${andel(s.hall1000, s.n) > R.hall ? "nära" : "sällan nära"} vindskydden ${p.i}: ${pct(s.hall1000, s.n)} procent har hållplats inom en kilometer, mot ${P(R.hall)} procent i riket.`,
      (s, p) => `${pct(s.hall1000, s.n)} procent av vindskydden ${p.i} går att nå med en promenad på högst en kilometer från närmaste hållplats.`,
      (s, p) => `Hållplats inom en kilometer finns vid ${s.hall1000} vindskydd ${p.i} – ${andel(s.hall1000, s.n) > R.hall ? "fler" : "färre"} än genomsnittet i landet.`,
    ],
  },
  toppVatten: {
    poang: (s) => (s.toppVatten && s.toppVatten[1] >= 3 ? 0.3 + s.toppVatten[1] / 30 : 0),
    v: [
      (s, p) => `Flest vindskydd ${p.i} ligger vid ${s.toppVatten[0]}, där det finns ${s.toppVatten[1]} längs stränderna.`,
      (s, p) => `${s.toppVatten[0]} har ${s.toppVatten[1]} vindskydd inom 150 meter från vattnet, fler än någon annan sjö ${p.i}.`,
      (s, p) => `För den som vill paddla mellan lägerplatser är ${s.toppVatten[0]} ett naturligt val med ${s.toppVatten[1]} vindskydd vid stranden.`,
      (s, p) => `Inget vatten ${p.i} har fler vindskydd än ${s.toppVatten[0]} (${s.toppVatten[1]} stycken).`,
    ],
  },
  toppRes: {
    poang: (s) => (s.toppRes && s.toppRes[1] >= 3 ? 0.3 + s.toppRes[1] / 25 : 0),
    v: [
      (s, p) => `Naturreservatet ${reservatAv(s.toppRes[0])?.namn} har flest vindskydd ${p.i}, ${s.toppRes[1]} stycken inom reservatets gränser.`,
      (s, p) => `${s.toppRes[1]} vindskydd ligger i ${reservatAv(s.toppRes[0])?.namn}, mer än i något annat skyddat område ${p.i}.`,
      (s, p) => `Det skyddade område som har flest vindskydd ${p.i} är ${reservatAv(s.toppRes[0])?.namn} med ${s.toppRes[1]}.`,
    ],
  },
  toppLed: {
    poang: (s) => (s.toppLed && s.toppLed[1] >= 4 ? 0.3 + s.toppLed[1] / 30 : 0),
    v: [
      (s, p) => `${s.toppLed[0]} passerar ${s.toppLed[1]} av vindskydden ${p.i} och är därmed den led som har flest.`,
      (s, p) => `Längs ${s.toppLed[0]} står ${s.toppLed[1]} vindskydd ${p.i}, fler än vid någon annan märkt led.`,
      (s, p) => `Den som vandrar ${s.toppLed[0]} har ${s.toppLed[1]} vindskydd att övernatta i på sträckan ${p.i}.`,
    ],
  },
  toppOrt: {
    poang: (s) => (s.toppOrt && s.toppOrt[1] >= 4 ? 0.25 + s.toppOrt[1] / 40 : 0),
    v: [
      (s, p) => `Tätast ligger vindskydden kring ${s.toppOrt[0]}, som har ${s.toppOrt[1]} inom några kilometer.`,
      (s, p) => `Runt ${s.toppOrt[0]} finns ${s.toppOrt[1]} vindskydd, flest kring någon enskild ort ${p.i}.`,
      (s, p) => `${s.toppOrt[0]} är den ort ${p.i} som har flest vindskydd i närheten: ${s.toppOrt[1]}.`,
    ],
  },
  stugor: {
    poang: (s) => (s.n >= 5 && s.stugor >= 5 ? Math.min(1, s.stugor / s.n) * 0.6 : 0),
    v: [
      (s, p) => `Utöver vindskydden finns ${s.stugor} raststugor, grillkåtor och öppna stugor ${p.i}, där man kan ta skydd med väggar på alla sidor.`,
      (s, p) => `${s.stugor} stugor och kåtor kompletterar vindskydden ${p.i} – bra att känna till en blåsig eller kall dag.`,
      (s, p) => `Den som vill ha fyra väggar har ${s.stugor} raststugor och kåtor att välja på ${p.i}.`,
    ],
  },
  rang: {
    poang: (s, p) => (p.rank && p.rank <= 10 ? 0.6 - p.rank / 40 : 0),
    v: [
      (s, p) => `Med ${s.n} vindskydd är ${p.namn} nummer ${p.rank} av ${p.av} ${p.kind === "lan" ? "län" : "kommuner"} i landet.`,
      (s, p) => p.rank === 1 ? `Inget annat ${p.kind === "lan" ? "län" : "kommun"} i Sverige har fler vindskydd än ${p.namn}, som har ${s.n}.`.replace("Inget annat kommun", "Ingen annan kommun") : `Bara ${p.rank - 1} ${p.kind === "lan" ? "län" : p.rank - 1 === 1 ? "kommun" : "kommuner"} i Sverige har fler vindskydd än ${p.namn}, som har ${s.n}.`,
      (s, p) => `${p.namn} hör till landets vindskyddstätaste ${p.kind === "lan" ? "län" : "kommuner"} med ${s.n} stycken – plats ${p.rank} av ${p.av}.`,
    ],
  },
};

// Sidorna i fast ordning så att valet blir detsamma varje bygge.
const rangKommun = new Map([...KOMMUNER].map((k) => [k.namn, VS.filter((o) => o.kommun === k.namn).length]).sort((a, b) => b[1] - a[1]).map(([n, c], i, a) => [n, a.filter((x) => x[1] > c).length + 1]));
const lanLista = [...LANSIDOR].map((l) => [l.namn, iLan(l, "vindskydd").length]).sort((a, b) => b[1] - a[1]);
const rangLan = new Map(lanLista.map(([n, c]) => [n, lanLista.filter((x) => x[1] > c).length + 1]));
const SIDOR = [
  ...LANSIDOR.map((l) => ({ nyckel: `lan:${l.slug}`, s: statistik(iLan(l)), p: { namn: lanRubrik(l), i: `i ${lanRubrik(l)}`, kind: "lan", rank: rangLan.get(l.namn), av: 21 } })),
  ...KOMMUNSIDOR.map((k) => ({ nyckel: `kommun:${k.slug}`, s: statistik(iKommun(k)), p: { namn: k.namn, i: `i ${k.namn}`, kind: "kommun", rank: rangKommun.get(k.namn), av: 290 } })),
  ...LEDER.map((f) => ({ nyckel: `led:${f.slug}`, s: { ...statistik(f.platser), toppLed: null }, p: { namn: f.namn, i: `längs ${f.namn}`, kind: "led" } })),
  ...OMRADEN.map((x) => ({ nyckel: `omr:${x.r.slug}`, s: { ...statistik(iOmrade(x.r)), toppRes: null, reservat: 0 }, p: { namn: x.r.namn, i: `i ${x.r.namn}`, kind: "omr" } })),
];
const anv = new Map();
const VAL = new Map();
for (const sida of SIDOR) {
  const kand = Object.entries(TYPER).map(([typ, t]) => ({ typ, t, poang: t.poang(sida.s, sida.p) })).filter((x) => x.poang > 0.12).sort((a, b) => b.poang - a.poang);
  const valda = [];
  for (const { typ, t } of kand) {
    if (valda.length >= 3) break;
    // Välj den formulering som använts minst hittills (först i listan vid lika).
    const ordning = t.v.map((f, i) => ({ f, i, n: anv.get(`${typ}:${i}:${f(sida.s, sida.p).includes("högre") || f(sida.s, sida.p).includes("över") ? 1 : 0}`) ?? 0 })).sort((a, b) => a.n - b.n || a.i - b.i);
    const bast = ordning.find((x) => x.n < MAX_PER_MALL);
    if (!bast) continue;
    const text = bast.f(sida.s, sida.p);
    anv.set(`${typ}:${bast.i}:${text.includes("högre") || text.includes("över") ? 1 : 0}`, bast.n + 1);
    valda.push({ typ, text });
  }
  VAL.set(sida.nyckel, valda);
}
/** Utvalda meningar för en sida: [{typ, text}]. */
export const framhav = (nyckel) => VAL.get(nyckel) ?? [];
