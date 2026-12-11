// Kartan på brevlåde- och ombudssidorna. Vid genereringen samlas sidans punkter här och skrivs av
// scripts/generate-brevsidor.mjs till public/data/karta/<sida>.json. Sidan bär bara en platshållare med fast höjd;
// ön (islands/Karta.tsx) hämtar kartbiblioteket och punkterna först när kartan visas.
import type { Brevlada, Ombud } from "../data/types";
import { O } from "./O";
import { ladNamn } from "./brevlada/ui";
import { tidText, dagarText } from "./brevlada/tid";
import { NATVERK_NAMN, veckaText, visningsnamn, DAGAR, TYP_NAMN } from "./postombud/tid";

import type { KartPunkt } from "../karta/motor";
export type { KartPunkt };

export const KARTOR = new Map<string, KartPunkt[]>();

const r5 = (x: number) => Math.round(x * 1e5) / 1e5;

export const ladPunkt = (b: Brevlada): KartPunkt => [
  r5(b.lat), r5(b.lon), ladNamn(b), [b.ort, b.kommun].filter((x, i, a) => x && a.indexOf(x) === i).join(", "),
  b.tomning.vardag ? `${dagarText(b.varannan)} kl. ${tidText(b.tomning.vardag)}` : "Mån–fre: tid saknas",
  b.daglig ? "Töms varje vardag" : "Töms bara på utdelningsdagar",
];

export const ombudPunkt = (o: Ombud): KartPunkt => {
  const vecka = veckaText(o.oppettider ? DAGAR.map((d) => o.oppettider![d]) : null);
  return [
    r5(o.lat), r5(o.lon), visningsnamn(o.namn, o.typ, o.natverk), [o.adress, o.ort].filter(Boolean).join(", "),
    vecka ? `Öppet ${vecka}` : "Öppettider saknas i kartdatan", `${TYP_NAMN[o.typ] ?? "Ombud"} · ${NATVERK_NAMN[o.natverk]}`,
  ];
};

const filnamn = (p: string) => p.replace(/^\//, "").replace(/\//g, "__");

type Props =
  | { sida: string; typ: "brevlada" | "ombud"; punkter: KartPunkt[]; plats: string; rubrik?: string }
  | { sida: string; typ: "brevlada" | "ombud"; alla: true };

/** Kartan. `punkter` för en kommun eller ett län, eller `alla` för hela landet (nära mig-sidorna). */
export function KartaRuta(p: Props) {
  if ("alla" in p) {
    const src = p.typ === "brevlada" ? "/data/brevlador-min.json" : "/data/ombud-min.json";
    return <O namn="Karta" props={{ src, format: p.typ === "brevlada" ? "brevlador-min" : "ombud-min", typ: p.typ, antal: 0 }} />;
  }
  if (!p.punkter.length) return null;
  KARTOR.set(p.sida, p.punkter);
  const lat = p.punkter.map((x) => x[0]), lon = p.punkter.map((x) => x[1]);
  const ram = [Math.min(...lon), Math.min(...lat), Math.max(...lon), Math.max(...lat)];
  return <O namn="Karta" props={{ src: `/data/karta/${filnamn(p.sida)}.json`, format: "karta", typ: p.typ, antal: p.punkter.length, plats: p.plats, ...(p.rubrik ? { rubrik: p.rubrik } : {}), ram }} />;
}
