// Gemensamma delar för postombudssidorna. Bara serverrenderad HTML, inga öar här.
import type { ReactNode } from "react";
import type { Ombud } from "../../data/types";
import { SITE } from "../../lib/seo";
import { OK, type KallNyckel } from "./kallor";
import { NATVERK_NAMN, geoLank, veckaText, visningsnamn, DAGAR } from "./tid";
import { BRING_DATUM } from "./data";

export const START = { namn: "Hem", href: "/" };
export const POSTOMBUD = { namn: "Postombud", href: "/postombud" };

const MANADER = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];
export const datumSv = (iso: string) => {
  const [a, m, d] = iso.split("-").map(Number);
  return `${d} ${MANADER[m - 1]} ${a}`;
};
export const tal = (n: number) => n.toLocaleString("sv-SE");
export const platser = (n: number) => `${tal(n)} ${n === 1 ? "plats" : "platser"}`;

/** PTS, Svensk postmarknad 2026, tabell 9: servicepunkter per distributör (rapporterat för 2025). */
export const PTS = {
  totalt: 15726, unika: 8953,
  PostNord: { totalt: 4654, egenRegi: 159, ombud: 1568, paketbox: 2565, utlamning: 362 },
  DHL: { totalt: 2416, egenRegi: 31, ombud: 1838, paketbox: 62 },
  Schenker: { totalt: 1619, ombud: 1619 },
  Bring: { totalt: 2717, ombud: 1613, paketbox: 1104 },
  Instabee: { totalt: 2882, paketbox: 2882 },
  Iboxen: { totalt: 957, paketbox: 957 },
  Bussgods: { totalt: 241 },
  UPS: { totalt: 731 },
} as const;

export function Sidhuvud({ h1 }: { h1: string }) {
  return <h1>{h1}</h1>;
}

/** Källrad efter svaret. Allt om hur kartan tas fram och vem som står bakom sajten står på /om (ägarens beslut 2026-12-02). */
export function Uppdaterad({ datum }: { datum: string }) {
  return (
    <p data-mall="gemensam" className="mt-3 text-sm text-muted-foreground">
      Källa: Brings lista över utlämningsställen{BRING_DATUM ? <>, hämtad <time dateTime={BRING_DATUM}>{datumSv(BRING_DATUM)}</time></> : null}, och för övriga nätverk © OpenStreetMap-bidragsgivare (ODbL), hämtad <time dateTime={datum}>{datumSv(datum)}</time> · <a className="underline underline-offset-2" href="/om#ombud">Om uppgifterna</a>
    </p>
  );
}

/** Svaret direkt efter H1: börjar med sökordet och svarar med riktig data på 40–60 ord. Ingen synlig etikett. */
export function Svar({ children }: { children: ReactNode }) {
  return (
    <div className="mt-5 rounded-xl border-l-4 border-accent bg-card p-5 shadow-sm" role="note" aria-label="Kort svar">
      <div className="text-lg leading-relaxed text-foreground">{children}</div>
    </div>
  );
}

export function Ruta({ rubrik, children, gemensam }: { rubrik: string; children: ReactNode; gemensam?: boolean }) {
  return (
    <div {...(gemensam ? { "data-mall": "gemensam" } : {})} className="mt-5 rounded-lg border border-border bg-card p-4">
      <p className="font-semibold">{rubrik}</p>
      <div className="mt-1 text-foreground">{children}</div>
    </div>
  );
}

/** Tabell som kan skrollas i sidled på smala skärmar. */
export function Tabell({ rubrik, children }: { rubrik: string; children: ReactNode }) {
  return (
    <div className="mt-5 overflow-x-auto rounded-lg border border-border bg-card" role="region" aria-label={rubrik} tabIndex={0}>
      <table>
        <caption className="px-2 py-2 text-left text-sm font-semibold"><div>{rubrik}</div></caption>
        {children}
      </table>
    </div>
  );
}

const TYP_ETIKETT: Record<string, string> = { postombud: "Ombud", brevlada_ombud: "Ombud", paketbox: "Paketbox", foretagscenter: "Företagscenter", annat: "Övrigt" };

export function OmbudRad({ o, visaOrt }: { o: Ombud; visaOrt?: boolean }) {
  const tider = o.oppettider ? DAGAR.map((d) => o.oppettider![d]) : null;
  const vecka = veckaText(tider);
  const namn = visningsnamn(o.namn, o.typ, o.natverk);
  return (
    <li className="py-3" data-lat={o.lat} data-lon={o.lon}>
      <div className="font-semibold">{namn}</div>
      <div className="mt-0.5"><span className="inline-block rounded bg-secondary/40 px-1.5 py-0.5 text-xs font-medium text-muted-foreground">{TYP_ETIKETT[o.typ]} · {NATVERK_NAMN[o.natverk]}</span></div>
      <div className="mt-1 text-foreground">
        {o.adress ? <>{o.adress}{o.postnummer ? `, ${o.postnummer}` : ""}{o.ort ? ` ${o.ort}` : ""}</> : <>Adress saknas{visaOrt && o.ort ? ` · ${o.ort}` : ""}</>}
      </div>
      {/* Veckans tider en del i taget (mån–fre 9–20 · lör 10–16), så att raden inte blir en mening som upprepas. */}
      {vecka
        ? <ul className="mt-1 flex flex-wrap gap-x-3 text-sm text-muted-foreground">{vecka.split(", ").map((d) => <li key={d}>{d}</li>)}</ul>
        : <div className="mt-1 text-sm text-muted-foreground">Tider okända</div>}
      <div className="mt-1 flex flex-wrap gap-x-4 text-sm text-muted-foreground">
        <a className="inline-block py-2 underline underline-offset-2" href={geoLank(o.lat, o.lon)} data-karta="">Kartapp</a>
        <span className="py-2">Ändrad {o.uppdaterad.slice(0, 4)}</span>
      </div>
    </li>
  );
}

export type Grupp = { id: string; rubrik: string; lista: Ombud[] };
/** Delar upp i postombud (PostNord), paketboxar, företagscenter och andra nätverks ombud. */
/** "Bring, DHL och DSV/Schenker": fraktbolagen i en lista, flest först (för rubriken över andra fraktbolags ombud). */
const bolagIRubrik = (l: Ombud[]) => {
  const m = new Map<string, number>();
  for (const o of l) m.set(o.natverk, (m.get(o.natverk) ?? 0) + 1);
  const n = [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([x]) => (x === "Schenker" ? "DSV/Schenker" : x));
  return n.length > 1 ? `${n.slice(0, -1).join(", ")} och ${n[n.length - 1]}` : n[0] ?? "";
};

export function grupper(l: Ombud[], ort: string): Grupp[] {
  const andra = l.filter((o) => o.typ !== "paketbox" && o.typ !== "foretagscenter" && o.natverk !== "PostNord" && o.natverk !== "Annat");
  const g: Grupp[] = [
    { id: "postnord-ombud", rubrik: `PostNord-ombud i butik, ${ort}`, lista: l.filter((o) => o.typ !== "paketbox" && o.typ !== "foretagscenter" && o.natverk === "PostNord") },
    { id: "paketboxar", rubrik: `Paketskåp i ${ort}`, lista: l.filter((o) => o.typ === "paketbox") },
    { id: "foretagscenter", rubrik: `PostNord Inlämning i ${ort}`, lista: l.filter((o) => o.typ === "foretagscenter") },
    { id: "andra-ombud", rubrik: andra.length ? `${bolagIRubrik(andra)}: ombud i ${ort}` : `Andra fraktbolags ombud i ${ort}`, lista: andra },
    { id: "okant-natverk", rubrik: `Ombud utan fraktbolag i ${ort}`, lista: l.filter((o) => o.typ !== "paketbox" && o.typ !== "foretagscenter" && o.natverk === "Annat") },
  ];
  return g.filter((x) => x.lista.length);
}

export function GruppLista({ g, niva = 2, prefix = "" }: { g: Grupp; niva?: 2 | 3; prefix?: string }) {
  const H = niva === 2 ? "h2" : "h3";
  const nat = new Map<string, number>();
  for (const o of g.lista) nat.set(o.natverk, (nat.get(o.natverk) ?? 0) + 1);
  return (
    <section aria-labelledby={prefix + g.id}>
      <H id={prefix + g.id} className="scroll-mt-4">{g.rubrik} ({tal(g.lista.length)})</H>
      {nat.size > 1 && <p className="mt-1 text-sm text-muted-foreground">{[...nat].sort((a, b) => b[1] - a[1]).map(([n, c]) => `${n === "Annat" ? "Okänt" : NATVERK_NAMN[n]} ${c}`).join(" · ")}</p>}
      <ul data-lista="platser" className="mt-2 divide-y divide-border rounded-lg border border-border bg-card px-4">
        {g.lista.map((o) => <OmbudRad key={o.id} o={o} visaOrt />)}
      </ul>
    </section>
  );
}

export function Kallista({ nycklar, datalage }: { nycklar: KallNyckel[]; datalage?: string }) {
  return (
    <section data-mall="gemensam" aria-labelledby="kallor" className="prosa text-sm">
      <h2 id="kallor" className="scroll-mt-4">Källor</h2>
      <ol>
        {nycklar.map((n) => {
          const k = OK[n];
          return <li key={n}>Källa: {k.utgivare}, <a href={k.url} rel="noopener">{k.namn}</a> ({n === "osm" && datalage ? `hämtad ${datumSv(datalage)}` : k.datum})</li>;
        })}
      </ol>
    </section>
  );
}

/** Kort källhänvisning i löptexten: (PostNord) med länk. */
export function K({ k, children }: { k: KallNyckel; children?: ReactNode }) {
  return <a className="text-muted-foreground underline underline-offset-2" href={OK[k].url} rel="noopener">({children ?? OK[k].utgivare})</a>;
}

/** JSON-LD: ItemList av Place med PostalAddress och GeoCoordinates. Högst 200 platser, de mest kompletta först. */
export function placeLd(namn: string, path: string, l: Ombud[]) {
  const vikt = (o: Ombud) => (o.adress ? 2 : 0) + (o.oppettider ? 1 : 0);
  const urval = [...l].sort((a, b) => vikt(b) - vikt(a)).slice(0, 200);
  return {
    "@type": "ItemList",
    name: namn,
    url: SITE + path,
    numberOfItems: l.length,
    itemListElement: urval.map((o, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Place",
        name: `${visningsnamn(o.namn, o.typ, o.natverk)}${o.ort ? `, ${o.ort}` : ""}`,
        address: {
          "@type": "PostalAddress",
          ...(o.adress ? { streetAddress: o.adress } : {}),
          ...(o.postnummer ? { postalCode: o.postnummer } : {}),
          addressLocality: o.ort ?? o.kommun,
          addressRegion: o.lan,
          addressCountry: "SE",
        },
        geo: { "@type": "GeoCoordinates", latitude: o.lat, longitude: o.lon },
      },
    })),
  };
}

export const sidLista = (namn: string, sidor: { namn: string; href: string }[]) => ({
  "@type": "ItemList",
  name: namn,
  itemListElement: sidor.map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.namn, url: SITE + s.href })),
});

export function Lankar({ rubrik = "Hitta vidare", lankar }: { rubrik?: string; lankar: { href: string; namn: string }[] }) {
  return (
    <section data-mall="gemensam" aria-labelledby="mer-lankar" className="prosa">
      <h2 id="mer-lankar">{rubrik}</h2>
      <ul>{lankar.map((l) => <li key={l.href}><a href={l.href}>{l.namn}</a></li>)}</ul>
    </section>
  );
}

/** Fraktbolagens avsnitt på /postombud (de tidigare egna sidorna är sammanslagna dit, 301). Korta etiketter. */
export const NATVERKSSIDOR = [
  { href: "/postombud#postnord-paketbox", namn: "PostNords paketbox" },
  { href: "/postombud#dhl", namn: "DHL ServicePoint" },
  { href: "/postombud#schenker", namn: "DSV, tidigare Schenker" },
  { href: "/postombud#budbee", namn: "Budbee Box" },
  { href: "/postombud#instabox", namn: "Instabox" },
];
/** Sökningarna från din position. */
export const SOKSIDOR = [
  { href: "/postombud#nara-mig", namn: "Postombud nära mig" },
  { href: "/brevlada#hitta", namn: "Brevlåda nära mig" },
];
