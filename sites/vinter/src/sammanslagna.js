// Avsnitt på länssidan för orter som slagits ihop med länet (src/data/sammanslagningar.json, ägarens beslut 2026-12-11).
// Visar det som stod på ortssidan och är belagt: dagens snödjup, förändringen på en vecka, stationen och orterna den
// mäter för, de fullständigt mätta vintrarna och arkivrekordet. Inga normalvärden (för få vintrar).
// Varje formulering (normaliserad som i sidsparr.mjs) får stå i högst fyra avsnitt, så att texten inte blir en mall.
import { SAMMANSLAGNA, dagens, vardeFore, datumText, cm, tal, km, st, iOrt } from "./site.js";
import { normalForm } from "./avsnitt.js";

const TAK = 4;
const forms = new Map();
const valj = (...v) => {
  const m = v.filter(Boolean).find((x) => (forms.get(normalForm(x)) ?? 0) < TAK);
  if (m) forms.set(normalForm(m), (forms.get(normalForm(m)) ?? 0) + 1);
  return m ?? null;
};

const UT = new Map();
for (const p of SAMMANSLAGNA) {
  const s = p.s, nu = s.senaste, f7 = vardeFore(s, 7), t = [];
  const andra = p.orter.filter((o) => o.namn !== p.namn);
  t.push(valj(
    `Snödjupet för ${p.namn} mäts vid SMHI:s station ${s.namn}, ${tal(s.hojd)} meter över havet${andra.length ? `, som också gäller ${andra.map((o) => o.namn).join(", ")}` : ""}.`,
    `${s.namn} (${tal(s.hojd)} meter över havet) är närmaste snödjupsstation för ${p.namn}${andra.length ? ` och ${andra.map((o) => o.namn).join(", ")}` : ""}.`,
    `Närmast ${p.namn} mäter SMHI snödjupet vid ${s.namn}, på ${tal(s.hojd)} meters höjd.`,
    `För ${p.namn} används stationen ${s.namn}${andra.length ? `, som även täcker ${andra.map((o) => o.namn).join(", ")}` : ""}; den ligger ${tal(s.hojd)} meter över havet.`));
  if (nu) {
    const d = f7 != null ? nu.cm - f7 : null, dt = datumText(nu.datum, true);
    const nyss = dagens(s) ? "i morse" : `den ${dt}`;
    t.push(d == null ? valj(`Senaste mätningen, ${dt}, visade ${cm(nu.cm)}.`, `${s.namn} rapporterade ${cm(nu.cm)} den ${dt}.`)
      : d >= 3 ? valj(`Snödjupet har ökat med ${cm(d)} på en vecka och var ${cm(nu.cm)} ${nyss}.`, `På en vecka har snön vuxit från ${cm(f7)} till ${cm(nu.cm)} (${dt}).`, `${cm(nu.cm)} snö ${nyss}, ${cm(d)} mer än för en vecka sedan.`)
      : d <= -3 ? valj(`Snön har minskat med ${cm(-d)} på en vecka, till ${cm(nu.cm)} ${nyss}.`, `Från ${cm(f7)} för en vecka sedan har snödjupet sjunkit till ${cm(nu.cm)} (${dt}).`, `${cm(-d)} mindre snö än för en vecka sedan: ${cm(nu.cm)} ${nyss}.`)
      : nu.cm < 1 ? valj(`Marken var bar ${nyss}, och så har det sett ut hela veckan.`, `Ingen snö ${nyss} vid ${s.namn}, inte heller för en vecka sedan.`, `Barmark vid stationen ${nyss} (${dt}).`)
      : valj(`Snödjupet ${nyss} var ${cm(nu.cm)}, nästan detsamma som för en vecka sedan.`, `${cm(nu.cm)} snö ${nyss}; veckan har inte ändrat mycket.`, `Oförändrat runt ${cm(nu.cm)} den senaste veckan (${dt}).`));
  }
  const v = s.stat?.sasonger ?? [];
  if (v.length) {
    const mest = [...v].sort((a, b) => b.maxCm - a.maxCm)[0], minst = [...v].sort((a, b) => a.snodagar - b.snodagar)[0];
    t.push(valj(
      `Stationen har bara ${st(v.length, "fullständigt mätt vinter", "fullständigt mätta vintrar")}, för få för normalvärden; mest snö gav ${mest.s}/${String(mest.s + 1).slice(2)} med ${cm(mest.maxCm)}.`,
      `Av ${st(v.length, "mätt vinter", "mätta vintrar")} var ${mest.s}/${String(mest.s + 1).slice(2)} snörikast (${cm(mest.maxCm)}) och ${minst.s}/${String(minst.s + 1).slice(2)} gav minst antal snödagar, ${tal(minst.snodagar)}.`,
      `Snörikaste vintern bland de ${tal(v.length)} mätta var ${mest.s}/${String(mest.s + 1).slice(2)}, då snön nådde ${cm(mest.maxCm)} ${mest.maxDatum ? datumText(mest.maxDatum) : ""}.`.replace(" .", "."),
      `Serien är kort (${st(v.length, "vinter", "vintrar")}); toppen nåddes ${mest.s}/${String(mest.s + 1).slice(2)} med ${cm(mest.maxCm)}.`));
  }
  if (s.stat?.rekord) t.push(valj(
    `Arkivets högsta värde är ${cm(s.stat.rekord.cm)} från ${datumText(s.stat.rekord.datum)}.`,
    `Rekordet i stationens arkiv: ${cm(s.stat.rekord.cm)}, ${datumText(s.stat.rekord.datum)}.`,
    `Mest snö som mätts vid ${s.namn} är ${cm(s.stat.rekord.cm)} (${datumText(s.stat.rekord.datum)}).`,
    `${datumText(s.stat.rekord.datum)} låg det ${cm(s.stat.rekord.cm)}, det högsta i arkivet.`));
  UT.set(p.slug, {
    p, ankare: p.ankare,
    rubrik: `Snödjup ${iOrt(p.namn)}`,
    text: t.filter(Boolean),
    vintrar: v.map((x) => ({ s: x.s, snodagar: x.snodagar, maxCm: x.maxCm, maxDatum: x.maxDatum })),
    orter: p.orter.map((o) => ({ namn: o.namn, km: km(o.km) })),
  });
}
/** Sammanslagna orter i länet, med text och tabell för avsnittet. */
export const sammanslagnaI = (lanNamn) => [...UT.values()].filter((x) => x.p.lan === lanNamn).sort((a, b) => a.p.namn.localeCompare(b.p.namn, "sv"));
