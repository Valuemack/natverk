// Mottagningens egna texter i kontaktkortet på 1177 (granskning 2026-12-10): tillfällig information med datum,
// vägbeskrivning, hitta inne i huset, praktisk information och vaccination. Det här är uppgifter som bara gäller
// den mottagningen. Rader som många mottagningar delar (regionens standardtext, t.ex. "gå till www.eniro.se")
// tas bort med en tröskel: en rad visas bara om högst RADGRANS kontaktkort i landet har samma rad.
// Texterna återges ordagrant med källa och hämtningsdatum, högst MAX_ORD ord per avsnitt.
import * as SAJT from "../site.js";
import { kort } from "./vag1.js";

const RADGRANS = 8;
const MAX_ORD = 110;
const ent = (s) => s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const html = (s) => ent(String(s ?? "").replace(/<\/(p|li|div|h\d)>|<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, " "));
const rader = (xs) => (Array.isArray(xs) ? xs : [xs]).flatMap((x) => html(x).split(/\n+/))
  .map((s) => s.replace(/\s+/g, " ").replace(/\s+([.,:;!?])/g, "$1").trim())
  // Bara rader med minst tre ord; "OBS!", "." och rubrikord utan innehåll tas bort.
  .filter((s) => s.split(" ").filter((w) => /[a-zåäö]/i.test(w)).length >= 3);
const nyckel = (s) => s.toLowerCase().replace(/\d+/g, "#").replace(/[^a-zåäöé# ]+/g, " ").replace(/\s+/g, " ").trim();
// Tröskeln gäller varje mening för sig, så att en vanlig mening inte slinker igenom för att den står på samma rad
// som ett telefonnummer eller en annan unik uppgift.
// Delas bara efter ord på minst tre bokstäver, så att "kl. 8" och "t.ex. Buss" inte delas.
const meningar = (s) => s.split(/(?<=[a-zåäö]{3}[.!?]|[)!?])\s+(?=[A-ZÅÄÖ])/);

function texter(c) {
  if (!c) return null;
  const P = c.PracticalInformation;
  return {
    tillf: c.TemporaryInformation?.Comment ? rader(c.TemporaryInformation.Comment) : [],
    fran: c.TemporaryInformation?.FromDate?.slice(0, 10) ?? null,
    till: c.TemporaryInformation?.ToDate?.slice(0, 10) ?? null,
    vag: rader(c.RoadDescription ?? []),
    inne: rader(c.IndoorRouteDescription ?? []),
    patient: rader(c.PatientInformation ?? []),
    praktiskt: P ? [...rader(P.Preamble ?? []), ...(P.Facilities ?? []).flatMap((f) => rader(f.Description ?? []).map((d) => (f.Title?.trim() ? `${f.Title.trim()}: ${d}` : d)))] : [],
  };
}

let _frek;
function frekvens() {
  if (_frek) return _frek;
  _frek = new Map();
  for (const e of SAJT.KAT.enheter) {
    const t = texter(kort(e));
    if (!t) continue;
    for (const s of new Set([...t.tillf, ...t.vag, ...t.inne, ...t.patient, ...t.praktiskt].flatMap(meningar).map(nyckel))) _frek.set(s, (_frek.get(s) ?? 0) + 1);
  }
  return _frek;
}
const sallsynt1 = (s) => (frekvens().get(nyckel(s)) ?? 0) <= RADGRANS;
// En rad visas bara när alla dess meningar är ovanliga; annars kunde ett telefonnummer stå kvar utan sitt sammanhang.
const rensa = (s) => (meningar(s).every(sallsynt1) ? s : "");
// Hela rader tills ordgränsen nås (minst en rad om den första är kort nog).
const kapa = (xs) => { const ut = []; let n = 0; for (const s of xs) { const w = s.split(" ").length; if (n + w > MAX_ORD) break; ut.push(s); n += w; } return ut; };
const VACCIN = /vaccin/i;

/**
 * Avsnitten för en mottagning, eller null. idag = byggdatum (ÅÅÅÅ-MM-DD); tillfällig information som har gått ut
 * visas inte. Vaccinationsrader samlas i ett eget avsnitt och tas bort ur de andra.
 */
export function kortTexter(e, idag) {
  const t = texter(kort(e));
  if (!t) return null;
  const s = (xs) => xs.map(rensa).filter((x) => x.split(" ").length >= 3);
  const giltig = !t.till || t.till >= idag;
  const tillf = giltig ? s(t.tillf) : [];
  const alla = [...tillf, ...s(t.patient), ...s(t.praktiskt)];
  const vaccin = kapa([...new Set(alla.filter((x) => VACCIN.test(x)))]);
  const utan = (xs) => xs.filter((x) => !VACCIN.test(x));
  const ut = {
    tillf: kapa(utan(tillf)), fran: t.fran, till: t.till,
    vaccin,
    hitta: kapa([...new Set([...s(t.vag), ...s(t.inne)])]),
    bra: kapa([...new Set(utan([...s(t.patient), ...s(t.praktiskt)]))]),
  };
  return ut.tillf.length || ut.vaccin.length || ut.hitta.length || ut.bra.length ? ut : null;
}
