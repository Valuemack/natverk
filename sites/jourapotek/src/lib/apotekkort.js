// Apotek för apotek på kommunsidorna (2026-12-11, skribentomgång 1). Ersätter den korta veckolistan längre ned på
// kommunsidor med fördjupning: varje apotek får en egen rubrik med ankare (#apoteket-hjorten), adress, telefon, veckans
// tider och de uppgifter där apoteket sticker ut mot kommunen, länet och riket (jamfor i @natverk/core/stickerut.js).
// Bakgrund: folk söker på apotekets namn ("apoteket hjorten" 2 400/mån, "apoteket ankaret härnösand", "kronans apotek
// galleria kalix"). Det finns inte belagd data för tjocka egna sidor per apotek, så de blir avsnitt med ankare här.
// Uppgifterna är korta faktarader, inte meningar, och kommer ur samma data som resten av sajten (site.js).
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { jamfor } from "@natverk/core/stickerut.js";
import { slug, dagText } from "@natverk/core/katalog.js";
import { MED_TIDER, VARDAGAR, senastVardag, tidigastVardag, oppetDag, klSlut, kl } from "../site.js";
import { timmarVecka, timText } from "./kommundjup.js";

/** Högst så många apotek i kommunen för att avsnittet ska visas. Mätt 2026-12-11 med sidsparr.mjs: på kommuner med
 * fler apotek gjorde de upprepade korten sidan för lik syskonsidorna (bytestestet föll under 0,4 på bl.a. Norrköping,
 * Karlstad och Luleå). Där står veckolistan kvar, med ett ankare per apotek (ApotekLista, prop ankare). */
export const MAX_APOTEK = 5;
// Undantag: guldgruvorna i sökordskartan (seo/sokordskarta.json, sökord med volym där sidan ligger på plats 4–20) får
// korten oavsett antal apotek, eftersom sökningarna där gäller apotekens namn (t.ex. "apoteket tallen falun").
const kartfil = resolve(process.cwd(), "seo/sokordskarta.json");
const KARTA = existsSync(kartfil) ? JSON.parse(readFileSync(kartfil, "utf8")).sidor ?? {} : {};
const GULD = new Set(Object.entries(KARTA).filter(([, d]) => d.guldgruva).map(([p]) => p));
// 2026-12-11 (granskning omg. 1): korten också där kartans sekundära sökord eller frågor nämner ett apotek i kommunen
// vid namn ("apoteket lejonet luleå", "apoteket österlånggatan borås"). Generiska ord räknas inte som namn.
const GENERISKA = new Set("apotek apoteket apotekets kronans hjärtat hjartat ica maxi kvantum supermarket nära doz lloyds vårdcentral vardcentral vårdcentralen centrum sjukhus lasarett öppettider oppettider".split(" "));
const ord = (t) => t.toLowerCase().split(/[^\p{L}\d]+/u).filter((w) => w.length >= 4 && !GENERISKA.has(w));
function efterfragadeNamn(k) {
  const d = KARTA[`/${k.slug}/`]; if (!d) return false;
  const sok = new Set([...(d.sekundara ?? []).map((x) => x.ord ?? x), ...(d.fragor ?? [])].flatMap((x) => ord(String(x))));
  const ortord = new Set([k.namn, ...k.apotek.map((a) => a.ort ?? "")].flatMap((x) => ord(x)));
  return k.apotek.some((a) => ord(a.namn).some((w) => !ortord.has(w) && sok.has(w)));
}

const RIKET_TIM = MED_TIDER.map(timmarVecka);
const LAN_TIM = new Map();
for (const a of MED_TIDER) { const l = LAN_TIM.get(a.lan) ?? []; l.push(timmarVecka(a)); LAN_TIM.set(a.lan, l); }

/** Ankare för ett apotek på kommunsidan. */
export const ankare = (a) => slug(a.namn);

/** Rubriken: apotekets namn, med orten när namnet inte redan säger var det ligger ("Apoteket Ankaret, Härnösand"). */
export function rubrik(a, k) {
  const n = a.namn.toLowerCase();
  const ort = a.ort && a.ort.toLowerCase() !== k.namn.toLowerCase() ? a.ort.charAt(0).toUpperCase() + a.ort.slice(1) : k.namn;
  if (n.includes(ort.toLowerCase())) return a.namn;
  if (ort !== k.namn && n.includes(k.namn.toLowerCase())) return `${a.namn} (${ort})`;
  return `${a.namn}, ${ort}`;
}

/** Lunchstängt på vardagar: { fran, till } om samtliga öppna vardagar har ett uppehåll mitt på dagen. */
function lunch(a) {
  const d = VARDAGAR.filter((x) => a.iv[x]?.length);
  if (!d.length || !d.every((x) => a.iv[x].length === 2)) return null;
  const [[, s], [o]] = a.iv[d[0]];
  return { fran: kl(s), till: kl(o) };
}

/** Veckans tider i grupper av dagar i följd med samma tid: [{ dagar: "mån–fre", tid: "08–20" }]. Varje grupp blir en
 * egen kort rad på sidan (inte en lång mening som skulle bli en mallmening på alla kommunsidor). */
const KORT = { mon: "mån", tue: "tis", wed: "ons", thu: "tors", fri: "fre", sat: "lör", sun: "sön" };
export function dagGrupper(a) {
  const ut = [];
  for (const d of ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]) {
    const t = dagText(a.oppettider?.[d]).toLowerCase();
    const sist = ut.at(-1);
    if (sist && sist.tid === t) { sist.till = d; } else ut.push({ fran: d, till: d, tid: t });
  }
  const D = Object.keys(KORT);
  const etikett = (g) => (g.fran === g.till ? KORT[g.fran] : D.indexOf(g.till) - D.indexOf(g.fran) === 1 ? `${KORT[g.fran]} och ${KORT[g.till]}` : `${KORT[g.fran]}–${KORT[g.till]}`);
  return ut.map((g) => ({ dagar: etikett(g), tid: g.tid }));
}

// Faktaraderna hålls under sex ord, så att de inte räknas som meningar i mallkontrollen (sidsparr.mjs): de är data,
// inte text, och skulle annars bli samma "mening" på många sidor.
/** Faktarader för ett apotek: bara det som stämmer för just det här apoteket. */
export function fakta(a, k) {
  const ut = [];
  if (!a.harTider) return ["Öppettider är inte publicerade"];
  const ap = k.medTider;
  if (a.dygnet) ut.push("Öppet dygnet runt");
  const n = ap.length;
  if (n >= 2) {
    const sist = jamfor(senastVardag(a), { kommun: ap.map(senastVardag) });
    if (sist.nivaer.kommun?.rang === 1 && !sist.nivaer.kommun.delad) ut.push(`Stänger sist vardagar, ${klSlut(senastVardag(a))}`);
    const forst = jamfor(-tidigastVardag(a), { kommun: ap.map((x) => -tidigastVardag(x)) });
    if (forst.nivaer.kommun?.rang === 1 && !forst.nivaer.kommun.delad && tidigastVardag(a) < Infinity) ut.push(`Öppnar först vardagar, ${kl(tidigastVardag(a))}`);
    const sonOppna = ap.filter((x) => oppetDag(x, "sun"));
    if (sonOppna.length === 1 && sonOppna[0] === a) ut.push("Enda söndagsöppna i kommunen");
  } else if (n === 1) ut.push(k.apotek.length === 1 ? "Enda apoteket i kommunen" : "Enda med publicerade tider");
  const l = lunch(a);
  if (l) ut.push(`Lunchstängt vardagar ${l.fran}–${l.till}`);
  const tim = timmarVecka(a);
  const j = jamfor(tim, { lan: LAN_TIM.get(a.lan) ?? [], riket: RIKET_TIM }, { hog: "flest", lag: "färst" });
  const lanTopp = j.nivaer.lan?.etiketter.find((e) => /^(flest|färst)/.test(e)); // inte "delar flest": den raden blev en mallmening (17 sidor)
  const riketTopp = j.nivaer.riket?.etiketter.find((e) => /^(topp|botten|flest|färst)/.test(e));
  // Veckans timmar bara när de sticker ut mot länet eller riket (annars är raden samma på varje sida).
  if (lanTopp || riketTopp) ut.push(`${timText(tim)} h/vecka – ${(lanTopp ?? riketTopp).replace("i landet", "nationellt")}`);
  // Helgtiderna står redan per apotek i sidans helgtabell, så de upprepas inte här.
  return ut;
}

/** Ska kommunsidan visa avsnittet? */
export const visaApotekKort = (k) => k.apotek.length >= 1 && (k.apotek.length <= MAX_APOTEK || GULD.has(`/${k.slug}/`) || efterfragadeNamn(k));


