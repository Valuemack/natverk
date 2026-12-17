import { kommunBenamning } from "./kommunnamn.js";
// Titel, metabeskrivning, H1 och svaret högst upp för kommun-, enhets- och länssidorna (ombyggnaden 2026-12-17).
//
// Sidorna har nu egna mallar i stället för core:s katalogmallar, men titlarna, beskrivningarna, H1 och svaret högst upp
// räknas fram exakt som förut (samma funktioner i src/rost.js och core). Skyddade sidor (src/data/skyddade.json) får
// därmed samma titel, H1 och meta som innan ombyggnaden, och sökord med visningar ligger kvar i titlarna. Bara
// datarättelser (till exempel ett bibliotek som var en dubblett i KB) kan ändra dem.
import { rost, valjTitel60 } from "@natverk/core/rost.js";
import { besk } from "@natverk/core/seo.js";
import { harOppettider, oppetHelg, sentOppet, grannkommuner, rakna, kommunTathet, veckoSammanfattning, adressRad,
  titelNamn as kortTitelNamn, narmaste, invanarePer, FOLK_SVERIGE, FOLKMANGD_AR, talText } from "@natverk/core/katalog.js";
import { helgTider } from "@natverk/core/helgtider.js";
import { SITE, KAT, ORD, TITEL_ORD, UPPDATERAD } from "../site.js";

const R = rost(SITE, ORD);
const PLUR = "Bibliotek";

export function kommunHuvud(k) {
  const lan = KAT.lan.find((l) => l.slug === k.lanSlug);
  const n = k.enheter.length;
  const medTider = k.enheter.filter(harOppettider);
  const visaTider = medTider.length >= Math.max(1, n * 0.5);
  const c = {
    k, n, lan, ord: ORD, visaTider,
    sondag: k.enheter.filter((e) => oppetHelg(e, "sun") === true), lordag: k.enheter.filter((e) => oppetHelg(e, "sat") === true),
    kvall: k.enheter.filter(sentOppet), kedjor: rakna(k.enheter, (e) => e.kedja).filter(([, x]) => x > 0),
    orter: rakna(k.enheter, (e) => e.ort), grannar: grannkommuner(k, KAT.kommuner, 6), t: kommunTathet(KAT, k, ORD), titelOrd: TITEL_ORD,
  };
  return {
    lan,
    titel: valjTitel60([...R.kommunTitel(c), `${PLUR} i ${k.namn}`]),
    beskrivning: besk(`${n === 1 ? "Det enda biblioteket" : `Alla ${n} bibliotek`} i ${k.namn}${lan ? `, ${lan.namn}` : ""}.`, ...R.kommunBesk(c)),
    h1: `${PLUR} i ${k.namn}`,
    svar: R.kommunSvar(c),
    smulor: [{ namn: "Start", href: "/" }, ...(lan && lan.href !== k.href ? [{ namn: lan.kortnamn, href: lan.href }] : []), { namn: k.namn, href: k.href }],
  };
}

export function enhetHuvud(e) {
  const kommun = KAT.kommuner.find((k) => k.slug === e.kommunSlug);
  const lan = KAT.lan.find((l) => l.slug === kommun.lanSlug);
  const vs = veckoSammanfattning(e.oppettider);
  const plats = e.ort ?? e.kommun;
  const harOrt = plats && e.namn.toLowerCase().includes(plats.toLowerCase());
  const slutTitel = vs ? `${TITEL_ORD.replace(" och ", ", ")} och adress` : "adress och telefon";
  const titelNamn = e.titelNamn ?? kortTitelNamn(e.namn);
  const tc = { e, titelNamn, plats, harOrt, vs, skilj: e.skilj, slutTitel, titelOrd: TITEL_ORD };
  const standard = e.skilj ? [`${titelNamn}, ${e.skilj}${harOrt ? "" : `, ${plats}`}`, `${titelNamn}, ${e.skilj}`] : [`${titelNamn}${harOrt ? "" : `, ${plats}`}`, titelNamn];
  const htRa = UPPDATERAD ? helgTider(e, UPPDATERAD) : null;
  const ht = htRa?.harData ? htRa : null;
  const grund = `${e.namn}${e.gatuadress ? ` på ${e.gatuadress}` : ""}${plats && !harOrt ? ` i ${plats}` : ""}${e.kommun && plats && plats !== e.kommun ? ` (${kommunBenamning(e.kommun)})` : ""}${lan ? `, ${lan.namn}` : ""}.`;
  return {
    kommun, lan, vs, ht,
    titel: valjTitel60([...R.enhetTitel(tc), ...standard]),
    beskrivning: besk(grund, ...R.enhetBesk({ ...tc, lan, kommun, ht, nara: narmaste(e, KAT.enheter, 5) })),
    h1: e.namn,
    svar: R.enhetSvar({ ...tc, kommun, lan, adress: adressRad(e) }),
    smulor: [{ namn: "Start", href: "/" }, ...(lan && lan.href !== kommun.href ? [{ namn: lan.kortnamn, href: lan.href }] : []), { namn: kommun.namn, href: kommun.href }, { namn: e.namn, href: e.href }],
  };
}

export function lanHuvud(l) {
  const storst = [...l.kommuner].sort((a, b) => b.enheter.length - a.enheter.length);
  const allaN = KAT.kommuner.reduce((s, x) => s + x.enheter.length, 0);
  const perLan = invanarePer(l.folk, l.antal), perRiket = invanarePer(FOLK_SVERIGE, allaN);
  const c = { l, ord: ORD, storst, perLan, perRiket, talText, ar: FOLKMANGD_AR };
  return {
    storst, perLan, perRiket,
    titel: valjTitel60([...R.lanTitel(c), `${PLUR} i ${l.namn}`, `${PLUR} i ${l.kortnamn}`]),
    beskrivning: besk(`${l.antal} ${l.antal === 1 ? ORD.sing : ORD.plur} i ${l.namn}, ${l.kommuner.length === 1 ? "en kommun" : `${l.kommuner.length} kommuner`}.`, ...(l.kommuner.length === 1 ? ["Länet i KB:s statistik jämfört med riket.", "Källa: Kungliga biblioteket."] : R.lanBesk(c))),
    h1: `${PLUR} i ${l.namn}`,
    svar: R.lanSvar(c),
    smulor: [{ namn: "Start", href: "/" }, { namn: l.kortnamn, href: l.href }],
  };
}
