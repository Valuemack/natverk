// /postombud/lan/<län-slug> för 21 län. Kommuner utan egen sida (för lite data) får sitt eget avsnitt här med alla
// sina platser, så att inga tunna kommunsidor behövs (ägarens regel: inga tunna sidor, ingen noindex).
// Nästan varje mening räknas fram ur länets egen kartdata, så att länssidorna inte liknar varandra.
import type { Route } from "../../routes";
import type { Kommun, Lan } from "../../data/types";
import { Brodsmulor } from "../../components/Brodsmulor";
import { breadcrumbLd } from "../../lib/seo";
import { DATALAGE, brevladaUrl, grannar, harSida, kommunUrl, kommunerI, lanPath, ombudI, rakna, LAN } from "../../components/postombud/data";
import { Kallista, Lankar, NATVERKSSIDOR, OmbudRad, Oberoende, POSTOMBUD, SOKSIDOR, START, Sidhuvud, Uppdaterad, Svar, Tabell, Tackning, placeLd, platser, tal } from "../../components/postombud/ui";
import { DAGAR, NATVERK_NAMN, dagText, intervall, visningsnamn } from "../../components/postombud/tid";
import type { Ombud } from "../../data/types";
import { NatverkTabell } from "./kommun";
import { beskr, fyll } from "./text";
import { KartaRuta, ombudPunkt } from "../../components/KartaRuta";
import { RegionaltLan } from "../../components/Lokalt";

const och = (a: string[]) => (a.length > 1 ? `${a.slice(0, -1).join(", ")} och ${a[a.length - 1]}` : a[0] ?? "");
const arBox = (o: Ombud) => o.typ === "paketbox";
const perNatverk = (l: Ombud[]) => {
  const m = new Map<string, number>();
  for (const o of l) if (o.natverk !== "Annat") m.set(o.natverk, (m.get(o.natverk) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1]);
};

function KommunAvsnitt({ k }: { k: Kommun }) {
  const l = ombudI(k.kommunkod);
  const r = rakna(l);
  const g = grannar(k, 3).map((x) => ({ x, n: ombudI(x.kommunkod).length }));
  const nat = Object.entries(r.perNatverk).sort((a, b) => b[1] - a[1]).map(([n, c]) => (n === "Annat" ? `${c} utan angivet fraktbolag` : `${c} hos ${NATVERK_NAMN[n]}`));
  return (
    <section aria-labelledby={`kommun-${k.slug}`} className="mt-8">
      <h3 id={`kommun-${k.slug}`} className="scroll-mt-4 text-xl">Postombud {k.namn}: {platser(l.length)}</h3>
      <p className="mt-2 text-muted-foreground">
        {l.length
          ? <>Fördelning: {och(nat)}{r.medTider ? `, ${r.medTider} med kända tider` : ", inga kända tider"}. </>
          : <>Inga punkter inlagda än. </>}
        {g.length > 0 && <>{l.length ? "Närmast" : "Flest punkter i länet har"}: {g.map(({ x, n }, i) => <span key={x.slug}>{i ? ", " : ""}<a className="underline underline-offset-2" href={kommunUrl(x)}>{x.namn}</a> ({n})</span>)}. </>}
        <a className="underline underline-offset-2" href={brevladaUrl(k)}>Brevlådorna i {k.namn}</a>
      </p>
      {l.length > 0 && <ul data-lista="platser" className="mt-2 divide-y divide-border rounded-lg border border-border bg-card px-4">{l.map((o) => <OmbudRad key={o.id} o={o} visaOrt />)}</ul>}
    </section>
  );
}

// Avsnitt räknade ur länets egen kartdata, så att även länssidor där alla kommuner har egen sida får
// innehåll som bara finns här: orterna med flest platser, vardagstider och helgöppet.
const oppen = (v: string | null | undefined) => { const i = intervall(v); return !!i && i.length > 0; };
const dygnet = (o: Ombud) => !!o.oppettider && DAGAR.every((d) => o.oppettider![d].trim() === "00:00-24:00");
const namnPa = (o: Ombud) => `${visningsnamn(o.namn, o.typ, o.natverk)}${o.adress ? ` på ${o.adress}` : ""}${o.ort ? ` i ${o.ort}` : ""}`;

function OrterAvsnitt({ l, alla }: { l: Lan; alla: Ombud[] }) {
  const per = new Map<string, { ort: string; kommun: string; ombud: number; box: number }>();
  for (const o of alla) {
    if (!o.ort) continue;
    const nyckel = `${o.ort}|${o.kommun}`;
    const x = per.get(nyckel) ?? { ort: o.ort, kommun: o.kommun, ombud: 0, box: 0 };
    if (o.typ === "paketbox") x.box++; else x.ombud++;
    per.set(nyckel, x);
  }
  const orter = [...per.values()].sort((a, b) => b.ombud + b.box - (a.ombud + a.box) || a.ort.localeCompare(b.ort, "sv"));
  const topp = orter.slice(0, 10);
  // Bara när det finns något att jämföra: minst tre orter och minst tre platser på den största.
  if (orter.length < 3 || topp[0].ombud + topp[0].box < 3) return null;
  const utanOrt = alla.filter((o) => !o.ort).length;
  const ettOmbud = orter.filter((x) => x.ombud + x.box === 1).length;
  const mestBox = [...orter].sort((a, b) => b.box - a.box)[0];
  return (
    <section aria-labelledby="orter" className="prosa">
      <h2 id="orter">{tal(orter.length)} orter i {l.namn} har postombud eller paketskåp</h2>
      <p>
        {topp[0].ort} leder med {platser(topp[0].ombud + topp[0].box)}
        {topp[1] ? `, före ${topp[1].ort} med ${topp[1].ombud + topp[1].box}` : ""}{topp[2] ? ` och ${topp[2].ort} med ${topp[2].ombud + topp[2].box}` : ""}.
        {mestBox.box ? ` Flest skåp står i ${mestBox.ort} (${mestBox.box}).` : ""}
        {ettOmbud ? ` ${tal(ettOmbud)} ${ettOmbud === 1 ? "ort klarar sig" : "orter klarar sig"} med ett enda ställe.` : ""}
        {utanOrt ? ` ${tal(utanOrt)} ${utanOrt === 1 ? "punkt" : "punkter"} utan ortnamn är inte med i räkningen.` : ""}
      </p>
      <Tabell rubrik={`Topp ${topp.length}: orter i ${l.namn} med flest ställen för paket`}>
        <thead><tr><th scope="col">Ort</th><th scope="col">Kommun</th><th scope="col">Ombud</th><th scope="col">Paketskåp</th></tr></thead>
        <tbody>{topp.map((x) => <tr key={x.ort + x.kommun}><th scope="row">{x.ort}</th><td>{x.kommun}</td><td>{x.ombud}</td><td>{x.box}</td></tr>)}</tbody>
      </Tabell>
    </section>
  );
}

function TiderAvsnitt({ l, alla }: { l: Lan; alla: Ombud[] }) {
  const ombud = alla.filter((o) => !arBox(o) && o.oppettider);
  const boxar = alla.filter(arBox);
  const dygn = boxar.filter(dygnet).length;
  if (!ombud.length && !dygn) return null;
  const lor = ombud.filter((o) => oppen(o.oppettider!.sat));
  const son = ombud.filter((o) => oppen(o.oppettider!.sun));
  const visa = son.slice(0, 12);
  const mandag = ombud
    .map((o) => ({ o, iv: intervall(o.oppettider!.mon) }))
    .filter((x): x is { o: Ombud; iv: [number, number][] } => !!x.iv && x.iv.length > 0 && !(x.iv[0][0] === 0 && x.iv[x.iv.length - 1][1] >= 1440));
  const tidig = [...mandag].sort((a, b) => a.iv[0][0] - b.iv[0][0])[0];
  const sen = [...mandag].sort((a, b) => b.iv[b.iv.length - 1][1] - a.iv[a.iv.length - 1][1])[0];
  const hh = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  return (
    <section aria-labelledby="helg" className="prosa">
      <h2 id="helg">Öppettider i {l.namn}: {tal(lor.length)} ombud öppna på lördag, {tal(son.length)} på söndag</h2>
      <p>
        {ombud.length
          ? <>Tider är inlagda för {tal(ombud.length)} av länets bemannade ombud. </>
          : <>För länets bemannade ombud saknas tider på kartan. </>}
        {mandag.length >= 2 && tidig && sen && tidig.o !== sen.o
          ? <>En måndag öppnar {namnPa(tidig.o)} först, kl. {hh(tidig.iv[0][0])}, och {namnPa(sen.o)} stänger sist, kl. {hh(sen.iv[sen.iv.length - 1][1])}. </>
          : ""}
        {dygn ? <>Av {tal(boxar.length)} paketskåp är {tal(dygn)} inlagda som öppna dygnet runt, och de går att använda även när butikerna har stängt. </> : ""}
      </p>
      {visa.length > 0 && (
        <>
          <h3 className="mt-6 text-xl">Söndagsöppna ombud i {l.namn} ({tal(son.length)})</h3>
          <ul>
            {visa.map((o) => (
              <li key={o.id}>
                {visningsnamn(o.namn, o.typ, o.natverk)} ({NATVERK_NAMN[o.natverk]}){o.adress ? `, ${o.adress}` : ""}{o.ort ? `, ${o.ort}` : ""}: söndag {dagText(o.oppettider!.sun)}
              </li>
            ))}
          </ul>
          {son.length > visa.length && <p>Ytterligare {tal(son.length - visa.length)} söndagsöppna ombud står på respektive kommunsida.</p>}
        </>
      )}
    </section>
  );
}

function Sida({ l }: { l: Lan }) {
  const ks = kommunerI(l);
  const alla = ks.flatMap((k) => ombudI(k.kommunkod));
  const r = rakna(alla);
  const medSida = ks.filter(harSida);
  const utanSida = ks.filter((k) => !harSida(k));
  const smulor = [START, POSTOMBUD, { namn: l.namn, href: lanPath(l) }];
  const storst = ks[0];
  const tomma = ks.filter((k) => !ombudI(k.kommunkod).length);
  const medData = ks.filter((k) => ombudI(k.kommunkod).length);
  const minst = medData[medData.length - 1];
  const andra = LAN.filter((x) => x.slug !== l.slug);
  const nat = perNatverk(alla);
  const boxNat = perNatverk(alla.filter(arBox));
  const ombudNat = perNatverk(alla.filter((o) => !arBox(o)));
  const nStorst = storst ? ombudI(storst.kommunkod).length : 0;
  return (
    <div className="max-w-3xl">
      <Brodsmulor smulor={smulor} />
      <Sidhuvud h1={`Postombud i ${l.namn} – kommun för kommun`} />
      <Svar>
        <p>
          Postombud i {l.namn}: kartan har {platser(r.totalt)} i {ks.length === 1 ? "länets enda kommun" : `länets ${ks.length} kommuner`}, varav {tal(r.ombud)} ombud i butik och {tal(r.paketbox)} paketskåp
          {r.foretagscenter ? `, plus ${tal(r.foretagscenter)} PostNord Inlämning` : ""}.
          {ks.length > 1 && nStorst ? ` ${storst.namn} har flest (${nStorst}).` : ""}
          {nat[0] ? ` Störst fraktbolag på kartan är ${NATVERK_NAMN[nat[0][0]]} med ${tal(nat[0][1])}.` : ""}
          {r.medTider ? ` ${tal(r.medTider)} ställen har kända öppettider.` : ""}
          {tomma.length ? ` I ${och(tomma.map((k) => k.namn))} finns ännu ingen punkt.` : ""}
        </p>
      </Svar>
      <Uppdaterad datum={DATALAGE} />

      <KartaRuta sida={lanPath(l)} typ="ombud" punkter={alla.map(ombudPunkt)} plats={l.namn} />

      <section aria-labelledby="kommuner" className="prosa">
        <h2 id="kommuner">{ks.length} kommuner i {l.namn}, {medSida.length} med egen ombudssida</h2>
        <p>
          {medData.length > 1 && storst && minst && storst !== minst
            ? `Av kommunerna med punkter har ${storst.namn} flest (${nStorst}) och ${minst.namn} minst (${ombudI(minst.kommunkod).length}). `
            : ""}
          {utanSida.length ? `${utanSida.length === 1 ? "En kommun" : `${utanSida.length} kommuner`} med tunnare underlag listas längre ner på sidan.` : ""}
        </p>
        <Tabell rubrik={`${l.namn}: ställen för paket per kommun`}>
          <thead><tr><th scope="col">Kommun</th><th scope="col">Totalt</th><th scope="col">Ombud</th><th scope="col">Paketskåp</th><th scope="col">Kända tider</th></tr></thead>
          <tbody>
            {ks.map((k) => {
              const x = rakna(ombudI(k.kommunkod));
              return (
                <tr key={k.slug}>
                  <th scope="row"><a className="underline underline-offset-2" href={kommunUrl(k)}>{k.namn}</a></th>
                  <td>{x.totalt}</td><td>{x.ombud + x.foretagscenter}</td><td>{x.paketbox}</td><td>{x.medTider}</td>
                </tr>
              );
            })}
          </tbody>
        </Tabell>
      </section>

      <section aria-labelledby="natverk" className="prosa">
        <h2 id="natverk">{nat[0] ? `Fraktbolagen i ${l.namn}: ${NATVERK_NAMN[nat[0][0]]} har ${tal(nat[0][1])} av ${tal(r.totalt)}` : `Fraktbolagen i ${l.namn}`}</h2>
        {(boxNat[0] || ombudNat[0]) && (
          <p>
            {ombudNat[0] ? `Bland ombuden i butik är ${NATVERK_NAMN[ombudNat[0][0]]} vanligast (${ombudNat[0][1]} av ${tal(r.ombud + r.foretagscenter)}).` : ""}
            {boxNat[0] ? ` Av de ${tal(r.paketbox)} skåpen tillhör ${boxNat[0][1]} ${NATVERK_NAMN[boxNat[0][0]]}${boxNat[1] ? ` och ${boxNat[1][1]} ${NATVERK_NAMN[boxNat[1][0]]}` : ""}.` : ""}
            {r.perNatverk.Annat ? ` För ${tal(r.perNatverk.Annat)} punkter framgår inte fraktbolaget.` : ""}
          </p>
        )}
        <NatverkTabell l={alla} rubrik={`${l.namn}: ombud och skåp per fraktbolag`} />
      </section>

      <OrterAvsnitt l={l} alla={alla} />
      <TiderAvsnitt l={l} alla={alla} />

      <RegionaltLan lan={l.namn} koder={ks.map((k) => k.kommunkod)} sida="postombud" />
      {utanSida.length > 0 && (
        <section aria-labelledby="ovriga">
          <h2 id="ovriga">Postombud i {l.namn}s {utanSida.length === 1 ? "minsta kommun" : `${utanSida.length} mindre kommuner`}</h2>
          <p className="mt-2 text-muted-foreground">
            Här står alla {platser(utanSida.reduce((n, k) => n + ombudI(k.kommunkod).length, 0))} i {utanSida.length === 1 ? "kommunen" : "kommunerna"} som har för få punkter för en egen sida.
          </p>
          {utanSida.map((k) => <KommunAvsnitt key={k.slug} k={k} />)}
        </section>
      )}

      <Tackning datalage={DATALAGE} antal={r.totalt} />

      <section aria-labelledby="andra-lan" className="prosa">
        <h2 id="andra-lan">Postombud i övriga län</h2>
        <ul className="sm:columns-2">{andra.map((x) => <li key={x.slug}><a href={lanPath(x)}>{x.namn}</a></li>)}</ul>
      </section>

      <Lankar lankar={[...SOKSIDOR, ...NATVERKSSIDOR, { href: "/postombud", namn: "Postombud i hela Sverige" }]} />
      <Oberoende />
      <Kallista nycklar={["osm", "pts2026"]} datalage={DATALAGE} />
    </div>
  );
}

export function lanRoute(l: Lan): Route {
  const ks = kommunerI(l);
  const alla = ks.flatMap((k) => ombudI(k.kommunkod));
  const r = rakna(alla);
  const path = lanPath(l);
  const smulor = [START, POSTOMBUD, { namn: l.namn, href: path }];
  const t = `Postombud ${l.namn}: ${tal(alla.length)} ställen i ${ks.length} kommuner`;
  const d = `Postombud i ${l.namn}: ${tal(r.ombud)} ombud och ${tal(r.paketbox)} paketskåp på karta, kommun för kommun, med adress, öppettider och söndagsöppna ställen.`;
  return {
    path,
    head: {
      title: t.length <= 60 ? t : `Postombud ${l.namn}: ${tal(alla.length)} ställen på karta`,
      description: beskr(fyll(d, [`Alla ${tal(ks.length)} kommuner.`, `Alla ${tal(ks.length)} kommuner i tabell.`, `Alla ${tal(ks.length)} kommuner i en tabell.`, `Alla ${tal(ks.length)} kommuner och orter i tabell.`, `Alla ${tal(ks.length)} kommuner och största orterna i tabell.`, `Alla ${tal(ks.length)} kommuner i en tabell, med de största orterna.`])),
      path,
      lastmod: DATALAGE,
      jsonld: [breadcrumbLd(smulor), placeLd(`Postombud i ${l.namn}`, path, alla)],
    },
    render: () => <Sida l={l} />,
  };
}
