// Postombud nära mig. Hämtar /data/ombud-min.json först när besökaren trycker på en knapp eller söker.
// Rad: [id, lat, lon, namn, adress, ort, kommunSlug, typ, nätverk, öppettider "mån|tis|…|sön" eller null].
// "Visa på kartan" visar positionen på sidans karta (islands/Karta.tsx).
// Props: s = kommunslugs med egen sida, u = [slug, länSlug][] för kommuner som är avsnitt på länssidan.
import { useEffect, useId, useRef, useState } from "react";
import { avstand, avstandText, geoLank, NATVERK_NAMN, nuISverige, oppetNu, veckaText, visningsnamn } from "../components/postombud/tid";

type Rad = [string, number, number, string, string | null, string | null, string, string, string, string | null];
type Traff = { r: Rad; m: number };
type Punkt = { lat: number; lon: number; text: string };

let dataLofte: Promise<Rad[]> | null = null;
const hamta = () => (dataLofte ??= fetch("/data/ombud-min.json").then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).catch((e) => { dataLofte = null; throw e; }));


const enkel = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const TYP: Record<string, string> = { postombud: "Ombud", brevlada_ombud: "Ombud", paketbox: "Paketbox", foretagscenter: "Företagscenter", annat: "Övrigt" };
const tiderAv = (r: Rad) => (r[9] ? r[9].split("|") : null);

/** Ort, kommun eller gatuadress (med valfri ort efter komma) -> mittpunkt. */
function hittaPlats(data: Rad[], q: string): Punkt | null {
  const [forsta, andra] = q.split(",").map((s) => enkel(s));
  if (!forsta) return null;
  const mitt = (rader: Rad[], text: string): Punkt => ({ lat: rader.reduce((s, r) => s + r[1], 0) / rader.length, lon: rader.reduce((s, r) => s + r[2], 0) / rader.length, text });
  const ort = data.filter((r) => r[5] && enkel(r[5]) === forsta);
  if (ort.length) return mitt(ort, ort[0][5]!);
  const kom = data.filter((r) => enkel(r[6].replace(/-/g, " ")) === forsta);
  if (kom.length) {
    const per = new Map<string, Rad[]>();
    for (const r of kom) if (r[5]) per.set(r[5], [...(per.get(r[5]) ?? []), r]);
    const storst = [...per.values()].sort((a, b) => b.length - a.length)[0] ?? kom;
    return mitt(storst, storst[0][5] ?? q);
  }
  const gata = forsta.replace(/\s*\d+\s*[a-z]?$/, "");
  const iOrt = (r: Rad) => !andra || (r[5] && enkel(r[5]).startsWith(andra)) || enkel(r[6].replace(/-/g, " ")).startsWith(andra);
  const adr = data.filter((r) => r[4] && enkel(r[4]).startsWith(gata) && iOrt(r));
  if (adr.length) return mitt(adr.slice(0, 3), `${adr[0][4]}${adr[0][5] ? ", " + adr[0][5] : ""}`);
  const borjar = data.filter((r) => r[5] && enkel(r[5]).startsWith(forsta));
  if (borjar.length) return mitt(borjar.filter((r) => r[5] === borjar[0][5]), borjar[0][5]!);
  return null;
}

function narmast(data: Rad[], p: { lat: number; lon: number }, filter: string, n = 10): Traff[] {
  const ok = (r: Rad) => filter === "alla" || (filter === "paketbox" ? r[7] === "paketbox" : filter === "ombud" ? r[7] !== "paketbox" : r[8] === filter);
  return data.filter(ok).map((r) => ({ r, m: avstand(p.lat, p.lon, r[1], r[2]) })).sort((a, b) => a.m - b.m).slice(0, n);
}


export default function OmbudNaraMig({ s = [], u = [] }: { s?: string[]; u?: [string, string][] }) {
  const [lage, setLage] = useState<"start" | "laddar" | "klar" | "fel">("start");
  const [meddelande, setMeddelande] = useState("");
  const [punkt, setPunkt] = useState<Punkt | null>(null);
  const [traffar, setTraffar] = useState<Traff[]>([]);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("alla");
  const [, setTick] = useState(0);
  const id = useId();
  const resultat = useRef<HTMLDivElement>(null);
  const sidor = new Set(s);
  const lanFor = new Map(u);
  const kommunHref = (slug: string) => (sidor.has(slug) ? `/postombud/${slug}` : lanFor.has(slug) ? `/postombud/lan/${lanFor.get(slug)}#kommun-${slug}` : "/postombud");

  useEffect(() => {
    if (lage !== "klar") return;
    const t = setInterval(() => setTick((x) => x + 1), 60000);
    return () => clearInterval(t);
  }, [lage]);

  const visa = async (p: Punkt, f = filter) => {
    const data = await hamta();
    setPunkt(p);
    setTraffar(narmast(data, p, f));
    setLage("klar");
    requestAnimationFrame(() => resultat.current?.focus());
  };

  const position = () => {
    if (!("geolocation" in navigator)) { setLage("fel"); setMeddelande("Den här webbläsaren delar inte position. Sök på ort eller gatuadress i stället."); return; }
    setLage("laddar"); setMeddelande("Letar upp var du är …");
    hamta().catch(() => {});
    navigator.geolocation.getCurrentPosition(
      (pos) => visa({ lat: pos.coords.latitude, lon: pos.coords.longitude, text: "din position" }).catch(() => { setLage("fel"); setMeddelande("Listan över ombud gick inte att ladda. Prova en gång till."); }),
      (e) => { setLage("fel"); setMeddelande(e.code === 1 ? "Positionen är blockerad i webbläsaren. Sök på ort eller gatuadress i stället." : "Det gick inte att avgöra var du är. Sök på ort eller gatuadress i stället."); },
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
      if (!p) { setLage("fel"); setMeddelande(`Ingen ort eller gata på kartan heter "${q}". Skriv ortens eller kommunens namn, till exempel "Umeå".`); return; }
      await visa(p);
    } catch {
      setLage("fel"); setMeddelande("Listan över ombud gick inte att ladda. Prova en gång till.");
    }
  };

  const byttFilter = (f: string) => { setFilter(f); if (punkt) visa(punkt, f).catch(() => {}); };
  const nu = nuISverige();
  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
      <button type="button" onClick={position} className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-accent px-5 text-lg font-semibold text-accent-foreground hover:opacity-90 sm:w-auto">
        Hitta närmaste postombud
      </button>
      <form onSubmit={sok} className="mt-4">
        <label htmlFor={`${id}-q`} className="block text-sm font-medium">Eller sök på ort eller gata</label>
        <div className="mt-1 flex gap-2">
          <input id={`${id}-q`} type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Exempel: Storgatan, Umeå" autoComplete="street-address"
            className="min-h-11 w-full rounded-lg border border-input bg-card px-3 text-base" />
          <button type="submit" className="min-h-11 shrink-0 rounded-lg bg-primary px-4 font-semibold text-primary-foreground hover:opacity-90">Hitta</button>
        </div>
      </form>
      <div className="mt-3">
        <label htmlFor={`${id}-f`} className="block text-sm font-medium">Filtrera</label>
        <select id={`${id}-f`} value={filter} onChange={(e) => byttFilter(e.target.value)} className="mt-1 min-h-11 w-full rounded-lg border border-input bg-card px-3 text-base sm:w-auto">
          <option value="alla">Ombud och paketskåp</option>
          <option value="ombud">Endast ombud i butik och PostNord Inlämning</option>
          <option value="paketbox">Endast paketskåp</option>
          <option value="PostNord">Endast PostNord</option>
          <option value="DHL">Endast DHL</option>
          <option value="Schenker">Endast DSV/Schenker</option>
          <option value="Bring">Endast Bring</option>
          <option value="Instabox">Endast Instabox</option>
          <option value="Budbee">Endast Budbee</option>
        </select>
      </div>

      <div aria-live="polite">
        {(lage === "laddar" || lage === "fel") && <p className={`mt-4 ${lage === "fel" ? "text-red-800" : "text-muted-foreground"}`}>{meddelande}</p>}
      </div>

      {lage === "klar" && punkt && (
        <div ref={resultat} tabIndex={-1} className="mt-5 outline-none">
          <h2 className="mt-0! text-xl">{traffar.length} närmast {punkt.text === "din position" ? "dig" : punkt.text}</h2>
          <p className="mt-1 text-sm text-muted-foreground">Avståndet är fågelvägen. Öppet eller stängt visas i svensk tid, och bara för ställen med inlagda tider.</p>
          {traffar.length > 0 && (
            <button type="button" onClick={() => window.dispatchEvent(new CustomEvent("pa:karta", { detail: { lat: punkt.lat, lon: punkt.lon } }))} className="mt-3 inline-flex min-h-11 items-center rounded-lg border border-border bg-card px-4 font-semibold hover:bg-secondary">
              Markera på kartan
            </button>
          )}
          <ol className="mt-4 divide-y divide-border">
            {traffar.map(({ r, m }, i) => {
              const t = tiderAv(r);
              const st = oppetNu(t, nu);
              const vecka = veckaText(t);
              const farg = st.typ === "oppet" ? "text-green-800" : st.typ === "stangt" ? "text-red-800" : "text-muted-foreground";
              return (
                <li key={r[0]} className="py-3" data-lat={r[1]} data-lon={r[2]}>
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="font-semibold">{i + 1}. {visningsnamn(r[3], r[7], r[8])}</p>
                    <span className="shrink-0 tabular-nums text-muted-foreground">{avstandText(m)}</span>
                  </div>
                  <p className="mt-0.5 text-sm text-muted-foreground">{TYP[r[7]] ?? "Ombud"} · {NATVERK_NAMN[r[8]] ?? r[8]}</p>
                  <p className="mt-1">{r[4] ?? "Ingen gatuadress på kartan"}{r[5] ? `, ${r[5]}` : ""}</p>
                  <p className={`mt-1 font-medium ${farg}`}>{st.text}</p>
                  {vecka && <p className="mt-0.5 text-sm text-muted-foreground">Tider: {vecka}</p>}
                  <p className="mt-1 flex flex-wrap gap-x-4 text-sm">
                    <a className="inline-block py-2 underline underline-offset-2" href={geoLank(r[1], r[2])} data-karta="">Kartapp</a>
                    <a className="inline-block py-2 underline underline-offset-2" href={kommunHref(r[6])}>Fler i samma kommun</a>
                  </p>
                </li>
              );
            })}
          </ol>
          {!traffar.length && <p className="mt-3">Kartan har inget sådant ställe i närheten. Byt filter till "Ombud och paketskåp".</p>}
          <p className="mt-2 text-xs text-muted-foreground">Kartdata © OpenStreetMap-bidragsgivare (ODbL). Alla ombud finns inte med, så aviseringen avgör vart du ska.</p>
        </div>
      )}
    </div>
  );
}
