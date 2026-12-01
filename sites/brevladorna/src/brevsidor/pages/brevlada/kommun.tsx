// /brevlada/<kommun-slug> för alla 290 kommuner. All text byggs av kommunens egen data (antal, orter, tider) och
// jämförs med länet, så två kommunsidor skiljer sig åt i sak och inte bara i ordval. Ordningen följer sajtens tre
// frågor: var står lådan (karta, orter), när töms den (tider) och hinner jag i dag (nedräkningen).
// Kommuner som inte klarar kvalitetskravet (harSida i components/brevlada/regel.ts) får ingen egen sida; de visas
// som ett avsnitt på länssidan (se lan.tsx).
import type { Route } from "../../routes";
import type { Brevlada, Kommun } from "../../data/types";
import { O } from "../../components/O";
import { breadcrumbLd, slug } from "../../lib/seo";
import { DATALAGE, KOMMUNER, kommunUrl, kommunPerKod, grannar, ladorI, lanPerNamn, senSidaFinns, senastTommda, statistik, vidText, namnPa, type Stat } from "../../components/brevlada/data";
import { placeLista } from "../../components/brevlada/ld";
import { SEN_GRANS, lanUrl, lanArKommun, lanPerSlug } from "../../components/brevlada/data";
import { SenTomningAvsnitt } from "./sen-tomning";
import { BrevladaJamforelse } from "../../components/Jamforelse";
import { Lokalt, officielltAntal } from "../../components/Lokalt";
import { KartaRuta, ladPunkt } from "../../components/KartaRuta";
import { sistaTid, tidLista, dagarText, FASTA_DAGAR } from "../../components/brevlada/tid";
import { Attribution, LaggTill, Knapp, LadTabell, MerOmBrevlador, START, SenastLista, Sidhuvud, Siffror, Svar, beskrivning, forsta, lador, procent, tal } from "../../components/brevlada/ui";

const UTAN_ORT = "Utan angiven ort";
export const lanHref = (lanSlug: string) => lanUrl(lanSlug);
/** Länk till kommunen: egen sida om den finns, annars avsnittet på länssidan. */
export const kommunHref = (k: Kommun) => kommunUrl(k);

const lista = (x: string[]) => (x.length <= 1 ? x.join("") : `${x.slice(0, -1).join(", ")} och ${x[x.length - 1]}`);
const forstaTid = (v: string | null | undefined) => tidLista(v)[0] ?? null;

type Grupp = { ort: string; lador: Brevlada[] };
function grupper(l: Brevlada[]): { stora: Grupp[]; ovriga: Brevlada[] } {
  const per = new Map<string, Brevlada[]>();
  for (const b of l) {
    const o = b.ort ?? UTAN_ORT;
    per.set(o, [...(per.get(o) ?? []), b]);
  }
  const alla = [...per].map(([ort, lador]) => ({ ort, lador })).sort((a, b) => b.lador.length - a.lador.length || a.ort.localeCompare(b.ort, "sv"));
  if (alla.length < 2) return { stora: alla, ovriga: [] };
  const stora = alla.filter((g) => g.lador.length >= 3 && g.ort !== UTAN_ORT);
  const ovriga = alla.filter((g) => !stora.includes(g)).flatMap((g) => g.lador)
    .sort((a, b) => (a.ort ?? "ö").localeCompare(b.ort ?? "ö", "sv") || (namnPa(a) ?? "").localeCompare(namnPa(b) ?? "", "sv"));
  return { stora, ovriga };
}

const sortera = (l: Brevlada[]) => [...l].sort((a, b) => (namnPa(a) ?? "~").localeCompare(namnPa(b) ?? "~", "sv"));

/** Antal lådor per ort (bara lådor med ort), flest först. */
const perOrt = (l: Brevlada[]) =>
  [...l.reduce((m, b) => (b.ort ? m.set(b.ort, (m.get(b.ort) ?? 0) + 1) : m), new Map<string, number>())].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "sv"));

// ------------------------------------------------------------ länet som jämförelse
type LanData = { s: Stat; topp?: Brevlada; kommuner: number };
const lanCache = new Map<string, LanData>();
function lanet(k: Kommun): LanData {
  let d = lanCache.get(k.lan);
  if (!d) {
    const ks = KOMMUNER.filter((x) => x.lan === k.lan);
    const alla = ks.flatMap((x) => ladorI(x.kommunkod));
    d = { s: statistik(alla), topp: senastTommda(alla, 1)[0], kommuner: ks.length };
    lanCache.set(k.lan, d);
  }
  return d;
}

function Sammanfattning({ k, l }: { k: Kommun; l: Brevlada[] }) {
  const s = statistik(l);
  if (!l.length) {
    return (
      <Svar datum={DATALAGE}>
        <p>
          På kartan finns ännu ingen brevlåda i {k.namn}. Det betyder inte att lådor saknas på gatan, bara att ingen av kartans källor har
          dem ännu. Utgå från din position med <a className="underline" href="/brevlada/nara-mig">brevlåda nära mig</a>, titta på lådorna i{" "}
          <a className="underline" href={lanHref(k.lanSlug)}>{k.lan}</a> eller lämna brevet hos ett postombud.
        </p>
      </Svar>
    );
  }
  const L = lanet(k);
  const iLanet = L.kommuner > 1;
  const off = officielltAntal(k.kommunkod);
  const orter = perOrt(l);
  const topp = senastTommda(l, 1)[0];
  const antalSist = l.filter((b) => sistaTid(b.tomning.vardag) === s.senaste).length;
  const p = procent(s.medTid, s.antal), lp = procent(L.s.medTid, L.s.antal);
  const lanTid = L.topp ? sistaTid(L.topp.tomning.vardag) : null;
  const lanToppKommun = L.topp ? kommunPerKod.get(L.topp.kommunkod) : undefined;
  return (
    <Svar datum={DATALAGE}>
      <p>
        PostNords brevlådelista från januari 2026 har {lador(s.antal)} i {k.namn}{orter.length > 1 ? `, utspridda på ${tal(orter.length)} orter` : ""}, och alla står på kartan här.{" "}
        {off && off.antal !== s.antal
          ? <>Enligt <a href={off.url} rel="noopener" target="_blank">{off.kalla}</a>{off.ar ? ` ${off.ar}` : ""} fanns {tal(off.antal)} lådor i kommunen.{" "}</>
          : null}
        {s.dagliga === s.antal
          ? <>Alla töms varje vardag. </>
          : s.dagliga
          ? <>{s.dagliga === 1 ? "En" : tal(s.dagliga)} ({procent(s.dagliga, s.antal)} %) töms måndag till fredag, mot {procent(lanet(k).s.dagliga, lanet(k).s.antal)} % i {k.lan}. </>
          : <>Ingen av dem töms varje vardag, utan alla töms bara på utdelningsdagar. </>}
        {s.medTid === s.antal ? null : s.medTid === 0
          ? "Ingen av dem har ännu en känd tömningstid, så läs av skylten på luckan."
          : <>{tal(s.medTid)} ({p} %) har en känd tömningstid{iLanet ? (p === lp ? `, samma andel som i hela ${k.lan}` : `, mot ${lp} % i hela ${k.lan}`) : ""}.</>}
        {topp && s.senaste && (antalSist > 1
          ? (s.medVardag === antalSist
            ? <> Alla {tal(antalSist)} lådor med vardagstid töms kl. {s.senaste}{s.antal > s.medVardag ? `, och för ${s.antal - s.medVardag === 1 ? "den sista lådan" : `de andra ${tal(s.antal - s.medVardag)}`} saknas tiden` : ""}.</>
            : <> Sist på vardagarna töms {tal(antalSist)} lådor, alla kl. {s.senaste}.</>)
          : <> Sista vardagstömningen är kl. {s.senaste}, {vidText(topp)}{topp.ort && topp.ort !== k.namn ? ` i ${topp.ort}` : ""}.</>)}
        {iLanet && s.senaste && lanTid && (lanTid > s.senaste
          ? <> I {k.lan} töms den sista lådan kl. {lanTid}{lanToppKommun ? `, i ${lanToppKommun.namn}` : ""}.</>
          : <> Senare än så töms ingen låda i {k.lan}.</>)}
        {s.vanligaste[0] && s.vanligaste[0].tid !== s.senaste && <> Vanligast är kl. {s.vanligaste[0].tid}, som gäller {lador(s.vanligaste[0].antal)}.</>}
      </p>
    </Svar>
  );
}

/** Var lådorna står: fördelningen på orter, sedan en lista per ort (eller en enda lista). */
function Orter({ k, l }: { k: Kommun; l: Brevlada[] }) {
  if (!l.length) return null;
  const { stora, ovriga } = grupper(l);
  const flera = stora.length + (ovriga.length ? 1 : 0) > 1;
  const po = perOrt(l);
  const utanOrt = l.filter((b) => !b.ort).length;
  const ensamma = po.filter(([, n]) => n === 1).map(([o]) => o);
  const minst = po[po.length - 1];
  const fordelning = po.length >= 2
    ? <>
        Flest lådor har {po[0][0]} ({tal(po[0][1])}){po[1] ? ` och ${po[1][0]} (${tal(po[1][1])})` : ""}.
        {" "}{ensamma.length > 3
          ? `I ${tal(ensamma.length)} av orterna står bara en låda, bland annat i ${lista(ensamma.slice(0, 3))}.`
          : ensamma.length === 1 ? `${ensamma[0]} har en enda låda.` : ensamma.length ? `${lista(ensamma)} har en låda var.` : `Minst har ${minst[0]}, med ${tal(minst[1])}.`}
        {utanOrt ? ` För ${utanOrt === 1 ? "en låda" : `${tal(utanOrt)} lådor`} saknas ort i listan.` : ""}
      </>
    : po.length === 1 ? <>Samtliga lådor med ort i listan står i {po[0][0]}.</> : null;

  const ortRad = (gl: Brevlada[]) => {
    const gs = statistik(gl);
    const pn = [...new Set(gl.map((b) => b.postnummer).filter(Boolean))].sort() as string[];
    return (
      <p className="mt-2 text-muted-foreground">
        {pn.length ? `Med postnummer ${pn.length > 4 ? `${pn.slice(0, 3).join(", ")} och ${tal(pn.length - 3)} till` : lista(pn)}: ` : ""}
        {gs.dagliga === gs.antal ? (gs.antal === 1 ? "töms varje vardag" : "alla töms varje vardag") : gs.dagliga ? `${tal(gs.dagliga)} av ${tal(gs.antal)} töms varje vardag` : "ingen töms varje vardag"}
        {gs.senaste ? `, sista tömning kl. ${gs.senaste}` : ""}{gs.medLordag ? `, ${gs.medLordag === 1 ? "en" : tal(gs.medLordag)} med lördagstömning` : ""}.
      </p>
    );
  };

  if (!flera) {
    return (
      <section aria-labelledby="alla">
        <h2 id="alla">Alla {lador(l.length)} i {k.namn}, med adress och tid</h2>
        {fordelning && <p className="mt-2">{fordelning}</p>}
        <LadTabell lador={l} rubrik={`Adress och tömningstid för lådorna i ${k.namn}`} visaOrt={!!stora[0] && stora[0].ort !== k.namn} rapport />
      </section>
    );
  }
  const ovrigaOrter = [...new Set(ovriga.map((x) => x.ort).filter(Boolean))] as string[];
  return (
    <section aria-labelledby="orter">
      <h2 id="orter">Var lådorna står: {tal(po.length)} {po.length === 1 ? "ort" : "orter"} i {k.namn}</h2>
      {fordelning && <p className="mt-2">{fordelning}</p>}
      <nav data-lista="platser" aria-label="Hoppa till ort" className="mt-4 rounded-xl border border-border bg-secondary/40 p-4">
        <ul className="flex flex-wrap gap-x-4 gap-y-1">
          {stora.map((gr) => <li key={gr.ort}><a className="inline-block py-1 underline underline-offset-2" href={`#ort-${slug(gr.ort)}`}>{gr.ort} ({tal(gr.lador.length)})</a></li>)}
          {ovriga.length > 0 && <li><a className="inline-block py-1 underline underline-offset-2" href="#ort-ovriga">Övriga ({tal(ovriga.length)})</a></li>}
        </ul>
      </nav>
      {stora.map((gr) => (
        <section key={gr.ort} aria-labelledby={`ort-${slug(gr.ort)}`}>
          <h3 id={`ort-${slug(gr.ort)}`} className="scroll-mt-4">{gr.ort}: {lador(gr.lador.length)}</h3>
          {ortRad(gr.lador)}
          <LadTabell lador={gr.lador} rubrik={gr.ort === k.namn ? `Lådorna i ${gr.ort}` : `Lådorna i ${gr.ort} (${k.namn})`} rapport />
        </section>
      ))}
      {ovriga.length > 0 && (
        <section aria-labelledby="ort-ovriga">
          <h3 id="ort-ovriga" className="scroll-mt-4">{`Mindre orter${ovrigaOrter.length ? ` (${ovrigaOrter.slice(0, 2).join(", ")}${ovrigaOrter.length > 2 ? " m.fl." : ""})` : ""}: ${lador(ovriga.length)}`}</h3>
          {ortRad(ovriga)}
          <LadTabell lador={ovriga} rubrik={`Lådor i mindre orter, ${k.namn}`} visaOrt rapport />
        </section>
      )}
    </section>
  );
}

/** När på dagen lådorna töms. */
function Tider({ k, l, s }: { k: Kommun; l: Brevlada[]; s: Stat }) {
  const medVardag = l.filter((b) => b.tomning.vardag);
  const tidigast = medVardag.map((b) => forstaTid(b.tomning.vardag)!).sort()[0];
  const flera = medVardag.filter((b) => tidLista(b.tomning.vardag).length > 1).length;
  // [antal, när] för de tidsband som har minst en låda.
  const band = ([
    [s.fore12, "före kl. 12"],
    [s.mellan12och15, "kl. 12–15"],
    [s.efter15, s.fran16 === s.efter15 ? "från kl. 16" : "från kl. 15"],
  ] as [number, string][]).filter(([n]) => n > 0);
  const delar = band.map(([n, t]) => `${tal(n)} ${n === 1 ? "låda" : "lådor"} ${t}`);
  const ensamDel = band.length === 1 ? band[0][1] : null;
  const sent = s.fran16 && s.fran16 < s.efter15 ? ` Av de sena töms ${tal(s.fran16)} först kl. 16 eller senare.` : "";
  return (
    <section aria-labelledby="om-tiderna" className="prosa">
      <h2 id="om-tiderna">{s.senaste && tidigast ? (tidigast !== s.senaste ? `Tömningstider i ${k.namn}: kl. ${tidigast}–${s.senaste}` : `Tömningstider i ${k.namn}: alla kl. ${s.senaste}`) : `Tömningstider i ${k.namn}`}</h2>
      <p>
        {s.medVardag
          ? (ensamDel
            ? <>{s.medVardag === 1 ? "Den enda lådan" : `Alla ${tal(s.medVardag)} lådor`} med känd vardagstid töms {ensamDel} (<a href="/brevlada/tomningstider">så läser du tiden</a>).{sent} </>
            : <>Fördelat över dagen töms {lista(delar)}, av de {tal(s.medVardag)} med känd vardagstid (<a href="/brevlada/tomningstider">så läser du tiden</a>).{sent} </>)
          : <>Listan har ingen vardagstid för någon av de {tal(s.antal)} lådorna i {k.namn}. </>}
        {flera ? <>{flera === 1 ? "En låda töms" : `${tal(flera)} lådor töms`} flera gånger per vardag. </> : null}
        {s.kontrollerade ? <>För {tal(s.kontrollerade)} av {lador(s.antal)} finns ett datum då någon senast stämde av lådan på plats, och det står under adressen i listan. </> : null}
        {s.phOff ? <>I listan står det för {s.phOff === 1 ? "en låda att den" : `${tal(s.phOff)} lådor att de`} inte töms på helgdagar. </> : null}
      </p>
    </section>
  );
}

/** Vilka dagar lådorna töms: varje vardag (strategiska lådor), varannan vardag eller två fasta dagar. */
function Dagar({ k, l, s }: { k: Kommun; l: Brevlada[]; s: Stat }) {
  const dagliga = l.filter((b) => b.daglig);
  const fasta = [...l.reduce((m, b) => (b.varannan && FASTA_DAGAR[b.varannan] ? m.set(b.varannan, (m.get(b.varannan) ?? 0) + 1) : m), new Map<string, number>())]
    .sort((a, b) => b[1] - a[1]).map(([v, n]) => `${dagarText(v as never).toLowerCase()} (${tal(n)})`);
  const dagligaSen = dagliga.map((b) => sistaTid(b.tomning.vardag)).filter(Boolean).sort().pop();
  const ovrigaSen = l.filter((b) => !b.daglig).map((b) => sistaTid(b.tomning.vardag)).filter(Boolean).sort().pop();
  const delar: string[] = [];
  const varSen = l.filter((b) => b.varannan === "X" || b.varannan === "Y").map((b) => sistaTid(b.tomning.vardag)).filter(Boolean).sort();
  if (s.varannan) delar.push(`${tal(s.varannan)} varannan vardag${varSen.length ? (varSen[0] === varSen[varSen.length - 1] ? ` (alla kl. ${varSen[0]})` : ` (kl. ${varSen[0]}–${varSen[varSen.length - 1]})`) : ""}`);
  if (fasta.length) delar.push(`${tal(s.fasta)} två fasta dagar i veckan: ${lista(fasta)}`);
  if (s.okandaDagar) delar.push(`${tal(s.okandaDagar)} på utdelningsdagar som vi inte känner till`);
  const dagligaOrter = perOrt(dagliga);
  const var_ = dagliga.length <= 3
    ? lista(dagliga.map((b) => `${vidText(b)}${b.ort && b.ort !== k.namn ? ` i ${b.ort}` : ""}`))
    : dagligaOrter.length > 1
    ? `i ${(dagligaOrter.length > 4 ? (x: string[]) => x.join(", ") : lista)(dagligaOrter.slice(0, 4).map(([o, n]) => `${o} (${tal(n)})`))}${dagligaOrter.length > 4 ? (dagligaOrter.length === 5 ? " och en ort till" : ` och ${tal(dagligaOrter.length - 4)} orter till`) : ""}`
    : dagligaOrter.length ? `alla i ${dagligaOrter[0][0]}` : "";
  return (
    <section aria-labelledby="dagar" className="prosa">
      <h2 id="dagar">{s.dagliga === s.antal ? `Alla ${tal(s.antal)} lådor i ${k.namn} töms varje vardag` : s.dagliga ? `${tal(s.dagliga)} av ${tal(s.antal)} lådor i ${k.namn} töms varje vardag` : `Ingen av de ${tal(s.antal)} lådorna i ${k.namn} töms varje vardag`}</h2>
      <p>
        {s.dagliga
          ? <>{s.dagliga === 1 ? "Lådan" : `De ${tal(s.dagliga)} lådor`} i {k.namn} som töms måndag till fredag står {var_}{dagligaSen ? `, med ${s.dagliga === 1 ? "tömning" : "sista tömning"} kl. ${dagligaSen}` : ""}.</>
          : <>Närmaste låda som töms varje vardag ligger utanför {k.namn}, så ett brev som ska i väg i dag kan behöva postas i en grannkommun eller hos ett ombud.</>}
        {delar.length ? <> {s.dagliga ? "Av de andra töms" : "Lådorna töms"} {lista(delar)}.</> : null}
        {ovrigaSen && dagligaSen && ovrigaSen > dagligaSen ? <> Bland dem finns tider ända till kl. {ovrigaSen}, men på en dag utan tömning ligger brevet kvar till nästa.</> : null}
      </p>
      <p data-mall="gemensam" className="text-sm text-muted-foreground">
        Lådor som töms varje vardag kallas strategiska i PostNords lista. Övriga töms när brevbäraren delar ut post i området. Listan och
        nedräkningen räknar med varje lådas egna dagar, men det som står på luckan gäller alltid.
      </p>
      {dagliga.length > 0 && dagliga.length < l.length && (
        <LadTabell lador={dagliga} rubrik={`Lådor som töms varje vardag i ${k.namn}`} visaOrt={new Set(dagliga.map((b) => b.ort)).size > 1} />
      )}
    </section>
  );
}

/** Lådorna grupperade per postnummer, för den som vet sitt postnummer men inte gatan. */
function Postnummer({ k, l }: { k: Kommun; l: Brevlada[] }) {
  const per = new Map<string, Brevlada[]>();
  for (const b of l) if (b.postnummer) per.set(b.postnummer, [...(per.get(b.postnummer) ?? []), b]);
  if (per.size < 2) return null;
  const rader = [...per].sort((a, b) => a[0].localeCompare(b[0]));
  const flest = [...rader].sort((a, b) => b[1].length - a[1].length)[0];
  const utanDaglig = rader.filter(([, x]) => !x.some((b) => b.daglig)).length;
  return (
    <section aria-labelledby="postnummer">
      <h2 id="postnummer">Brevlådor per postnummer i {k.namn}: {tal(per.size)} postnummer</h2>
      <p className="mt-2">
        Flest lådor har {flest[0]} med {tal(flest[1].length)}.
        {utanDaglig === rader.length ? " Inget av postnumren har en låda som töms varje vardag."
          : utanDaglig ? (() => { const med = rader.filter(([, x]) => x.some((b) => b.daglig)).map(([p]) => p); return med.length <= 4 ? ` Lådor som töms varje vardag finns bara i ${lista(med)}.` : ` I ${tal(utanDaglig)} av postnumren, till exempel ${rader.find(([, x]) => !x.some((b) => b.daglig))![0]}, finns ingen låda som töms varje vardag.`; })()
          : " Varje postnummer har minst en låda som töms varje vardag."}
      </p>
      <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-card">
        <table className="text-sm">
          <caption className="sr-only">Brevlådor per postnummer i {k.namn}</caption>
          <thead><tr className="border-b border-border"><th className="px-3 py-2">Postnummer</th><th className="px-3 py-2">Ort</th><th className="px-3 py-2 text-right">Lådor</th><th className="px-3 py-2 text-right">Varje vardag</th><th className="px-3 py-2 text-right">Sista tömning</th></tr></thead>
          <tbody>
            {rader.map(([pn, x]) => {
              const orter = [...new Set(x.map((b) => b.ort).filter(Boolean))];
              const sist = x.map((b) => sistaTid(b.tomning.vardag)).filter(Boolean).sort().pop();
              return (
                <tr key={pn}>
                  <td className="whitespace-nowrap px-3 py-2">{pn}</td>
                  <td className="px-3 py-2">{orter.slice(0, 2).join(", ")}{orter.length > 2 ? " m.fl." : ""}</td>
                  <td className="px-3 py-2 text-right">{tal(x.length)}</td>
                  <td className="px-3 py-2 text-right">{tal(x.filter((b) => b.daglig).length)}</td>
                  <td className="px-3 py-2 text-right">{sist ?? "–"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Sida({ k }: { k: Kommun }) {
  const l = sortera(ladorI(k.kommunkod));
  const s = statistik(l);
  const lan = lanPerNamn.get(k.lan);
  const topp5 = senastTommda(l, 5);
  const antalSistaDag = l.filter((b) => sistaTid(b.tomning.vardag) === s.senaste).length;
  const g = grannar(k);
  const sen16 = senSidaFinns(k.slug) ? senastTommda(l).filter((b) => (sistaTid(b.tomning.vardag) ?? "") >= SEN_GRANS) : [];
  const ensamt = lanPerSlug.get(k.lanSlug) && lanArKommun(lanPerSlug.get(k.lanSlug)!);
  const smulor = ensamt ? [START, { namn: k.namn, href: kommunHref(k) }] : [START, { namn: k.lan, href: lanHref(k.lanSlug) }, { namn: k.namn, href: kommunHref(k) }];
  const grannLador = g.reduce((n, x) => n + x.antalBrevlador, 0);
  const t1 = topp5[0];
  return (
    <div className="max-w-4xl">
      <Sidhuvud smulor={smulor} h1={l.length ? `Brevlådor i ${k.namn} – karta med ${tal(l.length)} ${l.length === 1 ? "låda" : "lådor"}` : `Brevlåda i ${k.namn}`} />
      <Sammanfattning k={k} l={l} />

      {l.length > 0 && (
        <Siffror rader={[
          { etikett: "Brevlådor", varde: tal(s.antal), not: "enligt PostNords lista" },
          { etikett: "Töms varje vardag", varde: tal(s.dagliga), not: s.dagliga ? `${procent(s.dagliga, s.antal)} % av lådorna` : "ingen låda" },
          { etikett: "Sista tömning", varde: s.senaste ?? "–", not: "mån–fre" },
          s.vanligaste[0] && s.vanligaste[0].tid !== s.senaste
            ? { etikett: "Vanligast", varde: s.vanligaste[0].tid, not: lador(s.vanligaste[0].antal) }
            : { etikett: "Postnummer", varde: tal(new Set(l.map((b) => b.postnummer).filter(Boolean)).size), not: "med brevlåda" },
        ]} />
      )}

      <KartaRuta sida={kommunHref(k)} typ="brevlada" punkter={l.map(ladPunkt)} plats={k.namn} />

      {s.medTid > 0 && (
        <O namn="HinnerIdag" props={{
          plats: k.namn,
          senHref: sen16.length ? "#sen-tomning" : undefined,
          lador: l.filter((b) => b.tomning.vardag || b.tomning.lordag).map((b) => [vidText(b), b.ort && b.ort !== k.namn ? b.ort : "", b.tomning.vardag ?? null, b.tomning.lordag ?? null, b.varannan ?? null]),
        }} />
      )}

      {/* Kartan har egen knapp för närmaste låda; länken behövs bara när kartan saknas. */}
      {(l.length === 0 || sen16.length > 0) && (
        <div data-mall="gemensam" className="mt-6 flex flex-wrap gap-3">
          {l.length === 0 && <Knapp href="/brevlada/nara-mig">Hitta lådan närmast dig</Knapp>}
          {sen16.length > 0 && <Knapp ljus href="#sen-tomning">{tal(sen16.length)} lådor töms från kl. 16</Knapp>}
        </div>
      )}

      {t1 && s.vanligaste.length > 1 && (
        <section aria-labelledby="senast">
          <h2 id="senast">{antalSistaDag > 1
            ? `Töms sist i ${k.namn}: ${tal(antalSistaDag)} lådor kl. ${s.senaste}`
            : `Töms sist i ${k.namn}: ${vidText(t1)}${t1.ort && t1.ort !== k.namn ? ` i ${t1.ort}` : ""}, kl. ${sistaTid(t1.tomning.vardag)}`}</h2>
          <SenastLista lador={topp5} />
        </section>
      )}
      {sen16.length > 0 && <SenTomningAvsnitt k={k} sen={sen16} />}

      <Orter k={k} l={l} />

      {l.length > 0 && <Dagar k={k} l={l} s={s} />}

      {l.length > 0 && <Tider k={k} l={l} s={s} />}

      <Postnummer k={k} l={l} />

      <BrevladaJamforelse k={k} />

      <Lokalt k={k} sida="brevlada" />

      {g.length > 0 && (
        <section aria-labelledby="grannar">
          <h2 id="grannar">Närmast {k.namn} i {k.lan}: {g.length === 1 ? "en kommun" : `${tal(g.length)} kommuner`} med {lador(grannLador)}</h2>
          <ul data-lista="platser" className="mt-3 grid gap-2 sm:grid-cols-2">
            {g.map((x) => (
              <li key={x.slug}>
                <a href={kommunHref(x)} className="flex min-h-11 items-center justify-between rounded-lg border border-border bg-card px-4 py-2 hover:bg-secondary">
                  <span className="font-medium">{x.namn}</span>
                  <span className="text-sm text-muted-foreground">{lador(x.antalBrevlador)}{x.senasteTomning ? `, sist kl. ${x.senasteTomning}` : ""}</span>
                </a>
              </li>
            ))}
          </ul>
          <p data-lista="platser" className="mt-3"><a className="underline underline-offset-2" href={lanHref(k.lanSlug)}>Hela {k.lan}{lan ? `: ${lador(lan.antalBrevlador)}` : ""}</a></p>
        </section>
      )}

      <section data-mall="gemensam" aria-labelledby="rapportera-rubrik" id="rapportera" className="scroll-mt-4">
        <h2 id="rapportera-rubrik">Stämmer inte lådan med kartan?</h2>
        <p className="mt-2 text-muted-foreground">
          Har tiden på skylten ändrats, eller är lådan borta? Då gäller skylten, och kartan rättas när PostNords lista uppdateras. Skadade lådor och lådor som stått otömda tar PostNords kundservice hand om.
        </p>
        <LaggTill kort />
      </section>

      <MerOmBrevlador />
      <Attribution datum={DATALAGE} />
    </div>
  );
}

export function kommunRoute(k: Kommun): Route {
  const l = ladorI(k.kommunkod);
  const s = statistik(l);
  const path = `/brevlada/${k.slug}`;
  const n = s.antal;
  const title = n
    ? forsta([
        ...(s.senaste ? [`Brevlåda ${k.namn} – karta med ${n} lådor, senast kl. ${s.senaste}`, `Brevlåda ${k.namn} – ${n} lådor, senast kl. ${s.senaste}`] : []),
        `Brevlåda ${k.namn} – karta med ${n} lådor och tider`,
        `Brevlåda ${k.namn} – karta med ${n} lådor`,
        `Brevlåda ${k.namn} på kartan`,
      ], 60)
    : forsta([`Brevlåda ${k.namn} – närmaste låda och ombud`, `Brevlåda ${k.namn}`], 60);
  const orter = perOrt(l).slice(0, 2).map(([o]) => o);
  const description = n && !s.medTid
    ? beskrivning(`Var står närmaste brevlåda i ${k.namn}? Kartan visar ${n} lådor, men ännu har ingen av dem en känd tömningstid.`, [
        "Läs tiden på skylten.",
        "Källa: PostNords brevlådelista.",
        "Med vägbeskrivning.",
      ])
    : n
    ? beskrivning(`Var står närmaste brevlåda i ${k.namn}? Kartan visar ${n} lådor, ${s.medTid === n ? "alla" : s.medTid} med känd tömningstid.`, [
        s.senaste ? `Sista vardagstömningen är kl. ${s.senaste}.` : "",
        s.medLordag ? `${s.medLordag} töms på lördagar.` : "",
        orter.length ? `Flest i ${orter.join(" och ")}.` : "",
        "Se om du hinner posta i dag.",
        s.dagliga ? `${s.dagliga} töms varje vardag.` : "",
        "Källa: PostNords brevlådelista.",
        "Med vägbeskrivning.",
        "Se tiderna.",
      ].filter(Boolean))
    : beskrivning(`Ingen brevlåda i ${k.namn} finns ännu på kartan.`, [
        "Utgå från din position för att hitta närmaste låda, eller lämna brevet hos ett postombud.",
        "Se även lådorna i resten av länet.",
      ]);
  const smulorLd = lanPerSlug.get(k.lanSlug) && lanArKommun(lanPerSlug.get(k.lanSlug)!)
    ? [START, { namn: k.namn, href: path }]
    : [START, { namn: k.lan, href: lanHref(k.lanSlug) }, { namn: k.namn, href: path }];
  return {
    path,
    head: {
      title, description, path, lastmod: DATALAGE,
      jsonld: [
        breadcrumbLd(smulorLd),
        ...(n ? [placeLista(`Brevlådor i ${k.namn}`, path, l)] : []),
      ],
    },
    render: () => <Sida k={k} />,
  };
}
