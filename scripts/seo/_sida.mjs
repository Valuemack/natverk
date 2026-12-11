// Gemensam sidläsning för sidsparr.mjs och onpage.mjs: hittar byggda sidor i sites/<mapp>/dist och plockar ut
// titel, meta, H1, rubriker, huvudtext (<main> utan script/style/nav/footer/källruta), stycken och JSON-LD.
// Ingen extern parser: en enkel taggläsare som håller reda på nästlade element räcker för Astro-utdata.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export function argument(argv) {
  const arg = argv.slice(2);
  const flagga = (n, std) => { const i = arg.indexOf(n); return i < 0 ? std : arg[i + 1]; };
  const mapp = arg.find((a, i) => !a.startsWith("--") && !(i > 0 && arg[i - 1].startsWith("--") && !["--strikt", "--alla", "--faq-brist"].includes(arg[i - 1])));
  return { arg, flagga, mapp, har: (n) => arg.includes(n) };
}

export function distFor(mapp) {
  const dist = path.join(ROT, "sites", mapp, "dist");
  if (!fs.existsSync(dist)) { console.error(`Hittar inte ${dist} – bygg sajten först (npm run build -w sites/${mapp}).`); process.exit(2); }
  return dist;
}

export const htmlFiler = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(d, e.name);
  return e.isDirectory() ? htmlFiler(p) : e.name.endsWith(".html") ? [p] : [];
});

// /a/b/index.html → /a/b/ ; /a/b.html → /a/b (brevladorna skriver <sökväg>.html)
export const urlFor = (dist, f) => {
  const rel = path.relative(dist, f).split(path.sep).join("/");
  return "/" + (rel.endsWith("index.html") ? rel.slice(0, -10) : rel.replace(/\.html$/, ""));
};
/** Jämförbar sökväg: utan domän, utan avslutande snedstreck, avkodad, gemener. */
export const nyckel = (u) => {
  let s = String(u).trim().replace(/^https?:\/\/[^/]+/i, "").replace(/[?#].*$/, "");
  try { s = decodeURIComponent(s); } catch { /* lämna */ }
  s = s.replace(/\/index\.html$/, "/").replace(/\.html$/, "");
  if (!s.startsWith("/")) s = "/" + s;
  return s.length > 1 ? s.replace(/\/+$/, "").toLowerCase() : "/";
};

export const avkoda = (s) => s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&shy;/g, "")
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&[a-z]+;/gi, " ");
const ren = (s) => avkoda(s.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

const VOID = new Set("area base br col embed hr img input link meta source track wbr".split(" "));
const RAA = new Set(["script", "style", "textarea", "title"]);
const HOPPA = new Set(["script", "style", "nav", "footer", "svg", "noscript", "template", "iframe", "dialog"]);
const BLOCK = new Set("p li h1 h2 h3 h4 h5 h6 td th dd dt div tr section article br caption figcaption blockquote summary details table ul ol dl header aside figure address pre".split(" "));
// Källrutor: klass/id med "kalla"/"kallor"/"källa", eller data-kalla.
const KALLRUTA = /(?:class|id)\s*=\s*"[^"]*\b(?:kall(?:a|or|ruta|rad)|källa|källor|datakall\w*)\b[^"]*"|\bdata-kall/i;
export const KALLRAD = /^(Källa|Källor|Datakällor|Underlag|Uppgifterna kommer från)\b/i;

/** Läser huvudinnehållet: text i block (en rad per block), rubriker och stycken. */
export function lasHuvud(html) {
  const s = html.indexOf("<main");
  const e = html.lastIndexOf("</main>");
  const del = s >= 0 && e > s ? html.slice(s, e + 7) : (html.match(/<body[\s\S]*<\/body>/i)?.[0] ?? html);
  const re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
  let pos = 0, m;
  let hoppa = null, djup = 0; // elementet som hoppas över och nästlingsdjupet för samma tagg
  const rader = [];
  let rad = "";
  const rubriker = [];
  const stycken = [];
  let rubrik = null, stycke = null;
  const text = (t) => {
    if (hoppa) return;
    const x = avkoda(t);
    rad += x;
    if (rubrik) rubrik.text += x;
    if (stycke !== null) stycke += x;
  };
  const bryt = () => { if (rad.trim()) rader.push(rad.replace(/\s+/g, " ").trim()); rad = ""; };
  while ((m = re.exec(del))) {
    if (m.index > pos) text(del.slice(pos, m.index));
    pos = re.lastIndex;
    if (!m[2]) continue; // kommentar
    const slut = m[1] === "/", tagg = m[2].toLowerCase(), attr = m[3] ?? "";
    const tom = VOID.has(tagg) || /\/\s*$/.test(attr);
    if (!slut && RAA.has(tagg)) {
      const st = del.toLowerCase().indexOf(`</${tagg}`, pos);
      pos = re.lastIndex = st < 0 ? del.length : del.indexOf(">", st) + 1;
      continue;
    }
    if (hoppa) {
      if (tagg === hoppa && !tom) { djup += slut ? -1 : 1; if (djup === 0) hoppa = null; }
      continue;
    }
    if (!slut && !tom && (HOPPA.has(tagg) || KALLRUTA.test(attr))) { hoppa = tagg; djup = 1; continue; }
    if (BLOCK.has(tagg)) { bryt(); if (stycke !== null) stycke += " "; if (rubrik) rubrik.text += " "; }
    if (/^h[1-6]$/.test(tagg)) {
      if (!slut) rubrik = { niva: +tagg[1], text: "" };
      else if (rubrik) { rubrik.text = rubrik.text.replace(/\s+/g, " ").trim(); if (rubrik.text) rubriker.push(rubrik); rubrik = null; }
    }
    if (tagg === "p") {
      if (!slut) stycke = "";
      else if (stycke !== null) { const t = stycke.replace(/\s+/g, " ").trim(); if (t) stycken.push(t); stycke = null; }
    }
  }
  if (pos < del.length) text(del.slice(pos));
  bryt();
  const innehall = rader.filter((r) => !KALLRAD.test(r));
  return { rader: innehall, text: innehall.join("\n"), rubriker, stycken: stycken.filter((t) => !KALLRAD.test(t)) };
}

export const ord = (t) => t.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w));

/** Bylinerader ("Av redaktionen · Publicerad … · Uppdaterad …") räknas inte som sidans första mening. */
export const BYLINE = /^(Av |Publicerad|Uppdaterad|Senast (uppdaterad|ändrad|granskad))|·\s*(Publicerad|Uppdaterad)\b/i;
/** Första stycket i huvudinnehållet med minst fem ord (inte H1, inte byline). */
export function forstaStycke(huvud, h1 = "") {
  const ok = (x) => ord(x).length >= 5 && x !== h1 && !(BYLINE.test(x) && ord(x).length < 30);
  return huvud.stycken.find(ok) ?? huvud.rader.find(ok) ?? "";
}
export const meningar = (t) => t.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);

/** Allt som behövs om en sida. */
export function lasSida(dist, fil) {
  const html = fs.readFileSync(fil, "utf8");
  const url = urlFor(dist, fil);
  const head = html.slice(0, Math.max(0, html.search(/<body/i)) || html.length);
  const meta = (namn) => {
    const t = html.match(new RegExp(`<meta[^>]+(?:name|property)=["']${namn}["'][^>]*>`, "i"))?.[0];
    return t ? avkoda(t.match(/content=(?:"([^"]*)"|'([^']*)')/i)?.slice(1).find((x) => x != null) ?? "").trim() : null;
  };
  const canonical = html.match(/<link[^>]+rel=["']canonical["'][^>]*>/i)?.[0]?.match(/href=["']([^"']+)["']/i)?.[1] ?? null;
  const h1 = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map((x) => ren(x[1]));
  const jsonld = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map((x) => x[1]);
  const titel = ren(head.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
  return {
    url, fil, html, titel, h1, jsonld, canonical,
    beskrivning: meta("description"),
    noindex: /<meta[^>]+name=["']robots["'][^>]+noindex/i.test(html),
    huvud: lasHuvud(html),
  };
}

const UNDANTAG = /^\/(integritet|datakallor|404|500)(\/|$)/;
/** Indexerbar: inte noindex, inte 404/integritet/datakällor, och canonical (om den finns) pekar på sidan själv. */
export function indexerbar(s) {
  if (s.noindex || UNDANTAG.test(s.url) || /\/google[0-9a-f]+$/.test(s.url)) return false;
  if (s.canonical && nyckel(s.canonical) !== nyckel(s.url)) return false;
  return true;
}

export function lasUrval(fil) {
  if (!fil) return null;
  const rader = fs.readFileSync(fil, "utf8").split(/\r?\n/).map((r) => r.trim()).filter((r) => r && !r.startsWith("#"));
  return new Set(rader.map(nyckel));
}

/**
 * Sidtyper ur URL-mönstret för en hel sajt: sista ledet byts alltid mot *, och ett tidigare led byts mot * när det har
 * fler än `maxFasta` olika värden bland sidorna med samma djup (t.ex. /boras/lekplats-x/ och /eslov/lekplats-y/ blir
 * /*\/*\/, medan /pollen/bok/ blir /pollen/*\/). "/" är egen typ. Returnerar en funktion url → typ.
 */
export function sidtyper(urls, maxFasta = 5) {
  const delar = (u) => nyckel(u).split("/").filter(Boolean);
  const olika = new Map(); // "djup:position" → Set
  for (const u of urls) delar(u).forEach((d, i, a) => {
    const k = `${a.length}:${i}`;
    if (!olika.has(k)) olika.set(k, new Set());
    olika.get(k).add(d);
  });
  return (url) => {
    const d = delar(url);
    if (!d.length) return "/";
    const m = d.map((x, i) => (i === d.length - 1 || olika.get(`${d.length}:${i}`).size > maxFasta ? "*" : x));
    return "/" + m.join("/") + (url.endsWith("/") ? "/" : "");
  };
}
