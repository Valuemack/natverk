// Det som sticker ut per län. Varje meningstyp ges bara till det län där värdet är mest extremt (högst MAX län per
// typ; 1 av 21 länssidor), och varje län får högst MAX_PER_SIDA meningar. Tilldelningen sker i varv så att alla län
// får något eget innan något län får många. Alla siffror räknas ur samma SMHI-data som tabellerna på länssidan.
import {
  LAN, MED_STAT, SKIDORTER, avvikelse, normalNu, median, sasongsdag, sasongsdagText, sasongText, datumText, cm, tal, st, lista, P0, P1, vardeFore, halvText, HALV_NU,
} from "./site.js";

const MAX = 1;
const MAX_PER_SIDA = 4;
const akt = (l) => l.stationer.filter((s) => s.aktuell);
// Stationer med statistik (minst fem fullständigt mätta vintrar), samma urval som länets median på ortssidorna.
const stat = (l) => l.stationer.filter((s) => s.stat && s.stat.snodagarPerSasong != null);
const med = (a) => (a.length ? median(a) : null);
const andelSno = (l) => { const a = akt(l); return a.length ? a.filter((s) => s.senaste.cm >= 1).length / a.length : null; };
// Landet: alla stationer med statistik, samma urval som kolumnen "Landet, median" på ortssidorna, så att landets
// medianer är samma siffror på alla sidor.
const RIKET_STAT = MED_STAT;
const rm = (f) => med(RIKET_STAT.map(f).filter((x) => x != null));
const lmed = (l, f, min = 3) => { const a = stat(l).map(f).filter((x) => x != null); return a.length >= min ? med(a) : null; };
const R = {
  snodagar: rm((s) => s.stat.snodagarPerSasong), sista: rm((s) => s.stat.sistaSnodag), max: rm((s) => s.stat.medianMaxCm),
  d25: rm((s) => s.stat.dagar25), forsta10: rm((s) => s.stat.forsta10Dag),
};
const sorterad = (l, f, upp = false) => stat(l).filter((s) => f(s) != null).sort((a, b) => (upp ? f(a) - f(b) : f(b) - f(a)) || a.namn.localeCompare(b.namn, "sv"));
const SENASTE_VINTER = Math.max(...MED_STAT.flatMap((s) => s.stat.sasonger.map((v) => v.s)));
const forra = (l) => l.stationer.filter((s) => s.stat).map((s) => ({ s, v: s.stat.sasonger.find((x) => x.s === SENASTE_VINTER) })).filter((x) => x.v);
const vecka = (l) => akt(l).map((s) => ({ s, f: vardeFore(s, 7) })).filter((x) => x.f != null).map((x) => ({ ...x, d: x.s.senaste.cm - x.f }));
const manadsStation = (l, m) => [...l.stationer.filter((s) => s.stat?.manad?.[m])].sort((a, b) => b.stat.manad[m].andelSno - a.stat.manad[m].andelSno || a.namn.localeCompare(b.namn, "sv"))[0];

// Länet vinter för vinter (samma beräkning som tabellen på länssidan, som importerar den härifrån): alla stationer med
// statistik som har just den vintern fullständigt mätt, och bara vintrar där minst tre fjärdedelar av stationerna är det.
const VCACHE = new Map();
export function lanVintrarFor(l) {
  if (VCACHE.has(l.slug)) return VCACHE.get(l.slug);
  const medStat = l.stationer.filter((s) => s.stat);
  const ars = [...new Set(medStat.flatMap((s) => s.stat.sasonger.map((v) => v.s)))].sort((a, b) => b - a);
  const minN = medStat.length >= 3 ? 2 : 1;
  const alla = ars.map((a) => {
    const v = medStat.map((s) => ({ s, v: s.stat.sasonger.find((x) => x.s === a) })).filter((x) => x.v);
    if (v.length < minN) return null;
    const max = [...v].sort((x, y) => y.v.maxCm - x.v.maxCm)[0];
    const jul = v.filter((x) => x.v.julCm != null);
    const d10 = v.map((x) => x.v.d10).filter((x) => x != null);
    return { a, n: v.length, snodagar: Math.round(median(v.map((x) => x.v.snodagar))), max, vita: jul.filter((x) => x.v.julCm >= 1).length, jul: jul.length, d10: d10.length === v.length ? Math.round(median(d10)) : null };
  }).filter(Boolean);
  const maxN = Math.max(0, ...alla.map((x) => x.n));
  const ut = alla.filter((x) => x.n >= Math.max(minN, Math.ceil(0.75 * maxN)));
  VCACHE.set(l.slug, ut);
  return ut;
}
const decennier = (l) => { const v = lanVintrarFor(l); return v.length >= 20 ? [v.slice(-10), v.slice(0, 10)].map((d) => ({ fran: d.at(-1).a, till: d[0].a, dagar: Math.round(median(d.map((x) => x.snodagar))) })) : null; };
const snorik = (l) => [...lanVintrarFor(l)].sort((a, b) => b.snodagar - a.snodagar || b.max.v.maxCm - a.max.v.maxCm)[0];
const snofattig = (l) => [...lanVintrarFor(l)].sort((a, b) => a.snodagar - b.snodagar || a.max.v.maxCm - b.max.v.maxCm)[0];
const anl = (l) => SKIDORTER.filter((a) => a.lan === l.namn);
const AKT_LAN = LAN.filter((l) => l.stationer.some((s) => s.aktuell));

const TYPER = [
  { id: "allaSno", v: (l) => { const a = akt(l); return a.length >= 3 && a.every((s) => s.senaste.cm >= 1) ? Math.min(...a.map((s) => s.senaste.cm)) : null; },
    t: (l) => `Varenda station i länet har snö just nu – även den med minst, ${akt(l).sort((a, b) => a.senaste.cm - b.senaste.cm)[0].namn}, mäter ${cm(Math.min(...akt(l).map((s) => s.senaste.cm)))}.` },
  { id: "ingenSno", v: (l) => { const a = akt(l); return a.length >= 3 && a.every((s) => s.senaste.cm < 1) ? a.length : null; },
    t: (l) => `Ingen av länets ${tal(akt(l).length)} stationer har snö på morgonens mätning.` },
  { id: "overNormal", v: (l) => { const a = akt(l).map(avvikelse).filter((x) => x != null); return a.length >= 3 && med(a) >= 3 ? med(a) : null; },
    t: (l) => `Mitt i länet ligger snötäcket ${cm(Math.round(med(akt(l).map(avvikelse).filter((x) => x != null))))} över det normala för årstiden, räknat som median över stationerna.` },
  { id: "underNormal", v: (l) => { const a = akt(l).map(avvikelse).filter((x) => x != null); return a.length >= 3 && med(a) <= -3 ? -med(a) : null; },
    t: (l) => `Snön ligger under det normala: medianstationen i länet saknar ${cm(-Math.round(med(akt(l).map(avvikelse).filter((x) => x != null))))} mot ett vanligt läge den här tiden.` },
  { id: "spridningDagar", v: (l) => { const a = stat(l).map((s) => s.stat.snodagarPerSasong); return a.length >= 3 && Math.max(...a) - Math.min(...a) >= 60 ? Math.max(...a) - Math.min(...a) : null; },
    t: (l) => { const a = sorterad(l, (s) => s.stat.snodagarPerSasong); return `Skillnaderna inom länet är stora: ${a[0].namn} har snö ${a[0].stat.snodagarPerSasong} dagar en normal vinter, ${a.at(-1).namn} bara ${a.at(-1).stat.snodagarPerSasong}.`; } },
  { id: "vitJulRegel", v: (l) => { const a = stat(l).map((s) => s.stat.vitJul?.andel).filter((x) => x != null); return a.length >= 3 && med(a) >= 80 ? med(a) : null; },
    t: (l) => `Vit jul är regel här – medianstationen har haft snö på julaftonsmorgonen ${Math.round(med(stat(l).map((s) => s.stat.vitJul?.andel).filter((x) => x != null)))} procent av åren ${P0}–${P1}.` },
  { id: "gronaJular", v: (l) => { const a = stat(l).map((s) => s.stat.vitJul?.andel).filter((x) => x != null); return a.length >= 3 && med(a) <= 30 ? -med(a) : null; },
    t: (l) => `Gröna jular dominerar: i mitten av länets stationer har bara ${Math.round(med(stat(l).map((s) => s.stat.vitJul?.andel).filter((x) => x != null)))} procent av julaftnarna varit vita.` },
  { id: "tidigSno", v: (l) => { const a = stat(l).map((s) => s.stat.forstaSnodag).filter((x) => x != null); return a.length >= 3 && med(a) <= 92 ? -med(a) : null; },
    t: (l) => `Snön kommer tidigt – mittvärdet för länets stationer är ${sasongsdagText(med(stat(l).map((s) => s.stat.forstaSnodag).filter((x) => x != null)))}.` },
  { id: "senSno", v: (l) => { const a = stat(l).map((s) => s.stat.forstaSnodag).filter((x) => x != null); return a.length >= 3 && med(a) >= 122 ? med(a) : null; },
    t: (l) => `Första snötäcket dröjer länge här, till ${sasongsdagText(med(stat(l).map((s) => s.stat.forstaSnodag).filter((x) => x != null)))} vid medianstationen.` },
  { id: "rekord", v: (l) => { const a = l.stationer.filter((s) => s.stat?.rekord); return a.length ? Math.max(...a.map((s) => s.stat.rekord.cm)) : null; },
    t: (l) => { const s = [...l.stationer.filter((x) => x.stat?.rekord)].sort((a, b) => b.stat.rekord.cm - a.stat.rekord.cm)[0]; return `Länets högsta snödjup i arkiven är ${cm(s.stat.rekord.cm)}, uppmätt vid ${s.namn} ${s.stat.rekord.datum.slice(0, 4)}.`; } },
  { id: "spar", v: (l) => { const a = l.kommuner.reduce((t, k) => t + k.sparKm, 0); return a >= 50 ? a : null; },
    t: (l) => `Länet har ${tal(Math.round(l.kommuner.reduce((t, k) => t + k.sparKm, 0)))} km längdspår inlagda i OpenStreetMap, flest i ${[...l.kommuner].sort((a, b) => b.sparKm - a.sparKm)[0].namn}.` },
  { id: "snograns", v: (l) => { const a = andelSno(l); return a != null && a >= 0.3 && a <= 0.7 ? -Math.abs(a - 0.5) : null; },
    t: (l) => `Snögränsen går rakt genom länet: ${tal(akt(l).filter((s) => s.senaste.cm >= 1).length)} stationer har snö och ${tal(akt(l).filter((s) => s.senaste.cm < 1).length)} har barmark.` },
  // ---- Länet mot landet (stationer med statistik)
  { id: "dagarMerAnRiket", v: (l) => { const m = lmed(l, (s) => s.stat.snodagarPerSasong); return m != null && m >= R.snodagar * 1.5 ? m / R.snodagar : null; },
    t: (l) => `En normal vinter har medianstationen i länet snö ${st(Math.round(lmed(l, (s) => s.stat.snodagarPerSasong)), "dag", "dagar")}, mot ${tal(Math.round(R.snodagar))} för landets medianstation.` },
  { id: "dagarMindreAnRiket", v: (l) => { const m = lmed(l, (s) => s.stat.snodagarPerSasong); return m != null && m <= R.snodagar * 0.6 ? R.snodagar / Math.max(1, m) : null; },
    t: (l) => `Snön ligger kortare tid än i större delen av landet: ${st(Math.round(lmed(l, (s) => s.stat.snodagarPerSasong)), "dag", "dagar")} en normal vinter vid länets medianstation, mot ${tal(Math.round(R.snodagar))} i landet som helhet.` },
  { id: "sistaSenRiket", v: (l) => { const m = lmed(l, (s) => s.stat.sistaSnodag); return m != null && m - R.sista >= 21 ? m - R.sista : null; },
    t: (l) => `Våren dröjer: sista snön går normalt runt ${sasongsdagText(lmed(l, (s) => s.stat.sistaSnodag))} vid länets medianstation, mot ${sasongsdagText(R.sista)} för landet.` },
  { id: "sistaTidigRiket", v: (l) => { const m = lmed(l, (s) => s.stat.sistaSnodag); return m != null && R.sista - m >= 14 ? R.sista - m : null; },
    t: (l) => `Snön smälter tidigt här: vid länets medianstation brukar sista snön försvinna runt ${sasongsdagText(lmed(l, (s) => s.stat.sistaSnodag))}, mot ${sasongsdagText(R.sista)} i landet.` },
  { id: "maxDjuptRiket", v: (l) => { const m = lmed(l, (s) => s.stat.medianMaxCm); return m != null && m >= R.max * 1.5 ? m / R.max : null; },
    t: (l) => `Snötäcket blir djupt: en normal vinter når medianstationen i länet ${cm(Math.round(lmed(l, (s) => s.stat.medianMaxCm)))} som mest, mot ${cm(Math.round(R.max))} i landet.` },
  { id: "maxGruntRiket", v: (l) => { const m = lmed(l, (s) => s.stat.medianMaxCm); return m != null && m <= R.max * 0.6 ? R.max / Math.max(1, m) : null; },
    t: (l) => `Ett normalt vintermaximum är bara ${cm(Math.round(lmed(l, (s) => s.stat.medianMaxCm)))} vid länets medianstation, mot ${cm(Math.round(R.max))} i landet som helhet.` },
  { id: "d25Riket", v: (l) => { const m = lmed(l, (s) => s.stat.dagar25); return m != null && m - R.d25 >= 60 ? m - R.d25 : null; },
    t: (l) => `Minst 25 cm snö ligger ${st(Math.round(lmed(l, (s) => s.stat.dagar25)), "dag", "dagar")} en normal vinter vid länets medianstation.` },
  // ---- Stationerna i länet mot varandra
  { id: "hojdSkillnad", v: (l) => { const a = sorterad(l, (s) => s.hojd); if (a.length < 3) return null; const h = a[0].hojd - a.at(-1).hojd, d = a[0].stat.snodagarPerSasong - a.at(-1).stat.snodagarPerSasong; return h >= 200 && d >= 30 ? d : null; },
    t: (l) => { const a = sorterad(l, (s) => s.hojd); return `Höjden gör skillnad: ${a[0].namn} på ${tal(a[0].hojd)} meter över havet har snö ${a[0].stat.snodagarPerSasong} dagar en normal vinter, ${a.at(-1).namn} på ${tal(a.at(-1).hojd)} meter ${a.at(-1).stat.snodagarPerSasong}.`; } },
  { id: "hojdOmvand", v: (l) => { const a = sorterad(l, (s) => s.hojd); if (a.length < 3) return null; const d = a.at(-1).stat.snodagarPerSasong - a[0].stat.snodagarPerSasong; return a[0].hojd - a.at(-1).hojd >= 50 && d >= 10 ? d : null; },
    t: (l) => { const a = sorterad(l, (s) => s.hojd); return `Höjden avgör inte allt: ${a.at(-1).namn}, bara ${tal(a.at(-1).hojd)} meter över havet, har snö fler dagar en normal vinter (${a.at(-1).stat.snodagarPerSasong}) än länets högst belägna station med statistik, ${a[0].namn} (${a[0].stat.snodagarPerSasong}).`; } },
  { id: "forstaSpridning", v: (l) => { const a = sorterad(l, (s) => s.stat.forstaSnodag, true); return a.length >= 3 && a.at(-1).stat.forstaSnodag - a[0].stat.forstaSnodag >= 35 ? a.at(-1).stat.forstaSnodag - a[0].stat.forstaSnodag : null; },
    t: (l) => { const a = sorterad(l, (s) => s.stat.forstaSnodag, true); return `Första snön kommer normalt redan ${sasongsdagText(a[0].stat.forstaSnodag)} vid ${a[0].namn}, men först ${sasongsdagText(a.at(-1).stat.forstaSnodag)} vid ${a.at(-1).namn}.`; } },
  { id: "julSpridning", v: (l) => { const a = sorterad(l, (s) => s.stat.vitJul?.andel); return a.length >= 3 && a[0].stat.vitJul.andel - a.at(-1).stat.vitJul.andel >= 50 ? a[0].stat.vitJul.andel - a.at(-1).stat.vitJul.andel : null; },
    t: (l) => { const a = sorterad(l, (s) => s.stat.vitJul?.andel); return `Chansen till vit jul skiljer sig mycket inom länet: ${a[0].stat.vitJul.andel} procent vid ${a[0].namn}, ${a.at(-1).stat.vitJul.andel} procent vid ${a.at(-1).namn}.`; } },
  { id: "sistaSpridning", v: (l) => { const a = sorterad(l, (s) => s.stat.sistaSnodag); return a.length >= 3 && a[0].stat.sistaSnodag - a.at(-1).stat.sistaSnodag >= 35 ? a[0].stat.sistaSnodag - a.at(-1).stat.sistaSnodag : null; },
    t: (l) => { const a = sorterad(l, (s) => s.stat.sistaSnodag); return `På våren ligger snön kvar till runt ${sasongsdagText(a[0].stat.sistaSnodag)} vid ${a[0].namn}, medan den vid ${a.at(-1).namn} normalt är borta redan ${sasongsdagText(a.at(-1).stat.sistaSnodag)}.`; } },
  { id: "aldstaArkiv", v: (l) => { const a = l.stationer.filter((s) => s.stat?.arkivFran).sort((x, y) => x.stat.arkivFran.localeCompare(y.stat.arkivFran)); return a.length ? -Date.parse(a[0].stat.arkivFran) : null; },
    t: (l) => { const s = l.stationer.filter((x) => x.stat?.arkivFran).sort((x, y) => x.stat.arkivFran.localeCompare(y.stat.arkivFran))[0]; return `Längst mätserie i länet har ${s.namn}, där SMHI:s kontrollerade arkiv börjar ${datumText(s.stat.arkivFran)}.`; } },
  { id: "nyttRekord", v: (l) => { const a = l.stationer.filter((s) => s.stat?.rekord && (s.stat.antalSasonger ?? 0) >= 15).sort((x, y) => y.stat.rekord.datum.localeCompare(x.stat.rekord.datum)); return a[0] && +a[0].stat.rekord.datum.slice(0, 4) >= SENASTE_VINTER - 3 ? Date.parse(a[0].stat.rekord.datum) : null; },
    t: (l) => { const s = l.stationer.filter((x) => x.stat?.rekord && (x.stat.antalSasonger ?? 0) >= 15).sort((x, y) => y.stat.rekord.datum.localeCompare(x.stat.rekord.datum))[0]; return `Det senaste stationsrekordet i länet sattes vid ${s.namn}: ${cm(s.stat.rekord.cm)} den ${datumText(s.stat.rekord.datum)}.`; } },
  { id: "flestStationer", v: (l) => akt(l).length,
    t: (l) => `Med ${tal(akt(l).length)} stationer med aktuell mätning är länet det tätast mätta i landet räknat i antal stationer.` },
  { id: "majSno", v: (l) => { const s = manadsStation(l, 4); return s && s.stat.manad[4].andelSno >= 25 ? s.stat.manad[4].andelSno : null; },
    t: (l) => { const s = manadsStation(l, 4); return `Vid ${s.namn} ligger snö kvar ${s.stat.manad[4].andelSno} procent av majdagarna under de fullständigt mätta vintrarna.`; } },
  { id: "oktSno", v: (l) => { const s = manadsStation(l, 9); return s && s.stat.manad[9].andelSno >= 20 ? s.stat.manad[9].andelSno : null; },
    t: (l) => { const s = manadsStation(l, 9); return `Redan i oktober ligger snö ${s.stat.manad[9].andelSno} procent av dagarna vid ${s.namn}, länets snösäkraste station den månaden.`; } },
  // ---- Förra vintern och den senaste veckan
  { id: "forraJulAlla", v: (l) => { const a = forra(l).filter((x) => x.v.julCm != null); return a.length >= 4 && a.every((x) => x.v.julCm >= 1) ? a.length : null; },
    t: (l) => `Julafton ${SENASTE_VINTER} var vit vid alla ${tal(forra(l).filter((x) => x.v.julCm != null).length)} stationer i länet som mätte hela den vintern.` },
  { id: "forraJulIngen", v: (l) => { const a = forra(l).filter((x) => x.v.julCm != null); return a.length >= 4 && a.every((x) => x.v.julCm < 1) ? a.length : null; },
    t: (l) => `Julafton ${SENASTE_VINTER} var grön vid samtliga ${tal(forra(l).filter((x) => x.v.julCm != null).length)} stationer i länet som mätte hela den vintern.` },
  { id: "forraJulDelad", v: (l) => { const a = forra(l).filter((x) => x.v.julCm != null); const k = a.filter((x) => x.v.julCm >= 1).length; return a.length >= 4 && k > 0 && k < a.length ? -Math.abs(k / a.length - 0.5) : null; },
    t: (l) => { const a = forra(l).filter((x) => x.v.julCm != null); return `Julafton ${SENASTE_VINTER} var vit vid ${tal(a.filter((x) => x.v.julCm >= 1).length)} av länets ${tal(a.length)} stationer som mätte hela den vintern.`; } },
  { id: "forraMest", v: (l) => { const a = forra(l); return a.length >= 3 ? Math.max(...a.map((x) => x.v.maxCm)) : null; },
    t: (l) => { const x = [...forra(l)].sort((a, b) => b.v.maxCm - a.v.maxCm)[0]; return `Mest snö förra vintern, ${sasongText(SENASTE_VINTER)}, hade ${x.s.namn} med ${cm(x.v.maxCm)} den ${datumText(x.v.maxDatum)}.`; } },
  { id: "veckaOkat", v: (l) => { const a = vecka(l); const k = a.filter((x) => x.d >= 3).length; return a.length >= 4 && k / a.length >= 0.6 ? k / a.length : null; },
    t: (l) => { const a = vecka(l); return `Snödjupet har ökat med minst 3 cm den senaste veckan vid ${tal(a.filter((x) => x.d >= 3).length)} av länets ${tal(a.length)} stationer med jämförbara mätningar.`; } },
  { id: "veckaMinskat", v: (l) => { const a = vecka(l); const k = a.filter((x) => x.d <= -3).length; return a.length >= 4 && k / a.length >= 0.5 ? k / a.length : null; },
    t: (l) => { const a = vecka(l); return `Den senaste veckan har snödjupet minskat med minst 3 cm vid ${tal(a.filter((x) => x.d <= -3).length)} av länets ${tal(a.length)} stationer med jämförbara mätningar.`; } },
  { id: "barTrotsNormalt", v: (l) => { const a = akt(l).filter((s) => s.senaste.cm < 1 && (normalNu(s)?.andelSno ?? 0) >= 50); return a.length >= 2 ? a.length : null; },
    t: (l) => { const a = akt(l).filter((s) => s.senaste.cm < 1 && (normalNu(s)?.andelSno ?? 0) >= 50); return `${a.length > 4 ? `${tal(a.length)} stationer` : lista(a.map((s) => s.namn))} har barmark i morse, fast snö normalt ligger där mer än varannan dag under ${halvText(HALV_NU)}.`; } },
  { id: "storstaDjup", v: (l) => { const a = akt(l); if (a.length < 3) return null; const s = [...a].sort((x, y) => y.senaste.cm - x.senaste.cm); return s[0].senaste.cm - s.at(-1).senaste.cm >= 25 ? s[0].senaste.cm - s.at(-1).senaste.cm : null; },
    t: (l) => { const s = [...akt(l)].sort((x, y) => y.senaste.cm - x.senaste.cm || x.namn.localeCompare(y.namn, "sv")); return `I morse skilde det ${cm(s[0].senaste.cm - s.at(-1).senaste.cm)} mellan länets stationer: ${cm(s[0].senaste.cm)} vid ${s[0].namn} och ${cm(s.at(-1).senaste.cm)} vid ${s.at(-1).namn}.`; } },
  // ---- Länet vinter för vinter och skidorter
  { id: "decennierNed", v: (l) => { const d = decennier(l); return d && d[0].dagar >= 20 && d[1].dagar <= d[0].dagar * 0.85 ? d[0].dagar / Math.max(1, d[1].dagar) : null; },
    t: (l) => { const d = decennier(l); return `Vintrarna har blivit kortare i länet: medianstationen hade snö ${tal(d[1].dagar)} dagar per vinter ${d[1].fran}–${d[1].till + 1}, mot ${tal(d[0].dagar)} ${d[0].fran}–${d[0].till + 1}.`; } },
  { id: "decennierLika", v: (l) => { const d = decennier(l); return d && d[1].dagar >= d[0].dagar * 0.95 ? d[1].dagar / Math.max(1, d[0].dagar) : null; },
    t: (l) => { const d = decennier(l); return `Antalet snödagar har hållit i sig: ${tal(d[1].dagar)} per vinter vid medianstationen ${d[1].fran}–${d[1].till + 1}, mot ${tal(d[0].dagar)} under ${d[0].fran}–${d[0].till + 1}.`; } },
  { id: "snorikFarsk", v: (l) => { const v = lanVintrarFor(l), x = v.length >= 10 && snorik(l); return x && x.a >= SENASTE_VINTER - 4 ? x.snodagar : null; },
    t: (l) => { const x = snorik(l); return `Den snörikaste vintern i länets mätserie är en av de senaste: ${sasongText(x.a)}, då medianstationen hade snö ${tal(x.snodagar)} dagar.`; } },
  { id: "snofattigFarsk", v: (l) => { const v = lanVintrarFor(l), x = v.length >= 10 && snofattig(l); return x && x.a >= SENASTE_VINTER - 6 ? x.a : null; },
    t: (l) => { const x = snofattig(l); return `Den snöfattigaste vintern i länets serie var ${sasongText(x.a)}, med bara ${st(x.snodagar, "dag", "dagar")} snö vid medianstationen.`; } },
  { id: "snorikGammal", v: (l) => { const v = lanVintrarFor(l), x = v.length >= 15 && snorik(l); return x && x.a <= 2000 ? x.snodagar : null; },
    t: (l) => { const x = snorik(l); return `Ingen vinter sedan dess har nått upp till ${sasongText(x.a)}, då medianstationen i länet hade snö ${tal(x.snodagar)} dagar.`; } },
  { id: "f10TidigRiket", v: (l) => { const m = lmed(l, (s) => s.stat.forsta10Dag); return m != null && R.forsta10 - m >= 30 ? R.forsta10 - m : null; },
    t: (l) => `Minst 10 cm snö brukar ligga redan runt ${sasongsdagText(lmed(l, (s) => s.stat.forsta10Dag))} vid länets medianstation, mot ${sasongsdagText(R.forsta10)} för landet.` },
  { id: "f10SenRiket", v: (l) => { const m = lmed(l, (s) => s.stat.forsta10Dag); return m != null && m - R.forsta10 >= 21 ? m - R.forsta10 : null; },
    t: (l) => `Ett snötäcke på minst 10 cm kommer sent: runt ${sasongsdagText(lmed(l, (s) => s.stat.forsta10Dag))} vid länets medianstation, mot ${sasongsdagText(R.forsta10)} för landet.` },
  { id: "elljus", v: (l) => { const k = [...l.kommuner].sort((a, b) => b.elljusKm - a.elljusKm)[0]; return k && k.elljusKm >= 20 ? k.elljusKm : null; },
    t: (l) => { const k = [...l.kommuner].sort((a, b) => b.elljusKm - a.elljusKm)[0]; return `Flest kilometer elljusspår i länet har ${k.namn}, ${tal(Math.round(k.elljusKm))} km enligt OpenStreetMap.`; } },
  { id: "liftar", v: (l) => anl(l).reduce((t, a) => t + a.liftar, 0) || null,
    t: (l) => { const a = anl(l); return `Länet har ${tal(a.length)} skidanläggningar med sammanlagt ${tal(a.reduce((t, x) => t + x.liftar, 0))} liftar i OpenStreetMap, flest av alla län; störst är ${a[0].namn} med ${tal(a[0].liftar)}.`; } },
  { id: "farstStationer", v: (l) => (AKT_LAN.includes(l) ? -akt(l).length : null),
    t: (l) => `Länet har bara ${tal(akt(l).length)} stationer med aktuell snödjupsmätning, färst av alla län, så närmaste station kan ligga långt från din ort.` },
  { id: "lagland", v: (l) => { const a = l.stationer; return a.length >= 3 && Math.max(...a.map((s) => s.hojd)) <= 60 ? -Math.max(...a.map((s) => s.hojd)) : null; },
    t: (l) => `Alla länets ${tal(l.stationer.length)} stationer ligger lägre än ${tal(Math.max(...l.stationer.map((s) => s.hojd)) + 1)} meter över havet.` },
  { id: "kommunerUtan", v: (l) => { const k = l.kommuner.filter((x) => !akt(l).some((s) => s.kommun === x.namn)); return l.kommuner.length >= 5 && k.length / l.kommuner.length >= 0.4 ? k.length / l.kommuner.length : null; },
    t: (l) => { const k = l.kommuner.filter((x) => !akt(l).some((s) => s.kommun === x.namn)); return `${tal(k.length)} av länets ${tal(l.kommuner.length)} kommuner saknar en egen station med aktuell mätning; tabellen nedan visar närmaste station för var och en.`; } },
  { id: "overNormalAndel", v: (l) => { const a = akt(l).map(avvikelse).filter((x) => x != null); const k = a.filter((x) => x >= 1).length; return a.length >= 4 && k / a.length >= 0.6 ? k / a.length : null; },
    t: (l) => { const a = akt(l).map(avvikelse).filter((x) => x != null); return `${tal(a.filter((x) => x >= 1).length)} av länets ${tal(a.length)} stationer med normalvärden har mer snö än normalt för ${halvText(HALV_NU)}.`; } },
];

const UT = new Map();
const kand = TYPER.map((typ) => ({ typ, k: LAN.map((l) => ({ l, v: typ.v(l) })).filter((x) => x.v != null && Number.isFinite(x.v)).sort((a, b) => b.v - a.v || a.l.slug.localeCompare(b.l.slug)) }))
  .sort((a, b) => a.k.length - b.k.length || a.typ.id.localeCompare(b.typ.id));
// Relativa påståenden ("det tätast mätta", "längst mätserie") får bara gå till länet som faktiskt är mest extremt.
const BARA_FORSTA = new Set(["flestStationer", "farstStationer", "aldstaArkiv", "rekord", "spar", "liftar"]);
const perTyp = new Map();
for (let varv = 1; varv <= MAX_PER_SIDA; varv++) for (const { typ, k } of kand) for (const [i, x] of k.entries()) {
  if ((perTyp.get(typ.id) ?? 0) >= MAX || (BARA_FORSTA.has(typ.id) && i > 0)) break;
  const m = UT.get(x.l.slug) ?? [];
  if (m.length >= varv || m.some((y) => y.id === typ.id)) continue;
  m.push({ id: typ.id, text: typ.t(x.l) });
  UT.set(x.l.slug, m);
  perTyp.set(typ.id, (perTyp.get(typ.id) ?? 0) + 1);
}
const ordning = new Map(TYPER.map((t, i) => [t.id, i]));
export const lanLyft = (l) => (UT.get(l.slug) ?? []).sort((a, b) => ordning.get(a.id) - ordning.get(b.id)).map((x) => x.text);

// Länet mot landet: median över länets stationer med statistik (samma urval som meningarna ovan och som länets
// median på ortssidorna), landets median och länets placering bland länen. Placering 1 = mest snö, tidigast första snö eller senast sista snö.
const MATT = [
  { namn: "Snödagar per vinter", f: (s) => s.stat.snodagarPerSasong, text: (v) => tal(Math.round(v)) },
  { namn: "Första snön, normalt", f: (s) => s.stat.forstaSnodag, text: (v) => sasongsdagText(v), stigande: true },
  { namn: "Sista snön, normalt", f: (s) => s.stat.sistaSnodag, text: (v) => sasongsdagText(v) },
  { namn: "Största snödjup en normal vinter", f: (s) => s.stat.medianMaxCm, text: (v) => cm(Math.round(v)) },
  { namn: "Dagar med minst 10 cm", f: (s) => s.stat.dagar10, text: (v) => tal(Math.round(v)) },
  { namn: "Dagar med minst 25 cm", f: (s) => s.stat.dagar25, text: (v) => tal(Math.round(v)) },
  { namn: "Första 10 cm, normalt", f: (s) => s.stat.forsta10Dag, text: (v) => sasongsdagText(v), stigande: true },
  { namn: "Vit jul", f: (s) => s.stat.vitJul?.andel, text: (v) => `${Math.round(v)} %` },
  { namn: "Rekord i arkivet, median", f: (s) => s.stat.rekord?.cm, text: (v) => cm(Math.round(v)) },
];
export function lanJamforelse(l) {
  return MATT.map((m) => {
    // I tabellen räcker en station (antalet står i sista kolumnen); meningarna kräver minst tre.
    const v = lmed(l, m.f, 1);
    if (v == null) return null;
    const alla = AKT_LAN.map((x) => lmed(x, m.f, 1)).filter((x) => x != null);
    const plats = alla.filter((x) => (m.stigande ? x < v : x > v)).length + 1;
    return { namn: m.namn, lan: m.text(v), riket: m.text(rm(m.f)), plats, av: alla.length, n: stat(l).filter((s) => m.f(s) != null).length };
  }).filter(Boolean);
}

