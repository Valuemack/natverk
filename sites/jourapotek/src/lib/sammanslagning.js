// Sammanslagningar med 301 (ägarens beslut 2026-12-11, src/data/sammanslagningar.json). En sammanslagning är aktiv när
// varken frånsidan eller målsidan (utan ankare) är fryst (lib/frys.js) och när de SEO-test som pågick när beslutet togs
// är färdigmätta. Det senare för att frysta sidor som länkar till frånsidan (grannkommuner, länssidor, /lordagsoppet/)
// inte ska ändras och inte heller länka via en 301 – alla länkar pekas om samtidigt. Då byggs inte frånsidan, målsidan
// får avsnittet med ankaret och astro.config.mjs skriver 301-raderna sist i dist/_redirects och pekar om de interna
// länkarna. Så slår den på av sig själv i första nattbygget efter mätperioden (2026-12-23 med dagens seo-test.json).
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { iso, franIso } from "@natverk/core/datum.js";
import { fryst, FRYS_IDAG, MATDAGAR } from "./frys.js";

const BESLUT = "2026-12-11";
const testfil = resolve(process.cwd(), "seo-test.json");
const GRUPPER = existsSync(testfil) ? JSON.parse(readFileSync(testfil, "utf8")) : [];
/** Dagen då de test som pågick vid beslutet är färdigmätta (14 dagar från "publicerad", som lib/frys.js). */
export const TESTEN_KLARA = GRUPPER.filter((g) => g.publicerad && g.publicerad <= BESLUT)
  .map((g) => g.frystTill ?? iso(new Date(franIso(g.publicerad).getTime() + MATDAGAR * 86400000))).sort().at(-1) ?? "0000-00-00";

export const SAMMANSLAGNINGAR = JSON.parse(readFileSync(resolve(process.cwd(), "src/data/sammanslagningar.json"), "utf8"));
const utanAnkare = (u) => u.split("#")[0];
export const ankare = (u) => u.split("#")[1] ?? null;
/** Sant när sammanslagningen ska gälla i det här bygget. */
export const aktiv = (r) => FRYS_IDAG >= TESTEN_KLARA && !fryst(r.fran) && !fryst(utanAnkare(r.till));
export const AKTIVA = SAMMANSLAGNINGAR.filter(aktiv);
const MAL = new Map(AKTIVA.map((r) => [r.fran, r.till]));
/** Sant om sidan är sammanslagen (byggs inte). */
export const sammanslagen = (path) => MAL.has(path);
/** Målet (med ankare) för en sammanslagen sida, annars sökvägen själv. */
export const malFor = (path) => MAL.get(path) ?? path;
/** Aktiva sammanslagningar till en målsida (sökväg utan ankare). */
export const tillSida = (path) => AKTIVA.filter((r) => utanAnkare(r.till) === path);
/** 301-rader för _redirects, med och utan avslutande snedstreck. */
export const redirectRader = () => AKTIVA.flatMap((r) => [`${r.fran.replace(/\/$/, "")} ${r.till} 301`, `${r.fran} ${r.till} 301`]);
