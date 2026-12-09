// KB:s officiella biblioteksstatistik (statistikåret i data/kb-statistik.json) per kommun, med jämförelser mot riket,
// länet och grannkommunerna. Datafilen skapas av scripts/kb-statistik.py (en gång per år, när KB publicerar i maj).
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { FOLKMANGD } from "@natverk/core/folkmangd.js";

const fil = resolve(process.cwd(), "data/kb-statistik.json");
export const KB = existsSync(fil) ? JSON.parse(readFileSync(fil, "utf8")) : { kommuner: {}, statistikar: null };
const KODER = existsSync(resolve(process.cwd(), "data/kommuner.json"))
  ? JSON.parse(readFileSync(resolve(process.cwd(), "data/kommuner.json"), "utf8")) : [];
const kodPerNamn = new Map(KODER.map((k) => [k.namn, k.kommunkod]));
// Några kommuner (t.ex. Karlstad) redovisar per bibliotek utan invånarantal. Då används SCB:s folkmängd från core.
for (const k of KODER) {
  const r = KB.kommuner[k.kommunkod];
  if (r && !(r.invanare > 0) && FOLKMANGD[k.namn]) { r.invanare = FOLKMANGD[k.namn]; r.invanare_fran_scb = true; }
}
export const AR = KB.statistikar;

/** Rad för en kommun (namn) eller null. 0 tolkas som "uppgift saknas" för fält där 0 inte är rimligt. */
export function kbRad(namn) {
  const r = KB.kommuner[kodPerNamn.get(namn)];
  return r ?? null;
}
const ok = (v) => v != null && v > 0;

/** Nyckeltal per invånare för en rad. */
export function nyckeltal(r) {
  if (!r || !ok(r.invanare)) return null;
  const inv = r.invanare;
  const per = (v, f = 1) => (ok(v) ? (v / inv) * f : null);
  return {
    inv,
    besok: per(r.besok),                      // fysiska besök per invånare
    lan: per(r.lan_fysiska),                  // fysiska lån per invånare
    aktiva: per(r.aktiva_lantagare, 100),     // aktiva låntagare, % av befolkningen
    kostnad: per(r.driftskostnad),            // kr per invånare
    media: per(r.kostnad_media),              // kr per invånare för fysiska medier
    emedia: per(r.kostnad_emedia),            // kr per invånare för e-medier
    eLan: per(r.e_nedladdningar, 1000),       // e-boks-/ljudbokslån per 1 000 invånare
    fjarr: per(r.fjarrinlan, 1000),           // fjärrinlån per 1 000 invånare
    arsverken: per(r.arsverken, 10000),       // årsverken per 10 000 invånare
    stallen: per(r.bemannade, 10000),         // bemannade serviceställen per 10 000 invånare
    aktiviteter: per(r.aktiviteter, 1000),    // programtillfällen per 1 000 invånare
    barnLan: ok(r.invanare_0_17) && ok(r.lan_barn) ? r.lan_barn / r.invanare_0_17 : null,
    timmar: ok(r.timmar_huvud) ? r.timmar_huvud : null,
    kvallHelg: r.timmar_huvud ? r.kvall_helg_huvud ?? 0 : null,
    meroppet: (r.meroppet_huvud ?? 0) + (r.meroppet_ovriga ?? 0),
    bemannade: r.bemannade ?? null,
    integrerade: r.integrerade ?? 0,
    obemannade: r.obemannade ?? 0,
    bokbussar: r.bokbussar ?? 0,
    hallplatser: r.bokbusshallplatser ?? 0,
  };
}

const alla = Object.values(KB.kommuner);
const summa = (f, filter = () => true) => alla.filter(filter).reduce((s, r) => s + (r[f] ?? 0), 0);
const invMed = (f) => summa("invanare", (r) => ok(r[f]) && ok(r.invanare));
const kvot = (f, ggr = 1) => (summa(f, (r) => ok(r[f]) && ok(r.invanare)) / invMed(f)) * ggr;
/** Riket: summor delat med invånare i kommuner som redovisat uppgiften. */
export const RIKET = alla.length ? {
  inv: summa("invanare"),
  besok: kvot("besok"), lan: kvot("lan_fysiska"), aktiva: kvot("aktiva_lantagare", 100), kostnad: kvot("driftskostnad"),
  media: kvot("kostnad_media"), emedia: kvot("kostnad_emedia"), eLan: kvot("e_nedladdningar", 1000), fjarr: kvot("fjarrinlan", 1000),
  arsverken: kvot("arsverken", 10000), stallen: kvot("bemannade", 10000), aktiviteter: kvot("aktiviteter", 1000),
  summaBesok: summa("besok"), summaLan: summa("lan_fysiska"), summaAktiva: summa("aktiva_lantagare"), summaE: summa("e_nedladdningar"),
  summaFjarr: summa("fjarrinlan"), summaStallen: summa("bemannade"), summaBokbussar: summa("bokbussar"), summaObemannade: summa("obemannade"),
  summaKostnad: summa("driftskostnad"), summaAktiviteter: summa("aktiviteter"),
  medianTimmar: median(alla.map((r) => r.timmar_huvud).filter(ok)),
  medMeroppet: alla.filter((r) => (r.meroppet_huvud ?? 0) + (r.meroppet_ovriga ?? 0) > 0).length,
  medKvallHelg: alla.filter((r) => ok(r.kvall_helg_huvud)).length,
  medBokbuss: alla.filter((r) => ok(r.bokbussar)).length,
  antal: alla.length,
} : null;

function median(xs) {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null;
}

/** Plats (1 = högst) bland kommuner med uppgiften, och antal kommuner som rangordnats. */
const NT = new Map(Object.entries(KB.kommuner).map(([kod, r]) => [kod, nyckeltal(r)]));
export function plats(namn, falt) {
  const kod = kodPerNamn.get(namn);
  const mitt = NT.get(kod)?.[falt];
  if (mitt == null) return null;
  const varden = [...NT.values()].map((x) => x?.[falt]).filter((v) => v != null);
  // minst: antal kommuner med samma eller högre värde (delad plats räknas fullt).
  return { plats: varden.filter((v) => v > mitt).length + 1, minst: varden.filter((v) => v >= mitt).length, av: varden.length };
}
/** Alla kommuner (namn) sorterade efter ett nyckeltal, högst först. */
export function topplista(falt, n = 10, { minInv = 0 } = {}) {
  const namnPerKod = new Map(KODER.map((k) => [k.kommunkod, k.namn]));
  return [...NT.entries()].filter(([, x]) => x?.[falt] != null && x.inv >= minInv)
    .sort((a, b) => b[1][falt] - a[1][falt]).slice(0, n).map(([kod, x]) => ({ namn: namnPerKod.get(kod), varde: x[falt], inv: x.inv }));
}
/** Länets nyckeltal (summor över länets kommuner). */
export function lanTal(lanNamn) {
  const rader = KODER.filter((k) => k.lan === lanNamn).map((k) => KB.kommuner[k.kommunkod]).filter(Boolean);
  if (!rader.length) return null;
  const s = (f) => rader.filter((r) => ok(r[f]) && ok(r.invanare)).reduce((a, r) => a + r[f], 0);
  const inv = (f) => rader.filter((r) => ok(r[f]) && ok(r.invanare)).reduce((a, r) => a + r.invanare, 0);
  const k = (f, g = 1) => (inv(f) ? (s(f) / inv(f)) * g : null);
  return { besok: k("besok"), lan: k("lan_fysiska"), aktiva: k("aktiva_lantagare", 100), kostnad: k("driftskostnad"), eLan: k("e_nedladdningar", 1000), timmar: median(rader.map((r) => r.timmar_huvud).filter(ok)) };
}
export const komma = (x, d = 1) => (x == null ? "–" : x.toFixed(d).replace(".", ","));
export const heltal = (x) => (x == null ? "–" : String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, " "));
