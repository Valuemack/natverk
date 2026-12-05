// SWEREF 99 TM (EPSG:3006) <-> WGS84. Gauss–Krügers formler enligt Lantmäteriet (GRS 80,
// medelmeridian 15° Ö, skala 0,9996, falsk easting 500 000 m). Egen implementation, inga paket.
const a = 6378137.0;
const f = 1 / 298.257222101;
const LON0 = 15.0, K0 = 0.9996, FN = 0.0, FE = 500000.0;
const e2 = f * (2 - f);
const n = f / (2 - f);
const ah = (a / (1 + n)) * (1 + (n * n) / 4 + (n ** 4) / 64);
const RAD = Math.PI / 180;

/** Invers transversal Mercator: N (y) och E (x) i meter → { lat, lon } i grader. */
export function swerefTillWgs84(E, N) {
  const d1 = n / 2 - (2 * n * n) / 3 + (37 * n ** 3) / 96 - (n ** 4) / 360;
  const d2 = (n * n) / 48 + (n ** 3) / 15 - (437 * n ** 4) / 1440;
  const d3 = (17 * n ** 3) / 480 - (37 * n ** 4) / 840;
  const d4 = (4397 * n ** 4) / 161280;
  const As = e2 + e2 ** 2 + e2 ** 3 + e2 ** 4;
  const Bs = -(7 * e2 ** 2 + 17 * e2 ** 3 + 30 * e2 ** 4) / 6;
  const Cs = (224 * e2 ** 3 + 889 * e2 ** 4) / 120;
  const Ds = -(4279 * e2 ** 4) / 1260;
  const xi = (N - FN) / (K0 * ah);
  const eta = (E - FE) / (K0 * ah);
  const xp = xi
    - d1 * Math.sin(2 * xi) * Math.cosh(2 * eta) - d2 * Math.sin(4 * xi) * Math.cosh(4 * eta)
    - d3 * Math.sin(6 * xi) * Math.cosh(6 * eta) - d4 * Math.sin(8 * xi) * Math.cosh(8 * eta);
  const ep = eta
    - d1 * Math.cos(2 * xi) * Math.sinh(2 * eta) - d2 * Math.cos(4 * xi) * Math.sinh(4 * eta)
    - d3 * Math.cos(6 * xi) * Math.sinh(6 * eta) - d4 * Math.cos(8 * xi) * Math.sinh(8 * eta);
  const phiS = Math.asin(Math.sin(xp) / Math.cosh(ep));
  const dl = Math.atan(Math.sinh(ep) / Math.cos(xp));
  const s2 = Math.sin(phiS) ** 2;
  const phi = phiS + Math.sin(phiS) * Math.cos(phiS) * (As + Bs * s2 + Cs * s2 * s2 + Ds * s2 ** 3);
  return { lat: phi / RAD, lon: LON0 + dl / RAD };
}

/** Avstånd i meter mellan två WGS84-punkter (haversine, medelradie 6 371 km). */
export function avstand(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const dLat = (lat2 - lat1) * RAD, dLon = (lon2 - lon1) * RAD;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
