// Gemensamma hjälpfunktioner för vinter-sajtens dataskript. Beroendefritt, Node 18+.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const DATA = path.join(ROT, "data");
export const RAW = path.join(DATA, "raw");
export const OSM = path.resolve(ROT, "..", "osm-data");
export const UA = "Mozilla/5.0 (compatible; vinterdata/1.0; oppen-data-sammanstallning)";
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

export function lasJson(p, standard = undefined) {
  try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return standard; }
}
export function skrivJson(p, obj, snygg = false) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  const tmp = p + ".tmp";
  fs.writeFileSync(tmp, snygg ? JSON.stringify(obj, null, 1) : JSON.stringify(obj));
  fs.renameSync(tmp, p);
}
/** Ålder på fil i timmar (Infinity om den saknas). */
export function alderTimmar(p) {
  try { return (Date.now() - fs.statSync(p).mtimeMs) / 3.6e6; } catch { return Infinity; }
}

let senast = 0;
/** fetch med max 1 anrop/sekund, generisk User-Agent och omförsök. */
export async function hamta(url, { text = false, forsok = 4 } = {}) {
  let fel;
  for (let i = 0; i < forsok; i++) {
    const vanta = 1100 - (Date.now() - senast);
    if (vanta > 0) await sleep(vanta);
    senast = Date.now();
    try {
      const r = await fetch(url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(90_000) });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return text ? await r.text() : await r.json();
    } catch (e) {
      fel = e;
      await sleep(3000 * (i + 1));
    }
  }
  throw new Error(`${url}: ${fel?.message ?? fel}`);
}

/** "Malmö" → "malmo". Samma regel som @natverk/core/katalog.js. */
export function slug(text) {
  return String(text).toLowerCase()
    .replace(/[åä]/g, "a").replace(/ö/g, "o").replace(/é/g, "e").replace(/ü/g, "u")
    .normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " och ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

const R = 6371000;
export function avstandM(lat1, lon1, lat2, lon2) {
  const t = Math.PI / 180, dLa = (lat2 - lat1) * t, dLo = (lon2 - lon1) * t;
  const a = Math.sin(dLa / 2) ** 2 + Math.cos(lat1 * t) * Math.cos(lat2 * t) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
export function langdM(pts) {
  let s = 0;
  for (let i = 1; i < pts.length; i++) if (pts[i - 1] && pts[i]) s += avstandM(pts[i - 1].lat, pts[i - 1].lon, pts[i].lat, pts[i].lon);
  return s;
}
