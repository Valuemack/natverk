// Alla brevlåderutter. Laddas bara på servern (och i dev) via routes.tsx, så att datan aldrig hamnar i klientens bundle.
import type { Route } from "../../routes";
import { KOMMUNER, LAN, harSida, lanArKommun } from "../../components/brevlada/data";
import { hubRoute } from "./hub";
import { naraMigRoute } from "./nara-mig";
import { tomningstiderRoute } from "./tomningstider";
import { gulEllerBlaRoute } from "./gul-eller-bla";
import { senTomningRoutes } from "./sen-tomning";
import { kommunRoute } from "./kommun";
import { lanRoute } from "./lan";

export const routes: Route[] = [
  hubRoute(),
  naraMigRoute(),
  tomningstiderRoute(),
  gulEllerBlaRoute(),
  ...senTomningRoutes(),
  ...LAN.filter((l) => !lanArKommun(l)).map(lanRoute),
  ...KOMMUNER.filter(harSida).map(kommunRoute),
];
