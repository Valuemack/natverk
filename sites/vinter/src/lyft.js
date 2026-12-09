// "Det som sticker ut" på ortssidorna. Varje meningstyp räknas fram för alla orter, och bara de orter där
// värdet är mest extremt får meningen (högst MAX_PER_TYP sidor per typ). Ingen ort får en mening som inte
// gäller just den, och ingen meningstyp blir en mall på många sidor.
import {
  PLATSER, AKTUELLA, MED_STAT, normalNu, avvikelse, vardeFore, sasongsdag, sasongsdagText, sasongText, datumText,
  cm, st, tal, P0, P1, rang, HALV_NU, halvText, KOMMUNER, avstandKm, MANADER,
} from "./site.js";

const MAX_PER_TYP = 4; // 4 av ~140 ortssidor = under 3 %
const julAr = (x) => (x.stat?.vitJul && (x.stat.antalSasonger ?? 0) >= 10 ? x.stat.vitJul.andel : null);
const sasongNu = +UPPDATERAD_AR();
function UPPDATERAD_AR() { const d = AKTUELLA.map((s) => s.senaste.datum).sort().at(-1); return +d.slice(5, 7) >= 8 ? d.slice(0, 4) : +d.slice(0, 4) - 1; }
const lang = (x) => (x.stat?.antalSasonger ?? 0) >= 10;
const snodagar = (x) => (lang(x) ? x.stat.snodagarPerSasong ?? null : null);
const forraVintern = (x) => x.stat?.sasonger?.find((v) => v.s === sasongNu - 1) ?? null;
const trend = (x) => {
  const v = x.stat?.sasonger ?? [];
  if (v.length < 24) return null;
  const sorterade = [...v].sort((a, b) => a.s - b.s);
  if (sorterade.at(-1).s < sasongNu - 2) return null; // serien måste nå fram till de senaste vintrarna
  const forst = sorterade.slice(0, 10), sist = sorterade.slice(-10);
  const m = (a) => a.reduce((t, y) => t + y.snodagar, 0) / a.length;
  return { forst: Math.round(m(forst)), sist: Math.round(m(sist)), diff: Math.round(m(sist) - m(forst)), fran: forst[0].s, till: sist.at(-1).s };
};
const sparKm = (p) => KOMMUNER.flatMap((k) => k.spar).filter((t) => avstandKm(p.s, t) <= 15).reduce((a, t) => a + t.km, 0);

// Varje typ: värde per ort (null = gäller inte), riktning och mening.
const TYPER = [
  { id: "mestIdag", v: (p) => (p.s.aktuell && p.s.senaste.cm >= 1 ? p.s.senaste.cm : null),
    t: (p) => `Med ${cm(p.s.senaste.cm)} ligger ${p.namn} på plats ${rang(p.s, AKTUELLA).plats} av ${tal(AKTUELLA.length)} mätstationer i landet just nu.` },
  { id: "overNormal", v: (p) => { const a = avvikelse(p.s); return lang(p.s) && a != null && a >= 10 ? a : null; },
    t: (p) => `Snötäcket är ${cm(avvikelse(p.s))} djupare än vad som är normalt här ${halvText(HALV_NU)}, där mediandjupet under ${p.s.stat.antalSasonger} fullständigt mätta vintrar sedan ${P0} är ${cm(normalNu(p.s).medianCm)}.` },
  { id: "underNormal", v: (p) => { const a = avvikelse(p.s); return lang(p.s) && a != null && a <= -5 ? -a : null; },
    t: (p) => `Just nu saknas ${cm(-avvikelse(p.s))} mot ett normalt snötäcke för perioden ${halvText(HALV_NU)} – stationen mäter ${cm(p.s.senaste.cm)} mot normalt ${cm(normalNu(p.s).medianCm)}.` },
  { id: "barmark", v: (p) => (lang(p.s) && p.s.aktuell && p.s.senaste.cm < 1 && normalNu(p.s)?.andelSno >= 50 ? normalNu(p.s).andelSno : null),
    t: (p) => `Marken är bar, fast det brukar ligga snö ${normalNu(p.s).andelSno} procent av dagarna under ${halvText(HALV_NU)}.` },
  { id: "okatVecka", v: (p) => { const f = vardeFore(p.s, 7); return f != null && p.s.senaste.cm - f >= 5 ? p.s.senaste.cm - f : null; },
    t: (p) => `Snödjupet har vuxit med ${cm(p.s.senaste.cm - vardeFore(p.s, 7))} på en vecka, från ${cm(vardeFore(p.s, 7))}.` },
  { id: "minskatVecka", v: (p) => { const f = vardeFore(p.s, 7); return f != null && f - p.s.senaste.cm >= 5 ? f - p.s.senaste.cm : null; },
    t: (p) => `Tövädret har tagit ${cm(vardeFore(p.s, 7) - p.s.senaste.cm)} av snötäcket den senaste veckan; för sju dagar sedan låg ${cm(vardeFore(p.s, 7))}.` },
  { id: "tidigSno", v: (p) => { const f = p.s.sasong?.forstaSno, n = p.s.stat?.forstaSnodag; return lang(p.s) && f && n != null && n - sasongsdag(f) >= 10 ? n - sasongsdag(f) : null; },
    t: (p) => `Vinterns första snö kom ${datumText(p.s.sasong.forstaSno, true)}, ${st(Math.round(p.s.stat.forstaSnodag - sasongsdag(p.s.sasong.forstaSno)), "dag", "dagar")} före mediandatumet ${sasongsdagText(p.s.stat.forstaSnodag)}.` },
  { id: "senSno", v: (p) => { const n = p.s.stat?.forstaSnodag, nu = sasongsdag(p.s.senaste?.datum ?? "2000-08-01"); return lang(p.s) && p.s.aktuell && !p.s.sasong?.forstaSno && n != null && nu - n >= 7 ? nu - n : null; },
    t: (p) => `Här har det ännu inte legat någon snö i vinter, trots att första snötäcket brukar komma runt ${sasongsdagText(p.s.stat.forstaSnodag)}.` },
  { id: "flestSnodagar", v: snodagarP => snodagar(snodagarP.s),
    t: (p) => `En normal vinter har ${p.namn} snö på marken ${st(snodagar(p.s), "dag", "dagar")} – det är bland de högsta värdena av alla orter på snödjupet.se.` },
  { id: "farstSnodagar", v: (p) => { const v = snodagar(p.s); return v != null ? -v : null; },
    t: (p) => `Snön är en gäst här: en normal vinter (median av ${p.s.stat.antalSasonger} fullständigt mätta vintrar sedan ${P0}) ger bara ${st(snodagar(p.s), "dag", "dagar")} med snötäcke.` },
  { id: "vitJulSaker", v: (p) => julAr(p.s),
    t: (p) => (p.s.stat.vitJul.andel === 100 ? `Vit jul är regel här: julaftonsmätningen har visat snö alla ${p.s.stat.vitJul.ar} år i serien.` : `Vit jul är nästan en självklarhet – julaftonsmätningen har visat snö ${p.s.stat.vitJul.andel} procent av åren.`) },
  { id: "vitJulSallsynt", v: (p) => { const a = julAr(p.s); return a != null ? -a : null; },
    t: (p) => `Bara ${p.s.stat.vitJul.andel} procent av jularna i mätserien har varit vita, så en snöig julafton här är ett undantag.` },
  { id: "rekordHogt", v: (p) => (lang(p.s) ? p.s.stat?.rekord?.cm ?? null : null),
    t: (p) => `Arkivets största snödjup för stationen, ${cm(p.s.stat.rekord.cm)} den ${datumText(p.s.stat.rekord.datum)}, hör till de högsta som mätts vid någon av orterna här.` },
  { id: "rekordNyligen", v: (p) => { const r = p.s.stat?.rekord; return (p.s.stat?.antalSasonger ?? 0) >= 20 && (p.s.stat?.arkivFran ?? "9") <= "1990" && r && +r.datum.slice(0, 4) >= sasongNu - 4 ? +r.datum.replace(/-/g, "") : null; },
    t: (p) => `Rekordet är färskt: ${cm(p.s.stat.rekord.cm)} uppmättes så sent som ${datumText(p.s.stat.rekord.datum)}.` },
  { id: "forraSnorik", v: (p) => { const f = forraVintern(p.s), v = p.s.stat?.sasonger ?? []; return f && v.length >= 20 && f.maxCm >= Math.max(...v.map((x) => x.maxCm)) ? f.maxCm : null; },
    t: (p) => `Förra vintern, ${sasongText(sasongNu - 1)}, blev den snörikaste i hela trettioårsserien med ${cm(forraVintern(p.s).maxCm)} som mest.` },
  { id: "forraSnofattig", v: (p) => { const f = forraVintern(p.s), v = p.s.stat?.sasonger ?? []; return f && v.length >= 20 && f.snodagar <= Math.min(...v.map((x) => x.snodagar)) ? -f.snodagar : null; },
    t: (p) => `Vintern ${sasongText(sasongNu - 1)} gav färre snödagar än någon annan vinter sedan ${P0}: ${tal(forraVintern(p.s).snodagar)}.` },
  { id: "trendNed", v: (p) => { const t = trend(p.s); return t && t.diff <= -10 ? -t.diff : null; },
    t: (p) => { const t = trend(p.s); return `Vintrarna har krympt: de tio senaste hade i snitt ${t.sist} snödagar, mot ${t.forst} under de tio första vintrarna i serien (från ${sasongText(t.fran)}).`; } },
  { id: "trendUpp", v: (p) => { const t = trend(p.s); return t && t.diff >= 0 ? t.diff + 1 : null; },
    t: (p) => { const t = trend(p.s); return `Till skillnad från de flesta stationer har snödagarna inte minskat här – ${t.sist} per vinter under det senaste decenniet mot ${t.forst} i början av serien.`; } },
  { id: "hogtBelagen", v: (p) => p.s.hojd,
    t: (p) => `Mätplatsen ligger ${tal(p.s.hojd)} meter över havet, högre än nästan alla andra stationer som har en egen sida här.` },
  { id: "kvarLange", v: (p) => (lang(p.s) ? p.s.stat?.sistaSnodag ?? null : null),
    t: (p) => `Snön ligger kvar länge: det sista snötäcket försvinner normalt först runt ${sasongsdagText(p.s.stat.sistaSnodag)}.` },
  { id: "aldstArkiv", v: (p) => { const a = p.s.stat?.arkivFran; return a && (p.s.stat.antalSasonger ?? 0) >= 20 ? -Date.parse(a) : null; },
    t: (p) => `Mätserien är en av de längsta: SMHI:s kontrollerade arkiv för platsen börjar ${datumText(p.s.stat.arkivFran)}.` },
  { id: "mestSpar", v: (p) => { const v = sparKm(p); return v >= 20 ? v : null; },
    t: (p) => `Inom femton kilometer från mätplatsen finns ${tal(Math.round(sparKm(p)))} km namngivna skidspår i OpenStreetMap, en av de fyra största spårmängderna bland orterna på sajten.` },
  { id: "manadsSno", v: (p) => { const m = p.s.stat?.manad?.[11]; return lang(p.s) && m && m.andelSno >= 20 && m.andelSno <= 60 ? -Math.abs(m.andelSno - 50) : null; },
    t: (p) => `December är ett lotteri här: snö ligger ungefär ${p.s.stat.manad[11].andelSno} procent av decemberdagarna, så samma datum kan vara vitt ett år och grönt nästa.` },
];

/** id → Map(plats.slug → mening). */
const UTFALL = new Map();
for (const typ of TYPER) {
  const kand = PLATSER.map((p) => ({ p, v: typ.v(p) })).filter((x) => x.v != null && Number.isFinite(x.v)).sort((a, b) => b.v - a.v);
  kand.slice(0, MAX_PER_TYP).forEach((x, i) => {
    const m = UTFALL.get(x.p.slug) ?? [];
    m.push({ id: typ.id, text: typ.t(x.p) });
    UTFALL.set(x.p.slug, m);
  });
}
export const lyftFor = (p) => UTFALL.get(p.slug) ?? [];
export const LYFT_TYPER = TYPER.length;
