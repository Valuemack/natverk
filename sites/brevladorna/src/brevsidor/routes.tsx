// Rutt-typen för generatorn. Sektionerna exporterar `routes: Route[]` med färdiga, konkreta sökvägar.
import type { ReactElement } from "react";
import type { Head } from "./lib/seo";

/** niva: kommun- och länssidor som bygget slår ihop automatiskt om de hamnar under 1 500 ord (scripts/bygg.mjs). */
export type Route = { path: string; head: Head; render: () => ReactElement; niva?: "kommun" | "lan" };
