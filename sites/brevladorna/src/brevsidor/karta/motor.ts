// Kartmotorn för brevsidorna: MapLibre GL med vektorkartor från OpenFreeMap. Laddas bara när en karta visas
// (se laddaMotor), så varken MapLibre eller kartplattor kostar något i sidans första laddning.
//
// Varför OpenFreeMap: plattorna får användas kommersiellt utan nyckel och utan avgift, bygger på OpenStreetMap
// och OpenMapTiles, och kräver bara att källorna anges. tile.openstreetmap.org får inte användas för en
// kommersiell sajt med mycket trafik (OSMF:s plattpolicy). MapLibre behövs eftersom OpenFreeMap levererar
// vektorplattor; Leaflet ritar bara rasterplattor.
import type { Map as MLMap, Popup as MLPopup, GeoJSONSource, MapGeoJSONFeature } from "maplibre-gl";

/** [lat, lon, rubrik, underrad, rad 1, rad 2] (samma som components/KartaRuta.tsx) */
export type KartPunkt = [number, number, string, string, string, string];

export const STIL = "https://tiles.openfreemap.org/styles/positron";
// Stilen anger själv OpenFreeMap och OpenMapTiles; vi lägger till OSM-krediten på svenska. Samma kredit står
// alltid synlig under kartan (islands/Karta.tsx), även när kontrollen är hopfälld på mobilen.
export const ATTRIBUTION = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap-bidragsgivare</a>';

const SVENSKA = {
  "NavigationControl.ZoomIn": "Zooma in",
  "NavigationControl.ZoomOut": "Zooma ut",
  "NavigationControl.ResetBearing": "Återställ riktning",
  "AttributionControl.ToggleAttribution": "Visa källor",
  "Popup.Close": "Stäng",
  "Map.Title": "Karta",
  "CooperativeGesturesHandler.WindowsHelpText": "Håll ned Ctrl och scrolla för att zooma kartan",
  "CooperativeGesturesHandler.MacHelpText": "Håll ned ⌘ och scrolla för att zooma kartan",
  "CooperativeGesturesHandler.MobileHelpText": "Använd två fingrar för att flytta kartan",
};

type ML = typeof import("maplibre-gl");
// MapLibre ligger som färdig fil i public/vendor (kopierad från npm-paketet maplibre-gl, samma version som i
// package.json) och laddas med en script-tagg. Då behöver Vite inte bunta det stora biblioteket, vilket håller
// nere minnet i bygget. Byt version: kopiera dist/maplibre-gl.js, .css och LICENSE.txt till en ny mapp och ändra BAS.
const BAS = "/vendor/maplibre-gl-5.6.0";
const laddaFil = (tagg: HTMLScriptElement | HTMLLinkElement) =>
  new Promise<void>((klar, fel) => {
    tagg.onload = () => klar();
    tagg.onerror = () => { tagg.remove(); fel(new Error(`Kunde inte ladda ${"src" in tagg ? tagg.src : tagg.href}`)); };
    document.head.appendChild(tagg);
  });
let lofte: Promise<ML> | null = null;
export function laddaMotor(): Promise<ML> {
  return (lofte ??= (async () => {
    const w = window as unknown as { maplibregl?: ML };
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = `${BAS}/maplibre-gl.css`;
    const js = document.createElement("script");
    js.src = `${BAS}/maplibre-gl.js`;
    js.async = true;
    await Promise.all([laddaFil(css), w.maplibregl ? Promise.resolve() : laddaFil(js)]);
    if (!w.maplibregl) throw new Error("MapLibre saknas efter laddning");
    return w.maplibregl;
  })().catch((e) => { lofte = null; throw e; }));
}

const FARG = { brevlada: { fyll: "#f2c200", kant: "#1f2340" }, ombud: { fyll: "#1f2340", kant: "#ffffff" } };

export const vagbeskrivning = (lat: number, lon: number) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`;

/** Popupens innehåll byggs med textContent: texterna kommer från öppen kartdata. */
function popupInnehall(p: KartPunkt, avstand?: string): HTMLElement {
  const d = document.createElement("div");
  d.className = "pa-popup";
  const rad = (tagg: string, text: string, klass = "") => {
    if (!text) return;
    const e = document.createElement(tagg);
    e.textContent = text;
    if (klass) e.className = klass;
    d.appendChild(e);
  };
  rad("p", p[2], "pa-popup-rubrik");
  rad("p", p[3], "pa-popup-under");
  rad("p", p[4]);
  rad("p", p[5]);
  if (avstand) rad("p", avstand, "pa-popup-under");
  const a = document.createElement("a");
  a.href = vagbeskrivning(p[0], p[1]);
  a.target = "_blank";
  a.rel = "noopener";
  a.textContent = "Vägbeskrivning";
  a.className = "pa-popup-lank";
  d.appendChild(a);
  return d;
}

export type Kartstyrning = {
  karta: MLMap;
  oppna: (i: number, avstand?: string) => void;
  narmast: (lat: number, lon: number) => number;
  visaJag: (lat: number, lon: number) => void;
  taBort: () => void;
};

export async function skapaKarta(
  el: HTMLElement,
  opt: { punkter: KartPunkt[]; typ: "brevlada" | "ombud"; ram?: number[]; kluster?: boolean; numrera?: boolean },
): Promise<Kartstyrning> {
  const ml = await laddaMotor();
  const { punkter, typ } = opt;
  const farg = FARG[typ];
  const ram = opt.ram ?? (punkter.length
    ? [Math.min(...punkter.map((p) => p[1])), Math.min(...punkter.map((p) => p[0])), Math.max(...punkter.map((p) => p[1])), Math.max(...punkter.map((p) => p[0]))]
    : [10.9, 55.3, 24.2, 69.1]);
  const karta = new ml.Map({
    container: el,
    style: STIL,
    bounds: ram as [number, number, number, number],
    fitBoundsOptions: { padding: 40, maxZoom: 15 },
    cooperativeGestures: true,
    attributionControl: { compact: true, customAttribution: ATTRIBUTION },
    locale: SVENSKA,
    dragRotate: false,
    pitchWithRotate: false,
    maxZoom: 18,
  });
  karta.touchZoomRotate.disableRotation();
  karta.addControl(new ml.NavigationControl({ showCompass: false }), "top-right");

  const geojson = {
    type: "FeatureCollection" as const,
    features: punkter.map((p, i) => ({ type: "Feature" as const, id: i, properties: { i, n: i + 1 }, geometry: { type: "Point" as const, coordinates: [p[1], p[0]] } })),
  };
  let popup: MLPopup | null = null;
  const oppna = (i: number, avstand?: string) => {
    const p = punkter[i];
    if (!p) return;
    popup?.remove();
    popup = new ml.Popup({ offset: 12, maxWidth: "280px", focusAfterOpen: false }).setLngLat([p[1], p[0]]).setDOMContent(popupInnehall(p, avstand)).addTo(karta);
  };

  await new Promise<void>((ok) => (karta.loaded() ? ok() : karta.once("load", () => ok())));
  // Källrutan börjar hopfälld så att den inte täcker punkterna; samma kredit står alltid under kartan.
  const kalla = el.querySelector(".maplibregl-ctrl-attrib");
  kalla?.removeAttribute("open");
  kalla?.classList.remove("maplibregl-compact-show");
  const kluster = opt.kluster ?? punkter.length > 60;
  karta.addSource("pa", { type: "geojson", data: geojson, cluster: kluster, clusterRadius: 44, clusterMaxZoom: 14 });
  if (kluster) {
    karta.addLayer({
      id: "pa-kluster", type: "circle", source: "pa", filter: ["has", "point_count"],
      paint: {
        "circle-color": "#1f2340", "circle-opacity": 0.88, "circle-stroke-color": "#ffffff", "circle-stroke-width": 2,
        "circle-radius": ["step", ["get", "point_count"], 15, 20, 19, 100, 24, 500, 30],
      },
    });
    karta.addLayer({
      id: "pa-kluster-tal", type: "symbol", source: "pa", filter: ["has", "point_count"],
      layout: { "text-field": ["get", "point_count_abbreviated"], "text-font": ["Noto Sans Bold"], "text-size": 13, "text-allow-overlap": true },
      paint: { "text-color": "#ffffff" },
    });
  }
  karta.addLayer({
    id: "pa-punkt", type: "circle", source: "pa", filter: ["!", ["has", "point_count"]],
    paint: { "circle-color": farg.fyll, "circle-stroke-color": farg.kant, "circle-stroke-width": 2, "circle-radius": opt.numrera ? 11 : 7 },
  });
  if (opt.numrera) {
    karta.addLayer({
      id: "pa-punkt-nr", type: "symbol", source: "pa", filter: ["!", ["has", "point_count"]],
      layout: { "text-field": ["to-string", ["get", "n"]], "text-font": ["Noto Sans Bold"], "text-size": 12, "text-allow-overlap": true },
      paint: { "text-color": typ === "brevlada" ? "#1f2340" : "#ffffff" },
    });
  }

  karta.on("click", "pa-punkt", (e) => {
    const f = e.features?.[0] as MapGeoJSONFeature | undefined;
    if (f) oppna(Number(f.properties.i));
  });
  if (kluster) {
    karta.on("click", "pa-kluster", async (e) => {
      const f = e.features?.[0] as MapGeoJSONFeature | undefined;
      if (!f) return;
      const zoom = await (karta.getSource("pa") as GeoJSONSource).getClusterExpansionZoom(Number(f.properties.cluster_id));
      karta.easeTo({ center: (f.geometry as GeoJSON.Point).coordinates as [number, number], zoom });
    });
  }
  for (const lager of ["pa-punkt", "pa-kluster"]) {
    if (!karta.getLayer(lager)) continue;
    karta.on("mouseenter", lager, () => (karta.getCanvas().style.cursor = "pointer"));
    karta.on("mouseleave", lager, () => (karta.getCanvas().style.cursor = ""));
  }

  let jag: InstanceType<ML["Marker"]> | null = null;
  return {
    karta,
    oppna,
    narmast(lat, lon) {
      let bast = -1, min = Infinity;
      const k = Math.cos((lat * Math.PI) / 180);
      punkter.forEach((p, i) => {
        const d = (p[0] - lat) ** 2 + ((p[1] - lon) * k) ** 2;
        if (d < min) { min = d; bast = i; }
      });
      return bast;
    },
    visaJag(lat, lon) {
      if (!jag) {
        const e = document.createElement("div");
        e.className = "pa-jag";
        e.setAttribute("aria-label", "Din position");
        jag = new ml.Marker({ element: e });
      }
      jag.setLngLat([lon, lat]).addTo(karta);
    },
    taBort: () => karta.remove(),
  };
}
