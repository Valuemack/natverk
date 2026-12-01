// Metodrutan "Om uppgifterna": vem som står bakom sajten, varifrån uppgifterna kommer och var fel rättas (i OpenStreetMap,
// inte hos oss). Läggs till av generatorn på varje sida som saknar en egen metodruta.
const OSM = "https://www.openstreetmap.org/";
const ODBL = "https://www.openstreetmap.org/copyright";

const UNDERLAG: Record<string, string> = {
  brevlada: "Regler och antal kommer från lagtext, PTS och PostNord.",
  postombud: "Regler, liggetider och krav på legitimation kommer från PTS och fraktbolagens villkor.",
  guider: "Guiderna bygger i första hand på lagtext och myndigheternas egna sidor, i andra hand på PostNord och nyhetsmedier.",
};

const datumSv = (iso?: string) => {
  if (!iso) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const man = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];
  return `${Number(m[3])} ${man[Number(m[2]) - 1]} ${m[1]}`;
};

const lank = "text-accent underline underline-offset-2";

export function OmUppgifterna({ sektion, datum }: { sektion: string; datum?: string }) {
  const d = datumSv(datum);
  return (
    <section data-mall="gemensam" aria-labelledby="om-uppgifterna" className="mt-10 rounded-2xl border border-border bg-secondary/40 p-5 sm:p-6">
      <h2 id="om-uppgifterna" className="mt-0! text-xl font-semibold text-foreground">Om uppgifterna</h2>
      <div className="mt-3 space-y-2 text-sm text-muted-foreground">
        <p>
          Brevlådorna (brevladorna.se) är en fristående sajt. Bakom den står varken PostNord, något annat postbolag eller någon myndighet.
        </p>
        <p>
          {sektion === "brevlada" && <>Listor, siffror och kartor räknas fram ur PostNords brevlådelista varje gång en ny lista kommer. </>}
          {sektion === "postombud" && <>Vi räknar fram listor, siffror och kartor på nytt ur <a className={lank} href={ODBL} rel="noopener">OpenStreetMap (ODbL)</a> varje gång datan hämtas. </>}
          {UNDERLAG[sektion] ?? UNDERLAG.guider} Varje regel har källa och datum på sidan.{d && <> Sidan ändrades senast {d}.</>}
        </p>
        {sektion === "postombud" ? (
          <p>
            Står ett ombud på fel ställe? Rätta det direkt i <a className={lank} href={OSM} rel="noopener">OpenStreetMap</a>: lämna
            en kartanteckning, vilket inte kräver konto, eller logga in och redigera själv. Mer om hur sajten
            fungerar finns på <a className={lank} href="/om">Om Brevlådorna</a>.
          </p>
        ) : (
          <p>
            Skylten på lådan gäller alltid före det som står här. Hittar du en skadad låda, eller en som stått otömd, kontakta PostNords kundservice. Mer om hur sajten fungerar finns på <a className={lank} href="/om">Om Brevlådorna</a>.
          </p>
        )}
      </div>
    </section>
  );
}
