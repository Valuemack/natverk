// /postombud/nara-mig – verktyget för "postombud nära mig", "postnord ombud nära mig" och "närmaste postombud".
import type { Route } from "../../routes";
import { Brodsmulor } from "../../components/Brodsmulor";
import { O } from "../../components/O";
import { breadcrumbLd } from "../../lib/seo";
import { DATALAGE, KOMMUNER, LAN, RAKNING_ALLA, harSida, lanPath, ombudI } from "../../components/postombud/data";
import { KartaRuta } from "../../components/KartaRuta";
import { LiggetidTabell } from "../../components/postombud/fakta";
import { K, Kallista, Lankar, NATVERKSSIDOR, Oberoende, POSTOMBUD, PTS, START, Sidhuvud, Uppdaterad, Svar, Tackning, tal } from "../../components/postombud/ui";

const PATH = "/postombud/nara-mig";
const smulor = [START, POSTOMBUD, { namn: "Nära mig", href: PATH }];

function Sida() {
  const s = KOMMUNER.filter(harSida).map((k) => k.slug);
  const u = KOMMUNER.filter((k) => !harSida(k)).map((k) => [k.slug, k.lanSlug] as [string, string]);
  const r = RAKNING_ALLA;
  return (
    <div className="max-w-3xl">
      <Brodsmulor smulor={smulor} />
      <Sidhuvud h1="Postombud nära mig: de närmaste ombuden och skåpen" />
      <Svar>
        <p>
          Närmaste postombud hittar du med knappen nedan. Den listar de tio ställen som ligger närmast dig, med avstånd, fraktbolag och besked om det är öppet just nu.
          Utan position går det att skriva en ort eller gatuadress. Sökningen går igenom {tal(r.totalt)} ombud och paketskåp hos PostNord, Bring, DHL, Instabox, Budbee och DSV.
        </p>
      </Svar>
      <Uppdaterad datum={DATALAGE} />
      <div className="mt-6">
        <O namn="OmbudNaraMig" props={{ s, u }} />
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        Avståndet räknas ut i din egen webbläsare, och positionen lämnar aldrig din enhet. Kartan längre ner laddas inte förrän du scrollar dit eller väljer att visa den.
      </p>

      <KartaRuta sida={PATH} typ="ombud" alla />

      <section aria-labelledby="tips" className="prosa">
        <h2 id="tips">Fyra saker att kolla före besöket</h2>
        <ul>
          <li><strong>Vart paketet faktiskt gick.</strong> Fraktbolaget väljer ställe, och det är inte alltid det som ligger närmast dig. PostNord-kunder kan välja ombud själva i appen <K k="pnValjOmbud">PostNord</K>.</li>
          <li><strong>Legitimation.</strong> Hos ombud lämnas de flesta paket ut först när du visat id, och namnet måste vara mottagarens <K k="pnLeg">PostNord</K>. PostNords ombud godtar också digitalt id i Mobilt BankID eller Freja eID <K k="pnBankId">PostNord</K> <K k="pnFreja">PostNord</K>.</li>
          <li><strong>Appen för skåpet.</strong> PostNords paketbox låser du upp i PostNord-appen med Mobilt BankID <K k="pnBoxFaq">PostNord</K>, och DSV:s skåp i appen iBoxen <K k="dsvLeg">DSV</K>.</li>
          <li><strong>Butikens tider.</strong> Tiderna på kartan är inlagda av frivilliga och kan vara gamla. Det är butiken som bestämmer.</li>
        </ul>
        <LiggetidTabell />
      </section>

      <Tackning datalage={DATALAGE} antal={r.totalt} />

      <section aria-labelledby="lan" className="prosa">
        <h2 id="lan">Hela listan, län för län</h2>
        <p>Föredrar du en lista framför sökningen? Välj ditt län. PTS kom fram till {tal(PTS.unika)} olika adresser där paket lämnas ut i Sverige <K k="pts2026">PTS</K>.</p>
        <ul className="sm:columns-2">{LAN.map((l) => <li key={l.slug}><a href={lanPath(l)}>{l.namn}</a> ({tal(l.kommuner.reduce((n, kod) => n + ombudI(kod).length, 0))})</li>)}</ul>
      </section>

      <Lankar lankar={[{ href: "/postombud", namn: "Postombud i hela Sverige" }, ...NATVERKSSIDOR, { href: "/brevlada/nara-mig", namn: "Närmaste brevlåda" }]} />
      <Oberoende />
      <Kallista nycklar={["osm", "pts2026", "pnValjOmbud", "pnLeg", "pnBankId", "pnFreja", "pnBoxFaq", "dsvLeg"]} datalage={DATALAGE} />
    </div>
  );
}

export function naraMigRoute(): Route {
  return {
    path: PATH,
    head: {
      title: "Postombud nära mig: öppet nu, avstånd och karta",
      description: "Närmaste postombud och paketskåp från där du står: avstånd, fraktbolag och om det är öppet nu. Sök på ort eller adress. PostNord, DHL, DSV, Bring och Instabox.",
      path: PATH,
      lastmod: DATALAGE,
      jsonld: [breadcrumbLd(smulor)],
    },
    render: () => <Sida />,
  };
}
