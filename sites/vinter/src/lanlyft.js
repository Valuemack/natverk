// Det som sticker ut per län. Varje meningstyp ges bara till de län där värdet är mest extremt (högst 2 län per typ).
import { LAN, avvikelse, normalNu, median, sasongsdagText, cm, tal, P0, P1 } from "./site.js";

const MAX = 2;
const akt = (l) => l.stationer.filter((s) => s.aktuell);
const stat = (l) => l.stationer.filter((s) => s.stat && s.stat.antalSasonger >= 10 && s.stat.snodagarPerSasong != null);
const med = (a) => (a.length ? median(a) : null);
const andelSno = (l) => { const a = akt(l); return a.length ? a.filter((s) => s.senaste.cm >= 1).length / a.length : null; };
const TYPER = [
  { v: (l) => { const a = akt(l); return a.length >= 3 && a.every((s) => s.senaste.cm >= 1) ? Math.min(...a.map((s) => s.senaste.cm)) : null; },
    t: (l) => `Varenda station i länet har snö just nu – även den med minst, ${akt(l).sort((a, b) => a.senaste.cm - b.senaste.cm)[0].namn}, mäter ${cm(Math.min(...akt(l).map((s) => s.senaste.cm)))}.` },
  { v: (l) => { const a = akt(l); return a.length >= 3 && a.every((s) => s.senaste.cm < 1) ? a.length : null; },
    t: (l) => `Ingen av länets ${tal(akt(l).length)} stationer har snö på morgonens mätning.` },
  { v: (l) => { const a = akt(l).map(avvikelse).filter((x) => x != null); return a.length >= 3 && med(a) >= 3 ? med(a) : null; },
    t: (l) => `Mitt i länet ligger snötäcket ${cm(Math.round(med(akt(l).map(avvikelse).filter((x) => x != null))))} över det normala för årstiden, räknat som median över stationerna.` },
  { v: (l) => { const a = akt(l).map(avvikelse).filter((x) => x != null); return a.length >= 3 && med(a) <= -3 ? -med(a) : null; },
    t: (l) => `Snön ligger under det normala: medianstationen i länet saknar ${cm(-Math.round(med(akt(l).map(avvikelse).filter((x) => x != null))))} mot ett vanligt läge den här tiden.` },
  { v: (l) => { const a = stat(l).map((s) => s.stat.snodagarPerSasong); return a.length >= 3 ? Math.max(...a) - Math.min(...a) : null; },
    t: (l) => { const a = [...stat(l)].sort((x, y) => y.stat.snodagarPerSasong - x.stat.snodagarPerSasong); return `Skillnaderna inom länet är stora: ${a[0].namn} har snö ${a[0].stat.snodagarPerSasong} dagar en normal vinter, ${a.at(-1).namn} bara ${a.at(-1).stat.snodagarPerSasong}.`; } },
  { v: (l) => { const a = stat(l).map((s) => s.stat.vitJul?.andel).filter((x) => x != null); return a.length >= 3 ? med(a) : null; },
    t: (l) => `Vit jul är regel här – medianstationen har haft snö på julaftonsmorgonen ${Math.round(med(stat(l).map((s) => s.stat.vitJul?.andel).filter((x) => x != null)))} procent av åren ${P0}–${P1}.` },
  { v: (l) => { const a = stat(l).map((s) => s.stat.vitJul?.andel).filter((x) => x != null); return a.length >= 3 ? -med(a) : null; },
    t: (l) => `Gröna jular dominerar: i mitten av länets stationer har bara ${Math.round(med(stat(l).map((s) => s.stat.vitJul?.andel).filter((x) => x != null)))} procent av julaftnarna varit vita.` },
  { v: (l) => { const a = stat(l).map((s) => s.stat.forstaSnodag).filter((x) => x != null); return a.length >= 3 ? -med(a) : null; },
    t: (l) => `Snön kommer tidigt – mittvärdet för länets stationer är ${sasongsdagText(med(stat(l).map((s) => s.stat.forstaSnodag).filter((x) => x != null)))}.` },
  { v: (l) => { const a = stat(l).map((s) => s.stat.forstaSnodag).filter((x) => x != null); return a.length >= 3 ? med(a) : null; },
    t: (l) => `Första snötäcket dröjer länge här, till ${sasongsdagText(med(stat(l).map((s) => s.stat.forstaSnodag).filter((x) => x != null)))} vid medianstationen.` },
  { v: (l) => { const a = l.stationer.filter((s) => s.stat?.rekord); return a.length ? Math.max(...a.map((s) => s.stat.rekord.cm)) : null; },
    t: (l) => { const s = [...l.stationer.filter((x) => x.stat?.rekord)].sort((a, b) => b.stat.rekord.cm - a.stat.rekord.cm)[0]; return `Länets högsta snödjup i arkiven är ${cm(s.stat.rekord.cm)}, uppmätt vid ${s.namn} ${s.stat.rekord.datum.slice(0, 4)}.`; } },
  { v: (l) => { const a = l.kommuner.reduce((t, k) => t + k.sparKm, 0); return a >= 50 ? a : null; },
    t: (l) => `Länet har ${tal(Math.round(l.kommuner.reduce((t, k) => t + k.sparKm, 0)))} km längdspår inlagda i OpenStreetMap, flest i ${[...l.kommuner].sort((a, b) => b.sparKm - a.sparKm)[0].namn}.` },
  { v: (l) => { const a = andelSno(l); return a != null && a >= 0.3 && a <= 0.7 ? -Math.abs(a - 0.5) : null; },
    t: (l) => `Snögränsen går rakt genom länet: ${tal(akt(l).filter((s) => s.senaste.cm >= 1).length)} stationer har snö och ${tal(akt(l).filter((s) => s.senaste.cm < 1).length)} har barmark.` },
];
const UT = new Map();
for (const typ of TYPER) {
  LAN.map((l) => ({ l, v: typ.v(l) })).filter((x) => x.v != null && Number.isFinite(x.v)).sort((a, b) => b.v - a.v).slice(0, MAX)
    .forEach(({ l }) => UT.set(l.slug, [...(UT.get(l.slug) ?? []), typ.t(l)]));
}
export const lanLyft = (l) => UT.get(l.slug) ?? [];
