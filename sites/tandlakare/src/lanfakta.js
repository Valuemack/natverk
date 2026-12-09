// Det som sticker ut i varje län, valt med kandidatmeningar och ett tak per meningstyp (högst 3 länssidor),
// så att ingen mening står i samma form på många sidor. Allt räknas från TLV:s kommunvisa medianpriser.
import { LAN, RANG, RIKS, KOMMUNATGARDER, kr, kommunPris } from "./priser.js";

const TAK = 3;
const NAMN = { "101": "en basundersökning", "705": "en fyllning med två ytor", "503": "en rotfyllning med tre kanaler", "800": "en tandkrona" };
const lanSidor = LAN.filter((l) => l.href);
const lanMed = (nr) => lanSidor.filter((l) => l.median[nr]).sort((a, b) => a.median[nr] - b.median[nr]);
const spann = (l, nr) => { const v = l.kommuner.map((k) => k.atgarder[nr]?.median).filter(Boolean); return v.length > 1 ? Math.max(...v) - Math.min(...v) : 0; };

function kandidater(l) {
  const ut = [];
  for (const { nr } of KOMMUNATGARDER) {
    const n = NAMN[nr], rang = RANG[nr], lm = lanMed(nr);
    const forst = rang[0], sist = rang.at(-1);
    if (forst.lan === l.kort) ut.push({ typ: `billigast-${nr}`, poang: 100, text: `${forst.namn} har landets lägsta medianpris för ${n}: ${kr(forst.atgarder[nr].median)}, mot ${kr(RIKS[nr])} i mittkommunen.` });
    if (sist.lan === l.kort) ut.push({ typ: `dyrast-${nr}`, poang: 98, text: `Ingen kommun i Sverige hade högre medianpris för ${n} än ${sist.namn}, ${kr(sist.atgarder[nr].median)}.` });
    const plats = lm.indexOf(l) + 1;
    if (plats === 1) ut.push({ typ: `lanbillig-${nr}`, poang: 90, text: `Räknat som median av kommunerna är ${l.namn} det län där ${n} kostar minst: ${kr(l.median[nr])}.` });
    if (plats === lm.length) ut.push({ typ: `landyr-${nr}`, poang: 88, text: `Inget län har högre kommunmedian för ${n} än ${l.namn}, där den ligger på ${kr(l.median[nr])}.` });
    const sp = spann(l, nr), spRang = [...lanSidor].sort((a, b) => spann(b, nr) - spann(a, nr)).indexOf(l);
    const ks = l.kommuner.filter((k) => k.atgarder[nr]?.median).sort((a, b) => a.atgarder[nr].median - b.atgarder[nr].median);
    if (ks.length > 1 && spRang < 6) ut.push({ typ: `spann-${nr}`, poang: 70 - spRang, text: `För ${n} skiljer det ${kr(sp)} mellan kommunernas medianpriser i länet – från ${kr(ks[0].atgarder[nr].median)} i ${ks[0].namn} till ${kr(ks.at(-1).atgarder[nr].median)} i ${ks.at(-1).namn}.` });
    if (plats > 1 && plats < lm.length) {
      const diff = l.median[nr] - RIKS[nr];
      if (Math.abs(diff) / RIKS[nr] > 0.04) ut.push({ typ: `mot-riket-${nr}-${diff < 0 ? "under" : "over"}`, poang: 40 + Math.abs(diff) / RIKS[nr] * 100, text: diff < 0
        ? `Kommunmedianen för ${n} är ${kr(-diff)} lägre i ${l.namn} än i landets mittkommun.`
        : `I ${l.namn} ligger kommunmedianen för ${n} ${kr(diff)} över landets mittkommun.` });
    }
  }
  const idx = l.kommuner.map((k) => kommunPris(k.namn)).filter((k) => k?.index != null).sort((a, b) => a.index - b.index);
  if (idx.length > 2) ut.push({ typ: "index", poang: 30, text: `Vägt över alla fyra behandlingarna är ${idx[0].namn} billigast i länet och ${idx.at(-1).namn} dyrast.` });
  return ut.sort((a, b) => b.poang - a.poang);
}

// Fördela: varje län tar sina bästa kandidater, högst fyra meningar, och ingen typ används på fler än TAK sidor.
const anvant = new Map();
export const LANFAKTA = new Map();
const kand = new Map(lanSidor.map((l) => [l, kandidater(l)]));
for (let runda = 0; runda < 4; runda++) {
  for (const l of lanSidor) {
    const valda = LANFAKTA.get(l.kort) ?? [];
    const k = kand.get(l).find((c) => !valda.includes(c) && (anvant.get(c.typ) ?? 0) < TAK);
    if (k) { valda.push(k); anvant.set(k.typ, (anvant.get(k.typ) ?? 0) + 1); }
    LANFAKTA.set(l.kort, valda);
  }
}
