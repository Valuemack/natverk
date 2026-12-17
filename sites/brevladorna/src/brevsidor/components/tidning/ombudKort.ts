// Nyckeltalskort för ombudssidorna (ombyggnaden 2026-12-17). Andra mått än brevlådesidornas: ställen per invånare,
// andel paketskåp och hur många av ställena med kända öppettider som har öppet på helgen, alltid mot riket.
import type { Ombud } from "../../data/types";
import { ALLA, rakna } from "../postombud/data";
import { KOMMUNER } from "../brevlada/data";
import { dec1, helTal, pctTal } from "./nyckeltal";
import type { Kort } from "./Tidning";

const sat = (o: Ombud) => /\d/.test(o.oppettider?.sat ?? "");
const sun = (o: Ombud) => /\d/.test(o.oppettider?.sun ?? "");
const pct = (a: number, b: number) => (b ? (100 * a) / b : 0);

export type OmbudMatt = { totalt: number; perInv: number; andelBox: number; medTider: number; andelLor: number; andelSon: number; box: number };
export function ombudMatt(l: Ombud[], inv: number): OmbudMatt {
  const r = rakna(l), t = l.filter((o) => o.oppettider);
  return { totalt: r.totalt, perInv: inv ? (r.totalt * 10000) / inv : 0, andelBox: pct(r.paketbox, r.totalt), box: r.paketbox, medTider: t.length, andelLor: pct(t.filter(sat).length, t.length), andelSon: pct(t.filter(sun).length, t.length) };
}
let rik: OmbudMatt | undefined;
export const ombudRiket = () => (rik ??= ombudMatt(ALLA, KOMMUNER.reduce((s, x) => s + (x.invanare ?? 0), 0)));

export function ombudKort(m: OmbudMatt, plats?: string): Kort[] {
  const R = ombudRiket();
  const k: Kort[] = [
    { stort: dec1(m.perInv), vad: "ställen per 10 000 invånare", v: m.perInv, ref: R.perInv, jmf: `riket ${dec1(R.perInv)}`, plats },
    { stort: pctTal(m.andelBox), vad: "är paketskåp", v: m.andelBox, ref: R.andelBox, jmf: `riket ${pctTal(R.andelBox)} · ${helTal(m.box)} skåp` },
  ];
  if (m.medTider >= 3) {
    k.push({ stort: pctTal(m.andelLor), vad: "öppet lördag, av kända tider", v: m.andelLor, ref: R.andelLor, jmf: `riket ${pctTal(R.andelLor)}` });
    k.push({ stort: pctTal(m.andelSon), vad: "öppet söndag, av kända tider", v: m.andelSon, ref: R.andelSon, jmf: `riket ${pctTal(R.andelSon)}`, gul: true });
  }
  return k;
}
