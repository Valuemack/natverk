// Kandidatmeningar för kommunsidornas djup (se djup.js). Varje typ står på högst cirka 3 % av kommunsidorna:
// de kommuner där uppgiften sticker ut mest. Högst en mening per avsnitt och sida.
import { KAT } from "../site.js";
import { talText, oppetHelg } from "@natverk/core/katalog.js";
import { fullVecka, veckoTimmar, timText, tatorterI, RIKET_TIDER, namnetsBibliotek } from "./djup.js";

const TAK = Math.max(3, Math.floor(KAT.kommuner.length * 0.03));
const kmT = (km) => `${km < 10 ? km.toFixed(1).replace(".", ",") : Math.round(km)} km`;
const hitta = (id) => KAT.enheter.find((x) => x.id === id);
const TYPER = {
  tider: {
    ingenHelg: (k) => {
      const t = k.enheter.filter(fullVecka);
      if (t.length < 4 || t.length < k.enheter.length) return null;
      return t.every((e) => !oppetHelg(e, "sat") && !oppetHelg(e, "sun")) ? { v: t.length, m: `Inget av de ${t.length} biblioteken i ${k.namn} har ordinarie öppet på lördagar eller söndagar.` } : null;
    },
    mangaTimmar: (k) => {
      const t = k.enheter.filter(fullVecka);
      if (t.length < 3 || !k.folk) return null;
      const per = t.reduce((s, e) => s + veckoTimmar(e), 0) / k.folk * 10000;
      return { v: per, m: `Räknat per invånare har biblioteken i ${k.namn} många öppettimmar: tillsammans ${timText(Math.round(t.reduce((s, e) => s + veckoTimmar(e), 0)))} timmar i veckan, ungefär ${timText(Math.round(per))} timmar per 10 000 invånare.` };
    },
    langstTider: (k) => {
      const t = k.enheter.filter(fullVecka).sort((a, b) => veckoTimmar(b) - veckoTimmar(a));
      if (t.length < 2) return null;
      const h = veckoTimmar(t[0]);
      return h >= RIKET_TIDER.median * 1.8 ? { v: h, m: `${t[0].namn} har längst öppet i kommunen, ${timText(h)} timmar i veckan mot ${timText(RIKET_TIDER.median)} för mittenbiblioteket i landet.` } : null;
    },
  },
  tatorter: {
    storUtan: (k) => {
      const x = tatorterI(k).find((t) => !t.bib.length && t.narmast && !namnetsBibliotek(t));
      if (!x || x.bef < 3000) return null;
      const nb = hitta(x.narmast.id);
      return nb ? { v: x.bef, m: `${x.namn} har ${talText(x.bef)} invånare enligt SCB men inget folkbibliotek i KB:s databas. Närmaste är ${nb.namn}, ${kmT(x.narmast.km)} från ortens mitt.` } : null;
    },
    langtBort: (k) => {
      const l = tatorterI(k).filter((t) => !t.bib.length && t.narmast && t.narmast.km >= 15);
      if (!l.length) return null;
      const x = l.sort((a, b) => b.narmast.km - a.narmast.km)[0];
      return { v: x.narmast.km, m: `Längst till ett bibliotek har tätorten ${x.namn}: ${kmT(x.narmast.km)} fågelvägen.` };
    },
    allaHar: (k) => {
      const t = tatorterI(k);
      return t.length >= 5 && t.every((x) => x.bib.length) ? { v: t.length, m: `Alla ${t.length} tätorter i ${k.namn} har minst ett eget bibliotek.` } : null;
    },
  },
};
const VALDA = new Map();
for (const [avsnitt, typer] of Object.entries(TYPER)) for (const [typ, f] of Object.entries(typer)) {
  const kand = KAT.kommuner.map((k) => ({ k, x: f(k) })).filter((y) => y.x).sort((a, b) => b.x.v - a.x.v).slice(0, TAK);
  kand.forEach(({ k, x }, i) => { const v = VALDA.get(k.href) ?? VALDA.set(k.href, { tider: [], tatorter: [] }).get(k.href); v[avsnitt].push({ m: x.m, r: i / kand.length }); });
}
export const kommunMeningar = (k) => {
  const v = VALDA.get(k.href) ?? { tider: [], tatorter: [] };
  return { tider: v.tider.sort((a, b) => a.r - b.r).slice(0, 1).map((x) => x.m), tatorter: v.tatorter.sort((a, b) => a.r - b.r).slice(0, 1).map((x) => x.m) };
};
