// Kompakt lista för kartverktyget på startsidan: [lat, lon, namn, href, flaggor, kommun]
// flaggor: e = eld, v = vatten (sjö/vattendrag), h = hav, r = naturreservat, l = vid led, p = parkering ≤ 500 m, k = hållplats ≤ 1 km, s = stuga/kåta
import { SKYDD, hrefFor, medEld, parkNara, hallNara } from "../../site.js";
export const GET = () => new Response(JSON.stringify({
  licens: "© OpenStreetMap-bidragsgivare (ODbL)",
  platser: SKYDD.map((o) => [o.lat, o.lon, o.namn, hrefFor(o) ?? "", [medEld(o) && "e", o.vatten && "v", o.hav != null && "h", o.reservat && "r", o.leder.length && "l", parkNara(o) && "p", hallNara(o) && "k", o.typ === "stuga" && "s"].filter(Boolean).join(""), o.kommun]),
}), { headers: { "Content-Type": "application/json" } });
