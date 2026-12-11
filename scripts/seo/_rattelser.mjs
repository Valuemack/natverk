// Manuella rättelser av sökordskartan (2026-12-11). sokordskarta.mjs väljer frågan med flest visningar som primärt
// sökord, även när frågan handlar om något annat ("shuffleboard hindås" på en lekplatssida). Rättelserna står i
// sites/<mapp>/seo/sokordskarta-rattelser.json, som committas, och läggs på efter varje körning så att en ny körning
// inte skriver över dem.
//
// Format:
// {
//   "taBortOverallt": ["halkbana", "gnagarsalong"],          // fraser (gemener, delsträng) som tas bort ur alla sekundära/frågor
//   "sidor": {
//     "/harryda/": {
//       "primart": "lekplats härryda",                          // nytt primärt; det gamla blir sekundärt om det inte tas bort
//       "taBort": ["halkbana härryda"],                         // tas bort ur primärt/sekundära/frågor på sidan
//       "sekundara": ["lekland härryda"],                       // läggs till som sekundära (om de saknas)
//       "skal": "Halkbana för bilförare, inte lekplats"        // dokumentation
//     }
//   }
// }
// Kör på en befintlig karta: node scripts/seo/_rattelser.mjs <mapp>
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const lagre = (s) => String(s ?? "").toLowerCase().trim();

/** Lägger rättelserna på kartan (muterar och returnerar den). r = innehållet i sokordskarta-rattelser.json. */
export function tillampaRattelser(karta, r) {
  if (!r) return karta;
  const sidor = karta.sidor ?? karta;
  const overallt = (r.taBortOverallt ?? []).map(lagre);
  const traffOverallt = (o) => overallt.some((x) => lagre(o).includes(x));
  for (const [vag, d] of Object.entries(sidor)) {
    const rt = r.sidor?.[vag] ?? {};
    const bort = new Set((rt.taBort ?? []).map(lagre));
    const ska = (o) => !bort.has(lagre(o)) && !traffOverallt(o);
    if (rt.primart && lagre(d.primart?.ord) !== lagre(rt.primart)) {
      const gammal = d.primart;
      const fran = (d.sekundara ?? []).find((x) => lagre(x.ord) === lagre(rt.primart));
      d.primart = { ord: rt.primart, volym: fran?.volym ?? null, visn90: fran?.visn90 ?? 0, klick90: 0, pos: fran?.pos ?? null, rattad: true };
      d.sekundara = (d.sekundara ?? []).filter((x) => lagre(x.ord) !== lagre(rt.primart));
      if (gammal?.ord && ska(gammal.ord)) d.sekundara.unshift({ ord: gammal.ord, volym: gammal.volym ?? null, visn90: gammal.visn90 ?? 0, pos: gammal.pos ?? null });
    } else if (d.primart?.ord && !ska(d.primart.ord)) {
      // Primärt som ska bort utan angiven ersättning: första godtagbara sekundära tar över.
      const ny = (d.sekundara ?? []).find((x) => ska(x.ord));
      if (ny) { d.primart = { ord: ny.ord, volym: ny.volym ?? null, visn90: ny.visn90 ?? 0, klick90: 0, pos: ny.pos ?? null, rattad: true }; d.sekundara = d.sekundara.filter((x) => x !== ny); }
    }
    d.sekundara = (d.sekundara ?? []).filter((x) => ska(x.ord));
    d.fragor = (d.fragor ?? []).filter((x) => ska(typeof x === "string" ? x : x?.ord));
    for (const o of rt.sekundara ?? []) if (!d.sekundara.some((x) => lagre(x.ord) === lagre(o)) && lagre(o) !== lagre(d.primart?.ord)) d.sekundara.push({ ord: o, volym: null, visn90: 0, pos: null, rattad: true });
    if (rt.skal) d.rattelse = rt.skal;
  }
  return karta;
}

/** Läser sites/<mapp>/seo/sokordskarta-rattelser.json om den finns. */
export function lasRattelser(rot, mapp) {
  const p = join(rot, "sites", mapp, "seo", "sokordskarta-rattelser.json");
  return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : null;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const mapp = process.argv[2];
  if (!mapp) { console.error("Ange sajtmapp: node scripts/seo/_rattelser.mjs <mapp>"); process.exit(2); }
  const rot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
  const r = lasRattelser(rot, mapp);
  if (!r) { console.error(`Ingen rättelsefil för ${mapp}.`); process.exit(1); }
  const p = join(rot, "sites", mapp, "seo", "sokordskarta.json");
  const karta = tillampaRattelser(JSON.parse(readFileSync(p, "utf8")), r);
  writeFileSync(p, JSON.stringify(karta, null, 1));
  console.log(`${mapp}: ${Object.keys(r.sidor ?? {}).length} sidrättelser och ${(r.taBortOverallt ?? []).length} fraser borttagna överallt.`);
}
