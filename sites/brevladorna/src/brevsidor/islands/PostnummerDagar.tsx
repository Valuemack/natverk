// "Så töms lådorna i ditt postnummer" på /nar-kommer-posten. Hämtar /data/postnummer.json (skrivs av scripts/bygg.mjs)
// först när någon söker. Värde per postnummer: [kommun, href | null, lådor, varje vardag, varannan vardag, två fasta dagar].
// Visar bara lådornas tömning, aldrig utdelningsdagar (de kommer bara från PostNord).
import { useId, useState, type FormEvent } from "react";

type Rad = [string, string | null, number, number, number, number];
let cache: Promise<Record<string, Rad>> | null = null;
const hamta = () => (cache ??= fetch("/data/postnummer.json").then((r) => (r.ok ? r.json() : {})).catch(() => ({})));

const tal = (n: number) => n.toLocaleString("sv-SE");

export default function PostnummerDagar() {
  const id = useId();
  const [q, setQ] = useState("");
  const [svar, setSvar] = useState<{ pn: string; rad: Rad | null } | null>(null);
  const [fel, setFel] = useState("");

  const sok = async (e: FormEvent) => {
    e.preventDefault();
    const pn = q.replace(/\D/g, "");
    if (pn.length !== 5) { setFel("Skriv fem siffror, till exempel 113 51."); setSvar(null); return; }
    setFel("");
    const data = await hamta();
    setSvar({ pn, rad: data[pn] ?? null });
  };

  const pnText = (pn: string) => `${pn.slice(0, 3)} ${pn.slice(3)}`;

  return (
    <div className="mt-5 rounded-xl border border-border bg-card p-5">
      <form role="search" onSubmit={sok}>
        <label htmlFor={`${id}-pn`} className="block text-sm font-medium">Ditt postnummer</label>
        <div className="mt-1 flex gap-2">
          <input id={`${id}-pn`} inputMode="numeric" autoComplete="postal-code" maxLength={6} placeholder="t.ex. 113 51"
            className="min-h-11 w-full max-w-48 rounded-lg border border-input bg-background px-3 text-base"
            value={q} onChange={(e) => setQ(e.target.value)} />
          <button type="submit" className="min-h-11 rounded-lg bg-primary px-4 font-semibold text-primary-foreground">Visa</button>
        </div>
      </form>
      {fel && <p className="mt-3 text-sm" role="alert">{fel}</p>}
      {svar && (
        <div className="mt-4" aria-live="polite">
          {svar.rad ? (
            <>
              <p className="font-semibold">
                {pnText(svar.pn)}, {svar.rad[0]}: {tal(svar.rad[2])} {svar.rad[2] === 1 ? "brevlåda" : "brevlådor"}
              </p>
              <ul className="mt-2 list-disc pl-6">
                <li>Töms varje vardag: {tal(svar.rad[3])}</li>
                <li>Töms varannan vardag: {tal(svar.rad[4])}</li>
                {svar.rad[5] > 0 && <li>Töms på två fasta dagar: {tal(svar.rad[5])}</li>}
              </ul>
              <p className="mt-2 text-sm">
                {svar.rad[3] > 0 ? "Här finns en låda som töms varje vardag." : "Ingen låda här töms varje vardag. Ska brevet iväg i dag, leta efter en daglig låda i en större ort i närheten."}
                {svar.rad[1] && <> <a className="underline underline-offset-2" href={svar.rad[1]}>Se lådorna och tiderna i {svar.rad[0]}</a>.</>}
              </p>
            </>
          ) : (
            <p>Vi har ingen brevlåda registrerad med postnummer {pnText(svar.pn)}. Lådor står ofta i ett grannpostnummer, till exempel vid ett torg eller en butik.</p>
          )}
        </div>
      )}
    </div>
  );
}
