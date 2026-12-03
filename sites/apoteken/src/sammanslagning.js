// Sammanslagning med 301 (ägarens beslut 2026-12-03, SEO-plan 10.1 spår C). Underlag: sammanslagning-utford.csv
// (fran;till;skal), som också är listan som scripts/omdirigeringar.mjs gör 301-regler av efter bygget.
//   - Apotekssida → avsnitt med ankare på kommunsidan: apoteket får ingen egen sida, och alla interna länkar
//     (e.href) pekar direkt på /<kommun>/#<apotek>.
//   - Kommunsida → apotekssida (kommuner med ett enda apotek där apotekssidan var starkast): kommunsidan byggs
//     inte, och alla länkar till kommunen (k.href) pekar på apotekssidan.
// En rad som inte längre stämmer mot datan (apoteket borta, kommunen har fått fler apotek) tillämpas inte;
// då byggs sidan som vanligt och omdirigeringar.mjs hoppar över regeln eftersom källan finns.
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const FIL = resolve(process.cwd(), "sammanslagning-utford.csv");
const sokvag = (u) => new URL(u, "https://apoteken.nu").pathname;

export const RADER = existsSync(FIL)
  ? readFileSync(FIL, "utf8").replace(/^﻿/, "").split(/\r?\n/).slice(1).filter(Boolean)
      .map((l) => { const [fran, till, skal] = l.split(";"); return { fran: sokvag(fran), till: new URL(till, "https://apoteken.nu").pathname + new URL(till, "https://apoteken.nu").hash, skal }; })
  : [];

export function slaIhop(kat) {
  const enhetPerHref = new Map(kat.enheter.filter((e) => e.egenSida).map((e) => [e.href, e]));
  const kommunPerHref = new Map(kat.kommuner.map((k) => [k.href, k]));
  for (const r of RADER) {
    const e = enhetPerHref.get(r.fran);
    if (e) {
      e.egenSida = false;
      e.sammanslagen = true;
      e.href = `/${e.kommunSlug}/#${e.slug}`;
      continue;
    }
    const k = kommunPerHref.get(r.fran);
    if (k && k.enheter.length === 1 && k.enheter[0].egenSida && k.enheter[0].href === r.till) {
      k.sammanslagenTill = k.enheter[0];
      k.href = r.till;
    }
  }
  return kat;
}
