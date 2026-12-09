// En fil per ruta (0,5° × 0,5°) för verktyget "Närmaste skyddsrum":
// [lat, lon, platser, begränsad (0/1), fastighet, ort, kommun, kommunslug]
import { rutor } from "../../../site.js";

const R = rutor();
export function getStaticPaths() {
  return [...R.keys()].map((ruta) => ({ params: { ruta } }));
}
export const GET = ({ params }) => new Response(JSON.stringify(R.get(params.ruta)), { headers: { "Content-Type": "application/json; charset=utf-8" } });
