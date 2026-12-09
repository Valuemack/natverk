// "Tätorterna och Brings ställen" på /postombud/lan/<län>: SCB:s tätorter 2025 (CC0) kopplade till Brings egen lista
// över ombud och paketboxar (tatorter.json). Påståenden om att något saknas görs bara med Brings lista, som är
// fullständig; PostNords och andra fraktbolags ställen räknas inte här (den datan är inte fullständig).
//
// Meningarna väljs som i oppet.tsx, och varje meningstyp får bara stå på de fyra län där den säger mest (cirka 3 % av
// sajtens sidor).
import type { Kommun, Lan } from "../../data/types";
import { LAN, kommunPerKod, kommunUrl } from "./data";
import { Tabell, tal } from "./ui";
import { tatorterI, TATORTER } from "../brevlada/tatorter";

type Ort = { kod: string; namn: string; bef: number; bring: number; k: Kommun; narmastBring: { km: number; adress: string | null; ort: string | null } | null };

const kmText = (x: number) => `${x.toFixed(1).replace(".", ",")} km`;
const pct = (x: number) => `${Math.round(x * 100)} procent`;
const dit = (x: { adress: string | null; ort: string | null }) => [x.adress, x.ort].filter(Boolean).join(" i ") || "ett ställe utan känd adress";
const ortK = (x: Ort) => (x.namn === x.k.namn ? x.namn : `${x.namn} (${x.k.namn})`);

const cache = new Map<string, Ort[]>();
function orter(l: Lan): Ort[] {
  let o = cache.get(l.slug);
  if (!o) {
    o = [];
    for (const kod of l.kommuner) {
      const k = kommunPerKod.get(kod), d = tatorterI(kod);
      if (!k || !d) continue;
      for (const x of d.tatorter as unknown as (Ort & { delvis?: boolean })[]) if (!x.delvis) o.push({ kod: x.kod, namn: x.namn, bef: x.bef, bring: x.bring ?? 0, narmastBring: x.narmastBring ?? null, k });
    }
    // Delar av en tätort i andra kommuner: deras Bring-ställen räknas till orten.
    const perKod = new Map(o.map((x) => [x.kod, x]));
    for (const kod of l.kommuner) for (const x of (tatorterI(kod)?.tatorter ?? []) as unknown as (Ort & { delvis?: boolean })[]) {
      const h = x.delvis ? perKod.get(x.kod) : undefined;
      if (h) h.bring += x.bring ?? 0;
    }
    o.sort((a, b) => b.bef - a.bef);
    cache.set(l.slug, o);
  }
  return o;
}

const RIKET = (() => {
  const o = LAN.flatMap(orter);
  const med = o.filter((x) => x.bring > 0);
  return { utan: o.length ? o.filter((x) => !x.bring).length / o.length : 0, befMed: o.reduce((s, x) => s + x.bef, 0) ? med.reduce((s, x) => s + x.bef, 0) / o.reduce((s, x) => s + x.bef, 0) : 0 };
})();

type Kand = { typ: string; v: number; m: string };
function kandidater(l: Lan): Kand[] {
  const o = orter(l);
  if (o.length < 3) return [];
  const ut: Kand[] = [];
  const utan = o.filter((x) => !x.bring);
  const a = utan.length / o.length, d = a - RIKET.utan;
  if (Math.abs(d) >= 0.06) ut.push({ typ: "andel-utan", v: Math.abs(d) * 12, m: d > 0
    ? `${tal(utan.length)} av länets ${tal(o.length)} tätorter saknar både ombud och paketbox från Bring, ${pct(a)}. I hela landet är andelen ${pct(RIKET.utan)}.`
    : `Bring finns på plats i ${tal(o.length - utan.length)} av länets ${tal(o.length)} tätorter. Bara ${pct(a)} av orterna saknar ett Bring-ställe, mot ${pct(RIKET.utan)} i landet.` });
  const st = utan.find((x) => x.narmastBring);
  if (st && st.bef >= 2000) ut.push({ typ: "storst-utan", v: st.bef / 1200, m: `Den största tätorten utan något av Brings ställen är ${ortK(st)} med ${tal(st.bef)} invånare. Paket med Bring hämtas närmast ${kmText(st.narmastBring!.km)} fågelvägen från ortens mitt, ${dit(st.narmastBring!)}.` });
  const langt = utan.filter((x) => x.narmastBring && x.narmastBring.km >= 12).sort((x, y) => y.narmastBring!.km - x.narmastBring!.km);
  if (langt.length) ut.push({ typ: "langst", v: 1 + langt[0].narmastBring!.km / 10, m: `Störst avstånd till närmaste Bring-ställe, räknat från ortens mitt, har ${langt.slice(0, 3).map((x) => `${ortK(x)}, ${kmText(x.narmastBring!.km)}`).join("; ")}.` });
  const befAlla = o.reduce((s, x) => s + x.bef, 0), befMed = o.filter((x) => x.bring).reduce((s, x) => s + x.bef, 0);
  const b = befAlla ? befMed / befAlla : 0;
  if (Math.abs(b - RIKET.befMed) >= 0.03) ut.push({ typ: "bef-med", v: Math.abs(b - RIKET.befMed) * 30, m: `Räknat i invånare bor ${pct(b)} av tätortsborna i länet i en ort med minst ett Bring-ställe. I landet är det ${pct(RIKET.befMed)}.` });
  const flest = [...o].sort((x, y) => y.bring - x.bring)[0];
  if (flest && flest.bring >= 10 && flest !== o[0]) ut.push({ typ: "flest-ej-storst", v: 2, m: `Flest av Brings ställen i länet har ${ortK(flest)} med ${tal(flest.bring)}, fler än i ${o[0].namn} (${tal(o[0].bring)}), som är den största orten.` });
  return ut;
}

const MAX_PER_TYP = 4;
const TILLATNA = (() => {
  const per = new Map<string, { slug: string; v: number }[]>();
  for (const l of LAN) for (const k of kandidater(l)) per.set(k.typ, [...(per.get(k.typ) ?? []), { slug: l.slug, v: k.v }]);
  const ok = new Set<string>();
  for (const [typ, x] of per) for (const y of x.sort((a, b) => b.v - a.v).slice(0, MAX_PER_TYP)) ok.add(`${typ}|${y.slug}`);
  return ok;
})();

const VISA = 40;

export function LanOmbudTatorter({ l }: { l: Lan }) {
  const o = orter(l);
  if (!TATORTER || o.length < 3) return null;
  const meningar = kandidater(l).filter((k) => TILLATNA.has(`${k.typ}|${l.slug}`)).sort((a, b) => b.v - a.v).slice(0, 3).map((x) => x.m);
  const utan = o.filter((x) => !x.bring && x.narmastBring);
  const visa = utan.slice(0, VISA);
  return (
    <section aria-labelledby="tatorter-bring" className="prosa">
      <h2 id="tatorter-bring">Bring i länets tätorter</h2>
      {meningar.map((m) => <p key={m}>{m}</p>)}
      {visa.length > 0 && (
        <Tabell rubrik={`Utan Bring-ställe: ${tal(utan.length)} av ${tal(o.length)}`}>
          <thead><tr><th scope="col">Tätort</th><th scope="col">Kommun</th><th scope="col">Invånare</th><th scope="col">Närmaste Bring (från ortens mitt)</th></tr></thead>
          <tbody data-lista="platser">
            {visa.map((x) => (
              <tr key={x.kod}><th scope="row">{x.namn}</th><td><a href={kommunUrl(x.k)}>{x.k.namn}</a></td><td>{tal(x.bef)}</td><td>{kmText(x.narmastBring!.km)}, {dit(x.narmastBring!)}</td></tr>
            ))}
          </tbody>
        </Tabell>
      )}
      {utan.length > visa.length && <p className="text-sm">Plus {tal(utan.length - visa.length)} {utan.length - visa.length === 1 ? "mindre ort" : "mindre orter"}.</p>}
      <p data-mall="gemensam" className="text-sm text-muted-foreground">
        Källor: SCB 2025, Brings lista. <a href="/om#kallor-tatorter">Om tätorterna</a>
      </p>
    </section>
  );
}
