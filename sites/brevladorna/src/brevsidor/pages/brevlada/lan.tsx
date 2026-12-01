// /brevlada/lan/<lan-slug> för 20 län: kommuntabell med antal och senaste tider. Här visas också kommuner
// som inte har en egen sida: de får ett eget avsnitt här med alla sina lådor (inga tunna sidor, ingen noindex).
// Texten byggs nästan helt av länets egna siffror (antal, andel med tid, tider, orter, adresser), så att två
// länssidor inte delar meningar. Allmänna förklaringar står på startsidan och sidan om tömningstider.
import type { Route } from "../../routes";
import type { Brevlada, Kommun, Lan } from "../../data/types";
import { O } from "../../components/O";
import { breadcrumbLd } from "../../lib/seo";
import { DATALAGE, NATIONELL, harSida, ombudUrl, SEN_KOMMUNER, grannar, kommunPerKod, ladorI, senastTommda, sistaVardag, statistik, namnPa, vidText, lanUrl } from "../../components/brevlada/data";
import { placeLista, sidLista } from "../../components/brevlada/ld";
import { Attribution, BREVLADA, Knapp, LadTabell, MerOmBrevlador, Ram, START, SenastLista, Sidhuvud, Siffror, Svar, beskrivning, forsta, lador, procent, tal } from "../../components/brevlada/ui";
import { kommunHref } from "./kommun";
import { KartaRuta, ladPunkt } from "../../components/KartaRuta";
import { RegionaltLan } from "../../components/Lokalt";

/** "a", "a och b", "a, b och c" */
const och = (d: string[]) => (d.length < 2 ? d.join("") : `${d.slice(0, -1).join(", ")} och ${d[d.length - 1]}`);
const st = (n: number) => `${tal(n)} st`;
/** " vid Storgatan 3" eller tomt när lådan saknar både adress och plats. */
const var_ = (b: Brevlada) => (namnPa(b) ? ` ${vidText(b)}` : "");

/** Avsnitt för en kommun utan egen sida. All text kommer från kommunens egen data. */
function KommunAvsnitt({ k }: { k: Kommun }) {
  const l = [...ladorI(k.kommunkod)].sort((a: Brevlada, b: Brevlada) => (a.ort ?? "~").localeCompare(b.ort ?? "~", "sv") || (namnPa(a) ?? "~").localeCompare(namnPa(b) ?? "~", "sv"));
  const s = statistik(l);
  const g = grannar(k, 3);
  const orter = k.orter.slice(0, 3);
  const sist = senastTommda(l, 1)[0];
  const forstaMedNamn = l.find((b) => namnPa(b));
  const ombud = k.antalOmbud
    ? <a className="underline underline-offset-2" href={ombudUrl(k)}>{k.antalOmbud === 1 ? "ett postombud eller en paketbox" : `${tal(k.antalOmbud)} postombud och paketboxar`}</a>
    : null;
  const en = l.length === 1;
  // "flest i A (3) och B (1)" när antalen skiljer sig, annars bara orterna.
  const ortText = !orter.length ? null
    : k.orter.length === 1 && orter[0].antal === l.length && !en ? <>, alla i {orter[0].namn}</>
    : orter[0].antal > 1 ? <>; störst är {orter[0].namn} med {tal(orter[0].antal)}{orter[1] ? `, följt av ${orter.slice(1).map((o) => `${o.namn} med ${tal(o.antal)}`).join(" samt ")}` : ""}</>
    : en ? <>, i {orter[0].namn}</>
    : <>, {k.orter.length > 3 ? "bland annat " : ""}i {och(orter.map((o) => o.namn))}</>;
  return (
    <section aria-labelledby={`kommun-${k.slug}`} className="scroll-mt-4">
      <h3 id={`kommun-${k.slug}`} className="scroll-mt-4 text-xl">Brevlådor i {k.namn}</h3>
      <p className="mt-2 text-muted-foreground">
        {l.length ? (
          <>
            PostNords lista har {lador(l.length)} i {k.namn}{ombud ? <>, och kartan har dessutom {ombud}</> : null}{ortText}.{" "}
            {s.medTid
              ? <>{s.dagliga ? `${tal(s.dagliga)} av dem töms varje vardag` : "Ingen av dem töms varje vardag"}{sist ? <>, och sist töms lådan{var_(sist)} kl. {sistaVardag(sist)}</> : null}.</>
              : <>{en ? "Den saknar" : "Ingen av dem har"} tid i listan, så läs skylten{forstaMedNamn ? <>{en ? " på lådan" : ", till exempel på lådan"} {vidText(forstaMedNamn)}</> : null}.</>}
          </>
        ) : (
          <>Ingen brevlåda i {k.namn} finns i PostNords lista{ombud ? <>, men där finns {ombud}</> : null}.</>
        )}
      </p>
      {g.length > 0 && (
        <p data-mall="gemensam" className="mt-1 text-sm text-muted-foreground">
          Grannkommuner: {g.map((x, i) => <span key={x.slug}>{i ? " · " : ""}<a className="underline underline-offset-2" href={kommunHref(x)}>{x.namn}</a></span>)}
        </p>
      )}
      {l.length > 0 && <LadTabell lador={l} rubrik={`Alla brevlådor i ${k.namn}`} visaOrt rapport />}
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
  // Andel med tid per kommun, bland kommuner med minst fem lådor (färre ger slumpartade andelar).
  // Andel lådor som töms varje vardag per kommun, bland kommuner med minst fem lådor.
  const dagl = (k: Kommun) => ladorI(k.kommunkod).filter((b) => b.daglig).length;
  const tackning = ks.filter((k) => k.antalBrevlador >= 5).sort((a, b) => dagl(b) / b.antalBrevlador - dagl(a) / a.antalBrevlador || b.antalBrevlador - a.antalBrevlador);
  const bast = tackning[0], samst = tackning.length > 1 ? tackning[tackning.length - 1] : undefined;
  const sistKommun = sist ? per.get(sist.kommunkod) : undefined;
  const jamfor = pLan > pRiket ? `en högre andel än i hela landet (${pRiket} %)` : pLan < pRiket ? `en lägre andel än i hela landet (${pRiket} %)` : `samma andel som i hela landet`;
  return (
    <div className="max-w-4xl">
      <Sidhuvud smulor={smulor} h1={`Brevlådor i ${l.namn}: karta och tömningstider`} />
      <Svar datum={DATALAGE}>
        <p>
          {l.namn} har {lador(l.antalBrevlador)} på kartan, utspridda över {ks.length} kommuner.
          {storst && <> Flest står i {storst.namn} ({st(storst.antalBrevlador)}, {procent(storst.antalBrevlador, l.antalBrevlador)} % av länets lådor){minst && <> och färst i {minst.namn} ({st(minst.antalBrevlador)})</>}.</>}
          {sist && sistKommun && <> Sista tömningen på vardagar sker kl. {sistaVardag(sist)}{var_(sist)} ({sistKommun.namn}).</>}
          {" "}{tal(s.dagliga)} lådor ({pLan} %) töms varje vardag, {jamfor}.
          {utan.length > 0 && <> {och(utan.map((k) => k.namn))} saknar ännu kartlagda lådor.</>}
        </p>
      </Svar>
      <Siffror rader={[
        { etikett: "Brevlådor", varde: tal(l.antalBrevlador), not: "enligt PostNords lista" },
        { etikett: "Töms varje vardag", varde: `${pLan} %`, not: `${tal(s.dagliga)} lådor` },
        { etikett: "Sista tömning", varde: s.senaste ?? "–", not: "mån–fre" },
        { etikett: "Postnummer", varde: tal(new Set(ks.flatMap((k) => ladorI(k.kommunkod)).map((b) => b.postnummer).filter(Boolean)).size), not: "med brevlåda" },
      ]} />
      <KartaRuta sida={lanPath(l)} typ="brevlada" punkter={alla.map(ladPunkt)} plats={l.namn} />
      {/* Kartan har egen knapp för närmaste låda; länken behövs bara när kartan saknas. */}
      {alla.length === 0 && <div className="mt-6"><Knapp href="/brevlada/nara-mig">Visa närmaste brevlåda</Knapp></div>}

      <section aria-labelledby="kommuner">
        <h2 id="kommuner">Brevlådor per kommun: {tal(l.antalBrevlador)} lådor i {ks.length} kommuner</h2>
        <p className="mt-2 text-muted-foreground">
          {tre.length === 3 && <>{och(tre.map((k) => k.namn))} har tillsammans {tal(treSumma)} av länets lådor ({procent(treSumma, l.antalBrevlador)} %). </>}
          {bast && <>Störst andel lådor som töms varje vardag har {bast.namn}, där {tal(dagl(bast))} av {tal(bast.antalBrevlador)} töms dagligen{samst && samst !== bast ? <>; minst har {samst.namn}, {dagl(samst) ? `med ${tal(dagl(samst))} av ${tal(samst.antalBrevlador)}` : `där ingen av ${tal(samst.antalBrevlador)} töms varje vardag`}</> : null}. </>}
          {egna.length > 0 && <>{egna.length === ks.length ? `Alla ${ks.length}` : `${egna.length} av ${ks.length}`} kommuner har en egen sida med karta och lådlista{ovriga.length ? <>, {ovriga.length === 1 ? `${ovriga[0].namn} står` : `de ${ovriga.length} övriga står`} <a className="underline underline-offset-2" href="#ovriga">längre ner</a></> : null}.</>}
        </p>
        <Ram rubrik={`Brevlådor per kommun i ${l.namn}`}>
          <thead>
            <tr><th scope="col">Kommun</th><th scope="col">Lådor</th><th scope="col">Varje vardag</th><th scope="col">Sista tid</th><th scope="col">Vanligast</th></tr>
          </thead>
          <tbody>
            {ks.map((k) => (
              <tr key={k.kommunkod}>
                <td><a className="inline-block py-1 font-medium underline underline-offset-2" href={kommunHref(k)}>{k.namn}</a></td>
                <td className="tabular-nums">{tal(k.antalBrevlador)}</td>
                <td className="tabular-nums">{tal(dagl(k))}</td>
                <td className="tabular-nums">{k.senasteTomning ?? "–"}</td>
                <td className="tabular-nums">{k.vanligasteTid ?? "–"}</td>
              </tr>
            ))}
          </tbody>
        </Ram>
      </section>

      {s.medVardag > 0 && (
        <section aria-labelledby="tider">
          <h2 id="tider">När töms brevlådorna i {l.namn}?</h2>
          <p className="mt-2 text-muted-foreground">
            {vanl && <>Vanligaste sista tid på vardagar är kl. {vanl.tid}, som {lador(vanl.antal)} i länet har. </>}
            Av {tal(s.medVardag)} lådor med vardagstid töms {tal(s.fore12)} före kl. 12 och {tal(s.fran16)} kl. 16 eller senare
{s.dagliga ? <>, och {tal(s.dagliga)} av dem töms varje vardag.</> : "."}
          </p>
          {topp.length > 0 && (
            <>
              <h3>De {topp.length} lådor i {l.namn} som töms sist</h3>
              <SenastLista lador={topp} kommunLank={(b) => { const k = per.get(b.kommunkod); return k ? { namn: k.namn, href: kommunHref(k) } : null; }} />
            </>
          )}
          {sen.length > 0 && (
            <ul className="mt-4 space-y-1">
              {sen.map((x) => <li key={x.k.slug}><a className="underline underline-offset-2" href={`${kommunHref(x.k)}#sen-tomning`}>Sen tömning i {x.k.namn}</a>: {lador(x.lador.length)} töms kl. 16 eller senare</li>)}
            </ul>
          )}
        </section>
      )}

      {ovriga.length > 0 && (
        <section aria-labelledby="ovriga-rubrik" id="ovriga" className="scroll-mt-4">
          <h2 id="ovriga-rubrik">{ovriga.length === 1 ? `Brevlådorna i ${ovriga[0].namn}` : `Fler kommuner i ${l.namn}: ${tal(ovriga.length)} med ${lador(ovrigaLador)}`}</h2>
          <p className="mt-2 text-muted-foreground">
            {(() => { const sma = ovriga.filter((k) => k.antalBrevlador < 10), senare = ovriga.length - sma.length;
              return <>{sma.length ? <>{sma.length <= 3 ? och(sma.map((k) => `${k.namn} (${tal(k.antalBrevlador)})`)) : `${tal(sma.length)} kommuner`} {sma.length === 1 ? "har" : "har var"} färre än tio brevlådor och får ingen egen sida. </> : null}{senare ? <>{senare === 1 ? "En kommun får" : `${tal(senare)} kommuner får`} en egen sida senare. </> : null}Här står alla {lador(ovrigaLador)} i {senare || sma.length > 1 ? "dem" : "den"}, kommun för kommun.</>; })()}
          </p>
          {ovriga.map((k) => <KommunAvsnitt key={k.slug} k={k} />)}
        </section>
      )}

      <section aria-labelledby="rapportera-rubrik" id="rapportera" className="scroll-mt-4">
        <h2 id="rapportera-rubrik">Stämmer inte en låda?</h2>
        <p className="mt-2 text-muted-foreground">
          {l.antalBrevlador - l.medTid > 0
            ? <>{tal(l.antalBrevlador - l.medTid)} av länets {tal(l.antalBrevlador)} lådor saknar känd tid. Läs då tiden på skylten.</>
            : <>Alla lådor i länet har en känd vardagstid. Har någon av de {tal(l.antalBrevlador)} lådorna flyttats eller fått ny tid gäller skylten, och kartan rättas när PostNords lista uppdateras.</>}
        </p>
      </section>

      <RegionaltLan lan={l.namn} koder={ks.map((k) => k.kommunkod)} sida="brevlada" />
      <MerOmBrevlador />
      <Attribution datum={DATALAGE} />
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
  const description = beskrivning(`Brevlådor i ${l.namn} på karta: ${tal(l.antalBrevlador)} postlådor i ${ks.length} kommuner, med gata, ort och sista tömning på vardag och lördag.`, [
    s.senaste ? `Sist töms en låda kl. ${s.senaste}.` : "",
    `${tal(s.dagliga)} töms varje vardag.`,
    "Källa: PostNords brevlådelista.",
    "Kommun för kommun.",
  ].filter(Boolean));
  return {
    path,
    head: {
      title, description, path, lastmod: DATALAGE,
      jsonld: [
        breadcrumbLd([START, BREVLADA, { namn: l.namn, href: path }]),
        ...(l.antalBrevlador ? [placeLista(`Brevlådor i ${l.namn}`, path, ks.flatMap((k) => ladorI(k.kommunkod)))] : []),
        sidLista(`Brevlådor per kommun i ${l.namn}`, ks.filter(harSida).map((k) => ({ namn: `Brevlådor i ${k.namn}`, href: kommunHref(k) }))),
      ],
    },
    render: () => <Sida l={l} />,
  };
}
