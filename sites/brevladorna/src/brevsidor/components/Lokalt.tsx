// "Lokalt om post i <kommun>": belagda lokala fakta per kommun med källa och datum.
// Filerna (src/content/brevsidor/data/lokalt/<kommunkod>.json) skrivs av researchen i postabrev-brev och kopieras in
// av scripts/generate-brevsidor.mjs. De läses bara vid genereringen; sidorna blir färdig HTML, så inget av detta
// hamnar i appens bundle. Saknas filen eller är fakta tom renderas ingenting.
import type { Kommun } from "../data/types";
import { fryst } from "../frys";

export type LokalKategori = "brevlador" | "utdelning" | "ombud" | "postkontor" | "historia" | "lokalt";
export type LokaltFaktum = { kategori: LokalKategori; rubrik: string; text: string; kalla: { namn: string; url: string; datum: string } };
type LokalFil = { kommunkod: string; namn: string; uppdaterad: string; fakta: LokaltFaktum[] };

const filer = import.meta.glob<LokalFil>("/src/content/brevsidor/data/lokalt/*.json", { eager: true, import: "default" });

/** Vilka kategorier som hör hemma på respektive sida, i den ordning de visas. */
const KATEGORIER: Record<"brevlada" | "postombud", LokalKategori[]> = {
  // Varje faktum står på en sida, aldrig på både brevlåde- och ombudssidan för samma kommun (ägarens beslut 2026-11-28).
  brevlada: ["brevlador", "utdelning", "historia", "lokalt"],
  postombud: ["ombud", "postkontor"],
};

const giltig = (f: LokaltFaktum) =>
  !!f && typeof f.rubrik === "string" && typeof f.text === "string" && f.text.trim().length > 0 &&
  !!f.kalla?.url && /^https?:\/\//.test(f.kalla.url) && !!f.kalla.namn;

/** Datum då researchen hämtade källan. Ett faktum med det datumet saknar känt publiceringsdatum. */
const HAMTAD = "2026-11-27";

/** Ett faktum som bara anger kommunens post- eller besöksadress. Visas som en rad, aldrig som eget avsnitt. */
export const arAdress = (f: LokaltFaktum) =>
  f.kategori === "lokalt" &&
  (/postadress|besöksadress|\badress(er)? till\b|\bpost till\b|\bpostnummer(et)? till\b/i.test(`${f.rubrik} ${f.text}`) || /(?<!\d)\d{3} \d{2}(?!\d)\s+\p{Lu}/u.test(f.text));

// Regionala fakta: samma text (med kommunnamnet bortbytt) i flera kommuners filer, t.ex. en nyhet om hela
// region Väst. De citeras inte ordagrant på varje kommunsida utan visas en gång på länssidan.
const escRe = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const meningarI = (text: string) => text.split(/(?<=[.!?])\s+(?=[A-ZÅÄÖ0-9])/).map((m) => m.trim()).filter(Boolean);
const mNyckel = (m: string, namn: string) =>
  (namn ? m.replace(new RegExp(escRe(namn), "g"), "§") : m).replace(/\s+/g, " ").trim().toLowerCase();
// Hur många kommuners filer som har varje mening (kommunens eget namn bortbytt).
const ANTAL = new Map<string, number>();
for (const fil of Object.values(filer)) {
  if (!Array.isArray(fil?.fakta)) continue;
  const egna = new Set<string>();
  for (const f of fil.fakta.filter(giltig)) for (const m of meningarI(f.text)) egna.add(mNyckel(m, fil.namn));
  for (const k of egna) ANTAL.set(k, (ANTAL.get(k) ?? 0) + 1);
}
const delad = (m: string, namn: string) => m.split(/\s+/).length >= 6 && (ANTAL.get(mNyckel(m, namn)) ?? 0) > 1;
/** Ett faktum där varje längre mening står likadant hos flera kommuner: det hör hemma på länssidan. */
const arRegional = (f: LokaltFaktum, namn: string) => {
  const langa = meningarI(f.text).filter((m) => m.split(/\s+/).length >= 6);
  return langa.length > 0 && langa.every((m) => delad(m, namn));
};
/** Kommunens egen del av ett faktum: de meningar som inte står likadant hos andra kommuner. */
const egenText = (f: LokaltFaktum, namn: string) => meningarI(f.text).filter((m) => !delad(m, namn)).join(" ");
/** Den del av texten som är gemensam för flera kommuner (utan kommunens egna meningar). */
const regionalText = (f: LokaltFaktum, namn: string) =>
  meningarI(f.text).filter((m) => delad(m, namn) && !mNyckel(m, namn).includes("§")).join(" ");

export function lokalaFakta(kod: string, sida: "brevlada" | "postombud"): LokaltFaktum[] {
  const fil = filer[`/src/content/brevsidor/data/lokalt/${kod}.json`];
  if (!fil || !Array.isArray(fil.fakta)) return [];
  const ordning = KATEGORIER[sida];
  const sett = new Set<string>();
  return fil.fakta
    .filter((f) => giltig(f) && ordning.includes(f.kategori) && !arRegional(f, fil.namn))
    // Delade meningar (t.ex. en allmän rad från PostNord) tas bort, resten av faktumet står kvar.
    .map((f) => (arAdress(f) ? f : { ...f, text: egenText(f, fil.namn) }))
    .filter((f) => f.text.split(/\s+/).length >= 8)
    .filter((f) => {
      const nyckel = f.text.trim();
      if (sett.has(nyckel)) return false;
      sett.add(nyckel);
      return true;
    })
    // Nyast först (gamla fakta har årtalet i texten).
    .sort((a, b) => (b.kalla.datum ?? "").localeCompare(a.kalla.datum ?? "") || ordning.indexOf(a.kategori) - ordning.indexOf(b.kategori));
}

const MAN = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];
const datumText = (iso: string, kort = false) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? "");
  return m ? `${Number(m[3])} ${kort ? MAN[Number(m[2]) - 1].slice(0, 3) : MAN[Number(m[2]) - 1]} ${m[1]}` : iso;
};
const lista = (x: string[]) => (x.length <= 1 ? x.join("") : `${x.slice(0, -1).join(", ")} och ${x[x.length - 1]}`);
const kallDatum = (iso: string) => (iso === HAMTAD ? `läst ${datumText(iso, true)}` : `daterad ${datumText(iso)}`);
const tal = (n: number) => n.toLocaleString("sv-SE");
const postnummer = (t: string) => /(?<!\d)(\d{3} \d{2})(?!\d)/.exec(t)?.[1] ?? null;

export function Lokalt({ k, sida }: { k: Kommun; sida: "brevlada" | "postombud" }) {
  const alla = lokalaFakta(k.kommunkod, sida);
  const fakta = alla.filter((f) => !arAdress(f));
  const adress = alla.find(arAdress);
  // Bara en adress räcker inte för ett eget lokalt avsnitt.
  if (!fakta.length) return null;
  return (
    <section aria-labelledby="lokalt" className="mt-10 rounded-2xl border border-border bg-card p-5 sm:p-6">
      <h2 id="lokalt" className="mt-0!">{sida === "brevlada" ? `${k.namn} lokalt` : `Lokalt, ${k.namn}`}</h2>
      {(sida === "postombud" || fryst()) && <p className="mt-2 text-sm text-muted-foreground">{fakta.length === 1 ? "En uppgift" : `${tal(fakta.length)} uppgifter`} ur {lista([...new Set(fakta.map((f) => f.kalla.namn))].sort((a, b) => a.localeCompare(b, "sv")))}.</p>}
      <ul className="mt-4 space-y-5">
        {fakta.map((f) => (
          <li key={f.rubrik + f.kalla.url}>
            <h3 className="mt-0! text-base font-semibold text-foreground">{f.rubrik}</h3>
            <p className="mt-1 leading-relaxed text-muted-foreground">{f.text}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Källa:{" "}
              <a className="text-primary underline underline-offset-2" href={f.kalla.url} rel="noopener" target="_blank">{f.kalla.namn}</a>
              {f.kalla.datum ? `, ${kallDatum(f.kalla.datum)}` : ""}
            </p>
          </li>
        ))}
      </ul>
      {adress && (
        <div className="mt-5 rounded-lg border border-border bg-secondary/40 px-4 py-3 text-sm">
          <p className="font-semibold text-foreground">{postnummer(adress.text) ? `Kommunens postnummer: ${postnummer(adress.text)}` : "Kommunens postadress"}</p>
          <p className="mt-1 text-muted-foreground">
            {adress.text.split(/(?<=\.)\s/)[0]}
          </p>
          <p className="mt-1 text-muted-foreground">
            Källa: <a className="text-primary underline underline-offset-2" href={adress.kalla.url} rel="noopener" target="_blank">{adress.kalla.namn}</a>{adress.kalla.datum ? `, ${kallDatum(adress.kalla.datum)}` : ""}
          </p>
        </div>
      )}
    </section>
  );
}

/**
 * Antal brevlådor i kommunen enligt en belagd lokal källa (t.ex. "hade Värmdö kommun i november 2024 kvar 131 brevlådor").
 * Bara meningar som anger hur många som finns, inte hur många som togs bort eller fick nya tider.
 */
export function officielltAntal(kod: string): { antal: number; kalla: string; url: string; ar: string } | null {
  const fil = filer[`/src/content/brevsidor/data/lokalt/${kod}.json`];
  for (const f of fil?.fakta ?? []) {
    if (f.kategori !== "brevlador" || !giltig(f)) continue;
    const m = /\b(?:hade|har|fanns|finns)\b[^.]{0,45}?\b(?:kvar\s+)?(\d{2,5})\s+(?:PostNord-)?brevlådor\b(?!\s+(?:bort|ändrade|skulle|försvann|togs|tas))/i.exec(f.text);
    if (!m) continue;
    const ar = f.kalla.datum && f.kalla.datum !== HAMTAD ? f.kalla.datum.slice(0, 4) : (/\b(19|20)\d{2}\b/.exec(f.text)?.[0] ?? "");
    return { antal: Number(m[1]), kalla: f.kalla.namn, url: f.kalla.url, ar };
  }
  return null;
}

/** Fakta som gäller flera kommuner i länet (se arRegional). Visas en gång på länssidan. */
export function regionalaFakta(koder: string[], sida: "brevlada" | "postombud"): LokaltFaktum[] {
  const ordning = KATEGORIER[sida];
  const sett = new Set<string>();
  const ut: LokaltFaktum[] = [];
  for (const kod of koder) {
    const fil = filer[`/src/content/brevsidor/data/lokalt/${kod}.json`];
    if (!fil || !Array.isArray(fil.fakta)) continue;
    for (const f of fil.fakta) {
      if (!giltig(f) || !ordning.includes(f.kategori) || !arRegional(f, fil.namn) || arAdress(f)) continue;
      const text = regionalText(f, fil.namn);
      const k = text.toLowerCase();
      if (!text || sett.has(k)) continue;
      sett.add(k);
      ut.push({ ...f, text });
    }
  }
  return ut.sort((a, b) => (b.kalla.datum ?? "").localeCompare(a.kalla.datum ?? ""));
}

export function RegionaltLan({ lan, koder, sida }: { lan: string; koder: string[]; sida: "brevlada" | "postombud" }) {
  const fakta = regionalaFakta(koder, sida);
  if (!fakta.length) return null;
  return (
    <section aria-labelledby="regionalt" className="mt-10 rounded-2xl border border-border bg-card p-5 sm:p-6">
      <h2 id="regionalt" className="mt-0!">Gäller flera kommuner i {lan}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{fakta.length === 1 ? "En uppgift" : `${tal(fakta.length)} uppgifter`} ur {lista([...new Set(fakta.map((f) => f.kalla.namn))].sort((a, b) => a.localeCompare(b, "sv")))}.</p>
      <ul className="mt-4 space-y-5">
        {fakta.map((f) => (
          <li key={f.rubrik + f.kalla.url}>
            <h3 className="mt-0! text-base font-semibold text-foreground">{f.rubrik}</h3>
            <p className="mt-1 leading-relaxed text-muted-foreground">{f.text}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Källa:{" "}
              <a className="text-primary underline underline-offset-2" href={f.kalla.url} rel="noopener" target="_blank">{f.kalla.namn}</a>
              {f.kalla.datum ? `, ${kallDatum(f.kalla.datum)}` : ""}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
