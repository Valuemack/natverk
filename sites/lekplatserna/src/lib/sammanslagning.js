// Sammanslagningar med 301 (ägarens beslut 2026-12-11, src/data/sammanslagningar.json): lekplatssidor utan visningar
// som inte kan bli unika blir avsnitt med ankare på kommunsidan. En sammanslagning är aktiv när varken lekplatssidan
// eller kommunsidan är fryst (lib/frys.js). Då får lekplatsen ingen egen sida (site.js, harEgenSida), kommunsidan får
// avsnittet med ankaret, alla länkar går dit (e.href i katalogen) och astro.config.mjs skriver 301-raderna sist i
// dist/_redirects. Så slår den på av sig själv i första nattbygget efter mätperioden.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fryst } from "./frys.js";

export const SAMMANSLAGNINGAR = JSON.parse(readFileSync(resolve(process.cwd(), "src/data/sammanslagningar.json"), "utf8"));
const utanAnkare = (u) => u.split("#")[0];
/** Sant när sammanslagningen ska gälla i det här bygget. */
export const aktiv = (r) => !fryst(r.fran) && !fryst(utanAnkare(r.till));
export const AKTIVA = SAMMANSLAGNINGAR.filter(aktiv);
const MAL = new Map(AKTIVA.map((r) => [r.fran, r.till]));
/** Sant om sidan är sammanslagen (byggs inte). */
export const sammanslagen = (path) => MAL.has(path);
/** Målet (med ankare) för en sammanslagen sida, annars sökvägen själv. */
export const malFor = (path) => MAL.get(path) ?? path;
/** 301-rader för _redirects, med och utan avslutande snedstreck. */
export const redirectRader = () => AKTIVA.flatMap((r) => [`${r.fran.replace(/\/$/, "")} ${r.till} 301`, `${r.fran} ${r.till} 301`]);
