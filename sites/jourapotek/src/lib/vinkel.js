// Kommunsidornas vinkel (2026-12-11, granskning omgång 1): vad som sticker ut i kommunen mot länet och riket, med
// jamfor/typTak/ordnaAvsnitt ur @natverk/core/stickerut.js.
//
// 1. Nio mått per kommun (sista stängning vardag, första öppning, lördag, söndag, timmar med något apotek öppet,
//    invånare per apotek, timmar per apotek, andel kvällsöppna, lunchstängda apotek) jämförs med kommunerna i länet och
//    i hela landet. Varje mått har egna meningar per riktning (högt/lågt) och nivå (län/riket), så att samma mening
//    bara kan stå på de sidor där just den iakttagelsen är starkast.
// 2. typTak: en meningstyp står på högst 11 sidor, det vill säga under 3 % av sajtens 379 sidor (gränsen för
//    mallmeningar i scripts/seo/sidsparr.mjs). Varje sida får högst tre meningar, högst en per mått.
// 3. Vikterna styr också i vilken ordning sidans avsnitt kommer (ordnaAvsnitt) och vilken rubrik stycket får.
// Gäller bara kommunsidor med fördjupning som inte är frysta (testsidorna i seo-test.json är orörda).
import { jamfor, typTak, ordnaAvsnitt } from "@natverk/core/stickerut.js";
import { FOLKMANGD } from "@natverk/core/folkmangd.js";
import { KOMMUNER, VARDAGAR, senastVardag, tidigastVardag, oppetDag, klSlut, kl, lista } from "../site.js";
import { harDjup, nyckeltalFor, timText, timmarVecka } from "./kommundjup.js";
import { fryst } from "./frys.js";
import { TEST_KOMMUNER } from "./vag1.js";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const SIDOR_PA_SAJTEN = 379; // indexerbara sidor 2026-12-11 (sidsparr.mjs)
const TAK = Math.floor(SIDOR_PA_SAJTEN * 0.03); // 11 sidor per meningstyp
const tal = (n) => Math.round(n).toLocaleString("sv-SE");
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null; };

const harLunch = (a) => { const d = VARDAGAR.filter((x) => a.iv[x]?.length); return d.length > 0 && d.every((x) => a.iv[x].length === 2); };

/** Måtten per kommun. null = måttet saknas (inga tider, eller för få apotek för en andel). */
function matt(k) {
  const ap = k.medTider, n = nyckeltalFor(k);
  if (!ap.length || !n) return null;
  const folk = FOLKMANGD[k.namn] ?? null;
  const lorSen = Math.max(0, ...ap.map((a) => a.stanger.sat ?? 0));
  const sonSen = Math.max(0, ...ap.map((a) => a.stanger.sun ?? 0));
  const tidig = Math.min(...ap.map(tidigastVardag));
  return {
    sent: Math.max(...ap.map(senastVardag)),
    tidig: Number.isFinite(tidig) ? tidig : null,
    lor: lorSen,
    son: sonSen,
    tack: n.tackning / 60,
    inv: folk ? folk / k.apotek.length : null,
    tim: ap.length >= 2 ? median(ap.map(timmarVecka)) : null,
    k20: ap.length >= 3 ? ap.filter((a) => senastVardag(a) >= 20 * 60).length / ap.length : null,
    lunch: ap.filter(harLunch),
  };
}
const MATT = new Map(KOMMUNER.map((k) => [k, matt(k)]).filter(([, m]) => m));
const varden = (urval, nyckel) => urval.map((k) => MATT.get(k)?.[nyckel]).filter((x) => typeof x === "number");
const LAN_K = new Map();
for (const k of MATT.keys()) { const l = LAN_K.get(k.lan) ?? []; l.push(k); LAN_K.set(k.lan, l); }
const ALLA = [...MATT.keys()];
const RIKET_LUNCH = ALLA.filter((k) => MATT.get(k).lunch.length > 0).length / ALLA.length;

// Meningar per mått, riktning och nivå. x = kommunens värde (text), m = medianen på nivån (text), lan = länets namn.
// "hog" betyder alltid det som är bättre för den som söker apotek (senare, tidigare morgon, fler timmar, tätare).
const T = {
  sent: {
    hog: {
      lan: (o) => `Kvällarna räcker längre här än i resten av ${o.lan}: sista apoteket i ${o.namn} stänger ${o.x} på vardagar, mot ${o.m} i mittenkommunen i länet.`,
      riket: (o) => `${o.namn} hör till de kommuner i landet där apoteken håller öppet längst på kvällen. Det sista stänger ${o.x}, medan hälften av Sveriges kommuner har stängt ${o.m}.`,
    },
    lag: {
      lan: (o) => `Kvällsöppet är tunt i ${o.namn}. Redan ${o.x} stänger det sista apoteket på vardagar, tidigare än i de flesta kommuner i ${o.lan}, där mittenkommunen håller öppet till ${o.m}.`,
      riket: (o) => `Jämfört med landet stänger apoteken i ${o.namn} tidigt: efter ${o.x} finns inget öppet på vardagar, medan mittenkommunen i Sverige har öppet till ${o.m}.`,
    },
  },
  tidig: {
    hog: {
      lan: (o) => `Morgonen börjar tidigt i ${o.namn}. Första apoteket öppnar ${o.x} på vardagar, före mittenkommunen i ${o.lan}, där det första öppnar ${o.m}.`,
      riket: (o) => `Få kommuner i landet har ett apotek som öppnar så tidigt som ${o.namn}, där första dörren låses upp ${o.x} på vardagar. I mittenkommunen öppnar det första ${o.m}.`,
    },
    lag: {
      lan: (o) => `Den som behöver apotek på morgonen får vänta i ${o.namn}: inget öppnar före ${o.x} på vardagar, senare än mittenkommunen i ${o.lan} (${o.m}).`,
      riket: (o) => `Morgnarna är sena i ${o.namn} jämfört med landet. Första apoteket öppnar ${o.x} på vardagar, och i hälften av Sveriges kommuner har något apotek öppnat redan ${o.m}.`,
    },
  },
  lor: {
    hog: {
      lan: (o) => `Lördagar sticker ut: ett apotek i ${o.namn} har öppet till ${o.x}, senare än i de flesta kommuner i ${o.lan}, där mittenkommunen stänger sitt sista lördagsöppna ${o.m}.`,
      riket: (o) => `På lördagar hör ${o.namn} till landets mest generösa kommuner, med apotek öppet till ${o.x}. I hälften av kommunerna stänger det sista lördagsöppna ${o.m}.`,
    },
    lag: {
      lan: (o) => (o.v === 0 ? `Inget apotek i ${o.namn} har lördagsöppet, fast minst hälften av kommunerna i ${o.lan} har det. Mittenkommunen i länet har öppet till ${o.m} på lördagar.` : `Lördagarna är korta i ${o.namn}: sista apoteket stänger ${o.x}, tidigare än mittenkommunen i ${o.lan}, som har öppet till ${o.m}.`),
      riket: (o) => (o.v === 0 ? `Lördagsstängt gäller för alla apotek i ${o.namn}. I hälften av landets kommuner finns ett apotek öppet till ${o.m} eller längre på lördagar.` : `På lördagar stänger apoteken i ${o.namn} redan ${o.x}, medan hälften av landets kommuner har lördagsöppet till ${o.m} eller längre.`),
    },
  },
  son: {
    hog: {
      lan: (o) => `Söndagar är en styrka i ${o.namn}: ett apotek har öppet till ${o.x}, senare än mittenkommunen i ${o.lan}, där söndagen slutar ${o.m}.`,
      riket: (o) => `Få kommuner i landet har så sena söndagar som ${o.namn}, där ett apotek håller öppet till ${o.x}. I hälften av Sveriges kommuner är det sista söndagsöppna stängt ${o.m}.`,
    },
    lag: {
      lan: (o) => (o.v === 0 ? `Söndag är den svåra dagen i ${o.namn}: inget apotek har öppet, fast minst hälften av kommunerna i ${o.lan} har något söndagsöppet.` : `På söndagar stänger det sista apoteket i ${o.namn} redan ${o.x}, tidigare än mittenkommunen i ${o.lan} (${o.m}).`),
      riket: (o) => (o.v === 0 ? `I ${o.namn} är alla apotek stängda på söndagar, medan minst hälften av landets kommuner har något söndagsöppet apotek.` : `Söndagsöppet finns men är kort i ${o.namn}, till ${o.x}. Mittenkommunen i landet har ett apotek öppet till ${o.m} på söndagar.`),
    },
  },
  tack: {
    hog: {
      lan: (o) => `Räknat över hela veckan har ${o.namn} något apotek öppet ${o.x} av veckans 168 timmar, fler än mittenkommunen i ${o.lan} med ${o.m}.`,
      riket: (o) => `Få kommuner i Sverige har apotek öppet så stor del av veckan som ${o.namn}: ${o.x} timmar med minst ett öppet apotek, mot ${o.m} i mittenkommunen.`,
    },
    lag: {
      lan: (o) => `Under en vanlig vecka har något apotek i ${o.namn} öppet bara ${o.x} timmar, färre än mittenkommunen i ${o.lan} som har ${o.m}.`,
      riket: (o) => `Veckans apotekstid är kort i ${o.namn}: ${o.x} timmar med något apotek öppet, mot ${o.m} timmar i landets mittenkommun.`,
    },
  },
  inv: {
    hog: {
      lan: (o) => `Det går ett apotek på ${o.x} invånare i ${o.namn}, tätare än i ${o.lan}, där mittenkommunen har ett på ${o.m}.`,
      riket: (o) => `Med ett apotek på ${o.x} invånare har ${o.namn} tätt mellan apoteken jämfört med landet, där mittenkommunen har ett på ${o.m}.`,
    },
    lag: {
      lan: (o) => `Trycket på apoteken är stort i ${o.namn}: varje apotek delas av ${o.x} invånare, mot ${o.m} i mittenkommunen i ${o.lan}.`,
      riket: (o) => `Få kommuner har så många invånare per apotek som ${o.namn}, med ${o.x}. I landets mittenkommun delar ${o.m} invånare på ett apotek.`,
    },
  },
  tim: {
    hog: {
      lan: (o) => `Apoteken i ${o.namn} har långa öppettider: mittenapoteket har öppet ${o.x} timmar i veckan, mer än i ${o.lan} där kommunernas mittenvärde är ${o.m}.`,
      riket: (o) => `Ett typiskt apotek i ${o.namn} har öppet ${o.x} timmar i veckan, bland de längsta veckorna i landet, där mittenkommunen ligger på ${o.m}.`,
    },
    lag: {
      lan: (o) => `Apoteken i ${o.namn} har korta veckor, ${o.x} timmar för mittenapoteket, mot ${o.m} timmar i mittenkommunen i ${o.lan}.`,
      riket: (o) => `Öppettiderna per apotek är snålare i ${o.namn} än i landet: ${o.x} timmar i veckan för mittenapoteket, mot ${o.m} i landets mittenkommun.`,
    },
  },
  k20: {
    hog: {
      lan: (o) => `Kvällsöppet är regel snarare än undantag här: ${o.x} av apoteken i ${o.namn} har öppet till 20 eller senare på vardagar, mot ${o.m} i mittenkommunen i ${o.lan}.`,
      riket: (o) => `Andelen kvällsöppna apotek är hög i ${o.namn}, ${o.x} har öppet till 20 eller senare. I landets mittenkommun är andelen ${o.m}.`,
    },
    lag: {
      lan: (o) => (o.v === 0 ? `Inget apotek i ${o.namn} har öppet till 20 på vardagar, medan mittenkommunen i ${o.lan} har ${o.m} kvällsöppna.` : `Av apoteken i ${o.namn} har ${o.x} öppet till 20 eller senare på vardagar, en lägre andel än i mittenkommunen i ${o.lan} (${o.m}).`),
      riket: (o) => (o.v === 0 ? `Inget av apoteken i ${o.namn} har öppet till 20 på vardagar. I landets mittenkommun har ${o.m} av apoteken det.` : `Få apotek i ${o.namn} håller kvällsöppet: andelen med öppet till 20 eller senare är ${o.x}, mot ${o.m} i landets mittenkommun.`),
    },
  },
};
// Variant B för varje mått: placeringen i länet eller andelen av landets kommuner, med samma siffror. Ger fler
// meningstyper, så att fler sidor ryms under taket utan att samma mening upprepas.
const FRAS = {
  sent: ["sista stängning på vardagar", (o) => `kl. ${o.x}`],
  tidig: ["första öppning på vardagar", (o) => `kl. ${o.x}`],
  lor: ["sista stängning på lördagar", (o) => (o.v ? `kl. ${o.x}` : "lördagsstängt")],
  son: ["sista stängning på söndagar", (o) => (o.v ? `kl. ${o.x}` : "söndagsstängt")],
  tack: ["timmar i veckan med något apotek öppet", (o) => `${o.x} timmar`],
  inv: ["invånare per apotek", (o) => `${o.x} invånare per apotek`],
  tim: ["öppettimmar per apotek och vecka", (o) => `${o.x} timmar för mittenapoteket`],
  k20: ["andel apotek öppna till 20", (o) => `${o.x}`],
};
const B = {
  hog: {
    lan: (o, f, x) => `Bland ${o.av} kommuner i ${o.lan} kommer ${o.namn} på plats ${o.rang} räknat på ${f} (${x}).`,
    riket: (o, f, x) => `${o.pct} procent av Sveriges kommuner ligger efter ${o.namn} räknat på ${f}, där kommunen har ${x}.`,
  },
  lag: {
    lan: (o, f, x) => `Räknat på ${f} hamnar ${o.namn} på plats ${o.rang} av ${o.av} kommuner i ${o.lan}, med ${x}.`,
    riket: (o, f, x) => `Räknat på ${f} ligger ${o.namn} efter ${o.pct} procent av landets kommuner, med ${x}.`,
  },
};
const FORMAT = {
  sent: (v) => klSlut(v), tidig: (v) => kl(v), lor: (v) => klSlut(v), son: (v) => klSlut(v),
  tack: (v) => timText(v), inv: (v) => tal(v), tim: (v) => timText(v), k20: (v) => `${Math.round(v * 100)} procent`,
};
// Lägre värde är bättre för den som söker: tidig öppning och invånare per apotek. jamfor räknar "hog" som högt värde,
// så de jämförs med omvänt tecken.
const OMVAND = new Set(["tidig", "inv"]);
export const RUBRIK = {
  sent: "Kvällarna i", tidig: "Morgnarna i", lor: "Lördagarna i", son: "Söndagarna i", tack: "Veckans timmar i",
  inv: "Apotekstätheten i", tim: "Öppettiderna i", k20: "Kvällsöppet i", lunch: "Lunchstängt i",
};

/** Alla kandidatmeningar för en kommun: { typ, matt, vikt, text }. */
function kandidater(k) {
  const m = MATT.get(k); if (!m) return [];
  const ut = [];
  const lanK = LAN_K.get(k.lan) ?? [];
  for (const nyckel of Object.keys(T)) {
    const v = m[nyckel]; if (typeof v !== "number") continue;
    const sign = OMVAND.has(nyckel) ? -1 : 1;
    const lanV = varden(lanK, nyckel), riketV = varden(ALLA, nyckel);
    const ref = { riket: riketV.map((x) => sign * x) };
    if (lanV.length >= 4) ref.lan = lanV.map((x) => sign * x);
    const j = jamfor(sign * v, ref);
    for (const niva of ["lan", "riket"]) {
      const r = j.nivaer[niva]; if (!r || r.riktning === "normal" || r.delad && r.n < 6) continue;
      // Lågt läge när medianen själv är 0 (t.ex. söndag i ett län där de flesta har stängt) säger ingenting.
      const med = median(niva === "lan" ? lanV : riketV);
      if (r.riktning === "lag" && !OMVAND.has(nyckel) && !med) continue;
      if (r.riktning === "hog" && !OMVAND.has(nyckel) && !v) continue;
      const o = { namn: k.namn, lan: k.lan, v, x: FORMAT[nyckel](v), m: FORMAT[nyckel](med) };
      ut.push({ typ: `${nyckel}:${r.riktning}:${niva}`, matt: nyckel, vikt: r.styrka, text: T[nyckel][r.riktning][niva](o) });
      // Variant B: placering (1 = bäst för den som söker) och andel kommuner som ligger efter/före.
      const ref = (niva === "lan" ? lanV : riketV).map((x) => sign * x), eget = sign * v;
      const battre = ref.filter((x) => x > eget).length, samre = ref.filter((x) => x < eget).length;
      const pctB = Math.round((100 * (r.riktning === "hog" ? samre : battre)) / ref.length);
      if (pctB >= 1 && pctB <= 99) {
        const ob = { ...o, rang: battre + 1, av: ref.length, pct: pctB };
        ut.push({ typ: `${nyckel}:${r.riktning}:${niva}:b`, matt: nyckel, vikt: r.styrka * 0.98, text: B[r.riktning][niva](ob, FRAS[nyckel][0], FRAS[nyckel][1](o)) });
      }
    }
  }
  // Lunchstängning: ovanligt (en minoritet av kommunerna), därför bara som hög vikt där det gäller flera eller det enda.
  if (m.lunch.length && RIKET_LUNCH < 0.5) {
    const alla = m.lunch.length === k.medTider.length;
    ut.push({
      typ: alla ? "lunch:alla" : "lunch:nagra", matt: "lunch", vikt: (1 - RIKET_LUNCH) * (alla ? 1.1 : 0.7),
      text: alla
        ? `Mitt på dagen är det stängt överallt i ${k.namn}: ${m.lunch.length === 1 ? "kommunens apotek har" : "alla apotek har"} lunchstängt på vardagar, något som bara finns i ${Math.round(RIKET_LUNCH * 100)} procent av landets kommuner.`
        : `Räkna med lunchuppehåll på ${lista(m.lunch.map((a) => a.namn))}, som stänger mitt på dagen på vardagar. Apotek med lunchstängt finns bara i ${Math.round(RIKET_LUNCH * 100)} procent av landets kommuner.`,
    });
  }
  return ut;
}

export const harVinkel = (k) => harDjup(k) && !fryst(`/${k.slug}/`) && MATT.has(k);
const SIDOR = KOMMUNER.filter(harVinkel);
const KAND = new Map(SIDOR.map((k) => [k, kandidater(k)]));
// Taket fördelas girigt över hela sajten: starkaste iakttagelsen först, så länge meningstypen står på färre än TAK sidor
// (samma regel som typTak i stickerut.js), sidan har färre än tre meningar och inte redan har en om samma mått.
// typTak väljer de starkaste sidorna per typ var för sig; här konkurrerar variant A och B om samma mått, och då skulle
// typTak lägga båda på samma sidor och lämna andra sidor utan text.
// Sidor får bara växa (2026-12-11, frysningen släppt): sidorna som redan hade vinkel live fördelas först, i samma
// ordning som förut, så att deras meningar står kvar. Test- och kontrollsidorna ur seo-test.json (frysta fram till
// 2026-12-11) får det som blir över under taket.
const stf = resolve(process.cwd(), "seo-test.json");
const GRUPPSIDOR = new Set((existsSync(stf) ? JSON.parse(readFileSync(stf, "utf8")) : [])
  .flatMap((g) => [...(g.test ?? []), ...(g.kontroll ?? [])]).map((u) => u.replace(/^https?:\/\/[^/]+/, "")));
// Testkommunerna i våg 1 (egen mall till 2026-12-11) kommer sist, efter kontrollsidorna som har vinkeln live sedan 2026-12-11.
const sen = (k) => (TEST_KOMMUNER.has(k.slug) ? 2 : GRUPPSIDOR.has(`/${k.slug}/`) ? 1 : 0);
const VALDA = (() => {
  const alla = [...KAND].flatMap(([k, xs]) => xs.map((x) => ({ k, ...x })))
    .sort((p, q) => sen(p.k) - sen(q.k) || q.vikt - p.vikt || (p.k.slug < q.k.slug ? -1 : p.k.slug > q.k.slug ? 1 : 0) || (p.typ < q.typ ? -1 : 1));
  const perTyp = new Map(), perSida = new Map();
  for (const x of alla) {
    const sida = perSida.get(x.k) ?? [];
    if (sida.length >= 3 || sida.some((y) => y.matt === x.matt) || (perTyp.get(x.typ) ?? 0) >= TAK) continue;
    sida.push(x); perSida.set(x.k, sida); perTyp.set(x.typ, (perTyp.get(x.typ) ?? 0) + 1);
  }
  return perSida;
})();
// Kontroll för typTak-regeln: ingen typ över taket.
typTak(SIDOR, (k) => VALDA.get(k) ?? [], { andel: 0, min: TAK, nyckel: (k) => k.slug });

/** Sidans valda meningar (högst tre, högst en per mått), starkast först. */
export function vinkel(k) {
  if (!harVinkel(k)) return { meningar: [], vikter: {}, rubrik: null };
  const valda = VALDA.get(k) ?? [];
  // Vikter för avsnittsordningen: starkaste kandidaten per mått (även de som inte fick plats under taket).
  const per = {};
  for (const x of KAND.get(k) ?? []) per[x.matt] = Math.max(per[x.matt] ?? 0, x.vikt);
  return { meningar: valda, vikter: per, rubrik: valda[0] ? `${RUBRIK[valda[0].matt]} ${k.namn}` : null };
}

/** Avsnittsordning för kommunsidan: avsnitten med det som sticker ut kommer först. */
export function ordning(k, finns, { forst = [], sist = [] } = {}) {
  const v = vinkel(k).vikter;
  const vikter = {
    sent: (v.sent ?? 0) + (v.k20 ?? 0) / 2,
    son: v.son ?? 0,
    dag: Math.max(v.tidig ?? 0, v.lor ?? 0),
    jamforelse: Math.max(v.inv ?? 0, v.tim ?? 0) * 0.9,
    veckan: (v.tack ?? 0) + (v.lunch ?? 0) / 2,
    apoteken: 0.35,
    helg: 0.3,
    extra: 0.28, // efter stängning (lib/kommunextra.js)
    tatorter: 0.25,
    stangt: 0.2,
    registret: 0.1,
    vard: 0.1,
  };
  return ordnaAvsnitt(finns, vikter, { forst, sist });
}
