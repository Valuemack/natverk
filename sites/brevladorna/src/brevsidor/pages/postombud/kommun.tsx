// /postombud/<kommun-slug> för kommuner som klarar kvalitetskravet (se harSida i components/postombud/data.ts).
// Allt som skiljer sidorna åt kommer ur kommunens egen data: antal, nätverk, orter, adresser och öppettider.
import type { Route } from "../../routes";
import type { Kommun, Ombud } from "../../data/types";
import { Brodsmulor } from "../../components/Brodsmulor";
import { breadcrumbLd } from "../../lib/seo";
import { DATALAGE, aldersSpann, grannar, kommunPath, kommunUrl, lanPath, ombudI, rakna } from "../../components/postombud/data";
import { DAGAR, NATVERK_NAMN, dagText, intervall, visningsnamn } from "../../components/postombud/tid";
import { GruppLista, K, PTS, Kallista, Lankar, NATVERKSSIDOR, Oberoende, POSTOMBUD, START, SOKSIDOR, Sidhuvud, Uppdaterad, Svar, Tabell, grupper, placeLd, platser, tal } from "../../components/postombud/ui";
import { beskr, fyll } from "./text";
import { OmbudJamforelse } from "../../components/Jamforelse";
import { Lokalt } from "../../components/Lokalt";
import { KartaRuta, ombudPunkt } from "../../components/KartaRuta";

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
          <tr key={r.n}><th scope="row">{NATVERK_NAMN[r.n]}</th><td>{r.ombud || "–"}</td><td>{r.box || "–"}</td><td>{r.fc || "–"}</td><td>{r.tider} av {r.tot}</td></tr>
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

/** Ärligt om täckningen, utan uppskattningar per invånare (ägarens beslut 2026-11-28). */
function HittaDittOmbud({ k, totalt }: { k: Kommun; totalt: number }) {
  return (
    <section data-mall="gemensam" aria-labelledby="saknas-ombud" className="prosa">
      <h2 id="saknas-ombud">Hittar du inte ditt ombud i {k.namn}?</h2>
      <p>
        Listan rymmer {platser(totalt)}, alla hämtade ur OpenStreetMap, och kartan har luckor. I landet som helhet räknade PTS runt {tal(PTS.totalt)} servicepunkter
        för paket, {tal(PTS.PostNord.ombud)} av dem PostNord-ombud <K k="pts2026">PTS</K>. Det ställe som gäller för ditt paket står i aviseringen.
        Läs också <a href="/postombud#hitta-ditt-ombud">fyra steg till rätt ombud</a>.
      </p>
    </section>
  );
}

/** Vad du kan göra på ställena i kommunen, räknat per typ. */
function VadGora({ k, l }: { k: Kommun; l: Ombud[] }) {
  const pn = l.filter((o) => o.natverk === "PostNord" && o.typ !== "paketbox" && o.typ !== "foretagscenter");
  const fc = l.filter((o) => o.typ === "foretagscenter");
  const box = l.filter((o) => o.typ === "paketbox");
  const andra = l.filter((o) => o.typ !== "paketbox" && o.typ !== "foretagscenter" && o.natverk !== "PostNord");
  const boxNat = topplista(box).map(([n, c]) => `${c} hos ${NATVERK_NAMN[n]}`);
  const ex = (x: Ombud[]) => (x.length === 1 ? ` (${plats(x[0])})` : ` (bland dem ${plats(x[0])})`);
  return (
    <section aria-labelledby="gora" className="prosa">
      <h2 id="gora">Vad du kan göra på {l.length === 1 ? "platsen" : `de ${tal(l.length)} platserna`} i {k.namn}</h2>
      <ul>
        {pn.length > 0 && <li><strong>{tal(pn.length)} PostNord-ombud</strong>{ex(pn)}: hämta paket och rek, lämna in förbetalda paket och köpa frimärken eller förpackningar <K k="pnForetagscenter">PostNord</K>.</li>}
        {fc.length > 0 && <li><strong>{tal(fc.length)} PostNord Inlämning</strong>{ex(fc)}: lämna in försändelser och betala frakten i automaten, eftersom disken inte längre säljer frakt <K k="pnForetagscenter">PostNord</K>.</li>}
        {box.length > 0 && <li><strong>{tal(box.length)} paketskåp</strong>{ex(box)}: hämta paket själv med den kod eller app som aviseringen anger{boxNat.length ? `, fördelat ${och(boxNat)}` : ""}.</li>}
        {andra.length > 0 && <li><strong>{tal(andra.length)} ombud för andra fraktbolag eller utan angivet bolag</strong>{ex(andra)}: hämta paket som aviserats dit.</li>}
      </ul>
    </section>
  );
}

function KommunFragor({ k, l }: { k: Kommun; l: Ombud[] }) {
  const dygnet = l.filter(helaDygnet);
  const sondag = l.filter((o) => o.oppettider && oppen(o.oppettider.sun) && !helaDygnet(o));
  const lordag = l.filter((o) => o.oppettider && oppen(o.oppettider.sat) && !helaDygnet(o));
  const boxar = l.filter((o) => o.typ === "paketbox");
  const medTider = l.filter((o) => o.oppettider).length;
  if (!boxar.length && !medTider) return null;
  const lista = (x: Ombud[]) => x.slice(0, 5).map(plats).join("; ") + (x.length > 5 ? ` samt ${tal(x.length - 5)} till` : "");
  return (
    <section aria-labelledby="fragor" className="prosa">
      <h2 id="fragor">Helgöppet och dygnet runt: {tal(sondag.length)} söndagsöppna och {tal(dygnet.length)} dygnet runt i {k.namn}</h2>
      {boxar.length > 0 && (
        <>
          <h3>Går {boxar.length === 1 ? "paketskåpet" : `något av de ${tal(boxar.length)} paketskåpen`} i {k.namn} att öppna dygnet runt?</h3>
          <p>{dygnet.length ? `Ja, ${dygnet.length === 1 ? "ett ställe" : `${tal(dygnet.length)} ställen`} är inlagda som öppna alla timmar: ${lista(dygnet)}.` : boxar.length === 1 ? `Det enda skåpet, ${plats(boxar[0])}, saknar inlagda dygnet runt-tider.` : `Inget av de ${tal(boxar.length)} skåpen, som ${plats(boxar[0])}, är inlagt som öppet dygnet runt.`}</p>
        </>
      )}
      {medTider > 0 && (
        <>
          <h3>{medTider === 1 ? "Har stället med kända tider öppet på helgen?" : `Vilka av de ${tal(medTider)} ställena med kända tider har öppet på helgen?`}</h3>
          <p>{sondag.length ? `På söndagar kan du gå till ${lista(sondag)}.` : medTider === 1 ? "Det enda stället med inlagda tider håller stängt på söndagar." : `Inget av de ${tal(medTider)} ställena med inlagda tider har söndagsöppet.`}{lordag.length > sondag.length ? ` På lördagar är utbudet större, ${tal(lordag.length)} ställen.` : ""}</p>
        </>
      )}
    </section>
  );
}

function svarText(k: Kommun, l: Ombud[], r: ReturnType<typeof rakna>) {
  const topp = topplista(l);
  const dygn = l.filter(helaDygnet).length;
  const son = l.filter((o) => o.oppettider && oppen(o.oppettider.sun)).length;
  const typer = [
    r.ombud ? `${tal(r.ombud)} ombud i butik` : "",
    r.paketbox ? `${tal(r.paketbox)} paketskåp` : "",
    r.foretagscenter ? `${tal(r.foretagscenter)} PostNord Inlämning` : "",
  ].filter(Boolean);
  return (
    <>
      Postombud i {k.namn} finns på {platser(r.totalt)} på kartan: {och(typer)}{r.medAdress ? ` (${r.medAdress === r.totalt ? "alla" : tal(r.medAdress)} med gatuadress)` : ""}.
      {topp[0] ? ` ${NATVERK_NAMN[topp[0][0]]} står för ${tal(topp[0][1])}${topp[1] ? `, ${NATVERK_NAMN[topp[1][0]]} för ${tal(topp[1][1])}` : ""}.` : ""}
      {r.medTider ? ` Öppettider är kända för ${tal(r.medTider)} av dem${dygn ? `, ${tal(dygn)} går att besöka dygnet runt` : ""}${son ? ` och ${tal(son)} har öppet på söndagar` : ""}.` : " Inga öppettider är inlagda ännu."}
    </>
  );
}

function Sida({ k }: { k: Kommun }) {
  const l = ombudI(k.kommunkod);
  const r = rakna(l);
  const g = grupper(l, k.namn);
  const gr = grannar(k, 8);
  const alder = aldersSpann(l);
  const smulor = [START, POSTOMBUD, { namn: k.lan, href: lanPath({ slug: k.lanSlug }) }, { namn: k.namn, href: kommunPath(k) }];
  const topp = topplista(l);
  const sondagF = l.find((o) => o.oppettider && oppen(o.oppettider.sun) && !helaDygnet(o));
  return (
    <div className="max-w-3xl">
      <Brodsmulor smulor={smulor} />
      <Sidhuvud h1={`Postombud i ${k.namn} – var de ligger och när de har öppet`} />
      <Svar>
        <p>{svarText(k, l, r)}</p>
      </Svar>
      <Uppdaterad datum={DATALAGE} />

      <KartaRuta sida={kommunPath(k)} typ="ombud" punkter={l.map(ombudPunkt)} plats={`${k.namn} kommun`} />

      <OmbudJamforelse k={k} />

      <Lokalt k={k} sida="postombud" />

      <nav data-mall="gemensam" aria-label="På sidan" className="mt-6 rounded-xl border border-border bg-secondary/40 p-5">
        <p className="font-semibold">Hoppa till</p>
        <ul className="mt-2 space-y-1">
          {g.map((x) => <li key={x.id}><a className="inline-block py-1 underline-offset-2 hover:underline" href={`#${x.id}`}>{x.rubrik} ({x.lista.length})</a></li>)}
          <li><a className="inline-block py-1 underline-offset-2 hover:underline" href="#gora">Vad du kan göra där</a></li>
          <li><a className="inline-block py-1 underline-offset-2 hover:underline" href="#natverk">Fraktbolagen i {k.namn}</a></li>
          <li><a className="inline-block py-1 underline-offset-2 hover:underline" href="#fragor">Helg och dygnet runt</a></li>
          <li><a className="inline-block py-1 underline-offset-2 hover:underline" href="#narliggande">Grannkommuner</a></li>
        </ul>
      </nav>

      <p data-mall="gemensam" className="mt-6">
        <a href="/postombud/nara-mig" className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-semibold text-primary-foreground hover:opacity-90">Sortera efter avstånd från mig</a>
      </p>

      {g.map((x) => (
        <div key={x.id}>
          <GruppLista g={x} />
        </div>
      ))}

      <VadGora k={k} l={l} />

      <HittaDittOmbud k={k} totalt={r.totalt} />

      <section aria-labelledby="natverk" className="prosa">
        <h2 id="natverk">{topp[0] ? `Fraktbolagen i ${k.namn}: ${NATVERK_NAMN[topp[0][0]]} har ${tal(topp[0][1])} av ${tal(r.totalt)}` : `Fraktbolagen i ${k.namn}`}</h2>
        <NatverkTabell l={l} rubrik={`${k.namn}: ombud och skåp per fraktbolag`} />
        {sondagF && <p>Söndagsöppet har till exempel {plats(sondagF)}{sondagF.adress && sondagF.ort ? ` i ${sondagF.ort}` : ""}, söndag {dagText(sondagF.oppettider!.sun)}.</p>}
        <p>Gatuadress finns för {tal(r.medAdress)} och öppettider för {tal(r.medTider)} av de {platser(r.totalt)} som listas här.</p>
        {alder && (() => {
          const s = [...l].sort((a, b) => a.uppdaterad.localeCompare(b.uppdaterad));
          const ny = s[s.length - 1], ga = s[0];
          return (
            <p>
              Nyast ändrad på kartan är {visningsnamn(ny.namn, ny.typ, ny.natverk)}{ny.ort ? ` i ${ny.ort}` : ""} ({alder.nyast}), och längst orörd är {visningsnamn(ga.namn, ga.typ, ga.natverk)}{ga.ort ? ` i ${ga.ort}` : ""} ({alder.aldst}).
              {alder.fore2024 ? ` ${tal(alder.fore2024)} av ${tal(r.totalt)} punkter har inte ändrats sedan före 2024, så kontrollera dem noga.` : ""}
            </p>
          );
        })()}
      </section>

      <KommunFragor k={k} l={l} />

      <section aria-labelledby="narliggande" className="prosa">
        <h2 id="narliggande">{tal(gr.reduce((n, x) => n + ombudI(x.kommunkod).length, 0))} postombud och skåp i {gr.length} grannkommuner</h2>
        <ul data-lista="platser">
          {gr.map((x) => <li key={x.slug}><a href={kommunUrl(x)}>Postombud {x.namn}</a> ({platser(ombudI(x.kommunkod).length)})</li>)}
          <li><a href={lanPath({ slug: k.lanSlug })}>Hela {k.lan}</a></li>
        </ul>
      </section>

      <Lankar lankar={[...SOKSIDOR, ...NATVERKSSIDOR, { href: "/postombud", namn: "Postombud i hela Sverige" }]} />
      <Oberoende />
      <Kallista nycklar={["osm", "pts2026", "pnForetagscenter"]} datalage={DATALAGE} />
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
  const d = `Var ligger postombuden i ${k.namn}? ${typ} på karta med adress och öppettider${son ? `, ${tal(son)} med söndagsöppet` : ""}.${bolag.length ? ` Flest har ${och(bolag)}.` : ""}`;
  return {
    path,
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
