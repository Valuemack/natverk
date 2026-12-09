// "Det som sticker ut" på ortssidorna. Varje meningstyp räknas fram för alla orter, och bara de orter där
// värdet är mest extremt får meningen (högst MAX_PER_TYP sidor per typ). Ingen ort får en mening som inte
// gäller just den, och ingen meningstyp blir en mall på många sidor.
import {
  PLATSER, AKTUELLA, MED_STAT, normalNu, avvikelse, vardeFore, sasongsdag, sasongsdagText, sasongText, datumText,
  cm, st, tal, stor, P0, P1, rang, HALV_NU, halvText, KOMMUNER, avstandKm, MANADER,
} from "./site.js";

const MAX_PER_TYP = 5; // 5 av 165 indexerbara sidor = 3 %
const julAr = (x) => (x.stat?.vitJul && (x.stat.antalSasonger ?? 0) >= 10 ? x.stat.vitJul.andel : null);
const sasongNu = +UPPDATERAD_AR();
const MAX_DATUM = AKTUELLA.map((s) => s.senaste.datum).sort().at(-1);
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
// Svit av vita eller gröna jular i rad (bryts av annat utfall eller av ett år som saknas i serien).
const julSvit = (x) => {
  const j = (x.stat?.sasonger ?? []).filter((v) => v.julCm != null).sort((a, b) => b.s - a.s);
  if (!j.length) return null;
  const vit = j[0].julCm >= 1;
  let n = 0;
  for (const [i, v] of j.entries()) { if ((v.julCm >= 1) === vit && (i === 0 || j[i - 1].s - v.s === 1)) n++; else break; }
  return { n, vit, senast: j[0].s };
};
// Närmaste andra station med färsk mätning inom 25 km.
const granne = (x) => {
  if (!x.aktuell || x.senaste.datum !== MAX_DATUM) return null;
  const g = AKTUELLA.filter((y) => y.id !== x.id && y.senaste.datum === MAX_DATUM).map((y) => ({ s: y, km: avstandKm(x, y) })).filter((y) => y.km <= 25).sort((a, b) => a.km - b.km)[0];
  return g ? { ...g, diff: g.s.senaste.cm - x.senaste.cm } : null;
};
// Median av snödagar per vinter bland länets stationer med minst tio fullständiga vintrar.
const lanMedianCache = new Map();
const lanMedian = (x) => {
  if (!lanMedianCache.has(x.lan)) { const v = MED_STAT.filter((y) => y.lan === x.lan && lang(y) && y.stat.snodagarPerSasong != null).map((y) => y.stat.snodagarPerSasong).sort((a, b) => a - b); lanMedianCache.set(x.lan, v.length >= 3 ? v[v.length >> 1] : null); }
  return lanMedianCache.get(x.lan);
};
const tidigast = (x) => { const v = (x.stat?.sasonger ?? []).filter((y) => y.forsta).map((y) => ({ datum: y.forsta, dag: sasongsdag(y.forsta) })).sort((a, b) => a.dag - b.dag); return v[0] ?? null; };
const senast = (x) => { const v = (x.stat?.sasonger ?? []).filter((y) => y.sista).map((y) => ({ datum: y.sista, dag: sasongsdag(y.sista) })).sort((a, b) => b.dag - a.dag); return v[0] ?? null; };
const julAret = (x) => (x.stat?.sasonger ?? []).find((v) => v.s === sasongNu - 1 && v.julCm != null) ?? null;
const kort = (x) => (x.stat?.antalSasonger ?? 0) >= 5 && x.stat.antalSasonger < 10 && (x.stat.sasonger?.length ?? 0) >= 5;
const forstaAr = (x) => sasongText(Math.min(...x.stat.sasonger.map((v) => v.s)));
const langGranne = (x) => MED_STAT.filter((y) => y.id !== x.id && lang(y) && y.stat.snodagarPerSasong != null).map((y) => ({ s: y, km: avstandKm(x, y) })).filter((y) => y.km <= 40).sort((a, b) => a.km - b.km)[0] ?? null;
const sparKm = (p) => KOMMUNER.flatMap((k) => k.spar).filter((t) => avstandKm(p.s, t) <= 15).reduce((a, t) => a + t.km, 0);

// Varje typ: värde per ort (null = gäller inte), riktning och mening.
const TYPER = [
  { id: "mestIdag", v: (p) => (p.s.aktuell && p.s.senaste.cm >= 1 ? p.s.senaste.cm : null),
    t: (p) => `Med ${cm(p.s.senaste.cm)} ligger ${p.namn} på plats ${rang(p.s, AKTUELLA).plats} av ${tal(AKTUELLA.length)} mätstationer i landet just nu.` },
  { id: "overNormal", pool: Infinity, v: (p) => { const a = avvikelse(p.s); return lang(p.s) && a != null && a >= 10 ? a : null; },
    t: (p) => `Snötäcket är ${cm(avvikelse(p.s))} djupare än vad som är normalt här ${halvText(HALV_NU)}, där mediandjupet under ${p.s.stat.antalSasonger} fullständigt mätta vintrar sedan ${P0} är ${cm(normalNu(p.s).medianCm)}.` },
  { id: "underNormal", pool: Infinity, v: (p) => { const a = avvikelse(p.s); return lang(p.s) && a != null && a <= -5 ? -a : null; },
    t: (p) => `Just nu saknas ${cm(-avvikelse(p.s))} mot ett normalt snötäcke för perioden ${halvText(HALV_NU)} – stationen mäter ${cm(p.s.senaste.cm)} mot normalt ${cm(normalNu(p.s).medianCm)}.` },
  { id: "barmark", pool: Infinity, v: (p) => (lang(p.s) && p.s.aktuell && p.s.senaste.cm < 1 && normalNu(p.s)?.andelSno >= 50 ? normalNu(p.s).andelSno : null),
    t: (p) => `Marken är bar, fast det brukar ligga snö ${normalNu(p.s).andelSno} procent av dagarna under ${halvText(HALV_NU)}.` },
  { id: "okatVecka", pool: Infinity, v: (p) => { const f = vardeFore(p.s, 7); return f != null && p.s.senaste.cm - f >= 5 ? p.s.senaste.cm - f : null; },
    t: (p) => `Snödjupet har vuxit med ${cm(p.s.senaste.cm - vardeFore(p.s, 7))} på en vecka, från ${cm(vardeFore(p.s, 7))}.` },
  { id: "minskatVecka", pool: Infinity, v: (p) => { const f = vardeFore(p.s, 7); return f != null && f - p.s.senaste.cm >= 5 ? f - p.s.senaste.cm : null; },
    t: (p) => `Snötäcket har minskat med ${cm(vardeFore(p.s, 7) - p.s.senaste.cm)} den senaste veckan; för sju dagar sedan låg ${cm(vardeFore(p.s, 7))}.` },
  { id: "tidigSno", pool: Infinity, v: (p) => { const f = p.s.sasong?.forstaSno, n = p.s.stat?.forstaSnodag; return lang(p.s) && f && n != null && n - sasongsdag(f) >= 10 ? n - sasongsdag(f) : null; },
    t: (p) => `Vinterns första snö kom ${datumText(p.s.sasong.forstaSno, true)}, ${st(Math.round(p.s.stat.forstaSnodag - sasongsdag(p.s.sasong.forstaSno)), "dag", "dagar")} före mediandatumet ${sasongsdagText(p.s.stat.forstaSnodag)}.` },
  { id: "senSno", pool: Infinity, v: (p) => { const n = p.s.stat?.forstaSnodag, nu = sasongsdag(p.s.senaste?.datum ?? "2000-08-01"); return lang(p.s) && p.s.aktuell && !p.s.sasong?.forstaSno && n != null && nu - n >= 7 ? nu - n : null; },
    t: (p) => `Här har det ännu inte legat någon snö i vinter, trots att första snötäcket brukar komma runt ${sasongsdagText(p.s.stat.forstaSnodag)}.` },
  { id: "flestSnodagar", pool: 6, v: snodagarP => snodagar(snodagarP.s),
    t: (p) => `En normal vinter har ${p.namn} snö på marken ${st(snodagar(p.s), "dag", "dagar")} – det är bland de högsta värdena av alla orter på snödjupet.se.` },
  { id: "farstSnodagar", pool: 6, v: (p) => { const v = snodagar(p.s); return v != null ? -v : null; },
    t: (p) => `Snön är en gäst här: en normal vinter (median av ${p.s.stat.antalSasonger} fullständigt mätta vintrar sedan ${P0}) ger bara ${st(snodagar(p.s), "dag", "dagar")} med snötäcke.` },
  { id: "vitJulSaker", pool: Infinity, v: (p) => (julAr(p.s) >= 85 ? julAr(p.s) : null),
    t: (p) => (p.s.stat.vitJul.andel === 100 ? `Vit jul är regel här: julaftonsmätningen har visat snö alla ${p.s.stat.vitJul.ar} år i serien.` : `Vit jul är nästan en självklarhet – julaftonsmätningen har visat snö ${p.s.stat.vitJul.andel} procent av åren.`) },
  { id: "vitJulSallsynt", pool: Infinity, v: (p) => { const a = julAr(p.s); return a != null && a <= 30 ? -a : null; },
    t: (p) => `Bara ${p.s.stat.vitJul.andel} procent av jularna i mätserien har varit vita, så en snöig julafton här är ett undantag.` },
  { id: "rekordHogt", pool: 6, v: (p) => (lang(p.s) ? p.s.stat?.rekord?.cm ?? null : null),
    t: (p) => `Arkivets största snödjup för stationen, ${cm(p.s.stat.rekord.cm)} den ${datumText(p.s.stat.rekord.datum)}, hör till de högsta som mätts vid någon av orterna här.` },
  { id: "rekordNyligen", pool: Infinity, v: (p) => { const r = p.s.stat?.rekord; return (p.s.stat?.antalSasonger ?? 0) >= 20 && (p.s.stat?.arkivFran ?? "9") <= "1990" && r && +r.datum.slice(0, 4) >= sasongNu - 4 ? +r.datum.replace(/-/g, "") : null; },
    t: (p) => `Rekordet är färskt: ${cm(p.s.stat.rekord.cm)} uppmättes så sent som ${datumText(p.s.stat.rekord.datum)}.` },
  { id: "forraSnorik", pool: Infinity, v: (p) => { const f = forraVintern(p.s), v = p.s.stat?.sasonger ?? []; return f && v.length >= 20 && f.maxCm >= Math.max(...v.map((x) => x.maxCm)) ? f.maxCm : null; },
    t: (p) => `Förra vintern, ${sasongText(sasongNu - 1)}, blev den snörikaste i hela serien från ${sasongText(Math.min(...p.s.stat.sasonger.map((x) => x.s)))} med ${cm(forraVintern(p.s).maxCm)} som mest.` },
  { id: "forraSnofattig", pool: Infinity, v: (p) => { const f = forraVintern(p.s), v = p.s.stat?.sasonger ?? []; return f && v.length >= 20 && f.snodagar <= Math.min(...v.map((x) => x.snodagar)) ? -f.snodagar : null; },
    t: (p) => `Vintern ${sasongText(sasongNu - 1)} gav färre snödagar än någon annan fullständigt mätt vinter sedan ${sasongText(Math.min(...p.s.stat.sasonger.map((x) => x.s)))}: ${tal(forraVintern(p.s).snodagar)}.` },
  { id: "trendNed", pool: Infinity, v: (p) => { const t = trend(p.s); return t && t.diff <= -10 ? -t.diff : null; },
    t: (p) => { const t = trend(p.s); return `Vintrarna har krympt: de tio senaste hade i snitt ${t.sist} snödagar, mot ${t.forst} under de tio första vintrarna i serien (från ${sasongText(t.fran)}).`; } },
  { id: "trendUpp", pool: Infinity, v: (p) => { const t = trend(p.s); return t && t.diff >= 0 ? t.diff + 1 : null; },
    t: (p) => { const t = trend(p.s); return `Till skillnad från de flesta stationer med lika lång mätserie har snödagarna inte minskat här – ${t.sist} per vinter under det senaste decenniet mot ${t.forst} i början av serien.`; } },
  { id: "hogtBelagen", pool: 6, v: (p) => p.s.hojd,
    t: (p) => `Mätplatsen ligger ${tal(p.s.hojd)} meter över havet, högre än nästan alla andra stationer som har en egen sida här.` },
  { id: "kvarLange", pool: 6, v: (p) => (lang(p.s) ? p.s.stat?.sistaSnodag ?? null : null),
    t: (p) => `Snön ligger kvar länge: det sista snötäcket försvinner normalt först runt ${sasongsdagText(p.s.stat.sistaSnodag)}.` },
  { id: "aldstArkiv", pool: 6, v: (p) => { const a = p.s.stat?.arkivFran; return a && (p.s.stat.antalSasonger ?? 0) >= 20 ? -Date.parse(a) : null; },
    t: (p) => `Mätserien är en av de längsta: SMHI:s kontrollerade arkiv för platsen börjar ${datumText(p.s.stat.arkivFran)}.` },
  { id: "mestSpar", pool: 4, v: (p) => { const v = sparKm(p); return v >= 20 ? v : null; },
    t: (p) => `Inom femton kilometer från mätplatsen finns ${tal(Math.round(sparKm(p)))} km namngivna skidspår i OpenStreetMap, en av de fyra största spårmängderna bland orterna på sajten.` },
  { id: "manadsSno", pool: Infinity, v: (p) => { const m = p.s.stat?.manad?.[11]; return lang(p.s) && m && m.andelSno >= 20 && m.andelSno <= 60 ? -Math.abs(m.andelSno - 50) : null; },
    t: (p) => `December är ett lotteri här: snö ligger ungefär ${p.s.stat.manad[11].andelSno} procent av decemberdagarna, så samma datum kan vara vitt ett år och grönt nästa.` },
  // ---- Djup snö (dagar med minst 10/25/50 cm, ur SMHI:s kontrollerade arkiv)
  { id: "halvmeter", pool: Infinity, v: (p) => (lang(p.s) && p.s.stat.dagar50 >= 30 ? p.s.stat.dagar50 : null),
    t: (p) => `En normal vinter ligger minst en halvmeter snö på marken vid stationen i ${st(p.s.stat.dagar50, "dag", "dagar")}.` },
  { id: "kvartsmeter", pool: Infinity, v: (p) => (lang(p.s) && p.s.stat.dagar25 >= 20 && p.s.stat.dagar50 < 30 ? p.s.stat.dagar25 : null),
    t: (p) => `Minst 25 cm snö ligger normalt kvar i ${st(p.s.stat.dagar25, "dag", "dagar")} per vinter, och minst 10 cm i ${st(p.s.stat.dagar10, "dag", "dagar")}.` },
  { id: "tioTidigt", pool: Infinity, v: (p) => (lang(p.s) && p.s.stat.forsta10Dag != null ? -p.s.stat.forsta10Dag : null),
    t: (p) => `Ett snötäcke på minst 10 cm brukar finnas här från runt ${sasongsdagText(p.s.stat.forsta10Dag)}, räknat som median över vintrarna som nådde dit.` },
  { id: "sallanTio", pool: Infinity, v: (p) => { const a = p.s.stat?.antalSasonger ?? 0, n = p.s.stat?.vintrar10; return a >= 10 && n != null && n / a <= 0.5 ? -n / a : null; },
    t: (p) => `Bara ${tal(p.s.stat.vintrar10)} av ${tal(p.s.stat.antalSasonger)} fullständigt mätta vintrar har gett minst 10 cm snö vid stationen någon gång.` },
  // ---- Typer som också passar stationer utan extrema värden (absoluta trösklar)
  { id: "motLanet", pool: Infinity, v: (p) => { const n = snodagar(p.s), l = lanMedian(p.s); return n != null && l && l >= 10 && Math.abs(n - l) / l >= 0.25 ? Math.abs(n - l) / l : null; },
    t: (p) => `En normal vinter ligger snö här ${st(snodagar(p.s), "dag", "dagar")}, mot ${tal(lanMedian(p.s))} vid medianstationen i ${p.s.lan}.` },
  { id: "tidigastIserien", pool: Infinity, v: (p) => { const f = tidigast(p.s); return f && lang(p.s) && f.dag <= 105 ? -f.dag : null; },
    t: (p) => `Den tidigaste morgonen med snö på marken under de fullständigt mätta vintrarna var ${datumText(tidigast(p.s).datum)}.` },
  { id: "senastIserien", pool: Infinity, v: (p) => { const f = senast(p.s); return f && lang(p.s) && f.dag >= 230 ? f.dag : null; },
    t: (p) => `Den senaste morgonen med snö på marken under de fullständigt mätta vintrarna var ${datumText(senast(p.s).datum)}.` },
  { id: "forraJulVit", pool: Infinity, v: (p) => { const j = julAret(p.s); return j && j.julCm >= 1 && (julAr(p.s) ?? 100) <= 60 ? j.julCm : null; },
    t: (p) => `Julafton ${julAret(p.s).s} var vit här, med ${cm(julAret(p.s).julCm)} på morgonen, fast stationen bara har vit jul ${julAr(p.s)} procent av åren.` },
  { id: "forraMaxMotNormal", pool: Infinity, v: (p) => { const f = forraVintern(p.s), m = p.s.stat?.medianMaxCm; return f && lang(p.s) && m >= 10 && (f.maxCm >= m * 1.5 || f.maxCm <= m * 0.5) ? Math.abs(f.maxCm - m) / m : null; },
    t: (p) => `Som mest låg ${cm(forraVintern(p.s).maxCm)} snö förra vintern, mot ${cm(p.s.stat.medianMaxCm)} som största djup en normal vinter.` },
  { id: "senastVitJul", pool: Infinity, v: (p) => { const j = (p.s.stat?.sasonger ?? []).filter((v) => v.julCm >= 1).sort((a, b) => b.s - a.s)[0]; const g = sasongNu - 1 - j?.s; return j && lang(p.s) && g >= 3 && g <= 4 ? g : null; },
    t: (p) => `Senaste vita julen vid stationen var ${(p.s.stat.sasonger.filter((v) => v.julCm >= 1).sort((a, b) => b.s - a.s)[0]).s}.` },
  // ---- Stationer med kort mätserie (5–9 fullständigt mätta vintrar): bara påståenden om de vintrar som finns
  { id: "kortSnorikast", pool: Infinity, v: (p) => (kort(p.s) ? Math.max(...p.s.stat.sasonger.map((x) => x.maxCm)) : null),
    t: (p) => { const v = [...p.s.stat.sasonger].sort((a, b) => b.maxCm - a.maxCm)[0]; return `Av de ${tal(p.s.stat.antalSasonger)} vintrar som är fullständigt mätta sedan ${forstaAr(p.s)} gav ${sasongText(v.s)} mest snö, ${cm(v.maxCm)} den ${datumText(v.maxDatum)}.`; } },
  { id: "kortForra", pool: Infinity, v: (p) => { const f = forraVintern(p.s); return kort(p.s) && f && p.s.stat.snodagarPerSasong != null && f.snodagar !== p.s.stat.snodagarPerSasong ? Math.abs(f.snodagar - p.s.stat.snodagarPerSasong) : null; },
    t: (p) => { const f = forraVintern(p.s), m = p.s.stat.snodagarPerSasong; return `Förra vintern låg snö här ${st(f.snodagar, "dag", "dagar")}, ${f.snodagar > m ? "fler" : "färre"} än medianen på ${tal(m)} för de mätta vintrarna.`; } },
  { id: "kortJul", pool: Infinity, v: (p) => { const j = kort(p.s) ? p.s.stat.sasonger.filter((v) => v.julCm != null) : []; return j.length >= 5 ? j.filter((v) => v.julCm >= 1).length + 1 : null; },
    t: (p) => { const j = p.s.stat.sasonger.filter((v) => v.julCm != null), vita = j.filter((v) => v.julCm >= 1); const fran = Math.min(...j.map((v) => v.s)); return vita.length === j.length ? `Alla ${tal(j.length)} julaftnar som mätts här sedan ${fran} har varit vita.` : vita.length ? `${tal(vita.length)} av de ${tal(j.length)} julaftnar som mätts här sedan ${fran} har varit vita, senast ${Math.max(...vita.map((v) => v.s))}.` : `Ingen av de ${tal(j.length)} julaftnar som mätts här sedan ${fran} har varit vit.`; } },
  { id: "kortTio", pool: Infinity, v: (p) => (kort(p.s) && p.s.stat.dagar10 != null ? p.s.stat.dagar10 + 1 : null),
    t: (p) => `Medianvintern i serien har haft minst 10 cm snö i ${st(p.s.stat.dagar10, "dag", "dagar")}, och ${p.s.stat.vintrar10 === p.s.stat.antalSasonger ? `alla ${tal(p.s.stat.antalSasonger)} vintrarna` : `${tal(p.s.stat.vintrar10)} av ${tal(p.s.stat.antalSasonger)} vintrar`} nådde den nivån någon gång.` },
  { id: "kortTidigast", pool: Infinity, v: (p) => { const f = kort(p.s) ? tidigast(p.s) : null; return f ? -f.dag : null; },
    t: (p) => `Tidigast under de mätta vintrarna låg det snö ${datumText(tidigast(p.s).datum)}.` },
  { id: "kortGranne", pool: Infinity, v: (p) => { const g = kort(p.s) ? langGranne(p.s) : null; return g ? -g.km : null; },
    t: (p) => { const g = langGranne(p.s); return `Närmaste station med minst tio mätta vintrar är ${g.s.namn}, ${tal(Math.round(g.km))} km bort, där snön ligger ${st(g.s.stat.snodagarPerSasong, "dag", "dagar")} en normal vinter.`; } },
  // ---- Jul, grannar, länet och förra vintern
  { id: "julSvit", pool: Infinity, v: (p) => { const j = julSvit(p.s); return j && j.n >= 5 ? j.n : null; },
    t: (p) => { const j = julSvit(p.s); return `Julafton har varit ${j.vit ? "vit" : "grön"} ${tal(j.n)} år i rad vid stationen, senast ${j.senast}.`; } },
  { id: "grannSkillnad", pool: Infinity, v: (p) => { const g = granne(p.s); return g && Math.abs(g.diff) >= 15 ? Math.abs(g.diff) : null; },
    t: (p) => { const g = granne(p.s); return `Grannstationen ${g.s.namn}, ${tal(Math.round(g.km))} km bort, mätte ${cm(g.s.senaste.cm)} i morse, alltså ${cm(Math.abs(g.diff))} ${g.diff > 0 ? "mer" : "mindre"} än här.`; } },
  { id: "lanetsMest", pool: Infinity, v: (p) => { const r = p.s.aktuell && p.s.senaste.cm >= 1 ? rang(p.s, AKTUELLA.filter((x) => x.lan === p.s.lan)) : null; return r?.plats === 1 && r.av >= 3 && p.s.senaste.cm >= 10 ? p.s.senaste.cm : null; },
    t: (p) => `Ingen annan station i ${p.s.lan} hade mer snö vid morgonens mätning.` },
  { id: "forraMotNormal", pool: Infinity, v: (p) => { const f = forraVintern(p.s), n = snodagar(p.s); return f && n && n >= 20 && (f.snodagar >= n * 1.3 || f.snodagar <= n * 0.7) ? Math.abs(f.snodagar - n) : null; },
    t: (p) => `Förra vintern, ${sasongText(sasongNu - 1)}, gav ${st(forraVintern(p.s).snodagar, "dag", "dagar")} med snö mot normalt ${tal(snodagar(p.s))}.` },
  { id: "langSasong", pool: 6, v: (p) => (lang(p.s) && p.s.stat.forstaSnodag != null && p.s.stat.sistaSnodag != null ? p.s.stat.sistaSnodag - p.s.stat.forstaSnodag : null),
    t: (p) => `Snösäsongen är bland de längsta: från första snön runt ${sasongsdagText(p.s.stat.forstaSnodag)} till sista runt ${sasongsdagText(p.s.stat.sistaSnodag)} går normalt ${tal(Math.round(p.s.stat.sistaSnodag - p.s.stat.forstaSnodag))} dagar.` },
  { id: "spridning", pool: Infinity, v: (p) => { const v = p.s.stat?.sasonger ?? []; if (v.length < 10) return null; const d = Math.max(...v.map((x) => x.maxCm)) - Math.min(...v.map((x) => x.maxCm)); return d >= 40 ? d : null; },
    t: (p) => { const v = [...p.s.stat.sasonger].sort((a, b) => b.maxCm - a.maxCm); return `Vintrarna skiljer sig mycket: ${sasongText(v[0].s)} gav som mest ${cm(v[0].maxCm)}, ${sasongText(v.at(-1).s)} bara ${cm(v.at(-1).maxCm)}.`; } },
];

/** id → Map(plats.slug → mening). */
// Fördelning: typer med relativa påståenden ("bland de högsta") väljer bara bland de POOL mest extrema orterna.
// Typer med absoluta trösklar (pool: Infinity) kan ges till vilken ort som helst som klarar tröskeln. Inom poolen
// går meningen först till orter som har minst text hittills, så att fler sidor får något eget.
const UTFALL = new Map();
const antalFor = (slug) => UTFALL.get(slug)?.length ?? 0;
const kandidater = TYPER.map((typ) => ({
  typ,
  kand: PLATSER.map((p) => ({ p, v: typ.v(p) })).filter((x) => x.v != null && Number.isFinite(x.v)).sort((a, b) => b.v - a.v).slice(0, typ.pool ?? MAX_PER_TYP),
}));
// Typer med få kandidater först, så att de sällsynta meningarna inte trängs undan.
kandidater.sort((a, b) => a.kand.length - b.kand.length);
for (const { typ, kand } of kandidater) {
  const valda = [...kand].sort((a, b) => antalFor(a.p.slug) - antalFor(b.p.slug) || b.v - a.v).slice(0, MAX_PER_TYP);
  for (const x of valda) {
    if (antalFor(x.p.slug) >= 4) continue;
    const m = UTFALL.get(x.p.slug) ?? [];
    m.push({ id: typ.id, text: typ.t(x.p) });
    UTFALL.set(x.p.slug, m);
  }
}
// Samma ordning på sidan som i TYPER-listan (dagens läge först, sedan statistik).
const ordning = new Map(TYPER.map((t, i) => [t.id, i]));
for (const m of UTFALL.values()) m.sort((a, b) => ordning.get(a.id) - ordning.get(b.id));
export const lyftFor = (p) => UTFALL.get(p.slug) ?? [];
export const LYFT_TYPER = TYPER.length;
