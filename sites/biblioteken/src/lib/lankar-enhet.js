// "Läs vidare" för enhetssidan: kommunsidan, länet och den guide som passar biblioteket.
import { GUIDER } from "./guider.js";
import { KAT } from "../site.js";
const G = Object.fromEntries(GUIDER.map((g) => [g.href.split("/")[2], g]));
export function enhetLankar(e, k) {
  const lan = KAT.lan.find((l) => l.slug === k.lanSlug);
  const ut = [{ href: k.href, text: `Alla bibliotek i ${k.namn}`, not: `${k.enheter.length} bibliotek och KB:s siffror` }];
  if (lan && lan.href !== k.href) ut.push({ href: lan.href, text: `Biblioteken i ${lan.kortnamn}`, not: "Länets kommuner jämförda" });
  ut.push(e.extra?.meroppet === true ? { href: G["meroppet-bibliotek"].href, text: G["meroppet-bibliotek"].namn, not: "Så fungerar det" } : { href: G.lanekort.href, text: G.lanekort.namn, not: "Avgifter och regler" });
  ut.push({ href: G["e-bocker-och-ljudbocker"].href, text: G["e-bocker-och-ljudbocker"].namn, not: "Låna i appen" });
  return ut;
}
