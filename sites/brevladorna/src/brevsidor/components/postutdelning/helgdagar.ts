// Svenska helgdagar räknade i kod enligt lag (1989:253) om allmänna helgdagar.
// Datum hanteras som "YYYY-MM-DD" i UTC så att server och webbläsare får samma resultat.
// Aftnarna (midsommar-, jul- och nyårsafton) är inte helgdagar i lagen, men jämställs med helgdag
// i lag (1930:173) om beräkning av lagstadgad tid. PostNord har inte (i våra källor) sagt om brev delas ut då.

export type DagTyp = "helgdag" | "afton" | "helg" | "vardag";
export type Dag = { iso: string; typ: DagTyp; namn?: string; veckodag: number /* 1 = mån … 7 = sön */ };

const pad = (n: number) => String(n).padStart(2, "0");
export const iso = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
export const franIso = (s: string) => { const [a, m, d] = s.split("-").map(Number); return new Date(Date.UTC(a, m - 1, d)); };
export const plusDagar = (s: string, n: number) => { const d = franIso(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
export const veckodag = (s: string) => ((franIso(s).getUTCDay() + 6) % 7) + 1;
/** Dagens datum i svensk tid som ISO-sträng. */
export function idagISverige(): string {
  const p = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  return p; // sv-SE ger "2026-11-26"
}

/** Påskdagen (gregoriansk, "anonym" algoritm). */
export function paskdagen(ar: number): string {
  const a = ar % 19, b = Math.floor(ar / 100), c = ar % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const man = Math.floor((h + l - 7 * m + 114) / 31), dag = ((h + l - 7 * m + 114) % 31) + 1;
  return `${ar}-${pad(man)}-${pad(dag)}`;
}

/** Lördagen inom ett datumintervall (för midsommardagen och alla helgons dag). */
function lordagMellan(ar: number, man: number, fran: number): string {
  for (let d = 0; d < 7; d++) {
    const s = iso(new Date(Date.UTC(ar, man - 1, fran + d)));
    if (veckodag(s) === 6) return s;
  }
  throw new Error("ingen lördag");
}

export type Helgdag = { iso: string; namn: string; typ: "helgdag" | "afton" };
const cache = new Map<number, Helgdag[]>();

/** Alla helgdagar och aftnar ett år, sorterade. */
export function helgdagar(ar: number): Helgdag[] {
  const c = cache.get(ar);
  if (c) return c;
  const pask = paskdagen(ar);
  const midsommardagen = lordagMellan(ar, 6, 20);
  const lista: Helgdag[] = [
    { iso: `${ar}-01-01`, namn: "Nyårsdagen", typ: "helgdag" },
    { iso: `${ar}-01-06`, namn: "Trettondedag jul", typ: "helgdag" },
    { iso: plusDagar(pask, -2), namn: "Långfredagen", typ: "helgdag" },
    { iso: plusDagar(pask, -1), namn: "Påskafton", typ: "afton" },
    { iso: pask, namn: "Påskdagen", typ: "helgdag" },
    { iso: plusDagar(pask, 1), namn: "Annandag påsk", typ: "helgdag" },
    { iso: `${ar}-05-01`, namn: "Första maj", typ: "helgdag" },
    { iso: plusDagar(pask, 39), namn: "Kristi himmelsfärdsdag", typ: "helgdag" },
    { iso: plusDagar(pask, 49), namn: "Pingstdagen", typ: "helgdag" },
    { iso: `${ar}-06-06`, namn: "Sveriges nationaldag", typ: "helgdag" },
    { iso: plusDagar(midsommardagen, -1), namn: "Midsommarafton", typ: "afton" },
    { iso: midsommardagen, namn: "Midsommardagen", typ: "helgdag" },
    { iso: lordagMellan(ar, 10, 31), namn: "Alla helgons dag", typ: "helgdag" },
    { iso: `${ar}-12-24`, namn: "Julafton", typ: "afton" },
    { iso: `${ar}-12-25`, namn: "Juldagen", typ: "helgdag" },
    { iso: `${ar}-12-26`, namn: "Annandag jul", typ: "helgdag" },
    { iso: `${ar}-12-31`, namn: "Nyårsafton", typ: "afton" },
  ].sort((x, y) => x.iso.localeCompare(y.iso)) as Helgdag[];
  cache.set(ar, lista);
  return lista;
}

export function dag(s: string): Dag {
  const v = veckodag(s);
  const h = helgdagar(Number(s.slice(0, 4))).find((x) => x.iso === s);
  if (h && h.typ === "helgdag") return { iso: s, typ: "helgdag", namn: h.namn, veckodag: v };
  if (v >= 6) return { iso: s, typ: "helg", namn: h?.namn, veckodag: v };
  if (h) return { iso: s, typ: "afton", namn: h.namn, veckodag: v };
  return { iso: s, typ: "vardag", veckodag: v };
}

/** Arbetsdag = måndag–fredag som inte är helgdag eller afton (samma synsätt som lag 1930:173). */
export const arbetsdag = (s: string) => dag(s).typ === "vardag";

/** Den n:te arbetsdagen efter datumet (datumet självt räknas inte). */
export function arbetsdagarEfter(s: string, n: number): string {
  let d = s, k = 0;
  while (k < n) { d = plusDagar(d, 1); if (arbetsdag(d)) k++; }
  return d;
}

/** Antal arbetsdagar efter fran till och med till. */
export function arbetsdagarMellan(fran: string, till: string): number {
  if (till <= fran) return 0;
  let d = fran, n = 0;
  while (d < till) { d = plusDagar(d, 1); if (arbetsdag(d)) n++; }
  return n;
}

const VD = ["måndag", "tisdag", "onsdag", "torsdag", "fredag", "lördag", "söndag"];
const VDK = ["mån", "tis", "ons", "tors", "fre", "lör", "sön"];
const MAN = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];
export const veckodagNamn = (s: string) => VD[veckodag(s) - 1];
export const veckodagKort = VDK;
/** "torsdag 24 december" */
export const dagText = (s: string, medAr = false) => {
  const [a, m, d] = s.split("-").map(Number);
  return `${veckodagNamn(s)} ${d} ${MAN[m - 1]}${medAr ? " " + a : ""}`;
};
export const manadNamn = (m: number) => MAN[m - 1];
