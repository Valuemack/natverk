// Underlaget till länstexterna (src/lantext.js): de uppgifter om ett län som texterna citerar, räknade ur samma
// data som resten av sajten (TLV:s kommunpriser december 2024, Folktandvårdens prislistor och klinikregistret).
// Texterna skrivs för hand per län, men varje siffra i dem hämtas härifrån – så att samma uppgift aldrig visas
// olika på två sidor.
import { LAN, RIKS, RANG, RANG_INDEX, KOMMUNATGARDER, kommunPris, ref, median } from "./priser.js";
import { jamfor, ordnaAvsnitt } from "@natverk/core/stickerut.js";
import { FTV_LAN, klinikerILan, harTider, oppenSent, oppenHelg } from "./kliniker.js";
import { REGIONER } from "./regioner.js";
import { betala } from "./rakna.js";
import GRANSER from "../data/kommungranser.json";

// Antal kommuner per län enligt SCB:s kommungränser (länskoden är de två första siffrorna i kommunkoden).
const LANSKOD = { Stockholm: "01", Uppsala: "03", "Södermanland": "04", "Östergötland": "05", "Jönköping": "06", Kronoberg: "07", Kalmar: "08", Gotland: "09", Blekinge: "10", "Skåne": "12", Halland: "13", "Västra Götaland": "14", "Värmland": "17", "Örebro": "18", "Västmanland": "19", Dalarna: "20", "Gävleborg": "21", "Västernorrland": "22", "Jämtland": "23", "Västerbotten": "24", Norrbotten: "25" };
/** Hur många kommuner länet har (SCB), oberoende av hur många som har TLV-priser. */
export const kommunerILanet = (kort) => GRANSER.kommuner.filter((k) => k.kod.slice(0, 2) === LANSKOD[kort]).length;

const VARDAG = ["mon", "tue", "wed", "thu", "fri"];
const minut = (s) => { const [h, m] = String(s).split(":").map(Number); return h * 60 + (m || 0); };
const klock = (s) => String(s).replace(/^0/, "").replace(/:00$/, "");

/** Allt som länstexten för länet l får använda. */
export function lanUnderlag(l) {
  const kort = l.kort;
  const kp = l.kommuner.map((k) => kommunPris(k.namn)).filter(Boolean);
  const ks = klinikerILan(kort);
  const tider = ks.filter(harTider);
  const ftv = FTV_LAN[kort]?.priser ?? null;

  // Kommunerna: medianpris, lägsta och högsta mottagningspris per åtgärd, plats i landet.
  const kommun = (namn) => kp.find((k) => k.namn === namn);
  const atg = (namn, nr) => kommun(namn)?.atgarder[nr] ?? null;
  // Plats i landet räknas med lika värden: plats = 1 + antalet kommuner med strikt lägre värde (delad plats vid lika).
  const mv = (nr, namn) => RANG[nr].find((k) => k.namn === namn)?.atgarder[nr]?.median ?? null;
  const platsI = (nr, namn) => { const v = mv(nr, namn); return v == null ? 0 : RANG[nr].filter((k) => k.atgarder[nr].median < v).length + 1; };
  /** Andra kommuner i landet med exakt samma medianpris för åtgärden. */
  const likaI = (nr, namn) => { const v = mv(nr, namn); return v == null ? [] : RANG[nr].filter((k) => k.namn !== namn && k.atgarder[nr].median === v).map((k) => k.namn); };
  const ordnade = (nr) => kp.filter((k) => k.atgarder[nr]?.median).sort((a, b) => a.atgarder[nr].median - b.atgarder[nr].median);
  const billigast = (nr) => ordnade(nr)[0];
  const dyrast = (nr) => ordnade(nr).at(-1);
  const index = kp.filter((k) => k.index != null).sort((a, b) => a.index - b.index);
  const platsIndex = (namn) => { const v = RANG_INDEX.find((k) => k.namn === namn)?.index; return v == null ? 0 : RANG_INDEX.filter((k) => k.index < v).length + 1; };
  /** Största skillnaden mellan billigaste och dyraste mottagning inom en kommun i länet. */
  const inomSpann = (nr) => kp.filter((k) => k.atgarder[nr]?.hogst && k.atgarder[nr]?.lagst)
    .map((k) => ({ namn: k.namn, lagst: k.atgarder[nr].lagst, hogst: k.atgarder[nr].hogst, skillnad: k.atgarder[nr].hogst - k.atgarder[nr].lagst }))
    .sort((a, b) => b.skillnad - a.skillnad)[0] ?? null;
  const underRiket = (nr) => ordnade(nr).filter((k) => k.atgarder[nr].median < RIKS[nr]).length;

  // Folktandvårdens lista: pris, referenspris, regionernas median och plats (1 = billigast).
  const region = (nr) => {
    const alla = REGIONER.filter((r) => r.priser[nr]).map((r) => r.priser[nr]);
    const egen = ftv?.[nr] ?? null;
    return { pris: egen, ref: ref(nr)?.allman ?? null, median: alla.length ? median(alla) : null, antal: alla.length,
      plats: egen ? alla.filter((p) => p < egen).length + 1 : null };
  };
  const overRef = ftv ? Object.entries(ftv).filter(([nr]) => ref(nr)?.allman).map(([nr, p]) => ({ nr, pris: p, ref: ref(nr).allman, procent: Math.round((p / ref(nr).allman - 1) * 100) })) : [];

  // Mottagningarna: antal, Folktandvården, kedjor, kvälls- och helgöppet, tidigaste och senaste vardagstid.
  const perKommun = {};
  for (const k of ks) perKommun[k.kommun] = (perKommun[k.kommun] ?? 0) + 1;
  const kedjor = {};
  for (const k of ks) if (k.kedja && !k.ftv) kedjor[k.kedja] = (kedjor[k.kedja] ?? 0) + 1;
  let tidigast = null, senast = null;
  for (const k of tider) for (const d of VARDAG) {
    const v = k.oppettider[d];
    if (!v || v === "stängt") continue;
    for (const p of v.split(/,\s*/)) {
      const [a, b] = p.split("-");
      // Tider före 06 eller efter 23 är fel i källan och räknas inte.
      if (!a || !b || minut(a) < 6 * 60 || minut(b) > 23 * 60) continue;
      if (!tidigast || minut(a) < minut(tidigast.tid)) tidigast = { tid: klock(a), namn: k.namn, kommun: k.kommun };
      if (!senast || minut(b) > minut(senast.tid)) senast = { tid: klock(b), namn: k.namn, kommun: k.kommun, dagar: [d] };
      else if (senast.namn === k.namn && klock(b) === senast.tid && !senast.dagar.includes(d)) senast.dagar.push(d);
    }
  }

  // Egenkostnad: 40-åring och 70-åring (särskild ersättning där den kan gälla), periodens första behandling.
  const egen = (nr, pris, alder = 40) => betala({ koder: [nr], alder, pris: { [nr]: pris }, ste: alder >= 67 ? "alla" : "ingen", ...(alder >= 67 ? { bidrag: 0 } : {}) });
  const paket = kp.filter((k) => k.atgarder["503"]?.median && k.atgarder["800"]?.median).map((k) => {
    const pris = { "503": k.atgarder["503"].median, "800": k.atgarder["800"].median };
    return { namn: k.namn, summa: pris["503"] + pris["800"], egen: betala({ koder: ["503", "800"], alder: 40, pris, ste: "ingen" }) };
  }).sort((a, b) => a.egen - b.egen);

  return {
    kort, namn: l.namn, antalKommuner: l.kommuner.length,
    lansmedian: (nr) => l.median[nr], riks: (nr) => RIKS[nr],
    kommun, atg, platsI, likaI, likaIndex: (namn) => { const v = RANG_INDEX.find((k) => k.namn === namn)?.index; return RANG_INDEX.filter((k) => k.namn !== namn && k.index === v).map((k) => k.namn); }, ordnade, billigast, dyrast, index, platsIndex, inomSpann, underRiket,
    antalKommunerLandet: (nr) => RANG[nr].length, antalIndex: RANG_INDEX.length,
    ftv: !!ftv, ftvGaller: FTV_LAN[kort]?.galler_fran ?? null, region, overRef,
    mott: ks.length, ftvMott: ks.filter((k) => k.ftv).length, privataMott: ks.filter((k) => !k.ftv).length,
    medTider: tider.length, sent: tider.filter(oppenSent).length, lordag: ks.filter((k) => oppenHelg(k, "sat")).length,
    sondag: ks.filter((k) => oppenHelg(k, "sun")).length, perKommun, kedjor, tidigast, senast,
    specialist: ks.filter((k) => k.typ === "specialisttandvård").length, akut: ks.filter((k) => k.typ === "akuttandvård").length,
    egen, paket, ref: (nr) => ref(nr),
  };
}

// ---- Avsnittsordning på länssidan (SIDSTANDARD 3: ordna avsnitten efter vad som sticker ut) ----------------
// Varje flyttbart avsnitt får en vikt ur jamfor(): hur mycket länets värde avviker från de andra länens.

const LANSIDOR = LAN.filter((x) => x.href);
const matt = {
  // Prisindexets spännvidd mellan länets kommuner.
  oversikt: (f) => (f.index.length > 1 ? f.index.at(-1).index - f.index[0].index : null),
  // Folktandvårdens påslag över referenspriset (median i procent).
  folktandvarden: (f) => (f.overRef.length ? median(f.overRef.map((x) => x.procent)) : null),
  // Folktandvårdens placering bland regionerna: snittplats för de vanliga åtgärderna.
  regioner: (f) => { const v = ["101", "705", "503", "800"].map((nr) => f.region(nr).plats).filter(Boolean); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; },
  // Andel mottagningar med kvällsöppet.
  kliniker: (f) => (f.medTider >= 10 ? f.sent / f.medTider : null),
  // Skillnaden i egenkostnad för rotfyllning + krona mellan länets billigaste och dyraste kommun.
  paket: (f) => (f.paket.length > 2 ? f.paket.at(-1).egen - f.paket[0].egen : null),
};
let ALLA = null;
const alla = () => (ALLA ??= LANSIDOR.map((x) => lanUnderlag(x)));

/** Länssidans flyttbara avsnitt i ordning efter hur mycket de sticker ut (starkast först). */
export function lanAvsnitt(l) {
  const f = alla().find((x) => x.kort === l.kort) ?? lanUnderlag(l);
  const vikter = {};
  for (const [id, m] of Object.entries(matt)) {
    const v = m(f);
    if (v == null) continue;
    vikter[id] = jamfor(v, { riket: alla().map(m).filter((x) => x != null) }).vikt;
  }
  return ordnaAvsnitt(Object.keys(matt), vikter);
}
