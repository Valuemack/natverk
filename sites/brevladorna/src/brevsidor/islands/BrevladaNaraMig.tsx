// Brevlåda nära mig. Hämtar /data/brevlador-min.json först när besökaren trycker på en knapp.
// Rad: [id, lat, lon, adress|plats, ort, kommunSlug, vardag, lordag, tömningsdagar (se tid.ts), daglig 1/0]. "Visa på kartan" visar positionen på sidans karta (islands/Karta.tsx).
import { useEffect, useId, useRef, useState } from "react";
import { avstand, avstandText, nastaTomning, nuISverige, geoLank, tidText, dagarText } from "../components/brevlada/tid";
import BrevladaRapportera from "./BrevladaRapportera";

type Rad = [string, number, number, string | null, string | null, string, string | null, string | null, ("X" | "Y" | null)?];
type Traff = { r: Rad; m: number };
type Punkt = { lat: number; lon: number; text: string };

let dataLofte: Promise<Rad[]> | null = null;
const hamta = () => (dataLofte ??= fetch("/data/brevlador-min.json").then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).catch((e) => { dataLofte = null; throw e; }));


const enkel = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const slugNamn = (s: string) => s.replace(/-/g, " ");

/** Tolkar fritext: ort/kommun, eller "gata [nr][, ort]". Returnerar en mittpunkt eller null. */
function hittaPlats(data: Rad[], q: string): Punkt | null {
  const [forsta, andra] = q.split(",").map((s) => enkel(s));
  if (!forsta) return null;
  const mitt = (rader: Rad[], text: string): Punkt => ({ lat: rader.reduce((s, r) => s + r[1], 0) / rader.length, lon: rader.reduce((s, r) => s + r[2], 0) / rader.length, text });
  // 1. exakt ort eller kommun
  const ort = data.filter((r) => r[4] && enkel(r[4]) === forsta);
  if (ort.length) return mitt(ort, ort[0][4]!);
  const kom = data.filter((r) => enkel(slugNamn(r[5])) === forsta);
  if (kom.length) {
    // kommunens största ort som mittpunkt, så att vi inte hamnar mitt i skogen
    const per = new Map<string, Rad[]>();
    for (const r of kom) if (r[4]) per.set(r[4], [...(per.get(r[4]) ?? []), r]);
    const storst = [...per.values()].sort((a, b) => b.length - a.length)[0] ?? kom;
    return mitt(storst, storst[0][4] ?? q);
  }
  // 2. gatuadress, gärna inom angiven ort
  const gata = forsta.replace(/\s*\d+\s*[a-z]?$/, "");
  const iOrt = (r: Rad) => !andra || (r[4] && enkel(r[4]).startsWith(andra)) || enkel(slugNamn(r[5])).startsWith(andra);
  const adr = data.filter((r) => r[3] && enkel(r[3]).replace(/^vid /, "").startsWith(gata) && iOrt(r));
  if (adr.length) return mitt(adr.slice(0, 5), `${adr[0][3]!.replace(/^vid /, "")}${adr[0][4] ? ", " + adr[0][4] : ""}`);
  // 3. ort som börjar på texten
  const borjar = data.filter((r) => r[4] && enkel(r[4]).startsWith(forsta));
  if (borjar.length) return mitt(borjar.filter((r) => r[4] === borjar[0][4]), borjar[0][4]!);
  return null;
}

function narmast(data: Rad[], p: { lat: number; lon: number }, n = 10): Traff[] {
  const ut: Traff[] = [];
  for (const r of data) {
    // snabb grovsortering: hoppa över lådor långt bort innan vi räknar exakt
    if (Math.abs(r[1] - p.lat) > 1.5 || Math.abs(r[2] - p.lon) > 3) continue;
    ut.push({ r, m: avstand(p.lat, p.lon, r[1], r[2]) });
  }
  if (ut.length < n) for (const r of data) if (!ut.some((t) => t.r === r)) ut.push({ r, m: avstand(p.lat, p.lon, r[1], r[2]) });
  return ut.sort((a, b) => a.m - b.m).slice(0, n);
}


/** utan: kommuner utan egen sida (slug -> länsslug); deras lådor visas på länssidan. */
export default function BrevladaNaraMig({ utan = {} }: { utan?: Record<string, string> }) {
  const [lage, setLage] = useState<"start" | "laddar" | "klar" | "fel">("start");
  const [meddelande, setMeddelande] = useState("");
  const [punkt, setPunkt] = useState<Punkt | null>(null);
  const [traffar, setTraffar] = useState<Traff[]>([]);
  const [q, setQ] = useState("");
  const [rapport, setRapport] = useState<string | null>(null);
  const [, setTick] = useState(0);
  const id = useId();
  const resultat = useRef<HTMLDivElement>(null);

  // Nedräkningen uppdateras varje halvminut.
  useEffect(() => {
    if (lage !== "klar") return;
    const t = setInterval(() => setTick((x) => x + 1), 30000);
    return () => clearInterval(t);
  }, [lage]);

  const visa = async (p: Punkt) => {
    const data = await hamta();
    setPunkt(p);
    setTraffar(narmast(data, p));
    setLage("klar");
    requestAnimationFrame(() => resultat.current?.focus());
  };

  const position = () => {
    if (!("geolocation" in navigator)) { setLage("fel"); setMeddelande("Webbläsaren saknar stöd för position. Sök på en gata eller ort i stället."); return; }
    setLage("laddar"); setMeddelande("Letar efter din position …");
    hamta().catch(() => {}); // börja ladda datan samtidigt
    navigator.geolocation.getCurrentPosition(
      (pos) => visa({ lat: pos.coords.latitude, lon: pos.coords.longitude, text: "din position" }).catch(() => { setLage("fel"); setMeddelande("Lådorna gick inte att hämta. Prova en gång till."); }),
      (e) => { setLage("fel"); setMeddelande(e.code === 1 ? "Positionen är blockerad i webbläsaren. Sök på en gata eller ort i stället." : "Det gick inte att få fram din position. Sök på en gata eller ort i stället."); },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  };

  const sok = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!q.trim()) return;
    setLage("laddar"); setMeddelande("Letar …");
    try {
      const data = await hamta();
      const p = hittaPlats(data, q);
      if (!p) { setLage("fel"); setMeddelande(`Ingen gata eller ort på kartan matchar "${q}". Skriv bara orten eller kommunen, som "Lund".`); return; }
      await visa(p);
    } catch {
      setLage("fel"); setMeddelande("Lådorna gick inte att hämta. Prova en gång till.");
    }
  };

  const nu = nuISverige();
  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
      <button type="button" onClick={position} className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-accent px-5 text-lg font-semibold text-accent-foreground hover:opacity-90 sm:w-auto">
        Visa närmaste brevlådor
      </button>
      <form onSubmit={sok} className="mt-4">
        <label htmlFor={`${id}-q`} className="block text-sm font-medium">Eller sök på gata eller ort</label>
        <div className="mt-1 flex gap-2">
          <input id={`${id}-q`} type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="t.ex. Drottninggatan, Örebro" autoComplete="street-address"
            className="min-h-11 w-full rounded-lg border border-input bg-card px-3 text-base" />
          <button type="submit" className="min-h-11 shrink-0 rounded-lg bg-primary px-4 font-semibold text-primary-foreground hover:opacity-90">Hitta</button>
        </div>
      </form>

      <div aria-live="polite">
        {(lage === "laddar" || lage === "fel") && <p className={`mt-4 ${lage === "fel" ? "text-red-800" : "text-muted-foreground"}`}>{meddelande}</p>}
      </div>

      {lage === "klar" && punkt && (
        <div ref={resultat} tabIndex={-1} className="mt-5 outline-none">
          <h2 className="mt-0! text-xl">{traffar.length} brevlådor närmast {punkt.text}</h2>
          <p className="mt-1 text-sm text-muted-foreground">Avståndet gäller fågelvägen. Tiden kommer från PostNords lista, och nedräkningen följer svensk tid.</p>
          <button type="button" onClick={() => window.dispatchEvent(new CustomEvent("pa:karta", { detail: { lat: punkt.lat, lon: punkt.lon } }))} className="mt-3 inline-flex min-h-11 items-center rounded-lg border border-border bg-card px-4 font-semibold hover:bg-secondary">
            Visa på kartan
          </button>
          <ol className="mt-4 divide-y divide-border">
            {traffar.map(({ r, m }, i) => {
              const st = nastaTomning(r[6], r[7], nu, r[8]);
              const farg = st.typ === "snart" ? "text-green-800" : st.typ === "idag" ? "text-foreground" : "text-muted-foreground";
              return (
                <li key={r[0]} className="py-3" data-lat={r[1]} data-lon={r[2]}>
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="font-semibold">{i + 1}. {r[3] ?? "Låda utan gatuadress"}{r[4] && <span className="font-normal text-muted-foreground">, {r[4]}</span>}</p>
                    <span className="shrink-0 tabular-nums text-muted-foreground">{avstandText(m)}</span>
                  </div>
                  <p className={`mt-1 font-medium ${farg}`}>{st.text}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{dagarText(r[8])} {tidText(r[6])}</p>
                  <p className="mt-1 flex flex-wrap gap-x-4 text-sm">
                    <a className="inline-block py-2 underline underline-offset-2" href={geoLank(r[1], r[2])} data-karta="">Karta</a>
                    <a className="inline-block py-2 underline underline-offset-2" href={utan[r[5]] ? `/lan/${utan[r[5]]}#kommun-${r[5]}` : `/${r[5]}`}>Kommunens alla lådor</a>
                    <button type="button" className="inline-block py-2 underline underline-offset-2" onClick={() => setRapport(rapport === r[0] ? null : r[0])} aria-expanded={rapport === r[0]}>
                      Rätta i kartan
                    </button>
                  </p>
                  {rapport === r[0] && <BrevladaRapportera id={r[0]} kommun={slugNamn(r[5])} oppen kompakt />}
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </div>
  );
}
