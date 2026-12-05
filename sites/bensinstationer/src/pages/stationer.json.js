// Stationslägen för snabbvalet ("närmaste stationer") och kartan på /stationer/.
// Rad: [namn, kedja, adress, lat, lon, drivmedel, typ]. Bygger delvis på OpenStreetMap (© OpenStreetMap-bidragsgivare, ODbL).
import { kompakt } from "../data/stationer.js";

export const GET = () => new Response(JSON.stringify(kompakt()), { headers: { "Content-Type": "application/json; charset=utf-8" } });
