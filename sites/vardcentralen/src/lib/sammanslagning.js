// Sammanslagningar med 301 (ägarens beslut 2026-12-11, alla rader i förslaget godkända). Mottagningssidor utan
// visningar som inte når golvet för egen sida blir ett avsnitt med ankare på kommunsidan (components/KommunSammanslagna).
// Listan står i data/sammanslagningar.json (fran = gamla sidan, till = kommunsidan#ankare). 15 av förslagets 688 rader
// hoppades över eftersom målsidan (eller ett syskon) annars fick sämre bytestest i scripts/seo/sidsparr.mjs; de står
// med skäl i data/sammanslagningar-overhoppade.json och har kvar sina sidor.
//
// En sammanslagning är aktiv när varken frånsidan eller kommunsidan är fryst (lib/frys.js). Rader med
// lankadFranFryst länkas från någon test- eller kontrollsida (listan över närmaste, länkar till sidor utan visningar);
// en ny länkadress där skulle ändra den frysta sidan, så de väntar tills ingen sida är fryst längre.
// Aktiva rader: sidan byggs inte (pages/[kommun]/[enhet]), alla länkar går till mål#ankare (e.href i site.js),
// avsnittet visas på kommunsidan och 301-raderna skrivs sist i dist/_redirects vid bygget (astro.config.mjs).
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fryst, allaUpptinade } from "./frys.js";

export const ALLA = JSON.parse(readFileSync(resolve(process.cwd(), "src/data/sammanslagningar.json"), "utf8"));
const mal = (r) => r.till.split("#")[0];
export const aktiv = (r) => !fryst(r.fran) && !fryst(mal(r)) && (!r.lankadFranFryst || allaUpptinade());
export const AKTIVA = ALLA.filter(aktiv);
/** Gammal sökväg -> mål med ankare, för de aktiva. */
export const MAL = new Map(AKTIVA.map((r) => [r.fran, r.till]));

/** 301-rader för Cloudflare Pages, med och utan avslutande snedstreck. */
export const redirectRader = () => AKTIVA.flatMap((r) => [`${r.fran} ${r.till} 301`, `${r.fran.replace(/\/$/, "")} ${r.till} 301`]);
