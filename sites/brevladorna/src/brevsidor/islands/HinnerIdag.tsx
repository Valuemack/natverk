// "Hinner du posta i dag?" på kommunsidorna för brevlådor. Räknar i webbläsaren, efter klockan i Sverige, vilka
// av kommunens lådor med känd tid som töms senare i dag, och annars när nästa tömning är. Helgdagar, söndagar och
// aftnar hanteras av nastaTomning/tiderForDatum i components/brevlada/tid.ts.
// Servern renderar bara en neutral rad (klockan är okänd där), så inget skiljer sig vid hydreringen.
import { useEffect, useState } from "react";
import { minuter, nastaTomning, nuISverige, tiderForDatum, type Varannan } from "../components/brevlada/tid";

/** [namn, ort, vardagstid, lördagstid, varannan] för lådor med minst en känd tid. */
type Lada = [string, string, string | null, string | null, Varannan?];

type Resultat =
  | { typ: "idag"; klocka: string; antal: number; lista: { namn: string; ort: string; tid: string }[] }
  | { typ: "senare"; klocka: string; text: string; namn: string; ort: string };

const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

function rakna(lador: Lada[]): Resultat | null {
  const nu = nuISverige();
  const klocka = hhmm(nu.min);
  const kvar = lador
    .map(([namn, ort, v, l, va]) => ({ namn, ort, tid: tiderForDatum(nu.iso, v, l, va).tider.filter((t) => minuter(t) > nu.min).pop() }))
    .filter((x): x is { namn: string; ort: string; tid: string } => !!x.tid)
    .sort((a, b) => b.tid.localeCompare(a.tid));
  if (kvar.length) return { typ: "idag", klocka, antal: kvar.length, lista: kvar.slice(0, 5) };
  // Ingen fler tömning i dag: den låda som töms först härnäst (samma dag för alla, tidigast tid den dagen).
  let bast: { text: string; namn: string; ort: string; nyckel: string } | null = null;
  for (const [namn, ort, v, l, va] of lador) {
    const s = nastaTomning(v, l, nu, va);
    if (s.typ !== "senare") continue;
    const m = s.text.match(/nästa tömning (.+) kl\. (\d\d:\d\d)/);
    if (!m) continue;
    // Jämför på antal dagar fram och klockslag; nastaTomning letar dag för dag, så samma text betyder samma dag.
    let dagar = 0;
    for (let i = 1; i <= 14; i++) {
      const iso = new Date(Date.parse(nu.iso + "T12:00:00Z") + i * 864e5).toISOString().slice(0, 10);
      if (tiderForDatum(iso, v, l, va).tider.length) { dagar = i; break; }
    }
    const nyckel = `${String(dagar).padStart(2, "0")}${m[2]}`;
    const text = s.text.slice(s.text.indexOf("nästa tömning"));
    if (!bast || nyckel < bast.nyckel) bast = { text: text.charAt(0).toUpperCase() + text.slice(1), namn, ort, nyckel };
  }
  return bast ? { typ: "senare", klocka, text: bast.text, namn: bast.namn, ort: bast.ort } : null;
}

export default function HinnerIdag({ lador, plats, senHref }: { lador: Lada[]; plats: string; senHref?: string }) {
  const [r, setR] = useState<Resultat | null | undefined>(undefined);
  useEffect(() => {
    const uppdatera = () => setR(rakna(lador));
    uppdatera();
    const t = window.setInterval(uppdatera, 60_000);
    return () => window.clearInterval(t);
  }, [lador]);

  return (
    <section data-mall="gemensam" aria-labelledby="hinner-rubrik" className="mt-6 rounded-xl border border-border bg-card p-5">
      <h2 id="hinner-rubrik" className="mt-0! text-lg">Hinner du posta i dag?</h2>
      <div aria-live="polite" className="mt-2">
        {r === undefined && <p className="text-muted-foreground">Svaret räknas fram efter svensk tid när sidan har laddats klart.</p>}
        {r === null && <p className="text-muted-foreground">Lådorna i {plats} saknar kända tider, så nästa tömning går inte att räkna fram.</p>}
        {r?.typ === "idag" && (
          <>
            <p>
              Kl. {r.klocka}: {r.antal === 1 ? "en låda" : `${r.antal} lådor`} i {plats} har tömning kvar i dag. {r.antal === 1 ? "Den här:" : r.antal > 5 ? "De fem som töms sist:" : "Sist töms:"}
            </p>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              {r.lista.map((x, i) => <li key={i}><strong className="tabular-nums">{x.tid}</strong> – {x.namn}{x.ort ? `, ${x.ort}` : ""}</li>)}
            </ol>
          </>
        )}
        {r?.typ === "senare" && (
          <p>
            Kl. {r.klocka}: alla kända tömningar i {plats} är gjorda för i dag. {r.text}, {r.namn}{r.ort ? ` i ${r.ort}` : ""}.
            {senHref ? <> <a className="underline underline-offset-2" href={senHref}>Lådorna som töms sent</a> står längre ner.</> : null}
          </p>
        )}
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        Uträkningen utgår från tiderna i PostNords lista. Söndagar och helgdagar räknas utan tömning, och på aftnar kan tiden avvika. Lådor som töms varannan vardag eller två fasta dagar räknas bara på sina dagar. Det som står på skylten gäller.
      </p>
    </section>
  );
}
