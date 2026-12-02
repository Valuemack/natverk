// Alla postombudsrutter. Laddas bara på servern (och i dev) via routes.tsx.
// /postombud/nara-mig och fraktbolagssidorna är sammanslagna med /postombud (301, SAMMANSLAGNA i fas.ts).
import type { Route } from "../../routes";
import { KOMMUNER, LAN, harSida } from "../../components/postombud/data";
import { hubRoute } from "./hub";
import { kommunRoute } from "./kommun";
import { lanRoute } from "./lan";

export const routes: Route[] = [
  hubRoute(),
  ...LAN.map(lanRoute),
  ...KOMMUNER.filter(harSida).map(kommunRoute),
];
