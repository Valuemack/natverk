// Delade hjälpfunktioner. Återanvänder vårdcentralens beprövade 1177- och geo-kod
// (samma källa, samma format) i stället för att kopiera den.
import path from "node:path";
import { fileURLToPath } from "node:url";
export { politeFetch, readJson, writeJson, ensureDir, nowIso, wgs84ToSweref, pointInRings, distToRings, normName, haversineM, slugify } from "../../vardcentralen/scripts/lib.mjs";
export { preloadedState, cardUrl, compactCard, CARD_SCHEMA, BASE_1177 } from "../../vardcentralen/scripts/lib1177.mjs";
export { parseOpeningHours, normPostcode, normUrl, normPhone } from "../../osm-data/scripts/lib.mjs";
export const SITE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const DATA_DIR = path.join(SITE_DIR, "data");
export const RAW_DIR = path.join(DATA_DIR, "raw");
