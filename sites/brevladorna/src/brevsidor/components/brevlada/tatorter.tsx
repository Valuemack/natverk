// Tätorterna i en kommun: SCB:s tätorter och småorter 2025 (CC0) kopplade till PostNords brevlådor och ombuden.
// Data: src/content/brevsidor/data/tatorter.json, skapad av scripts/scb-tatorter.mjs.
// Texten bygger bara på det kommunens egna siffror visar. Ett påstående skrivs bara när datan bär det, och inget
// sägs om att ombud saknas (ombudsdatan är inte fullständig).
import type { Kommun } from "../../data/types";
import { Ram, tal } from "./ui";

type Tatort = {
  kod: string; namn: string; bef: number; delvis?: boolean; lador: number; dagliga: number; lordag: number; sen: string | null;
  ombud: number; paketskap: number;
  narmastLada: { km: number; adress: string | null; ort: string | null } | null;
  narmastDaglig: { km: number; adress: string | null; ort: string | null } | null;
};
type Kommundata = { tatorter: Tatort[]; smaorter: { antal: number; bef: number; medLada: number; befMedLada: number } };
type Fil = { kalla: string; referensdag: string; hamtad: string; kommuner: Record<string, Kommundata> };

const fil = Object.values(import.meta.glob<Fil>("/src/content/brevsidor/data/tatorter.json", { eager: true, import: "default" }))[0];
export const TATORTER: Fil | null = fil ?? null;
export const tatorterI = (kod: string): Kommundata | null => TATORTER?.kommuner[kod] ?? null;

// Samma format som tabellen över orter utan daglig låda: en decimal, alltid km.
const kmText = (k: number) => `${k.toFixed(1).replace(".", ",")} km`;
type Narmast = Map<string, { km: number; text: string }>;
const plats = (x: { adress: string | null; ort: string | null }) => [x.adress, x.ort].filter(Boolean).join(" i ") || "en låda utan känd adress";
const lista = (x: string[]) => (x.length <= 1 ? x.join("") : `${x.slice(0, -1).join(", ")} och ${x[x.length - 1]}`);
const perLada = (t: Tatort) => (t.lador ? Math.round(t.bef / t.lador) : null);

// Riket som jämförelse (räknas en gång ur samma fil).
const RIKET = (() => {
  const k = Object.values(TATORTER?.kommuner ?? {});
  const t = k.flatMap((x) => x.tatorter);
  const sm = k.map((x) => x.smaorter);
  const smAntal = sm.reduce((s, x) => s + x.antal, 0), smMed = sm.reduce((s, x) => s + x.medLada, 0);
  return { smAndel: smAntal ? smMed / smAntal : 0, utanDagligAndel: t.length ? t.filter((x) => !x.dagliga).length / t.length : 0 };
})();
const pctText = (x: number) => `${Math.round(x * 100)} procent`;

/**
 * Meningarna om kommunens tätorter. Varje möjlig iakttagelse får ett värde för hur mycket den sticker ut, och sidan
 * tar bara med de tre som säger mest om just den här kommunen. Därför handlar texterna om olika saker på olika sidor,
 * i stället för att samma meningar återkommer med nya siffror.
 */
function text(k: Kommun, d: Kommundata, ladorTotalt: number, nd: (x: Tatort) => { km: number; text: string } | null): string[] {
  const alla = d.tatorter;
  const t = alla.filter((x) => !x.delvis);
  const kand: { v: number; m: string }[] = [];
  if (!t.length) return [];
  const storst = t[0];
  const iTatort = alla.reduce((s, x) => s + x.lador, 0);
  // Byggspärr: lådorna i tätorterna kan aldrig vara fler än kommunens lådor.
  if (iTatort > ladorTotalt) throw new Error(`tatorter: ${k.namn} har ${iTatort} lådor i tätort men ${ladorTotalt} totalt`);
  if (t.length === 1) {
    kand.push({ v: 3, m: `${storst.namn} är kommunens enda tätort enligt SCB. Där bor ${tal(storst.bef)} personer, och ${tal(storst.lador)} av kommunens ${tal(ladorTotalt)} brevlådor står inom ortens gräns.` });
  } else if (ladorTotalt) {
    const andel = iTatort / ladorTotalt;
    if (Math.abs(andel - 0.55) >= 0.15) kand.push({ v: Math.abs(andel - 0.55) * 4, m: andel >= 0.55
      ? `${pctText(andel)} av lådorna i ${k.namn} står inne i någon av kommunens ${tal(t.length)} tätorter. I landet som helhet är andelen drygt hälften.`
      : `Bara ${pctText(andel)} av lådorna står inne i en tätort; resten är utspridda på landsbygden och i småorter. I hela landet står drygt hälften i tätorter.` });
  }
  const utanDaglig = t.filter((x) => !x.dagliga && x.narmastDaglig);
  const harDaglig = alla.some((x) => x.dagliga > 0);
  if (utanDaglig.length && harDaglig && utanDaglig[0].bef >= 1000) {
    const x = utanDaglig[0];
    kand.push({ v: 1 + Math.min(3, x.bef / 2000), m: `${x.namn}, med ${tal(x.bef)} invånare, har ingen låda som töms varje vardag. För ett brev som ska iväg samma dag är närmaste alternativ ${kmText(nd(x)!.km)} bort: ${nd(x)!.text}.` });
  } else if (utanDaglig.length && !harDaglig) {
    const x = [...utanDaglig].sort((a, b) => nd(a)!.km - nd(b)!.km)[0];
    kand.push({ v: 3.5, m: `Ingen av tätorterna har en daglig brevlåda. Kortast väg till en sådan har ${x.namn}, ${kmText(nd(x)!.km)} till ${nd(x)!.text}.` });
  }
  const utanLada = t.filter((x) => !x.lador && x.narmastLada);
  if (utanLada.length) {
    const x = utanLada[0];
    kand.push({ v: 3 + utanLada.length, m: utanLada.length === 1
      ? `${x.namn} är en tätort utan egen brevlåda. Den som bor där har ${kmText(x.narmastLada!.km)} fågelvägen till närmaste brevlåda, ${plats(x.narmastLada!)}.`
      : `${tal(utanLada.length)} tätorter saknar brevlåda helt: ${lista(utanLada.slice(0, 5).map((y) => `${y.namn} (${kmText(y.narmastLada!.km)} till närmaste brevlåda)`))}${utanLada.length > 5 ? " med flera" : ""}.` });
  }
  let tathet: { v: number; m: string } | null = null;
  const medLada = t.filter((x) => x.lador && x.bef >= 200);
  if (medLada.length >= 2) {
    const s = [...medLada].sort((a, b) => perLada(a)! - perLada(b)!);
    const tat = s[0], gles = s[s.length - 1], kvot = perLada(gles)! / perLada(tat)!;
    // Täthetsmeningen tas bara med när inget annat finns att säga, så att den inte står på varje sida (tabellen visar ändå invånare och lådor).
    if (kvot >= 3) tathet = ({ v: 0, m: `Tätheten skiljer mycket: i ${tat.namn} finns en låda per ${tal(perLada(tat)!)} invånare, i ${gles.namn} en per ${tal(perLada(gles)!)}.` });
  }
  const sen = t.filter((x) => x.sen).sort((a, b) => (b.sen! > a.sen! ? 1 : -1))[0];
  if (sen && sen !== storst && storst.sen && sen.sen! > storst.sen) {
    kand.push({ v: 2.2, m: `Vill du posta sent ska du inte till ${storst.namn}, där sista tömningen är kl. ${storst.sen}, utan till ${sen.namn} med tömning kl. ${sen.sen}.` });
  }
  const helt = t.filter((x) => x.lador >= 3 && x.dagliga === x.lador && x !== storst);
  if (helt.length) {
    kand.push({ v: 2.1, m: helt.length === 1
      ? `I ${helt[0].namn} töms alla ${tal(helt[0].lador)} lådor varje vardag, trots att orten bara har ${tal(helt[0].bef)} invånare.`
      : `I ${lista(helt.slice(0, 4).map((x) => x.namn))} töms varenda låda varje vardag.` });
  }
  const sd = storst.lador >= 5 ? storst.dagliga / storst.lador : null;
  if (sd !== null && (sd <= 0.15 || sd >= 0.75)) {
    kand.push({ v: 1.8, m: sd <= 0.15
      ? `Även i ${storst.namn}, den största tätorten, töms bara ${tal(storst.dagliga)} av ${tal(storst.lador)} lådor varje vardag.`
      : `I ${storst.namn} töms ${tal(storst.dagliga)} av ${tal(storst.lador)} lådor varje vardag, så där är det sällan långt till en låda som går i dag.` });
  }
  const lor = t.filter((x) => x.lordag > 0);
  if (lor.length && lor.length <= 3) {
    kand.push({ v: 1.6, m: `Lördagstömning finns bara i ${lista(lor.map((x) => x.namn))}.` });
  }
  const sm = d.smaorter;
  if (sm.antal >= 2) {
    const andel = sm.medLada / sm.antal;
    if (Math.abs(andel - RIKET.smAndel) >= 0.12) kand.push({ v: Math.abs(andel - RIKET.smAndel) * 3, m: sm.medLada === 0
      ? `I kommunens ${tal(sm.antal)} småorter, med ${tal(sm.bef)} invånare tillsammans, står ingen brevlåda.`
      : `${tal(sm.medLada)} av ${tal(sm.antal)} småorter har en låda inom sin gräns, ${andel > RIKET.smAndel ? "fler" : "färre"} än i landet i stort, där andelen är ${pctText(RIKET.smAndel)}.` });
  }
  if (!kand.length && tathet) kand.push(tathet);
  return kand.sort((a, b) => b.v - a.v).slice(0, 3).map((x) => x.m);
}

export function TatorterAvsnitt({ k, ladorTotalt, utanDaglig }: { k: Kommun; ladorTotalt: number; utanDaglig: Narmast }) {
  const d = tatorterI(k.kommunkod);
  if (!d || !d.tatorter.length || !TATORTER) return null;
  // En ort som också finns i tabellen över orter utan daglig låda får exakt samma svar här.
  const nd = (x: Tatort) => utanDaglig.get(x.namn) ?? (x.narmastDaglig ? { km: x.narmastDaglig.km, text: plats(x.narmastDaglig) } : null);
  const meningar = text(k, d, ladorTotalt, nd);
  return (
    <section aria-labelledby="tatorter">
      <h2 id="tatorter">Tätorterna i {k.namn}</h2>
      {meningar.map((m) => <p key={m} className="mt-3">{m}</p>)}
      <Ram rubrik={`Tätorter i ${k.namn} och deras brevlådor`}>
        <thead>
          <tr>
            <th scope="col">Tätort</th><th scope="col" className="text-right">Invånare</th><th scope="col" className="text-right">Lådor</th>
            <th scope="col" className="text-right">Varje vardag</th><th scope="col" className="text-right">Sist</th>
            <th scope="col">Närmaste dagliga, om ingen finns</th>
          </tr>
        </thead>
        <tbody data-lista="platser">
          {d.tatorter.map((x) => (
            <tr key={x.kod}>
              <td>{x.namn}{x.delvis ? `, den del som ligger i ${k.namn}` : ""}</td>
              <td className="text-right tabular-nums">{x.delvis ? "–" : tal(x.bef)}</td>
              <td className="text-right tabular-nums">{tal(x.lador)}</td>
              <td className="text-right tabular-nums">{tal(x.dagliga)}</td>
              <td className="text-right tabular-nums">{x.sen ?? "–"}</td>
              <td>{!x.dagliga && nd(x) ? `${kmText(nd(x)!.km)}, ${nd(x)!.text}` : "–"}</td>
            </tr>
          ))}
        </tbody>
      </Ram>
      <p data-mall="gemensam" className="mt-2 text-sm text-muted-foreground">
        Tätorter och invånare: SCB, statistiska tätorter och småorter 2025 (öppna data, CC0). Lådorna: PostNords brevlådelista. Avstånd fågelvägen inom kommunen, från ortens närmaste låda eller, om orten saknar låda, från tätortens mitt.
      </p>
    </section>
  );
}
