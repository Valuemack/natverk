// SCB (CC0): tilltalsnamn år för år 1999–2020 (BE0001TNamn10), medelålder 2005–2020 (BE0001T08AR) för sajtens namn,
// och de 100 vanligaste tilltalsnamnen efter födelseår 1922–2021 (BE0001T100). Resultat: data/scb-namn-ar.json.
import { hamta, skrivJson } from "./lib.mjs";
import { sidnamn } from "./sidnamn.mjs";

const BAS = "https://api.scb.se/OV0104/v1/doris/sv/ssd/BE/BE0001/BE0001G";
const lista = new Set(sidnamn().alla);
const post = (t, query) => hamta(`${BAS}/${t}`, { metod: "POST", json: true, kropp: { query, response: { format: "json" } } });

async function perAr(tabell) {
  const meta = await hamta(`${BAS}/${tabell}`, { json: true });
  const v = meta.variables.find((x) => x.code === "Tilltalsnamn");
  const koder = v.values.filter((k) => lista.has(k.slice(0, -1)));
  const innehall = meta.variables.find((x) => x.code === "ContentsCode").values[0];
  const ut = {};
  for (let i = 0; i < koder.length; i += 250) {
    const d = await post(tabell, [
      { code: "Tilltalsnamn", selection: { filter: "item", values: koder.slice(i, i + 250) } },
      { code: "ContentsCode", selection: { filter: "item", values: [innehall] } },
    ]);
    for (const r of d.data) {
      const val = r.values[0];
      if (val === ".." || val === "-" ) continue;
      const [kod, ar] = r.key;
      ((ut[kod.slice(0, -1)] ??= {})[kod.slice(-1)] ??= {})[ar] = Number(val);
    }
  }
  console.log(`${tabell}: ${Object.keys(ut).length} namn`);
  return ut;
}
const tilltal = await perAr("BE0001TNamn10");
const medelalder = await perAr("BE0001T08AR");
const m100 = await hamta(`${BAS}/BE0001T100`, { json: true });
const d100 = await post("BE0001T100", [{ code: "Tilltalsnamn", selection: { filter: "all", values: ["*"] } }]);
const fodelsear = {};
const kod100 = m100.variables.find((x) => x.code === "Tilltalsnamn");
const text100 = Object.fromEntries(kod100.values.map((k, i) => [k, kod100.valueTexts[i]]));
for (const r of d100.data) {
  const [kod, ar] = r.key;
  const kon = kod.startsWith("1") ? "M" : "K";
  ((fodelsear[text100[kod]] ??= {})[kon] ??= {})[ar] = Number(r.values[0]) || 0;
}
console.log(`BE0001T100: ${Object.keys(fodelsear).length} namn`);
skrivJson("scb-namn-ar.json", {
  kalla: "SCB, Statistikdatabasen: BE0001TNamn10 (tilltalsnamn 1999–2020), BE0001T08AR (medelålder 2005–2020), BE0001T100 (de 100 vanligaste efter födelseår 1922–2021), CC0",
  hamtad: new Date().toISOString().slice(0, 10),
  tilltal, medelalder, fodelsear,
});
