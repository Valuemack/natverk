// SSB, Statistisk sentralbyrå (Norge), CC BY 4.0 (godkänt av ägaren 2026-12-11): personer med förnamnet i Norge
// (tabell 10501, 2013–2025) och födda/namngivna per år (tabell 10467, 1880–2025; SSB redovisar inte tal under 4 och
// inte antal före 1945). Bara namn som SSB redovisar (minst 200 bärare året före). Resultat: data/ssb-norge.json.
import { hamta, skrivJson } from "./lib.mjs";
import { sidnamn } from "./sidnamn.mjs";

const API = "https://data.ssb.no/api/v0/no/table/";
const lista = new Set(sidnamn().alla.map((n) => n.toLowerCase()));
const ut = {};
async function tabell(nr, innehall) {
  const meta = await hamta(API + nr, { json: true });
  const v = meta.variables.find((x) => x.code === "Fornavn");
  const koder = v.values.map((k, i) => [k, v.valueTexts[i]]).filter(([, t]) => lista.has(t.toLowerCase()));
  const rad = {};
  for (let i = 0; i < koder.length; i += 100) {
    const d = await hamta(API + nr, { metod: "POST", json: true, kropp: { query: [
      { code: "Fornavn", selection: { filter: "item", values: koder.slice(i, i + 100).map(([k]) => k) } },
      { code: "ContentsCode", selection: { filter: "item", values: [innehall] } },
    ], response: { format: "json-stat2" } } });
    const ids = d.dimension.Fornavn.category.index, tider = d.dimension.Tid.category.index;
    const nT = Object.keys(tider).length;
    for (const [kod, ix] of Object.entries(ids)) {
      const t = koder.find(([k]) => k === kod)[1];
      const kon = kod.startsWith("1") ? "K" : "M";
      for (const [ar, j] of Object.entries(tider)) {
        const x = d.value[ix * nT + j];
        if (x != null) ((rad[t] ??= {})[kon] ??= {})[ar] = x;
      }
    }
  }
  console.log(`${nr}: ${Object.keys(rad).length} namn`);
  return rad;
}
const personer = await tabell("10501", "Personer");
const fodda = await tabell("10467", "Personer");
for (const [n, o] of Object.entries(personer)) for (const [k, v] of Object.entries(o)) ((ut[n] ??= {})[k] ??= {}).personer = { 2013: v["2013"] ?? null, 2025: v["2025"] ?? null };
for (const [n, o] of Object.entries(fodda)) for (const [k, v] of Object.entries(o)) {
  const e = Object.entries(v).filter(([, x]) => x > 0);
  if (!e.length) continue;
  const topp = e.reduce((a, b) => (b[1] > a[1] ? b : a));
  ((ut[n] ??= {})[k] ??= {}).fodda = { toppAr: Number(topp[0]), toppAntal: topp[1], ar2025: v["2025"] ?? null, forstaAr: Number(e[0][0]) };
}
skrivJson("ssb-norge.json", {
  kalla: "Statistisk sentralbyrå (SSB), tabell 10501 (personer etter fornavn) och 10467 (fødte etter fornavn)",
  url: "https://www.ssb.no/befolkning/navn/statistikk/navn",
  licens: "CC BY 4.0",
  hamtad: new Date().toISOString().slice(0, 10),
  namn: ut,
});
