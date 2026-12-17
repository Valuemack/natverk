// /postombud/lan/<län-slug> för 21 län. Kommuner utan egen sida (för lite data) får sitt eget avsnitt här med alla
// sina platser, så att inga tunna kommunsidor behövs (ägarens regel: inga tunna sidor, ingen noindex).
// Nästan varje mening räknas fram ur länets egen kartdata, så att länssidorna inte liknar varandra.
import type { Route } from "../../routes";
import type { Kommun, Lan } from "../../data/types";
import { Brodsmulor } from "../../components/Brodsmulor";
import { breadcrumbLd } from "../../lib/seo";
import { DATALAGE, brevladaUrl, grannar, harSida, kommunUrl, kommunerI, lanPath, ombudI, rakna, LAN } from "../../components/postombud/data";
import { Kallista, Lankar, NATVERKSSIDOR, OmbudRad, POSTOMBUD, SOKSIDOR, START, Sidhuvud, Uppdaterad, Svar, Tabell, placeLd, platser, tal } from "../../components/postombud/ui";
import { DAGAR, NATVERK_NAMN, dagText, intervall, visningsnamn } from "../../components/postombud/tid";
import type { Ombud } from "../../data/types";
import { NatverkTabell } from "./kommun";
import { beskr, fyll } from "./text";
import { KartaRuta, ombudPunkt } from "../../components/KartaRuta";
import { RegionaltLan } from "../../components/Lokalt";
import { Fakta } from "../../components/brevlada/ui";
import { LanOmbudTatorter } from "../../components/postombud/lanTatorter";
import { skyddad } from "../../frys";
import { url } from "../../lib/seo";
import { Ingress, Artikel, Nyckelkort, Jamfor, Avsandare, textFor } from "../../components/tidning/Tidning";
import { ombudKort, ombudMatt, ombudRiket } from "../../components/tidning/ombudKort";
import { dec1, helTal } from "../../components/tidning/nyckeltal";
import { KOMMUNER as BL_KOMMUNER, ladorI, statistik, harSida as blHarSida, lanUrl as blLanUrl } from "../../components/brevlada/data";

const och = (a: string[]) => (a.length > 1 ? `${a.slice(0, -1).join(", ")} och ${a[a.length - 1]}` : a[0] ?? "");
const arBox = (o: Ombud) => o.typ === "paketbox";
const perNatverk = (l: Ombud[]) => {
  const m = new Map<string, number>();
  for (const o of l) if (o.natverk !== "Annat") m.set(o.natverk, (m.get(o.natverk) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1]);
};

export function KommunAvsnitt({ k, forst = false }: { k: Kommun; forst?: boolean }) {
  const l = ombudI(k.kommunkod);
  const r = rakna(l);
  const g = grannar(k, 3).map((x) => ({ x, n: ombudI(x.kommunkod).length }));
  const nat = Object.entries(r.perNatverk).sort((a, b) => b[1] - a[1]).map(([n, c]) => (n === "Annat" ? `utan fraktbolag ${c}` : `${NATVERK_NAMN[n]} ${c}`));
  return (
    <section aria-labelledby={`kommun-${k.slug}`} className="mt-8">
      <h3 id={`kommun-${k.slug}`} className="scroll-mt-4 text-xl">{forst ? `Postombud i ${k.namn} kommun` : k.namn} ({tal(l.length)})</h3>
      <Fakta rader={[
        l.length ? ["Fraktbolag", <span data-lista="platser">{nat.join(" · ")}</span>] : ["Punkter", "inga ännu"],
        l.length ? ["Kända tider", r.medTider ? tal(r.medTider) : "inga"] : null,
        g.length ? ["Grannar", <>{g.map(({ x, n }, i) => <span key={x.slug}>{i ? ", " : ""}<a className="underline underline-offset-2" href={kommunUrl(x)}>{x.namn}</a> ({n})</span>)}</>] : null,
        ["Brevlådor", <a className="underline underline-offset-2" href={brevladaUrl(k)}>{k.namn}</a>],
      ]} />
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
      <h2 id="orter">Orterna i {l.namn} ({tal(orter.length)})</h2>
      <Fakta rader={[
        ["Flest", `${topp[0].ort} ${topp[0].ombud + topp[0].box}${topp[1] ? `, ${topp[1].ort} ${topp[1].ombud + topp[1].box}` : ""}${topp[2] ? `, ${topp[2].ort} ${topp[2].ombud + topp[2].box}` : ""}`],
        mestBox.box ? ["Flest skåp", `${mestBox.ort} (${mestBox.box})`] : null,
        ettOmbud ? ["Ensamt ställe", tal(ettOmbud)] : null,
        utanOrt ? ["Utan ortnamn", tal(utanOrt)] : null,
      ]} />      <Tabell rubrik={`Topp ${topp.length} i ${l.namn}`}>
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
  // Ett intervall som börjar 00:00 är söndagskvällen som fortsätter efter midnatt, inte en öppning.
  const forst = (iv: [number, number][]) => iv.find((x) => x[0] > 0)?.[0] ?? null;
  const tidig = mandag.filter((x) => forst(x.iv) !== null).sort((a, b) => forst(a.iv)! - forst(b.iv)!)[0];
  const sen = [...mandag].sort((a, b) => b.iv[b.iv.length - 1][1] - a.iv[a.iv.length - 1][1])[0];
  const hh = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  return (
    <section aria-labelledby="helg" className="prosa">
      <h2 id="helg">Öppettider</h2>
      <Fakta rader={[
        ["Kända tider", ombud.length ? tal(ombud.length) : "inga"],
        ["Lördagsöppet", tal(lor.length)],
        ["Söndagsöppet", tal(son.length)],
        mandag.length >= 2 && tidig && sen && tidig.o !== sen.o ? ["Först öppet", <span data-lista="platser">måndag kl. {hh(forst(tidig.iv)!)}, {namnPa(tidig.o)}</span>] : null,
        mandag.length >= 2 && tidig && sen && tidig.o !== sen.o ? ["Sist öppet", <span data-lista="platser">måndag {sen.iv[sen.iv.length - 1][1] >= 1440 ? "till kl. 24:00" : `kl. ${hh(sen.iv[sen.iv.length - 1][1])}`}, {namnPa(sen.o)}</span>] : null,
        dygn ? ["Dygnet runt", `${tal(dygn)} av ${tal(boxar.length)}`] : null,
      ]} />      {visa.length > 0 && (
        <>
          <h3 className="mt-6 text-xl">Söndagsöppna ombud i {l.namn} ({tal(son.length)})</h3>
          <Tabell rubrik={`Söndag, ${l.namn}`}>
            <thead><tr><th scope="col">Ombud</th><th scope="col">Fraktbolag</th><th scope="col">Ort</th><th scope="col">Söndag</th></tr></thead>
            <tbody>
              {visa.map((o) => (
                <tr key={o.id}><th scope="row">{visningsnamn(o.namn, o.typ, o.natverk)}{o.adress ? <div className="text-sm font-normal">{o.adress}</div> : null}</th><td>{NATVERK_NAMN[o.natverk]}</td><td>{o.ort ?? "–"}</td><td>{dagText(o.oppettider!.sun)}</td></tr>
              ))}
            </tbody>
          </Tabell>          {son.length > visa.length && <p>Plus {tal(son.length - visa.length)} till, se kommunerna.</p>}
        </>
      )}
    </section>
  );
}

/** Brevlådorna i samma län, ur PostNords brevlådelista: för brev med frimärke behövs inget ombud. Bara siffror, inga mallmeningar. */
function BrevladorILanet({ l }: { l: Lan }) {
  const ks = BL_KOMMUNER.filter((k) => k.lanSlug === l.slug);
  const s = statistik(ks.flatMap((k) => ladorI(k.kommunkod)));
  if (!s.antal) return null;
  const egna = ks.filter(blHarSida).sort((a, b) => b.antalBrevlador - a.antalBrevlador);
  const href = blLanUrl(l.slug);
  return (
    <section aria-labelledby="brevlador-lan" className="prosa">
      <h2 id="brevlador-lan">Brevlådor i {l.namn}</h2>
      <Fakta rubrik={`Brevlådor i ${l.namn}`} rader={[
        ["Lådor", tal(s.antal)],
        ["Töms varje vardag", tal(s.dagliga)],
        s.senaste ? ["Sista vardagstömning", `kl. ${s.senaste}`] : null,
        egna.length ? ["Egen brevlådesida", <span data-lista="platser">{och(egna.slice(0, 4).map((k) => k.namn))}{egna.length > 4 ? ` och ${tal(egna.length - 4)} till` : ""}</span>] : null,
      ]} />
      <p><a href={href}>Brevlådesidan för {l.namn}</a></p>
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
  const text = textFor(url(lanPath(l)));
  const inv = ks.reduce((n, k) => n + (k.invanare ?? 0), 0);
  const om = ombudMatt(alla, inv);
  const rang = medData.filter((k) => k.invanare).map((k) => ({ k, v: (ombudI(k.kommunkod).length * 10000) / (k.invanare || 1) })).sort((a, b) => b.v - a.v || a.k.namn.localeCompare(b.k.namn, "sv"));
  return (
    <div className="max-w-3xl">
      <Brodsmulor smulor={smulor} />
      <div className="bl-etikett">Paket och ombud · länet</div>
      <Sidhuvud h1={`Postombud i ${l.namn}`} />
      <Svar>
        <p>{skyddad(url(lanPath(l)))
          ? <>{l.namn}: {platser(r.totalt)} för paket i {ks.length === 1 ? "en kommun" : `${ks.length} kommuner`}.</>
          : <>{l.namn}: {tal(r.totalt)} postombud och paketskåp{r.foretagscenter ? " (med PostNord Inlämning)" : ""} i {ks.length === 1 ? "en kommun" : `${ks.length} kommuner`}.</>}</p>
        <Fakta rubrik={`Postombud i ${l.namn}`} rader={[
          ["Butiksombud", tal(r.ombud)],
          ["Paketskåp", tal(r.paketbox)],
          r.foretagscenter ? ["PostNord Inlämning", tal(r.foretagscenter)] : null,
          ks.length > 1 && nStorst ? ["Flest", `${storst.namn} (${nStorst})`] : null,
          nat[0] ? ["Största fraktbolag", `${NATVERK_NAMN[nat[0][0]]} ${tal(nat[0][1])}`] : null,
          ["Kända öppettider", tal(r.medTider)],
          tomma.length ? ["Utan punkter", <span data-lista="platser">{och(tomma.map((k) => k.namn))}</span>] : null,
        ]} />
      </Svar>      <Uppdaterad datum={DATALAGE} />
      <Ingress text={text} kalla="Källor: Bring, OpenStreetMap och SCB" />
      <Artikel text={text} id="ombudstext">
        {alla.length > 0 && <Nyckelkort rubrik={`Nyckeltal för ombuden i ${l.namn}`} kort={ombudKort(om)} />}
      </Artikel>
      {!text && alla.length > 0 && <Nyckelkort rubrik={`Nyckeltal för ombuden i ${l.namn}`} kort={ombudKort(om)} />}
      {rang.length > 1 && (
        <Jamfor id="jf-rang" rubrik="Kommunerna efter ställen per invånare" rader={rang.map((x) => ({ namn: x.k.namn, v: x.v, text: dec1(x.v), href: kommunUrl(x.k) }))}
          fot={`Länet ${dec1(om.perInv)}, riket ${dec1(ombudRiket().perInv)}.`} />
      )}

      <KartaRuta sida={lanPath(l)} typ="ombud" punkter={alla.map(ombudPunkt)} plats={l.namn} />

      <section aria-labelledby="kommuner" className="prosa">
        <h2 id="kommuner">{ks.length} kommuner i {l.namn}</h2>
        <Fakta rader={[
          ["Egen sida", tal(medSida.length)],
          medData.length > 1 && storst && minst && storst !== minst ? ["Minst", `${minst.namn} (${ombudI(minst.kommunkod).length})`] : null,
          utanSida.length ? ["Längre ner", `${tal(utanSida.length)} ${utanSida.length === 1 ? "kommun" : "kommuner"}`] : null,
        ]} />        <Tabell rubrik={`Per kommun, ${l.namn}`}>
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
        <h2 id="natverk">{nat.length ? `Ombud i ${l.namn}: ${och(nat.map(([n]) => (n === "Schenker" ? "DSV/Schenker" : NATVERK_NAMN[n] ?? n)))}` : "Fraktbolagen"}</h2>
        <Fakta rader={[
          ombudNat[0] ? ["Vanligast, butik", `${NATVERK_NAMN[ombudNat[0][0]]} (${ombudNat[0][1]} av ${tal(r.ombud + r.foretagscenter)})`] : null,
          boxNat[0] ? ["Skåpen", <span data-lista="platser">{boxNat.slice(0, 3).map(([n, c]) => `${NATVERK_NAMN[n]} ${c}`).join(" · ")}</span>] : null,
          r.perNatverk.Annat ? ["Okänt fraktbolag", tal(r.perNatverk.Annat)] : null,
        ]} />        <NatverkTabell l={alla} rubrik={`Per fraktbolag, ${l.namn}`} />
      </section>

      <OrterAvsnitt l={l} alla={alla} />
      <TiderAvsnitt l={l} alla={alla} />
      <LanOmbudTatorter l={l} />

      <BrevladorILanet l={l} />

      <RegionaltLan lan={l.namn} koder={ks.map((k) => k.kommunkod)} sida="postombud" />
      {utanSida.length > 0 && (
        <section aria-labelledby="ovriga">
          <h2 id="ovriga">Övriga kommuner</h2>
          {utanSida.map((k, i) => <KommunAvsnitt key={k.slug} k={k} forst={i === 0 && ombudI(k.kommunkod).length >= 10} />)}
        </section>
      )}

      <section aria-labelledby="andra-lan" className="prosa">
        <h2 id="andra-lan">Övriga län</h2>
        <ul className="sm:columns-2">{andra.map((x) => <li key={x.slug}><a href={lanPath(x)}>{x.namn}</a></li>)}</ul>
      </section>

      <Lankar lankar={[...SOKSIDOR, ...NATVERKSSIDOR, { href: "/postombud", namn: "Postombud i hela Sverige" }]} />
      <Kallista nycklar={["bringApi", "osm", "pts2026"]} datalage={DATALAGE} />
      <Avsandare kallor={["Brings lista över utlämningsställen", "OpenStreetMap (ODbL)", "SCB folkmängd 31 december 2024"]}
        rakning={[`${helTal(om.totalt)} ställen`, `${helTal(inv)} invånare`]} />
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
    niva: "lan",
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
