// Koordinatkonverteringen SWEREF 99 TM → WGS84 (egen invers transversal Mercator).
import { test } from "node:test";
import assert from "node:assert/strict";
import { swerefTillWgs84, avstand } from "../src/lib/sweref.js";

// Oberoende framåtprojektion WGS84 → SWEREF 99 TM (Lantmäteriets formler, samma som i
// sites/bensinstationer/scripts/lib.mjs) för att kontrollera att inversen går tillbaka exakt.
function wgs84TillSweref(lat, lon) {
  const a = 6378137.0, f = 1 / 298.257222101, lon0 = 15.0, k0 = 0.9996, FN = 0.0, FE = 500000.0;
  const e2 = f * (2 - f), n = f / (2 - f), ah = (a / (1 + n)) * (1 + (n * n) / 4 + (n ** 4) / 64);
  const A = e2, B = (5 * e2 * e2 - e2 ** 3) / 6, C = (104 * e2 ** 3 - 45 * e2 ** 4) / 120, D = (1237 * e2 ** 4) / 1260;
  const b1 = n / 2 - (2 * n * n) / 3 + (5 * n ** 3) / 16 + (41 * n ** 4) / 180;
  const b2 = (13 * n * n) / 48 - (3 * n ** 3) / 5 + (557 * n ** 4) / 1440;
  const b3 = (61 * n ** 3) / 240 - (103 * n ** 4) / 140, b4 = (49561 * n ** 4) / 161280;
  const rad = Math.PI / 180, phi = lat * rad, s = Math.sin(phi);
  const phis = phi - s * Math.cos(phi) * (A + B * s * s + C * s ** 4 + D * s ** 6);
  const dl = (lon - lon0) * rad, xi = Math.atan(Math.tan(phis) / Math.cos(dl)), eta = Math.atanh(Math.cos(phis) * Math.sin(dl));
  const N = k0 * ah * (xi + b1 * Math.sin(2 * xi) * Math.cosh(2 * eta) + b2 * Math.sin(4 * xi) * Math.cosh(4 * eta) + b3 * Math.sin(6 * xi) * Math.cosh(6 * eta) + b4 * Math.sin(8 * xi) * Math.cosh(8 * eta)) + FN;
  const E = k0 * ah * (eta + b1 * Math.cos(2 * xi) * Math.sinh(2 * eta) + b2 * Math.cos(4 * xi) * Math.sinh(4 * eta) + b3 * Math.cos(6 * xi) * Math.sinh(6 * eta) + b4 * Math.cos(8 * xi) * Math.sinh(8 * eta)) + FE;
  return { N, E };
}

test("medelmeridianen: E = 500 000 ger 15° Ö, N = 0 ger ekvatorn", () => {
  const p = swerefTillWgs84(500000, 0);
  assert.ok(Math.abs(p.lat) < 1e-9 && Math.abs(p.lon - 15) < 1e-9);
  const q = swerefTillWgs84(500000, 6650000);
  assert.ok(Math.abs(q.lon - 15) < 1e-9);
});

test("tur och retur genom framåtprojektionen stämmer på under 1 mm över hela Sverige", () => {
  for (const [lat, lon] of [[55.34, 13.36], [57.7, 11.97], [59.3293, 18.0686], [63.83, 20.26], [65.58, 22.15], [68.35, 18.83], [69.06, 20.55], [56.2, 15.6]]) {
    const { N, E } = wgs84TillSweref(lat, lon);
    const p = swerefTillWgs84(E, N);
    assert.ok(avstand(lat, lon, p.lat, p.lon) < 0.001, `${lat},${lon}`);
  }
});

test("kända punkter i PTS-utdraget hamnar rätt", () => {
  // Bankomat, Järnvägsplan 1, Eskilstuna (vid Eskilstuna central): ca 59,37° N 16,51° Ö
  const esk = swerefTillWgs84(585605, 6582172);
  assert.ok(Math.abs(esk.lat - 59.368) < 0.01 && Math.abs(esk.lon - 16.508) < 0.02, JSON.stringify(esk));
  // Bankomat, Järnvägsgatan 1, Linköping (vid Linköpings central): ca 58,42° N 15,62° Ö
  const lkp = swerefTillWgs84(536534, 6475227);
  assert.ok(Math.abs(lkp.lat - 58.417) < 0.01 && Math.abs(lkp.lon - 15.625) < 0.02, JSON.stringify(lkp));
});

test("avstånd: en breddgrad är ungefär 111 km", () => {
  const d = avstand(59, 18, 60, 18);
  assert.ok(Math.abs(d - 111195) < 50, String(d));
});
