// Rutt-typen för generatorn. Sektionerna exporterar `routes: Route[]` med färdiga, konkreta sökvägar.
import type { ReactElement } from "react";
import type { Head } from "./lib/seo";

export type Route = { path: string; head: Head; render: () => ReactElement };
