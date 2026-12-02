// Beräkningar för de skräddarsydda kommunsidorna i våg 1 (src/components/KommunV1.astro).
// Allt räknas ur apotekens ordinarie tider, kedjornas avvikande tider och sparade helgtider – inga påhittade uppgifter.
import {
  MED_TIDER, KOMMUNER, HELGDAGAR, helgStatus, narmasteMed, senastVardag, tidigastVardag, oppetDag, efterStangning, klSlut, kl, lista,
} from "../site.js";
import { avstandKm, grannkommuner, dagText } from "@natverk/core/katalog.js";

/**
 * Orterna som folk söker på (Search Console 2026-11-03–30: "apotek knislinge", "apotek järpen", "apotek kisa" …).
 * Används i titel och H1 när apoteken ligger i en annan ort än kommunens namn.
 */
export const PLATS = {
  "ostra-goinge": "Knislinge och Broby",
  are: "Åre och Järpen",
  kinda: "Kisa",
  vaggeryd: "Vaggeryd och Skillingaryd",
  "malung-salen": "Malung och Sälen",
  ragunda: "Hammarstrand",
  "dals-ed": "Ed (Dals-Ed)",
  salem: "Salem och Rönninge",
  arjang: "Årjäng och Töcksfors",
  storuman: "Storuman och Tärnaby",
  flen: "Flen och Malmköping",
  torsby: "Torsby och Likenäs",
  ale: "Ale",
};

/** "Kronans Apotek Svenljunga" → "Kronans Apotek" när orten redan står i titeln. */
export const kortNamn = (a, plats) => {
  if (/\d/.test(a.namn) && a.kedja && a.kedja !== "Fristående") return a.kedja; // "Apotek Hjärtat Magasinsgatan 10, Ed"
  const n = a.namn.replace(new RegExp(`[ ,]+(${[a.ort, a.kommun, ...plats.replace(/[()]/g, "").split(/ och | /)].filter(Boolean).join("|")})$`, "i"), "").trim();
  return n.includes(" ") ? n : a.namn; // "Apoteket Lysekil" ska inte bli bara "Apoteket"
};

/**
 * En mening om var man handlar efter stängning när kommunen bara har ett apotek. Formuleringen följer läget
 * (avstånd, om samma apotek också är närmast på söndagar), så att sidorna inte blir samma mening med nya namn.
 */
export function altMening(ensam, kvall, sonAlt) {
  if (!kvall) return "";
  const t = klSlut(senastVardag(kvall.a)), km = kvall.km, egen = klSlut(senastVardag(ensam));
  const kmT = km < 10 ? `${km.toFixed(1).replace(".", ",")} km` : `${Math.round(km)} km`;
  const ocksaSon = sonAlt && sonAlt.a === kvall.a ? " Samma apotek är också närmast på söndagar." : "";
  if (km < 15) return `Kvällstid är ${kvall.a.namn} i grannkommunen ${kvall.a.kommun} närmast – ${kmT} bort och öppet till ${t}.${ocksaSon}`;
  if (km < 35) return `Efter ${egen} får du åka till ${kvall.a.kommun}, där ${kvall.a.namn} ligger ${kmT} bort och har öppet till ${t} på vardagar.${ocksaSon}`;
  return `Närmaste kvällsöppna apotek ligger hela ${kmT} bort (${kvall.a.namn} i ${kvall.a.kommun}, till ${t}), så handla gärna före ${egen}.${ocksaSon}`;
}

const DYGNET = MED_TIDER.filter((a) => a.dygnet);

/** Vart man vänder sig när apoteken i kommunen har stängt: en rad per behov, med närmaste apotek och avstånd. */
export function narAndraStanger(k) {
  const ap = k.medTider, egna = new Set(k.apotek);
  const rader = [];
  const vSen = Math.max(0, ...ap.map(senastVardag));
  const sentInne = ap.filter((a) => senastVardag(a) >= 21 * 60).sort((x, y) => senastVardag(y) - senastVardag(x));
  if (sentInne.length) rader.push({ behov: "Kvällsöppet i kommunen", a: sentInne[0], tid: `vardagar till ${klSlut(senastVardag(sentInne[0]))}` });
  else {
    const x = narmasteMed(k, (a) => senastVardag(a) >= 21 * 60, 1, egna)[0];
    if (x) rader.push({ behov: "Närmaste kvällsöppna", a: x.a, km: x.km, tid: `vardagar till ${klSlut(senastVardag(x.a))}` });
  }
  const sonInne = ap.filter((a) => oppetDag(a, "sun")).sort(efterStangning("sun"));
  if (!sonInne.length) {
    const x = narmasteMed(k, (a) => oppetDag(a, "sun"), 1, egna)[0];
    if (x) rader.push({ behov: "Närmaste söndagsöppna", a: x.a, km: x.km, tid: `söndag ${dagText(x.a.oppettider.sun).toLowerCase()}` });
  }
  const lorInne = ap.some((a) => oppetDag(a, "sat"));
  if (!lorInne) {
    const x = narmasteMed(k, (a) => oppetDag(a, "sat"), 1, egna)[0];
    if (x) rader.push({ behov: "Närmaste lördagsöppna", a: x.a, km: x.km, tid: `lördag ${dagText(x.a.oppettider.sat).toLowerCase()}` });
  }
  const tidigInne = Math.min(Infinity, ...ap.map(tidigastVardag));
  if (tidigInne > 8 * 60) {
    const x = narmasteMed(k, (a) => tidigastVardag(a) <= 8 * 60, 1, egna, 60)[0];
    if (x) rader.push({ behov: "Öppnar 08 eller tidigare", a: x.a, km: x.km, tid: `vardagar från ${kl(tidigastVardag(x.a))}` });
  }
  // Sjukhusapotek känns bara igen på namnet, så "närmaste" visas inte (ett sjukhusapotek med annat namn kan ligga närmare).
  const d = k.lat == null ? null : DYGNET.filter((a) => !egna.has(a)).map((a) => ({ a, km: avstandKm(k, a) })).sort((x, y) => x.km - y.km)[0];
  if (d && d.km <= 80) rader.push({ behov: "Dygnet runt", a: d.a, km: d.km, tid: "alla dagar 00–24" });
  return { rader, vSen };
}

/** Genitiv: "Svenljungas", men "Vännäs". */
export const gen = (s) => (/[sxz]$/i.test(s) ? s : `${s}s`);

/** De närmaste helgdagarna: kommunens egna publicerade tider, och närmaste öppna apotek om alla här har stängt. */
export function helgdagarFram(k, n = 5) {
  return HELGDAGAR.slice(0, n).map((h) => {
    const egna = helgStatus(h.nasta, k.medTider);
    const oppnaHar = egna.filter((x) => x.oppet);
    let narmast = null;
    if (!oppnaHar.length && k.lat != null) {
      narmast = helgStatus(h.nasta).filter((x) => x.oppet && x.a.kommun !== k.namn && x.a.lat != null)
        .map((x) => ({ ...x, km: avstandKm(k, x.a) })).filter((x) => x.km <= 100).sort((a, b) => a.km - b.km)[0] ?? null;
    }
    return { h, egna, oppnaHar, narmast };
  });
}

/** Grannkommunerna med avstånd och deras längsta öppettider. */
export function grannarMedTider(k, n = 8) {
  return grannkommuner(k, KOMMUNER, n).map((g) => {
    const sist = [...g.medTider].sort((x, y) => senastVardag(y) - senastVardag(x))[0];
    const son = g.medTider.filter((a) => oppetDag(a, "sun")).sort(efterStangning("sun"))[0];
    return { g, km: avstandKm(k, g), antal: g.apotek.length, sist, son };
  });
}

export { lista };
