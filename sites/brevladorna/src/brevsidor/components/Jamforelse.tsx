// Kommunen jämförd med länet och landet, räknat ur datan (brevlådor, ombud och invånare i kommuner.json).
// Meningarna väljs efter vad siffrorna visar (tätare eller glesare, bäst eller sämst i länet, lördagstömning eller
// inte), så att två kommunsidor skiljer sig åt i sak och inte bara i ortnamn.
import type { ReactNode } from "react";
import type { Brevlada, Kommun, Ombud } from "../data/types";
import { KOMMUNER, ladorI, harTid, namnPa, vidText, kommunUrl as ladUrl } from "./brevlada/data";
import { ombudI, kommunUrl as ombudUrl } from "./postombud/data";
import { NATVERK_NAMN, visningsnamn } from "./postombud/tid";
import { minuter, sistaTid, tidLista } from "./brevlada/tid";
import { officielltAntal } from "./Lokalt";

// ------------------------------------------------------------ hjälpfunktioner
const tal = (n: number) => n.toLocaleString("sv-SE").replace(/ /g, " ");
const lador = (n: number) => `${tal(n)} ${n === 1 ? "brevlåda" : "brevlådor"}`;
const dec = (n: number) => (n >= 10 ? tal(Math.round(n)) : n.toFixed(1).replace(".", ","));
const pct = (del: number, hel: number) => (hel ? (100 * del) / hel : 0);
const pctText = (p: number) => `${Math.round(p)} %`;
const per10k = (n: number, inv: number | null | undefined) => (inv ? (n * 10000) / inv : null);
const forstaTid = (v: string | null) => tidLista(v)[0] ?? null;
const kmText = (km: number) => (km < 10 ? km.toFixed(1).replace(".", ",") : tal(Math.round(km)));
const lista = (x: string[]) => (x.length <= 1 ? x.join("") : `${x.slice(0, -1).join(", ")} och ${x[x.length - 1]}`);
const spann = (fran: string, till: string) => {
  const m = minuter(till) - minuter(fran);
  const h = Math.floor(m / 60), r = m % 60;
  return h ? `${h} timmar${r ? ` och ${r} minuter` : ""}` : `${r} minuter`;
};
const centrum = (p: { lat: number; lon: number }[]) => (p.length ? { lat: p.reduce((s, x) => s + x.lat, 0) / p.length, lon: p.reduce((s, x) => s + x.lon, 0) / p.length } : null);
const km = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => Math.hypot((a.lat - b.lat) * 111, (a.lon - b.lon) * 111 * Math.cos((a.lat * Math.PI) / 180));

/** "dubbelt så många som", "27 % fler än", "ungefär lika många som", "en tredjedel färre än". */
function jamfor(v: number, ref: number): string {
  if (!ref) return "att jämföra med";
  const r = v / ref;
  if (r >= 2.8) return `${dec(r)} gånger så många som`;
  if (r >= 1.85) return "ungefär dubbelt så många som";
  if (r >= 1.08) return `${Math.round((r - 1) * 100)} % fler än`;
  if (r > 0.93) return "ungefär lika många som";
  if (r > 0.6) return `${Math.round((1 - r) * 100)} % färre än`;
  if (r > 0.4) return "ungefär hälften så många som";
  return `bara en ${r > 0.28 ? "tredjedel" : "bråkdel"} så många som`;
}
/** Skillnad i procentenheter: "8 procentenheter högre än". */
function enheter(p: number, ref: number): string {
  const d = Math.round(p - ref);
  if (Math.abs(d) <= 1) return "i nivå med";
  return `${Math.abs(d)} procentenheter ${d > 0 ? "högre" : "lägre"} än`;
}
function placering(varde: number, alla: number[], hogtArBra = true): { plats: number; av: number; text: string } {
  const s = [...alla].sort((a, b) => (hogtArBra ? b - a : a - b));
  const plats = s.findIndex((x) => (hogtArBra ? x <= varde : x >= varde)) + 1;
  const av = s.length;
  const text = plats === 1 ? "högst i länet" : plats === av ? "lägst i länet" : plats <= Math.ceil(av / 3) ? `bland de högsta i länet (plats ${plats} av ${av})` : plats > av - Math.ceil(av / 3) ? `bland de lägsta i länet (plats ${plats} av ${av})` : `i mitten av länet (plats ${plats} av ${av})`;
  return { plats, av, text };
}

// ------------------------------------------------------------ aggregat för län och land
type Agg = { lador: number; medTid: number; lordag: number; ombud: number; inv: number; invLador: number; invOmbud: number; natverk: Record<string, number>; paketbox: number; medTider: number };
function agg(ks: Kommun[]): Agg {
  const a: Agg = { lador: 0, medTid: 0, lordag: 0, ombud: 0, inv: 0, invLador: 0, invOmbud: 0, natverk: {}, paketbox: 0, medTider: 0 };
  for (const k of ks) {
    const l = ladorI(k.kommunkod), o = ombudI(k.kommunkod);
    a.lador += l.length;
    a.medTid += l.filter(harTid).length;
    a.lordag += l.filter((b) => b.tomning.lordag).length;
    a.ombud += o.length;
    a.paketbox += o.filter((x) => x.typ === "paketbox").length;
    a.medTider += o.filter((x) => x.oppettider).length;
    for (const x of o) a.natverk[x.natverk] = (a.natverk[x.natverk] ?? 0) + 1;
    if (k.invanare) { a.inv += k.invanare; a.invLador += l.length; a.invOmbud += o.length; }
  }
  return a;
}
const LAND = agg(KOMMUNER);
const lanCache = new Map<string, Agg>();
const lanAgg = (lan: string) => {
  let a = lanCache.get(lan);
  if (!a) { a = agg(KOMMUNER.filter((k) => k.lan === lan)); lanCache.set(lan, a); }
  return a;
};
const lanKommuner = (k: Kommun) => KOMMUNER.filter((x) => x.lan === k.lan);

// Alla lådor med tid och position, för närmaste sena låda och lördagslåda i en annan kommun.
const ALLA_LADOR: Brevlada[] = KOMMUNER.flatMap((k) => ladorI(k.kommunkod));
const SENA = ALLA_LADOR.filter((b) => (sistaTid(b.tomning.vardag) ?? "") >= "16:00");
const LORDAG = ALLA_LADOR.filter((b) => b.tomning.lordag);
const DAGLIGA = ALLA_LADOR.filter((b) => b.daglig && b.tomning.vardag);
function narmastUtanfor(k: Kommun, kandidater: Brevlada[], fran: { lat: number; lon: number }) {
  let best: Brevlada | null = null, bd = Infinity;
  for (const b of kandidater) {
    if (b.kommunkod === k.kommunkod) continue;
    const d = km(fran, b);
    if (d < bd) { bd = d; best = b; }
  }
  // Längre bort än 40 km hjälper inte den som ska posta ett brev, så då nämns ingen låda.
  return best && bd <= 40 ? { b: best, km: bd, kommun: KOMMUNER.find((x) => x.kommunkod === best!.kommunkod) } : null;
}

function Ruta({ id, rubrik, children }: { id: string; rubrik: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="prosa">
      <h2 id={id}>{rubrik}</h2>
      {children}
    </section>
  );
}

/** "vid Storgatan 3 i Ödåkra (Helsingborg)", eller "vid ICA i Sjöbo" med länk på orten när ort och kommun heter likadant. */
function VarLada({ b, kommun }: { b: Brevlada; kommun?: Kommun }) {
  const lank = kommun ? <a href={ladUrl(kommun)}>{kommun.namn}</a> : null;
  if (!b.ort) return <>{vidText(b)}{lank ? <> i {lank}</> : null}</>;
  if (kommun && kommun.namn === b.ort) return <>{vidText(b)} i {lank}</>;
  return <>{vidText(b)} i {b.ort}{lank ? <> ({lank})</> : null}</>;
}

// ------------------------------------------------------------ brevlådesidan
// "Missat tömningen?": lördag, närmaste sena låda och ombud. Antal, orter och tider per dag står på kommunsidan.
// Ägarens beslut 2026-11-28: ingen täthets- eller rangstatistik (per 10 000 invånare, procent mot landet,
// placering i länet). Den fyller ut utan att hjälpa någon att posta ett brev.
export function BrevladaJamforelse({ k }: { k: Kommun }) {
  const l = ladorI(k.kommunkod);
  if (!l.length) return null;
  const o = ombudI(k.kommunkod);
  const L = lanAgg(k.lan);
  const flerILanet = lanKommuner(k).length > 1;
  const meningar: ReactNode[] = [];
  const senaste = l.map((b) => sistaTid(b.tomning.vardag)).filter((t): t is string => !!t).sort().pop();

  // Lördag
  const lor = l.filter((b) => b.tomning.lordag);
  const mitt = centrum(l);
  if (lor.length) {
    const senLor = lor.map((b) => sistaTid(b.tomning.lordag)!).sort().pop()!;
    meningar.push(
      <p key="lordag">
        På lördagar töms {lor.length === 1 ? "en av lådorna" : `${tal(lor.length)} av lådorna`} i {k.namn}, den sista kl. {senLor}.
        {flerILanet && L.lordag > lor.length ? ` I hela ${k.lan} har ${tal(L.lordag)} lådor lördagstömning.` : ""}
      </p>,
    );
  } else if (mitt) {
    // PostNords lista har inga lördagstider. Den som missat en låda som inte töms i dag behöver i stället en låda som töms varje vardag.
    const egna = l.filter((b) => b.daglig && b.tomning.vardag);
    const inne = egna.map((b) => ({ b, km: km(mitt, b) })).sort((a, b) => a.km - b.km)[0];
    const ute = inne ? null : narmastUtanfor(k, DAGLIGA, mitt);
    if (inne || ute) meningar.push(
      <p key="daglig">
        {inne
          ? (egna.length === 1
            ? <>Töms inte din låda i dag? Den enda lådan i {k.namn} som töms varje vardag står <VarLada b={inne.b} /> och töms kl. {sistaTid(inne.b.tomning.vardag)}.</>
            : <>Töms inte din låda i dag? Av de {tal(egna.length)} lådor i {k.namn} som töms varje vardag står den <VarLada b={inne.b} /> närmast mitten av kommunens lådor. Den töms kl. {sistaTid(inne.b.tomning.vardag)}.</>)
          : <>Ingen låda i {k.namn} töms varje vardag. Närmast är lådan <VarLada b={ute!.b} kommun={ute!.kommun} />, ungefär {kmText(ute!.km)} km bort, som töms varje vardag kl. {sistaTid(ute!.b.tomning.vardag)}.</>}
      </p>,
    );
  }

  // Närmaste sena låda i en annan kommun
  if (mitt) {
    const egnaSena = l.filter((b) => (sistaTid(b.tomning.vardag) ?? "") >= "16:00").length;
    const n = narmastUtanfor(k, SENA, mitt);
    if (n) {
      const dar = <VarLada b={n.b} kommun={n.kommun} />;
      meningar.push(
        <p key="sen">
          {egnaSena
            ? <>Kl. 16 eller senare töms {egnaSena === 1 ? "en låda" : `${tal(egnaSena)} lådor`} i {k.namn}. Utanför kommunen töms lådan {dar} kl. {sistaTid(n.b.tomning.vardag)}, ungefär {kmText(n.km)} km bort.</>
            : <>Ingen låda i {k.namn} töms så sent som kl. 16. Närmast med sen tömning är lådan {dar}: kl. {sistaTid(n.b.tomning.vardag)}, ungefär {kmText(n.km)} km bort.</>}
        </p>,
      );
    }
  }

  // Ombud, kort (detaljerna finns på ombudssidan)
  meningar.push(
    <p key="ombud">
      {o.length
        ? <>Ska du skicka paket eller rekommenderat brev har kartan {o.length === 1 ? `en plats för paket i ${k.namn}` : `${tal(o.length)} platser för paket i ${k.namn}, räknat på postombud, paketboxar och företagscenter`}. Adress och öppettider står under <a href={ombudUrl(k)}>postombud i {k.namn}</a>.</>
        : <>Postombud i {k.namn} saknas ännu på kartan. Se <a href={ombudUrl(k)}>ombuden i resten av länet</a>.</>}
    </p>,
  );

  return <Ruta id="jamforelse" rubrik={senaste ? `Missat sista tömningen kl. ${senaste} i ${k.namn}?` : `Sena lådor och ombud kring ${k.namn}`}>{meningar}</Ruta>;
}

// ------------------------------------------------------------ ombudssidan
export function OmbudJamforelse({ k }: { k: Kommun }) {
  const o = ombudI(k.kommunkod);
  if (!o.length) return null;
  const l = ladorI(k.kommunkod);
  const L = lanAgg(k.lan);
  const lk = lanKommuner(k);
  const lanNamn = k.lan;
  const meningar: ReactNode[] = [];

  // Ägarens beslut 2026-11-28: ingen täthets-, andels- eller rangstatistik mot län och land (se brevlådesidan ovan).
  const tider = o.filter((x) => x.oppettider).length;
  meningar.push(
    <p key="box">
      {tider ? `${tal(tider)} av de ${tal(o.length)} platserna har öppettider i kartdatan.` : "Kartdatan saknar öppettider för samtliga platser här, så kolla fraktbolagets app innan du går dit."}
    </p>,
  );

  // Öppettider: tidigast öppet och längst öppet på vardagar
  const vardag = o
    .map((x) => ({ x, t: x.oppettider?.mon ?? "" }))
    .map(({ x, t }) => ({ x, iv: [...t.matchAll(/(\d{2}:\d{2})-(\d{2}:\d{2})/g)].map((m) => [m[1], m[2]] as const) }))
    .filter((y) => y.iv.length && !(y.iv[0][0] === "00:00" && y.iv[y.iv.length - 1][1] === "24:00"));
  if (vardag.length >= 2) {
    const namn = (x: Ombud) => `${visningsnamn(x.namn, x.typ, x.natverk)}${x.adress ? ` på ${x.adress}` : x.ort && x.ort !== k.namn ? ` i ${x.ort}` : ""}`;
    const tidig = [...vardag].sort((a, b) => a.iv[0][0].localeCompare(b.iv[0][0]))[0];
    const sen = [...vardag].sort((a, b) => b.iv[b.iv.length - 1][1].localeCompare(a.iv[a.iv.length - 1][1]))[0];
    meningar.push(
      <p key="oppet">
        {tidig.x === sen.x
          ? <>{namn(tidig.x)} öppnar först och stänger sist på måndagar, kl. {tidig.iv[0][0]}–{sen.iv[sen.iv.length - 1][1]}.</>
          : <>Måndagar öppnar {namn(tidig.x)} först, kl. {tidig.iv[0][0]}, och {namn(sen.x)} stänger sist, kl. {sen.iv[sen.iv.length - 1][1]}. Jämförelsen gäller de {tal(vardag.length)} platser som har tider i kartdatan.</>}
      </p>,
    );
  }

  // Orter
  const perOrt = [...o.reduce((m, x) => (x.ort ? m.set(x.ort, (m.get(x.ort) ?? 0) + 1) : m), new Map<string, number>())].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "sv"));
  if (perOrt.length >= 2) {
    const ensamma = perOrt.filter(([, n]) => n === 1).map(([x]) => x);
    meningar.push(
      <p key="orter">
        {perOrt[0][0]} har flest platser ({tal(perOrt[0][1])}){perOrt[1] ? `, därefter ${perOrt[1][0]} (${tal(perOrt[1][1])})` : ""}, av totalt {tal(perOrt.length)} orter.
        {ensamma.length ? (ensamma.length > 3 ? ` ${tal(ensamma.length)} orter har en plats var, till exempel ${lista(ensamma.slice(0, 3))}.` : ensamma.length === 1 ? ` I ${ensamma[0]} finns en enda plats.` : ` ${lista(ensamma)} har en plats var.`) : ""}
      </p>,
    );
  }

  // Brevlådor, kort
  const senast = l.map((b) => sistaTid(b.tomning.vardag)).filter((t): t is string => !!t).sort().pop();
  meningar.push(
    <p key="brev">
      {l.length
        ? <>Vanliga brev kan du lägga på en låda i stället. Kartan har {tal(l.length)} brevlådor i {k.namn}{senast ? `, och den sista vardagstömningen är kl. ${senast}` : ""} (<a href={ladUrl(k)}>brevlådor i {k.namn}</a>).</>
        : <>Brevlådorna i {k.namn} saknas ännu på kartan. Se <a href={ladUrl(k)}>lådorna i resten av länet</a>.</>}
    </p>,
  );

  return <Ruta id="jamforelse" rubrik={`${tal(o.length)} ${o.length === 1 ? "plats" : "platser"} i ${k.namn}: öppettider och orter`}>{meningar}</Ruta>;
}

/** Hur stor del av de väntade paketpunkterna kartan visar, räknat från PTS siffra för landet och kommunens invånare. */
export function forvantadeOmbud(k: Kommun, ptsTotalt: number): { vantat: number; andel: number } | null {
  const inv = KOMMUNER.reduce((s, x) => s + (x.invanare ?? 0), 0);
  if (!k.invanare || !inv) return null;
  const vantat = Math.round((ptsTotalt * k.invanare) / inv);
  return { vantat, andel: pct(ombudI(k.kommunkod).length, vantat) };
}

export type { Ombud };
export { namnPa };
