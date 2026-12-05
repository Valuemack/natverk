// Stationsregistret (data/stationer.json, byggt av scripts/merge.mjs ur kedjornas stationssök och OpenStreetMap).
// Stationerna får inga egna sidor; de visas på /stationer/ (karta och tabeller) och i snabbvalet "närmaste station".
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { slug } from "@natverk/core/katalog.js";

// Samma bolag stavas olika i källorna.
const NAMN = { "fordonsgas sverige": "Fordonsgas", fordonsgas: "Fordonsgas", "oljeshejkerna johnsson": "Oljeshejkerna" };
const kedjenamn = (k) => (k ? NAMN[k.toLowerCase().replace(/\s+ab$/, "")] ?? k.replace(/\s+AB$/, "") : null);
// Vissa kedjor skriver gatunamn i versaler; ord på minst fyra versaler görs om (kortare är förkortningar).
const gemener = (s) => (s ? s.replace(/(^|[\s,(\/-])([A-ZÅÄÖÉ]{4,})(?=[\s.,)\/-]|$)/g, (m, f, w) => f + w[0] + w.slice(1).toLowerCase()) : s);

const ra = JSON.parse(readFileSync(resolve(process.cwd(), "data/stationer.json"), "utf8"));
const dm = (e, k) => e.extra?.drivmedel?.[k] === true;
const tj = (e, k) => e.extra?.tjanster?.[k] === true;

export const STATIONER = ra.map((e) => ({
  namn: gemener(e.namn),
  kedja: kedjenamn(e.kedja),
  typ: e.typ ?? null, // "bemannad" | "obemannad" | "truckstation" | null
  adress: gemener(e.gatuadress) ?? null,
  ort: e.ort && e.ort === e.ort.toUpperCase() ? e.ort[0] + e.ort.slice(1).toLowerCase() : e.ort,
  kommun: e.kommun, lan: e.lan, lat: e.lat, lon: e.lon,
  dygnet: e.extra?.obemannad_dygnet_runt === true || e.extra?.tankning_dygnet_runt === true,
  b95: dm(e, "bensin95"), b98: dm(e, "bensin98"), diesel: dm(e, "diesel"), e85: dm(e, "e85"), hvo: dm(e, "hvo100"),
  gas: dm(e, "biogas"), el: dm(e, "el") || tj(e, "laddning"), adblue: dm(e, "adblue") || tj(e, "adblue"),
  lastbil: tj(e, "truckdiesel") || e.typ === "truckstation",
  osm: (e.kallor ?? []).some((k) => /openstreetmap/i.test(k)),
  uppdaterad: e.uppdaterad ?? null,
}));
export const UPPDATERAD = STATIONER.map((s) => s.uppdaterad).filter(Boolean).sort().at(-1);

export const raknaPer = (lista, f) => {
  const m = new Map();
  for (const x of lista) { const k = f(x); if (k == null) continue; m.set(k, (m.get(k) ?? 0) + 1); }
  return [...m].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]), "sv"));
};

/** Egenskaperna som tabellerna räknar, i visningsordning. */
export const EGENSKAPER = [
  { k: "e85", namn: "E85" }, { k: "hvo", namn: "HVO100" }, { k: "gas", namn: "Fordonsgas" },
  { k: "el", namn: "Laddning" }, { k: "adblue", namn: "AdBlue" }, { k: "lastbil", namn: "Lastbil" }, { k: "dygnet", namn: "Dygnet runt" },
];

export function summera(lista) {
  const o = { n: lista.length, obemannade: lista.filter((s) => s.typ === "obemannad").length, bemannade: lista.filter((s) => s.typ === "bemannad").length, truck: lista.filter((s) => s.typ === "truckstation").length };
  for (const { k } of EGENSKAPER) o[k] = lista.filter((s) => s[k]).length;
  return o;
}

export const LAN = [...new Set(STATIONER.map((s) => s.lan).filter(Boolean))].sort((a, b) => a.localeCompare(b, "sv"))
  .map((namn) => {
    const st = STATIONER.filter((s) => s.lan === namn);
    const kommuner = [...new Set(st.map((s) => s.kommun))].sort((a, b) => a.localeCompare(b, "sv"))
      .map((k) => { const ks = st.filter((s) => s.kommun === k); return { namn: k, ...summera(ks), kedjor: raknaPer(ks, (s) => s.kedja) }; });
    return { namn, id: slug(namn), ...summera(st), kommuner, kedjor: raknaPer(st, (s) => s.kedja) };
  });

export const KEDJOR = raknaPer(STATIONER, (s) => s.kedja).map(([namn, n]) => ({ namn, n, ...summera(STATIONER.filter((s) => s.kedja === namn)) }));
export const TOTALT = summera(STATIONER);
export const ANTAL_KOMMUNER = new Set(STATIONER.map((s) => s.kommun)).size;

/** Kompakt lista för snabbvalet och kartan (/stationer.json). */
export const kompakt = () => STATIONER.filter((s) => s.lat != null && s.lon != null).map((s) => [
  s.namn, s.kedja ?? "", [s.adress, s.ort].filter(Boolean).join(", "), +s.lat.toFixed(5), +s.lon.toFixed(5),
  [s.b95 && "95", s.diesel && "diesel", s.e85 && "E85", s.hvo && "HVO100", s.gas && "gas", s.el && "laddning"].filter(Boolean).join(" · "),
  s.typ === "obemannad" ? "obemannad" : s.typ === "truckstation" ? "truckstation" : s.typ === "bemannad" ? "bemannad" : "",
]);
