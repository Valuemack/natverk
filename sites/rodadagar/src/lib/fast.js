// Den fästa knappens mål: årets röda dagar och kalenderfilen (.ics) för samma år.
import { helgerAr } from "./almanacka.js";
import { dm, VD } from "./form.js";
import { IDAG } from "../konfig.js";

export const icsHref = (ar) => `/kalender/roda-dagar-${ar}.ics`;

export function nastaRoda(fran = IDAG) {
  for (const y of [fran.getUTCFullYear(), fran.getUTCFullYear() + 1]) {
    const h = helgerAr(y).find((x) => x.typ === "rod" && x.datum >= fran);
    if (h) return h;
  }
}

const rad = () => {
  const h = nastaRoda();
  return `Nästa röda dag: ${h.namn.toLowerCase()} ${VD[h.datum.getUTCDay()]} ${dm(h.datum)}`;
};

/** Standard: till årssidan, med kalenderfilen som extra länk. */
export const tillAr = (ar) => ({ text: `Se alla röda dagar ${ar}`, href: `/${ar}/`, extra: { text: "Lägg till i kalendern (.ics)", href: icsHref(ar) }, rad: rad() });

/** På årssidan: kalenderfilen först, klämdagarna som extra länk. */
export const paArsida = (ar) => ({ text: `Röda dagar ${ar} till kalendern`, href: icsHref(ar), extra: { text: `Klämdagar och bryggor ${ar}`, href: "/klamdagar/" }, rad: rad() });
