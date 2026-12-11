// "Tätorterna i <län>" på /brevlada/lan/<län>: SCB:s tätorter och småorter 2025 (CC0) kopplade till PostNords
// brevlådor, samma fil som kommunsidornas tätortsavsnitt (tatorter.json). Bara länets egna siffror.
//
// Meningarna väljs som på ombudssidorna (postombud/oppet.tsx): varje iakttagelse får ett värde för hur mycket den
// sticker ut mot landet. Dessutom räknas varje meningstyp ut för alla län på en gång, och bara de fyra län där den säger
// mest får använda den. Då står samma meningstyp på högst fyra av sajtens sidor (cirka 3 %), och länssidorna handlar om
// olika saker i stället för samma mening med nya siffror.
import type { Kommun, Lan } from "../../data/types";
import { LAN, kommunPerKod, kommunUrl } from "./data";
import { Ram, tal } from "./ui";
import { tatorterI, TATORTER } from "./tatorter";

type Ort = {
  kod: string; namn: string; bef: number; lador: number; dagliga: number; sen: string | null; k: Kommun;
  narmastLada: { km: number; adress: string | null; ort: string | null } | null;
  narmastDaglig: { km: number; adress: string | null; ort: string | null } | null;
};
type LanTat = { orter: Ort[]; sm: { antal: number; med: number; bef: number }; lador: number };

const kmText = (k: number) => `${k.toFixed(1).replace(".", ",")} km`;
const pct = (x: number) => `${Math.round(x * 100)} procent`;
const lista = (x: string[]) => (x.length <= 1 ? x.join("") : `${x.slice(0, -1).join(", ")} och ${x[x.length - 1]}`);
const plats = (x: { adress: string | null; ort: string | null }) => [x.adress, x.ort].filter(Boolean).join(" i ") || "en låda utan känd adress";
/** "Storuman" när tätorten och kommunen heter likadant, annars "Tärnaby (Storuman)". */
const ortK = (x: { namn: string; k: Kommun }) => (x.namn === x.k.namn ? x.namn : `${x.namn} (${x.k.namn})`);

const cache = new Map<string, LanTat | null>();
function data(l: Lan): LanTat | null {
  if (cache.has(l.slug)) return cache.get(l.slug)!;
  const orter: Ort[] = [];
  const sm = { antal: 0, med: 0, bef: 0 };
  let lador = 0;
  for (const kod of l.kommuner) {
    const k = kommunPerKod.get(kod), d = tatorterI(kod);
    if (!k || !d) continue;
    lador += k.antalBrevlador;
    // Tätorter som korsar en kommungräns står en gång, under sin huvudkommun. Lådorna i delarna i andra kommuner
    // läggs till nedan, så att hela ortens lådor räknas.
    for (const x of d.tatorter) if (!x.delvis) orter.push({ ...x, k });
    sm.antal += d.smaorter.antal; sm.med += d.smaorter.medLada; sm.bef += d.smaorter.bef;
  }
  const perKod = new Map(orter.map((x) => [x.kod, x]));
  for (const kod of l.kommuner) {
    for (const x of tatorterI(kod)?.tatorter ?? []) {
      const h = x.delvis ? perKod.get(x.kod) : undefined;
      if (!h) continue;
      h.lador += x.lador; h.dagliga += x.dagliga;
      if (x.sen && (!h.sen || x.sen > h.sen)) h.sen = x.sen;
    }
  }
  orter.sort((a, b) => b.bef - a.bef);
  const v = orter.length ? { orter, sm, lador } : null;
  cache.set(l.slug, v);
  return v;
}

// Landet som jämförelse, ur samma fil.
const RIKET = (() => {
  const alla = LAN.map(data).filter((x): x is LanTat => !!x);
  const o = alla.flatMap((x) => x.orter);
  const sm = alla.reduce((s, x) => ({ antal: s.antal + x.sm.antal, med: s.med + x.sm.med }), { antal: 0, med: 0 });
  return { utanDaglig: o.length ? o.filter((x) => !x.dagliga).length / o.length : 0, smAndel: sm.antal ? sm.med / sm.antal : 0 };
})();

type Kand = { typ: string; v: number; m: string };
function kandidater(l: Lan): Kand[] {
  const d = data(l);
  if (!d || d.orter.length < 3) return [];
  const o = d.orter, ut: Kand[] = [];
  const utanD = o.filter((x) => !x.dagliga);
  const andel = utanD.length / o.length, diff = andel - RIKET.utanDaglig;
  if (Math.abs(diff) >= 0.06) ut.push({ typ: "andel-daglig", v: Math.abs(diff) * 12, m: diff < 0
    ? `Bara ${tal(utanD.length)} av länets ${tal(o.length)} tätorter saknar en låda som töms varje vardag, ${pct(andel)}. I hela landet gäller det ${pct(RIKET.utanDaglig)} av tätorterna.`
    : `I ${tal(utanD.length)} av länets ${tal(o.length)} tätorter töms ingen låda varje vardag, alltså ${pct(andel)}. Landets siffra är ${pct(RIKET.utanDaglig)}.` });
  const st = utanD.find((x) => x.narmastDaglig);
  if (st && st.bef >= 2000) ut.push({ typ: "storst-utan-daglig", v: st.bef / 1200, m: `Störst bland orterna utan daglig låda är ${st.namn} i ${st.k.namn} med ${tal(st.bef)} invånare. Ska brevet iväg samma dag är närmaste dagliga låda ${kmText(st.narmastDaglig!.km)} fågelvägen från ortens mitt, ${plats(st.narmastDaglig!)}.` });
  const utanL = o.filter((x) => !x.lador && x.narmastLada);
  if (utanL.length >= 2) ut.push({ typ: "utan-lada", v: 1.5 + utanL.length / 2, m: `${tal(utanL.length)} tätorter i länet har ingen egen brevlåda. Längst till närmaste låda har ${utanL.slice().sort((a, b) => b.narmastLada!.km - a.narmastLada!.km).slice(0, 3).map((x) => `${ortK(x)}, ${kmText(x.narmastLada!.km)}`).join("; ")}.` });
  if (d.sm.antal >= 10) {
    const a = d.sm.med / d.sm.antal, sd = a - RIKET.smAndel;
    if (Math.abs(sd) >= 0.08) ut.push({ typ: "smaorter", v: Math.abs(sd) * 10, m: `Av länets småorter, orter med 50 till 199 invånare enligt SCB, har ${tal(d.sm.med)} av ${tal(d.sm.antal)} en brevlåda inom sin gräns. Det är ${pct(a)}, ${sd > 0 ? "fler" : "färre"} än i landet, där ${pct(RIKET.smAndel)} av småorterna har en.` });
  }
  const storst = o[0];
  if (d.lador && storst.lador) {
    const a = storst.lador / d.lador;
    if (a >= 0.12) ut.push({ typ: "koncentration", v: a * 8, m: `${storst.namn} är länets största tätort, och där står ${tal(storst.lador)} av länets ${tal(d.lador)} lådor (${pct(a)}).` });
  }
  const helt = o.filter((x) => x.lador >= 3 && x.dagliga === x.lador);
  if (helt.length >= 2) ut.push({ typ: "alla-dagliga", v: 1 + helt.length / 2, m: `I ${lista(helt.slice(0, 4).map(ortK))}${helt.length > 4 ? ` och ${tal(helt.length - 4)} orter till` : ""} töms varenda låda varje vardag.` });
  const sena = o.filter((x) => x.sen && x.sen >= "16:00" && x !== storst && (!storst.sen || x.sen > storst.sen));
  if (sena.length && storst.sen) ut.push({ typ: "sen-utanfor", v: 2, m: `Den sista tömningen i tätorten ${storst.namn} sker kl. ${storst.sen}. Senare än så töms en låda i ${lista(sena.slice(0, 3).map((x) => `${ortK(x)} kl. ${x.sen}`))}.` });
  return ut;
}

// Varje meningstyp får bara stå på de fyra län där den har högst värde.
const MAX_PER_TYP = 4;
const TILLATNA = (() => {
  const per = new Map<string, { slug: string; v: number }[]>();
  for (const l of LAN) for (const k of kandidater(l)) per.set(k.typ, [...(per.get(k.typ) ?? []), { slug: l.slug, v: k.v }]);
  const ok = new Set<string>();
  for (const [typ, x] of per) for (const y of x.sort((a, b) => b.v - a.v).slice(0, MAX_PER_TYP)) ok.add(`${typ}|${y.slug}`);
  return ok;
})();

const VISA_UTAN = 60;

export function LanTatorter({ l }: { l: Lan }) {
  const d = data(l);
  if (!d || !TATORTER || d.orter.length < 3) return null;
  const meningar = kandidater(l).filter((k) => TILLATNA.has(`${k.typ}|${l.slug}`)).sort((a, b) => b.v - a.v).slice(0, 3).map((x) => x.m);
  const storsta = d.orter.slice(0, 10);
  const utan = d.orter.filter((x) => !x.dagliga);
  const visa = utan.slice(0, VISA_UTAN);
  const lank = (k: Kommun) => <a className="underline underline-offset-2" href={kommunUrl(k)}>{k.namn}</a>;
  return (
    <section aria-labelledby="tatorter-lan">
      <h2 id="tatorter-lan">Tätorterna i {l.namn}</h2>
      {meningar.map((m) => <p key={m} className="mt-3">{m}</p>)}
      <Ram rubrik={`Största tätorterna, ${l.namn}`}>
        <thead>
          <tr>
            <th scope="col">Tätort</th><th scope="col">Kommun</th><th scope="col" className="text-right">Invånare</th>
            <th scope="col" className="text-right">Lådor</th><th scope="col" className="text-right">Varje vardag</th><th scope="col" className="text-right">Sist</th>
          </tr>
        </thead>
        <tbody data-lista="platser">
          {storsta.map((x) => (
            <tr key={x.kod}>
              <td>{x.namn}</td><td>{lank(x.k)}</td><td className="text-right tabular-nums">{tal(x.bef)}</td>
              <td className="text-right tabular-nums">{tal(x.lador)}</td><td className="text-right tabular-nums">{tal(x.dagliga)}</td>
              <td className="text-right tabular-nums">{x.sen ?? "ingen känd tid"}</td>
            </tr>
          ))}
        </tbody>
      </Ram>
      {visa.length > 0 && (
        <>
          <h3 className="mt-6">{tal(utan.length)} orter utan daglig låda</h3>
          <Ram rubrik={`Utan daglig låda, ${l.namn}`}>
            <thead>
              <tr>
                <th scope="col">Tätort</th><th scope="col">Kommun</th><th scope="col" className="text-right">Invånare</th>
                <th scope="col" className="text-right">Lådor</th><th scope="col" className="text-right">Ortens sista tömning</th><th scope="col">Närmaste dagliga (från ortens mitt)</th>
              </tr>
            </thead>
            <tbody data-lista="platser">
              {visa.map((x) => (
                <tr key={x.kod}>
                  <td>{x.namn}</td><td>{lank(x.k)}</td><td className="text-right tabular-nums">{tal(x.bef)}</td>
                  <td className="text-right tabular-nums">{tal(x.lador)}</td>
                  <td className="text-right tabular-nums">{x.lador ? x.sen ?? "ingen känd tid" : "ingen låda"}</td>
                  <td>{x.narmastDaglig ? `${kmText(x.narmastDaglig.km)}, ${plats(x.narmastDaglig)}` : "ingen känd"}</td>
                </tr>
              ))}
            </tbody>
          </Ram>
          {utan.length > visa.length && <p className="mt-2 text-sm">Plus {tal(utan.length - visa.length)} {utan.length - visa.length === 1 ? "mindre ort" : "mindre orter"}.</p>}
        </>
      )}
      <p data-mall="gemensam" className="mt-2 text-sm text-muted-foreground">
        Källor: SCB 2025, PostNords lista. <a href="/om#kallor-tatorter">Om tätorterna</a>
      </p>
    </section>
  );
}

/** För test och granskning: hur många län varje meningstyp används på. */
/** Antal tätorter och hur många av dem som saknar daglig låda, per kommun (kolumner i länets kommuntabell). */
/** Räknas ur samma länsdata som avsnittet, så att kolumnerna summerar till avsnittets siffror. */
export function tatorterKommun(kod: string): { antal: number; utanDaglig: number } | null {
  const k = kommunPerKod.get(kod);
  const l = k ? LAN.find((x) => x.namn === k.lan) : undefined;
  const d = l ? data(l) : null;
  if (!d) return null;
  const t = d.orter.filter((x) => x.k.kommunkod === kod);
  return { antal: t.length, utanDaglig: t.filter((x) => !x.dagliga).length };
}

export const MENINGSTYPER = () => [...TILLATNA].reduce((m, x) => m.set(x.split("|")[0], (m.get(x.split("|")[0]) ?? 0) + 1), new Map<string, number>());
