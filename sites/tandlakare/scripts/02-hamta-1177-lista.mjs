// Hämtar 1177.se Hitta vård-listan för vårdtypen "Tandvård" -> data/raw/1177-tandvard.json.
// Sökresultatet är serverrenderat; robots.txt för 1177.se tillåter /hitta-vard/. Takt: högst 1 anrop/s.
// Skriver inte över befintlig lista om hämtningen är ofullständig (< 98 % av träffarna).
import path from "node:path";
import { RAW_DIR, politeFetch, writeJson, nowIso, preloadedState } from "./lib.mjs";

const CARETYPE = "Tandvård", BATCH = 100;
const url = (p) => `https://www.1177.se/hitta-vard/?${new URLSearchParams({ caretype: CARETYPE, s: "name", region: "00", batchsize: String(BATCH), p: String(p) })}`;
const hits = new Map();
let total = null;
for (let p = 1; p < 60; p++) {
  const r = await politeFetch(url(p), { minIntervalMs: 1200 });
  if (!r.ok) throw new Error(`HTTP ${r.status} för ${url(p)}`);
  const res = preloadedState(await r.text()).Content.SearchResult;
  total = res.TotalHits;
  for (const h of res.SearchHits) hits.set(h.HsaId, h);
  console.log(`sida ${p}: ${res.SearchHits.length} träffar (totalt ${hits.size}/${total})`);
  if (!res.SearchHits.length || hits.size >= total || !res.NextPage) break;
}
if (hits.size < Math.max(1000, total * 0.98)) throw new Error(`fick bara ${hits.size} av ${total} – avbryter`);
writeJson(path.join(RAW_DIR, "1177-tandvard.json"), { hamtad: nowIso(), caretype: CARETYPE, kalla: url(1), totalHits: total, enheter: [...hits.values()] });
console.log(`Klart: ${hits.size} tandvårdsenheter`);
