// "Rätta i kartan": brevladorna.se har ingen egen inrapportering. Alla lådor och tider kommer från OpenStreetMap,
// så en rättelse görs där och syns här efter nästa bygge. Ön öppnas när adressen slutar på #rapportera-<låd-id>
// (länkarna "Rätta" i tabellerna) och visar då länkar till just den lådan i OpenStreetMap.
// Namnet och propsen är kvar från den tidigare rapportfunktionen så att mallarna inte behöver ändras.
import { useEffect, useRef, useState } from "react";

const OSM = "https://www.openstreetmap.org";
/** "osm-n123" -> { typ: "node", nr: "123" } */
function osmObjekt(id: string): { typ: string; nr: string } | null {
  const m = /^osm-([nwr])(\d+)$/.exec(id);
  if (!m) return null;
  return { typ: { n: "node", w: "way", r: "relation" }[m[1] as "n" | "w" | "r"], nr: m[2] };
}

export default function BrevladaRapportera({ id: startId = "", oppen: startOppen = false, kompakt = false }: { kommun?: string; id?: string; oppen?: boolean; kompakt?: boolean }) {
  const [oppen, setOppen] = useState(startOppen);
  const [ladId, setLadId] = useState(startId);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (startId) return;
    const las = () => {
      const m = location.hash.match(/^#rapportera-(.+)$/);
      if (!m) return;
      setLadId(decodeURIComponent(m[1]));
      setOppen(true);
      requestAnimationFrame(() => ref.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    };
    las();
    addEventListener("hashchange", las);
    return () => removeEventListener("hashchange", las);
  }, [startId]);

  const obj = osmObjekt(ladId);
  const knapp = "inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2 font-semibold";
  return (
    <div ref={ref} className={`scroll-mt-4 ${kompakt ? "mt-2" : "mt-4"}`}>
      {!oppen ? (
        <button type="button" onClick={() => setOppen(true)} className={`${knapp} border border-border bg-card text-foreground hover:bg-secondary ${kompakt ? "text-sm" : ""}`}>
          Så rättar du en låda i kartan
        </button>
      ) : (
        <div className="rounded-xl border border-border bg-card p-4 text-sm leading-relaxed">
          {obj ? (
            <>
              <p className="font-semibold text-foreground">Den här lådan i OpenStreetMap</p>
              <p className="mt-1 text-muted-foreground">
                Öppna lådan, jämför med skylten på luckan och ändra det som inte stämmer. Utan konto kan du lämna en kartanteckning som någon annan rättar.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a className={`${knapp} bg-accent text-accent-foreground hover:opacity-90`} href={`${OSM}/${obj.typ}/${obj.nr}`} rel="noopener">Visa lådan</a>
                <a className={`${knapp} border border-border bg-card text-foreground hover:bg-secondary`} href={`${OSM}/edit?${obj.typ}=${obj.nr}`} rel="noopener">Redigera</a>
              </div>
            </>
          ) : (
            <>
              <p className="font-semibold text-foreground">Rätta eller lägg till en låda</p>
              <p className="mt-1 text-muted-foreground">
                Postombuden på kartan kommer från OpenStreetMap. Lägg en kartanteckning där lådan står (inget konto behövs), eller redigera själv om du har ett konto.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a className={`${knapp} bg-accent text-accent-foreground hover:opacity-90`} href={`${OSM}/note/new`} rel="noopener">Lämna en kartanteckning</a>
                <a className={`${knapp} border border-border bg-card text-foreground hover:bg-secondary`} href="/guider/brevlada-borttagen">Lådan är borta?</a>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
