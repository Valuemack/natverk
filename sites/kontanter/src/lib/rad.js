// Fält för en kvittorad (uttag eller insättning). Ingen HTML, bara text.
import { FORMNAMN, INSFORMNAMN } from "./data.js";
import { kr, tal } from "./text.js";

export const informativtNamn = (x) => !/^(Bankomat \d+|Butik \d+)$/i.test(x.namn) && x.namn.toLowerCase() !== x.adress.toLowerCase();
export const oppet = (x) => (x.dygnetRunt ? "Dygnet runt" : x.timmar != null ? `${tal(x.timmar)} h/vecka` : "uppgift saknas");

export function noter(x) {
  const n = [];
  if (x.antal > 1) n.push(`${x.antal} ${x.form === "automat" ? "automater" : "rapporterade kassor"} på adressen`);
  if (x.hinder && x.hinderKommentar) n.push(x.hinderKommentar.replace(/\.$/, ""));
  else if (x.hinder) n.push("Tillträdeshinder enligt aktören");
  if (x.veckorStangt) n.push(`stängt ${x.veckorStangt} veckor per år`);
  if (x.oppetKommentar && x.oppetKommentar.length <= 160) {
    const t = x.oppetKommentar.trim().replace(/\.$/, "");
    // Butikstider som "Mån-Fre 10.00-20.00 Lör-Sön 10.00-18.00" delas per dagsgrupp.
    if (/^Mån/i.test(t) && /\d/.test(t)) n.push(...t.split(/\s+(?=(?:Lör|Sön)\b)/i));
    else n.push(t);
  }
  return n;
}

export function uttagFakta(x) {
  return [
    ["Form", FORMNAMN[x.form] ?? x.formKalla],
    ["Öppet", oppet(x)],
    ["Max", x.max ? kr(x.max) : "inget fast"],
    ["Avgift", x.avgift.text],
  ];
}
export function insFakta(x) {
  return [
    ["Form", INSFORMNAMN[x.form] ?? x.formKalla],
    ["Öppet", oppet(x)],
    ["Max/gång", x.max ? kr(x.max) : "inget fast"],
    ...(x.maxVecka ? [["Max/vecka", kr(x.maxVecka)]] : []),
  ];
}
