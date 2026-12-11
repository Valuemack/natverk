// Klinikregistret (data/kliniker.json): 1177 Hitta vård + OpenStreetMap, med priser från klinikernas egna
// webbplatser och Folktandvårdens regionala prislistor. Byggs av scripts/20-kliniker.mjs.
import DATA from "../data/kliniker.json";
import FTV from "../data/ftv-prislistor.json";
import { ref, slug, lanFor } from "./priser.js";
import { malFor, ankareAv } from "./lib/sammanslagning.js";

// Folktandvårdens kliniker får regionens prislista (lagras en gång per län i ftv-prislistor.json).
// Prislistorna gäller allmäntandvård: specialist-, sjukhus- och jourmottagningar har andra priser och får ingen
// prisuppgift (granskning 2026-12-09: 61 sådana mottagningar visade tidigare allmäntandvårdens pris).
const SPECIALIST = /eastmaninstitutet|specialist|käkkirurg|sjukhustandvård|orofacial|jour|akutmottagning/i;
export const ftvAllman = (k) => k.typ === "allmäntandvård" && !SPECIALIST.test(k.namn);
for (const k of DATA.kliniker) if (k.prisTyp === "ftv" && !ftvAllman(k)) { k.prisTyp = null; k.priser = null; }
for (const k of DATA.kliniker) if (k.prisTyp === "ftv" && !k.priser && FTV[k.lan]) k.priser =Object.fromEntries(Object.entries(FTV[k.lan].priser).map(([nr, p]) => [nr, { pris: p, url: FTV[k.lan].url, hamtad: FTV[k.lan].hamtad }]));
// Sammanslagna kliniksidor (src/data/sammanslagningar.json): kliniken får ingen egen sida, och priserna visas i ett
// avsnitt under kommunen på länssidan (ankaret i "till"). Länkar går direkt dit, aldrig via 301.
for (const k of DATA.kliniker) {
  const till = k.egenSida ? malFor(`/klinik/${k.slug}/`) : null;
  if (till) { k.egenSida = false; k.sammanslagen = till; k.avsnittAnkare = ankareAv(till); }
}
export const KLINIKER = DATA.kliniker;
export const KLINIK_STAT = DATA.statistik;
export const KLINIK_BYGGD = DATA.byggd;
export const FTV_LAN = FTV;

const perKommun = new Map();
for (const k of KLINIKER) perKommun.set(k.kommun, [...(perKommun.get(k.kommun) ?? []), k]);
export const klinikerI = (kommun) => perKommun.get(kommun) ?? [];
export const klinikerILan = (kort) => KLINIKER.filter((k) => k.lan === kort);
export const MED_SIDA = KLINIKER.filter((k) => k.egenSida);
/** Kliniker vars prislista är ett eget avsnitt på länssidan (sammanslagna kliniksidor). */
export const MED_AVSNITT = KLINIKER.filter((k) => k.sammanslagen);

export const klinikAnkare = (k) => `k-${k.slug}`;
export const klinikHref = (k) => {
  if (k.egenSida) return `/klinik/${k.slug}/`;
  if (k.sammanslagen) return k.sammanslagen;
  const l = lanFor(k.lan);
  return l?.href ? `${l.href}#${klinikAnkare(k)}` : `/billigast-tandlakare/#${klinikAnkare(k)}`;
};

const DAG = [["mon", "Mån"], ["tue", "Tis"], ["wed", "Ons"], ["thu", "Tor"], ["fri", "Fre"], ["sat", "Lör"], ["sun", "Sön"]];
const tid = (v) => (v && v !== "stängt" ? v.replace(/:00/g, "").replace(/^0/, "").replace(/-0/, "–").replace("-", "–") : null);
/** Öppettider per dag som tabellrader. */
export const oppetRader = (o) => DAG.map(([k, n]) => ({ dag: n, tid: o?.[k] === "stängt" ? "Stängt" : tid(o?.[k]) ?? "–" }));
/** Kort sammanfattning, t.ex. "Mån–fre 8–17". Grupperar dagar i följd med samma tid. */
export function oppetKort(o) {
  if (!o || !Object.values(o).some((v) => v && v !== "stängt")) return "–";
  const d = DAG.map(([k, n]) => ({ n, t: tid(o[k]) })).filter((x) => x.t);
  const grupper = [];
  for (const x of d) { const g = grupper.at(-1); if (g && g.t === x.t && DAG.findIndex(([, n]) => n === g.sista) + 1 === DAG.findIndex(([, n]) => n === x.n)) g.sista = x.n; else grupper.push({ forsta: x.n, sista: x.n, t: x.t }); }
  return grupper.map((g) => `${g.forsta}${g.sista !== g.forsta ? "–" + g.sista.toLowerCase() : ""} ${g.t}`);
}
/** Klinikens pris jämfört med referenspriset, i procent (avrundat). */
export const motRef = (nr, pris) => { const r = ref(nr)?.allman; return r ? Math.round(((pris - r) / r) * 100) : null; };
export const procentText = (d) => (d == null ? "–" : d === 0 ? "±0 %" : `${d > 0 ? "+" : "−"}${Math.abs(d)} %`);
export const webbVisning = (u) => { try { return new URL(/^https?:/i.test(u) ? u : "http://" + u).host.replace(/^www\./, ""); } catch { return u; } };
export const webbHref = (u) => (/^https?:/i.test(u) ? u : "http://" + u);
export const PRISTYP = { egen: "klinikens prislista", kedja: "kedjans prislista", ftv: "Folktandvårdens prislista" };
/** Kort åtgärdsnamn för tabeller: högst fem ord. */
export const kortAtgard = (nr, kortNamn) => { const w = (kortNamn(nr) ?? "").split(" "); return w.length > 5 ? w.slice(0, 5).join(" ").replace(/,$/, "") + " …" : w.join(" "); };
export const kommunAnkare = (namn) => slug(namn);

// Öppettider i sammanfattning: har mottagningen tider alls, öppet efter 17 någon vardag, öppet på lördag/söndag.
const slut = (v) => (v && v !== "stängt" ? v.split(/,\s*/).map((p) => p.split("-")[1]).sort().at(-1) : null);
export const harTider = (k) => Object.values(k.oppettider ?? {}).some((v) => v && v !== "stängt");
export const oppenSent = (k) => ["mon", "tue", "wed", "thu", "fri"].some((d) => (slut(k.oppettider?.[d]) ?? "") > "17:00");
export const oppenHelg = (k, d) => { const v = k.oppettider?.[d]; return !!v && v !== "stängt"; };
