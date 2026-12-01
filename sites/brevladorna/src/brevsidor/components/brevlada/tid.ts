// Tider och nästa tömning. Delas av sidorna (server) och öarna (webbläsare), så filen ska vara liten och utan data.
// Regler för nedräkningen:
// - Måndag–fredag gäller vardagstiden, lördag gäller lördagstiden (saknas den räknar vi inte med någon lördagstömning).
// - Söndagar räknas aldrig: PostNord slutade tömma brevlådor på söndagar den 1 juli 2019 (SVT 2019-04-05).
// - Allmänna helgdagar räknas som dagar utan tömning, som söndagar.
// - Aftnar (påsk-, midsommar-, jul- och nyårsafton) är osäkra. De hoppas över och nedräkningen säger det.
// - Varannan vardag ("X" eller "Y", från brevlådor.nu): lådan töms bara på sina dagar. Vardagarna räknas i följd
//   från VARANNAN_REF, som var en X-dag, så att det blir tre dagar ena veckan och två nästa. Efter VARANNAN_TILL
//   räknas schemat som osäkert (PostNord byter modell för utdelningen under 2027).
// - Två fasta dagar ("1"–"5", PostNords försök i sydöstra Skåne): 1 = mån och ons, 2 = mån och tors,
//   3 = tis och tors, 4 = tis och fre, 5 = ons och fre.
// - "U": lådan töms bara på utdelningsdagar, men vilka är okänt. Då räknar vi inte ut någon dag.
import { dag, plusDagar, dagText } from "../postutdelning/helgdagar";

/** "09:00,17:00" -> ["09:00", "17:00"] */
export const tidLista = (v: string | null | undefined): string[] => (v ? v.split(",").map((s) => s.trim()).filter(Boolean).sort() : []);
/** Dagens sista tömning: "09:00,17:00" -> "17:00" */
export const sistaTid = (v: string | null | undefined): string | null => tidLista(v).pop() ?? null;
/** "17:00" -> 1020 */
export const minuter = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
/** "09:00,17:00" -> "09:00 och 17:00" */
export const tidText = (v: string | null | undefined) => {
  const l = tidLista(v);
  return l.length ? l.join(" och ") : "–";
};

/** Datum och minut på dygnet i svensk tid. */
export function nuISverige(d: Date = new Date()): { iso: string; min: number } {
  const p: Record<string, string> = {};
  for (const x of new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(d)) p[x.type] = x.value;
  return { iso: `${p.year}-${p.month}-${p.day}`, min: Number(p.hour) * 60 + Number(p.minute) };
}

/** Tömningsdagar: null = varje vardag, "X"/"Y" = varannan vardag, "1"–"5" = två fasta dagar, "U" = okända utdelningsdagar. */
export type Varannan = "X" | "Y" | "1" | "2" | "3" | "4" | "5" | "U" | null | undefined;
export const FASTA_DAGAR: Record<string, [number, number]> = { "1": [1, 3], "2": [1, 4], "3": [2, 4], "4": [2, 5], "5": [3, 5] };
const DAGNAMN = ["", "mån", "tis", "ons", "tors", "fre"];
/** Kort text om tömningsdagarna, t.ex. "Mån–fre", "Varannan vardag", "Mån och ons". */
export function dagarText(v: Varannan): string {
  if (!v) return "Mån–fre";
  if (v === "X" || v === "Y") return "Varannan vardag";
  if (v === "U") return "Utdelningsdagar";
  const [a, b] = FASTA_DAGAR[v];
  return `${DAGNAMN[a].charAt(0).toUpperCase()}${DAGNAMN[a].slice(1)} och ${DAGNAMN[b]}`;
}
/** Samma sak som löptext: "töms varannan vardag", "töms bara mån och ons". */
export function dagarMening(v: Varannan): string {
  if (!v) return "töms varje vardag";
  if (v === "X" || v === "Y") return "töms varannan vardag";
  if (v === "U") return "töms bara på utdelningsdagar";
  return `töms bara ${dagarText(v).toLowerCase()}`;
}
export const VARANNAN_REF = "2026-10-26";
export const VARANNAN_TILL = "2027-01-31";

/** "X" eller "Y" för en vardag enligt varannandagsschemat. */
export function varannanDag(iso: string): "X" | "Y" {
  const a = Date.parse(VARANNAN_REF + "T12:00:00Z"), b = Date.parse(iso + "T12:00:00Z");
  const dagar = Math.round((b - a) / 864e5);
  const veckor = Math.floor(dagar / 7), rest = ((dagar % 7) + 7) % 7;
  const vardagar = veckor * 5 + Math.min(rest, 5); // REF är en måndag
  return ((vardagar % 2) + 2) % 2 === 0 ? "X" : "Y";
}

type DagInfo = { tider: string[]; varfor?: string; osaker?: boolean };
/** Vilka tömningstider som gäller ett visst datum. */
export function tiderForDatum(iso: string, vardag: string | null, lordag: string | null, varannan?: Varannan): DagInfo {
  const d = dag(iso);
  if (d.typ === "helgdag") return { tider: [], varfor: d.namn };
  if (d.veckodag === 7) return { tider: [], varfor: "söndag" };
  if (d.typ === "afton") return { tider: [], varfor: d.namn, osaker: true };
  if (d.veckodag === 6) return { tider: tidLista(lordag) };
  if (varannan === "U") return { tider: [], varfor: "lådan töms bara på utdelningsdagar", osaker: true };
  if (varannan) {
    if (iso > VARANNAN_TILL) return { tider: [], varfor: "tömningsdagarna efter januari 2027", osaker: true };
    const fasta = FASTA_DAGAR[varannan];
    if (fasta ? !fasta.includes(d.veckodag) : varannanDag(iso) !== varannan) return { tider: [], varfor: `lådan ${dagarMening(varannan)}` };
  }
  return { tider: tidLista(vardag) };
}

export const tidKvar = (m: number) => {
  if (m < 1) return "under 1 min";
  const h = Math.floor(m / 60), r = m % 60;
  return h ? `${h} h${r ? ` ${r} min` : ""}` : `${r} min`;
};

export type Status = { typ: "snart" | "idag" | "senare" | "okand"; text: string; kvar?: number };

/** Text om nästa tömning, t.ex. "Tömning om 2 h 10 min (kl. 17:00)" eller "Dagens tömning är gjord – nästa tömning måndag kl. 09:00".
 * HinnerIdag letar efter "nästa tömning <dag> kl. <tid>" i texten, så den frasen ska stå kvar. */
export function nastaTomning(vardag: string | null, lordag: string | null, nu = nuISverige(), varannan?: Varannan): Status {
  if (!vardag && !lordag) return { typ: "okand", text: "Ingen känd tömningstid" };
  if (varannan === "U") return { typ: "okand", text: `Töms bara på utdelningsdagar${vardag ? ` kl. ${sistaTid(vardag)}` : ""} – se dagarna på skylten` };
  if (varannan && nu.iso > VARANNAN_TILL) return { typ: "okand", text: `${dagarText(varannan)} – se dagarna på skylten` };
  const idag = tiderForDatum(nu.iso, vardag, lordag, varannan);
  const senare = idag.tider.find((t) => minuter(t) > nu.min);
  if (senare) {
    const kvar = minuter(senare) - nu.min;
    return { typ: kvar <= 60 ? "snart" : "idag", text: `Tömning om ${tidKvar(kvar)} (kl. ${senare})`, kvar };
  }
  let forst: string;
  if (idag.tider.length) forst = "Dagens tömning är gjord";
  else if (idag.osaker) forst = `${idag.varfor!.charAt(0).toUpperCase()}${idag.varfor!.slice(1)} i dag, så tiden kan avvika`;
  else if (idag.varfor?.startsWith("lådan töms")) forst = `Ingen tömning i dag, ${idag.varfor}`;
  else if (idag.varfor && idag.varfor !== "söndag") forst = `Inga tömningar i dag, ${idag.varfor.toLowerCase()}`;
  else forst = "Inga tömningar i dag";
  const hoppade: string[] = [];
  for (let i = 1; i <= 14; i++) {
    const d = plusDagar(nu.iso, i);
    const info = tiderForDatum(d, vardag, lordag, varannan);
    if (info.osaker && info.varfor) hoppade.push(info.varfor.toLowerCase());
    if (!info.tider.length) continue;
    const nar = i === 1 ? "i morgon" : i < 7 ? dagText(d).split(" ")[0] : dagText(d);
    const not = hoppade.length ? ` (${hoppade.join(", ")} kan avvika)` : "";
    return { typ: "senare", text: `${forst} – nästa tömning ${nar} kl. ${info.tider[0]}${not}` };
  }
  return { typ: "okand", text: `${forst} – de kända tiderna ger ingen tömning de närmaste två veckorna` };
}

/** Avstånd i meter (haversine). */
export function avstand(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371000, r = Math.PI / 180;
  const a = Math.sin(((lat2 - lat1) * r) / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(((lon2 - lon1) * r) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
export const avstandText = (m: number) => (m < 950 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(m < 9950 ? 1 : 0).replace(".", ",")} km`);

/** geo:-länk till exakt punkt (öppnar kartappen på mobilen; på sidan fångas den av kartan). */
export const geoLank = (lat: number, lon: number) => `geo:${lat},${lon}?q=${lat},${lon}`;

/** OSM-länk med markör på koordinaten. */
export const osmLank = (lat: number, lon: number) => `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=18/${lat}/${lon}`;

/** Normalisera för sökning: gemener, utan diakritiska tecken utom åäö. */
export const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
