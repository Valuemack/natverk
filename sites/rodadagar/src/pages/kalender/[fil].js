// Kalenderfil per år (/kalender/roda-dagar-2027.ics): röda dagar och de tre aftnarna som heldagar.
import { iso, plusDagar } from "@natverk/core/datum.js";
import { helgerAr } from "../../lib/almanacka.js";
import { AR_SIDOR, SAJTNAMN } from "../../konfig.js";

export const getStaticPaths = () => AR_SIDOR.map((ar) => ({ params: { fil: `roda-dagar-${ar}.ics` }, props: { ar } }));

const kompakt = (d) => iso(d).replaceAll("-", "");

export function GET({ props }) {
  const { ar } = props;
  const rader = ["BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:-//${SAJTNAMN}//${ar}//SV`, "CALSCALE:GREGORIAN", "METHOD:PUBLISH", `X-WR-CALNAME:Röda dagar ${ar}`];
  for (const h of helgerAr(ar)) {
    rader.push("BEGIN:VEVENT", `UID:${kompakt(h.datum)}-${h.id}@roda-almanackan`, `DTSTAMP:${kompakt(h.datum)}T000000Z`,
      `DTSTART;VALUE=DATE:${kompakt(h.datum)}`, `DTEND;VALUE=DATE:${kompakt(plusDagar(h.datum, 1))}`,
      `SUMMARY:${h.namn}${h.typ === "afton" ? " (afton, ej röd dag)" : ""}`, "TRANSP:TRANSPARENT", "END:VEVENT");
  }
  rader.push("END:VCALENDAR");
  return new Response(rader.join("\r\n") + "\r\n", { headers: { "content-type": "text/calendar; charset=utf-8" } });
}
