// Faktablad per sida: de siffror och jämförelser som sidans löptext får använda. Skribenten skriver texten ur bladet
// (src/content/brevsidor/texter/), och bygget kontrollerar att varje siffra i texten finns i bladet (texter.ts).
// Samma funktioner räknar nyckeltalskorten och diagrammen, så att text, kort och tabeller aldrig visar olika siffror.
import type { Kommun, Lan } from "../../data/types";
import { KOMMUNER, ladorI, sistaVardag, statistik, harSida, lanPerSlug, vidText } from "../brevlada/data";
import { ombudI, rakna, harSida as ombudHarSida } from "../postombud/data";
import { NATVERK_NAMN } from "../postombud/tid";
import { tatorterI } from "../brevlada/tatorter";
import { lokalaFakta } from "../Lokalt";
import { kommunMatt, lanMatt, riketMatt, plats, platsRiket, lanPlats, narmastSenLada, dec1, helTal, pctTal, type Matt } from "./nyckeltal";
import { sistaTid } from "../brevlada/tid";

export type Blad = { path: string; typ: string; namn: string; fakta: Record<string, string>; listor?: Record<string, string[]> };

const km1 = (m: number) => (m < 1000 ? `${helTal(m)} meter` : `${dec1(m / 1000)} km`);

/** "38 % fler än", "ungefär lika många som", "hälften så många som" – samma skala överallt. */
export function jamforText(v: number, ref: number): string {
  if (!ref) return "går inte att jämföra med";
  const r = v / ref;
  if (r >= 2.25) return `${dec1(r)} gånger så många som`;
  if (r >= 1.85) return "ungefär dubbelt så många som";
  if (r >= 1.08) return `${Math.round((r - 1) * 100)} % fler än`;
  if (r > 0.93) return "ungefär lika många som";
  if (r > 0.56 || r <= 0.44) return `${Math.round((1 - r) * 100)} % färre än`;
  return "ungefär hälften så många som";
}
export function enheterText(p: number, ref: number): string {
  const d = Math.round(p - ref);
  if (Math.abs(d) <= 1) return "i nivå med";
  return `${Math.abs(d)} procentenheter ${d > 0 ? "högre än" : "lägre än"}`;
}

function mattFakta(prefix: string, m: Matt): Record<string, string> {
  return {
    [`${prefix}lådor`]: helTal(m.antal),
    [`${prefix}invånare (SCB 2024)`]: helTal(m.invanare),
    [`${prefix}landareal km² (SCB 2024)`]: helTal(m.areal),
    [`${prefix}lådor per 10 000 invånare`]: dec1(m.perInv),
    [`${prefix}invånare per låda`]: helTal(m.invPerLada),
    [`${prefix}lådor per 100 km²`]: dec1(m.perYta),
    [`${prefix}lådor som töms varje vardag`]: helTal(m.dagliga),
    [`${prefix}andel som töms varje vardag`]: pctTal(m.andelDaglig),
    [`${prefix}lådor som töms kl. 16 eller senare`]: helTal(m.sena),
    [`${prefix}andel som töms kl. 16 eller senare`]: pctTal(m.andelSen),
    [`${prefix}andel som töms före kl. 12`]: pctTal(m.andelFore12),
    ...(m.senaste ? { [`${prefix}sista tömning (kl.)`]: m.senaste } : {}),
    ...(m.vanligaste ? { [`${prefix}vanligaste tömningstid (kl.)`]: m.vanligaste } : {}),
    ...(m.grannMedian != null ? { [`${prefix}mittvärde avstånd till närmaste annan låda`]: km1(m.grannMedian) } : {}),
  };
}

function jamforelser(m: Matt, ref: Matt, mot: string): Record<string, string> {
  return {
    [`lådor per invånare jämfört med ${mot}`]: jamforText(m.perInv, ref.perInv),
    [`lådor per km² jämfört med ${mot}`]: jamforText(m.perYta, ref.perYta),
    [`andel dagliga jämfört med ${mot}`]: enheterText(m.andelDaglig, ref.andelDaglig),
    [`andel sena (kl. 16+) jämfört med ${mot}`]: enheterText(m.andelSen, ref.andelSen),
  };
}

const lista = (x: [string, number][]) => x.map(([n, c]) => `${n}: ${helTal(c)}`);

export function kommunBlad(k: Kommun, path: string): Blad {
  const l = ladorI(k.kommunkod);
  const m = kommunMatt(k), L = lanMatt(k.lan), R = riketMatt();
  const s = statistik(l);
  const pInv = plats(k, (x) => x.perInv), pYta = plats(k, (x) => x.perYta), pSen = plats(k, (x) => x.andelSen), pDag = plats(k, (x) => x.andelDaglig);
  const rInv = platsRiket(k, (x) => x.perInv);
  const ns = narmastSenLada(k);
  const perOrt = [...l.reduce((mm, b) => (b.ort ? mm.set(b.ort, (mm.get(b.ort) ?? 0) + 1) : mm), new Map<string, number>())].sort((a, b) => b[1] - a[1]);
  const dagligaPerOrt = [...l.filter((b) => b.daglig).reduce((mm, b) => (b.ort ? mm.set(b.ort, (mm.get(b.ort) ?? 0) + 1) : mm), new Map<string, number>())].sort((a, b) => b[1] - a[1]);
  const orterUtanDaglig = perOrt.filter(([o]) => !dagligaPerOrt.some(([d]) => d === o)).map(([o, n]) => [o, n] as [string, number]);
  const senast = [...l].filter((b) => sistaVardag(b)).sort((a, b) => sistaVardag(b)!.localeCompare(sistaVardag(a)!)).slice(0, 3);
  const o = ombudI(k.kommunkod), r = rakna(o);
  const pn = new Set(l.map((b) => b.postnummer).filter(Boolean)).size;
  const tat = tatorterI(k.kommunkod)?.tatorter.filter((t) => !t.delvis) ?? [];
  const tatUtan = tat.filter((t) => !t.lador).sort((a, b) => b.bef - a.bef).slice(0, 5);
  const lokala = lokalaFakta(k.kommunkod, "brevlada").map((f) => `${f.rubrik} (källa: ${f.kalla.namn}, ${f.kalla.datum})`);
  const fakta: Record<string, string> = {
    kommun: k.namn, län: k.lan,
    ...mattFakta("", m),
    ...jamforelser(m, R, "riket"),
    ...jamforelser(m, L, "länet"),
    "plats i länet, lådor per invånare": `${pInv.plats} av ${pInv.av}`,
    "plats i länet, lådor per km²": `${pYta.plats} av ${pYta.av}`,
    "plats i länet, andel sena": `${pSen.plats} av ${pSen.av}`,
    "plats i länet, andel dagliga": `${pDag.plats} av ${pDag.av}`,
    "plats i riket, lådor per invånare": `${rInv.plats} av ${rInv.av}`,
    "riket: lådor per 10 000 invånare": dec1(R.perInv), "riket: lådor per 100 km²": dec1(R.perYta),
    "riket: andel dagliga": pctTal(R.andelDaglig), "riket: andel sena (kl. 16+)": pctTal(R.andelSen), "riket: andel före kl. 12": pctTal(R.andelFore12),
    "länet: lådor per 10 000 invånare": dec1(L.perInv), "länet: lådor per 100 km²": dec1(L.perYta),
    "länet: andel dagliga": pctTal(L.andelDaglig), "länet: andel sena (kl. 16+)": pctTal(L.andelSen),
    "orter med lådor": helTal(perOrt.length),
    "postnummer med lådor": helTal(pn),
    "lådor som töms varannan vardag": helTal(s.varannan),
    "lådor som töms två fasta dagar i veckan": helTal(s.fasta),
    "ombud och paketskåp i kommunen (Bring och OpenStreetMap)": helTal(r.totalt),
    ...(ns ? {
      "närmaste låda med sen tömning (kl. 16+), räknat från": ns.fran,
      "närmaste sena låda, plats": `${vidText(ns.b)}${ns.b.ort ? ` i ${ns.b.ort}` : ""}${ns.egen ? "" : ` (${ns.kommun?.namn ?? ns.b.kommun} kommun)`}`,
      "närmaste sena låda, töms kl.": sistaTid(ns.b.tomning.vardag) ?? "",
      "närmaste sena låda, avstånd fågelvägen": km1(ns.m),
      "närmaste sena låda står i kommunen själv": ns.egen ? "ja" : "nej",
    } : {}),
    "lördagstömning": "ingen låda i PostNords lista har lördagstid (gäller hela landet)",
  };
  return {
    path, typ: "kommun", namn: k.namn, fakta,
    listor: {
      "orter med flest lådor": lista(perOrt.slice(0, 8)),
      "dagliga lådor per ort": lista(dagligaPerOrt.slice(0, 8)),
      "orter utan daglig låda": lista(orterUtanDaglig.slice(0, 8)),
      "senast tömda lådorna": senast.map((b) => `${vidText(b)}${b.ort ? ` i ${b.ort}` : ""}: kl. ${sistaVardag(b)}${b.daglig ? " (varje vardag)" : ""}`),
      "tätorter (SCB) utan egen låda, störst först": tatUtan.map((t) => `${t.namn}: ${helTal(t.bef)} invånare`),
      "ombud per fraktbolag": Object.entries(r.perNatverk).sort((a, b) => b[1] - a[1]).map(([n, c]) => `${NATVERK_NAMN[n] ?? n}: ${helTal(c)}`),
      "lokala uppgifter som redan står på sidan (med källa)": lokala,
    },
  };
}

export function lanBlad(l: Lan, path: string): Blad {
  const m = lanMatt(l.namn), R = riketMatt();
  const ks = KOMMUNER.filter((x) => x.lan === l.namn && ladorI(x.kommunkod).length);
  const rang = (f: (x: Matt) => number) => ks.map((x) => ({ x, v: f(kommunMatt(x)) })).sort((a, b) => b.v - a.v);
  const inv = rang((x) => x.perInv), sen = rang((x) => x.andelSen), yta = rang((x) => x.perYta);
  const pI = lanPlats(l, (x) => x.perInv), pY = lanPlats(l, (x) => x.perYta), pS = lanPlats(l, (x) => x.andelSen), pD = lanPlats(l, (x) => x.andelDaglig);
  const senast = ks.map((x) => ({ x, t: kommunMatt(x).senaste ?? "" })).sort((a, b) => b.t.localeCompare(a.t));
  const utanSen = ks.filter((x) => !kommunMatt(x).sena);
  const medSida = ks.filter((x) => harSida(x)).map((x) => x.namn);
  const fakta: Record<string, string> = {
    län: l.namn,
    ...mattFakta("", m),
    ...jamforelser(m, R, "riket"),
    "kommuner i länet med lådor": helTal(ks.length),
    "kommuner med egen sida på brevladorna.se": helTal(medSida.length),
    "länets plats bland 21 län, lådor per invånare": `${pI.plats} av ${pI.av}`,
    "länets plats bland 21 län, lådor per km²": `${pY.plats} av ${pY.av}`,
    "länets plats bland 21 län, andel sena": `${pS.plats} av ${pS.av}`,
    "länets plats bland 21 län, andel dagliga": `${pD.plats} av ${pD.av}`,
    "riket: lådor per 10 000 invånare": dec1(R.perInv), "riket: lådor per 100 km²": dec1(R.perYta),
    "riket: andel dagliga": pctTal(R.andelDaglig), "riket: andel sena (kl. 16+)": pctTal(R.andelSen),
    "kommuner utan någon låda som töms kl. 16 eller senare": helTal(utanSen.length),
    "lördagstömning": "ingen låda i PostNords lista har lördagstid (gäller hela landet)",
  };
  return {
    path, typ: "lan", namn: l.namn, fakta,
    listor: {
      "kommuner, lådor per 10 000 invånare (flest först)": inv.map((y) => `${y.x.namn}: ${dec1(y.v)} (${helTal(kommunMatt(y.x).antal)} lådor, ${helTal(y.x.invanare ?? 0)} invånare)`),
      "kommuner, lådor per 100 km² (flest först)": yta.map((y) => `${y.x.namn}: ${dec1(y.v)}`),
      "kommuner, andel sena kl. 16+ (högst först)": sen.map((y) => `${y.x.namn}: ${pctTal(y.v)} (${helTal(kommunMatt(y.x).sena)} lådor)`),
      "kommuner, sista tömning": senast.map((y) => `${y.x.namn}: kl. ${y.t || "okänd"}`),
      "kommuner utan sen låda": utanSen.map((x) => x.namn),
    },
  };
}

export function ombudKommunBlad(k: Kommun, path: string): Blad {
  const o = ombudI(k.kommunkod), r = rakna(o);
  const R = rakna(KOMMUNER.flatMap((x) => ombudI(x.kommunkod)));
  const invR = KOMMUNER.reduce((s, x) => s + (x.invanare ?? 0), 0);
  const tider = o.filter((x) => x.oppettider);
  const lor = tider.filter((x) => /\d/.test(x.oppettider!.sat ?? "")).length, son = tider.filter((x) => /\d/.test(x.oppettider!.sun ?? "")).length;
  const perOrt = [...o.reduce((mm, x) => (x.ort ? mm.set(x.ort, (mm.get(x.ort) ?? 0) + 1) : mm), new Map<string, number>())].sort((a, b) => b[1] - a[1]);
  const ladSen = kommunMatt(k).senaste;
  const stanger = (x: (typeof o)[number]) => (x.oppettider?.fri ?? "").match(/(\d{2}:\d{2})\s*$/)?.[1] ?? null;
  const efter = ladSen ? tider.filter((x) => { const t = stanger(x); return t && t > ladSen; }).length : 0;
  return {
    path, typ: "ombudKommun", namn: k.namn,
    fakta: {
      kommun: k.namn, län: k.lan,
      "ombud, paketskåp och företagscenter": helTal(r.totalt), "ombud i butik": helTal(r.ombud), "paketskåp": helTal(r.paketbox), "företagscenter": helTal(r.foretagscenter),
      "med öppettider": helTal(tider.length), "öppet lördag (av dem med tider)": helTal(lor), "öppet söndag (av dem med tider)": helTal(son),
      "invånare (SCB 2024)": helTal(k.invanare ?? 0),
      "ombud och skåp per 10 000 invånare": dec1((r.totalt * 10000) / (k.invanare || 1)),
      "riket: ombud och skåp per 10 000 invånare": dec1((R.totalt * 10000) / invR),
      "jämfört med riket": jamforText(r.totalt / (k.invanare || 1), R.totalt / invR),
      "brevlådor i kommunen": helTal(ladorI(k.kommunkod).length),
      ...(ladSen ? { "sista brevlådetömning i kommunen (kl.)": ladSen, "ställen öppna efter sista tömningen en fredag": helTal(efter) } : {}),
    },
    listor: {
      "orter med flest ställen": lista(perOrt.slice(0, 8)),
      "per fraktbolag": Object.entries(r.perNatverk).sort((a, b) => b[1] - a[1]).map(([n, c]) => `${NATVERK_NAMN[n] ?? n}: ${helTal(c)}`),
    },
  };
}

export function ombudLanBlad(l: Lan, path: string): Blad {
  const ks = KOMMUNER.filter((x) => x.lan === l.namn);
  const o = ks.flatMap((x) => ombudI(x.kommunkod)), r = rakna(o);
  const inv = ks.reduce((s, x) => s + (x.invanare ?? 0), 0);
  const R = rakna(KOMMUNER.flatMap((x) => ombudI(x.kommunkod)));
  const invR = KOMMUNER.reduce((s, x) => s + (x.invanare ?? 0), 0);
  const tider = o.filter((x) => x.oppettider);
  const lor = tider.filter((x) => /\d/.test(x.oppettider!.sat ?? "")).length, son = tider.filter((x) => /\d/.test(x.oppettider!.sun ?? "")).length;
  const perK = ks.map((x) => ({ x, n: ombudI(x.kommunkod).length })).filter((y) => y.n).sort((a, b) => (b.n * 1e4) / (b.x.invanare || 1) - (a.n * 1e4) / (a.x.invanare || 1));
  return {
    path, typ: "ombudLan", namn: l.namn,
    fakta: {
      län: l.namn,
      "ombud, paketskåp och företagscenter": helTal(r.totalt), "ombud i butik": helTal(r.ombud), "paketskåp": helTal(r.paketbox), "företagscenter": helTal(r.foretagscenter),
      "med öppettider": helTal(tider.length), "öppet lördag (av dem med tider)": helTal(lor), "öppet söndag (av dem med tider)": helTal(son),
      "invånare (SCB 2024)": helTal(inv),
      "ställen per 10 000 invånare": dec1((r.totalt * 10000) / (inv || 1)),
      "riket: ställen per 10 000 invånare": dec1((R.totalt * 10000) / invR),
      "jämfört med riket": jamforText(r.totalt / (inv || 1), R.totalt / invR),
      "kommuner med egen ombudssida": helTal(ks.filter(ombudHarSida).length),
      "brevlådor i länet": helTal(lanMatt(l.namn).antal),
    },
    listor: {
      "kommuner, ställen per 10 000 invånare (flest först)": perK.map((y) => `${y.x.namn}: ${dec1((y.n * 1e4) / (y.x.invanare || 1))} (${helTal(y.n)} ställen)`),
      "per fraktbolag": Object.entries(r.perNatverk).sort((a, b) => b[1] - a[1]).map(([n, c]) => `${NATVERK_NAMN[n] ?? n}: ${helTal(c)}`),
    },
  };
}

/** Landets siffror, för navet, tömningssidan och guiderna. */
export function riketBlad(path: string, typ: string, namn: string): Blad {
  const R = riketMatt();
  const lanNamn = [...new Set(KOMMUNER.map((x) => x.lan))];
  const lan = lanNamn.map((n) => ({ n, m: lanMatt(n) }));
  const ks = KOMMUNER.filter((x) => ladorI(x.kommunkod).length).map((x) => ({ x, m: kommunMatt(x) }));
  const o = rakna(KOMMUNER.flatMap((x) => ombudI(x.kommunkod)));
  const alla = KOMMUNER.flatMap((x) => ombudI(x.kommunkod)).filter((x) => x.oppettider);
  const lor = alla.filter((x) => /\d/.test(x.oppettider!.sat ?? "")).length, son = alla.filter((x) => /\d/.test(x.oppettider!.sun ?? "")).length;
  return {
    path, typ, namn,
    fakta: {
      ...mattFakta("riket: ", R),
      "kommuner": helTal(KOMMUNER.length),
      "ombud, paketskåp och företagscenter i kartdatan": helTal(o.totalt), "paketskåp": helTal(o.paketbox), "ombud i butik": helTal(o.ombud),
      "ställen med öppettider": helTal(alla.length), "öppet lördag": helTal(lor), "öppet söndag": helTal(son),
      "lådor med lördagstid": "0",
    },
    listor: {
      "län, lådor per 10 000 invånare (flest först)": lan.sort((a, b) => b.m.perInv - a.m.perInv).map((y) => `${y.n}: ${dec1(y.m.perInv)}`),
      "län, andel sena kl. 16+ (högst först)": lan.sort((a, b) => b.m.andelSen - a.m.andelSen).map((y) => `${y.n}: ${pctTal(y.m.andelSen)}`),
      "län, andel dagliga (högst först)": lan.sort((a, b) => b.m.andelDaglig - a.m.andelDaglig).map((y) => `${y.n}: ${pctTal(y.m.andelDaglig)}`),
      "kommuner med flest lådor per invånare": ks.sort((a, b) => b.m.perInv - a.m.perInv).slice(0, 10).map((y) => `${y.x.namn}: ${dec1(y.m.perInv)}`),
      "kommuner med minst lådor per invånare": ks.sort((a, b) => a.m.perInv - b.m.perInv).slice(0, 10).map((y) => `${y.x.namn}: ${dec1(y.m.perInv)}`),
      "kommuner med högst andel sena": ks.sort((a, b) => b.m.andelSen - a.m.andelSen).slice(0, 10).map((y) => `${y.x.namn}: ${pctTal(y.m.andelSen)} (${helTal(y.m.sena)} lådor)`),
    },
  };
}

export { lanPerSlug };
