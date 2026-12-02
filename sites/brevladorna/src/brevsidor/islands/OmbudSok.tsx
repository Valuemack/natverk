// Sök kommun med autocomplete. Props: k = [namn, url, antal][] för 290 kommuner (bara namn, länk och antal).
import { useId, useMemo, useState } from "react";

type K = [string, string, number];
const enkel = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

export default function OmbudSok({ k = [] }: { k?: K[] }) {
  const [q, setQ] = useState("");
  const [aktiv, setAktiv] = useState(0);
  const [oppen, setOppen] = useState(false);
  const id = useId();
  const traffar = useMemo(() => {
    const e = enkel(q);
    if (!e) return [];
    const borjar = k.filter((x) => enkel(x[0]).startsWith(e));
    const inne = k.filter((x) => !enkel(x[0]).startsWith(e) && enkel(x[0]).includes(e));
    return [...borjar, ...inne].slice(0, 8);
  }, [q, k]);
  const ga = (x: K | undefined) => { if (x) location.href = x[1]; };
  const visa = oppen && traffar.length > 0;
  return (
    <form role="search" className="mt-3" onSubmit={(e) => { e.preventDefault(); ga(traffar[aktiv] ?? traffar[0]); }}>
      <label htmlFor={`${id}-q`} className="block text-sm font-medium">Din kommun</label>
      <div className="relative mt-1 flex gap-2">
        <input
          id={`${id}-q`}
          type="text"
          autoComplete="off"
          placeholder="Exempel: Uppsala"
          className="min-h-11 w-full rounded-lg border border-input bg-card px-3 text-base"
          role="combobox"
          aria-expanded={visa}
          aria-controls={`${id}-lista`}
          aria-autocomplete="list"
          aria-activedescendant={visa ? `${id}-${aktiv}` : undefined}
          value={q}
          onChange={(e) => { setQ(e.target.value); setAktiv(0); setOppen(true); }}
          onFocus={() => setOppen(true)}
          onBlur={() => setTimeout(() => setOppen(false), 150)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setAktiv((a) => Math.min(a + 1, traffar.length - 1)); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setAktiv((a) => Math.max(a - 1, 0)); }
            else if (e.key === "Escape") setOppen(false);
          }}
        />
        <button type="submit" className="min-h-11 shrink-0 rounded-xl bg-accent px-4 font-semibold text-accent-foreground hover:opacity-90">Gå</button>
        {visa && (
          <ul id={`${id}-lista`} role="listbox" className="absolute left-0 right-0 top-full z-10 mt-1 max-h-80 overflow-auto rounded-lg border border-border bg-card shadow-lg">
            {traffar.map((x, i) => (
              <li key={x[1]} id={`${id}-${i}`} role="option" aria-selected={i === aktiv}>
                <a href={x[1]} className={`flex min-h-11 items-center justify-between px-3 ${i === aktiv ? "bg-accent/5" : "hover:bg-secondary"}`} onMouseDown={(e) => e.preventDefault()}>
                  <span>{x[0]}</span>
                  <span className="text-sm text-muted-foreground">{x[2]} på kartan</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
      {q && !traffar.length && <p className="mt-2 text-sm text-muted-foreground" role="status">Ingen kommun heter så. Sök på orten under <a className="underline" href="/postombud#nara-mig">närmaste postombud</a> i stället.</p>}
    </form>
  );
}
