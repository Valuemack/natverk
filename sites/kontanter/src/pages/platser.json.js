// Kompakt lista för "Närmast mig". Hämtas av webbläsaren först när besökaren klickar;
// avståndet räknas i webbläsaren och positionen skickas aldrig hit.
import { UTTAG } from "../lib/data.js";
import { informativtNamn, oppet } from "../lib/rad.js";
import { FORMNAMN } from "../lib/data.js";

export const GET = () => {
  const rader = UTTAG.map((x) => [
    x.lat, x.lon, x.aktor, informativtNamn(x) ? x.namn : "", `${x.adress}, ${x.postnr} ${x.ort}`,
    FORMNAMN[x.form] ?? x.formKalla, oppet(x), x.max ?? 0, x.avgift.text, x.hinder ? (x.hinderKommentar || "Tillträdeshinder") : "",
  ]);
  return new Response(JSON.stringify(rader), { headers: { "content-type": "application/json; charset=utf-8" } });
};
