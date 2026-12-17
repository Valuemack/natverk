// /brevlada/<kommun-slug> för alla 290 kommuner. Allt på sidan kommer ur kommunens egen data (antal, orter, tider,
// postnummer) och står i tabeller och faktarader, inte i mallmeningar som upprepas på varje kommunsida (ägarens beslut
// 2026-12-02). Förklaringar som gäller alla kommuner (strategiska lådor, nedräkningen, rättelser) står en gång, på /om.
// Ordningen följer sajtens tre frågor: var står lådan (karta, orter), när töms den (tider) och hinner jag i dag.
// Kommuner som inte klarar kvalitetskravet (harSida i components/brevlada/regel.ts) eller hamnar under 1 500 ord
// (scripts/bygg.mjs) får ingen egen sida; de visas som ett avsnitt på länssidan (se lan.tsx).
import { Fragment } from "react";
import type { Route } from "../../routes";
import type { Brevlada, Kommun } from "../../data/types";
import { O } from "../../components/O";
import { breadcrumbLd, slug } from "../../lib/seo";
import { DATALAGE, KOMMUNER, kommunUrl, kommunPerKod, grannar, ladorI, lanPerNamn, senSidaFinns, senastTommda, statistik, vidText, NATIONELL, namnPa, grannavstand, grannStat, type Stat } from "../../components/brevlada/data";
import { placeLista } from "../../components/brevlada/ld";
import { SEN_GRANS, lanUrl, lanArKommun, lanPerSlug } from "../../components/brevlada/data";
import { SenTomningAvsnitt } from "./sen-tomning";
import { BrevladaJamforelse } from "../../components/Jamforelse";
import { Lokalt, officielltAntal, lokalaFakta, arAdress } from "../../components/Lokalt";
import { Kallruta } from "../../components/Kallruta";
import { svarMening } from "../../components/brevlada/svarmening";
import { fryst, skyddad } from "../../frys";
import { url } from "../../lib/seo";
import { KartaRuta, ladPunkt } from "../../components/KartaRuta";
import { sistaTid, tidLista, dagarText, FASTA_DAGAR } from "../../components/brevlada/tid";
import { Attribution, Fakta, Knapp, LadTabell, MerOmBrevlador, Ram, START, SenastLista, Sidhuvud, Staplar, Svar, beskrivning, datumSv, forsta, ladNamn, lador, procent, tal } from "../../components/brevlada/ui";
import { ombudI, rakna, aldersSpann, kommunUrl as ombudKommunUrl, DATALAGE as OMBUD_DATALAGE, BRING_DATUM } from "../../components/postombud/data";
import { NATVERK_NAMN } from "../../components/postombud/tid";
import { avstand, avstandText } from "../../components/brevlada/tid";
import { TatorterAvsnitt, tatorterI } from "../../components/brevlada/tatorter";
import { Ingress, Artikel, Nyckelkort, mattKort, Tidsbild, Jamfor, Avsandare, textFor } from "../../components/tidning/Tidning";
import { kommunMatt, lanMatt, riketMatt, plats as lanPlatsFor, perHalvtimme, dec1, pctTal, helTal, AREAL } from "../../components/tidning/nyckeltal";
import { BRING_DATUM as PO_BRING } from "../../components/postombud/data";

const UTAN_ORT = "Utan angiven ort";
export const lanHref = (lanSlug: string) => lanUrl(lanSlug);
/** Länk till kommunen: egen sida om den finns, annars avsnittet på länssidan. */
export const kommunHref = (k: Kommun) => kommunUrl(k);

const lista = (x: string[]) => (x.length <= 1 ? x.join("") : `${x.slice(0, -1).join(", ")} och ${x[x.length - 1]}`);
const forstaTid = (v: string | null | undefined) => tidLista(v)[0] ?? null;
const hh = (h: number) => String(h).padStart(2, "0");
const median = (x: string[]) => x[Math.floor((x.length - 1) / 2)];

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

// Mittvärdet för hela landet, som jämförelse för kommunens eget (avståndet till närmaste annan låda, se data.ts).
let rikGrannar: ReturnType<typeof grannStat> | undefined;
const riket = () => (rikGrannar ??= grannStat(KOMMUNER.flatMap((x) => grannavstand(x.kommunkod))));

const sortera = (l: Brevlada[]) => [...l].sort((a, b) => (namnPa(a) ?? "~").localeCompare(namnPa(b) ?? "~", "sv"));

/** Antal lådor per ort (bara lådor med ort), flest först. */
const perOrt = (l: Brevlada[]) =>
  [...l.reduce((m, b) => (b.ort ? m.set(b.ort, (m.get(b.ort) ?? 0) + 1) : m), new Map<string, number>())].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "sv"));

/** "vid Storgatan 3 i Ödåkra" (orten bara när den skiljer sig från kommunen). */
const varText = (b: Brevlada, k: Kommun) => `${vidText(b)}${b.ort && b.ort !== k.namn ? ` i ${b.ort}` : ""}`;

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

/** Svaret högst upp: en mening med antalet och sedan kommunens nyckeltal som faktarader. */
function Sammanfattning({ k, l }: { k: Kommun; l: Brevlada[] }) {
  if (!l.length) {
    return (
      <Svar datum={DATALAGE}>
        <p>
          {k.namn} saknar lådor i PostNords lista. Se <a className="underline" href={lanHref(k.lanSlug)}>{k.lan}</a> eller sök från <a className="underline" href="/brevlada#hitta">din position</a>.
        </p>
      </Svar>
    );
  }
  const s = statistik(l);
  const L = lanet(k);
  const iLanet = L.kommuner > 1;
  const off = officielltAntal(k.kommunkod);
  const orter = perOrt(l);
  const topp = senastTommda(l, 1)[0];
  const antalSist = l.filter((b) => sistaTid(b.tomning.vardag) === s.senaste).length;
  const lanTid = L.topp ? sistaTid(L.topp.tomning.vardag) : null;
  const lanToppKommun = L.topp ? kommunPerKod.get(L.topp.kommunkod) : undefined;
  const vanl = s.vanligaste[0];
  return (
    <Svar datum={DATALAGE}>
      <p>{svarMening(k) ?? (skyddad(url(kommunHref(k)))
        ? <>{k.namn}: {lador(s.antal)} i PostNords lista{orter.length > 1 ? `, på ${tal(orter.length)} orter` : ""}.</>
        : <>{k.namn} har {tal(s.antal)} {s.antal === 1 ? "postlåda" : "postlådor"} i PostNords lista{orter.length > 1 ? `, på ${tal(orter.length)} orter` : ""}.</>)}</p>
      <Fakta rubrik={`Nyckeltal för ${k.namn}`} rader={[
        ["Varje vardag", s.dagliga ? `${tal(s.dagliga)} (${procent(s.dagliga, s.antal)} %${iLanet ? `, länet ${procent(L.s.dagliga, L.s.antal)} %` : ""})` : "ingen"],
        s.senaste && topp ? ["Sista tömning", antalSist > 1 ? `kl. ${s.senaste} (${tal(antalSist)} lådor)` : `kl. ${s.senaste}, ${varText(topp, k)}`] : null,
        vanl && vanl.tid !== s.senaste ? ["Vanligast", `kl. ${vanl.tid} (${lador(vanl.antal)})`] : null,
        s.medTid < s.antal ? ["Känd tömningstid", `${tal(s.medTid)} av ${tal(s.antal)}`] : null,
        iLanet ? ["Andel av länet", `${tal(s.antal)} av ${tal(L.s.antal)} lådor (${procent(s.antal, L.s.antal)} %)`] : null,
        iLanet && lanTid && s.senaste ? ["Länets sista", lanTid > s.senaste ? `kl. ${lanTid}${lanToppKommun ? `, ${lanToppKommun.namn}` : ""}` : `kl. ${lanTid}, här`] : null,
        off && off.antal !== s.antal ? ["Annan räkning", <><a href={off.url} rel="noopener" target="_blank">{off.kalla}</a>{off.ar ? ` ${off.ar}` : ""}: {tal(off.antal)} lådor</>] : null,
      ]} />
    </Svar>
  );
}

/** Orterna i siffror: antal lådor, hur många som töms varje vardag, sista och vanligaste tiden per ort. Bara när lådorna står på minst två orter. */
function OrtTabell({ k, l }: { k: Kommun; l: Brevlada[] }) {
  const per = new Map<string, Brevlada[]>();
  for (const b of l) { const o = b.ort ?? UTAN_ORT; per.set(o, [...(per.get(o) ?? []), b]); }
  if (per.size < 2) return null;
  const rader = [...per].sort((a, b) => (a[0] === UTAN_ORT ? 1 : b[0] === UTAN_ORT ? -1 : b[1].length - a[1].length || a[0].localeCompare(b[0], "sv")));
  const medVarannan = l.some((b) => b.varannan === "X" || b.varannan === "Y");
  return (
    <Ram rubrik={`Orterna i ${k.namn}`}>
      <thead>
        <tr>
          <th scope="col">Ort</th>
          <th scope="col" className="text-right">Lådor</th>
          <th scope="col" className="text-right">Varje vardag</th>
          {medVarannan && <th scope="col" className="text-right">Varannan vardag</th>}
          <th scope="col" className="text-right">Sist</th>
          <th scope="col" className="text-right">Vanligast</th>
        </tr>
      </thead>
      <tbody data-lista="platser">
        {rader.map(([ort, x]) => {
          const st = statistik(x);
          return (
            <tr key={ort}>
              <td>{ort}</td>
              <td className="text-right tabular-nums">{tal(x.length)}</td>
              <td className="text-right tabular-nums">{tal(st.dagliga)}</td>
              {medVarannan && <td className="text-right tabular-nums">{tal(st.varannan)}</td>}
              <td className="text-right tabular-nums">{st.senaste ?? "ingen känd tid"}</td>
              <td className="text-right tabular-nums">{st.vanligaste[0]?.tid ?? "ingen känd tid"}</td>
            </tr>
          );
        })}
      </tbody>
    </Ram>
  );
}

/** Postnumren på en ort, som en kort rad ("Postnummer: 582 22, 582 23 och 4 till"). */
function PostnummerRad({ gl }: { gl: Brevlada[] }) {
  const pn = [...new Set(gl.map((b) => b.postnummer).filter(Boolean))].sort() as string[];
  if (!pn.length) return null;
  return <p data-lista="platser" className="mt-2 text-sm text-muted-foreground">Postnummer: {pn.length > 4 ? `${pn.slice(0, 3).join(", ")} och ${tal(pn.length - 3)} till` : lista(pn)}</p>;
}

/** Var lådorna står: fördelningen på orter, sedan en lista per ort (eller en enda lista). */
function Orter({ k, l }: { k: Kommun; l: Brevlada[] }) {
  if (!l.length) return null;
  const { stora, ovriga } = grupper(l);
  const flera = stora.length + (ovriga.length ? 1 : 0) > 1;
  const po = perOrt(l);
  const utanOrt = l.filter((b) => !b.ort).length;
  const ensamma = po.filter(([, n]) => n === 1).map(([o]) => o);
  const g = grannStat(grannavstand(k.kommunkod));
  const r = riket();
  const fordelning = (
    <Fakta rubrik={`Orter i ${k.namn}`} rader={[
      po.length >= 2 ? ["Flest lådor", `${po[0][0]} (${tal(po[0][1])})${po[1] ? `, ${po[1][0]} (${tal(po[1][1])})` : ""}`] : null,
      ensamma.length ? ["Ensam låda", ensamma.length > 3 ? `${tal(ensamma.length)}, bland dem ${lista(ensamma.slice(0, 3))}` : lista(ensamma)] : null,
      utanOrt ? ["Utan ort i listan", lador(utanOrt)] : null,
      // Avståndet visas bara där det sticker ut mot landet (under 60 % eller över dubbla mittvärdet).
      g && r && g.antal >= 5 && (g.median < 0.6 * r.median || g.median > 2 * r.median)
        ? [g.median < r.median ? "Tätt, till nästa låda" : "Glest, till nästa låda", `${avstandText(g.median)} (landet ${avstandText(r.median)})`]
        : null,
    ]} />
  );

  if (!flera) {
    return (
      <section aria-labelledby="alla">
        <h2 id="alla">Alla {lador(l.length)} i {k.namn}</h2>
        {fordelning}
        <OrtTabell k={k} l={l} />
        <LadTabell lador={l} rubrik={`Adresser och tider, ${k.namn}`} visaOrt={!!stora[0] && stora[0].ort !== k.namn} rapport />
      </section>
    );
  }
  const ovrigaOrter = [...new Set(ovriga.map((x) => x.ort).filter(Boolean))] as string[];
  return (
    <section aria-labelledby="orter">
      <h2 id="orter">Brevlådor i {k.namn}: {tal(po.length)} {po.length === 1 ? "ort" : "orter"}</h2>
      {fordelning}
      <OrtTabell k={k} l={l} />
      <nav data-lista="platser" aria-label="Hoppa till ort" className="mt-4 rounded-xl border border-border bg-secondary/40 p-4">
        <ul className="flex flex-wrap gap-x-4 gap-y-1">
          {stora.map((gr) => <li key={gr.ort}><a className="inline-block py-1 underline underline-offset-2" href={`#ort-${slug(gr.ort)}`}>{gr.ort} ({tal(gr.lador.length)})</a></li>)}
          {ovriga.length > 0 && <li><a className="inline-block py-1 underline underline-offset-2" href="#ort-ovriga">Övriga ({tal(ovriga.length)})</a></li>}
        </ul>
      </nav>
      {stora.map((gr) => (
        <section key={gr.ort} aria-labelledby={`ort-${slug(gr.ort)}`}>
          <h3 id={`ort-${slug(gr.ort)}`} className="scroll-mt-4">{gr.ort} ({tal(gr.lador.length)})</h3>
          <PostnummerRad gl={gr.lador} />
          <LadTabell lador={gr.lador} rubrik={gr.ort === k.namn ? `Lådorna i ${gr.ort}` : `${gr.ort} (${k.namn})`} rapport />
        </section>
      ))}
      {ovriga.length > 0 && (
        <section aria-labelledby="ort-ovriga">
          <h3 id="ort-ovriga" className="scroll-mt-4">{`Mindre orter${ovrigaOrter.length ? ` (${ovrigaOrter.slice(0, 2).join(", ")}${ovrigaOrter.length > 2 ? " m.fl." : ""})` : ""}: ${lador(ovriga.length)}`}</h3>
          <PostnummerRad gl={ovriga} />
          <LadTabell lador={ovriga} rubrik={`Mindre orter, ${k.namn}`} visaOrt rapport />
        </section>
      )}
    </section>
  );
}

/** När på dagen lådorna töms: tidsband, timme för timme och mittvärden. */
function Tider({ k, l, s }: { k: Kommun; l: Brevlada[]; s: Stat }) {
  const medVardag = l.filter((b) => b.tomning.vardag);
  const tidigast = medVardag.map((b) => forstaTid(b.tomning.vardag)!).sort()[0];
  const flera = medVardag.filter((b) => tidLista(b.tomning.vardag).length > 1).length;
  const topp = [...s.perTimme].sort((a, b) => b.antal - a.antal || a.timme - b.timme)[0];
  const efter = topp ? s.perTimme.filter((x) => x.timme > topp.timme).reduce((n, x) => n + x.antal, 0) : 0;
  const dagligaTider = l.filter((b) => b.daglig).map((b) => sistaTid(b.tomning.vardag)).filter((t): t is string => !!t).sort();
  const ovrigaTider = l.filter((b) => !b.daglig).map((b) => sistaTid(b.tomning.vardag)).filter((t): t is string => !!t).sort();
  const mittvarden = dagligaTider.length >= 2 && ovrigaTider.length >= 2 && median(dagligaTider) !== median(ovrigaTider);
  return (
    <section aria-labelledby="om-tiderna">
      <h2 id="om-tiderna">Tömningstider för brevlådorna i {k.namn} ({tal(s.medVardag)})</h2>
      <Fakta rubrik={`Tömningstider i ${k.namn}`} rader={[
        ["Kända tider", s.medVardag ? lador(s.medVardag) : "ingen"],
        s.fore12 ? ["Förmiddag", lador(s.fore12)] : null,
        s.mellan12och15 ? ["Kl. 12–15", lador(s.mellan12och15)] : null,
        s.efter15 ? ["Från 15", lador(s.efter15)] : null,
        s.fran16 ? ["Från 16", lador(s.fran16)] : null,
        topp && s.perTimme.length >= 2 ? ["Topptimme", `kl. ${hh(topp.timme)}–${hh(topp.timme + 1)} (${lador(topp.antal)})`] : null,
        topp && s.perTimme.length >= 2 ? ["Därefter", efter ? lador(efter) : "inga fler"] : null,
        mittvarden ? ["Mittvärde", `kl. ${median(dagligaTider)}`] : null,
        mittvarden ? ["Mittvärde, övriga", `kl. ${median(ovrigaTider)}`] : null,
        flera ? ["Flera tömningar per dag", lador(flera)] : null,
        s.kontrollerade ? ["Avstämda på plats", lador(s.kontrollerade)] : null,
        s.phOff ? ["Ej på helgdagar", lador(s.phOff)] : null,
      ]} />
      <p className="mt-3 text-sm"><a className="underline underline-offset-2" href="/brevlada/tomningstider">Läs skylten</a></p>
    </section>
  );
}

/** Postombud, paketskåp och företagscenter i kommunen, räknat ur kartdatan för ombud (OpenStreetMap, ODbL). */
function OmbudIKommunen({ k, senaste }: { k: Kommun; senaste: string | null }) {
  const o = ombudI(k.kommunkod);
  if (!o.length) return null;
  const r = rakna(o);
  const natverk = Object.entries(r.perNatverk).sort((a, b) => b[1] - a[1]);
  const harTider = o.filter((x) => x.oppettider);
  const oppet = (d: "sat" | "sun") => harTider.filter((x) => /\d/.test(x.oppettider![d] ?? "")).length;
  const stanger = (x: (typeof o)[number]) => {
    const t = (x.oppettider?.fri ?? "").match(/(\d{2}):(\d{2})\s*$/);
    return t ? `${t[1]}:${t[2]}` : null;
  };
  const efterTomning = senaste ? harTider.filter((x) => { const t = stanger(x); return t && t > senaste; }).length : 0;
  const alder = aldersSpann(o);
  return (
    <section aria-labelledby="ombud-kommun">
      <h2 id="ombud-kommun">Postombud i {k.namn} ({tal(r.totalt)})</h2>
      <Ram rubrik="Slag och fraktbolag">
        <thead><tr><th scope="col">Slag</th><th scope="col" className="text-right">Antal</th></tr></thead>
        <tbody data-lista="platser">
          {r.ombud > 0 && <tr><td>Ombud i butik</td><td className="text-right tabular-nums">{tal(r.ombud)}</td></tr>}
          {r.paketbox > 0 && <tr><td>Paketskåp</td><td className="text-right tabular-nums">{tal(r.paketbox)}</td></tr>}
          {r.foretagscenter > 0 && <tr><td>Företagscenter</td><td className="text-right tabular-nums">{tal(r.foretagscenter)}</td></tr>}
          {natverk.map(([n, c]) => <tr key={n}><td>{NATVERK_NAMN[n] ?? n}</td><td className="text-right tabular-nums">{tal(c)}</td></tr>)}
          <tr><td>Med öppettider</td><td className="text-right tabular-nums">{tal(harTider.length)}</td></tr>
          {harTider.length > 0 && <tr><td>Öppet lördag / söndag</td><td className="text-right tabular-nums">{tal(oppet("sat"))} / {tal(oppet("sun"))}</td></tr>}
          {harTider.length > 0 && senaste && <tr><td>Öppet efter kl. {senaste} fredag</td><td className="text-right tabular-nums">{tal(efterTomning)}</td></tr>}
          {alder && alder.fore2024 > 0 && <tr><td>Ändrade senast före 2024</td><td className="text-right tabular-nums">{tal(alder.fore2024)}</td></tr>}
        </tbody>
      </Ram>
      <p className="mt-3"><a href={ombudKommunUrl(k)}>Postombud i {k.namn}: alla {tal(r.totalt)} adresser</a></p>
      {fryst() && <p data-mall="gemensam" className="mt-2 text-sm text-muted-foreground">Källa: Brings lista över utlämningsställen{BRING_DATUM ? `, hämtad ${datumSv(BRING_DATUM)}` : ""}, och för övriga nätverk © OpenStreetMap-bidragsgivare (ODbL), hämtad {datumSv(OMBUD_DATALAGE)}.</p>}
    </section>
  );
}

/** Vilka dagar lådorna töms: varje vardag (strategiska lådor), varannan vardag eller två fasta dagar. */
/** För varje ort utan daglig låda: den dagliga låda i kommunen som ligger närmast någon av ortens lådor. Samma svar används
 * i tätortsavsnittet, så att sidan aldrig ger två olika avstånd för samma ort. */
function utanDaglig(l: Brevlada[]) {
  const dagliga = l.filter((b) => b.daglig);
  const orterUtan = [...new Set(l.filter((b) => b.ort).map((b) => b.ort as string))].filter((o) => !dagliga.some((b) => b.ort === o));
  // Finns orten som tätort i SCB-filen gäller dess avstånd (samma siffra som på länssidan, granskningen 2026-12-11).
  const tat = new Map((tatorterI(l[0]?.kommunkod ?? "")?.tatorter ?? []).filter((t) => !t.dagliga && t.narmastDaglig).map((t) => [t.namn, t.narmastDaglig!]));
  return dagliga.length ? orterUtan.map((o) => {
    let bast: { b: Brevlada; m: number } | null = null;
    const t = tat.get(o);
    const lika = t ? dagliga.find((d) => d.adress === t.adress && (!t.ort || d.ort === t.ort)) : undefined;
    if (t && lika) return { ort: o, b: lika, m: t.km * 1000, km: t.km.toFixed(1).replace(".", ",") };
    for (const a of l.filter((b) => b.ort === o)) for (const d of dagliga) { const m = avstand(a.lat, a.lon, d.lat, d.lon); if (!bast || m < bast.m) bast = { b: d, m }; }
    return bast ? { ort: o, b: bast.b, m: bast.m, km: (bast.m / 1000).toFixed(1).replace(".", ",") } : null;
  }).filter((r): r is { ort: string; b: Brevlada; m: number; km: string } => !!r).sort((a, b) => a.m - b.m) : [];
}

function Dagar({ k, l, s }: { k: Kommun; l: Brevlada[]; s: Stat }) {
  const dagliga = l.filter((b) => b.daglig);
  const fasta = [...l.reduce((m, b) => (b.varannan && FASTA_DAGAR[b.varannan] ? m.set(b.varannan, (m.get(b.varannan) ?? 0) + 1) : m), new Map<string, number>())]
    .sort((a, b) => b[1] - a[1]).map(([v, n]) => `${dagarText(v as never).toLowerCase()} (${tal(n)})`);
  const dagligaSen = dagliga.map((b) => sistaTid(b.tomning.vardag)).filter(Boolean).sort().pop();
  const ovrigaSen = l.filter((b) => !b.daglig).map((b) => sistaTid(b.tomning.vardag)).filter(Boolean).sort().pop();
  const varSen = l.filter((b) => b.varannan === "X" || b.varannan === "Y").map((b) => sistaTid(b.tomning.vardag)).filter(Boolean).sort() as string[];
  const dagligaOrter = perOrt(dagliga);
  const var_ = dagliga.length <= 3
    ? lista(dagliga.map((b) => varText(b, k)))
    : dagligaOrter.length > 1
    ? `${dagligaOrter.slice(0, 4).map(([o, n]) => `${o} (${tal(n)})`).join(", ")}${dagligaOrter.length > 4 ? ` och ${tal(dagligaOrter.length - 4)} ${dagligaOrter.length - 4 === 1 ? "ort" : "orter"} till` : ""}`
    : dagligaOrter.length ? dagligaOrter[0][0] : "";
  // Varannandagslådorna går i två omgångar som turas om. Står en låda ur den andra omgången (eller en daglig) inom 1 km kan den tömmas i dag.
  const x = l.filter((b) => b.varannan === "X"), y = l.filter((b) => b.varannan === "Y");
  const narmaste = (b: Brevlada, bland: Brevlada[]) => bland.reduce((m, o) => Math.min(m, avstand(b.lat, b.lon, o.lat, o.lon)), Infinity);
  const narmastDaglig = utanDaglig(l);
  const omg = x.length && y.length ? [...x, ...y].filter((b) => narmaste(b, [...(b.varannan === "X" ? y : x), ...dagliga]) <= 1000).length : null;
  return (
    <section aria-labelledby="dagar">
      <h2 id="dagar">Tömningsdagar</h2>
      <Fakta rubrik={`Tömningsdagar i ${k.namn}`} rader={[
        ["Varje vardag", s.dagliga ? `${lador(s.dagliga)}${dagligaSen ? `, sist kl. ${dagligaSen}` : ""}` : "ingen låda"],
        s.dagliga ? ["Platser", var_] : null,
        s.varannan ? ["Varannan vardag", `${lador(s.varannan)}${varSen.length ? (varSen[0] === varSen[varSen.length - 1] ? `, kl. ${varSen[0]}` : `, kl. ${varSen[0]}–${varSen[varSen.length - 1]}`) : ""}`] : null,
        omg !== null ? ["Omgångarna", `${tal(x.length)} / ${tal(y.length)}`] : null,
        omg !== null ? ["Alternativ nära", `${tal(omg)} av ${tal(x.length + y.length)} inom 1 km`] : null,
        fasta.length ? ["Två fasta dagar", lista(fasta)] : null,
        s.okandaDagar ? ["Okända dagar", lador(s.okandaDagar)] : null,
        ovrigaSen && dagligaSen && ovrigaSen > dagligaSen ? ["Senast, inte varje dag", `kl. ${ovrigaSen}`] : null,
      ]} />
      <p className="mt-3 text-sm"><a className="underline underline-offset-2" href="/om#dagar">Om dagarna</a></p>
      {dagliga.length > 0 && dagliga.length < l.length && (
        <LadTabell lador={dagliga} rubrik={`Varje vardag i ${k.namn}`} visaOrt={new Set(dagliga.map((b) => b.ort)).size > 1} />
      )}
      {narmastDaglig.length > 0 && (
        <Ram rubrik={`Utan daglig låda, ${k.namn}`}>
          <thead><tr><th scope="col">Ort</th><th scope="col">Närmaste dagliga låda</th><th scope="col" className="text-right">Fågelvägen</th><th scope="col" className="text-right">Sist</th></tr></thead>
          <tbody data-lista="platser">
            {narmastDaglig.map((r) => (
              <tr key={r.ort}><td>{r.ort}</td><td>{varText(r.b, k)}</td><td className="text-right tabular-nums">{r.km} km</td><td className="text-right tabular-nums">{sistaTid(r.b.tomning.vardag) ?? "okänd"}</td></tr>
            ))}
          </tbody>
        </Ram>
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
  const med = rader.filter(([, x]) => x.some((b) => b.daglig)).map(([p]) => p);
  return (
    <section aria-labelledby="postnummer">
      <h2 id="postnummer">Postnummer i {k.namn} ({tal(per.size)})</h2>
      <Fakta rubrik={`Postnummer i ${k.namn}`} rader={[
        ["Flest lådor", `${flest[0]} (${tal(flest[1].length)})`],
        ["Daglig låda", med.length === rader.length ? `alla ${tal(rader.length)}` : med.length && med.length <= 4 ? lista(med) : `${tal(med.length)} av ${tal(rader.length)}`],
      ]} />
      <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-card">
        <table className="text-sm">
          <caption className="sr-only"><div>Postnummer i {k.namn}</div></caption>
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
                  <td className="px-3 py-2 text-right">{sist ?? "ingen känd tid"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// Mittdelens avsnitt. På oskyddade sidor kommer det som sticker ut i kommunen först (granskningen 2026-12-11: samma
// ordning på alla sidor). Värdet är kommunens avvikelse från landet; utan avvikelse står grundordningen kvar.
function mitten(k: Kommun, l: Brevlada[], s: Stat) {
  const n = s.antal || 1, N = NATIONELL, andel = (a: number, b: number) => (b ? a / b : 0);
  const orter = new Set(l.map((b) => b.ort).filter(Boolean)).size;
  const tat = tatorterI(k.kommunkod)?.tatorter ?? [];
  const delar = [
    { id: "orter", v: orter >= 8 ? orter / 10 : 0, el: <Orter k={k} l={l} /> },
    { id: "tatorter", v: tat.filter((t) => !t.dagliga).length >= 3 ? 0.8 : 0, el: <TatorterAvsnitt k={k} ladorTotalt={l.length} senaste={s.senaste} utanDaglig={new Map(utanDaglig(l).map((r) => [r.ort, { km: r.m / 1000, text: varText(r.b, k) }]))} /> },
    { id: "dagar", v: l.length ? Math.max(0, (andel(s.varannan, n) - andel(N.varannan, N.antal)) * 5) : 0, el: l.length > 0 ? <Dagar k={k} l={l} s={s} /> : null },
    { id: "tider", v: l.length ? Math.max(0, (andel(s.fran16, n) - andel(N.fran16, N.antal)) * 10) : 0, el: l.length > 0 ? <Tider k={k} l={l} s={s} /> : null },
    { id: "postnummer", v: 0, el: <Postnummer k={k} l={l} /> },
  ];
  if (skyddad(url(kommunHref(k)))) return delar;
  return delar.map((x, i) => ({ ...x, i })).sort((a, b) => b.v - a.v || a.i - b.i);
}

function Sida({ k }: { k: Kommun }) {
  const l = sortera(ladorI(k.kommunkod));
  const s = statistik(l);
  const lan = lanPerNamn.get(k.lan);
  const topp5 = senastTommda(l, 5);
  const g = grannar(k);
  const sen16 = senSidaFinns(k.slug) ? senastTommda(l).filter((b) => (sistaTid(b.tomning.vardag) ?? "") >= SEN_GRANS) : [];
  const ensamt = lanPerSlug.get(k.lanSlug) && lanArKommun(lanPerSlug.get(k.lanSlug)!);
  const smulor = ensamt ? [START, { namn: k.namn, href: kommunHref(k) }] : [START, { namn: k.lan, href: lanHref(k.lanSlug) }, { namn: k.namn, href: kommunHref(k) }];
  const sajt = url(kommunHref(k));
  const text = textFor(sajt);
  const m = kommunMatt(k), L = lanMatt(k.lan), R = riketMatt();
  const pl = lanPlatsFor(k, (x) => x.perInv);
  const iLan = !ensamt;
  return (
    <div className="max-w-4xl">
      <Sidhuvud etikett={ensamt ? `Kommun och län · ${k.lan}` : `Kommunen · ${k.lan}`} smulor={smulor} h1={!l.length ? `Brevlåda i ${k.namn}` : skyddad(sajt) ? `Brevlådor i ${k.namn} med tömningstider` : `Postlådor och brevlådor i ${k.namn}`} />
      <Sammanfattning k={k} l={l} />
      <Ingress text={text} kalla="Källor: PostNord och SCB" />
      {l.length > 0 && <Nyckelkort rubrik={`Nyckeltal för ${k.namn}`} kort={mattKort(m, R, iLan && pl.av > 1 ? `länsplats ${pl.plats} av ${pl.av}` : undefined)} />}
      <Artikel text={text}>
        {s.medVardag >= 5 && <Tidsbild rubrik={`Tömningstider i ${k.namn}, vardagar`} rader={perHalvtimme(l)} />}
      </Artikel>
      {!text && s.medVardag >= 5 && <Tidsbild rubrik={`Tömningstider i ${k.namn}, vardagar`} rader={perHalvtimme(l)} />}
      {l.length > 0 && (
        <div className="grid gap-x-4 sm:grid-cols-2">
          <Jamfor id="jf-inv" rubrik="Lådor per 10 000 invånare" rader={[
            { namn: k.namn, v: m.perInv, text: dec1(m.perInv), har: true },
            ...(iLan ? [{ namn: k.lan, v: L.perInv, text: dec1(L.perInv), href: lanHref(k.lanSlug) }] : []),
            { namn: "Riket", v: R.perInv, text: dec1(R.perInv) },
          ]} />
          <Jamfor id="jf-sen" rubrik="Andel som töms från kl. 16" rader={[
            { namn: k.namn, v: m.andelSen, text: pctTal(m.andelSen), har: true },
            ...(iLan ? [{ namn: k.lan, v: L.andelSen, text: pctTal(L.andelSen), href: lanHref(k.lanSlug) }] : []),
            { namn: "Riket", v: R.andelSen, text: pctTal(R.andelSen) },
          ]} />
        </div>
      )}

      <KartaRuta sida={kommunHref(k)} typ="brevlada" punkter={l.map(ladPunkt)} plats={`Postlådor i ${k.namn}`} />

      {s.medTid > 0 && (
        <O namn="HinnerIdag" props={{
          plats: k.namn,
          senHref: sen16.length ? "#sen-tomning" : undefined,
          lador: l.filter((b) => b.tomning.vardag || b.tomning.lordag).map((b) => [vidText(b), b.ort && b.ort !== k.namn ? b.ort : "", b.tomning.vardag ?? null, b.tomning.lordag ?? null, b.varannan ?? null]),
        }} />
      )}

      {/* Kartan har egen knapp för närmaste låda; länken behövs bara när kartan saknas. */}
      {(l.length === 0 || sen16.length > 0) && (
        <div className="mt-6 flex flex-wrap gap-3">
          {l.length === 0 && <Knapp href="/brevlada#hitta">Närmaste låda</Knapp>}
          {sen16.length > 0 && <Knapp ljus href="#sen-tomning">Sena lådor ({tal(sen16.length)})</Knapp>}
        </div>
      )}

      <p className="bl-dataskiljare" aria-hidden="true">Lådorna i detalj</p>
      {topp5[0] && s.vanligaste.length > 1 && (
        <section aria-labelledby="senast">
          <h2 id="senast">Sist ut</h2>
          <SenastLista lador={topp5} />
        </section>
      )}
      {sen16.length > 0 && <SenTomningAvsnitt k={k} sen={sen16} />}

      {mitten(k, l, s).map((x) => <Fragment key={x.id}>{x.el}</Fragment>)}

      <BrevladaJamforelse k={k} />

      <OmbudIKommunen k={k} senaste={s.senaste} />

      <Lokalt k={k} sida="brevlada" />

      {g.length > 0 && (
        <section aria-labelledby="grannar">
          <h2 id="grannar">Grannkommuner</h2>
          <ul data-lista="platser" className="mt-3 grid gap-2 sm:grid-cols-2">
            {g.map((x) => (
              <li key={x.slug}>
                <a href={kommunHref(x)} className="flex min-h-11 items-center justify-between rounded-lg border border-border bg-card px-4 py-2 hover:bg-secondary">
                  <div className="font-medium">{x.namn}</div>
                  <div className="text-sm text-muted-foreground">{lador(x.antalBrevlador)}{x.senasteTomning ? `, sist kl. ${x.senasteTomning}` : ""}</div>
                </a>
              </li>
            ))}
          </ul>
          <p data-lista="platser" className="mt-3"><a className="underline underline-offset-2" href={lanHref(k.lanSlug)}>Hela {k.lan}{lan ? `: ${lador(lan.antalBrevlador)}` : ""}</a></p>
        </section>
      )}

      <MerOmBrevlador />
      <Avsandare
        kallor={[
          `PostNords brevlådelista (januari 2026, sammanställd ${datumSv(DATALAGE)}; 442 tömningstider uppdaterade hösten 2026 enligt brevlådor.nu)`,
          "SCB folkmängd 31 december 2024",
          `SCB landareal ${AREAL.ar}`,
          ...(ombudI(k.kommunkod).length ? [`Brings lista över utlämningsställen${PO_BRING ? ` (${datumSv(PO_BRING)})` : ""} och OpenStreetMap (ODbL) för ombuden`] : []),
          ...[...new Set(lokalaFakta(k.kommunkod, "brevlada").filter((f) => !arAdress(f)).map((f) => f.kalla.namn))],
        ]}
        rakning={[`${helTal(m.antal)} lådor`, `${helTal(m.invanare)} invånare`, `${helTal(m.areal)} km² land`]}
      />
    </div>
  );
}

export function kommunRoute(k: Kommun): Route {
  const l = ladorI(k.kommunkod);
  const s = statistik(l);
  const path = `/brevlada/${k.slug}`;
  const n = s.antal;
  // Oskyddade sidor (2026-12-11): "postlåda <ort>" har lika stor eller större volym än "brevlåda <ort>" i sökordsplaneraren,
  // så titeln börjar med postlåda och behåller brevlådor. Skyddade sidor behåller sin titel.
  const title = n && !skyddad(url(path))
    ? forsta([
        ...(s.senaste ? [`Postlåda ${k.namn} – karta med ${n} brevlådor, senast kl. ${s.senaste}`, `Postlåda ${k.namn} – ${n} brevlådor, senast kl. ${s.senaste}`] : []),
        `Postlåda ${k.namn} – karta med ${n} brevlådor och tider`,
        `Postlåda ${k.namn} – karta med ${n} brevlådor`,
        `Postlåda ${k.namn}: brevlådor på kartan`,
      ], 60)
    : n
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
    ? skyddad(url(path))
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
      // Oskyddade: sidans egna uppgifter först (orterna, dagliga), allmänna fraser bara om de egna inte räcker (granskningen 2026-12-11).
      : beskrivning(`Var står närmaste brevlåda eller postlåda i ${k.namn}? Kartan visar ${n} lådor, ${s.medTid === n ? "alla" : s.medTid} med känd tömningstid.`, [
          orter.length > 1 ? `Flest i ${orter.join(" och ")}.` : "",
          s.senaste ? `Sista vardagstömningen är kl. ${s.senaste}.` : "",
          s.senaste ? `Sist kl. ${s.senaste}.` : "",
          s.dagliga ? `${s.dagliga} töms varje vardag.` : "",
          s.medLordag ? `${s.medLordag} töms på lördagar.` : "",
          orter.length === 1 ? `Alla i ${orter[0]}.` : "",
          s.dagliga ? `${s.dagliga} dagliga.` : "",
        ].filter(Boolean))
    : beskrivning(`Ingen brevlåda i ${k.namn} finns ännu på kartan.`, [
        "Utgå från din position för att hitta närmaste låda, eller lämna brevet hos ett postombud.",
        "Se även lådorna i resten av länet.",
      ]);
  const smulorLd = lanPerSlug.get(k.lanSlug) && lanArKommun(lanPerSlug.get(k.lanSlug)!)
    ? [START, { namn: k.namn, href: path }]
    : [START, { namn: k.lan, href: lanHref(k.lanSlug) }, { namn: k.namn, href: path }];
  // Snabbknappen: kommunens sist tömda låda, med vägbeskrivning dit och status ("töms 20:00 i dag") i webbläsaren.
  const sist = senastTommda(l, 1)[0];
  const cta = sist
    ? {
        lada: [sist.lat, sist.lon, `Sist i ${k.namn}: ${ladNamn(sist)}`, sist.tomning.vardag, sist.tomning.lordag, sist.varannan ?? null] as [number, number, string, string | null, string | null, Brevlada["varannan"]],
        status: `Sist kl. ${sistaTid(sist.tomning.vardag)}: ${ladNamn(sist)}`,
      }
    : undefined;
  return {
    path,
    niva: "kommun",
    head: {
      title, description, path, lastmod: DATALAGE, cta,
      jsonld: [
        breadcrumbLd(smulorLd),
        ...(n ? [placeLista(`Brevlådor i ${k.namn}`, path, l)] : []),
      ],
    },
    render: () => <Sida k={k} />,
  };
}
