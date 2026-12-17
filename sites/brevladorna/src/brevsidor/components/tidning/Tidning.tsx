// Tidningsdelarna på brevladorna.se (ombyggnaden 2026-12-17): rubrikyta med ingress och byline, nyckeltalskort,
// tömningstiderna som bild, jämförelser och löptexten. Sidorna sätter ihop delarna i olika ordning per sidtyp, så att en
// kommunsida, en länssida och en ombudssida inte har samma skelett. All text i korten är korta etiketter och siffror ur
// nyckeltal.ts; löptexten kommer från texter.ts och är skriven för sidan.
import type { ReactNode } from "react";
import { ANSVARIG } from "../../lib/seo";
import { datumSv, medKallLank } from "../brevlada/ui";
import { textFor, type Text } from "./texter";
import { dec1, helTal, pctTal, type Halvtimme, type Matt } from "./nyckeltal";

/** Dagen då siffrorna senast kontrollerades mot källorna (ombyggnaden). */
export const KONTROLLERAD = "2026-12-17";

/** Markdown-länkar [text](/väg) i löptexten -> <a>. Allt annat är ren text. */
function medLankar(t: string): ReactNode[] {
  const ut: ReactNode[] = [];
  let i = 0;
  for (const m of t.matchAll(/\[([^\]]+)\]\((\/[^)\s]*)\)/g)) {
    if (m.index! > i) ut.push(t.slice(i, m.index));
    ut.push(<a key={m.index} href={m[2]}>{m[1]}</a>);
    i = m.index! + m[0].length;
  }
  if (i < t.length) ut.push(t.slice(i));
  return ut;
}

/** Ingress och byline direkt under svarsrutan. */
export function Ingress({ text, kalla }: { text: Text | null; kalla: string }) {
  return (
    <div className="bl-rubrikyta">
      {text?.ingress && <p className="bl-ingress">{medLankar(text.ingress)}</p>}
      <div className="bl-byline">
        <span className="bl-avatar" aria-hidden="true">C</span>
        <div>Av <a href="/om#christofer">{ANSVARIG} från brevladorna.se</a></div>
        <div>Kontrollerat <time dateTime={KONTROLLERAD}>{datumSv(KONTROLLERAD)}</time></div>
        <div>{kalla}</div>
      </div>
    </div>
  );
}

/** Löptexten: rubrik och stycken. Första stycket får anfang. */
export function Artikel({ text, id = "reportage", children }: { text: Text | null; id?: string; children?: ReactNode }) {
  if (!text?.stycken.length) return null;
  return (
    <article className="bl-artikel" aria-labelledby={`${id}-0`}>
      {text.stycken.map((s, i) => (
        <section key={i} aria-labelledby={`${id}-${i}`}>
          <h2 id={`${id}-${i}`}>{s.rubrik ?? ""}</h2>
          <p>{medLankar(s.text)}</p>
          {i === 0 && children}
        </section>
      ))}
    </article>
  );
}
export { textFor };

/** En mätare från 0 till max med en markering för jämförelsevärdet. */
function Matare({ v, ref, max }: { v: number; ref: number; max: number }) {
  const w = Math.min(100, (100 * v) / (max || 1)), r = Math.min(100, (100 * ref) / (max || 1));
  return <span className="bl-matare" aria-hidden="true"><i style={{ width: `${w}%` }} /><b style={{ left: `${r}%` }} /></span>;
}

export type Kort = { stort: string; vad: string; v: number; ref: number; jmf: string; plats?: string; gul?: boolean };
/** Fyra nyckeltalskort: värdet, vad det mäter, en mätare mot riket och en kort jämförelserad. */
export function Nyckelkort({ kort, rubrik }: { kort: Kort[]; rubrik: string }) {
  return (
    <section className="bl-kortyta" aria-label={rubrik}>
      <dl className="bl-kortrutnat">
        {kort.map((k) => (
          <div key={k.vad} className={`bl-kort${k.gul ? " bl-kort-gul" : ""}`}>
            <dt className="bl-kort-vad">{k.vad}</dt>
            <dd className="bl-kort-stort">{k.stort}</dd>
            <dd><Matare v={k.v} ref={k.ref} max={Math.max(k.v, k.ref) * 1.25} /></dd>
            <dd className="bl-kort-jmf">{k.jmf}</dd>
            {k.plats && <dd className="bl-kort-jmf">{k.plats}</dd>}
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Standardkorten för en kommun eller ett län, mätt mot riket. */
export function mattKort(m: Matt, R: Matt, platsInv?: string): Kort[] {
  return [
    { stort: dec1(m.perInv), vad: "lådor per 10 000 invånare", v: m.perInv, ref: R.perInv, jmf: `riket ${dec1(R.perInv)}`, plats: platsInv },
    { stort: dec1(m.perYta), vad: "lådor per 100 km² land", v: m.perYta, ref: R.perYta, jmf: `riket ${dec1(R.perYta)}` },
    { stort: pctTal(m.andelDaglig), vad: "töms varje vardag", v: m.andelDaglig, ref: R.andelDaglig, jmf: `riket ${pctTal(R.andelDaglig)} · ${helTal(m.dagliga)} lådor` },
    { stort: pctTal(m.andelSen), vad: "töms kl. 16 eller senare", v: m.andelSen, ref: R.andelSen, jmf: `riket ${pctTal(R.andelSen)} · ${helTal(m.sena)} lådor`, gul: true },
  ];
}

/**
 * Tömningstiderna som bild: en stapel per halvtimme mellan 07 och 20, mörk för lådor som töms varje vardag och gul för
 * övriga. Linjen vid 16 visar gränsen för sen tömning. Ren SVG, inga skript.
 */
export function Tidsbild({ rader, rubrik, id = "tidsbild" }: { rader: Halvtimme[]; rubrik: string; id?: string }) {
  if (rader.length < 2) return null;
  const forst = Math.min(7, ...rader.map((r) => Number(r.fran.slice(0, 2))));
  const sist = Math.max(19, ...rader.map((r) => Number(r.fran.slice(0, 2)))) + 1;
  const steg = (sist - forst) * 2;
  const W = 640, H = 200, V = 34, U = 30, T = 14;
  const bw = (W - V - 8) / steg;
  const max = Math.max(1, ...rader.map((r) => r.dagliga + r.ovriga));
  const y = (n: number) => ((H - U - T) * n) / max;
  const x = (fran: string) => V + ((Number(fran.slice(0, 2)) - forst) * 2 + (fran.slice(3) === "30" ? 1 : 0)) * bw;
  const x16 = V + (16 - forst) * 2 * bw;
  const summa = rader.reduce((s, r) => s + r.dagliga + r.ovriga, 0);
  const topp = [...rader].sort((a, b) => b.dagliga + b.ovriga - (a.dagliga + a.ovriga))[0];
  const sena = rader.filter((r) => r.fran >= "16:00").reduce((s, r) => s + r.dagliga + r.ovriga, 0);
  return (
    <figure className="bl-tidsbild" aria-labelledby={id}>
      <figcaption id={id}><p className="bl-fig-rubrik"><strong>{rubrik}</strong></p></figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${helTal(summa)} lådor efter sista tömning på vardagar, flest kl. ${topp.fran}, ${helTal(sena)} från kl. 16`}>
        <rect x={x16} y={T - 6} width={W - 8 - x16} height={H - U - T + 6} className="bl-tb-kvall" />
        {[0, 0.5, 1].map((f) => <line key={f} x1={V} x2={W - 8} y1={H - U - (H - U - T) * f} y2={H - U - (H - U - T) * f} className="bl-tb-rutnat" />)}
        <text x={V - 6} y={T + 4} textAnchor="end" className="bl-tb-txt">{helTal(max)}</text>
        <text x={V - 6} y={H - U + 4} textAnchor="end" className="bl-tb-txt">0</text>
        {rader.map((r) => {
          const hd = y(r.dagliga), ho = y(r.ovriga);
          return (
            <g key={r.fran}>
              <rect x={x(r.fran) + 1} y={H - U - hd} width={Math.max(1, bw - 2)} height={hd} className="bl-tb-daglig" />
              <rect x={x(r.fran) + 1} y={H - U - hd - ho} width={Math.max(1, bw - 2)} height={ho} className="bl-tb-ovrig" />
            </g>
          );
        })}
        <line x1={x16} x2={x16} y1={T - 6} y2={H - U} className="bl-tb-16" />
        {Array.from({ length: sist - forst + 1 }, (_, i) => forst + i).filter((h) => h % 2 === 1 || h === 16).map((h) => (
          <text key={h} x={V + (h - forst) * 2 * bw} y={H - 10} textAnchor="middle" className="bl-tb-txt">{String(h).padStart(2, "0")}</text>
        ))}
      </svg>
      <ul className="bl-tb-forklaring"><li className="bl-tb-d">varje vardag</li><li className="bl-tb-o">utdelningsdagar</li><li className="bl-tb-k">från kl. 16</li></ul>
    </figure>
  );
}

export type Stapel = { namn: string; v: number; text: string; har?: boolean; href?: string };
/** Liggande staplar för en jämförelse (kommunen mot länet och riket, eller länets kommuner). */
export function Jamfor({ rubrik, rader, id, fot }: { rubrik: string; rader: Stapel[]; id: string; fot?: string }) {
  const max = Math.max(1e-9, ...rader.map((r) => r.v));
  return (
    <figure className="bl-jamfor" aria-labelledby={id}>
      <figcaption id={id}><p className="bl-fig-rubrik"><strong>{rubrik}</strong></p></figcaption>
      <ol>
        {rader.map((r) => (
          <li key={r.namn} className={r.har ? "bl-har" : undefined}>
            <span className="bl-jf-namn">{r.href ? <a href={r.href}>{r.namn}</a> : r.namn}</span>
            <span className="bl-jf-stapel" aria-hidden="true"><i style={{ width: `${(100 * r.v) / max}%` }} /></span>
            <span className="bl-jf-tal">{r.text}</span>
          </li>
        ))}
      </ol>
      {fot && <p className="bl-jf-fot">{fot}</p>}
    </figure>
  );
}

/**
 * Avsändarrutan sist på sidan: vem som står för sidan, vad den bygger på, när den kontrollerades och hur fel rättas.
 * Korta rader med sidans egna källor; den fullständiga metoden och policyn står en gång, på /om.
 */
export function Avsandare({ kallor, rakning }: { kallor: string[]; rakning?: string | string[] }) {
  const rak = rakning === undefined ? [] : Array.isArray(rakning) ? rakning : [rakning];
  return (
    <aside className="bl-avsandare bl-kallruta" aria-label="Avsändare">
      <span className="bl-avatar bl-avatar-stor" aria-hidden="true">C</span>
      <dl>
        <div><dt>Avsändare</dt><dd><a href="/om#christofer">{ANSVARIG} från brevladorna.se</a></dd></div>
        <div><dt>Underlag</dt><dd>Källor: {medKallLank(kallor.join(" · "))}</dd></div>
        {rak.length > 0 && <div><dt>Räknat</dt>{rak.map((r) => <dd key={r}>{r}</dd>)}</div>}
        <div><dt>Kontrollerat</dt><dd><time dateTime={KONTROLLERAD}>{datumSv(KONTROLLERAD)}</time></dd></div>
        <div><dt>Hittat ett fel?</dt><dd><a href="/om#rattelser">Så rättar vi</a></dd></div>
      </dl>
    </aside>
  );
}
