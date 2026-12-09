// Vård när apoteket har stängt: vårdcentraler, närakuter/jourmottagningar och akutmottagningar per kommun.
// Källa: 1177 Hitta vård (Inera AB, uppgifter ur HSA-katalogen), hämtat 2026-11-19 till nätverkets
// vårdcentralssajt (sites/vardcentralen/data). Här läses bara filerna; inget hämtas på nytt.
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { KOMMUNER } from "../site.js";
import { avstandKm } from "@natverk/core/katalog.js";

const las = (f, std) => { const p = resolve(process.cwd(), f); return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : std; };
// VARD_DATA (valfri) pekar på en annan mapp, t.ex. git-versionen av datan för att prova nattbygget.
const VD = process.env.VARD_DATA ?? "../vardcentralen/data";
const ENHETER = las(`${VD}/enheter.json`, []);
const GUIDE = las(`${VD}/guidedata.json`, {});
export const VARD_HAMTAT = GUIDE.hamtat?.jour ?? "2026-11-19";
export const VARDCENTRALEN_URL = "https://vårdcentralen.nu";

const oppen = (t) => t != null && t !== "" && !/^stängt$/i.test(t);

/** Vårdcentraler (och hälsocentraler) i kommunen enligt 1177. */
export function vardcentralerI(k) {
  return ENHETER.filter((e) => e.kommun === k.namn && e.typ !== "filial")
    .map((e) => ({ namn: e.namn, ort: e.ort, adress: [e.gatuadress, e.postnummer, e.ort].filter(Boolean).join(" "), oppettider: e.oppettider,
      lordag: oppen(e.oppettider?.sat), sondag: oppen(e.oppettider?.sun), jour: !!(e.extra?.narakut || e.extra?.jourmottagning), url: e.extra?.url_1177 }))
    .sort((a, b) => (b.sondag - a.sondag) || (b.lordag - a.lordag) || a.namn.localeCompare(b.namn, "sv"));
}

const medKommun = (lista) => (lista ?? []).map((x) => ({ ...x, k: KOMMUNER.find((k) => k.namn === x.kommun) })).filter((x) => x.k);
const JOUR = medKommun(GUIDE.narakutEllerJour?.lista);
const AKUT = medKommun(GUIDE.akutSjukhus?.lista);

/** Närakuter/jourmottagningar och sjukhusens akutmottagningar i kommunen, eller i de närmaste kommunerna som har en. */
function narmast(lista, k, n) {
  const egna = lista.filter((x) => x.k === k);
  if (egna.length) return { egna, andra: [] };
  if (k.lat == null) return { egna: [], andra: [] };
  const per = new Map();
  for (const x of lista) if (x.k.lat != null) (per.get(x.k) ?? per.set(x.k, []).get(x.k)).push(x);
  const andra = [...per].map(([kk, xs]) => ({ k: kk, xs, km: avstandKm(k, kk) })).filter((x) => x.km <= 200).sort((a, b) => a.km - b.km).slice(0, n);
  return { egna: [], andra };
}
export const jourNara = (k) => narmast(JOUR, k, 2);
export const akutNara = (k) => narmast(AKUT, k, 2);
