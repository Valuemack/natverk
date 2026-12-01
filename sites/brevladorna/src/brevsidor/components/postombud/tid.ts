// Öppettider för ombud. Delas av sidorna (server) och ön OmbudNaraMig (webbläsare), så filen ska vara liten och utan data.
// Formatet kommer från data-pipeline: "09:00-20:00", "08:30-10:00, 15:00-18:00", "00:00-24:00" eller "stängt".

export const DAGAR = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type Dag = (typeof DAGAR)[number];
export const DAG_KORT: Record<Dag, string> = { mon: "mån", tue: "tis", wed: "ons", thu: "tors", fri: "fre", sat: "lör", sun: "sön" };
export const DAG_LANG: Record<Dag, string> = { mon: "måndag", tue: "tisdag", wed: "onsdag", thu: "torsdag", fri: "fredag", sat: "lördag", sun: "söndag" };

/** Veckodag (0 = måndag) och minut på dygnet i svensk tid. */
export function nuISverige(d: Date = new Date()): { dag: number; min: number } {
  const p: Record<string, string> = {};
  for (const x of new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Stockholm", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d)) p[x.type] = x.value;
  const dag = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(p.weekday);
  return { dag, min: Number(p.hour) * 60 + Number(p.minute) };
}

const min = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
/** "08:30-10:00, 15:00-18:00" -> [[510, 600], [900, 1080]]. "stängt" -> []. Okänt format -> null. */
export function intervall(v: string | null | undefined): [number, number][] | null {
  if (!v) return null;
  if (/st[äa]ngt/i.test(v)) return [];
  const ut: [number, number][] = [];
  for (const del of v.split(",")) {
    const m = del.trim().match(/^(\d\d:\d\d)-(\d\d:\d\d)$/);
    if (!m) return null;
    ut.push([min(m[1]), min(m[2])]);
  }
  return ut;
}

/** "00:00-24:00" -> "dygnet runt", "stängt" -> "stängt", annars "09–20" */
export function dagText(v: string | null | undefined): string {
  if (!v) return "okänt";
  if (/st[äa]ngt/i.test(v)) return "stängt";
  if (v.trim() === "00:00-24:00") return "dygnet runt";
  return v.replace(/-/g, "–").replace(/\s*,\s*/g, " och ");
}

/** Komprimerar en vecka: "mån–fre 9–20, lör 10–16, sön stängt" eller "dygnet runt alla dagar". */
export function veckaText(tider: string[] | null): string | null {
  if (!tider || tider.length !== 7) return null;
  if (tider.every((t) => t.trim() === "00:00-24:00")) return "dygnet runt alla dagar";
  const delar: string[] = [];
  let i = 0;
  while (i < 7) {
    let j = i;
    while (j + 1 < 7 && tider[j + 1] === tider[i]) j++;
    const namn = i === j ? DAG_KORT[DAGAR[i]] : `${DAG_KORT[DAGAR[i]]}–${DAG_KORT[DAGAR[j]]}`;
    delar.push(`${namn} ${dagText(tider[i])}`);
    i = j + 1;
  }
  return delar.join(", ");
}

export type Oppet = { typ: "oppet" | "stangt" | "okand"; text: string };

/** "Öppet nu, stänger 20:00" / "Stängt nu, öppnar 09:00" / "Stängt i dag". Bara när tiderna för dagen är kända. */
export function oppetNu(tider: string[] | null, nu = nuISverige()): Oppet {
  if (!tider || tider.length !== 7) return { typ: "okand", text: "Tider okända" };
  const idag = intervall(tider[nu.dag]);
  if (idag === null) return { typ: "okand", text: `I dag: ${dagText(tider[nu.dag])}` };
  if (!idag.length) return { typ: "stangt", text: "Stängt i dag" };
  const hh = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  for (const [a, b] of idag) {
    if (nu.min >= a && nu.min < b) return { typ: "oppet", text: b >= 1440 && a === 0 ? "Öppet nu, dygnet runt" : `Öppet nu, stänger ${hh(b)}` };
    if (nu.min < a) return { typ: "stangt", text: `Stängt nu, öppnar ${hh(a)}` };
  }
  return { typ: "stangt", text: `Stängt för i dag (i dag ${dagText(tider[nu.dag])})` };
}

/** Avstånd i meter (haversine). */
export function avstand(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const r = Math.PI / 180, R = 6371000;
  const a = Math.sin(((lat2 - lat1) * r) / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(((lon2 - lon1) * r) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
export const avstandText = (m: number) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toLocaleString("sv-SE", { maximumFractionDigits: m < 10000 ? 1 : 0 })} km`);
export const geoLank = (lat: number, lon: number) => `geo:${lat},${lon}?q=${lat},${lon}`;
export const kartLank = (lat: number, lon: number) => `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=18/${lat}/${lon}`;

export const TYP_NAMN: Record<string, string> = {
  postombud: "Ombud",
  paketbox: "Paketbox",
  foretagscenter: "Företagscenter / PostNord Inlämning",
  brevlada_ombud: "Ombud",
  annat: "Övrigt",
};
export const NATVERK_NAMN: Record<string, string> = {
  PostNord: "PostNord", DHL: "DHL", Schenker: "DSV (tidigare DB Schenker)", Budbee: "Budbee", Instabox: "Instabox", Bring: "Bring", Annat: "Nätverk okänt",
};

/** Visningsnamn: generiska OSM-namn ("Ombud", "Paketbox", "PostNord") ersätts med typ + nätverk. */
export function visningsnamn(namn: string, typ: string, natverk: string): string {
  const generisk = /^(ombud|postombud|paketbox|paketautomat|postnord|posten|instabox|budbee|bring|dhl|schenker|företagscenter)( (ombud|paketbox|företagscenter))?$/i;
  const n = (namn ?? "").trim();
  if (n && !generisk.test(n)) return n;
  const nv = natverk === "Annat" ? "" : natverk === "Schenker" ? "DSV/Schenker " : `${natverk} `;
  if (typ === "paketbox") return `${nv}paketbox`.replace(/^./, (c) => c.toUpperCase());
  if (typ === "foretagscenter") return "PostNord Företagscenter";
  return nv ? `${nv}ombud` : "Ombud (nätverk okänt)";
}
