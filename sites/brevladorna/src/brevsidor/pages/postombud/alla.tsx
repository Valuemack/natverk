// Alla postombudsrutter. Laddas bara på servern (och i dev) via routes.tsx.
import type { Route } from "../../routes";
import { KOMMUNER, LAN, harSida } from "../../components/postombud/data";
import { hubRoute } from "./hub";
import { naraMigRoute } from "./nara-mig";
import { kommunRoute } from "./kommun";
import { lanRoute } from "./lan";
import { natverkRoutes } from "./natverk";

export const routes: Route[] = [
  hubRoute(),
  naraMigRoute(),
  ...natverkRoutes(),
  ...LAN.map(lanRoute),
  ...KOMMUNER.filter(harSida).map(kommunRoute),
];
