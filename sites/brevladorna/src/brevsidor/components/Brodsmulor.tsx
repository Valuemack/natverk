// Brödsmulor i sajtens stil. Navet för brevlådor ligger på startsidan, så en smula som pekar dit två gånger
// (START "/" och BREVLADA "/brevlada", som generatorn gör om till "/") visas bara en gång.
const SAMMA_SOM_START = new Set(["/", "/brevlada"]);

export function Brodsmulor({ smulor: alla }: { smulor: { namn: string; href: string }[] }) {
  const smulor = alla.filter((s, i) => !(i > 0 && SAMMA_SOM_START.has(s.href) && SAMMA_SOM_START.has(alla[0].href) && i < alla.length - 1));
  return (
    <nav data-mall="gemensam" aria-label="Var du är på sajten" className="mb-6 text-sm text-muted-foreground">
      <ol className="flex flex-wrap items-center gap-1">
        {smulor.map((s, i) => (
          <li key={s.href + i} className="flex items-center gap-1">
            {i > 0 && (
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
            )}
            {i < smulor.length - 1 ? <a href={s.href} className="hover:text-accent">{s.namn}</a> : <span aria-current="page" className="text-foreground">{s.namn}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
