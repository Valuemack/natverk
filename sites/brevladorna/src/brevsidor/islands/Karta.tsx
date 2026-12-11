// Interaktiv karta med alla brevlådor eller ombud på sidan. Servern renderar en platshållare med fast höjd
// (ingen layoutförskjutning). MapLibre och punkterna hämtas först när kartan scrollas fram, när besökaren
// trycker på "Visa karta" eller på knappen för närmaste plats. Ligger kartan synlig redan när sidan öppnas
// väntar vi på första scroll eller tryck, så att kartan inte konkurrerar med sidans första laddning.
//
// Andra delar av sidan kan styra kartan:
//   - länkar med data-karta och data-lat/data-lon (eller inuti ett element med data-lat/data-lon) flyger dit
//   - window.dispatchEvent(new CustomEvent("pa:karta", { detail: { lat, lon } })) visar en position (nära mig)
import { useCallback, useEffect, useRef, useState } from "react";
import type { KartPunkt, Kartstyrning } from "../karta/motor";
import { avstand, avstandText, tidText, dagarText } from "../components/brevlada/tid";
import { NATVERK_NAMN, TYP_NAMN, veckaText, visningsnamn } from "../components/postombud/tid";

type Props = {
  src: string;
  format: "karta" | "brevlador-min" | "ombud-min";
  typ: "brevlada" | "ombud";
  antal: number;
  plats?: string;
  /** Egen rubrik i stället för "<plats> på kartan" (antalet läggs till inom parentes). */
  rubrik?: string;
  ram?: number[];
};

type BRad = [string, number, number, string | null, string | null, string, string | null, string | null, ("X" | "Y" | null)?];
type ORad = [string, number, number, string, string | null, string | null, string, string, string, string | null];

function tolka(format: Props["format"], data: unknown[]): KartPunkt[] {
  if (format === "karta") return data as KartPunkt[];
  if (format === "brevlador-min") {
    return (data as BRad[]).map((r) => [r[1], r[2], r[3] ?? "Låda utan känd adress", r[4] ?? "", r[6] ? `${dagarText(r[8])} kl. ${tidText(r[6])}` : "Mån–fre: tid saknas", r[9] ? "Töms varje vardag" : "Töms bara på utdelningsdagar"]);
  }
  return (data as ORad[]).map((r) => {
    const vecka = veckaText(r[9] ? r[9].split("|") : null);
    return [r[1], r[2], visningsnamn(r[3], r[7], r[8]), [r[4], r[5]].filter(Boolean).join(", "), vecka ? `Öppet ${vecka}` : "Öppettider saknas i kartdatan", `${TYP_NAMN[r[7]] ?? "Ombud"} · ${NATVERK_NAMN[r[8]] ?? r[8]}`];
  });
}

const tal = (n: number) => n.toLocaleString("sv-SE");
const ORD = { brevlada: { en: "brevlåda", flera: "brevlådor" }, ombud: { en: "plats för paket", flera: "platser för paket" } };

export default function Karta({ src, format, typ, antal, plats, rubrik: egenRubrik, ram }: Props) {
  const ruta = useRef<HTMLDivElement>(null);
  const yta = useRef<HTMLDivElement>(null);
  const styr = useRef<Promise<{ s: Kartstyrning; punkter: KartPunkt[] }> | null>(null);
  const [lage, setLage] = useState<"vilar" | "laddar" | "klar" | "fel">("vilar");
  const [status, setStatus] = useState("");

  const ladda = useCallback(() => {
    if (styr.current) return styr.current;
    setLage("laddar");
    styr.current = (async () => {
      // Kartan finns bara i webbläsaren; villkoret håller MapLibre utanför serverbygget.
      const motor = import.meta.env.SSR ? Promise.reject(new Error("ssr")) as Promise<typeof import("../karta/motor")> : import("../karta/motor");
      const [{ skapaKarta }, data] = await Promise.all([
        motor,
        fetch(src).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<unknown[]>; }),
      ]);
      const punkter = tolka(format, data);
      const s = await skapaKarta(yta.current!, { punkter, typ, ram, kluster: punkter.length > 60 });
      setLage("klar");
      return { s, punkter };
    })().catch((e) => {
      styr.current = null;
      setLage("fel");
      throw e;
    });
    return styr.current;
  }, [src, format, typ, ram]);

  /** Flyg till en punkt och öppna närmaste plats. Med `jag` visas också besökarens position. */
  const gaTill = useCallback(async (lat: number, lon: number, jag: boolean) => {
    const { s, punkter } = await ladda();
    const i = s.narmast(lat, lon);
    if (jag) s.visaJag(lat, lon);
    const p = punkter[i];
    if (!p) return;
    const m = avstand(lat, lon, p[0], p[1]);
    if (jag) {
      s.karta.fitBounds([[Math.min(lon, p[1]), Math.min(lat, p[0])], [Math.max(lon, p[1]), Math.max(lat, p[0])]], { padding: 70, maxZoom: 16, duration: 800 });
      setStatus(`Närmast dig: ${p[2]}${p[3] ? `, ${p[3]}` : ""} (${avstandText(m)} fågelväg).`);
    } else {
      s.karta.flyTo({ center: [p[1], p[0]], zoom: 16, duration: 800 });
    }
    s.oppna(i, jag ? `${avstandText(m)} från dig, fågelväg` : undefined);
  }, [ladda]);

  // Ladda när kartan scrollas fram (eller vid första scroll/tryck om den redan syns).
  useEffect(() => {
    const el = ruta.current;
    if (!el || !("IntersectionObserver" in window)) return;
    // Har besökaren redan scrollat eller tryckt innan ön monterades (se TIDIGA_TRYCK i BrevsidaView)?
    const w = window as unknown as { __paAktiv?: number };
    let synlig = false, aktiv = !!w.__paAktiv || !!navigator.userActivation?.hasBeenActive;
    const forsok = () => { if (synlig && aktiv) { void ladda().catch(() => {}); stang(); } };
    const ob = new IntersectionObserver((e) => { synlig = e.some((x) => x.isIntersecting); forsok(); }, { rootMargin: "150px 0px" });
    const handling = () => { aktiv = true; forsok(); };
    const handelser = ["scroll", "pointerdown", "keydown", "touchstart"] as const;
    const stang = () => { ob.disconnect(); handelser.forEach((h) => window.removeEventListener(h, handling)); };
    ob.observe(el);
    handelser.forEach((h) => window.addEventListener(h, handling, { passive: true, once: true }));
    return stang;
  }, [ladda]);

  // Länkar "Karta" i tabellerna och positioner från nära mig-sökningen.
  useEffect(() => {
    const klick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement).closest<HTMLElement>("a[data-karta]");
      if (!a) return;
      const bar = a.closest<HTMLElement>("[data-lat]");
      const lat = Number(bar?.dataset.lat), lon = Number(bar?.dataset.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
      e.preventDefault();
      ruta.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      void gaTill(lat, lon, false).catch(() => { location.href = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=18/${lat}/${lon}`; });
    };
    const position = (e: Event) => {
      const d = (e as CustomEvent<{ lat: number; lon: number }>).detail;
      if (!d) return;
      ruta.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      void gaTill(d.lat, d.lon, true).catch(() => {});
    };
    document.addEventListener("click", klick);
    window.addEventListener("pa:karta", position);
    return () => {
      document.removeEventListener("click", klick);
      window.removeEventListener("pa:karta", position);
    };
  }, [gaTill]);

  useEffect(() => () => { void styr.current?.then(({ s }) => s.taBort()).catch(() => {}); }, []);

  const narmastFranMig = () => {
    if (!("geolocation" in navigator)) { setStatus("Webbläsaren saknar stöd för att dela position."); return; }
    setStatus("Letar efter din position …");
    void ladda().catch(() => {});
    navigator.geolocation.getCurrentPosition(
      (p) => void gaTill(p.coords.latitude, p.coords.longitude, true).catch(() => setStatus("Kartan gick inte att ladda. Prova igen.")),
      (e) => setStatus(e.code === 1 ? "Positionen är blockerad i webbläsaren." : "Det gick inte att få fram din position."),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  };

  const ord = ORD[typ];
  // Kort rubrik (högst fem ord utöver siffrorna), så att den inte blir en mallmening på varje sida.
  const rubrik = antal
    ? `${egenRubrik ?? (plats ? `${plats} på kartan` : "Kartan")} (${tal(antal)})`
    : `Alla ${ord.flera} på kartan`;
  return (
    <section data-mall="gemensam" id="karta" aria-labelledby="karta-rubrik" className="mt-8">
      <h2 id="karta-rubrik" className="mt-0!">{rubrik}</h2>
      <div ref={ruta} className="relative mt-3 h-[340px] overflow-hidden rounded-2xl border border-border bg-secondary/40 sm:h-[420px]">
        <div ref={yta} style={{ position: "absolute", inset: 0 }} role="region" aria-label={rubrik} />
        {lage !== "klar" && (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center"
            style={{ backgroundImage: "radial-gradient(circle at 1px 1px, rgba(31,35,64,.13) 1px, transparent 0)", backgroundSize: "18px 18px" }}
          >
            <span aria-hidden="true" className={`block h-4 w-4 rounded-full border-2 ${typ === "brevlada" ? "border-[#1f2340] bg-[#f2c200]" : "border-white bg-[#1f2340]"}`} />
            <button
              type="button"
              onClick={() => void ladda().catch(() => {})}
              disabled={lage === "laddar"}
              className="inline-flex min-h-11 items-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-70"
            >
              {lage === "laddar" ? "Kartan laddas …" : lage === "fel" ? "Ladda om kartan" : "Öppna kartan"}
            </button>
            {lage === "fel" && <p className="max-w-sm text-sm text-muted-foreground">Kartan gick inte att ladda. Länkarna i listan nedanför fungerar ändå.</p>}
          </div>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="button" onClick={narmastFranMig} className="inline-flex min-h-11 items-center rounded-lg border border-border bg-card px-4 font-semibold hover:bg-secondary">
          {typ === "brevlada" ? "Visa lådan närmast mig" : "Visa ombudet närmast mig"}
        </button>
        <p aria-live="polite" className="text-sm text-muted-foreground">{status}</p>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        Bakgrundskarta © <a className="underline underline-offset-2" href="https://www.openstreetmap.org/copyright" rel="noopener" target="_blank">OpenStreetMap-bidragsgivare</a>{" · Kartbild: "}
        <a className="underline underline-offset-2" href="https://openfreemap.org" rel="noopener" target="_blank">OpenFreeMap</a>{" © "}
        <a className="underline underline-offset-2" href="https://openmaptiles.org/" rel="noopener" target="_blank">OpenMapTiles</a>.
      </p>
    </section>
  );
}
