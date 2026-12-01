// Klientskriptet: sidan är färdig HTML. Bara öarna ([data-o], se brevsidor/components/O.tsx) monteras med React,
// och varje ö laddas först när sidan har en sådan.
import "./stil.css";
import type { ComponentType } from "react";

type OModul = { default: ComponentType<Record<string, unknown>> };
const OAR = import.meta.glob<OModul>("./brevsidor/islands/*.tsx");

/** Spelar upp ett tryck som kom innan ön var monterad (huvudet sparar det i data-vantar). */
function aterspela(rot: HTMLElement) {
  rot.setAttribute("data-monterad", "");
  const i = rot.getAttribute("data-vantar");
  rot.removeAttribute("data-vantar");
  if (i !== null) rot.querySelectorAll<HTMLButtonElement>("button")[Number(i)]?.click();
}

async function montera() {
  const rotter = [...document.querySelectorAll<HTMLElement>("[data-o]")];
  if (!rotter.length) return;
  const [{ createElement }, { hydrateRoot }] = await Promise.all([import("react"), import("react-dom/client")]);
  await Promise.all(rotter.map(async (rot) => {
    const namn = rot.dataset.o!;
    const ladda = OAR[`./brevsidor/islands/${namn}.tsx`];
    if (!ladda) return;
    const C = (await ladda()).default;
    const props = JSON.parse(rot.dataset.props || "{}");
    hydrateRoot(rot, createElement(C, props), { onRecoverableError: () => {} });
    requestAnimationFrame(() => aterspela(rot));
  }));
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montera);
else montera();
