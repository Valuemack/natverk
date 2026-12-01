// Guiderna under /guider/ på brevladorna.se. Det finns ingen egen översiktssida för guider; de nås via länkar från
// brevlåde- och ombudssidorna och från varandra.
import type { Route } from "../../routes";
import { GuideSida, guideHead, type Guide } from "../../components/guider/GuideMall";

import { brevladaBorttagen } from "./brevlada-borttagen";
import { reglerEgenPostlada } from "./regler-for-egen-postlada";
import { myndighetITid } from "./skicka-brev-till-myndighet-i-tid";

export const GUIDER: Guide[] = [brevladaBorttagen, reglerEgenPostlada, myndighetITid];

export const routes: Route[] = GUIDER.map((g) => ({ path: g.path, head: guideHead(g), render: () => <GuideSida g={g} /> }));
