// /namn/ture/kalender.ics – lägg in namnsdagen som årligen återkommande händelse i mobilens kalender.
// Finns även för namn som slagits ihop med en datumsida (länkas från namnets avsnitt där).
import { ICS_SIDOR, ics, sidNamn } from "../../../lib/namnsidor.js";
import { SITE } from "../../../site.js";

export function getStaticPaths() {
  return ICS_SIDOR.map((s) => ({ params: { namn: s.slug }, props: s }));
}

export function GET({ props }) {
  const namn = sidNamn(props);
  return new Response(ics(namn, props.n, `${SITE.url}${props.url}`), {
    headers: { "Content-Type": "text/calendar; charset=utf-8" },
  });
}
