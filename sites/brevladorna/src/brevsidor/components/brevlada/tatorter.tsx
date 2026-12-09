// Tätorterna i en kommun: SCB:s tätorter och småorter 2025 (CC0) kopplade till PostNords brevlådor och ombuden.
// Data: src/content/brevsidor/data/tatorter.json, skapad av scripts/scb-tatorter.mjs.
// Texten bygger bara på det kommunens egna siffror visar. Ett påstående skrivs bara när datan bär det, och inget
// sägs om att ombud saknas (ombudsdatan är inte fullständig).
import type { Kommun } from "../../data/types";
import { Fakta, Ram, tal } from "./ui";
import { KOMMUNER, harSida, ladorI } from "./data";

type Tatort = {
  kod: string; namn: string; bef: number; delvis?: boolean; lador: number; dagliga: number; lordag: number; sen: string | null;
  ombud: number; paketskap: number; bring?: number;
  narmastLada: { km: number; adress: string | null; ort: string | null } | null;
  narmastDaglig: { km: number; adress: string | null; ort: string | null } | null;
};
type Kommundata = { tatorter: Tatort[]; smaorter: { antal: number; bef: number; medLada: number; befMedLada: number } };
type Fil = { kalla: string; referensdag: string; hamtad: string; kommuner: Record<string, Kommundata> };

const fil = Object.values(import.meta.glob<Fil>("/src/content/brevsidor/data/tatorter.json", { eager: true, import: "default" }))[0];
export const TATORTER: Fil | null = fil ?? null;
export const tatorterI = (kod: string): Kommundata | null => TATORTER?.kommuner[kod] ?? null;
// Tätorter som sträcker sig över en kommungräns. SCB anger invånarna för hela orten, så de kan inte summeras per kommun.
const DELADE = new Set(Object.values(TATORTER?.kommuner ?? {}).flatMap((d) => d.tatorter.filter((x) => x.delvis).map((x) => x.kod)));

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
type K = { typ: string; v: number; m: string };

function kandidater(k: Kommun, d: Kommundata, ladorTotalt: number, nd: (x: Tatort) => { km: number; text: string } | null): K[] {
  const alla = d.tatorter;
  const t = alla.filter((x) => !x.delvis);
  const kand: K[] = [];
  if (!t.length) return [];
  const storst = t[0];
  const iTatort = alla.reduce((s, x) => s + x.lador, 0);
  const delar = alla.filter((x) => x.delvis);
  // Byggspärr: lådorna i tätorterna kan aldrig vara fler än kommunens lådor.
  if (iTatort > ladorTotalt) throw new Error(`tatorter: ${k.namn} har ${iTatort} lådor i tätort men ${ladorTotalt} totalt`);
  if (t.length === 1) {
    kand.push({ typ: "enda", v: 3, m: `${storst.namn} är kommunens enda tätort enligt SCB. Där bor ${tal(storst.bef)} personer, och ${tal(storst.lador)} av kommunens ${tal(ladorTotalt)} brevlådor står inom ortens gräns.` });
  } else if (ladorTotalt) {
    const andel = iTatort / ladorTotalt;
    if (Math.abs(andel - 0.55) >= 0.15) kand.push({ typ: andel >= 0.55 ? "andel-hog" : "andel-lag", v: Math.abs(andel - 0.55) * 4, m: andel >= 0.55
      ? `${pctText(andel)} av lådorna i ${k.namn} står inne i ${delar.length ? `en tätort, räknat med de delar av ${lista(delar.map((x) => x.namn))} som ligger i kommunen` : `någon av kommunens ${tal(t.length)} tätorter`}. I landet som helhet är andelen drygt hälften.`
      : `Bara ${pctText(andel)} av lådorna står inne i en tätort; resten är utspridda på landsbygden och i småorter. I hela landet står drygt hälften i tätorter.` });
  }
  // Dagliga lådor inne i tätorterna mot utanför dem (kommunens lådor ur PostNords lista).
  const dagTot = ladorI(k.kommunkod).filter((b) => b.daglig).length;
  const dagIn = alla.reduce((s, x) => s + x.dagliga, 0), ute = ladorTotalt - iTatort, dagUte = dagTot - dagIn;
  if (iTatort >= 5 && ute >= 5 && dagUte >= 0 && Math.abs(dagIn / iTatort - dagUte / ute) >= 0.1) {
    kand.push({ typ: "daglig-inne-ute", v: Math.abs(dagIn / iTatort - dagUte / ute) * 3, m: `I tätorterna töms ${tal(dagIn)} av ${tal(iTatort)} lådor varje vardag, utanför dem ${tal(dagUte)} av ${tal(ute)}.` });
  }
  const utanDaglig = t.filter((x) => !x.dagliga && x.narmastDaglig);
  const harDaglig = alla.some((x) => x.dagliga > 0);
  if (utanDaglig.length && harDaglig && utanDaglig[0].bef >= 1000) {
    const x = utanDaglig[0];
    kand.push({ typ: "utan-daglig", v: 1 + Math.min(3, x.bef / 2000), m: `${x.namn}, med ${tal(x.bef)} invånare, har ingen låda som töms varje vardag. För ett brev som ska iväg samma dag är närmaste alternativ ${kmText(nd(x)!.km)} bort: ${nd(x)!.text}.` });
  } else if (utanDaglig.length && !harDaglig) {
    const x = [...utanDaglig].sort((a, b) => nd(a)!.km - nd(b)!.km)[0];
    kand.push({ typ: "ingen-daglig", v: 3.5, m: `Ingen av tätorterna har en daglig brevlåda. Kortast väg till en sådan har ${x.namn}, ${kmText(nd(x)!.km)} till ${nd(x)!.text}.` });
  }
  const utanLada = t.filter((x) => !x.lador && x.narmastLada);
  if (utanLada.length) {
    const x = utanLada[0];
    kand.push({ typ: utanLada.length === 1 ? "utan-lada-en" : "utan-lada-flera", v: 3 + utanLada.length, m: utanLada.length === 1
      ? `${x.namn} är en tätort utan egen brevlåda. Den som bor där har ${kmText(x.narmastLada!.km)} fågelvägen till närmaste brevlåda, ${plats(x.narmastLada!)}.`
      : `${tal(utanLada.length)} tätorter saknar brevlåda helt: ${lista(utanLada.slice(0, 5).map((y) => `${y.namn} (${kmText(y.narmastLada!.km)} till närmaste brevlåda)`))}${utanLada.length > 5 ? " med flera" : ""}.` });
  }
  let tathet: K | null = null;
  const medLada = t.filter((x) => x.lador && x.bef >= 200);
  if (medLada.length >= 2) {
    const s = [...medLada].sort((a, b) => perLada(a)! - perLada(b)!);
    const tat = s[0], gles = s[s.length - 1], kvot = perLada(gles)! / perLada(tat)!;
    // Täthetsmeningen tas bara med när inget annat finns att säga, så att den inte står på varje sida (tabellen visar ändå invånare och lådor).
    if (kvot >= 3) tathet = ({ typ: "tathet", v: 0, m: `Tätheten skiljer mycket: i ${tat.namn} finns en låda per ${tal(perLada(tat)!)} invånare, i ${gles.namn} en per ${tal(perLada(gles)!)}.` });
  }
  const sen = t.filter((x) => x.sen).sort((a, b) => (b.sen! > a.sen! ? 1 : -1))[0];
  if (sen && sen !== storst && storst.sen && sen.sen! > storst.sen) {
    kand.push({ typ: "sen-annan", v: 2.2, m: `Vill du posta sent ska du inte till ${storst.namn}, där sista tömningen är kl. ${storst.sen}, utan till ${sen.namn} med tömning kl. ${sen.sen}.` });
  }
  const helt = t.filter((x) => x.lador >= 3 && x.dagliga === x.lador && x !== storst);
  if (helt.length) {
    kand.push({ typ: helt.length === 1 ? "helt-en" : "helt-flera", v: 2.1, m: helt.length === 1
      ? `I ${helt[0].namn} töms alla ${tal(helt[0].lador)} lådor varje vardag, trots att orten bara har ${tal(helt[0].bef)} invånare.`
      : `I ${lista(helt.slice(0, 4).map((x) => x.namn))} töms varenda låda varje vardag.` });
  }
  const sd = storst.lador >= 5 ? storst.dagliga / storst.lador : null;
  if (sd !== null && (sd <= 0.15 || sd >= 0.75)) {
    kand.push({ typ: sd <= 0.15 ? "storst-fa" : "storst-manga", v: 1.8, m: sd <= 0.15
      ? `Även i ${storst.namn}, den största tätorten, töms bara ${tal(storst.dagliga)} av ${tal(storst.lador)} lådor varje vardag.`
      : `I ${storst.namn} töms ${tal(storst.dagliga)} av ${tal(storst.lador)} lådor varje vardag, så där är det sällan långt till en låda som går i dag.` });
  }
  const lor = t.filter((x) => x.lordag > 0);
  if (lor.length && lor.length <= 3) {
    kand.push({ typ: "lordag", v: 1.6, m: `Lördagstömning finns bara i ${lista(lor.map((x) => x.namn))}.` });
  }
  const sm = d.smaorter;
  if (sm.antal >= 2) {
    const andel = sm.medLada / sm.antal;
    if (Math.abs(andel - RIKET.smAndel) >= 0.12) kand.push({ typ: sm.medLada === 0 ? "sma-ingen" : "sma-andel", v: Math.abs(andel - RIKET.smAndel) * 3, m: sm.medLada === 0
      ? `I kommunens ${tal(sm.antal)} småorter, med ${tal(sm.bef)} invånare tillsammans, står ingen brevlåda.`
      : `${tal(sm.medLada)} av ${tal(sm.antal)} småorter har en låda inom sin gräns, ${andel > RIKET.smAndel ? "fler" : "färre"} än i landet i stort, där andelen är ${pctText(RIKET.smAndel)}.` });
  }
  if (!kand.length && tathet) kand.push(tathet);
  return kand;
}

// Ägarens regel 2026-12-09: samma meningstyp på högst cirka 3 % av sidorna. Varje kandidat har en typ i koden, och
// bland kommunerna med egen sida får bara de fyra där typen säger mest (högst värde) använda den.
const MAX_PER_TYP = 4;
let tillatna: Set<string> | null = null;
function tillatet(kod: string, typ: string): boolean {
  if (!tillatna) {
    const alla: { kod: string; typ: string; v: number }[] = [];
    for (const k of KOMMUNER.filter(harSida)) {
      const d = tatorterI(k.kommunkod);
      if (!d || !d.tatorter.length) continue;
      const nd = (x: Tatort) => (x.narmastDaglig ? { km: x.narmastDaglig.km, text: plats(x.narmastDaglig) } : null);
      for (const c of kandidater(k, d, ladorI(k.kommunkod).length, nd)) alla.push({ kod: k.kommunkod, typ: c.typ, v: c.v });
    }
    // Starkast först, i varv: först en mening per sida, sedan en andra och en tredje, så att en sida med svagare värden
    // inte blir helt utan när typen fylls.
    tillatna = new Set();
    const perTyp = new Map<string, number>(), perSida = new Map<string, number>();
    alla.sort((a, b) => b.v - a.v || a.kod.localeCompare(b.kod) || a.typ.localeCompare(b.typ));
    // I första varvet väljer sidorna med minst att välja på först.
    const antal = new Map<string, number>();
    for (const c of alla) antal.set(c.kod, (antal.get(c.kod) ?? 0) + 1);
    const forsta = [...alla].sort((a, b) => antal.get(a.kod)! - antal.get(b.kod)! || b.v - a.v || a.kod.localeCompare(b.kod) || a.typ.localeCompare(b.typ));
    for (let varv = 1; varv <= 3; varv++) for (const c of varv === 1 ? forsta : alla) {
      if (tillatna.has(`${c.typ}|${c.kod}`) || (perTyp.get(c.typ) ?? 0) >= MAX_PER_TYP || (perSida.get(c.kod) ?? 0) >= varv) continue;
      tillatna.add(`${c.typ}|${c.kod}`);
      perTyp.set(c.typ, (perTyp.get(c.typ) ?? 0) + 1);
      perSida.set(c.kod, (perSida.get(c.kod) ?? 0) + 1);
    }
    // En sida som ändå blev utan mening tar en plats från en sida som har två eller fler (den svagaste i typen).
    for (const kod of [...new Set(alla.map((c) => c.kod))].filter((x) => !perSida.get(x))) {
      for (const c of alla.filter((x) => x.kod === kod)) {
        const innehavare = alla.filter((x) => x.typ === c.typ && x.kod !== kod && tillatna!.has(`${x.typ}|${x.kod}`)).sort((a, b) => a.v - b.v);
        const givare = innehavare.find((x) => perSida.get(x.kod)! >= 2);
        // Annars en innehavare som kan byta till en annan av sina typer där det finns plats kvar.
        const flytt = givare ? null : innehavare.map((x) => ({ x, ny: alla.find((y) => y.kod === x.kod && y.typ !== x.typ && !tillatna!.has(`${y.typ}|${y.kod}`) && (perTyp.get(y.typ) ?? 0) < MAX_PER_TYP) })).find((z) => z.ny);
        if (!givare && !flytt) continue;
        if (givare) { tillatna.delete(`${givare.typ}|${givare.kod}`); perSida.set(givare.kod, perSida.get(givare.kod)! - 1); }
        else { tillatna.delete(`${flytt!.x.typ}|${flytt!.x.kod}`); tillatna.add(`${flytt!.ny!.typ}|${flytt!.x.kod}`); perTyp.set(flytt!.ny!.typ, (perTyp.get(flytt!.ny!.typ) ?? 0) + 1); }
        tillatna.add(`${c.typ}|${kod}`);
        perSida.set(kod, 1);
        break;
      }
    }
  }
  return tillatna.has(`${typ}|${kod}`);
}

function text(k: Kommun, d: Kommundata, ladorTotalt: number, nd: (x: Tatort) => { km: number; text: string } | null): string[] {
  return kandidater(k, d, ladorTotalt, nd).filter((c) => tillatet(k.kommunkod, c.typ)).sort((a, b) => b.v - a.v).slice(0, 3).map((x) => x.m);
}

export function TatorterAvsnitt({ k, ladorTotalt, utanDaglig, senaste }: { k: Kommun; ladorTotalt: number; utanDaglig: Narmast; senaste: string | null }) {
  const d = tatorterI(k.kommunkod);
  if (!d || !d.tatorter.length || !TATORTER) return null;
  // En ort som också finns i tabellen över orter utan daglig låda får exakt samma svar här.
  const nd = (x: Tatort) => utanDaglig.get(x.namn) ?? (x.narmastDaglig ? { km: x.narmastDaglig.km, text: plats(x.narmastDaglig) } : null);
  const meningar = text(k, d, ladorTotalt, nd);
  // Nyckeltalen som faktarader: de gäller alla kommuner, medan meningarna ovan bara tas med där de sticker ut.
  const t = d.tatorter.filter((x) => !x.delvis);
  const delade = d.tatorter.filter((x) => x.delvis || DELADE.has(x.kod)).length;
  const iTatort = d.tatorter.reduce((n, x) => n + x.lador, 0);
  const dagIn = d.tatorter.reduce((n, x) => n + x.dagliga, 0);
  const dagTot = ladorI(k.kommunkod).filter((b) => b.daglig).length;
  const hela = t.filter((x) => !DELADE.has(x.kod));
  const helaBef = hela.reduce((n, x) => n + x.bef, 0);
  const utanD = t.filter((x) => !x.dagliga).length;
  const utanL = t.filter((x) => !x.lador).map((x) => (x.narmastLada ? `${x.namn} (${kmText(x.narmastLada.km)} till närmaste)` : x.namn));
  const ensamUtan = utanL.length === 1 ? t.find((x) => !x.lador) : undefined;
  const sm = d.smaorter;
  // Tätorten med längst väg till en låda som töms varje vardag (samma avstånd som i tabellen nedan).
  // Sista tömningen inne i en tätort, med de delar av delade tätorter som ligger i kommunen (samma lådor som titelns tid räknas på).
  const senT = [...d.tatorter].filter((x) => x.sen).sort((a, b) => (b.sen! > a.sen! ? 1 : b.sen! < a.sen! ? -1 : b.bef - a.bef))[0];
  const senNamn = (x: Tatort) => (x.delvis ? `${x.namn}, delen i ${k.namn}` : x.namn);
  const bringT = d.tatorter.reduce((n, x) => n + ((x as { bring?: number }).bring ?? 0), 0);
  const langst = t.filter((x) => !x.dagliga && nd(x)).sort((a, b) => nd(b)!.km - nd(a)!.km)[0];
  return (
    <section aria-labelledby="tatorter">
      <h2 id="tatorter">Tätorterna i {k.namn}</h2>
      {meningar.map((m) => <p key={m} className="mt-3">{m}</p>)}
      <Fakta rubrik={`Tätorter i siffror, ${k.namn}`} rader={[
        ["Tätorter", tal(t.length)],
        delade ? ["Delade med grannkommun", tal(delade)] : null,
        // Invånare och andelar per tätort går bara att summera när ingen tätort delas med en grannkommun (SCB anger
        // invånarna för hela den delade orten, inte per kommun).
        t.length && !delade ? ["Bor i tätort", `${tal(t.reduce((n, x) => n + x.bef, 0))} personer`] : null,
        hela.length && delade && !!k.invanare && helaBef >= 0.2 * k.invanare ? ["Bor i odelade tätorter", `${tal(helaBef)} personer, i ${tal(hela.length)} ${hela.length === 1 ? "ort" : "orter"}`] : null,
        // Bara när den skiljer sig från kommunens sista tömning (som står i faktarutan överst och i titeln).
        senT && senaste && senT.sen! < senaste ? ["Senast tömd i tätort", `${senNamn(senT)}, kl. ${senT.sen} (kommunens sista, kl. ${senaste}, står utanför tätorterna)`] : null,
        ladorTotalt ? ["Lådor i tätort", `${tal(iTatort)} av ${tal(ladorTotalt)} (${Math.round((100 * iTatort) / ladorTotalt)} %)`] : null,
        iTatort ? ["Varje vardag i tätort", `${tal(dagIn)} av ${tal(iTatort)}`] : null,
        ladorTotalt > iTatort ? ["Varje vardag utanför", `${tal(dagTot - dagIn)} av ${tal(ladorTotalt - iTatort)}`] : null,
        t.length && !delade ? ["Utan daglig låda", `${tal(utanD)} av ${tal(t.length)} tätorter`] : null,
        delade ? ["Utan daglig låda", `${tal(d.tatorter.filter((x) => !x.dagliga).length)} av ${tal(d.tatorter.length)} i tabellen`] : null,
        ["Brings paketställen i tätort", tal(bringT)],
        ["Utan egen låda", utanL.length ? (utanL.length > 3 ? `${tal(utanL.length)} tätorter` : lista(utanL)) : "ingen tätort"],
        ensamUtan?.narmastLada ? ["Närmaste låda därifrån", plats(ensamUtan.narmastLada)] : null,
        langst ? ["Längst till daglig låda", `${langst.namn}, ${tal(langst.bef)} invånare`] : null,
        langst ? ["Avstånd dit", `${kmText(nd(langst)!.km)}, ${nd(langst)!.text}`] : null,
        sm.antal ? ["Småorter", `${tal(sm.antal)}, varav ${tal(sm.medLada)} med låda`] : null,
        sm.antal ? ["Bor i småort", `${tal(sm.bef)} personer`] : null,
      ]} />
      <Ram rubrik={`Tätorterna, ${k.namn}`}>
        <thead>
          <tr>
            <th scope="col">Tätort</th><th scope="col" className="text-right">Invånare</th><th scope="col" className="text-right">Lådor</th>
            <th scope="col" className="text-right">Varje vardag</th><th scope="col" className="text-right">Sist</th>
            <th scope="col" className="text-right">Brings paketställen</th>
            <th scope="col">Närmaste dagliga, om ingen finns</th>
          </tr>
        </thead>
        <tbody data-lista="platser">
          {d.tatorter.map((x) => (
            <tr key={x.kod}>
              <td>{x.namn}{x.delvis ? `, den del som ligger i ${k.namn}` : ""}</td>
              <td className="text-right tabular-nums">{x.delvis ? "delas med grannkommun" : tal(x.bef)}</td>
              <td className="text-right tabular-nums">{tal(x.lador)}</td>
              <td className="text-right tabular-nums">{tal(x.dagliga)}</td>
              <td className="text-right tabular-nums">{x.sen ?? "ingen känd tid"}</td>
              <td className="text-right tabular-nums">{tal(x.bring ?? 0)}</td>
              <td>{x.dagliga ? "finns i orten" : nd(x) ? `${kmText(nd(x)!.km)}, ${nd(x)!.text}` : "ingen i kommunen"}</td>
            </tr>
          ))}
        </tbody>
      </Ram>
      <p data-mall="gemensam" className="mt-2 text-sm text-muted-foreground">
        Källor: SCB 2025, PostNords lista. <a href="/om#kallor-tatorter">Om tätorterna</a>
      </p>
    </section>
  );
}
