const forsta = (x) => x.charAt(0).toUpperCase() + x.slice(1);
// Länssidan (ombyggnaden 2026-12-17): länets KB-siffror mot riket och de andra länen, spridningen mellan kommunerna
// och biblioteksnätet. 21 sidor, varje mening med minst två formuleringar (fast per län).
import { KAT } from "../site.js";
import { AR, RIKET, kbRad, nyckeltal, lanTal } from "./kb.js";
import { hash, t0, t1, lista, procent, MATT, lanJamforelse } from "./tidning.js";
import { oppetHelg, talText, invanarePer, FOLK_SVERIGE } from "@natverk/core/katalog.js";

const f = (nyckel) => (id, ...delar) => delar.map((alt, i) => { const a = [alt].flat().filter((x) => x != null && x !== false); return a.length ? a[hash(`${nyckel}|${id}|${i}`) % a.length] : ""; }).join("");
const gen = (n) => (/[sxz]$/i.test(n) ? n : `${n}s`);
const LT = new Map(KAT.lan.map((l) => [l.slug, lanTal(l.namn)]));
/** Länets plats bland länen (1 = högst) för ett mått i lanTal. */
export function lanRang(l, falt) {
  const v = LT.get(l.slug)?.[falt];
  if (v == null) return null;
  const alla = [...LT.values()].map((x) => x?.[falt]).filter((x) => x != null);
  return { plats: alla.filter((x) => x > v).length + 1, av: alla.length };
}
export const LAN_MATT = [
  { id: "besok", namn: "Besök per invånare", fmt: t1 },
  { id: "lan", namn: "Lån per invånare", fmt: t1 },
  { id: "kostnad", namn: "Kronor per invånare", fmt: (x) => `${t0(x)} kr` },
  { id: "eLan", namn: "E-lån per 1 000 invånare", fmt: t0 },
];
export const lanTalFor = (l) => LT.get(l.slug);

export function lanProsa(l) {
  const F = f(l.slug), L = LT.get(l.slug), ln = l.namn;
  const ut = [];
  if (L) {
    const s = [];
    for (const m of LAN_MATT) {
      const v = L[m.id], r = lanRang(l, m.id);
      if (v == null || !r) continue;
      const p = procent(v, RIKET[m.id]);
      const jmf = Math.abs(p) < 4 ? [`i nivå med riket`, `ungefär som riket`] : p > 0 ? [`${p} procent över riket`, `${p} procent mer än riket`] : [`${-p} procent under riket`, `${-p} procent mindre än riket`];
      const vt = m.id === "kostnad" ? `${t0(v)} kronor per invånare` : `${m.fmt(v)} ${m.namn.toLowerCase()}`;
      s.push(F(m.id, [`${m.namn}: ${m.fmt(v)} i ${ln}`, `${ln} har ${vt}`],
        jmf.map((x) => `, ${x}`), [`, plats ${r.plats} av ${r.av} bland länen`, ` och plats ${r.plats} bland ${r.av} län`], "."));
    }
    if (s.length) ut.push({ rubrik: F("r1", [`${ln} mot riket`, `Länet i KB:s siffror ${AR}`]), stycken: [s.join(" ")] });
  }
  // Spridningen mellan kommunerna
  const s2 = [];
  for (const m of lanJamforelse(l.slug)) {
    if (m.rader.length < 3) continue;
    const topp = m.rader[0], botten = m.rader.at(-1);
    const kvot = botten.v > 0 ? topp.v / botten.v : null;
    s2.push(F(`sp-${m.id}`,
      [`${topp.namn} leder i ${m.namn.toLowerCase()} med ${m.fmt(topp.v)}`, `Högst ${m.namn.toLowerCase()} har ${topp.namn}, ${m.fmt(topp.v)}`],
      [`, medan ${botten.namn} har ${m.fmt(botten.v)}`, ` och lägst ligger ${botten.namn} med ${m.fmt(botten.v)}`],
      kvot && kvot >= 1.5 ? [`; ${topp.namn} har alltså ${t1(kvot)} gånger så mycket som ${botten.namn}`, `, alltså ${t1(kvot)} gånger så mycket hos ${topp.namn} som hos ${botten.namn}`] : [""], "."));
  }
  if (s2.length) ut.push({ rubrik: F("r2", [`Skillnaderna inom ${ln}`, `Spridningen mellan kommunerna`]), stycken: [s2.join(" ")] });
  // Nätet
  const rader = l.kommuner.map((k) => kbRad(k.namn)).filter(Boolean);
  const sum = (x) => rader.reduce((a, r) => a + (r[x] ?? 0), 0);
  const s3 = [];
  const bussK = l.kommuner.filter((k) => (kbRad(k.namn)?.bokbussar ?? 0) > 0).map((k) => k.namn);
  // Meröppet enligt KB:s statistik (meröppna timmar per vecka), samma källa som kommunsidorna och startsidan.
  const merK = l.kommuner.filter((k) => { const r = kbRad(k.namn); return r && (r.meroppet_huvud ?? 0) + (r.meroppet_ovriga ?? 0) > 0; });
  const sondag = l.kommuner.flatMap((k) => k.enheter).filter((e) => oppetHelg(e, "sun") === true);
  s3.push(F("n1", [`KB räknade ${t0(sum("bemannade"))} bemannade bibliotek i länet`, `I länet fanns enligt KB ${t0(sum("bemannade"))} bemannade bibliotek`, `Bemannade bibliotek fanns det ${t0(sum("bemannade"))} av i länet enligt KB`, `Länets kommuner redovisade ${t0(sum("bemannade"))} bemannade bibliotek till KB`],
    sum("obemannade") > 0 ? [` och ${t0(sum("obemannade"))} obemannade utlåningsställen`, `, plus ${t0(sum("obemannade"))} utlåningsställen utan personal`, ` samt ${t0(sum("obemannade"))} ställen för utlån utan bibliotekarie`] : [""], "."));
  if (bussK.length) s3.push(F("n2", [`Bokbuss hade ${lista(bussK)}`, `${bussK.length === 1 ? "En kommun" : `${bussK.length} kommuner`} körde bokbuss: ${lista(bussK)}`, `Bokbussen rullade i ${lista(bussK)}`], "."));
  if (l.kommuner.length === 1) s3.push(merK.length ? `Kommunen rapporterade meröppna timmar till KB.` : `Kommunen rapporterade inga meröppna timmar till KB.`);
  else s3.push(F("n3", [`Enligt KB hade ${merK.length} av länets ${l.kommuner.length} kommuner meröppna timmar`, `${merK.length} av ${l.kommuner.length} kommuner rapporterade meröppet till KB`, `Meröppna timmar fanns enligt KB i ${merK.length} av ${l.kommuner.length} kommuner`], "."));
  s3.push(F("n4", [`${sondag.length} bibliotek i länet har öppet på söndagar`, `På söndagar håller ${sondag.length} av länets bibliotek öppet`, `Söndagsöppet har ${sondag.length} bibliotek i länet`, `Antalet bibliotek med söndagsöppet i länet är ${sondag.length}`], "."));
  const perLan = invanarePer(l.folk, l.antal), perRiket = invanarePer(FOLK_SVERIGE, KAT.kommuner.reduce((a, k) => a + k.enheter.length, 0));
  if (perLan && perRiket) s3.push(F("n5", [`Det blir ett bibliotek per ${talText(perLan)} invånare`, `Varje bibliotek i länet delas av ${talText(perLan)} invånare`, `På varje bibliotek går ${talText(perLan)} invånare`], [`, mot ${talText(perRiket)} i landet`, ` (riket ${talText(perRiket)})`], "."));
  ut.push({ rubrik: F("r3", [`Biblioteksnätet i ${ln}`, `Bibliotek, bokbussar och söndagsöppet`, `Hur tätt biblioteken ligger`, `Nätet av bibliotek`]), stycken: [s3.join(" ")] });
  return ut;
}
/** Svaret högst upp (det gamla svaret var samma mening på alla 21 sidor). */
export function lanSvar(l, storst) {
  const F = f(l.slug);
  if (l.kommuner.length === 1) return `${l.namn} består av en enda kommun, ${l.kommuner[0].namn}, med ${l.antal} folkbibliotek.`;
  return F("svar", [`${l.namn} har ${l.antal} folkbibliotek i ${l.kommuner.length} kommuner`, `I ${l.namn} finns ${l.antal} folkbibliotek fördelade på ${l.kommuner.length} kommuner`],
    [`, flest i ${storst[0].namn} (${storst[0].enheter.length})`, `; störst nät har ${storst[0].namn} med ${storst[0].enheter.length}`], ".");
}

/** En mening per kommun i länet: antal bibliotek, besök per invånare och plats i länet, huvudbibliotekets timmar. */
import { fullVecka, veckoTimmar, timText, huvudbiblioteket } from "./djup.js";
export function lanKommunMeningar(l) {
  const F = f(`${l.slug}|km`);
  const rang = l.kommuner.map((k) => ({ k, t: nyckeltal(kbRad(k.namn)) })).filter((x) => x.t?.besok != null).sort((a, b) => b.t.besok - a.t.besok);
  return l.kommuner.map((k) => {
    const t = nyckeltal(kbRad(k.namn)), n = k.enheter.length;
    const hb = n === 1 ? k.enheter[0] : huvudbiblioteket(k);
    const p = rang.findIndex((x) => x.k === k) + 1;
    return { k, text: F(k.slug,
      n === 1 ? [`ett enda bibliotek`, `bara ett bibliotek i kommunen`, `en kommun med ett bibliotek`, `ett bibliotek för hela kommunen`] : [`${n} bibliotek`, `ett nät på ${n} bibliotek`, `${n} bibliotek i kommunen`, `sammanlagt ${n} bibliotek`, `${n} bibliotek att välja mellan`],
      t?.besok != null ? [` och ${t1(t.besok)} besök per invånare`, `, ${t1(t.besok)} besök per invånare`, ` med ${t1(t.besok)} besök per invånare`, `; besöken landade på ${t1(t.besok)} per invånare`, ` med ${t1(t.besok)} besök per invånare ${AR}`] : [""],
      p > 0 && rang.length > 2 ? (p === 1 ? [`, flest i länet`, ` – länets högsta`, `, etta i länet`] : p === rang.length ? [`, färst i länet`, ` – länets lägsta`, `, sist i länet`] : [` (plats ${p} av ${rang.length} i länet)`, `, plats ${p} i länet`, `, vilket ger plats ${p}`, `, nummer ${p} bland länets kommuner`]) : [""],
      hb && fullVecka(hb) ? [`; ${hb.namn} har öppet ${timText(veckoTimmar(hb))} timmar i veckan`, `, och ${hb.namn} håller öppet ${timText(veckoTimmar(hb))} timmar per vecka`, `. ${hb.namn} är öppet ${timText(veckoTimmar(hb))} timmar i veckan`, `, medan ${hb.namn} står öppet ${timText(veckoTimmar(hb))} timmar i en vanlig vecka`] : [""],
      t?.kostnad != null ? [`; kostnaden är ${t0(t.kostnad)} kronor per invånare`, "", `, och varje invånare motsvarar ${t0(t.kostnad)} kronor i driften`, `; kommunens bibliotek kostar ${t0(t.kostnad)} kronor per invånare`, `; driften kostar ${t0(t.kostnad)} kronor per invånare`] : [""],
      ".") };
  });
}

/** Andra meningen per kommun (17 dec): lån, e-lån, program, aktiva låntagare och barnlån, med plats i länet. */
const MATT2 = [
  { id: "lan", ord: ["fysiska lån per invånare", "lån per invånare", "utlån per person", "lånade fysiska medier per invånare"], fmt: t1 },
  { id: "eLan", ord: ["e-lån per 1 000 invånare", "e-boks- och ljudbokslån per 1 000 invånare", "digitala lån per tusen invånare", "nedladdade e-medier per 1 000 invånare"], fmt: t0 },
  { id: "aktiviteter", ord: ["programtillfällen per 1 000 invånare", "program per 1 000 invånare", "arrangemang per tusen invånare", "programpunkter per 1 000 invånare"], fmt: t1 },
  { id: "aktiva", ord: ["procent aktiva låntagare", "procent av invånarna som aktiva låntagare", "procent av invånarna räknade som aktiva låntagare", "procent aktiva låntagare bland invånarna"], fmt: t1 },
  { id: "barnLan", ord: ["barnlån per barn", "lån av barn- och ungdomsmedier per invånare under 18", "barn- och ungdomslån per barn", "lån av barnmedier per invånare 0–17 år"], fmt: t1 },
];
export function lanKommunMeningar2(l) {
  const F = f(`${l.slug}|km2`);
  const nt = new Map(l.kommuner.map((k) => [k, nyckeltal(kbRad(k.namn))]));
  const rangFor = (id) => l.kommuner.filter((k) => nt.get(k)?.[id] != null).sort((a, b) => nt.get(b)[id] - nt.get(a)[id]);
  const R = new Map(MATT2.map((m) => [m.id, rangFor(m.id)]));
  return new Map(l.kommuner.map((k) => {
    const t = nt.get(k);
    if (!t) return [k, ""];
    // Ordningen mellan måtten varierar per kommun.
    const delar = MATT2.filter((m) => t[m.id] != null).sort((a, b) => hash(`${k.slug}|o|${a.id}`) - hash(`${k.slug}|o|${b.id}`)).map((m, i) => {
      const r = R.get(m.id), p = r.indexOf(k) + 1;
      const pl = r.length < 3 ? "" : p === 1 ? F(`${k.slug}p${i}`, [" (högst i länet)", " – flest i länet", ", länets högsta"]) : p === r.length ? F(`${k.slug}p${i}`, [" (lägst i länet)", " – färst i länet", ", länets lägsta"]) : F(`${k.slug}p${i}`, [` (plats ${p})`, `, plats ${p} av ${r.length}`, ` – nummer ${p} i länet`]);
      return `${m.fmt(t[m.id])} ${F(`${k.slug}o${i}`, m.ord)}${pl}`;
    });
    if (delar.length < 2) return [k, ""];
    return [k, F(`${k.slug}in`, [`I övrigt redovisade kommunen `, `Övriga mått: `, `Vidare hade ${k.namn} `, `Till KB rapporterades också `, `Andra siffror för ${AR}: `]) + delar.slice(0, -1).join(", ") + F(`${k.slug}och`, [" och ", ", samt ", " – och "]) + delar.at(-1) + "."];
  }));
}

/** Länet bland de 21 länen per mått, med länen närmast över och under (KB 2025). */
export function lanBredvid(l) {
  const F = f(`${l.slug}|bv`);
  const ut = [];
  LAN_MATT.forEach((m, i) => {
    const rad = KAT.lan.map((x) => ({ x, v: LT.get(x.slug)?.[m.id] })).filter((y) => y.v != null).sort((a, b) => b.v - a.v);
    const p = rad.findIndex((y) => y.x === l);
    if (p < 0) return;
    const over = rad[p - 1], under = rad[p + 1];
    const plats = p === 0 ? `högst av ${rad.length} län` : p === rad.length - 1 ? `lägst av ${rad.length} län` : `plats ${p + 1} av ${rad.length}`;
    const paPlats = p === 0 || p === rad.length - 1 ? plats : `på ${plats}`;
    const vt = m.id === "kostnad" ? `${t0(rad[p].v)} kronor per invånare` : `${m.fmt(rad[p].v)} ${m.namn.toLowerCase()}`;
    ut.push(F(`m${i}`,
      [`I ${m.namn.toLowerCase()} hamnar ${l.namn} ${paPlats} med ${m.fmt(rad[p].v)}`, `${l.namn} har ${vt}, ${plats}`, `Räknat i ${m.namn.toLowerCase()} (${m.fmt(rad[p].v)}) blir det ${plats} för ${l.namn}`, `${forsta(m.namn)} ger ${l.namn} ${plats}, med ${m.fmt(rad[p].v)}`, `Med ${vt} kommer länet ${paPlats}`],
      over ? [`; närmast över ligger ${over.x.namn} (${m.fmt(over.v)})`, `, efter ${over.x.namn} med ${m.fmt(over.v)}`, ` – strax bakom ${over.x.namn}, ${m.fmt(over.v)}`, `; ett steg högre står ${over.x.namn} med ${m.fmt(over.v)}`] : [""],
      under ? [` och närmast under ${under.x.namn} (${m.fmt(under.v)})`, `; närmast under ligger ${under.x.namn} med ${m.fmt(under.v)}`, `, medan ${under.x.namn} följer med ${m.fmt(under.v)}`] : [""], "."));
  });
  return ut;
}
