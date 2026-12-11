// Skatteverket, "Namn på nyfödda" (öppna data, fri användning med källangivelse): tilltalsnamn bland nyfödda per år
// 2021–2025 i hela riket, per län och per kommun (topplistor; Skatteverket visar bara namn med minst 5 barn i gruppen).
// Frågor per namn mot rowstore-API:t (inte hela filen), 1,1 s mellan anropen. 2026 är preliminärt och tas inte med.
// Skatteverket räknar varje stavning för sig. Resultat: data/skv-nyfodda.json.
import { hamta, skrivJson } from "./lib.mjs";
import { sidnamn } from "./sidnamn.mjs";

const API = "https://skatteverket.entryscape.net/rowstore/dataset/da2556d0-c717-45e8-a1d8-3320161d3a7d/json";
const AR = ["2021", "2022", "2023", "2024", "2025"];
const lista = sidnamn().alla;
const ut = {};
let i = 0;
for (const namn of lista) {
  const rader = [];
  for (let off = 0; ; off += 500) {
    const j = await hamta(`${API}?namn=${encodeURIComponent(namn)}&_limit=500&_offset=${off}`, { json: true });
    rader.push(...j.results);
    if (j.results.length < 500) break;
  }
  const r = rader.filter((x) => x.namn === namn && AR.includes(x.fodelsear));
  if (r.length) {
    const o = { t: {}, lan: {}, kom: {} };
    for (const x of r) {
      const kon = x["kön"] === "Kvinna" ? "K" : "M";
      const rad = [Number(x.rangordning), Number(x.antal)];
      if (x.gruppering === "Total") ((o.t[x.fodelsear] ??= {})[kon] = rad);
      else (((x.gruppering === "Län" ? o.lan : o.kom)[x.fodelsear] ??= []).push([x["grupperingsvärde"], kon, ...rad]));
    }
    ut[namn] = o;
  }
  if (++i % 100 === 0) console.log(`${i}/${lista.length}`);
}
skrivJson("skv-nyfodda.json", {
  kalla: "Skatteverket, Namn på nyfödda (öppna data), tilltalsnamn per födelseår 2021–2025: riket, län och kommun",
  url: "https://www.dataportal.se/datasets/26_416",
  hamtad: new Date().toISOString().slice(0, 10),
  namn: ut,
});
console.log(`klart: ${Object.keys(ut).length} av ${lista.length} namn finns hos Skatteverket`);
