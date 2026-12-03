// Klistrad CTA per sidtyp (SEO-plan avsnitt 4). Varje sida får en huvudknapp som leder till nästa
// naturliga steg och, där det finns, "Lägg till i kalendern" (statisk .ics-fil från /kalender/).
import { kort, veckodag } from "@natverk/core/datum.js";
import { nastaHelgdag } from "./helgdagar.js";
import { IDAG, AR } from "../site.js";
import { klamHref } from "./sammanslagning.js";

export const icsHref = (ar) => `/kalender/roda-dagar-${ar}.ics`;

const nastaRod = () => {
  const h = nastaHelgdag(IDAG, "rod");
  return `Nästa röda dag: ${h.namn.toLowerCase()}, ${veckodag(h.datum)} ${kort(h.datum)}`;
};

/** Standard: se årets röda dagar + kalenderfil. */
export const ctaAr = (ar = AR, status = nastaRod()) => ({
  huvud: { text: `Se alla röda dagar ${ar}`, href: `/${ar}/` },
  sekundar: { text: "Lägg till i kalendern", href: icsHref(ar) },
  status,
});

/** På årssidan själv: kalenderfilen först, sedan klämdagarna samma år. */
export const ctaArsida = (ar) => ({
  huvud: { text: `Lägg till röda dagar ${ar} i kalendern`, href: icsHref(ar) },
  sekundar: { text: `Klämdagar ${ar}`, href: klamHref(ar) },
  status: nastaRod(),
});

/** Fri CTA med egna texter. */
export const cta = (text, href, sekundar = null, status = null) => ({
  huvud: { text, href }, ...(sekundar && { sekundar: { text: sekundar[0], href: sekundar[1] } }), ...(status && { status }),
});
