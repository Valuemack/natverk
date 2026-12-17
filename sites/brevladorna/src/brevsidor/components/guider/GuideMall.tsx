// Gemensam mall för de långa guiderna under /guider/. Varje guide beskrivs som data (Guide) och renderas här,
// så att svarsruta, innehållsförteckning, H2/H3, vanliga frågor, länkar vidare och källor alltid finns och ser likadana ut.
import type { ReactNode } from "react";
import { Brodsmulor } from "../Brodsmulor";
import { articleLd, breadcrumbLd, type Head } from "../../lib/seo";

export type Vinkel = "brevlada" | "porto" | "utdelning" | "rek" | "ombud";
export type Kalla = { namn: string; utgivare: string; url: string; datum: string };
export type Avsnitt = { id: string; rubrik: string; innehall: ReactNode };
export type Fraga = { fraga: string; svar: ReactNode };
export type Lank = { href: string; namn: string; text?: string };

export type Guide = {
  path: string;
  title: string; // högst 60 tecken
  description: string; // 140–160 tecken
  h1: string;
  kort: string; // en mening till navsidan
  svar: ReactNode; // svarsrutan högst upp, 40–60 ord
  publicerad: string; // ÅÅÅÅ-MM-DD
  uppdaterad: string; // ÅÅÅÅ-MM-DD
  vinkel: Vinkel;
  avsnitt: Avsnitt[];
  fragor: Fraga[];
  relaterat: Lank[];
  kallor: Kalla[];
};


const MANADER = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];
export const datumSv = (iso: string) => {
  const [a, m, d] = iso.split("-").map(Number);
  return `${d} ${MANADER[m - 1]} ${a}`;
};

// Sajten har ingen /guider-översikt, så brödsmulorna går direkt från startsidan till guiden.
export const smulorFor = (g: Pick<Guide, "path" | "h1">) => [
  { namn: "Brevlådorna", href: "/" },
  { namn: g.h1, href: g.path },
];

// Källans datum står med stor bokstav i kallor.ts; i listan står det efter namnet.
const gemen = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export function guideHead(g: Guide): Head {
  return {
    title: g.title,
    description: g.description,
    path: g.path,
    lastmod: g.uppdaterad,
    jsonld: [
      breadcrumbLd(smulorFor(g)),
      articleLd({ rubrik: g.h1, beskrivning: g.description, path: g.path, publicerad: g.publicerad, uppdaterad: g.uppdaterad }),
    ],
  };
}

/** Faktaruta i löptexten, t.ex. för en siffra med källa. */
export function Faktaruta({ rubrik, children }: { rubrik: string; children: ReactNode }) {
  return (
    <div className="mt-5 rounded-lg border border-border bg-card p-4">
      <p className="mt-0! font-semibold">{rubrik}</p>
      {children}
    </div>
  );
}

/** Tabell som kan skrollas i sidled på smala skärmar utan att sidan skrollar. */
export function Tabell({ rubrik, children }: { rubrik: string; children: ReactNode }) {
  return (
    <div className="mt-5 overflow-x-auto rounded-lg border border-border bg-card" role="region" aria-label={rubrik} tabIndex={0}>
      <table>
        <caption className="px-2 py-2 text-left text-sm font-semibold">{rubrik}</caption>
        {children}
      </table>
    </div>
  );
}

export function GuideSida({ g }: { g: Guide }) {
  return (
    <article className="max-w-3xl">
      <Brodsmulor smulor={smulorFor(g)} />
      <h1>{g.h1}</h1>

      <div className="mt-6 rounded-xl border-l-4 border-accent bg-card p-5 shadow-sm" role="note" aria-label="Kort svar">
        <div className="leading-relaxed">{g.svar}</div>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        Av <a href="/om#christofer">Christofer från brevladorna.se</a>. Senast ändrad <time dateTime={g.uppdaterad}>{datumSv(g.uppdaterad)}</time>. Varifrån varje uppgift kommer ser du i källistan sist i guiden.
      </p>

      <nav aria-label="Innehåll" className="mt-6 rounded-xl border border-border bg-secondary/40 p-5">
        <p className="font-semibold">Innehåll</p>
        <ol className="mt-2 list-decimal space-y-1 pl-6">
          {g.avsnitt.map((a) => (
            <li key={a.id}><a className="inline-block py-1 underline-offset-2 hover:underline" href={`#${a.id}`}>{a.rubrik}</a></li>
          ))}
          <li><a className="inline-block py-1 underline-offset-2 hover:underline" href="#vanliga-fragor">Vanliga frågor</a></li>
          <li><a className="inline-block py-1 underline-offset-2 hover:underline" href="#kallor">Källor</a></li>
        </ol>
      </nav>

      {g.avsnitt.map((a, i) => (
        <div key={a.id}>
          <section aria-labelledby={a.id} className="prosa">
            <h2 id={a.id} className="scroll-mt-4">{a.rubrik}</h2>
            {a.innehall}
          </section>
        </div>
      ))}

      <section aria-labelledby="vanliga-fragor" className="prosa">
        <h2 id="vanliga-fragor" className="scroll-mt-4">Vanliga frågor</h2>
        {g.fragor.map((f) => (
          <div key={f.fraga}>
            <h3>{f.fraga}</h3>
            {f.svar}
          </div>
        ))}
      </section>

      <section aria-labelledby="las-vidare" className="prosa">
        <h2 id="las-vidare">Gå vidare härifrån</h2>
        <ul>
          {g.relaterat.map((l) => (
            <li key={l.href}><a href={l.href}>{l.namn}</a>{l.text ? `: ${l.text}` : ""}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="kallor" className="prosa text-sm">
        <h2 id="kallor" className="scroll-mt-4">Källor</h2>
        <p>Alla källor nedan är lästa i sin helhet. Efter varje källa står dess eget datum och dagen då vi senast läste den.</p>
        <ol>
          {g.kallor.map((k) => (
            <li key={k.url}>
              {k.utgivare}: <a href={k.url} rel="noopener">{k.namn}</a>, {gemen(k.datum)}.
            </li>
          ))}
        </ol>
      </section>
    </article>
  );
}
