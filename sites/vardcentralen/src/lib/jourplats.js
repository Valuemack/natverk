// Jour och närakut placerade efter 1177-adressen (faktagranskning 2026-12-11). Härledningen (scripts/07) lade
// mottagningarna i kommun efter koordinaterna; Närakut Haga (Karolinska vägen 39, Solna) ligger på kommungränsen och
// hamnade i Stockholm, så Solna saknades i "Jour i länet" och i jourtabellen. scripts/07 är rättat för nästa körning;
// här rättas de redan härledda filerna i minnet vid bygget (data/* ändras inte). Bara när adressens kommun ligger i
// samma län som den härledda kommunen.
import D from "../../data/kommundata.json";
import G from "../../data/guidedata.json";
import KOMMUNER from "../../data/kommuner.json";
import JN from "../data/jour-narakut.json"; // utdrag ur data/raw (scripts/17-jour-utdrag.mjs), incheckat så att bygget klarar sig utan rådata
const JOUR = JN.jour;
const NARAKUT = JN.narakut;

const perNamn = new Map(KOMMUNER.map((k) => [k.kommun.toLowerCase(), k]));
const adressKommun = (a) => perNamn.get(String(a ?? "").split(",").map((x) => x.trim()).at(-1)?.toLowerCase() ?? "") ?? null;
export const FLYTTADE = [];
if (!G._jourplats) {
  G._jourplats = true;
  for (const j of [...(JOUR.enheter ?? []), ...(NARAKUT.enheter ?? [])]) {
    const ka = adressKommun(j.Address);
    const rad = G.narakutEllerJour?.lista?.find((x) => x.namn === j.Heading);
    if (!ka || !rad || rad.kommun === ka.kommun || rad.lan !== ka.lan || FLYTTADE.some((f) => f.namn === j.Heading)) continue;
    const fran = KOMMUNER.find((k) => k.kommun === rad.kommun);
    FLYTTADE.push({ namn: j.Heading, fran: rad.kommun, till: ka.kommun });
    rad.kommun = ka.kommun;
    const lf = D.kommun[fran?.kommunkod]?.jour, lt = D.kommun[ka.kommunkod]?.jour;
    const i = lf?.findIndex((x) => x.namn === j.Heading) ?? -1;
    if (i >= 0 && lt) lt.push(...lf.splice(i, 1));
  }
}
