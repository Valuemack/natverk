// Sammanslagningar med 301 (ägarens beslut 2026-12-11, .hemligt/analys/SAMMANSLAGNING-BRIEF.md).
// src/data/sammanslagningar.json: { fran, till, rubrik?, utanSida? } – frånsidan blir ett avsnitt med ankaret i "till".
// utanSida: biblioteket finns kvar i listorna men utan egen sida, som core listar med ankare (#slug) på kommunsidan
// och på de andra bibliotekens sidor (samma sätt som alla bibliotek utan egen sida visas).
// En rad är aktiv först när varken frånsidan eller målsidan (utan ankare) är fryst (src/lib/frys.js, 14 dagar från
// testgruppens "publicerad"). Så länge någon av dem är fryst byggs frånsidan som förut och målsidan är oförändrad;
// i första nattbygget efter mätperioden slutar frånsidan byggas, målsidan får avsnittet och 301-raden skrivs till
// dist/_redirects (astro.config.mjs). FRYS_DATUM=2027-01-15 visar bygget efter frysningen.
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { fryst, frystTill } from "./frys.js";

const p = resolve(process.cwd(), "src/data/sammanslagningar.json");
export const SAMMANSLAGNINGAR = existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : [];
const sida = (u) => u.split("#")[0];
export const ankareAv = (u) => u.split("#")[1] ?? null;

/** Rader som gäller i det här bygget. */
export const AKTIVA = SAMMANSLAGNINGAR.filter((r) => !fryst(r.fran) && !fryst(sida(r.till)));
/** Rader som väntar på att frysningen släpper, med dagen de slås på (dagen efter sista frysdagen). */
export const VANTAR = SAMMANSLAGNINGAR.filter((r) => !AKTIVA.includes(r)).map((r) => {
  const sist = [frystTill(r.fran), frystTill(sida(r.till))].filter(Boolean).sort().at(-1);
  const d = new Date(`${sist}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 1);
  return { ...r, fran_datum: d.toISOString().slice(0, 10) };
});
const MAL = new Map(AKTIVA.map((r) => [r.fran, r.till]));

/** Sant om sidan har slagits ihop och inte ska byggas. */
export const borta = (sokvag) => MAL.has(sokvag);
/** Målet (med ankare) för en sammanslagen sida, eller null. */
export const malFor = (sokvag) => MAL.get(sokvag) ?? null;
/** Aktiva sammanslagningar till en målsida (sökväg utan ankare). */
export const tillSida = (sokvag) => AKTIVA.filter((r) => sida(r.till) === sokvag);
/** Raderna till _redirects: med och utan avslutande snedstreck. */
export const redirectRader = () => AKTIVA.flatMap((r) => [`${r.fran} ${r.till} 301`, `${r.fran.replace(/\/$/, "")} ${r.till} 301`]);
