// /brevlada/lan/<lan-slug> för 20 län: kommuntabell med antal och senaste tider. Här visas också kommuner
// som inte har en egen sida: de får ett eget avsnitt här med alla sina lådor (inga tunna sidor, ingen noindex).
// Siffrorna står i tabeller och faktarader ur länets egen data, inte i mallmeningar (ägarens beslut 2026-12-02).
// Allmänna förklaringar står på /om och sidan om tömningstider.
import type { Route } from "../../routes";
import type { Brevlada, Kommun, Lan } from "../../data/types";
import { breadcrumbLd, url, type Head } from "../../lib/seo";
import { Ingress, Artikel, Nyckelkort, mattKort, Tidsbild, Jamfor, Avsandare, textFor } from "../../components/tidning/Tidning";
import { kommunMatt, lanMatt, riketMatt, lanPlats, perHalvtimme, dec1, pctTal, helTal, AREAL } from "../../components/tidning/nyckeltal";
import { DATALAGE, NATIONELL, harSida, ombudUrl, SEN_KOMMUNER, grannar, kommunPerKod, ladorI, senastTommda, sistaVardag, statistik, namnPa, vidText, lanUrl } from "../../components/brevlada/data";
import { placeLista, sidLista } from "../../components/brevlada/ld";
import { datumSv, BREVLADA, Fakta, Knapp, LadTabell, MerOmBrevlador, Ram, START, SenastLista, Sidhuvud, Svar, beskrivning, forsta, lador, procent, tal } from "../../components/brevlada/ui";
import { kommunHref } from "./kommun";
import { KartaRuta, ladPunkt } from "../../components/KartaRuta";
import { RegionaltLan } from "../../components/Lokalt";
import { nytt } from "../../frys";
import { LanTatorter, tatorterKommun } from "../../components/brevlada/lanTatorter";

/** "a", "a och b", "a, b och c" */
const och = (d: string[]) => (d.length < 2 ? d.join("") : `${d.slice(0, -1).join(", ")} och ${d[d.length - 1]}`);
/** "vid Storgatan 3 i Ödåkra" eller tomt när lådan saknar både adress och plats. */
const var_ = (b: Brevlada) => (namnPa(b) ? `, ${vidText(b)}${b.ort ? ` i ${b.ort}` : ""}` : "");

/** Avsnitt för en kommun utan egen sida. All text kommer från kommunens egen data. */
function KommunAvsnitt({ k }: { k: Kommun }) {
  const l = [...ladorI(k.kommunkod)].sort((a: Brevlada, b: Brevlada) => (a.ort ?? "~").localeCompare(b.ort ?? "~", "sv") || (namnPa(a) ?? "~").localeCompare(namnPa(b) ?? "~", "sv"));
  const s = statistik(l);
  const g = grannar(k, 3);
  const sist = senastTommda(l, 1)[0];
  return (
    <section aria-labelledby={`kommun-${k.slug}`} className="scroll-mt-4">
      <h3 id={`kommun-${k.slug}`} className="scroll-mt-4 text-xl">{k.namn}</h3>
      <Fakta rubrik={`Brevlådor i ${k.namn}`} rader={[
        ["Lådor", l.length ? tal(l.length) : "inga i PostNords lista"],
        k.orter.length ? ["Orter", k.orter.slice(0, 3).map((o) => `${o.namn} (${tal(o.antal)})`).join(", ") + (k.orter.length > 3 ? ` och ${tal(k.orter.length - 3)} till` : "")] : null,
        l.length ? ["Varje vardag", s.dagliga ? tal(s.dagliga) : "ingen"] : null,
        sist ? ["Sist", `kl. ${sistaVardag(sist)}${var_(sist)}`] : l.length ? ["Tömningstid", "saknas, läs skylten"] : null,
        k.antalOmbud ? ["Ombud, skåp", <a className="underline underline-offset-2" href={ombudUrl(k)}>{tal(k.antalOmbud)}</a>] : null,
        g.length ? ["Grannkommuner", <>{g.map((x, i) => <span key={x.slug}>{i ? " · " : ""}<a className="underline underline-offset-2" href={kommunHref(x)}>{x.namn}</a></span>)}</>] : null,
      ]} />
      {l.length > 0 && <LadTabell lador={l} rubrik={`Alla lådor, ${k.namn}`} visaOrt rapport />}
    </section>
  );
}

export const lanPath = (l: Lan) => lanUrl(l.slug);
const kommunerI = (l: Lan): Kommun[] =>
  l.kommuner.map((kod) => kommunPerKod.get(kod)).filter((k): k is Kommun => !!k).sort((a, b) => b.antalBrevlador - a.antalBrevlador || a.namn.localeCompare(b.namn, "sv"));

function Sida({ l }: { l: Lan }) {
  const ks = kommunerI(l);
  const alla = ks.flatMap((k) => ladorI(k.kommunkod));
  const s = statistik(alla);
  const topp = senastTommda(alla, 5);
  const sist = topp[0];
  const per = new Map(ks.map((k) => [k.kommunkod, k]));
  const medLador = ks.filter((k) => k.antalBrevlador > 0);
  const utan = ks.filter((k) => !k.antalBrevlador);
  const egna = ks.filter(harSida);
  const ovriga = ks.filter((k) => !harSida(k)).sort((a, b) => a.namn.localeCompare(b.namn, "sv"));
  const ovrigaLador = ovriga.reduce((n, k) => n + k.antalBrevlador, 0);
  const sen = SEN_KOMMUNER.filter((x) => x.k.lan === l.namn);
  const smulor = [START, BREVLADA, { namn: l.namn, href: lanPath(l) }];
  const storst = medLador[0];
  const minst = medLador.length > 1 ? medLador[medLador.length - 1] : undefined;
  const pLan = procent(s.dagliga, s.antal);
  const pRiket = procent(NATIONELL.dagliga, NATIONELL.antal);
  const vanl = s.vanligaste[0];
  const tre = medLador.slice(0, 3);
  const treSumma = tre.reduce((n, k) => n + k.antalBrevlador, 0);
  // Andel lådor som töms varje vardag per kommun, bland kommuner med minst fem lådor (färre ger slumpartade andelar).
  const dagl = (k: Kommun) => ladorI(k.kommunkod).filter((b) => b.daglig).length;
  const tackning = ks.filter((k) => k.antalBrevlador >= 5).sort((a, b) => dagl(b) / b.antalBrevlador - dagl(a) / a.antalBrevlador || b.antalBrevlador - a.antalBrevlador);
  const bast = tackning[0], samst = tackning.length > 1 ? tackning[tackning.length - 1] : undefined;
  const sistKommun = sist ? per.get(sist.kommunkod) : undefined;
  const sma = ovriga.filter((k) => k.antalBrevlador < 10);
  const text = textFor(url(lanPath(l)));
  const L = lanMatt(l.namn), R = riketMatt();
  const pl = lanPlats(l, (x) => x.perInv);
  // Länssidans egen jämförelse: alla kommuner med lådor rangordnade efter lådor per 10 000 invånare.
  const rang = medLador.map((k) => ({ k, m: kommunMatt(k) })).filter((x) => x.m.invanare > 0).sort((a, b) => b.m.perInv - a.m.perInv || a.k.namn.localeCompare(b.k.namn, "sv"));
  const rangSen = medLador.map((k) => ({ k, m: kommunMatt(k) })).filter((x) => x.m.antal >= 5).sort((a, b) => b.m.andelSen - a.m.andelSen || a.k.namn.localeCompare(b.k.namn, "sv"));
  return (
    <div className="max-w-4xl">
      <Sidhuvud etikett={`Länet · ${ks.length} kommuner`} smulor={smulor} h1={`${l.namn}: brevlådor och tömningstider`} />
      <Svar datum={DATALAGE}>
        <p>{l.namn}: {lador(l.antalBrevlador)} i {ks.length} kommuner.</p>
        <Fakta rubrik={`Nyckeltal för ${l.namn}`} rader={[
          storst ? ["Flest lådor", `${storst.namn} (${tal(storst.antalBrevlador)}, ${procent(storst.antalBrevlador, l.antalBrevlador)} %)`] : null,
          minst ? ["Färst lådor", `${minst.namn} (${tal(minst.antalBrevlador)})`] : null,
          ["Varje vardag", `${tal(s.dagliga)} (${pLan} %, hela landet ${pRiket} %)`],
          sist && sistKommun ? ["Sista tömning", `kl. ${sistaVardag(sist)}, ${sistKommun.namn}`] : null,
          l.antalBrevlador - l.medTid > 0 ? ["Utan känd tid", `${tal(l.antalBrevlador - l.medTid)} av ${tal(l.antalBrevlador)}`] : null,
          utan.length ? ["Utan lådor i listan", och(utan.map((k) => k.namn))] : null,
        ]} />
      </Svar>
      <Ingress text={text} kalla="Källor: PostNord och SCB" />
      {rang.length > 1 && (
        <Jamfor id="jf-rang" rubrik="Kommunerna efter lådor per invånare" rader={rang.map((x) => ({ namn: x.k.namn, v: x.m.perInv, text: dec1(x.m.perInv), href: kommunHref(x.k) }))}
          fot={`Länet ${dec1(L.perInv)}, riket ${dec1(R.perInv)}.`} />
      )}
      {alla.length > 0 && <Nyckelkort rubrik={`Nyckeltal för ${l.namn}`} kort={mattKort(L, R, `plats ${pl.plats} av ${pl.av} län`)} />}
      <Artikel text={text}>
        {s.medVardag >= 5 && <Tidsbild rubrik={`Tömningstider i ${l.namn}, vardagar`} rader={perHalvtimme(alla)} />}
      </Artikel>
      {!text && s.medVardag >= 5 && <Tidsbild rubrik={`Tömningstider i ${l.namn}, vardagar`} rader={perHalvtimme(alla)} />}
      {rangSen.length > 1 && (
        <Jamfor id="jf-sen" rubrik="Andel sena lådor per kommun" rader={rangSen.map((x) => ({ namn: x.k.namn, v: x.m.andelSen, text: pctTal(x.m.andelSen), href: kommunHref(x.k) }))}
          fot={`Länet ${pctTal(L.andelSen)}, riket ${pctTal(R.andelSen)}.`} />
      )}
      <KartaRuta sida={lanPath(l)} typ="brevlada" punkter={alla.map(ladPunkt)} plats={l.namn} rubrik={`Karta: brevlådor i ${l.namn}`} />
      {/* Kartan har egen knapp för närmaste låda; länken behövs bara när kartan saknas. */}
      {alla.length === 0 && <div className="mt-6"><Knapp href="/brevlada#hitta">Närmaste låda</Knapp></div>}

      <p className="bl-dataskiljare" aria-hidden="true">Kommun för kommun</p>
      {/* Städernas egna sidor högt upp (granskningen 2026-12-10: frågor som "brevlådor jönköping" landar på länssidan). */}
      {nytt() && egna.length > 0 && (
        <section aria-labelledby="stader">
          <h2 id="stader">{egna.length === 1 ? `Egen sida för ${egna[0].namn}` : `${egna.length} kommuner med egen sida`}</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {[...egna].sort((a, b) => b.antalBrevlador - a.antalBrevlador).map((k) => (
              <li key={k.slug}><a className="underline underline-offset-2" href={kommunHref(k)}>Brevlådor i {k.namn}</a> <span className="text-sm text-muted-foreground">({tal(k.antalBrevlador)} lådor{k.senasteTomning ? `, sista ${k.senasteTomning}` : ""})</span></li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="kommuner">
        <h2 id="kommuner">{ks.length} kommuner i {l.namn}</h2>
        <Fakta rubrik={`Kommunerna i ${l.namn}`} rader={[
          tre.length === 3 ? ["Tre största", `${och(tre.map((k) => k.namn))}: ${tal(treSumma)} lådor (${procent(treSumma, l.antalBrevlador)} %)`] : null,
          bast ? ["Störst andel dagliga", `${bast.namn}, ${tal(dagl(bast))} av ${tal(bast.antalBrevlador)}`] : null,
          samst && samst !== bast ? ["Minst andel dagliga", `${samst.namn}, ${tal(dagl(samst))} av ${tal(samst.antalBrevlador)}`] : null,
          ["Egen kommunsida", `${tal(egna.length)} av ${tal(ks.length)}`],
        ]} />
        <Ram rubrik={`Kommunerna i ${l.namn}`}>
          <thead>
            <tr><th scope="col">Kommun</th><th scope="col">Lådor</th><th scope="col">Varje vardag</th><th scope="col">Sista tid</th><th scope="col">Vanligast</th><th scope="col">Tätorter</th><th scope="col">Tätorter utan daglig låda</th></tr>
          </thead>
          <tbody>
            {ks.map((k) => (
              <tr key={k.kommunkod}>
                <td><a className="inline-block py-1 font-medium underline underline-offset-2" href={kommunHref(k)}>{k.namn}</a></td>
                <td className="tabular-nums">{tal(k.antalBrevlador)}</td>
                <td className="tabular-nums">{tal(dagl(k))}</td>
                <td className="tabular-nums">{k.senasteTomning ?? "ingen känd tid"}</td>
                <td className="tabular-nums">{k.vanligasteTid ?? "ingen känd tid"}</td>
                <td className="tabular-nums">{tal(tatorterKommun(k.kommunkod)?.antal ?? 0)}</td>
                <td className="tabular-nums">{tal(tatorterKommun(k.kommunkod)?.utanDaglig ?? 0)}</td>
              </tr>
            ))}
          </tbody>
        </Ram>
      </section>

      {s.medVardag > 0 && (
        <section aria-labelledby="tider">
          <h2 id="tider">Tömningstider</h2>
          <Fakta rubrik={`Tömningstider i ${l.namn}`} rader={[
            ["Kända tider", lador(s.medVardag)],
            vanl ? ["Vanligast", `kl. ${vanl.tid} (${lador(vanl.antal)})`] : null,
            ["Förmiddag", lador(s.fore12)],
            ["Från 16", lador(s.fran16)],
          ]} />
          {topp.length > 0 && (
            <>
              <h3>Sist i länet</h3>
              <SenastLista lador={topp} kommunLank={(b) => { const k = per.get(b.kommunkod); return k ? { namn: k.namn, href: kommunHref(k) } : null; }} />
            </>
          )}
          {sen.length > 0 && (
            <>
              <h3>Sena lådor, från kl. 16</h3>
              <ul className="mt-2 space-y-1">
                {sen.map((x) => <li key={x.k.slug}><a className="underline underline-offset-2" href={`${kommunHref(x.k)}#sen-tomning`}>{x.k.namn}</a>: {lador(x.lador.length)}</li>)}
              </ul>
            </>
          )}
        </section>
      )}

      <LanTatorter l={l} />

      {ovriga.length > 0 && (
        <section aria-labelledby="ovriga-rubrik" id="ovriga" className="scroll-mt-4">
          <h2 id="ovriga-rubrik">{ovriga.length === 1 ? `Brevlådorna i ${ovriga[0].namn}` : "Övriga kommuner"}</h2>
          <Fakta rubrik="Kommuner utan egen sida" rader={[
            ["Kommuner", tal(ovriga.length)],
            ["Lådor", tal(ovrigaLador)],
            sma.length ? ["Färre än tio lådor", sma.length <= 3 ? och(sma.map((k) => `${k.namn} (${tal(k.antalBrevlador)})`)) : tal(sma.length)] : null,
            ovriga.length - sma.length ? ["Tio lådor eller fler", tal(ovriga.length - sma.length)] : null,
          ]} />
          {ovriga.map((k) => <KommunAvsnitt key={k.slug} k={k} />)}
        </section>
      )}

      <RegionaltLan lan={l.namn} koder={ks.map((k) => k.kommunkod)} sida="brevlada" />
      <MerOmBrevlador />
      <Avsandare
        kallor={[
          `PostNords brevlådelista (januari 2026, sammanställd ${datumSv(DATALAGE)}; 442 tömningstider uppdaterade hösten 2026 enligt brevlådor.nu)`,
          "SCB folkmängd 31 december 2024",
          `SCB landareal ${AREAL.ar}`,
        ]}
        rakning={[`${helTal(L.antal)} lådor`, `${helTal(L.invanare)} invånare`, `${helTal(L.areal)} km² land`]}
      />
    </div>
  );
}

export function lanRoute(l: Lan): Route {
  const path = lanPath(l);
  const ks = kommunerI(l);
  const s = statistik(ks.flatMap((k) => ladorI(k.kommunkod)));
  const title = forsta([
    `Brevlådor i ${l.namn}: ${l.antalBrevlador} lådor, tider och karta`,
    `Brevlådor i ${l.namn}: ${l.antalBrevlador} lådor och tider`,
    `Brevlådor i ${l.namn}: ${l.antalBrevlador} lådor`,
    `Brevlådor i ${l.namn}`,
  ], 60);
  const description = beskrivning(`Brevlådor i ${l.namn} på karta: ${tal(l.antalBrevlador)} postlådor i ${ks.length} kommuner, med gata, ort och sista tömning på vardagar.`, [
    s.senaste ? `Sist töms en låda kl. ${s.senaste}.` : "",
    `${tal(s.dagliga)} töms varje vardag.`,
    "Källa: PostNords brevlådelista.",
    "Kommun för kommun.",
  ].filter(Boolean));
  // Snabbknappen: länets sist tömda låda, med vägbeskrivning och status i webbläsaren.
  const sist = senastTommda(ks.flatMap((k) => ladorI(k.kommunkod)), 1)[0];
  const sistNamn = sist ? `${namnPa(sist) ?? "Låda utan känd adress"}${sist.ort ? `, ${sist.ort}` : ""}` : "";
  const cta = sist
    ? {
        lada: [sist.lat, sist.lon, `Sist i länet: ${sistNamn}`, sist.tomning.vardag, sist.tomning.lordag, sist.varannan ?? null] as NonNullable<NonNullable<Head["cta"]>["lada"]>,
        status: `Sist kl. ${sistaVardag(sist)}: ${sistNamn}`,
      }
    : undefined;
  return {
    path,
    niva: "lan",
    head: {
      title, description, path, lastmod: DATALAGE, cta,
      jsonld: [
        breadcrumbLd([START, BREVLADA, { namn: l.namn, href: path }]),
        ...(l.antalBrevlador ? [placeLista(`Brevlådor i ${l.namn}`, path, ks.flatMap((k) => ladorI(k.kommunkod)))] : []),
        sidLista(`Brevlådor per kommun i ${l.namn}`, ks.filter(harSida).map((k) => ({ namn: `Brevlådor i ${k.namn}`, href: kommunHref(k) }))),
      ],
    },
    render: () => <Sida l={l} />,
  };
}
