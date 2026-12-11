// "Det som sticker ut" på ortssidorna. Varje meningstyp räknas fram för alla orter, och bara de orter där
// värdet är mest extremt får meningen (högst MAX_PER_TYP sidor per typ). Ingen ort får en mening som inte
// gäller just den, och ingen meningstyp blir en mall på många sidor.
import {
  PLATSER, AKTUELLA, MED_STAT, STATIONER, normalNu, avvikelse, vardeFore, sasongsdag, sasongsdagText, sasongText, datumText,
  cm, st, tal, stor, lista, median, P0, P1, rang, HALV_NU, halvText, KOMMUNER, avstandKm, MANADER,
  vitJulLan, forstaKand } from "./site.js";

// Ägarens regel: samma meningstyp på högst cirka 3 % av sidorna i sidtypen. 4 av 136 ortssidor = 2,9 %.
const MAX_PER_TYP = 4;
const MAX_PER_SIDA = 4;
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
// ---- Hjälp för typerna nedan. Medianer för länet och landet räknas exakt som i tabellen "mot länet och landet" på
// ortssidan (alla stationer med statistik), så att siffrorna i meningarna och tabellen alltid är samma.
const ok5 = (x) => (x.stat?.antalSasonger ?? 0) >= 5;
const lanStatCache = new Map();
const lanStat = (x) => { if (!lanStatCache.has(x.lan)) lanStatCache.set(x.lan, STATIONER.filter((y) => y.lan === x.lan && y.stat)); return lanStatCache.get(x.lan); };
const lm = (x, f) => { const v = lanStat(x).map(f).filter((y) => y != null); return v.length >= 3 ? median(v) : null; };
const lanNamn = (x) => x.lan;
const dagSkillnad = (a, b) => Math.round(a - b);
const forstaLan = (x) => (lang(x) && x.stat.forstaSnodag != null ? lm(x, (y) => y.stat.forstaSnodag) : null);
const sistaLan = (x) => (lang(x) && x.stat.sistaSnodag != null ? lm(x, (y) => y.stat.sistaSnodag) : null);
const maxLan = (x) => (lang(x) && x.stat.medianMaxCm != null ? Math.round(lm(x, (y) => y.stat.medianMaxCm) ?? NaN) : null);
const d25Lan = (x) => (lang(x) && x.stat.dagar25 != null ? Math.round(lm(x, (y) => y.stat.dagar25) ?? NaN) : null);
const julLan = (x) => (julAr(x) != null ? (vitJulLan(x.lan) ?? NaN) : null);
const rekLan = (x) => (lang(x) && x.stat.rekord ? Math.round(lm(x, (y) => y.stat.rekord?.cm) ?? NaN) : null);
const f10Lan = (x) => (lang(x) && x.stat.forsta10Dag != null ? lm(x, (y) => y.stat.forsta10Dag) : null);
const kmT = (g) => `${tal(Math.round(g.km))} km`;
// Halvmånaden då mediandjupet är störst.
const topp = (x) => { const h = x.stat?.halvmanad; if (!h || !ok5(x)) return null; let b = null; h.forEach((y, i) => { if (y && (!b || y.medianCm > b.cm)) b = { h: i, cm: y.medianCm }; }); return b && b.cm > 0 ? b : null; };
const man = (x, m) => (ok5(x) ? x.stat.manad?.[m] ?? null : null);
const N = (x) => x.stat.antalSasonger;
const utanSno = (x) => (x.stat?.sasonger ?? []).filter((v) => !v.forsta);
// Vintrar som mätts varje dag (minst 360 dagar): bara där går det att räkna morgnar utan snö mellan första och sista snön.
const glapp = (x) => { const v = (x.stat?.sasonger ?? []).filter((y) => y.dagar >= 360 && y.forsta && y.sista); return v.length >= 8 ? { m: Math.round(median(v.map((y) => sasongsdag(y.sista) - sasongsdag(y.forsta) + 1 - y.snodagar))), n: v.length } : null; };
const tioLag = (x) => { const v = (x.stat?.sasonger ?? []).filter((y) => y.forsta && y.f10); return v.length >= 5 && ok5(x) ? { m: Math.round(median(v.map((y) => sasongsdag(y.f10) - sasongsdag(y.forsta)))), n: v.length } : null; };
const maxManader = (x) => (x.stat?.sasonger ?? []).filter((v) => v.maxCm >= 1 && v.maxDatum).map((v) => +v.maxDatum.slice(5, 7));
const julMax = (x) => { const v = (x.stat?.sasonger ?? []).filter((y) => y.julCm != null).sort((a, b) => b.julCm - a.julCm || b.s - a.s); return v[0] ?? null; };
// Trender: de tio första mot de tio senaste fullständigt mätta vintrarna (minst 20 vintrar, serien når de senaste åren).
const tioTio = (x, f) => {
  const v = [...(x.stat?.sasonger ?? [])].sort((a, b) => a.s - b.s);
  if (v.length < 20 || v.at(-1).s < sasongNu - 2) return null;
  const a = v.slice(0, 10).map(f).filter((y) => y != null), b = v.slice(-10).map(f).filter((y) => y != null);
  if (a.length < 8 || b.length < 8) return null;
  const m = (z) => z.reduce((t, y) => t + y, 0) / z.length;
  return { forst: m(a), sist: m(b), fran: v[0].s };
};
const forstaTrend = (x) => tioTio(x, (v) => (v.forsta ? sasongsdag(v.forsta) : null));
const sistaTrend = (x) => tioTio(x, (v) => (v.sista ? sasongsdag(v.sista) : null));
const maxTrend = (x) => tioTio(x, (v) => v.maxCm);
const arkivAr = (x) => +(x.stat?.arkivFran ?? "9999").slice(0, 4);
const toppAr = (x) => (x.stat?.toppArkiv ?? []).map((t) => ({ ...t, ar: +t.datum.slice(0, 4) }));
const PERIOD_VINTRAR = P1 - P0;
// Höjd: stationer med egen sida i samma län.
const lanSidor = (x) => PLATSER.filter((p) => p.s.lan === x.lan);
// Snödjupet den 1 december i år mot samma datum de fullständigt mätta vintrarna.
const DEC1 = `${sasongNu}-12-01`;
const dec1 = (x) => {
  if (MAX_DATUM < DEC1) return null;
  const nu = x.serie.find(([d]) => d === DEC1)?.[1];
  const v = (x.stat?.sasonger ?? []).filter((y) => y.s < sasongNu && y.p?.["12-01"] != null).map((y) => ({ s: y.s, cm: y.p["12-01"] }));
  return nu != null && v.length >= 8 ? { nu, v } : null;
};
// Snö på ett visst datum (1:a eller 15:e) de fullständigt mätta vintrarna, som raden "Snö, antal vintrar" på sidan.
const punkt = (x, k) => { const v = (x.stat?.sasonger ?? []).filter((y) => y.p && Object.keys(y.p).length >= 8 && y.p[k] != null).map((y) => y.p[k]); return v.length ? { k: v.filter((y) => y >= 1).length, n: v.length, max: Math.max(...v) } : null; };
const snodagarLan = (x) => MED_STAT.filter((y) => y.lan === x.lan && lang(y) && y.stat.snodagarPerSasong != null);

// Varje typ: värde per ort (null = gäller inte), riktning och mening.
const TYPER = [
  { id: "mestIdag", pool: 6, v: (p) => (p.s.aktuell && p.s.senaste.cm >= 1 ? p.s.senaste.cm : null),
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
  { id: "senSno", pool: Infinity, v: (p) => { const n = p.s.stat?.forstaSnodag, nu = sasongsdag(p.s.senaste?.datum ?? "2000-08-01"); return lang(p.s) && p.s.aktuell && forstaKand(p.s) && !p.s.sasong?.forstaSno && n != null && nu - n >= 7 ? nu - n : null; },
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
    t: (p) => { const v = [...p.s.stat.sasonger].sort((a, b) => b.maxCm - a.maxCm); return `Vintrarna skiljer sig mycket: ${sasongText(v[0].s)} gav som mest ${cm(v[0].maxCm)}, ${sasongText(v.at(-1).s)} bara ${cm(v.at(-1).maxCm)}.`; } },  // ---- Mot länet (samma medianer som i tabellen "mot länet och landet")
  { id: "forstaTidigLan", g: "forsta", v: (p) => { const l = forstaLan(p.s); return l != null && l - p.s.stat.forstaSnodag >= 14 ? l - p.s.stat.forstaSnodag : null; },
    t: (p) => `Första snön kommer normalt runt ${sasongsdagText(p.s.stat.forstaSnodag)}, ${st(dagSkillnad(forstaLan(p.s), p.s.stat.forstaSnodag), "dag", "dagar")} före medianstationen i ${lanNamn(p.s)} (${sasongsdagText(forstaLan(p.s))}).` },
  { id: "forstaSenLan", g: "forsta", v: (p) => { const l = forstaLan(p.s); return l != null && p.s.stat.forstaSnodag - l >= 14 ? p.s.stat.forstaSnodag - l : null; },
    t: (p) => `Snön dröjer här jämfört med resten av ${lanNamn(p.s)}: första snötäcket kommer normalt runt ${sasongsdagText(p.s.stat.forstaSnodag)}, medan medianstationen i länet brukar få det ${sasongsdagText(forstaLan(p.s))}.` },
  { id: "sistaSenLan", g: "sista", v: (p) => { const l = sistaLan(p.s); return l != null && p.s.stat.sistaSnodag - l >= 14 ? p.s.stat.sistaSnodag - l : null; },
    t: (p) => `På våren ligger snön kvar längre än i större delen av länet, till runt ${sasongsdagText(p.s.stat.sistaSnodag)} mot ${sasongsdagText(sistaLan(p.s))} vid medianstationen i ${lanNamn(p.s)}.` },
  { id: "sistaTidigLan", g: "sista", v: (p) => { const l = sistaLan(p.s); return l != null && l - p.s.stat.sistaSnodag >= 14 ? l - p.s.stat.sistaSnodag : null; },
    t: (p) => `Våren kommer tidigt till mätplatsen: sista snön brukar försvinna runt ${sasongsdagText(p.s.stat.sistaSnodag)}, ${st(dagSkillnad(sistaLan(p.s), p.s.stat.sistaSnodag), "dag", "dagar")} före medianstationen i ${lanNamn(p.s)}.` },
  { id: "maxHogLan", g: "max", v: (p) => { const l = maxLan(p.s); return l >= 5 && p.s.stat.medianMaxCm >= l * 1.5 ? p.s.stat.medianMaxCm / l : null; },
    t: (p) => `Snötäcket blir djupare här än på de flesta håll i ${lanNamn(p.s)}: en normal vinter når det ${cm(p.s.stat.medianMaxCm)} som mest, mot ${cm(maxLan(p.s))} vid medianstationen.` },
  { id: "maxLagLan", g: "max", v: (p) => { const l = maxLan(p.s); return l >= 10 && p.s.stat.medianMaxCm <= l * 0.6 ? l / Math.max(1, p.s.stat.medianMaxCm) : null; },
    t: (p) => `En normal vinter blir snötäcket som mest ${cm(p.s.stat.medianMaxCm)} djupt, klart mindre än de ${cm(maxLan(p.s))} som är median bland stationerna i ${lanNamn(p.s)}.` },
  { id: "d25HogLan", g: "djup", v: (p) => { const l = d25Lan(p.s); return Number.isFinite(l) && p.s.stat.dagar25 - l >= 25 ? p.s.stat.dagar25 - l : null; },
    t: (p) => `Minst 25 cm snö ligger här ${st(p.s.stat.dagar25, "dag", "dagar")} en normal vinter, ${tal(p.s.stat.dagar25 - d25Lan(p.s))} fler än vid medianstationen i ${lanNamn(p.s)}.` },
  { id: "vitJulHogLan", g: "jul", v: (p) => { const l = julLan(p.s); return Number.isFinite(l) && julAr(p.s) - l >= 20 ? julAr(p.s) - l : null; },
    t: (p) => `Julaftnarna är vitare här än i resten av ${lanNamn(p.s)}: ${julAr(p.s)} procent av jularna har haft snö, mot ${julLan(p.s)} procent vid medianstationen.` },
  { id: "vitJulLagLan", g: "jul", v: (p) => { const l = julLan(p.s); return Number.isFinite(l) && l - julAr(p.s) >= 20 ? l - julAr(p.s) : null; },
    t: (p) => `Vit jul är ovanligare här än i länet i övrigt: ${julAr(p.s)} procent av julaftnarna mot ${julLan(p.s)} procent vid medianstationen i ${lanNamn(p.s)}.` },
  { id: "rekordHogLan", g: "rekord", v: (p) => { const l = rekLan(p.s); return l >= 10 && p.s.stat.rekord.cm >= l * 1.4 ? p.s.stat.rekord.cm / l : null; },
    t: (p) => `Arkivrekordet på ${cm(p.s.stat.rekord.cm)} från ${datumText(p.s.stat.rekord.datum)} ligger långt över medianen för stationernas rekord i ${lanNamn(p.s)}, ${cm(rekLan(p.s))}.` },
  { id: "f10TidigLan", g: "tio", v: (p) => { const l = f10Lan(p.s); return l != null && l - p.s.stat.forsta10Dag >= 14 ? l - p.s.stat.forsta10Dag : null; },
    t: (p) => `Minst 10 cm snö brukar ligga här redan runt ${sasongsdagText(p.s.stat.forsta10Dag)}, ${st(dagSkillnad(f10Lan(p.s), p.s.stat.forsta10Dag), "dag", "dagar")} tidigare än vid medianstationen i ${lanNamn(p.s)}.` },
  { id: "f10SenLan", g: "tio", v: (p) => { const l = f10Lan(p.s); return l != null && p.s.stat.forsta10Dag - l >= 21 ? p.s.stat.forsta10Dag - l : null; },
    t: (p) => `Det dröjer innan snön blir djup: minst 10 cm brukar finnas först runt ${sasongsdagText(p.s.stat.forsta10Dag)}, mot ${sasongsdagText(f10Lan(p.s))} vid länets medianstation.` },
  { id: "lanetsSnorikaste", g: "snodagar", v: (p) => { const a = snodagarLan(p.s); if (!lang(p.s) || a.length < 4) return null; const o = a.filter((y) => y.id !== p.s.id).map((y) => y.stat.snodagarPerSasong); return p.s.stat.snodagarPerSasong > Math.max(...o) ? p.s.stat.snodagarPerSasong - Math.max(...o) + 1 : null; },
    t: (p) => `Ingen annan station i ${lanNamn(p.s)} med minst tio fullständigt mätta vintrar har snö så många dagar en normal vinter som den här, ${tal(p.s.stat.snodagarPerSasong)}.` },
  { id: "lanetsSnofattigaste", g: "snodagar", v: (p) => { const a = snodagarLan(p.s); if (!lang(p.s) || a.length < 4) return null; const o = a.filter((y) => y.id !== p.s.id).map((y) => y.stat.snodagarPerSasong); return p.s.stat.snodagarPerSasong < Math.min(...o) ? Math.min(...o) - p.s.stat.snodagarPerSasong + 1 : null; },
    t: (p) => `Bland stationerna i ${lanNamn(p.s)} med minst tio fullständigt mätta vintrar har ingen färre snödagar en normal vinter än den här (${tal(p.s.stat.snodagarPerSasong)}).` },
  // ---- Mot närmaste station med lång mätserie
  { id: "grannHogSno", g: "granne", v: (p) => { const g = lang(p.s) && langGranne(p.s); if (!g) return null; const h = p.s.hojd - g.s.hojd, d = p.s.stat.snodagarPerSasong - g.s.stat.snodagarPerSasong; return h >= 80 && d >= 15 ? d : null; },
    t: (p) => { const g = langGranne(p.s); return `Mätplatsen ligger ${tal(p.s.hojd - g.s.hojd)} meter högre än ${g.s.namn}, ${kmT(g)} bort, och har snö ${st(p.s.stat.snodagarPerSasong - g.s.stat.snodagarPerSasong, "dag", "dagar")} fler en normal vinter (${tal(p.s.stat.snodagarPerSasong)} mot ${tal(g.s.stat.snodagarPerSasong)}).`; } },
  { id: "grannLagSno", g: "granne", v: (p) => { const g = lang(p.s) && langGranne(p.s); if (!g) return null; const h = g.s.hojd - p.s.hojd, d = g.s.stat.snodagarPerSasong - p.s.stat.snodagarPerSasong; return h >= 80 && d >= 15 ? d : null; },
    t: (p) => { const g = langGranne(p.s); return `Stationen ligger ${tal(g.s.hojd - p.s.hojd)} meter lägre än grannen ${g.s.namn} (${kmT(g)} bort), och snön ligger här ${st(g.s.stat.snodagarPerSasong - p.s.stat.snodagarPerSasong, "dag", "dagar")} kortare tid en normal vinter.`; } },
  { id: "grannLikHojdFler", g: "granne", v: (p) => { const g = lang(p.s) && langGranne(p.s); if (!g) return null; const d = p.s.stat.snodagarPerSasong - g.s.stat.snodagarPerSasong; return Math.abs(p.s.hojd - g.s.hojd) <= 40 && d >= 20 ? d : null; },
    t: (p) => { const g = langGranne(p.s); return `Trots nästan samma höjd över havet som ${g.s.namn}, ${kmT(g)} bort, har stationen snö ${st(p.s.stat.snodagarPerSasong - g.s.stat.snodagarPerSasong, "dag", "dagar")} fler en normal vinter: ${tal(p.s.stat.snodagarPerSasong)} mot ${tal(g.s.stat.snodagarPerSasong)}.`; } },
  { id: "grannLikHojdFarre", g: "granne", v: (p) => { const g = lang(p.s) && langGranne(p.s); if (!g) return null; const d = g.s.stat.snodagarPerSasong - p.s.stat.snodagarPerSasong; return Math.abs(p.s.hojd - g.s.hojd) <= 40 && d >= 20 ? d : null; },
    t: (p) => { const g = langGranne(p.s); return `${g.s.namn}, ${kmT(g)} bort och på ungefär samma höjd, har snö ${st(g.s.stat.snodagarPerSasong - p.s.stat.snodagarPerSasong, "dag", "dagar")} mer per vinter än mätplatsen här (${tal(g.s.stat.snodagarPerSasong)} mot ${tal(p.s.stat.snodagarPerSasong)}).`; } },
  { id: "grannForstaTidigare", g: "granne", v: (p) => { const g = lang(p.s) && langGranne(p.s); if (!g || p.s.stat.forstaSnodag == null || g.s.stat.forstaSnodag == null) return null; const d = g.s.stat.forstaSnodag - p.s.stat.forstaSnodag; return d >= 14 ? d : null; },
    t: (p) => { const g = langGranne(p.s); return `Första snön kommer normalt ${st(dagSkillnad(g.s.stat.forstaSnodag, p.s.stat.forstaSnodag), "dag", "dagar")} tidigare här än vid ${g.s.namn}, ${kmT(g)} bort, där mediandatumet är ${sasongsdagText(g.s.stat.forstaSnodag)}.`; } },
  { id: "grannForstaSenare", g: "granne", v: (p) => { const g = lang(p.s) && langGranne(p.s); if (!g || p.s.stat.forstaSnodag == null || g.s.stat.forstaSnodag == null) return null; const d = p.s.stat.forstaSnodag - g.s.stat.forstaSnodag; return d >= 14 ? d : null; },
    t: (p) => { const g = langGranne(p.s); return `Vid grannstationen ${g.s.namn}, ${kmT(g)} bort, kommer första snön normalt redan ${sasongsdagText(g.s.stat.forstaSnodag)}, ${st(dagSkillnad(p.s.stat.forstaSnodag, g.s.stat.forstaSnodag), "dag", "dagar")} tidigare än här.`; } },
  { id: "grannMaxDubbel", g: "granne", v: (p) => { const g = lang(p.s) && langGranne(p.s); return g && g.s.stat.medianMaxCm >= 5 && p.s.stat.medianMaxCm >= 2 * g.s.stat.medianMaxCm ? p.s.stat.medianMaxCm / g.s.stat.medianMaxCm : null; },
    t: (p) => { const g = langGranne(p.s); return `En normal vinter blir snötäcket här minst dubbelt så djupt som vid ${g.s.namn}, ${kmT(g)} bort: ${cm(p.s.stat.medianMaxCm)} mot ${cm(g.s.stat.medianMaxCm)} som mest.`; } },
  { id: "grannMaxHalv", g: "granne", v: (p) => { const g = lang(p.s) && langGranne(p.s); return g && p.s.stat.medianMaxCm >= 3 && g.s.stat.medianMaxCm >= 2 * p.s.stat.medianMaxCm ? g.s.stat.medianMaxCm / p.s.stat.medianMaxCm : null; },
    t: (p) => { const g = langGranne(p.s); return `Vid ${g.s.namn}, ${kmT(g)} bort, blir snötäcket en normal vinter mer än dubbelt så djupt som här: ${cm(g.s.stat.medianMaxCm)} mot ${cm(p.s.stat.medianMaxCm)}.`; } },
  // ---- Vinterns form: när snödjupet toppar och hur månaderna skiljer sig (de fullständigt mätta vintrarna)
  { id: "toppApril", g: "form", v: (p) => { const t = topp(p.s); return t && t.h >= 6 && t.h <= 7 && t.cm >= 10 ? t.cm : null; },
    t: (p) => { const t = topp(p.s); return `Snötäcket är normalt som djupast så sent som ${halvText(t.h)}, då mediandjupet är ${cm(t.cm)}.`; } },
  { id: "toppMars", g: "form", v: (p) => { const t = topp(p.s); return t && t.h >= 4 && t.h <= 5 && t.cm >= 10 ? t.cm : null; },
    t: (p) => { const t = topp(p.s); return `Mediandjupet växer under hela vintern och är störst först ${halvText(t.h)}, ${cm(t.cm)}.`; } },
  { id: "toppTidig", g: "form", v: (p) => { const t = topp(p.s); return t && (t.h <= 1 || t.h >= 22) && t.cm >= 3 ? t.cm : null; },
    t: (p) => { const t = topp(p.s); return `Snödjupet är normalt som störst redan ${halvText(t.h)}, ${cm(t.cm)} i median, och lägre under resten av vintern.`; } },
  { id: "marsMotDec", g: "manad", v: (p) => { const a = man(p.s, 2), b = man(p.s, 11); return a && b && a.andelSno - b.andelSno >= 25 ? a.andelSno - b.andelSno : null; },
    t: (p) => `Mars har mycket oftare snö än december här: ${man(p.s, 2).andelSno} procent av marsdagarna mot ${man(p.s, 11).andelSno} procent av decemberdagarna.` },
  { id: "decMotMars", g: "manad", v: (p) => { const a = man(p.s, 2), b = man(p.s, 11); return a && b && b.andelSno - a.andelSno >= 10 ? b.andelSno - a.andelSno : null; },
    t: (p) => `December har oftare snö än mars vid stationen, ${man(p.s, 11).andelSno} mot ${man(p.s, 2).andelSno} procent av dagarna, så vårvintern är här ofta snöfattigare än förvintern.` },
  { id: "januariOsaker", g: "manad", v: (p) => { const a = man(p.s, 0); return a && a.andelSno >= 25 && a.andelSno <= 75 ? -Math.abs(a.andelSno - 50) : null; },
    t: (p) => `Inte ens mitt i vintern är snön säker: i januari ligger snö ${man(p.s, 0).andelSno} procent av dagarna.` },
  { id: "aprilSno", g: "var", v: (p) => { const a = man(p.s, 3); return a && a.andelSno >= 30 && a.andelSno <= 90 ? a.andelSno : null; },
    t: (p) => `Även i april ligger snö ${man(p.s, 3).andelSno} procent av dagarna, med ett mediandjup på ${cm(man(p.s, 3).medianDjupCm)} de dagar marken är vit.` },
  { id: "majSno", g: "var", v: (p) => { const a = man(p.s, 4); return a && a.andelSno >= 15 ? a.andelSno : null; },
    t: (p) => `Snön kan ligga kvar långt in i maj: ${man(p.s, 4).andelSno} procent av majdagarna under de mätta vintrarna har haft snötäcke.` },
  { id: "novemberSno", g: "host", v: (p) => { const a = man(p.s, 10); return a && a.andelSno >= 60 ? a.andelSno : null; },
    t: (p) => `Redan i november ligger snö ${man(p.s, 10).andelSno} procent av dagarna, med ${cm(man(p.s, 10).medianDjupCm)} i mediandjup när marken är vit.` },
  { id: "oktoberSno", g: "host", v: (p) => { const a = man(p.s, 9); return a && a.andelSno >= 15 ? a.andelSno : null; },
    t: (p) => `Oktober är ofta vit här: snö ligger ${man(p.s, 9).andelSno} procent av oktoberdagarna under de mätta vintrarna.` },
  // ---- Hur vintrarna skiljer sig åt
  { id: "utanSnoVintrar", g: "vintrar", v: (p) => { const u = utanSno(p.s); return ok5(p.s) && u.length >= 1 && u.length < N(p.s) ? u.length / N(p.s) : null; },
    t: (p) => { const u = utanSno(p.s).sort((a, b) => a.s - b.s); return u.length === 1 ? `En av de ${tal(N(p.s))} fullständigt mätta vintrarna, ${sasongText(u[0].s)}, hade inte en enda morgon med minst 1 cm snö.` : `Helt snöfria vintrar förekommer: ${tal(u.length)} av de ${tal(N(p.s))} fullständigt mätta vintrarna (${lista(u.map((v) => sasongText(v.s)))}) hade inte en enda morgon med minst 1 cm.`; } },
  { id: "oktoberForsta", g: "forsta", v: (p) => { if (!ok5(p.s)) return null; const k = p.s.stat.sasonger.filter((v) => v.forsta && sasongsdag(v.forsta) < 92).length; const a = k / N(p.s); return a >= 0.2 && a <= 0.7 ? -Math.abs(a - 0.45) : null; },
    t: (p) => { const k = p.s.stat.sasonger.filter((v) => v.forsta && sasongsdag(v.forsta) < 92).length; return `Under ${tal(k)} av de ${tal(N(p.s))} fullständigt mätta vintrarna kom den första snön redan i oktober eller tidigare.`; } },
  { id: "glappStort", g: "glapp", v: (p) => { const g = glapp(p.s); return g && g.m >= 30 ? g.m : null; },
    t: (p) => { const g = glapp(p.s); return `Snötäcket kommer och går: mellan vinterns första och sista snö har marken i median varit bar ${st(g.m, "morgon", "morgnar")}, räknat på de ${tal(g.n)} vintrar som mätts varje dag.`; } },
  { id: "glappLitet", g: "glapp", v: (p) => { const g = glapp(p.s); return g && g.m <= 3 && (p.s.stat.snodagarPerSasong ?? 0) >= 120 ? 4 - g.m : null; },
    t: (p) => { const g = glapp(p.s); return `När snön väl har kommit brukar den ligga kvar: mellan första och sista snön har marken i median ${g.m === 0 ? "inte varit bar en enda morgon" : `bara varit bar ${st(g.m, "morgon", "morgnar")}`} under de ${tal(g.n)} vintrar som mätts varje dag.`; } },
  { id: "tioLangsam", g: "tio", v: (p) => { const t = tioLag(p.s); return t && t.m >= 30 ? t.m : null; },
    t: (p) => { const t = tioLag(p.s); return `Det tar tid innan snön bär: från första snön till första morgonen med minst 10 cm går det i median ${st(t.m, "dag", "dagar")}.`; } },
  { id: "tioSnabb", g: "tio", v: (p) => { const t = tioLag(p.s); return t && t.n >= 8 && t.m <= 7 ? 8 - t.m : null; },
    t: (p) => { const t = tioLag(p.s); return `Snön kommer ofta med besked: ${t.m === 0 ? "i median ligger minst 10 cm redan samma morgon som vinterns första snö" : `i median dröjer det bara ${st(t.m, "dag", "dagar")} från vinterns första snö till första morgonen med minst 10 cm`}.`; } },
  { id: "maxSent", g: "maxtid", v: (p) => { const m = maxManader(p.s); if (!ok5(p.s) || m.length < 5) return null; const k = m.filter((x) => x >= 3 && x <= 6).length / m.length; return k >= 0.7 ? k : null; },
    t: (p) => { const m = maxManader(p.s); return `${stor(tal(m.filter((x) => x >= 3 && x <= 6).length))} av ${tal(m.length)} mätta vintrar med snö har nått sitt största snödjup först i mars eller senare.`; } },
  { id: "maxTidig", g: "maxtid", v: (p) => { const m = maxManader(p.s); if (!ok5(p.s) || m.length < 5) return null; const k = m.filter((x) => x >= 8).length / m.length; return k >= 0.35 ? k : null; },
    t: (p) => { const m = maxManader(p.s); return `Vinterns största snödjup kommer ofta tidigt: ${tal(m.filter((x) => x >= 8).length)} av ${tal(m.length)} mätta vintrar med snö hade sitt maximum redan före nyår.`; } },
  { id: "julDjupast", g: "jul", v: (p) => { const j = ok5(p.s) && julMax(p.s); return j && j.julCm >= 40 ? j.julCm : null; },
    t: (p) => { const j = julMax(p.s); return `Djupast snö på en julafton under de fullständigt mätta vintrarna låg ${j.s}, ${cm(j.julCm)} vid morgonmätningen.`; } },
  { id: "julLotteri", g: "jul", v: (p) => { const a = julAr(p.s); return a != null && a >= 40 && a <= 60 ? -Math.abs(a - 50) : null; },
    t: (p) => `Vit jul är ett rent lotteri här: ${julAr(p.s)} procent av julaftnarna i mätserien har haft snö.` },
  // ---- Trender: tio första mot tio senaste vintrarna
  { id: "trendForstaSenare", g: "trend", v: (p) => { const t = forstaTrend(p.s); return t && t.sist - t.forst >= 10 ? t.sist - t.forst : null; },
    t: (p) => { const t = forstaTrend(p.s); return `Första snön har kommit allt senare: i snitt ${sasongsdagText(t.sist)} de tio senaste vintrarna, mot ${sasongsdagText(t.forst)} de tio första i serien från ${sasongText(t.fran)}.`; } },
  { id: "trendForstaTidigare", g: "trend", v: (p) => { const t = forstaTrend(p.s); return t && t.forst - t.sist >= 10 ? t.forst - t.sist : null; },
    t: (p) => { const t = forstaTrend(p.s); return `Första snön har på senare år kommit tidigare än i början av serien, i snitt ${sasongsdagText(t.sist)} de tio senaste vintrarna mot ${sasongsdagText(t.forst)} de tio första från ${sasongText(t.fran)}.`; } },
  { id: "trendMaxNed", g: "trend", v: (p) => { const t = maxTrend(p.s); return t && t.forst >= 10 && t.sist <= 0.7 * t.forst ? t.forst / Math.max(1, t.sist) : null; },
    t: (p) => { const t = maxTrend(p.s); return `Snötäcket blir inte lika djupt som förr: de tio senaste vintrarna nådde i snitt ${cm(Math.round(t.sist))} som mest, de tio första i serien från ${sasongText(t.fran)} ${cm(Math.round(t.forst))}.`; } },
  { id: "trendMaxUpp", g: "trend", v: (p) => { const t = maxTrend(p.s); return t && t.forst >= 10 && t.sist >= 1.2 * t.forst ? t.sist / t.forst : null; },
    t: (p) => { const t = maxTrend(p.s); return `Toppdjupen har snarare ökat: i snitt ${cm(Math.round(t.sist))} som mest under de tio senaste vintrarna, mot ${cm(Math.round(t.forst))} under de tio första från ${sasongText(t.fran)}.`; } },
  { id: "trendSistaTidigare", g: "trend", v: (p) => { const t = sistaTrend(p.s); return t && t.forst - t.sist >= 10 ? t.forst - t.sist : null; },
    t: (p) => { const t = sistaTrend(p.s); return `Våren har blivit tidigare: sista snön försvann i snitt ${sasongsdagText(t.sist)} de tio senaste vintrarna, mot ${sasongsdagText(t.forst)} de tio första i serien.`; } },
  // ---- Arkivet
  { id: "toppFarska", g: "arkiv", v: (p) => { const t = toppAr(p.s); const k = t.filter((x) => x.ar >= 2000).length; return arkivAr(p.s) <= 1975 && t.length === 5 && k >= 3 ? k : null; },
    t: (p) => { const t = toppAr(p.s), k = t.filter((x) => x.ar >= 2000); const s = [...k].sort((a, b) => b.datum.localeCompare(a.datum))[0]; return `Av de fem största snödjupen i arkivet, som börjar ${arkivAr(p.s)}, har ${tal(k.length)} mätts efter år 2000, det senaste ${cm(s.cm)} den ${datumText(s.datum)}.`; } },
  { id: "toppGamla", g: "arkiv", v: (p) => { const t = toppAr(p.s); return arkivAr(p.s) <= 1960 && t.length === 5 && t.every((x) => x.ar < 1990) ? -Math.max(...t.map((x) => x.ar)) : null; },
    t: (p) => { const t = [...toppAr(p.s)].sort((a, b) => b.datum.localeCompare(a.datum)); return `Alla de fem största snödjupen i stationens arkiv mättes före 1990. Det senaste av dem, ${cm(t[0].cm)}, mättes ${datumText(t[0].datum)}.`; } },
  { id: "rekordVar", g: "rekord", v: (p) => { const r = ok5(p.s) && p.s.stat.rekord; return r && r.cm >= 10 && [4, 5].includes(+r.datum.slice(5, 7)) ? r.cm : null; },
    t: (p) => `Arkivets största snödjup, ${cm(p.s.stat.rekord.cm)}, mättes sent på säsongen: den ${datumText(p.s.stat.rekord.datum)}.` },
  { id: "rekordTidig", g: "rekord", v: (p) => { const r = ok5(p.s) && p.s.stat.rekord; return r && r.cm >= 10 && [10, 11, 12].includes(+r.datum.slice(5, 7)) ? r.cm : null; },
    t: (p) => `Rekordet kom tidigt på vintern, ${cm(p.s.stat.rekord.cm)} den ${datumText(p.s.stat.rekord.datum)}.` },
  { id: "luckor", g: "arkiv", v: (p) => { const m = PERIOD_VINTRAR - (p.s.stat?.antalSasonger ?? PERIOD_VINTRAR); return ok5(p.s) && arkivAr(p.s) < P0 && m >= 5 ? m : null; },
    t: (p) => `Mätserien har luckor: arkivet börjar ${datumText(p.s.stat.arkivFran)}, men av de ${PERIOD_VINTRAR} vintrarna ${sasongText(P0)}–${sasongText(P1 - 1)} är bara ${tal(N(p.s))} så fullständigt mätta att de räknas här.` },
  { id: "ungStation", g: "arkiv", v: (p) => { const a = p.s.stat?.arkivFran; return a && a >= "2005" ? Date.parse(a) : null; },
    t: (p) => `Mätningarna här är relativt nya: SMHI:s kontrollerade arkiv för stationen börjar ${datumText(p.s.stat.arkivFran)}.` },
  // ---- Höjd
  { id: "hogstILanet", g: "hojd", v: (p) => { const a = lanSidor(p.s).filter((x) => x.s.id !== p.s.id); return a.length >= 2 && p.s.hojd - Math.max(...a.map((x) => x.s.hojd)) >= 50 ? p.s.hojd - Math.max(...a.map((x) => x.s.hojd)) : null; },
    t: (p) => `Bland orterna i ${lanNamn(p.s)} som har en egen sida här mäts snön högst upp vid just den här stationen, ${tal(p.s.hojd)} meter över havet.` },
  { id: "lagtSnorikt", g: "hojd", v: (p) => (lang(p.s) && p.s.hojd <= 100 && (p.s.stat.snodagarPerSasong ?? 0) >= 120 ? p.s.stat.snodagarPerSasong : null),
    t: (p) => `Trots att stationen bara ligger ${tal(p.s.hojd)} meter över havet har den snö ${st(p.s.stat.snodagarPerSasong, "dag", "dagar")} en normal vinter.` },
  // ---- Den här vintern
  { id: "redanMerAnForra", g: "nu", v: (p) => { const f = forraVintern(p.s), x = p.s.sasong; return f && f.maxCm >= 1 && x?.maxCm > f.maxCm ? x.maxCm / f.maxCm : null; },
    t: (p) => `Redan i vinter har snödjupet nått ${cm(p.s.sasong.maxCm)} (${datumText(p.s.sasong.maxDatum, true)}), mer än hela förra vintern, då det som mest låg ${cm(forraVintern(p.s).maxCm)}.` },
  { id: "dec1Hog", g: "nu", v: (p) => { const d = dec1(p.s); return d && d.nu >= 1 && d.nu > Math.max(...d.v.map((x) => x.cm)) ? d.v.length : null; },
    t: (p) => { const d = dec1(p.s); return `Den 1 december i år låg ${cm(d.nu)} vid stationen, mer än samma datum under någon av de ${tal(d.v.length)} tidigare fullständigt mätta vintrarna i serien.`; } },
  { id: "dec1Bar", g: "nu", v: (p) => { const d = dec1(p.s); if (!d || d.nu >= 1) return null; const k = d.v.filter((x) => x.cm < 1).length; return k / d.v.length <= 0.25 ? 1 - k / d.v.length : null; },
    t: (p) => { const d = dec1(p.s); const k = d.v.filter((x) => x.cm < 1).length; return k === 0 ? `Den 1 december i år var marken bar vid stationen, vilket inte hänt någon av de ${tal(d.v.length)} tidigare fullständigt mätta vintrarna på samma datum.` : `Den 1 december i år var marken bar vid stationen, vilket bara hänt ${tal(k)} av de ${tal(d.v.length)} tidigare fullständigt mätta vintrarna på samma datum.`; } },
  // ---- Förra vintern mot det normala
  { id: "forraForstaTidig", g: "forra", v: (p) => { const f = forraVintern(p.s), n = p.s.stat?.forstaSnodag; return ok5(p.s) && f?.forsta && n != null && n - sasongsdag(f.forsta) >= 14 ? n - sasongsdag(f.forsta) : null; },
    t: (p) => { const f = forraVintern(p.s); return `Förra vintern kom snön tidigt: första morgonen med snö var ${datumText(f.forsta)}, ${st(dagSkillnad(p.s.stat.forstaSnodag, sasongsdag(f.forsta)), "dag", "dagar")} före det normala datumet.`; } },
  { id: "forraForstaSen", g: "forra", v: (p) => { const f = forraVintern(p.s), n = p.s.stat?.forstaSnodag; return ok5(p.s) && f?.forsta && n != null && sasongsdag(f.forsta) - n >= 14 ? sasongsdag(f.forsta) - n : null; },
    t: (p) => { const f = forraVintern(p.s); return `Förra vintern dröjde snön: den första snömorgonen kom ${datumText(f.forsta)}, mot normalt runt ${sasongsdagText(p.s.stat.forstaSnodag)}.`; } },
  { id: "forraSistaSen", g: "forraVar", v: (p) => { const f = forraVintern(p.s), n = p.s.stat?.sistaSnodag; return ok5(p.s) && f?.sista && n != null && sasongsdag(f.sista) - n >= 14 ? sasongsdag(f.sista) - n : null; },
    t: (p) => { const f = forraVintern(p.s); return `Våren ${f.s + 1} låg snön kvar ovanligt länge, till ${datumText(f.sista, true)}, ${st(dagSkillnad(sasongsdag(f.sista), p.s.stat.sistaSnodag), "dag", "dagar")} efter det normala datumet.`; } },
  { id: "forraSistaTidig", g: "forraVar", v: (p) => { const f = forraVintern(p.s), n = p.s.stat?.sistaSnodag; return ok5(p.s) && f?.sista && n != null && n - sasongsdag(f.sista) >= 14 ? n - sasongsdag(f.sista) : null; },
    t: (p) => { const f = forraVintern(p.s); return `Våren ${f.s + 1} försvann snön tidigt: sista snömorgonen var ${datumText(f.sista, true)}, mot normalt runt ${sasongsdagText(p.s.stat.sistaSnodag)}.`; } },
  { id: "forraJulGron", g: "jul", v: (p) => { const j = julAret(p.s); return j && j.julCm < 1 && julAr(p.s) >= 70 ? julAr(p.s) : null; },
    t: (p) => `Julafton ${julAret(p.s).s} var grön vid stationen, trots att ${julAr(p.s)} procent av jularna i serien har varit vita.` },
  { id: "forraTioMer", g: "forra", v: (p) => { const f = forraVintern(p.s), m = p.s.stat?.dagar10; return ok5(p.s) && f?.d10 != null && m >= 10 && f.d10 >= m * 1.4 ? f.d10 / m : null; },
    t: (p) => `Förra vintern låg minst 10 cm snö i ${st(forraVintern(p.s).d10, "dag", "dagar")}, mot ${tal(p.s.stat.dagar10)} en normal vinter.` },
  { id: "forraTioMindre", g: "forra", v: (p) => { const f = forraVintern(p.s), m = p.s.stat?.dagar10; return ok5(p.s) && f?.d10 != null && m >= 20 && f.d10 <= m * 0.6 ? m / Math.max(1, f.d10) : null; },
    t: (p) => `Det djupa snötäcket var kortvarigt förra vintern: ${st(forraVintern(p.s).d10, "dag", "dagar")} med minst 10 cm, mot ${tal(p.s.stat.dagar10)} i en normal vinter.` },
  // ---- Samma datum tidigare vintrar (samma siffror som raden "Snö, antal vintrar" i tabellen)
  { id: "punktApril", g: "punktVar", v: (p) => { const a = punkt(p.s, "04-01"); return a && a.n >= 5 && a.k / a.n >= 0.3 && a.k / a.n <= 0.7 ? -Math.abs(a.k / a.n - 0.5) : null; },
    t: (p) => { const a = punkt(p.s, "04-01"); return `Den 1 april har det legat snö vid stationen ${tal(a.k)} av ${tal(a.n)} mätta vintrar.`; } },
  { id: "punktMars", g: "punktVar", v: (p) => { const a = punkt(p.s, "03-01"); return a && a.n >= 5 && a.k / a.n >= 0.3 && a.k / a.n <= 0.7 ? -Math.abs(a.k / a.n - 0.5) : null; },
    t: (p) => { const a = punkt(p.s, "03-01"); return `På morgonen den 1 mars var marken vit ${tal(a.k)} av ${tal(a.n)} mätta vintrar, så vårvintern är osäker här.`; } },
  { id: "punktNyar", g: "punktVinter", v: (p) => { const a = punkt(p.s, "01-01"); return a && a.n >= 5 && a.k / a.n >= 0.3 && a.k / a.n <= 0.7 ? -Math.abs(a.k / a.n - 0.5) : null; },
    t: (p) => { const a = punkt(p.s, "01-01"); return `Nyårsdagen har varit vit ${tal(a.k)} av ${tal(a.n)} mätta vintrar vid stationen.`; } },
  { id: "punktNovember", g: "punktHost", v: (p) => { const a = punkt(p.s, "11-15"); return a && a.n >= 5 && a.k / a.n >= 0.5 ? a.k / a.n : null; },
    t: (p) => { const a = punkt(p.s, "11-15"); return `Redan den 15 november låg det snö ${tal(a.k)} av ${tal(a.n)} mätta vintrar, som mest ${cm(a.max)}.`; } },
  // ---- Variation och snöns djup
  { id: "variationFeb", g: "variation", v: (p) => { const h = ok5(p.s) && p.s.stat.halvmanad?.[2]; return h && h.medianCm >= 3 && h.p90Cm >= 3 * h.medianCm ? h.p90Cm / h.medianCm : null; },
    t: (p) => { const h = p.s.stat.halvmanad[2]; return `I början av februari är mediandjupet ${cm(h.medianCm)}, men vart tionde år ligger det över ${cm(h.p90Cm)} – snön varierar mycket mellan åren.`; } },
  { id: "variationBar", g: "variation", v: (p) => { const h = ok5(p.s) && p.s.stat.halvmanad?.[0]; return h && h.medianCm === 0 && h.p90Cm >= 10 ? h.p90Cm : null; },
    t: (p) => { const h = p.s.stat.halvmanad[0]; return `Under 1–15 januari är marken oftast bar, men vart tionde år ligger det minst ${cm(h.p90Cm)}.`; } },
  { id: "djupAndelHog", g: "djupAndel", v: (p) => { const s = p.s.stat; return lang(p.s) && s.dagar10 != null && s.snodagarPerSasong >= 60 && s.dagar10 / s.snodagarPerSasong >= 0.9 ? s.dagar10 / s.snodagarPerSasong : null; },
    t: (p) => `Snön ligger djupt när den väl ligger: av ${tal(p.s.stat.snodagarPerSasong)} snödagar en normal vinter har ${tal(p.s.stat.dagar10)} minst 10 cm.` },
  { id: "djupAndelLag", g: "djupAndel", v: (p) => { const s = p.s.stat; return ok5(p.s) && s.dagar10 != null && s.snodagarPerSasong >= 20 && s.dagar10 / s.snodagarPerSasong <= 0.4 ? 1 - s.dagar10 / s.snodagarPerSasong : null; },
    t: (p) => `Snötäcket är oftast tunt: bara ${tal(p.s.stat.dagar10)} av ${tal(p.s.stat.snodagarPerSasong)} snödagar en normal vinter har minst 10 cm.` },
  // ---- Korta mätserier (5–9 vintrar): bara de vintrar som finns
  { id: "kortSenast", g: "sista", v: (p) => { const f = kort(p.s) ? senast(p.s) : null; return f ? f.dag : null; },
    t: (p) => `Senast på våren under de mätta vintrarna låg det snö ${datumText(senast(p.s).datum)}.` },
  { id: "kortFlestDagar", g: "vintrar", v: (p) => (kort(p.s) ? Math.max(...p.s.stat.sasonger.map((v) => v.snodagar)) : null),
    t: (p) => { const v = [...p.s.stat.sasonger].sort((a, b) => b.snodagar - a.snodagar)[0]; const w = [...p.s.stat.sasonger].sort((a, b) => a.snodagar - b.snodagar)[0]; return `Flest snödagar av de mätta vintrarna hade ${sasongText(v.s)} med ${tal(v.snodagar)}, färst ${sasongText(w.s)} med ${tal(w.snodagar)}.`; } },
  { id: "kortMax", g: "max", v: (p) => (kort(p.s) && p.s.stat.medianMaxCm != null ? p.s.stat.medianMaxCm + 1 : null),
    t: (p) => `En typisk vinter av de ${tal(N(p.s))} mätta når snödjupet ${cm(p.s.stat.medianMaxCm)} som mest.` },
  // ---- Mot alla orter på sajten (relativt: bara de mest extrema)
  { id: "tidigastForsta", g: "forsta", pool: 6, v: (p) => (lang(p.s) && p.s.stat.forstaSnodag != null ? -p.s.stat.forstaSnodag : null),
    t: (p) => `Första snön kommer normalt redan runt ${sasongsdagText(p.s.stat.forstaSnodag)}, bland de tidigaste datumen för orterna på snödjupet.se.` },
  { id: "senastForsta", g: "forsta", pool: 6, v: (p) => (lang(p.s) && p.s.stat.forstaSnodag != null ? p.s.stat.forstaSnodag : null),
    t: (p) => `Med första snön normalt först runt ${sasongsdagText(p.s.stat.forstaSnodag)} hör orten till dem på sajten där snön kommer allra senast.` },
];

// Grupper: högst en mening per grupp och sida, så att samma sak inte sägs två gånger med olika ord.
const GRUPP = {
  flestSnodagar: "snodagar", farstSnodagar: "snodagar", motLanet: "snodagar",
  vitJulSaker: "jul", vitJulSallsynt: "jul", forraJulVit: "jul", senastVitJul: "jul", julSvit: "jul", kortJul: "jul",
  rekordHogt: "rekord", rekordNyligen: "rekord", trendNed: "trend", trendUpp: "trend", hogtBelagen: "hojd",
  kvarLange: "sista", langSasong: "sista", aldstArkiv: "arkiv", halvmeter: "djup", kvartsmeter: "djup",
  tioTidigt: "tio", sallanTio: "tio", kortTio: "tio", tidigastIserien: "forsta", kortTidigast: "forsta", tidigSno: "forsta", senSno: "forsta",
  kortGranne: "granne", grannSkillnad: "grannNu", forraSnorik: "forra", forraSnofattig: "forra", forraMotNormal: "forra", forraMaxMotNormal: "forra", kortForra: "forra",
  spridning: "vintrar", kortSnorikast: "rekord", manadsSno: "manad",
};
const grupp = (typ) => typ.g ?? GRUPP[typ.id] ?? typ.id;

// Fördelning: typer med relativa påståenden ("bland de högsta") väljer bara bland de POOL mest extrema orterna.
// Övriga typer har absoluta trösklar och kan ges till vilken ort som helst som klarar tröskeln. Tilldelningen sker i
// varv: först högst en mening per sida, sedan två och så vidare upp till MAX_PER_SIDA, så att fler sidor får något
// eget innan någon sida får många. Typer med få kandidater går först så att de sällsynta meningarna inte trängs undan.
const UTFALL = new Map();
const antalFor = (slug) => UTFALL.get(slug)?.length ?? 0;
const kandidater = TYPER.map((typ) => ({
  typ,
  kand: PLATSER.map((p) => ({ p, v: typ.v(p) })).filter((x) => x.v != null && x.v !== false && Number.isFinite(x.v)).sort((a, b) => b.v - a.v || a.p.slug.localeCompare(b.p.slug)).slice(0, typ.pool ?? Infinity),
}));
kandidater.sort((a, b) => a.kand.length - b.kand.length || a.typ.id.localeCompare(b.typ.id));
const perTyp = new Map();
for (let varv = 1; varv <= MAX_PER_SIDA; varv++) {
  for (const { typ, kand } of kandidater) {
    for (const x of kand) {
      if ((perTyp.get(typ.id) ?? 0) >= MAX_PER_TYP) break;
      if (antalFor(x.p.slug) >= varv) continue;
      const m = UTFALL.get(x.p.slug) ?? [];
      if (m.some((y) => y.id === typ.id || y.g === grupp(typ))) continue;
      m.push({ id: typ.id, g: grupp(typ), text: typ.t(x.p) });
      UTFALL.set(x.p.slug, m);
      perTyp.set(typ.id, (perTyp.get(typ.id) ?? 0) + 1);
    }
  }
}
// Samma ordning på sidan som i TYPER-listan (dagens läge först, sedan statistik).
const ordning = new Map(TYPER.map((t, i) => [t.id, i]));
for (const m of UTFALL.values()) m.sort((a, b) => ordning.get(a.id) - ordning.get(b.id));
export const lyftFor = (p) => UTFALL.get(p.slug) ?? [];
export const LYFT_TYPER = TYPER.length;
