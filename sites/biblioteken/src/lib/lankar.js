// "Läs vidare"-länkar per sidtyp (ombyggnaden 2026-12-17). Urvalet styrs av sidans data: meröppet-guiden när kommunen
// har meröppet, e-boksguiden när e-lånen sticker ut, statistiksidan när kommunen finns på topplistan och så vidare.
import { GUIDER } from "./guider.js";
import { grannkommuner } from "@natverk/core/katalog.js";
import { KAT } from "../site.js";
import { kbKommun } from "./tidning.js";

const G = Object.fromEntries(GUIDER.map((g) => [g.href.split("/")[2], g]));
export const STATISTIK = { href: "/statistik/flitigaste-bibliotekskommuner-2025/", namn: "Sveriges flitigaste bibliotekskommuner 2025" };
export const SAMARBETEN = { href: "/guider/bibliotekssamarbeten/", namn: "Bibliotekssamarbeten mellan kommuner" };

export function kommunLankar(k) {
  const kb = kbKommun(k);
  const ut = [];
  const lan = KAT.lan.find((l) => l.slug === k.lanSlug);
  if (lan && lan.href !== k.href) ut.push({ href: lan.href, text: `Biblioteken i ${lan.kortnamn}`, not: lan.kommuner.length === 1 ? "Länet i KB:s statistik" : `${lan.kommuner.length} kommuner jämförda` });
  if (kb) {
    const topp = ["besok", "lan", "eLan"].some((f) => (kb.riket(f)?.plats ?? 999) <= 25);
    ut.push({ href: STATISTIK.href, text: STATISTIK.namn, not: topp ? `${k.namn} finns på listan` : "Alla 290 kommuner rangordnade" });
  }
  if (k.enheter.some((e) => e.extra?.meroppet === true)) ut.push({ href: G["meroppet-bibliotek"].href, text: G["meroppet-bibliotek"].namn, not: "Så kommer du in" });
  else ut.push({ href: G.lanekort.href, text: G.lanekort.namn, not: "Avgifter och regler" });
  if (kb?.riket("eLan") && kb.riket("eLan").plats <= kb.riket("eLan").av / 2) ut.push({ href: G["e-bocker-och-ljudbocker"].href, text: G["e-bocker-och-ljudbocker"].namn, not: "Biblio och lånetaket" });
  else ut.push({ href: G.fjarrlan.href, text: G.fjarrlan.namn, not: "Böcker från andra bibliotek" });
  for (const g of grannkommuner(k, KAT.kommuner, 2)) ut.push({ href: g.href, text: `Bibliotek i ${g.namn}`, not: "Grannkommun" });
  return ut;
}
