// Generatorn för brevladorna.se. Körs av scripts/bygg.mjs (Vite SSR). Renderar varje sida till färdig HTML och
// returnerar sidorna; bygget lägger dem i sajtens layout och skriver dist/<sökväg>/index.html.
//
// Mallarna skriver interna länkar i formen /brevlada/<kommun>. Här översätts alla sökvägar till sajtens egna
// adresser (lib/seo.ts url()), och länkar till sidor som inte publiceras tas bort (blir vanlig text), så att det
// aldrig finns en intern länk till en 404.
import { renderToStaticMarkup } from "react-dom/server";
import type { Route } from "../routes";
import { SITE, ORG, articleLd, url } from "../lib/seo";
import { routes as brevlada } from "../pages/brevlada/routes";
import { routes as postombud } from "../pages/postombud/routes";
import { routes as guider } from "../pages/guider/routes";
import { O } from "../components/O";
import { arPublicerad, SAMMANSLAGNA, SOM_AVSNITT, OMBYGGNAD_2026_12 } from "../fas";
import { kommunPerSlug, kommunPerKod, kommunUrl, ALLA as BL_ALLA, NATIONELL, KOMMUNER as BL_KOMMUNER, DATALAGE as BL_DATALAGE } from "../components/brevlada/data";
import { RAKNING_ALLA, DATALAGE as PO_DATALAGE, ALLA as PO_ALLA, BRING_DATUM } from "../components/postombud/data";
import { TATORTER } from "../components/brevlada/tatorter";
import { PTS } from "../components/postombud/ui";
import { sattAktuell } from "../frys";
import { kommunBlad, lanBlad, ombudKommunBlad, ombudLanBlad, riketBlad, type Blad } from "../components/tidning/faktablad";
import { lanPerSlug as blLanPerSlug, lanArKommun, lanUrl } from "../components/brevlada/data";

export type Brevsida = {
  /** Sökväg på brevladorna.se, t.ex. "/stockholm". */
  path: string;
  /** Sökväg i mallarna, t.ex. "/brevlada/stockholm" (används för kartfilernas namn). */
  mallPath: string;
  title: string;
  description: string;
  h1: string;
  /** ISO-datum för senaste ändring av innehåll eller data. */
  lastmod: string;
  /** JSON-LD som läggs i <head> (BreadcrumbList, Article, Organization). Långa listor (ItemList) ligger i html. */
  ld: object[];
  html: string;
  /** Ord i sidans innehåll. */
  ord: number;
  sektion: string;
  /** Kommun- eller länssida som bygget får slå ihop om den hamnar under 1 500 ord. */
  niva?: "kommun" | "lan";
};

export function raknaOrd(html: string): number {
  const t = html
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&[a-z#0-9]+;/g, " ");
  return (t.match(/[0-9A-Za-zÅÄÖåäöÉéÜü][\w\-–:.,/]*/g) ?? []).length;
}

function sektion(path: string): string {
  if (path.startsWith("/guider")) return "guider";
  return path.split("/")[1];
}

const escRe = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Byter alla interna sökvägar (href="..." och absoluta URL:er) till sajtens egna adresser. */
function oversattLankar(s: string): string {
  return s
    .replace(/href="(\/[^"#?]*)([#?][^"]*)?"/g, (_m, p: string, rest = "") => `href="${url(p)}${rest}"`)
    .replace(new RegExp(`${escRe(SITE)}(/[^"\\s<#?]*)`, "g"), (_m, p: string) => SITE + url(p));
}

/** Statiska sidor som bygget lägger till utöver mallarna (scripts/bygg.mjs). Interna länkar dit är tillåtna. */
export const EXTRA_SIDOR = ["/om"];

/**
 * Tar bort interna länkar till sidor som inte finns på sajten: listpunkter och stycken som bara består av länken
 * tas bort, övriga länkar blir vanlig text. Länkar till ankare på samma sida och till filer under /data lämnas.
 */
export function utanDodaLankar(html: string, finns: Set<string>): string {
  let h = html;
  const doda = new Set<string>();
  for (const m of html.matchAll(/href="(\/[^"#?]*)/g)) {
    const p = m[1] === "" ? "/" : m[1];
    if (!finns.has(p) && !p.startsWith("/data/")) doda.add(p);
  }
  for (const p of doda) {
    const href = `href="${escRe(p)}(?:[#?][^"]*)?"`;
    const a = String.raw`<a[^>]*${href}[^>]*>[\s\S]*?<\/a>`;
    h = h.replace(new RegExp(String.raw`<li[^>]*>\s*${a}(?:\s*\([^<]*\))?\s*<\/li>`, "g"), "");
    h = h.replace(new RegExp(String.raw`<p[^>]*>\s*${a}\s*\.?\s*<\/p>`, "g"), "");
    h = h.replace(new RegExp(String.raw`<a[^>]*${href}[^>]*>([\s\S]*?)<\/a>`, "g"), "$1");
  }
  return h;
}

function utanDodaLd(o: object, finns: Set<string>): object {
  const x = o as { itemListElement?: { url?: unknown; item?: unknown }[] };
  if (!Array.isArray(x.itemListElement)) return o;
  const ok = (u?: unknown) => typeof u !== "string" || !u.startsWith(SITE) || finns.has(u.slice(SITE.length).replace(/[#?].*$/, "") || "/");
  return { ...x, itemListElement: x.itemListElement.filter((e) => ok(e.url) && ok(e.item)).map((e, i) => ({ ...e, position: i + 1 })) };
}

function rendera(r: Route): Brevsida {
  sattAktuell(r.path);
  let html = renderToStaticMarkup(r.render());
  const h1 = (/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1] ?? "").replace(/<[^>]+>/g, "");
  const antalH1 = (html.match(/<h1[\s>]/g) ?? []).length;
  if (antalH1 !== 1) throw new Error(`${r.path}: ${antalH1} H1`);

  // Ingen metodruta på sidorna: allt om källor, metod och rättelser står en gång, på /om (ägarens beslut 2026-12-02).
  // Klistrad snabbknapp på varje sida (SEO-plan avsnitt 4). Sidor om en bestämd plats skickar in lådan via head.cta.
  html += renderToStaticMarkup(<O namn="StickyCta" props={{ lada: r.head.cta?.lada ?? null, status: r.head.cta?.status ?? null }} />);

  // JSON-LD: listor med platser ligger i sidan, resten i <head>. Article på alla sidor som inte har en egen.
  const egna = r.head.jsonld ?? [];
  const medArtikel = egna.some((o) => (o as { "@type"?: string })["@type"] === "Article")
    ? egna
    : [...egna, articleLd({ rubrik: h1.replace(/&amp;/g, "&"), beskrivning: r.head.description, path: r.path, publicerad: r.head.lastmod ?? "", uppdaterad: r.head.lastmod ?? "" })];
  const ld = [ORG, ...medArtikel].map((o) => ({ "@context": "https://schema.org", ...o }));
  const ldHead = ld.filter((o) => (o as { "@type"?: string })["@type"] !== "ItemList");
  const ldBody = ld.filter((o) => (o as { "@type"?: string })["@type"] === "ItemList");
  for (const o of ldBody) html += `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;

  return {
    path: url(r.path),
    mallPath: r.path,
    title: r.head.title,
    description: r.head.description,
    h1,
    lastmod: r.head.lastmod ?? new Date().toISOString().slice(0, 10),
    ld: ldHead,
    html,
    ord: 0,
    sektion: sektion(r.path),
    niva: r.niva,
  };
}

export const ALLA_RUTTER: Route[] = [...brevlada, ...postombud, ...guider];

export function generera(): Brevsida[] {
  const sett = new Set<string>();
  const ut: Brevsida[] = [];
  for (const r of ALLA_RUTTER) {
    if (sett.has(r.path)) throw new Error("Dubbel sökväg: " + r.path);
    sett.add(r.path);
    if (!arPublicerad(r.path)) continue;
    if (r.head.noindex) throw new Error(`${r.path}: noindex används inte, slå ihop sidan i stället`);
    ut.push(rendera(r));
  }
  const finns = new Set([...ut.map((s) => s.path), ...EXTRA_SIDOR]);
  for (const s of ut) {
    s.html = utanDodaLankar(oversattLankar(s.html), finns);
    s.ld = s.ld.map((o) => utanDodaLd(JSON.parse(oversattLankar(JSON.stringify(o))), finns));
    s.html = s.html.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, (_m, j: string) =>
      `<script type="application/ld+json">${JSON.stringify(utanDodaLd(JSON.parse(j), finns)).replace(/</g, "\\u003c")}</script>`);
    s.ord = raknaOrd(s.html);
  }
  return ut;
}

/**
 * 301-regler för sidor som inte längre finns: sammanslagna sidor (SAMMANSLAGNA i fas.ts) och kommun- eller länssidor
 * som bygget slog ihop för att de hade under 1 500 ord (`underGrans`, mallsökvägar). Målet är alltid en publicerad
 * sida; finns inte länssidan går regeln till navet. Returnerar sajtens egna sökvägar.
 */
export function omdirigeringar(underGrans: string[]): { fran: string; till: string }[] {
  const mal = (p: string): string => {
    const k = /^\/(brevlada|postombud)\/([a-z-]+)$/.exec(p);
    if (k && kommunPerSlug.has(k[2])) {
      const lan = `/${k[1]}/lan/${kommunPerSlug.get(k[2])!.lanSlug}`;
      return arPublicerad(lan) ? `${lan}#kommun-${k[2]}` : `/${k[1]}`;
    }
    const lk = /^\/brevlada\/lan\/([a-z-]+)$/.exec(p);
    if (lk && blLanPerSlug.get(lk[1]) && lanArKommun(blLanPerSlug.get(lk[1])!)) return lanUrl(lk[1]);
    // Ombudsnavet har ett eget avsnitt per län utan länssida (id lan-<slug>), så regeln pekar dit.
    const ol = /^\/postombud\/lan\/([a-z-]+)$/.exec(p);
    if (ol) return `/postombud#lan-${ol[1]}`;
    if (/^\/(brevlada|postombud)\/lan\//.test(p)) return "/" + p.split("/")[1];
    return SAMMANSLAGNA[p] ?? "/";
  };
  // Kommun- och länssidor som inte publiceras (utanför PUBLICERADE i fas.ts) får också 301, så att en adress som en gång
  // har funnits aldrig blir 404.
  const kandidater = [...BL_KOMMUNER.flatMap((k) => [`/brevlada/${k.slug}`, `/postombud/${k.slug}`]), ...[...blLanPerSlug.keys()].flatMap((l) => [`/brevlada/lan/${l}`, `/postombud/lan/${l}`])];
  const finns = new Set(ALLA_RUTTER.map((r) => r.path));
  const ejPublicerade = kandidater.filter((p) => !arPublicerad(p) || !finns.has(p));
  const ut = [...Object.keys(SAMMANSLAGNA), ...SOM_AVSNITT, ...OMBYGGNAD_2026_12, ...underGrans, ...ejPublicerade].map((p) => ({ fran: url(p), till: url(mal(p)) }));
  return ut.filter((x, i) => x.fran !== x.till.replace(/#.*$/, "") && ut.findIndex((y) => y.fran === x.fran) === i);
}

/** Siffror till /om (scripts/om.mjs), räknade ur samma data som sidorna. */
export const omData = () => ({
  // Varje låda räknas i en enda grupp (dagliga först, som i guiden om postutdelning), så att grupperna summerar till antalet.
  lador: (() => {
    const varannan = BL_ALLA.filter((b) => !b.daglig && (b.varannan === "X" || b.varannan === "Y")).length;
    const fasta = BL_ALLA.filter((b) => !b.daglig && !!b.varannan && /^[1-5]$/.test(b.varannan)).length;
    const dagliga = BL_ALLA.filter((b) => b.daglig).length;
    return { ...NATIONELL, dagliga, varannan, fasta, okandaDagar: BL_ALLA.length - dagliga - varannan - fasta };
  })(),
  kommunerMedLador: BL_KOMMUNER.filter((k) => k.antalBrevlador > 0).length,
  ladDatum: BL_DATALAGE,
  ombud: RAKNING_ALLA,
  ombudDatum: PO_DATALAGE,
  pts: PTS,
  bring: { antal: PO_ALLA.filter((o) => o.kalla === "bring-api").length, datum: BRING_DATUM },
  scb: TATORTER ? { kalla: TATORTER.kalla, referensdag: TATORTER.referensdag, hamtad: TATORTER.hamtad, tatorter: Object.values(TATORTER.kommuner).reduce((n, k) => n + k.tatorter.filter((t) => !t.delvis).length, 0) } : null,
});

/**
 * Lådorna per postnummer till ön PostnummerDagar (/nar-kommer-posten): [kommun, länk, lådor, varje vardag, varannan vardag,
 * två fasta dagar]. Länken är kommunsidan med sajtens adress; bygget nollar den om sidan inte är publicerad.
 */
export function postnummerData(): Record<string, [string, string | null, number, number, number, number]> {
  const ut: Record<string, [string, string | null, number, number, number, number]> = {};
  for (const b of BL_ALLA) {
    if (!b.postnummer) continue;
    const pn = b.postnummer.replace(/\s/g, "");
    const k = kommunPerKod.get(b.kommunkod);
    const r = (ut[pn] ??= [b.kommun, k ? url(kommunUrl(k)) : null, 0, 0, 0, 0]);
    r[2]++;
    if (b.daglig) r[3]++;
    else if (b.varannan === "X" || b.varannan === "Y") r[4]++;
    else if (b.varannan && /^[1-5]$/.test(b.varannan)) r[5]++;
  }
  return ut;
}

/** Snabbknappen utan bestämd låda, för sidor som bygget lägger till utanför mallarna (/om). */
export const ctaHtml = () => renderToStaticMarkup(<O namn="StickyCta" props={{ lada: null, status: null }} />);

export { SITE };
export { KARTOR } from "../components/KartaRuta";

/** Faktablad för varje publicerad sida (mallsökväg -> blad), underlag för löptexten (components/tidning/faktablad.ts). */
export function faktablad(mallPaths: string[]): Blad[] {
  return mallPaths.map((mp) => {
    const p = url(mp);
    let m = /^\/brevlada\/lan\/([a-z-]+)$/.exec(mp);
    if (m && blLanPerSlug.get(m[1])) return lanBlad(blLanPerSlug.get(m[1])!, p);
    m = /^\/postombud\/lan\/([a-z-]+)$/.exec(mp);
    if (m && blLanPerSlug.get(m[1])) return ombudLanBlad(blLanPerSlug.get(m[1])!, p);
    m = /^\/brevlada\/([a-z-]+)$/.exec(mp);
    if (m && kommunPerSlug.get(m[1])) return kommunBlad(kommunPerSlug.get(m[1])!, p);
    m = /^\/postombud\/([a-z-]+)$/.exec(mp);
    if (m && kommunPerSlug.get(m[1])) return ombudKommunBlad(kommunPerSlug.get(m[1])!, p);
    return riketBlad(p, "riket", p);
  });
}
