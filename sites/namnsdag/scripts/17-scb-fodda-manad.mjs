// Levande födda per månad i hela riket ur SCB:s öppna statistikdatabas (CC0): tabellen ManadFoddDod
// (födda och döda per månad, 1851–2024) och ManadFoddDodCKM (samma uppgifter för 2025, SCB:s totalrad TotSa). Används på
// månadssidorna (/januari/ … /december/): hur många som föds i månaden, andel av året och hur det har ändrats.
import { hamta, skrivJson } from "./lib.mjs";

const BAS = "https://api.scb.se/OV0104/v1/doris/sv/ssd/BE/BE0101/BE0101G/";
const MANADER = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"];
const ar = {};

for (const tabell of ["ManadFoddDod", "ManadFoddDodCKM"]) {
  const meta = await hamta(BAS + tabell, { json: true });
  const tid = meta.variables.find((v) => v.code === "Tid").values;
  const fodda = meta.variables.find((v) => v.code === "ContentsCode").values.find((_, i, a) => /Födda/i.test(meta.variables.find((v) => v.code === "ContentsCode").valueTexts[i]));
  const svar = await hamta(BAS + tabell, {
    json: true, metod: "POST",
    kropp: {
      query: [
        // ManadFoddDodCKM har en egen totalrad (TotSa) som kan skilja några barn från summan av könen: använd den.
        { code: "Kon", selection: { filter: "item", values: meta.variables.find((v) => v.code === "Kon").values.includes("TotSa") ? ["TotSa"] : ["1", "2"] } },
        { code: "Manad", selection: { filter: "item", values: MANADER } },
        { code: "ContentsCode", selection: { filter: "item", values: [fodda] } },
        { code: "Tid", selection: { filter: "item", values: tid } },
      ],
      response: { format: "json" },
    },
  });
  for (const r of svar.data) {
    const [, manad, y] = r.key;
    const v = Number(r.values[0]);
    if (!Number.isFinite(v)) continue;
    (ar[y] ??= Array(12).fill(0))[Number(manad) - 1] += v;
  }
  console.log(`${tabell}: ${tid[0]}–${tid.at(-1)}`);
}

skrivJson("scb-fodda-manad.json", {
  kalla: "SCB, Statistikdatabasen: BE0101G ManadFoddDod och ManadFoddDodCKM (levande födda per månad, hela riket)",
  url: "https://www.statistikdatabasen.scb.se/pxweb/sv/ssd/START__BE__BE0101__BE0101G/ManadFoddDod/",
  licens: "CC0",
  hamtad: new Date().toISOString().slice(0, 10),
  ar,
});
console.log(`scb-fodda-manad.json: ${Object.keys(ar).length} år`);
