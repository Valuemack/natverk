// Hämtar 1177.se-kontaktkortet för varje tandvårdsenhet (öppettider, adress, webb, ägarform).
// Cache per HSA-id i data/raw/1177-kort/. Takt: högst 1 anrop/s.
//   --max-age-h=20 (standard)  --limit=N (test)
import fs from "node:fs";
import path from "node:path";
import { RAW_DIR, politeFetch, readJson, writeJson, ensureDir, nowIso, preloadedState, cardUrl, compactCard, CARD_SCHEMA } from "./lib.mjs";

const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? Number(a.split("=")[1]) : d; };
const maxAgeMs = arg("max-age-h", 20) * 3600e3, limit = arg("limit", Infinity);
const dir = ensureDir(path.join(RAW_DIR, "1177-kort"));
const lista = readJson(path.join(RAW_DIR, "1177-tandvard.json"));
let hamtade = 0, cache = 0, fel = 0;
for (const h of lista.enheter) {
  const f = path.join(dir, h.HsaId.replace(/[^A-Za-z0-9_-]/g, "_") + ".json");
  if (fs.existsSync(f) && Date.now() - fs.statSync(f).mtimeMs < maxAgeMs && readJson(f, {}).schema === CARD_SCHEMA) { cache++; continue; }
  if (hamtade >= limit) break;
  const url = cardUrl(h.HsaId);
  try {
    const r = await politeFetch(url, { minIntervalMs: 1100 });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const card = preloadedState(await r.text()).Content?.Card;
    if (!card || card.HsaId !== h.HsaId) throw new Error("kortet saknas eller fel HSA-id");
    writeJson(f, { schema: CARD_SCHEMA, hamtad: nowIso(), url, kanonisk: h.Url ? "https://www.1177.se" + h.Url : null, card: compactCard(card) });
    if (++hamtade % 100 === 0) console.log(`${hamtade} kort hämtade (${cache} i cache)`);
  } catch (e) { fel++; console.warn(`  ! ${h.HsaId} ${h.Heading}: ${e.message}`); }
}
console.log(`Klart: ${hamtade} hämtade, ${cache} från cache, ${fel} misslyckades`);
