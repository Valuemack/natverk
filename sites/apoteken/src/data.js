// All data som sidorna bygger på. Läser data/apotek.json (samma fil som jourapotek.se läser – ändra inte
// formatet här) och räknar fram kedjor, lägen, län och registerrader. Ingen HTML här.
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { slug, adressRad, talText } from "@natverk/core/katalog.js";
import { FOLKMANGD, FOLKMANGD_AR } from "@natverk/core/folkmangd.js";
import { idagStockholm, iso } from "@natverk/core/datum.js";

export { FOLKMANGD_AR };
export const tal = (n) => talText(n);
export const UPPDATERAD = iso(idagStockholm());

// Bygget körs från sites/apoteken, testerna från natverk-roten.
const DATAFIL = ["data/apotek.json", "sites/apoteken/data/apotek.json"].map((f) => resolve(process.cwd(), f)).find((f) => existsSync(f));
export const RAD = DATAFIL ? JSON.parse(readFileSync(DATAFIL, "utf8")) : [];

/** Senaste datum då någon post stämdes av mot källorna. */
export const DATA_DATUM = RAD.reduce((m, e) => (e.uppdaterad && e.uppdaterad > m ? e.uppdaterad : m), "");

// ---------- Kedjor ----------
// De fyra kedjor som har egna sidor (efterfrågan i Search Console för den gamla egendomen, se README).
export const KEDJOR = [
  { namn: "Kronans Apotek", slug: "kronans-apotek", bolag: "Kronans Apotek AB", webb: "https://www.kronansapotek.se/" },
  { namn: "Apoteket", slug: "apoteket", bolag: "Apoteket AB", webb: "https://www.apoteket.se/" },
  { namn: "Apotek Hjärtat", slug: "apotek-hjartat", bolag: "Apotek Hjärtat AB", webb: "https://www.apotekhjartat.se/" },
  { namn: "DOZ Apotek", slug: "doz-apotek", bolag: "Admenta Sweden AB", webb: "https://www.dozapotek.se/" },
];
const KEDJA_PER_NAMN = new Map(KEDJOR.map((k) => [k.namn, k]));
export const kedjaAv = (namn) => KEDJA_PER_NAMN.get(namn) ?? null;

// ---------- Läge (härlett ur apotekets namn och gatuadress) ----------
export const LAGEN = [
  { id: "ica-maxi", namn: "ICA Maxi", re: /ica maxi/i, mat: true },
  { id: "ica-kvantum", namn: "ICA Kvantum", re: /kvantum/i, mat: true },
  { id: "ica-supermarket", namn: "ICA Supermarket", re: /ica supermarket/i, mat: true },
  { id: "sjukhus", namn: "sjukhus", re: /sjukhus|lasarett(?!sgatan)|akademiska|sahlgrenska|karolinska/i },
  { id: "vardcentral", namn: "vårdcentral", re: /vårdcentral|hälsocentral/i },
  { id: "centrum", namn: "centrum eller galleria", re: /centrum|galleri|köpcentrum|handelsplats/i },
];
export const lageAv = (e) => LAGEN.find((l) => l.re.test(`${e.namn} ${e.gatuadress ?? ""}`)) ?? null;

// ---------- Apotek ----------
const ARSKOD = (d) => (d ? String(d).slice(0, 4) : null);
const forsta = (s) => (s ?? "").trim().charAt(0).toLocaleUpperCase("sv-SE");

/** Apotek med disk som tar emot kunder (samma urval som apotekens egen sök- och kartdata). */
export const APOTEK = RAD.filter((e) => e.namn && e.kommun && (e.typ === "butik" || e.typ === "okänd"))
  .map((e) => {
    const k = kedjaAv(e.kedja);
    const egenRegisterSida = k ? `/kedjor/${k.slug}/` : "/kedjor/";
    const lage = lageAv(e);
    return {
      id: e.id, slug: e.slug || slug(e.namn), namn: e.namn, kedja: e.kedja ?? "Fristående", kedjaSlug: k?.slug ?? null,
      tillstandshavare: e.tillstandshavare, orgNr: e.org_nr, ar: ARSKOD(e.tillstand_fran), tillstandFran: e.tillstand_fran,
      gatuadress: e.gatuadress, postnummer: e.postnummer, ort: e.ort || e.kommun, kommun: e.kommun, lan: e.lan,
      adress: adressRad(e), lat: e.lat, lon: e.lon, webb: e.webb, telefon: e.telefon, telefonTyp: e.telefon_typ,
      lage, bokstav: forsta(e.ort || e.kommun),
      // Eget bolag = tillståndshavaren är inte kedjans eget bolag.
      egetBolag: !!(k && e.tillstandshavare && e.tillstandshavare !== k.bolag),
      href: `${egenRegisterSida}#${e.slug || slug(e.namn)}`,
    };
  })
  .sort((a, b) => a.ort.localeCompare(b.ort, "sv") || a.namn.localeCompare(b.namn, "sv"));

/** Poster i registret som inte tar emot kunder vid en disk (e-handel, dos, distans, stängt för allmänheten). */
export const UTAN_DISK = RAD.filter((e) => e.namn && !(e.typ === "butik" || e.typ === "okänd"))
  .map((e) => ({ namn: e.namn, typ: e.typ, kedja: e.kedja, tillstandshavare: e.tillstandshavare, ort: e.ort || e.kommun, kommun: e.kommun, ar: ARSKOD(e.tillstand_fran) }))
  .sort((a, b) => a.typ.localeCompare(b.typ, "sv") || a.tillstandshavare.localeCompare(b.tillstandshavare, "sv") || a.ort.localeCompare(b.ort, "sv"));

// ---------- Hjälpare ----------
export const raknaPer = (lista, nyckel) => {
  const m = new Map();
  for (const x of lista) { const k = typeof nyckel === "function" ? nyckel(x) : x[nyckel]; if (k != null) m.set(k, (m.get(k) ?? 0) + 1); }
  return [...m].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]), "sv"));
};
export const procent = (del, hel) => `${(hel ? (100 * del) / hel : 0).toFixed(0)} %`;
export const lista = (arr) => (arr.length <= 1 ? arr.join("") : `${arr.slice(0, -1).join(", ")} och ${arr.at(-1)}`);
export const kortLan = (l) => l.replace(/ län$/, "").replace(/s$/, "");

export const LAN = [...new Set(APOTEK.map((e) => e.lan))].sort((a, b) => a.localeCompare(b, "sv"));
export const KOMMUNER = [...new Set(APOTEK.map((e) => e.kommun))].sort((a, b) => a.localeCompare(b, "sv"));
export const folkILan = (lan) => [...new Set(APOTEK.filter((e) => e.lan === lan).map((e) => e.kommun))].reduce((s, k) => s + (FOLKMANGD[k] ?? 0), 0);
export const FOLK_TOTALT = Object.values(FOLKMANGD).reduce((a, b) => a + b, 0);

/** Kedjor per kommun: kommun -> Set(kedja). */
export const KEDJOR_I_KOMMUN = APOTEK.reduce((m, e) => m.set(e.kommun, (m.get(e.kommun) ?? new Set()).add(e.kedja)), new Map());
/** Kommuner där bara en kedja (eller ett fristående bolag) har apotek, per kedjenamn. */
export const ENSAM_KEDJA = (() => {
  const ut = new Map();
  for (const [kommun, set] of KEDJOR_I_KOMMUN) if (set.size === 1) { const k = [...set][0]; ut.set(k, [...(ut.get(k) ?? []), kommun]); }
  for (const v of ut.values()) v.sort((a, b) => a.localeCompare(b, "sv"));
  return ut;
})();

/** Nyckeltal för en grupp apotek. */
export function sammanfatta(enheter) {
  return {
    antal: enheter.length,
    kommuner: new Set(enheter.map((e) => e.kommun)).size,
    lan: new Set(enheter.map((e) => e.lan)).size,
    orter: new Set(enheter.map((e) => e.ort)).size,
    bolag: new Set(enheter.map((e) => e.tillstandshavare)).size,
    perLan: raknaPer(enheter, "lan"),
    perLage: raknaPer(enheter.filter((e) => e.lage), (e) => e.lage.namn),
    perAr: raknaPer(enheter, "ar").sort((a, b) => String(a[0]).localeCompare(String(b[0]))),
    kundtjanst: raknaPer(enheter.filter((e) => e.telefonTyp === "kundservice"), "telefon")[0]?.[0] ?? null,
  };
}

export const kedjansApotek = (namn) => APOTEK.filter((e) => e.kedja === namn);
export const OVRIGA = APOTEK.filter((e) => !kedjaAv(e.kedja));
export const MATBUTIK = APOTEK.filter((e) => e.lage?.mat);

/** Kompakt lista för knappen "Närmaste apotek" (/apotekslista.json). */
export const narmasteJson = () => JSON.stringify(APOTEK.filter((e) => e.lat != null).map((e) => ({
  n: e.namn, a: e.adress, k: e.kedja, h: e.href, la: +e.lat.toFixed(4), lo: +e.lon.toFixed(4),
})));
