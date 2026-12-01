// /brevlada/sen-tomning och avsnittet "sen tömning" på kommunsidorna. Bara kommuner med minst 10 lådor som töms kl. 16
// eller senare på vardagar får avsnittet och en plats i översikten (SEN_KOMMUNER i data.ts).
import type { Route } from "../../routes";
import type { Brevlada, Kommun } from "../../data/types";
import { breadcrumbLd } from "../../lib/seo";
import { ALLA, DATALAGE, SEN_GRANS, SEN_KOMMUNER, SEN_MIN_ANTAL, kommunPerKod, ladorI, senastTommda, statistik, sistaVardag, vidText } from "../../components/brevlada/data";
import { sidLista } from "../../components/brevlada/ld";
import { Attribution, LadTabell, MerOmBrevlador, START, SenastLista, Sidhuvud, Svar, beskrivning, lador, procent, tal } from "../../components/brevlada/ui";
import { kommunHref } from "./kommun";

const HUB = "/brevlada/sen-tomning";
const SMULA = { namn: "Sen tömning", href: HUB };
const senPath = (k: Kommun) => `${kommunHref(k)}#sen-tomning`;
const TIMME = SEN_GRANS.slice(0, 2);

/** Vanligaste sena tid bland lådorna (vid lika: den senare). */
function vanligastSen(sen: Brevlada[]): string | null {
  const per = new Map<string, number>();
  for (const b of sen) per.set(sistaVardag(b)!, (per.get(sistaVardag(b)!) ?? 0) + 1);
  if (per.size < 2) return null;
  return [...per].sort((a, b) => b[1] - a[1] || b[0].localeCompare(a[0]))[0][0];
}

/** Sen tömning som avsnitt på kommunsidan (de tidigare sidorna /brevlada/sen-tomning/<stad> är sammanslagna hit, 301). */
export function SenTomningAvsnitt({ k, sen }: { k: Kommun; sen: Brevlada[] }) {
  const s = statistik(ladorI(k.kommunkod));
  const lordag = sen.filter((b) => b.tomning.lordag).length;
  const forstaLada = sen[0];
  const vanligast = vanligastSen(sen);
  return (
    <section aria-labelledby="sen-tomning" id="sen-tomning-avsnitt" className="scroll-mt-4">
      <h2 id="sen-tomning" className="scroll-mt-4">Sen tömning i {k.namn}: {lador(sen.length)} från kl. {TIMME}</h2>
      <p className="mt-2 text-muted-foreground">
        Av de {tal(s.medVardag)} lådorna i {k.namn} med känd vardagstid töms {tal(sen.length)} ({procent(sen.length, s.medVardag)} %) kl. {TIMME} eller senare.
        {" "}Den sista av dem töms kl. {sistaVardag(forstaLada)}, {vidText(forstaLada)}{forstaLada.ort && forstaLada.ort !== k.namn ? ` i ${forstaLada.ort}` : ""}.
        {(() => { const d = sen.filter((b) => b.daglig).length; return d === sen.length ? " Alla töms varje vardag." : d ? ` ${d === 1 ? "En av dem" : `${tal(d)} av dem`} töms varje vardag.` : " Ingen av dem töms varje vardag."; })()}
        {vanligast ? ` Den vanligaste sena tiden är kl. ${vanligast}.` : ""}
      </p>
      <LadTabell lador={sen} rubrik={`Lådor i ${k.namn} med vardagstömning kl. ${SEN_GRANS} eller senare`} visaOrt />
      <p className="mt-3 text-sm text-muted-foreground">
        Vilka dagar varje låda töms står på kommunens sida, och mer om dagarna finns under <a className="underline underline-offset-2" href="/brevlada/tomningstider">tömningstider</a>.
        Andra kommuner med sena lådor finns i <a className="underline underline-offset-2" href={HUB}>översikten över sen tömning</a>.
      </p>
    </section>
  );
}

function HubSida() {
  const topp = senastTommda(ALLA, 15);
  const kl = (b: Brevlada) => { const k = kommunPerKod.get(b.kommunkod); return k ? { namn: k.namn, href: kommunHref(k) } : null; };
  const totalt = SEN_KOMMUNER.reduce((s, x) => s + x.lador.length, 0);
  const forst = SEN_KOMMUNER[0];
  const sistaLada = topp[0];
  const sistaKommun = sistaLada ? kommunPerKod.get(sistaLada.kommunkod) : undefined;
  return (
    <div className="max-w-4xl">
      <Sidhuvud smulor={[START, SMULA]} h1={`Brevlådor med sen tömning – från kl. ${TIMME} på vardagar`} />
      <Svar datum={DATALAGE}>
        <p>
          Kommer du inte fram till en låda förrän efter jobbet? I {tal(SEN_KOMMUNER.length)} kommuner töms minst {SEN_MIN_ANTAL} lådor kl. {TIMME} eller
          senare på vardagar, sammanlagt {lador(totalt)}.{forst ? ` Flest sena lådor har ${forst.k.namn}, med ${tal(forst.lador.length)}.` : ""}
          {sistaLada ? ` Sist i landet töms en låda kl. ${sistaVardag(sistaLada)}${sistaKommun ? ` i ${sistaKommun.namn}` : ""}.` : ""}
          {" "}Välj kommun för att se hela listan, med den senaste tömningen överst.
        </p>
      </Svar>
      <section aria-labelledby="stader">
        <h2 id="stader">{tal(SEN_KOMMUNER.length)} kommuner med minst {SEN_MIN_ANTAL} sena lådor</h2>
        <ul data-lista="platser" className="mt-3 grid gap-2 sm:grid-cols-2">
          {SEN_KOMMUNER.map((x) => (
            <li key={x.k.slug}>
              <a href={senPath(x.k)} className="flex min-h-11 items-center justify-between rounded-lg border border-border bg-card px-4 py-2 hover:bg-secondary">
                <span className="font-medium">{x.k.namn}</span>
                <span className="text-sm text-muted-foreground">{lador(x.lador.length)}, sist kl. {sistaVardag(x.lador[0])}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
      {SEN_KOMMUNER.slice(0, 12).map((x) => {
        const dagl = x.lador.filter((b) => b.daglig).length;
        return (
          <section key={x.k.slug} aria-labelledby={`sen-${x.k.slug}`}>
            <h2 id={`sen-${x.k.slug}`}>{x.k.namn}: {lador(x.lador.length)} från kl. {TIMME}, sist kl. {sistaVardag(x.lador[0])}</h2>
            <p className="mt-2 text-muted-foreground">
              {dagl === x.lador.length ? "Alla töms varje vardag. " : dagl ? `${dagl === 1 ? "En" : tal(dagl)} av dem töms varje vardag. ` : "Ingen av dem töms varje vardag. "}De tre som töms sist:
            </p>
            <SenastLista lador={x.lador.slice(0, 3)} />
            <p className="mt-2"><a className="underline underline-offset-2" href={senPath(x.k)}>Hela listan för {x.k.namn}, {lador(x.lador.length)}</a></p>
          </section>
        );
      })}
      <section aria-labelledby="senast">
        <h2 id="senast">De {tal(topp.length)} sista tömningarna i Sverige</h2>
        <SenastLista lador={topp} kommunLank={kl} />
      </section>
      <section className="prosa" aria-labelledby="bra-att-veta">
        <h2 id="bra-att-veta">Så fungerar en sen tömning</h2>
        <p>
          Klockslaget på luckan är dagens sista tömning. Ligger brevet i lådan före den tiden följer det med till sorteringen samma kväll; läggs det
          i efteråt får det vänta till nästa tömningsdag. Enligt PTS töms drygt 3 000 prioriterade lådor
          i landet varje dag, medan lådorna längs brevbärarnas turer töms när brevbäraren delar ut post. Vanlig post delas sedan maj 2024 ut varannan
          arbetsdag, och många lådor töms i samma rytm. Titta därför alltid på skylten, eftersom en tid kan ha ändrats sedan den lades in.
        </p>
        <p>
          Missar du den sena lådan kan ett postombud fungera, eftersom många ombud har öppet till kvällen. Om brevet går i väg samma dag avgörs
          ändå av när ombudets post hämtas, inte av öppettiden. Mer om det under <a href="/brevlada/tomningstider">tömningstider</a> och
          <a href="/postombud/lamna-in-brev"> lämna brev hos ett ombud</a>.
        </p>
      </section>
      <p className="mt-6 text-muted-foreground">
        Finns inte din kommun med? Kommunsidorna visar också vilka lådor som töms sist där. Börja i <a className="underline" href="/brevlada">listan över län och kommuner</a>.
      </p>
      <MerOmBrevlador utan={[HUB]} />
      <Attribution datum={DATALAGE} />
    </div>
  );
}

export function senTomningRoutes(): Route[] {
  const totalt = SEN_KOMMUNER.reduce((s, x) => s + x.lador.length, 0);
  const hub: Route = {
    path: HUB,
    head: {
      title: `Brevlåda sen tömning – lådor från kl. ${TIMME} i ${SEN_KOMMUNER.length} kommuner`,
      description: beskrivning(`Sen tömning: ${totalt} brevlådor i ${SEN_KOMMUNER.length} kommuner töms kl. ${TIMME} eller senare på vardagar. Listan börjar med den senaste tömningen.`, ["Källa: PostNords brevlådelista.", "Se vilka dagar lådorna töms."]),
      path: HUB, lastmod: DATALAGE,
      jsonld: [breadcrumbLd([START, SMULA]), sidLista("Sen tömning per kommun", SEN_KOMMUNER.map((x) => ({ namn: `Sen tömning i ${x.k.namn}`, href: senPath(x.k) })))],
    },
    render: () => <HubSida />,
  };
  return [hub];
}

/** Gamla stadssidor under /brevlada/sen-tomning/<stad> (301 till kommunsidans avsnitt). */
export function senTomningGamlaSidor(): { slug: string; till: string }[] {
  return SEN_KOMMUNER.map(({ k }) => ({ slug: k.slug, till: kommunHref(k) }));
}
