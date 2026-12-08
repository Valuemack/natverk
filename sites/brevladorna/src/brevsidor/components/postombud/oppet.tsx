// Två avsnitt på /postombud/<kommun> som bara bygger på kommunens egen data:
//  - Öppettiderna: vilka ställen som har öppet sent och tidigt, och hur kommunen skiljer sig från landet.
//  - Tätorterna: SCB:s tätorter kopplade till ställena, med närmaste Bring-ställe för orter som saknar ett.
// Meningarna väljs efter hur mycket de säger om just den här kommunen (högst tre per avsnitt), så att sidorna inte får
// samma meningar med nya siffror. Påståenden om att något saknas görs bara med Brings lista, som är fullständig.
import type { Kommun, Ombud } from "../../data/types";
import { ALLA } from "./data";
import { DAGAR, intervall, visningsnamn, dagText } from "./tid";
import { Tabell, tal } from "./ui";
import { tatorterI, TATORTER } from "../brevlada/tatorter";

const tid = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
const till = (min: number) => (min >= 24 * 60 - 1 ? "till midnatt" : `till kl. ${tid(min)}`);
const dygnet = (o: Ombud) => !!o.oppettider && DAGAR.every((d) => o.oppettider![d].trim() === "00:00-24:00");
const vardag = (o: Ombud) => (o.oppettider && !dygnet(o) ? intervall(o.oppettider.wed) : null);
const stanger = (o: Ombud) => { const i = vardag(o); return i && i.length ? Math.max(...i.map((x) => x[1])) : null; };
const oppnar = (o: Ombud) => { const i = vardag(o); return i && i.length ? Math.min(...i.map((x) => x[0])) : null; };
const sondag = (o: Ombud) => { const i = o.oppettider && !dygnet(o) ? intervall(o.oppettider.sun) : null; return !!i && i.length > 0; };
const namn = (o: Ombud) => `${visningsnamn(o.namn, o.typ, o.natverk)}${o.adress ? `, ${o.adress}` : ""}${o.ort ? ` i ${o.ort}` : ""}`;
const pct = (x: number) => `${Math.round(x * 100)} procent`;
const lista = (x: string[]) => (x.length <= 1 ? x.join("") : `${x.slice(0, -1).join(", ")} och ${x[x.length - 1]}`);

// Landet som jämförelse, ur samma data.
const RIKET = (() => {
  const t = ALLA.filter((o) => vardag(o));
  return { sondag: t.length ? t.filter(sondag).length / t.length : 0, sent: t.length ? t.filter((o) => (stanger(o) ?? 0) >= 20 * 60 + 30).length / t.length : 0 };
})();

export function OppettiderAvsnitt({ k, l }: { k: Kommun; l: Ombud[] }) {
  const t = l.filter((o) => vardag(o) && o.typ !== "paketbox");
  if (t.length < 3) return null;
  const kand: { v: number; m: string }[] = [];
  const sena = [...t].sort((a, b) => (stanger(b) ?? 0) - (stanger(a) ?? 0));
  const tidiga = [...t].sort((a, b) => (oppnar(a) ?? 1e9) - (oppnar(b) ?? 1e9));
  const s0 = sena[0], t0 = tidiga[0];
  // Sent och tidigt tas bara med när det sticker ut; annars syns tiderna i tabellen.
  if (s0 && stanger(s0)! >= 23 * 60) kand.push({ v: 1 + (stanger(s0)! - 22 * 60) / 60, m: `Behöver du ett ombud sent på kvällen har ${namn(s0)} öppet ${till(stanger(s0)!)} på vardagar.` });
  if (t0 && oppnar(t0)! <= 6 * 60 + 30) kand.push({ v: 1 + (7 * 60 - oppnar(t0)!) / 60, m: `För den som vill hämta före jobbet öppnar ${namn(t0)} redan kl. ${tid(oppnar(t0)!)}.` });
  const sentAndel = t.filter((o) => (stanger(o) ?? 0) >= 20 * 60 + 30).length / t.length;
  if (Math.abs(sentAndel - RIKET.sent) >= 0.15) kand.push({ v: Math.abs(sentAndel - RIKET.sent) * 6, m: `${tal(t.filter((o) => (stanger(o) ?? 0) >= 20 * 60 + 30).length)} av ${tal(t.length)} ombud med kända tider har öppet till halv nio eller senare på vardagar. Det är ${sentAndel > RIKET.sent ? "fler" : "färre"} än i landet, där andelen är ${pct(RIKET.sent)}.` });
  const sAndel = t.filter(sondag).length / t.length;
  if (Math.abs(sAndel - RIKET.sondag) >= 0.15) kand.push({ v: Math.abs(sAndel - RIKET.sondag) * 6, m: sAndel === 0
    ? `Inget av ombuden med kända tider har söndagsöppet. Behöver du hämta ett paket på söndagen är en paketbox enda möjligheten.`
    : `${pct(sAndel)} av ombuden har öppet på söndagar, ${sAndel > RIKET.sondag ? "mer" : "mindre"} än i landet, där det gäller ${pct(RIKET.sondag)}.` });
  const ute = l.filter((o) => o.typ === "paketbox" && o.lage === "ute");
  const inne = l.filter((o) => o.typ === "paketbox" && o.lage === "inne");
  if (inne.length && ute.length && inne.length >= ute.length) kand.push({ v: 1.4, m: `${tal(inne.length)} av Brings ${tal(inne.length + ute.length)} paketboxar här står inomhus, så de går bara att nå när butiken eller lokalen är öppen.` });
  const meningar = kand.sort((a, b) => b.v - a.v).slice(0, 3).map((x) => x.m);
  const visa = sena.slice(0, 6);
  return (
    <section aria-labelledby="oppettider">
      <h2 id="oppettider">Öppettider i {k.namn}</h2>
      {meningar.map((m) => <p key={m} className="mt-3">{m}</p>)}
      <Tabell rubrik={`Öppet längst på vardagar, ${k.namn}`}>
        <thead><tr><th scope="col">Ställe</th><th scope="col">Vardag</th><th scope="col">Lördag</th><th scope="col">Söndag</th></tr></thead>
        <tbody data-lista="platser">
          {visa.map((o) => (
            <tr key={o.id}><th scope="row">{namn(o)}</th><td>{dagText(o.oppettider!.wed)}</td><td>{dagText(o.oppettider!.sat)}</td><td>{dagText(o.oppettider!.sun)}</td></tr>
          ))}
        </tbody>
      </Tabell>
    </section>
  );
}

export function OmbudTatorter({ k }: { k: Kommun }) {
  const d = tatorterI(k.kommunkod);
  if (!d || !TATORTER) return null;
  const t = d.tatorter.filter((x) => !x.delvis) as (typeof d.tatorter[number] & { bring: number; narmastBring: { km: number; adress: string | null; ort: string | null } | null })[];
  if (t.length < 2) return null;
  const kand: { v: number; m: string }[] = [];
  const utan = t.filter((x) => !x.bring && x.narmastBring);
  const km = (x: number) => `${x.toFixed(1).replace(".", ",")} km`;
  const dit = (x: { adress: string | null; ort: string | null }) => [x.adress, x.ort].filter(Boolean).join(" i ");
  if (utan.length && utan[0].bef >= 1000) {
    const x = utan[0];
    kand.push({ v: 2 + Math.min(3, x.bef / 2000), m: `${x.namn} har ${tal(x.bef)} invånare men inget av Brings ombud eller paketboxar. Närmaste är ${km(x.narmastBring!.km)} bort fågelvägen, ${dit(x.narmastBring!)}.` });
  }
  const langt = utan.filter((x) => x.narmastBring!.km >= 15);
  if (langt.length) kand.push({ v: 2.5, m: `Längst till ett Bring-ställe har ${lista(langt.slice(0, 3).map((x) => `${x.namn} (${km(x.narmastBring!.km)})`))}.` });
  const med = t.filter((x) => x.bring > 0);
  if (med.length >= 2) {
    const per = med.map((x) => ({ x, p: x.bef / x.bring })).sort((a, b) => a.p - b.p);
    const tat = per[0], gles = per[per.length - 1];
    if (gles.p / tat.p >= 4 && tat.x.bef >= 500) kand.push({ v: 1.2, m: `I ${tat.x.namn} delar ${tal(Math.round(tat.p))} invånare på varje Bring-ställe, i ${gles.x.namn} ${tal(Math.round(gles.p))}.` });
  }
  if (!utan.length) kand.push({ v: 1.8, m: `Alla ${tal(t.length)} tätorter i kommunen har minst ett av Brings ombud eller paketboxar.` });
  const meningar = kand.sort((a, b) => b.v - a.v).slice(0, 2).map((x) => x.m);
  return (
    <section aria-labelledby="tatorter">
      <h2 id="tatorter">Tätorterna och paketställena</h2>
      {meningar.map((m) => <p key={m} className="mt-3">{m}</p>)}
      <Tabell rubrik={`Tätorter i ${k.namn}`}>
        <thead><tr><th scope="col">Tätort</th><th scope="col">Invånare</th><th scope="col">Brings ombud och boxar</th><th scope="col">Närmaste Bring, om inget finns</th></tr></thead>
        <tbody data-lista="platser">
          {t.map((x) => (
            <tr key={x.kod}><th scope="row">{x.namn}</th><td>{tal(x.bef)}</td><td>{tal(x.bring)}</td><td>{x.narmastBring ? `${km(x.narmastBring.km)}, ${dit(x.narmastBring)}` : "–"}</td></tr>
          ))}
        </tbody>
      </Tabell>
      <p data-mall="gemensam" className="mt-2 text-sm text-muted-foreground">
        Tätorter och invånare: SCB 2025 (CC0). Ställena: Brings egen lista över ombud och paketboxar. PostNords och andra fraktbolags ställen finns i listorna ovan. Avstånd fågelvägen från tätortens mitt.
      </p>
    </section>
  );
}
