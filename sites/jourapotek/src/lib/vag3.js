// SEO-test våg 3 (2026-12-08). Samma listor står i seo-test.json.
// Länssidorna: titel med hela länsnamnet (så att "jourapotek <stad>" går till kommunsidan och inte länet),
// meningar som väljs efter vad som sticker ut i länet, kommuner utan söndags- och kvällsöppet med närmaste
// alternativ och helgdagarna framåt. Stockholms län (våg 1-test) och kontrollänen i våg 1 rörs inte.
import { KONTROLL, TEST_LAN } from "./vag1.js";

const KONTROLL_LAN = new Set(KONTROLL.filter((u) => u.startsWith("/lan/")).map((u) => u.split("/")[2]));
export const V3_LAN = (slug) => !TEST_LAN.has(slug) && !KONTROLL_LAN.has(slug);
