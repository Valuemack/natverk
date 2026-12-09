// Folkmängd efter ålder per kommun, län och riket 31 december 2024 (SCB:s statistikdatabas, tabell BE0101A/BefolkningNy, CC0).
// Samma år som folkmängden i core (FOLKMANGD_AR), så att siffrorna stämmer mellan sidorna. Körs för hand en gång per år:
//   node scripts/09-scb-alder.mjs
// Skriver data/ref/scb-alder.json: { ar, kalla, hamtad, region: { "<kod>": { tot, a0_5, a65, a80 } } }.
import { writeFileSync } from "node:fs";
const AR = "2024";
const URL_ = "https://api.scb.se/OV0104/v1/doris/sv/ssd/BE/BE0101/BE0101A/BefolkningNy";
const meta = await (await fetch(URL_)).json();
const regioner = meta.variables.find((v) => v.code === "Region").values;
const aldrar = meta.variables.find((v) => v.code === "Alder").values.filter((a) => a !== "tot");
const fraga = {
  query: [
    { code: "Region", selection: { filter: "item", values: regioner } },
    { code: "Alder", selection: { filter: "item", values: aldrar } },
    { code: "ContentsCode", selection: { filter: "item", values: ["BE0101N1"] } },
    { code: "Tid", selection: { filter: "item", values: [AR] } },
  ],
  response: { format: "json" },
};
const r = await fetch(URL_, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(fraga) });
if (!r.ok) throw new Error(`SCB svarade ${r.status}`);
const j = await r.json();
const region = {};
for (const d of j.data) {
  const [reg, alder] = d.key;
  const n = Number(d.values[0]);
  const a = alder === "100+" ? 100 : Number(alder);
  const x = (region[reg] ??= { tot: 0, a0_5: 0, a65: 0, a80: 0 });
  x.tot += n;
  if (a <= 5) x.a0_5 += n;
  if (a >= 65) x.a65 += n;
  if (a >= 80) x.a80 += n;
}
if (Object.keys(region).length < 300) throw new Error("För få regioner");
writeFileSync(new URL("../data/ref/scb-alder.json", import.meta.url), JSON.stringify({ ar: Number(AR), kalla: "SCB, Folkmängd efter region, ålder och år (BE0101), 31 december, CC0", hamtad: new Date().toISOString().slice(0, 10), region }));
console.log(Object.keys(region).length, region["00"], region["0180"]);
