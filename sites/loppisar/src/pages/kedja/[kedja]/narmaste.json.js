// Kedjans butiker med koordinater för knappen "Närmaste <kedja>" (klistrad CTA på kedjesidan).
import { narmasteJson, rakna, slug } from "@natverk/core/katalog.js";
import { KAT } from "../../../site.js";

export function getStaticPaths() {
  return rakna(KAT.enheter, (e) => e.kedja).filter(([, n]) => n >= 5)
    .map(([kedja]) => ({ params: { kedja: slug(kedja) }, props: { kedja } }));
}
export const GET = ({ props }) => new Response(narmasteJson({ enheter: KAT.enheter.filter((e) => e.kedja === props.kedja) }),
  { headers: { "Content-Type": "application/json" } });
