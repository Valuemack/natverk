// Två avsnitt på /postombud/<kommun> som bara bygger på kommunens egen data:
//  - Öppettiderna: vilka ställen som har öppet sent och tidigt, och hur kommunen skiljer sig från landet.
//  - Tätorterna: SCB:s tätorter kopplade till ställena, med närmaste Bring-ställe för orter som saknar ett.
// Meningarna väljs efter hur mycket de säger om just den här kommunen (högst tre per avsnitt), så att sidorna inte får
// samma meningar med nya siffror. Påståenden om att något saknas görs bara med Brings lista, som är fullständig.
import type { Kommun, Ombud } from "../../data/types";
import { ALLA, KOMMUNER, harSida, ombudI } from "./data";
import { DAGAR, intervall, visningsnamn, dagText } from "./tid";
import { Tabell, tal } from "./ui";
import { Fakta } from "../brevlada/ui";
import { tatorterI, TATORTER } from "../brevlada/tatorter";

const tid = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
const till = (min: number) => (min > 24 * 60 ? `till kl. ${tid(min - 24 * 60)} på natten` : min >= 24 * 60 - 1 ? "till midnatt" : `till kl. ${tid(min)}`);
const dygnet = (o: Ombud) => !!o.oppettider && DAGAR.every((d) => o.oppettider![d].trim() === "00:00-24:00");
const vardag = (o: Ombud) => { const i = o.oppettider && !dygnet(o) ? intervall(o.oppettider.wed) : null; return i && i.length ? i : null; };
// Stängning i minuter efter onsdagens midnatt. Ett slut som är tidigare än starten (06:30-02:00) ligger nästa dygn, och
// ett intervall till 24:00 som fortsätter 00:00 på torsdagen räknas till torsdagens stängning.
const stanger = (o: Ombud) => {
  const i = vardag(o);
  if (!i) return null;
  let e = Math.max(...i.map(([a, b]) => (b <= a ? b + 24 * 60 : b)));
  if (e >= 24 * 60 - 1) { const f = (intervall(o.oppettider!.thu) ?? []).find((x) => x[0] === 0 && x[1] < 24 * 60); if (f) e = 24 * 60 + f[1]; }
  return e;
};
// Ett intervall som börjar 00:00 är kvällen innan som fortsätter efter midnatt (om tisdagen slutar 24:00 eller efter midnatt), inte en öppning.
const fortsatter = (o: Ombud) => (intervall(o.oppettider!.tue) ?? []).some(([a, b]) => b >= 24 * 60 - 1 || b <= a);
const oppnar = (o: Ombud) => { const i = (vardag(o) ?? []).filter((x) => x[0] > 0 || !fortsatter(o)); return i.length ? Math.min(...i.map((x) => x[0])) : null; };
const sondag = (o: Ombud) => { const i = o.oppettider && !dygnet(o) ? intervall(o.oppettider.sun) : null; return !!i && i.length > 0; };
const namn = (o: Ombud) => `${visningsnamn(o.namn, o.typ, o.natverk)}${o.adress ? `, ${o.adress}` : ""}${o.ort ? ` i ${o.ort}` : ""}`;
const pct = (x: number) => `${Math.round(x * 100)} procent`;
const lista = (x: string[]) => (x.length <= 1 ? x.join("") : `${x.slice(0, -1).join(", ")} och ${x[x.length - 1]}`);

// Landet som jämförelse, ur samma data.
const RIKET = (() => {
  const t = ALLA.filter((o) => vardag(o));
  return { sondag: t.length ? t.filter(sondag).length / t.length : 0, sent: t.length ? t.filter((o) => (stanger(o) ?? 0) >= 20 * 60 + 30).length / t.length : 0 };
})();

function oppetKandidater(l: Ombud[]): { typ: string; v: number; m: string }[] {
  const t = l.filter((o) => vardag(o) && o.typ !== "paketbox");
  if (t.length < 3) return [];
  const kand: { typ: string; v: number; m: string }[] = [];
  const sena = [...t].sort((a, b) => (stanger(b) ?? 0) - (stanger(a) ?? 0));
  const tidiga = [...t].sort((a, b) => (oppnar(a) ?? 1e9) - (oppnar(b) ?? 1e9));
  const s0 = sena[0], t0 = tidiga[0];
  // Sent och tidigt tas bara med när det sticker ut; annars syns tiderna i tabellen.
  if (s0 && stanger(s0)! >= 23 * 60) kand.push({ typ: "sent", v: 1 + (stanger(s0)! - 22 * 60) / 60, m: `Behöver du ett ombud sent på kvällen har ${namn(s0)} öppet ${till(stanger(s0)!)} på vardagar.` });
  if (t0 && oppnar(t0) !== null && oppnar(t0)! <= 6 * 60 + 30) kand.push({ typ: "tidigt", v: 1 + (7 * 60 - oppnar(t0)!) / 60, m: `För den som vill hämta före jobbet öppnar ${namn(t0)} redan kl. ${tid(oppnar(t0)!)}.` });
  const sentAndel = t.filter((o) => (stanger(o) ?? 0) >= 20 * 60 + 30).length / t.length;
  if (Math.abs(sentAndel - RIKET.sent) >= 0.15) kand.push({ typ: "sent-andel", v: Math.abs(sentAndel - RIKET.sent) * 6, m: `${tal(t.filter((o) => (stanger(o) ?? 0) >= 20 * 60 + 30).length)} av ${tal(t.length)} ombud med kända tider har öppet till halv nio eller senare på vardagar. Det är ${sentAndel > RIKET.sent ? "fler" : "färre"} än i landet, där andelen är ${pct(RIKET.sent)}.` });
  const sAndel = t.filter(sondag).length / t.length;
  if (Math.abs(sAndel - RIKET.sondag) >= 0.15) kand.push({ typ: sAndel === 0 ? "sondag-ingen" : "sondag-andel", v: Math.abs(sAndel - RIKET.sondag) * 6, m: sAndel === 0
    ? `Inget av ombuden med kända tider har söndagsöppet. Behöver du hämta ett paket på söndagen är en paketbox enda möjligheten.`
    : `${pct(sAndel)} av ombuden har öppet på söndagar, ${sAndel > RIKET.sondag ? "mer" : "mindre"} än i landet, där det gäller ${pct(RIKET.sondag)}.` });
  const ute = l.filter((o) => o.typ === "paketbox" && o.lage === "ute");
  const inne = l.filter((o) => o.typ === "paketbox" && o.lage === "inne");
  if (inne.length && ute.length && inne.length >= ute.length) kand.push({ typ: "boxar-inne", v: 1.4, m: `${tal(inne.length)} av Brings ${tal(inne.length + ute.length)} paketboxar här står inomhus, så de går bara att nå när butiken eller lokalen är öppen.` });
  return kand;
}

// Ägarens regel 2026-12-09: samma meningstyp på högst cirka 3 % av sidorna. Varje kandidat har en typ i koden. Bland
// kommunerna med egen ombudssida får bara de fyra där en typ säger mest (högst värde) använda den.
const MAX_PER_TYP = 4;
const tillatna = new Map<string, Set<string>>();
function tillatet(avsnitt: string, alla: (k: Kommun) => { typ: string; v: number }[], kod: string, typ: string): boolean {
  let ok = tillatna.get(avsnitt);
  if (!ok) {
    const kand = KOMMUNER.filter(harSida).flatMap((k) => alla(k).map((c) => ({ kod: k.kommunkod, typ: c.typ, v: c.v })))
      .sort((a, b) => b.v - a.v || a.kod.localeCompare(b.kod) || a.typ.localeCompare(b.typ));
    // I varv: först en mening per sida, sedan en andra, så att en sida med svagare värden inte blir utan när typen fylls.
    ok = new Set();
    const perTyp = new Map<string, number>(), perSida = new Map<string, number>();
    for (let varv = 1; varv <= 3; varv++) for (const c of kand) {
      const nyckel = `${c.typ}|${c.kod}`;
      if (ok.has(nyckel) || (perTyp.get(c.typ) ?? 0) >= MAX_PER_TYP || (perSida.get(c.kod) ?? 0) >= varv) continue;
      ok.add(nyckel);
      perTyp.set(c.typ, (perTyp.get(c.typ) ?? 0) + 1);
      perSida.set(c.kod, (perSida.get(c.kod) ?? 0) + 1);
    }
    tillatna.set(avsnitt, ok);
  }
  return ok.has(`${typ}|${kod}`);
}
const oppetAlla = (k: Kommun) => oppetKandidater(ombudI(k.kommunkod));

export function OppettiderAvsnitt({ k, l }: { k: Kommun; l: Ombud[] }) {
  const t = l.filter((o) => vardag(o) && o.typ !== "paketbox");
  if (t.length < 3) return null;
  const sena = [...t].sort((a, b) => (stanger(b) ?? 0) - (stanger(a) ?? 0));
  const meningar = oppetKandidater(l).filter((c) => tillatet("oppet", oppetAlla, k.kommunkod, c.typ)).sort((a, b) => b.v - a.v).slice(0, 3).map((x) => x.m);
  const visa = sena.slice(0, 6);
  // Nyckeltalen som faktarader på alla sidor; meningarna ovan bara där de sticker ut.
  const s0 = sena[0], t0 = [...t].sort((a, b) => (oppnar(a) ?? 1e9) - (oppnar(b) ?? 1e9))[0];
  const sentAntal = t.filter((o) => (stanger(o) ?? 0) >= 20 * 60 + 30).length;
  const tidigaAntal = t.filter((o) => (oppnar(o) ?? 1e9) <= 7 * 60).length;
  return (
    <section aria-labelledby="oppettider">
      <h2 id="oppettider">Öppettider i {k.namn}</h2>
      {meningar.map((m) => <p key={m} className="mt-3">{m}</p>)}
      <Fakta rubrik={`Öppettider i siffror, ${k.namn}`} rader={[
        ["Med kända tider", `${tal(t.length)} ombud`],
        s0 && stanger(s0) !== null ? ["Öppet längst", `${namn(s0)}, ${till(stanger(s0)!)}`] : null,
        t0 && oppnar(t0) !== null ? ["Öppnar tidigast", `${namn(t0)}, kl. ${tid(oppnar(t0)!)}`] : null,
        ["Till 20.30 eller senare", `${tal(sentAntal)} av ${tal(t.length)}`],
        // I de största städerna säger antalet mer än det enda tidigaste ombudet.
        t.length >= 50 ? ["Öppnar kl. 07:00 eller tidigare", `${tal(tidigaAntal)} av ${tal(t.length)}`] : null,
        ["Söndagsöppet", `${tal(t.filter(sondag).length)} av ${tal(t.length)}`],
      ]} />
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

type BringTatort = NonNullable<ReturnType<typeof tatorterI>>["tatorter"][number] & { bring: number; narmastBring: { km: number; adress: string | null; ort: string | null } | null };
const bringTatorter = (k: Kommun) => {
  const d = tatorterI(k.kommunkod);
  return d && TATORTER ? (d.tatorter.filter((x) => !x.delvis) as BringTatort[]) : [];
};
const km = (x: number) => `${x.toFixed(1).replace(".", ",")} km`;
const dit = (x: { adress: string | null; ort: string | null }) => [x.adress, x.ort].filter(Boolean).join(" i ");

function tatortKandidater(t: BringTatort[]): { typ: string; v: number; m: string }[] {
  const kand: { typ: string; v: number; m: string }[] = [];
  if (t.length < 2) return kand;
  const utan = t.filter((x) => !x.bring && x.narmastBring);
  if (utan.length && utan[0].bef >= 1000) {
    const x = utan[0];
    kand.push({ typ: "storst-utan", v: 2 + Math.min(3, x.bef / 2000), m: `${x.namn} har ${tal(x.bef)} invånare men inget av Brings ombud eller paketboxar. Närmaste är ${km(x.narmastBring!.km)} bort fågelvägen, ${dit(x.narmastBring!)}.` });
  }
  const langt = utan.filter((x) => x.narmastBring!.km >= 15);
  if (langt.length) kand.push({ typ: "langst", v: 2.5 + langt[0].narmastBring!.km / 100, m: `Längst till ett Bring-ställe har ${lista(langt.slice(0, 3).map((x) => `${x.namn} (${km(x.narmastBring!.km)})`))}.` });
  const med = t.filter((x) => x.bring > 0);
  if (med.length >= 2) {
    const per = med.map((x) => ({ x, p: x.bef / x.bring })).sort((a, b) => a.p - b.p);
    const tat = per[0], gles = per[per.length - 1];
    if (gles.p / tat.p >= 4 && tat.x.bef >= 500) kand.push({ typ: "tathet", v: 1.2, m: `I ${tat.x.namn} delar ${tal(Math.round(tat.p))} invånare på varje Bring-ställe, i ${gles.x.namn} ${tal(Math.round(gles.p))}.` });
  }
  if (!utan.length) kand.push({ typ: "alla", v: 1.8, m: `Alla ${tal(t.length)} tätorter i kommunen har minst ett av Brings ombud eller paketboxar.` });
  return kand;
}
const tatortAlla = (k: Kommun) => tatortKandidater(bringTatorter(k));

export function OmbudTatorter({ k }: { k: Kommun }) {
  const t = bringTatorter(k);
  if (t.length < 2) return null;
  const meningar = tatortKandidater(t).filter((c) => tillatet("tatorter", tatortAlla, k.kommunkod, c.typ)).sort((a, b) => b.v - a.v).slice(0, 2).map((x) => x.m);
  return (
    <section aria-labelledby="tatorter">
      <h2 id="tatorter">Tätorterna och paketställena</h2>
      {meningar.map((m) => <p key={m} className="mt-3">{m}</p>)}
      <Tabell rubrik={`Tätorter i ${k.namn}`}>
        <thead><tr><th scope="col">Tätort</th><th scope="col">Invånare</th><th scope="col">Brings ombud och boxar</th><th scope="col">Närmaste Bring, om inget finns</th></tr></thead>
        <tbody data-lista="platser">
          {t.map((x) => (
            <tr key={x.kod}><th scope="row">{x.namn}</th><td>{tal(x.bef)}</td><td>{tal(x.bring)}</td><td>{x.narmastBring ? `${km(x.narmastBring.km)}, ${dit(x.narmastBring)}` : x.bring ? "finns i orten" : "ingen känd"}</td></tr>
          ))}
        </tbody>
      </Tabell>
      <p data-mall="gemensam" className="mt-2 text-sm text-muted-foreground">
        Källor: SCB 2025, Brings lista. <a href="/om#kallor-tatorter">Om tätorterna</a>
      </p>
    </section>
  );
}
