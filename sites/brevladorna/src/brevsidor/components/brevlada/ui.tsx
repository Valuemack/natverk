// Delade byggstenar för brevlådesidorna (bara server). Ingen data importeras här; allt kommer in som props.
import type { ReactNode } from "react";
import type { Brevlada } from "../../data/types";
import { Brodsmulor } from "../Brodsmulor";
import { BK, type Kalla } from "./kallor";
import { geoLank, tidText, sistaTid, dagarText } from "./tid";

export type Smula = { namn: string; href: string };
export const START: Smula = { namn: "Hem", href: "/" };
export const BREVLADA: Smula = { namn: "Brevlåda", href: "/brevlada" };

const MAN = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];
export const datumSv = (iso: string) => {
  const [a, m, d] = iso.split("-").map(Number);
  return d ? `${d} ${MAN[m - 1]} ${a}` : `${MAN[m - 1]} ${a}`;
};
export const tal = (n: number) => n.toLocaleString("sv-SE").replace(/ /g, " ");
export const procent = (del: number, hel: number) => (hel ? Math.round((100 * del) / hel) : 0);
export const lador = (n: number) => `${tal(n)} ${n === 1 ? "brevlåda" : "brevlådor"}`;

/** Väljer den första kandidaten som ryms, annars kortar vid ordgräns. */
export function forsta(kandidater: string[], max: number): string {
  const f = kandidater.find((k) => k.length <= max);
  if (f) return f;
  const s = kandidater[kandidater.length - 1];
  return s.slice(0, s.lastIndexOf(" ", max - 1)) + "…";
}
/** Bygger en description på 140–160 tecken: bas + valfria meningar i tur och ordning så länge de ryms. */
export function beskrivning(bas: string, extra: string[]): string {
  let s = bas;
  for (const e of extra) if ((s + " " + e).length <= 160) s = s + " " + e;
  return s.length <= 160 ? s : forsta([s], 160);
}

/** Brödsmulor och H1. Datum och källa visas under svarsrutan (Svar), så att första stycket är svaret. */
export function Sidhuvud({ smulor, h1 }: { smulor: Smula[]; h1: string; datum?: string; children?: ReactNode }) {
  return (
    <>
      <Brodsmulor smulor={smulor} />
      <h1>{h1}</h1>
    </>
  );
}

/** Svarsrutan högst upp: första stycket börjar med sökordet och svarar direkt. Under den: datum och källa. */
export function Svar({ children, datum, kalla = "PostNords brevlådelista" }: { children: ReactNode; datum?: string; kalla?: string | null }) {
  return (
    <>
      <div className="mt-6 rounded-xl border-l-4 border-accent bg-card p-5 shadow-sm" role="note" aria-label="Sammanfattning">
        <div className="leading-relaxed">{children}</div>
      </div>
      {datum && (kalla == null || /brevlådelista/.test(kalla) ? (
        // Sidor byggda på lådlistan: dataläge och påminnelse om skylten.
        <p data-mall="gemensam" className="mt-2 text-sm text-muted-foreground">
          Dataläge <time dateTime={datum}>{datumSv(datum)}</time>
          {kalla ? <> · Data: {kalla}</> : null} · Ingen av tiderna är avstämd på plats av oss, så skylten på luckan gäller
        </p>
      ) : (
        // Artikelsidor (t.ex. gul eller blå): när texten senast gicks igenom och var fakta kommer ifrån.
        <p data-mall="gemensam" className="mt-2 text-sm text-muted-foreground">
          Genomgången <time dateTime={datum}>{datumSv(datum)}</time> · Bygger på {kalla}
        </p>
      ))}
    </>
  );
}

/** Vanliga frågor som vanlig text (inget FAQ-schema). */
export function Fragor({ rubrik, fragor }: { rubrik: string; fragor: { f: string; s: ReactNode }[] }) {
  return (
    <section aria-labelledby="fragor" className="prosa">
      <h2 id="fragor">{rubrik}</h2>
      {fragor.map((x) => (
        <div key={x.f}>
          <h3>{x.f}</h3>
          <p>{x.s}</p>
        </div>
      ))}
    </section>
  );
}

/** Om uppgifterna och metod (E-E-A-T): vem sammanställer, hur ofta, täckning och rättelser. */
export function Metod({ antal, medTid, datum, ptsAntal = "drygt 15 500" }: { antal: number; medTid: number; datum: string; ptsAntal?: string }) {
  return (
    <section aria-labelledby="metod" className="mt-10 rounded-xl border border-border bg-card p-5 sm:p-6">
      <h2 id="metod" className="mt-0!">Så tas kartan fram</h2>
      <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
        <div><dt className="font-semibold">Avsändare</dt><dd className="mt-1 text-muted-foreground">Brevlådorna (brevladorna.se), en fristående karta. Sajten tillhör inte PostNord och talar inte för PostNord.</dd></div>
        <div><dt className="font-semibold">Data</dt><dd className="mt-1 text-muted-foreground">PostNords brevlådelista: varje låda med postnummer, tömningstid och vilka dagar den töms.</dd></div>
        <div><dt className="font-semibold">Uppdatering</dt><dd className="mt-1 text-muted-foreground">Alla sidor byggs om när en ny lista kommer. Dataläge: {datumSv(datum)}.</dd></div>
        <div><dt className="font-semibold">Hur mycket som finns med</dt><dd className="mt-1 text-muted-foreground">{tal(antal)} lådor, och {tal(medTid)} av dem har en känd tömningstid. Enligt PTS fanns {ptsAntal} lådor 2026, alltså lika många som i listan.</dd></div>
        <div><dt className="font-semibold">Rättelser</dt><dd className="mt-1 text-muted-foreground">Fel på en låda, eller en låda som inte töms, anmäls till PostNords kundservice. <a className="text-accent underline underline-offset-2" href="/om#ratta">Mer om rättelser</a>.</dd></div>
        <div><dt className="font-semibold">Regler och fakta</dt><dd className="mt-1 text-muted-foreground">Hämtade från PTS, Trafikanalys, lagtext, PostNord, Postmuseum och nyhetsmedier. Länk och datum står i källistan.</dd></div>
      </dl>
    </section>
  );
}

/** När en låda saknas eller är fel: listan kommer från PostNord, och fel anmäls till PostNord. */
export function LaggTill({ kort }: { kort?: boolean }) {
  if (kort) {
    return (
      <p className="mt-3 text-sm text-muted-foreground">
        Står det en låda på gatan som inte finns här? Då är den troligen nyare än PostNords lista från januari 2026 och kommer med när listan uppdateras.{" "}
        <a className="underline underline-offset-2" href="/brevlada#saknas">Läs mer</a>.
      </p>
    );
  }
  return (
    <section aria-labelledby="saknas" className="prosa">
      <h2 id="saknas" className="scroll-mt-4">En låda saknas på kartan</h2>
      <p>
        Lådorna kommer från PostNords brevlådelista från januari 2026. En låda som satts upp senare saknas tills listan uppdateras, och en låda
        som tagits bort efter januari kan fortfarande stå kvar här. Skylten på luckan visar alltid vad som gäller.
      </p>
      <p>
        Gäller det en trasig låda, eller en som inte har tömts? Det anmäler du till PostNords kundservice, som hanterar fel och
        klagomål på brevlådor (<a href="https://www.postnord.se/en/contact-us/" rel="noopener">PostNord</a>).
      </p>
    </section>
  );
}

export function Siffror({ rader }: { rader: { etikett: string; varde: string; not?: string }[] }) {
  return (
    <dl data-lista="platser" className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {rader.map((r) => (
        <div key={r.etikett} className="rounded-2xl border-2 border-lada-kant bg-lada p-4 text-[#1c2530] shadow-sm">
          <dt className="text-sm font-medium">{r.etikett}</dt>
          <dd className="mt-1 text-3xl font-extrabold tabular-nums">{r.varde}</dd>
          {r.not && <dd className="mt-1 text-xs">{r.not}</dd>}
        </div>
      ))}
    </dl>
  );
}

export function Knapp({ href, children, ljus }: { href: string; children: ReactNode; ljus?: boolean }) {
  const c = ljus ? "border border-border bg-card text-foreground hover:bg-secondary" : "bg-primary text-primary-foreground hover:opacity-90";
  return <a href={href} className={`inline-flex min-h-11 items-center rounded-lg px-5 font-semibold ${c}`}>{children}</a>;
}

export function Ram({ rubrik, children }: { rubrik: string; children: ReactNode }) {
  return (
    <div className="mt-4 overflow-x-auto rounded-lg border border-border bg-card" role="region" aria-label={rubrik} tabIndex={0}>
      <table>
        <caption className="px-2 py-2 text-left text-sm font-semibold">{rubrik}</caption>
        {children}
      </table>
    </div>
  );
}

/** OSM-råvärdet på svenska, för lådor där vardagarna skiljer sig åt ("Mo,We,Fr 09:00" -> "mån, ons, fre 09:00"). */
export function raSv(ra: string): string {
  const d: Record<string, string> = { Mo: "mån", Tu: "tis", We: "ons", Th: "tor", Fr: "fre", Sa: "lör", Su: "sön", PH: "helgdag" };
  return ra.replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su|PH)\b/g, (m) => d[m]).replace(/\boff\b/gi, "ingen").replace(/;\s*/g, "; ").replace(/,(?=\S)/g, ", ");
}

export const ladNamn = (b: Brevlada) => b.adress ?? b.plats ?? "Låda utan känd adress";
/** Hela det synliga namnet (adress + platsbeskrivning). Unikt inom en kommun. */
export const heltNamn = (b: Brevlada) => [b.adress, b.plats].filter(Boolean).join(", ") || "Låda utan känd adress";

/** Tabell över lådor. Används på kommun-, läns- och sen-tömningssidor. */
export function LadTabell({ lador, rubrik, visaOrt, visaKommun, rapport }: { lador: Brevlada[]; rubrik: string; visaOrt?: boolean; visaKommun?: (b: Brevlada) => { namn: string; href: string } | null; rapport?: boolean }) {
  return (
    <Ram rubrik={rubrik}>
      <thead>
        <tr>
          <th scope="col">Var</th>
          <th scope="col">Mån–fre</th>
        </tr>
      </thead>
      <tbody>
        {lador.map((b) => {
          const vk = visaKommun?.(b);
          const varierar = !b.tomning.vardag && b.tomningRa;
          return (
            <tr key={b.id} data-lat={b.lat} data-lon={b.lon}>
              <td>
                <span className="font-medium">{ladNamn(b)}</span>
                {b.adress && b.plats && <span className="text-muted-foreground">, {b.plats}</span>}
                {(visaOrt || vk) && (b.ort || vk) && (
                  <span className="text-muted-foreground">
                    {" "}· {b.ort}{vk && <>{b.ort ? ", " : ""}<a className="underline underline-offset-2" href={vk.href}>{vk.namn}</a></>}
                  </span>
                )}
                <span className="mt-1 block text-xs text-muted-foreground">
                  {b.kontrollerad ? <>Skylten avläst {datumSv(b.kontrollerad)} · </> : null}
                  <a className="inline-block py-1 underline underline-offset-2" href={geoLank(b.lat, b.lon)} data-karta="">Visa på kartan</a>
                  {" "}· <a className="inline-block py-1 underline underline-offset-2" href={`https://www.openstreetmap.org/directions?to=${b.lat}%2C${b.lon}`} rel="noopener nofollow" target="_blank">Hitta hit</a>
                  
                </span>
              </td>
              <td className="whitespace-nowrap tabular-nums">
                {b.tomning.vardag ? <>{tidText(b.tomning.vardag)}{b.varannan && <span className="block text-xs text-muted-foreground">{dagarText(b.varannan).toLowerCase()}</span>}</> : varierar ? <span className="whitespace-normal text-sm">{raSv(b.tomningRa!)}</span> : <span className="text-muted-foreground">saknas</span>}
              </td>
            </tr>
          );
        })}
      </tbody>
    </Ram>
  );
}

/** Topplista "töms senast" som kompakt lista. */
export function SenastLista({ lador, kommunLank }: { lador: Brevlada[]; kommunLank?: (b: Brevlada) => { namn: string; href: string } | null }) {
  return (
    <ol data-lista="platser" className="mt-3 divide-y divide-border rounded-lg border border-border bg-card">
      {lador.map((b, i) => {
        const k = kommunLank?.(b);
        return (
          <li key={b.id} data-lat={b.lat} data-lon={b.lon} className="flex items-baseline gap-3 px-4 py-3">
            <span className="w-6 shrink-0 text-sm text-muted-foreground">{i + 1}.</span>
            <span className="min-w-0 flex-1">
              <span className="font-medium">{heltNamn(b)}</span>
              {b.ort && <span className="text-muted-foreground"> · {b.ort}</span>}
              {k && <> · <a className="underline underline-offset-2" href={k.href}>{k.namn}</a></>}
            </span>
            <span className="shrink-0 font-bold tabular-nums">{sistaTid(b.tomning.vardag)}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** Stapeldiagram i ren HTML/CSS (ingen JS). */
export function Staplar({ rader, rubrik }: { rader: { etikett: string; antal: number }[]; rubrik: string }) {
  const max = Math.max(1, ...rader.map((r) => r.antal));
  const summa = rader.reduce((s, r) => s + r.antal, 0);
  return (
    <figure className="mt-4 rounded-lg border border-border bg-card p-4">
      <figcaption className="text-sm font-semibold">{rubrik}</figcaption>
      <ul className="mt-3 space-y-1.5">
        {rader.map((r) => (
          <li key={r.etikett} className="grid grid-cols-[4.5rem_1fr_5.5rem] items-center gap-2 text-sm">
            <span className="tabular-nums">{r.etikett}</span>
            <span className="h-4 rounded bg-secondary/40" aria-hidden="true">
              <span className="block h-4 rounded bg-accent" style={{ width: `${(100 * r.antal) / max}%` }} />
            </span>
            <span className="text-right tabular-nums">{tal(r.antal)} ({procent(r.antal, summa)} %)</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

export function Attribution({ datum }: { datum: string }) {
  return (
    <p data-mall="gemensam" className="mt-6 text-sm text-muted-foreground">
      Källa: PostNords brevlådelista, dataläge {datumSv(datum)}. En tid kan ha ändrats sedan dess, så skylten på luckan går före. Kartor, listor, siffror och nedräkningen räknas fram automatiskt ur listan. Lokala uppgifter anges med källa och datum.
    </p>
  );
}

/** Källhänvisning i löptexten: (<a>Utgivare</a>) */
export function Kl({ k, children }: { k: Kalla; children?: ReactNode }) {
  return <a href={k.url} rel="noopener">{children ?? k.utgivare}</a>;
}

export function Kallor({ lista }: { lista: Kalla[] }) {
  return (
    <section aria-labelledby="kallor" className="prosa text-sm">
      <h2 id="kallor">Källor och datum</h2>
      <ol>
        {lista.map((k) => (
          <li key={k.url}>
            {k.utgivare}: <a href={k.url} rel="noopener">{k.namn}</a> ({k.datum.charAt(0).toLowerCase() + k.datum.slice(1)})
          </li>
        ))}
      </ol>
    </section>
  );
}

export const OSM_KALLA = BK.osm;

/** Länkar vidare inom sektionen. */
export function MerOmBrevlador({ utan = [] as string[] }) {
  const l = [
    { href: "/brevlada", namn: "Alla län och kommuner" },
    { href: "/brevlada/nara-mig", namn: "Brevlåda nära mig" },
    { href: "/brevlada/tomningstider", namn: "Så läser du tömningstiden" },
    { href: "/brevlada/sen-tomning", namn: "Lådor som töms från kl. 16" },
    { href: "/brevlada/gul-eller-bla", namn: "Gul eller blå låda – skillnaden" },
    { href: "/guider/brevlada-borttagen", namn: "När en brevlåda har tagits bort" },
    { href: "/postombud", namn: "Postombud på kartan" },
  ].filter((x) => !utan.includes(x.href));
  return (
    <section data-mall="gemensam" aria-labelledby="mer" className="prosa">
      <h2 id="mer">Hitta vidare</h2>
      <ul>{l.map((x) => <li key={x.href}><a href={x.href}>{x.namn}</a></li>)}</ul>
    </section>
  );
}
