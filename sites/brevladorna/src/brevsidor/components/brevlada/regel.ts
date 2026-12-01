// Kvalitetsregeln för egna kommunsidor under /brevlada. Egen fil så att både brevlåde- och ombudsdatan kan använda den.
import type { Kommun } from "../../data/types";
import { arPublicerad } from "../../fas";

/**
 * Ägarens regel: inga tunna sidor. En kommun får en egen sida först när datan bär en egen sida: minst 10 kända lådor,
 * varav minst 5 med känd tömningstid (skärpt från pipelinens 5/3 så att sidorna klarar
 * ortnamnstestet). Undantag står i src/brevsidor/fas.ts. Övriga blir ett avsnitt på länssidan.
 */
export const MIN_LADOR = 10;
export const MIN_MED_TID = 5;
export const harSidaBrevlada = (k: Kommun) => k.antalBrevlador >= MIN_LADOR && k.medTid >= MIN_MED_TID && arPublicerad(`/brevlada/${k.slug}`);
