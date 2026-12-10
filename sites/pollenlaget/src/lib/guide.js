// Gemensamma uträkningar för de långa guidesidorna. All data kommer från pollenkalendern
// (bearbetning av NRM:s uppmätta dygnsvärden, se site.js). Inga egna antaganden om halter.
import { REGIONER, TYPER, KALENDER_AR, kalenderFor, SASONG_PAGAR, UPPDATERAD, mmdd, nogAr } from "../site.js";

export const PUBLICERAD = "2026-11-25";
/** Allergiguiderna (pollenallergi, allergimedicin, korsallergi) fick egna ortstabeller ur mätningarna 2026-12-10. */
export const ALLERGI_ANDRAD = "2026-12-10";
/** Dagen då de medicinska uppgifterna i allergiguiderna senast kontrollerades mot 1177, Läkemedelsverket och Astma- och Allergiförbundet. */
export const ALLERGI_GRANSKAD = "2026-11-25";
/** Typsidorna visar dagens prognos i säsong (ändras dagligen); utanför säsong ändras inget förrän nästa vår. */
/** Senaste dagen innehållet på typsidorna faktiskt ändrades (utbyggnad 2026-12-09). */
export const INNEHALL_ANDRAT = "2026-12-09";
export const TYP_UPPDATERAD = SASONG_PAGAR ? UPPDATERAD : INNEHALL_ANDRAT;
export const AR_TEXT = KALENDER_AR.length ? `${KALENDER_AR[0]}–${KALENDER_AR.at(-1)}` : "";

export const typ = (slug) => TYPER.find((t) => t.slug === slug);
/** Mätorterna från söder till norr. */
export const SODER_NORR = [...REGIONER].reverse();

/** "MM-DD" → dag på året (vanligt år), för jämförelser och skillnader i dagar. */
const MDAGAR = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
export const doy = (s) => (s ? MDAGAR[+s.slice(0, 2) - 1] + +s.slice(3, 5) : null);
export const dagarMellan = (a, b) => (a && b ? doy(b) - doy(a) : null);

/** Kalenderrader för ett pollenslag, söder → norr, alla orter med data (för summor, dagar och högsta värden). */
export const rader = (t) => SODER_NORR.map((r) => ({ r, k: kalenderFor(r, t) })).filter((x) => x.k);
/** Bara orter med tillräckligt underlag för egna datum (säsongssumma minst TUNN_SUMMA). Används när datum visas. */
export const raderDatum = (t) => rader(t).filter((x) => !x.k.tunn);
export { arJmf } from "./fakta.js";

/** Årssumma (summan av dygnsvärden under säsongen) per ort och år. */
export const arSumma = (k, ar) => k.ar.find((a) => a.ar === ar)?.summa ?? null;

/** Median av tal. */
export const median = (a) => { const s = a.filter((x) => x != null).sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
/** Median av "MM-DD"-strängar. */
export const medianDag = (a) => { const s = a.filter(Boolean).sort(); return s.length ? s[s.length >> 1] : null; };

/** Tidigaste och senaste typiska säsongsstart bland orterna. Delade platser ger alla orternas namn (forstNamn, sistNamn). */
const listaNamn = (x) => (x.length <= 1 ? x.join("") : `${x.slice(0, -1).join(", ")} och ${x.at(-1)}`);
export const ytterlagen = (rad0) => {
  // Bara orter med minst tre giltiga år har en typisk start; finns färre än två sådana orter används alla.
  const full = rad0.filter((x) => nogAr(x.k));
  const rad = full.length >= 2 ? full : rad0;
  const s = [...rad].sort((a, b) => a.k.typisk_start.localeCompare(b.k.typisk_start));
  const forst = s[0], sist = s.at(-1);
  return { forst, sist,
    forstNamn: listaNamn(s.filter((x) => x.k.typisk_start === forst?.k.typisk_start).map((x) => x.r.namn)),
    sistNamn: listaNamn(s.filter((x) => x.k.typisk_start === sist?.k.typisk_start).map((x) => x.r.namn)) };
};

export const tal = (n) => (n == null ? "–" : Number(n).toLocaleString("sv-SE"));
export const dagText = (n) => `${n} ${n === 1 ? "dag" : "dagar"}`;
export { mmdd };
