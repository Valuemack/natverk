// Statisk kalenderfil per år: /kalender/roda-dagar-2027.ics med alla röda dagar och helgaftnar
// som heldagshändelser. Används av "Lägg till i kalendern" i den klistrade CTA:n.
import { iso, plusDagar } from "@natverk/core/datum.js";
import { helgdagarAr } from "../../lib/helgdagar.js";
import { AR_LISTA } from "../../site.js";

export const getStaticPaths = () => AR_LISTA.map((ar) => ({ params: { fil: `roda-dagar-${ar}.ics` }, props: { ar } }));

const d8 = (d) => iso(d).replaceAll("-", "");

export function GET({ props }) {
  const { ar } = props;
  const rader = ["BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:-//rodadagar.nu//Roda dagar ${ar}//SV`, "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH", `X-WR-CALNAME:Röda dagar ${ar}`];
  for (const h of helgdagarAr(ar)) {
    rader.push("BEGIN:VEVENT", `UID:${d8(h.datum)}-${h.id}@rodadagar.nu`, `DTSTAMP:${d8(h.datum)}T000000Z`,
      `DTSTART;VALUE=DATE:${d8(h.datum)}`, `DTEND;VALUE=DATE:${d8(plusDagar(h.datum, 1))}`,
      `SUMMARY:${h.namn}${h.typ === "afton" ? " (helgafton)" : ""}`, "TRANSP:TRANSPARENT", "END:VEVENT");
  }
  rader.push("END:VCALENDAR");
  return new Response(rader.join("\r\n") + "\r\n", { headers: { "content-type": "text/calendar; charset=utf-8" } });
}
