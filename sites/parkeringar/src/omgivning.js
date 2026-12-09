// Målpunkter runt en parkering: vårdcentraler (1177), bibliotek (KB:s biblioteksdatabas), simhallar och laddstationer
// (öppna kartdata). Datan finns redan i repot hos systersajterna och läses skrivskyddat; saknas en fil blir listan tom.
// Laddstationerna läses från ett incheckat utdrag (scripts/laddstationer-utdrag.mjs), eftersom källfilen inte är incheckad.
// Avstånd är fågelvägen. Inget hittas på: en målpunkt visas bara med namn och läge från källan.
import { readFileSync, existsSync } from "node:fs";
import { avstandKm } from "@natverk/core/katalog.js";

const lasJson = (fil, reserv) => { try { return existsSync(fil) ? JSON.parse(readFileSync(fil, "utf8")) : reserv; } catch { return reserv; } };
const senast = (a) => a.map((x) => x.uppdaterad).filter(Boolean).sort().at(-1) ?? null;

const vard = lasJson("../vardcentralen/data/enheter.json", []).filter((x) => x.lat != null);
const bibl = lasJson("../biblioteken/data/bibliotek.json", []).filter((x) => x.lat != null && !["bokbuss", "utlaningsstation"].includes(x.typ));
// Simhallsdatan har poster som inte är bad (Badhusgaraget, Badhusparksscenen, Friskis & Svettis, en gymreception).
// Med här: poster med bassänguppgifter eller ett badord i namnet, men aldrig garage, scener eller receptioner.
const ARBAD = /(bad|sim|aqua|akva|äventyr)/i, INTEBAD = /(garage|scen\b|scenen|reception|friskis)/i;
const sim = lasJson("../simhallar/data/simhallar.json", []).filter((x) => x.lat != null && x.typ !== "utomhusbad" && (x.extra?.bassanger || ARBAD.test(x.namn)) && !INTEBAD.test(x.namn));
const ladd = lasJson("data/laddstationer-osm.json", { stationer: [] });

const VARDTYP = { "vårdcentral": "Vårdcentral", "hälsocentral": "Hälsocentral", "husläkarmottagning": "Husläkarmottagning", "familjeläkarmottagning": "Familjeläkarmottagning", "läkarhus": "Läkarhus", "närmottagning": "Närmottagning", "sjukstuga": "Sjukstuga", "distriktssköterskemottagning": "Distriktssköterskemottagning", filial: "Vårdcentral (filial)" };
const SIMTYP = { badhus: "Badhus", simhall: "Simhall", "äventyrsbad": "Äventyrsbad" };

/** Källor med datum, för källrutan på sidor som visar målpunkter. */
export const OMGIVNING_KALLOR = {
  vard: { namn: "1177 Hitta vård", url: "https://www.1177.se/hitta-vard/", datum: senast(vard) },
  bibl: { namn: "KB:s biblioteksdatabas", url: "https://bibdb.libris.kb.se/", datum: senast(bibl) },
  sim: { namn: "Simhallar: öppna kartdata", url: "/datakallor/", datum: senast(sim) },
  ladd: { namn: "Laddstationer: OpenStreetMap", url: "https://www.openstreetmap.org/copyright", datum: ladd.hamtad },
};

// Grovt rutnät (cirka 1 km) så att varje sida bara räknar avstånd till punkter i närheten.
const RUTA = 0.01;
function index(punkter) {
  const m = new Map();
  for (const p of punkter) {
    const k = `${Math.floor(p.lat / RUTA)}:${Math.floor(p.lon / (RUTA * 2))}`;
    (m.get(k) ?? m.set(k, []).get(k)).push(p);
  }
  return (e, km) => {
    const out = [];
    const r = Math.ceil(km / 1.1) + 1, a = Math.floor(e.lat / RUTA), o = Math.floor(e.lon / (RUTA * 2));
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (const p of m.get(`${a + i}:${o + j}`) ?? []) {
      const d = avstandKm(e, p);
      if (d <= km) out.push({ p, km: d });
    }
    return out.sort((x, y) => x.km - y.km);
  };
}
const iVard = index(vard), iBibl = index(bibl), iSim = index(sim), iLadd = index(ladd.stationer);

/** Vårdcentraler, bibliotek och simhallar inom maxKm från parkeringen, närmast först. */
export function malpunkter(e, maxKm = 0.5, n = 8) {
  if (e.lat == null) return [];
  return [
    ...iVard(e, maxKm).map(({ p, km }) => ({ namn: p.namn, slag: VARDTYP[p.typ] ?? "Vårdcentral", km, kalla: "vard" })),
    ...iBibl(e, maxKm).map(({ p, km }) => ({ namn: p.namn, slag: p.typ === "huvudbibliotek" ? "Huvudbibliotek" : "Bibliotek", km, kalla: "bibl" })),
    ...iSim(e, maxKm).map(({ p, km }) => ({ namn: p.namn, slag: SIMTYP[p.typ] ?? "Simhall", km, kalla: "sim" })),
  ].sort((a, b) => a.km - b.km).slice(0, n);
}

/** Publika laddstationer inom maxKm (stationer bara för kunder är bortplockade i utdraget). */
export function laddstationerNara(e, maxKm = 0.5, n = 6) {
  if (e.lat == null) return [];
  // Namn som bara är operatören ("Mer", "Tesla") säger inte var stationen ligger: skriv operatör och gata,
  // och hoppa över stationen om gata saknas.
  return iLadd(e, maxKm).map(({ p, km }) => {
    const generisk = !p.namn || (p.kedja && p.namn.trim().toLowerCase() === p.kedja.trim().toLowerCase()) || !/\s/.test(p.namn.trim());
    if (!generisk) return { ...p, km };
    return p.gata ? { ...p, namn: `${p.kedja ?? p.namn}, ${p.gata}`, km } : null;
  }).filter(Boolean).reduce((ut, s) => {
    // Samma operatörs laddstolpar ligger ofta som flera punkter längs en gata. Poster med SAMMA operatör, på samma gata
    // och inom 150 m blir en rad. Varje post behåller sina egna värden (delar); cellen visar dem per effekt och typ,
    // aldrig gruppens högsta. Olika operatörer slås aldrig ihop.
    const op = (x) => x.kedja ?? x.namn;
    const del = { kw: s.kw ?? null, dc: !!s.dc, uttag: s.uttag ?? null };
    const dubbel = s.gata && ut.find((x) => x.gata === s.gata && op(x) === op(s) && avstandKm(x, s) <= 0.15);
    if (!dubbel) ut.push({ ...s, delar: [del] });
    else dubbel.delar.push(del);
    return ut;
  }, []).slice(0, n);
}
