import type { ReactNode } from "react";
// /postombud/<kommun-slug> för kommuner som klarar kvalitetskravet (se harSida i components/postombud/data.ts).
// Allt som skiljer sidorna åt kommer ur kommunens egen data: antal, nätverk, orter, adresser och öppettider.
import type { Route } from "../../routes";
import type { Kommun, Ombud } from "../../data/types";
import { Brodsmulor } from "../../components/Brodsmulor";
import { breadcrumbLd, url } from "../../lib/seo";
import { Ingress, Artikel, Nyckelkort, Jamfor, Avsandare, textFor } from "../../components/tidning/Tidning";
import { ombudKort, ombudMatt, ombudRiket } from "../../components/tidning/ombudKort";
import { dec1, helTal } from "../../components/tidning/nyckeltal";
import { DATALAGE, KOMMUNER, aldersSpann, brevladaUrl, grannar, harSida, kommunPath, kommunUrl, lanPath, ombudI, rakna } from "../../components/postombud/data";
import { DAGAR, NATVERK_NAMN, dagText, intervall, visningsnamn } from "../../components/postombud/tid";
import { GruppLista, K, PTS, Kallista, Lankar, NATVERKSSIDOR, POSTOMBUD, START, SOKSIDOR, Sidhuvud, Uppdaterad, Svar, Tabell, grupper, placeLd, platser, tal } from "../../components/postombud/ui";
import { Fakta } from "../../components/brevlada/ui";
import { beskr, fyll } from "./text";
import { OmbudJamforelse } from "../../components/Jamforelse";
import { Lokalt } from "../../components/Lokalt";
import { KartaRuta, ombudPunkt } from "../../components/KartaRuta";
import { OppettiderAvsnitt, OmbudTatorter } from "../../components/postombud/oppet";

const NATVERK = ["PostNord", "DHL", "Schenker", "Bring", "Instabox", "Budbee", "Annat"] as const;

/** Sammanfattning per nätverk och typ, bara rader med data. */
export function NatverkTabell({ l, rubrik }: { l: ReturnType<typeof ombudI>; rubrik: string }) {
  const rader = NATVERK.map((n) => {
    const x = l.filter((o) => o.natverk === n);
    return { n, ombud: x.filter((o) => o.typ !== "paketbox" && o.typ !== "foretagscenter").length, box: x.filter((o) => o.typ === "paketbox").length, fc: x.filter((o) => o.typ === "foretagscenter").length, tider: x.filter((o) => o.oppettider).length, tot: x.length };
  }).filter((r) => r.tot);
  return (
    <Tabell rubrik={rubrik}>
      <thead><tr><th scope="col">Fraktbolag</th><th scope="col">Ombud i butik</th><th scope="col">Paketskåp</th><th scope="col">PostNord Inlämning</th><th scope="col">Kända tider</th></tr></thead>
      <tbody>
        {rader.map((r) => (
          <tr key={r.n}><th scope="row">{NATVERK_NAMN[r.n]}</th><td>{r.ombud}</td><td>{r.box}</td><td>{r.fc}</td><td>{r.tider} av {r.tot}</td></tr>
        ))}
      </tbody>
    </Tabell>
  );
}

const oppen = (v: string | null | undefined) => { const i = intervall(v); return !!i && i.length > 0; };
const helaDygnet = (o: Ombud) => !!o.oppettider && DAGAR.every((d) => o.oppettider![d].trim() === "00:00-24:00");
const och = (a: string[]) => (a.length > 1 ? `${a.slice(0, -1).join(", ")} och ${a[a.length - 1]}` : a[0] ?? "");
const plats = (o: Ombud) => `${visningsnamn(o.namn, o.typ, o.natverk)}${o.adress ? ` på ${o.adress}` : o.ort ? ` i ${o.ort}` : ""}`;

/** Natverken sorterade efter antal, utan "Annat". */
const topplista = (l: Ombud[]) => {
  const per = new Map<string, number>();
  for (const o of l) if (o.natverk !== "Annat") per.set(o.natverk, (per.get(o.natverk) ?? 0) + 1);
  return [...per].sort((a, b) => b[1] - a[1]);
};

/** Stegen för att hitta rätt PostNord-ombud. Står på navet /postombud; kommunsidorna länkar dit. */
export function HittaOmbudSteg() {
  return (
    <section aria-labelledby="hitta-ditt-ombud" className="prosa">
      <h2 id="hitta-ditt-ombud">Fyra steg till rätt PostNord-ombud</h2>
      <p>
        PostNord har ombud i samtliga 290 kommuner, {tal(PTS.PostNord.ombud)} totalt enligt PTS <K k="pts2026">PTS</K>. Alla finns inte på vår karta ännu,
        så det kan finnas fler än du ser här. Så tar du reda på vilket ställe som gäller för just ditt paket:
      </p>
      <ol>
        <li><strong>Öppna aviseringen.</strong> Där står ombudet eller skåpet som paketet skickades till, och det behöver inte vara det som ligger närmast.</li>
        <li><strong>Slå upp postnumret.</strong> Skriv in ditt postnummer i PostNords sökning, så ser du vilka paketställen som hör dit. Det är alltid ett eller två <K k="pnServicestalle">PostNord</K>. På samma ställe finns en karta över ombud, paketboxar och brevlådor <K k="pnSokOmbud">PostNord</K>.</li>
        <li><strong>Byt ombud i appen.</strong> I PostNord-appen kan du bestämma vilket ombud dina PostNord-paket ska skickas till <K k="pnValjOmbud">PostNord</K>.</li>
        <li><strong>Ha id redo.</strong> Namnet på legitimationen ska vara mottagarens. Digitalt id i BankID eller Freja eID fungerar också <K k="pnLeg">PostNord</K> <K k="pnFreja">PostNord om Freja</K>.</li>
      </ol>
      <p>Liggetiden skiljer sig mellan fraktbolagen, se <a href="/postombud#liggetid">tabellen längre ner</a>.</p>
    </section>
  );
}

function svarFakta(l: Ombud[], r: ReturnType<typeof rakna>): ([string, ReactNode] | null)[] {
  const topp = topplista(l);
  const dygn = l.filter(helaDygnet).length;
  const son = l.filter((o) => o.oppettider && oppen(o.oppettider.sun)).length;
  return [
    r.ombud ? ["Butiksombud", tal(r.ombud)] : null,
    r.paketbox ? ["Paketskåp", tal(r.paketbox)] : null,
    r.foretagscenter ? ["PostNord Inlämning", tal(r.foretagscenter)] : null,
    ["Med gatuadress", r.medAdress === r.totalt ? "alla" : tal(r.medAdress)],
    topp[0] ? ["Flest", <span data-lista="platser">{topp.slice(0, 3).map(([n, c]) => `${NATVERK_NAMN[n]} ${tal(c)}`).join(", ")}</span>] : null,
    ["Kända öppettider", r.medTider ? tal(r.medTider) : "inga ännu"],
    dygn ? ["Dygnet runt", tal(dygn)] : null,
    son ? ["Söndagsöppet", tal(son)] : null,
  ];
}

/** Helgöppet och dygnet runt, med namn på ställena. */
function Helg({ k, l }: { k: Kommun; l: Ombud[] }) {
  const dygnet = l.filter(helaDygnet);
  const sondag = l.filter((o) => o.oppettider && oppen(o.oppettider.sun) && !helaDygnet(o));
  const lordag = l.filter((o) => o.oppettider && oppen(o.oppettider.sat) && !helaDygnet(o));
  const boxar = l.filter((o) => o.typ === "paketbox");
  const medTider = l.filter((o) => o.oppettider).length;
  if (!boxar.length && !medTider) return null;
  const lista = (x: Ombud[]) => <span data-lista="platser">{x.slice(0, 5).map(plats).join("; ")}{x.length > 5 ? ` samt ${tal(x.length - 5)} till` : ""}</span>;
  return (
    <section aria-labelledby="fragor">
      <h2 id="fragor">Helgöppet</h2>
      <Fakta rubrik={`Helg och dygnet runt i ${k.namn}`} rader={[
        boxar.length ? ["Dygnet runt", dygnet.length ? lista(dygnet) : `inget av ${tal(boxar.length)} skåp`] : null,
        medTider ? ["Söndagsöppet", sondag.length ? lista(sondag) : "inget ställe"] : null,
        medTider ? ["Lördagsöppet", tal(lordag.length)] : null,
      ]} />
    </section>
  );
}

function Sida({ k }: { k: Kommun }) {
  const l = ombudI(k.kommunkod);
  const r = rakna(l);
  const g = grupper(l, k.namn);
  const gr = grannar(k, 8);
  // Övriga kommuner med egen ombudssida (de är få), så att varje sådan sida får länkar från de andra.
  const andraStader = KOMMUNER.filter((x) => x.kommunkod !== k.kommunkod && harSida(x) && !gr.includes(x));
  const alder = aldersSpann(l);
  const smulor = [START, POSTOMBUD, { namn: k.lan, href: lanPath({ slug: k.lanSlug }) }, { namn: k.namn, href: kommunPath(k) }];
  const sondagF = l.find((o) => o.oppettider && oppen(o.oppettider.sun) && !helaDygnet(o));
  const s = [...l].sort((a, b) => a.uppdaterad.localeCompare(b.uppdaterad));
  const ny = s[s.length - 1], ga = s[0];
  const orter = [...new Set(l.map((o) => o.ort).filter((o): o is string => !!o))].map((ort) => {
    const x = l.filter((o) => o.ort === ort);
    return { ort, n: x.length, ombud: x.filter((o) => o.typ !== "paketbox").length, box: x.filter((o) => o.typ === "paketbox").length, tider: x.filter((o) => o.oppettider).length, nat: new Set(x.map((o) => o.natverk).filter((n) => n !== "Annat")).size };
  }).sort((a, b) => b.n - a.n || a.ort.localeCompare(b.ort, "sv"));
  const text = textFor(url(kommunPath(k)));
  const om = ombudMatt(l, k.invanare ?? 0);
  const lanK = KOMMUNER.filter((x) => x.lan === k.lan);
  const lanOm = ombudMatt(lanK.flatMap((x) => ombudI(x.kommunkod)), lanK.reduce((n, x) => n + (x.invanare ?? 0), 0));
  return (
    <div className="max-w-3xl">
      <Brodsmulor smulor={smulor} />
      <div className="bl-etikett">Paket och ombud · {k.lan}</div>
      <Sidhuvud h1={`Postombud i ${k.namn} med öppettider`} />
      <Svar>
        <p>{k.namn}: {platser(r.totalt)} för paket på kartan.</p>
        <Fakta rubrik={`Postombud i ${k.namn}`} rader={svarFakta(l, r)} />
      </Svar>
      <Uppdaterad datum={DATALAGE} />
      <Ingress text={text} kalla="Källor: Bring, OpenStreetMap och SCB" />
      {l.length > 0 && <Nyckelkort rubrik={`Nyckeltal för ombuden i ${k.namn}`} kort={ombudKort(om)} />}
      <Artikel text={text} id="ombudstext">
        {orter.length > 2 && (
          <Jamfor id="jf-orter" rubrik={`Ställen per ort i ${k.namn}`} rader={orter.slice(0, 8).map((x) => ({ namn: x.ort, v: x.n, text: helTal(x.n) }))}
            fot={orter.length > 8 ? `De åtta orterna med flest av ${helTal(orter.length)}.` : undefined} />
        )}
      </Artikel>
      {k.invanare ? (
        <Jamfor id="jf-inv" rubrik="Ställen per 10 000 invånare" rader={[
          { namn: k.namn, v: om.perInv, text: dec1(om.perInv), har: true },
          ...(lanOm.perInv ? [{ namn: k.lan, v: lanOm.perInv, text: dec1(lanOm.perInv), href: lanPath({ slug: k.lanSlug }) }] : []),
          { namn: "Riket", v: ombudRiket().perInv, text: dec1(ombudRiket().perInv) },
        ]} />
      ) : null}

      <KartaRuta sida={kommunPath(k)} typ="ombud" punkter={l.map(ombudPunkt)} plats={`Postombud i ${k.namn}`} />

      <OmbudJamforelse k={k} />

      <Lokalt k={k} sida="postombud" />

      <nav aria-label="På sidan" className="mt-6 rounded-xl border border-border bg-secondary/40 p-5">
        <p className="font-semibold">Hoppa till</p>
        <ul className="mt-2 space-y-1">
          {g.map((x) => <li key={x.id}><a className="inline-block py-1 underline-offset-2 hover:underline" href={`#${x.id}`}>{x.rubrik} ({x.lista.length})</a></li>)}
          <li><a className="inline-block py-1 underline-offset-2 hover:underline" href="#natverk">Fraktbolagen i {k.namn}</a></li>
          <li><a className="inline-block py-1 underline-offset-2 hover:underline" href="#fragor">Helg och dygnet runt</a></li>
          <li><a className="inline-block py-1 underline-offset-2 hover:underline" href="#narliggande">Grannkommuner</a></li>
        </ul>
      </nav>

      <p className="mt-6">
        <a href="/postombud#nara-mig" className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-semibold text-primary-foreground hover:opacity-90">Närmast mig</a>
        {/* Brev med frimärke behöver inget ombud: kommunens brevlådesida (sökningar som "brevlåda <ort>" landar annars här). */}
        <a href={brevladaUrl(k)} className="ml-3 inline-flex min-h-11 items-center rounded-lg border border-border bg-card px-4 font-semibold hover:bg-secondary">Brevlådor i {k.namn}</a>
      </p>

      {g.map((x) => (
        <div key={x.id}>
          <GruppLista g={x} />
        </div>
      ))}

      <section aria-labelledby="natverk">
        <h2 id="natverk">Fraktbolagen</h2>
        <NatverkTabell l={l} rubrik="Per fraktbolag" />
        <Fakta rubrik={`Fraktbolagen i ${k.namn}`} rader={[
          sondagF ? ["Söndag, exempel", <span data-lista="platser">{plats(sondagF)}{sondagF.adress && sondagF.ort ? `, ${sondagF.ort}` : ""}, {dagText(sondagF.oppettider!.sun)}</span>] : null,
          ["Gatuadress", `${tal(r.medAdress)} av ${tal(r.totalt)}`],
          ["Öppettider", `${tal(r.medTider)} av ${tal(r.totalt)}`],
          alder && ny ? ["Nyast ändrad", <span data-lista="platser">{visningsnamn(ny.namn, ny.typ, ny.natverk)}{ny.ort ? `, ${ny.ort}` : ""} ({alder.nyast})</span>] : null,
          alder && ga ? ["Längst orörd", <span data-lista="platser">{visningsnamn(ga.namn, ga.typ, ga.natverk)}{ga.ort ? `, ${ga.ort}` : ""} ({alder.aldst})</span>] : null,
          alder && alder.fore2024 ? ["Ändrade före 2024", `${tal(alder.fore2024)} av ${tal(r.totalt)}`] : null,
        ]} />
      </section>

      {orter.length > 1 && (
        <section aria-labelledby="orter">
          <h2 id="orter">Orterna ({tal(orter.length)})</h2>
          <Tabell rubrik={`Per ort, ${k.namn}`}>
            <thead><tr><th scope="col">Ort</th><th scope="col">Ombud</th><th scope="col">Paketskåp</th><th scope="col">Kända tider</th><th scope="col">Fraktbolag</th></tr></thead>
            <tbody data-lista="platser">
              {orter.map((x) => <tr key={x.ort}><th scope="row">{x.ort}</th><td>{x.ombud}</td><td>{x.box}</td><td>{x.tider}</td><td>{x.nat}</td></tr>)}
            </tbody>
          </Tabell>
        </section>
      )}

      <Helg k={k} l={l} />

      <OppettiderAvsnitt k={k} l={l} />

      <OmbudTatorter k={k} />

      <section aria-labelledby="narliggande" className="prosa">
        <h2 id="narliggande">Grannkommuner</h2>
        <ul data-lista="platser">
          {gr.map((x) => <li key={x.slug}><a href={kommunUrl(x)}>{x.namn}</a> ({tal(ombudI(x.kommunkod).length)})</li>)}
          <li><a href={lanPath({ slug: k.lanSlug })}>Hela {k.lan}</a></li>
        </ul>
      </section>

      {andraStader.length > 0 && (
        <section aria-labelledby="andra-stader" className="prosa">
          <h2 id="andra-stader">Andra kommuner med egen ombudssida</h2>
          <ul data-lista="platser" className="sm:columns-2">
            {andraStader.map((x) => <li key={x.slug}><a href={kommunPath(x)}>{x.namn}</a> ({tal(ombudI(x.kommunkod).length)})</li>)}
          </ul>
        </section>
      )}

      <Lankar lankar={[...SOKSIDOR, { href: "/postombud#gora", namn: "Vad ombudet gör" }, { href: "/postombud#hitta-ditt-ombud", namn: "Rätt PostNord-ombud" }, ...NATVERKSSIDOR]} />
      <Kallista nycklar={["bringApi", "osm"]} datalage={DATALAGE} />
      <Avsandare kallor={["Brings lista över utlämningsställen", "OpenStreetMap (ODbL)", "SCB folkmängd 31 december 2024"]}
        rakning={[`${helTal(om.totalt)} ställen`, `${helTal(k.invanare ?? 0)} invånare`]} />
    </div>
  );
}
export function kommunRoute(k: Kommun): Route {
  const l = ombudI(k.kommunkod);
  const r = rakna(l);
  const path = kommunPath(k);
  const smulor = [START, POSTOMBUD, { namn: k.lan, href: lanPath({ slug: k.lanSlug }) }, { namn: k.namn, href: path }];
  const t1 = `Postombud ${k.namn}: ${tal(r.totalt)} ombud och skåp på karta`;
  const t2 = `Postombud ${k.namn}: ${tal(r.totalt)} ställen på karta`;
  const son = l.filter((o) => o.oppettider && oppen(o.oppettider.sun)).length;
  const typ = [r.ombud ? `${tal(r.ombud)} ombud` : "", r.paketbox ? `${tal(r.paketbox)} paketskåp` : ""].filter(Boolean).join(" och ");
  const bolag = topplista(l).slice(0, 3).map(([n]) => NATVERK_NAMN[n]);
  // Så många bolag som får plats inom 160 tecken, så att beskrivningen aldrig klipps mitt i en uppräkning.
  const bas = `Var ligger postombuden i ${k.namn}? ${typ} på karta med adress och öppettider${son ? `, ${tal(son)} med söndagsöppet` : ""}.`;
  const d = [3, 2, 1].map((n) => (bolag.length ? `${bas} Flest har ${och(bolag.slice(0, n))}.` : bas)).find((x) => x.length <= 160) ?? bas;
  return {
    path,
    niva: "kommun",
    head: {
      title: t1.length <= 60 ? t1 : t2,
      description: beskr(fyll(d, ["Se vad du kan göra där.", "Se också vad du kan göra där.", "Se vad du kan göra på ställena.", "Se vad du kan göra där och när.", "Se vad du kan göra där och vilka som har helgöppet.", "Se vad du kan göra där, vilka som har helgöppet och vilka som är öppna dygnet runt."])),
      path,
      lastmod: DATALAGE,
      jsonld: [breadcrumbLd(smulor), placeLd(`Postombud i ${k.namn}`, path, l)],
    },
    render: () => <Sida k={k} />,
  };
}
