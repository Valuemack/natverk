// Klistrad snabbknapp (SEO-plan avsnitt 4): "Närmaste brevlåda och tömningstid".
// Mobil och surfplatta: en smal list längst ned (högst 56 px + safe area). Från 1280 px: ett litet kort nere till höger.
// - Renderas färdig på servern (fungerar utan JavaScript: huvudknappen är en vanlig länk till /nara-mig).
// - Med JavaScript frågar huvudknappen efter positionen först när den trycks, hämtar /data/brevlador-min.json och
//   visar närmaste låda med avstånd och när den töms. Vägbeskrivningen pekar då dit.
// - lada: en bestämd låda som sidan handlar om (t.ex. kommunens sist tömda). Då visas vägbeskrivning och
//   "Töms 15:00 i dag" direkt; statusen räknas om i webbläsaren efter svensk tid.
// - Kan stängas med ×. Valet sparas i sessionStorage (inga kakor). position: fixed + padding-bottom på body
//   (stil.css) gör att inget i sidan flyttar sig.
import { useEffect, useState } from "react";
import { avstand, avstandText, nuISverige, tiderForDatum, minuter, sistaTid, type Varannan } from "../components/brevlada/tid";
import { plusDagar, dagText } from "../components/postutdelning/helgdagar";

/** [lat, lon, namn, vardag, lördag, tömningsdagar] */
export type CtaLada = [number, number, string, string | null, string | null, Varannan?];
type Rad = [string, number, number, string | null, string | null, string, string | null, string | null, Varannan?];

const NYCKEL = "bl-cta-stangd";
let dataLofte: Promise<Rad[]> | null = null;
const hamta = () => (dataLofte ??= fetch("/data/brevlador-min.json").then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).catch((e) => { dataLofte = null; throw e; }));

/** Vägbeskrivning till en koordinat (öppnar kartappen på mobilen). */
export const vagLank = (lat: number, lon: number) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`;

/** Kort status för en låda: "töms 15:00 i dag", "töms i morgon 09:00", "töms måndag 09:00" eller null om tiden är okänd. */
export function kortStatus(vardag: string | null, lordag: string | null, varannan?: Varannan, nu = nuISverige()): string | null {
  if (!vardag && !lordag) return null;
  if (varannan === "U") return vardag ? `kl. ${sistaTid(vardag)} på utdelningsdagar` : null;
  const idag = tiderForDatum(nu.iso, vardag, lordag, varannan);
  const senare = idag.tider.find((t) => minuter(t) > nu.min);
  if (senare) return `töms ${senare} i dag`;
  for (let i = 1; i <= 14; i++) {
    const d = plusDagar(nu.iso, i);
    const info = tiderForDatum(d, vardag, lordag, varannan);
    if (info.osaker && !info.tider.length) continue;
    if (!info.tider.length) continue;
    return `töms ${i === 1 ? "i morgon" : dagText(d).split(" ")[0]} ${info.tider[0]}`;
  }
  return null;
}

const versal = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default function StickyCta({ lada, status }: { lada?: CtaLada | null; status?: string | null }) {
  const [dold, setDold] = useState(false);
  const [lage, setLage] = useState<"start" | "laddar" | "klar" | "fel">("start");
  const [text, setText] = useState<string | null>(status ?? null);
  const [mal, setMal] = useState<{ lat: number; lon: number } | null>(lada ? { lat: lada[0], lon: lada[1] } : null);

  useEffect(() => {
    try { if (sessionStorage.getItem(NYCKEL) === "1") setDold(true); } catch { /* privat läge */ }
    if (lada) {
      const st = kortStatus(lada[3], lada[4], lada[5]);
      // Tiden först, så att den syns även när raden kortas på en smal skärm.
      if (st) setText(`${versal(st)} · ${lada[2]}`);
    }
  }, []);

  const stang = () => {
    setDold(true);
    try { sessionStorage.setItem(NYCKEL, "1"); } catch { /* privat läge */ }
  };

  const narmast = (e: React.MouseEvent<HTMLAnchorElement>) => {
    // Efter ett svar (eller ett fel) leder knappen vidare till hela listan på /nara-mig.
    if (lage === "klar" || lage === "fel" || !("geolocation" in navigator)) return;
    e.preventDefault();
    if (lage === "laddar") return;
    setLage("laddar");
    setText("Letar efter din position …");
    hamta().catch(() => {});
    navigator.geolocation.getCurrentPosition(
      async (p) => {
        try {
          const data = await hamta();
          const { latitude: la, longitude: lo } = p.coords;
          let bast: Rad | null = null, bm = Infinity;
          for (const r of data) {
            if (Math.abs(r[1] - la) > 1 || Math.abs(r[2] - lo) > 2) continue;
            const m = avstand(la, lo, r[1], r[2]);
            if (m < bm) { bm = m; bast = r; }
          }
          if (!bast) { setLage("fel"); setText("Ingen låda i närheten – tryck för listan"); return; }
          const st = kortStatus(bast[6], bast[7], bast[8]);
          setMal({ lat: bast[1], lon: bast[2] });
          setText(`${st ? versal(st) : "Tid okänd, se skylten"} · ${bast[3] ?? "Låda utan gatuadress"}, ${avstandText(bm)}`);
          setLage("klar");
        } catch {
          setLage("fel"); setText("Lådorna gick inte att hämta – tryck för listan");
        }
      },
      (err) => { setLage("fel"); setText(err.code === 1 ? "Positionen är blockerad – tryck för att söka på gata" : "Ingen position – tryck för att söka på gata"); },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  };

  return (
    <aside id="sticky-cta" data-mall="gemensam" className="bl-cta" aria-label="Närmaste brevlåda" hidden={dold}>
      <a className="bl-cta-huvud" href="/#hitta" onClick={narmast} aria-busy={lage === "laddar"}>
        <div className="bl-cta-rubrik">{lage === "klar" ? "Hela listan med närmaste lådor" : "Närmaste brevlåda och tömningstid"}</div>
        {text && <div className="bl-cta-status" aria-live="polite">{versal(text)}</div>}
      </a>
      {mal && (
        <a className="bl-cta-sek" href={vagLank(mal.lat, mal.lon)} rel="nofollow noopener" target="_blank">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M21.7 11.3l-9-9a1 1 0 0 0-1.4 0l-9 9a1 1 0 0 0 0 1.4l9 9a1 1 0 0 0 1.4 0l9-9a1 1 0 0 0 0-1.4zM14 14.5V12h-4v3H8v-4a1 1 0 0 1 1-1h5V7.5l3.5 3.5-3.5 3.5z" /></svg>
          <span className="bl-cta-sektext">Vägbeskrivning</span>
        </a>
      )}
      <button type="button" className="bl-cta-stang" onClick={stang} aria-label="Stäng snabbknappen">
        <span aria-hidden="true">×</span>
      </button>
    </aside>
  );
}
