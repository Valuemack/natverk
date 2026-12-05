// Likhetskontroll mellan nätverkets sajter (identitetsregistret, scripts/seo/IDENTITETER.md).
// Läser byggda sidor (sites/<sajt>/dist) och mäter per sajtpar:
//   text     – meningar (≥ 8 ord) som förekommer på båda sajterna
//   klasser  – Jaccard-likhet för CSS-klassnamn (andel gemensamma av alla)
//   skelett  – om sidhuvudets och sidfotens taggstruktur är identisk
// Körs från natverk-roten efter bygge:
//   node scripts/seo/likhet.mjs                → alla byggda sajter
//   node scripts/seo/likhet.mjs apoteken loppisar  → bara dessa mot alla
//   lägg till --strikt för exitkod 1 om en angiven sajt bryter mot gränserna
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const SITES = path.join(ROT, "sites");
const MAX_SIDOR = 300;
const GRANS = { text: 3, klasser: 0.25 };

const arg = process.argv.slice(2);
const strikt = arg.includes("--strikt");
const valda = arg.filter((a) => !a.startsWith("--"));

function htmlFiler(dir, ut = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ut.length >= MAX_SIDOR) break;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) htmlFiler(p, ut);
    else if (e.name.endsWith(".html") && e.name !== "404.html") ut.push(p);
  }
  return ut;
}

const synligText = (h) => h
  .replace(/<(script|style|svg|noscript)[\s\S]*?<\/\1>/gi, " ")
  .replace(/<[^>]+>/g, " ")
  .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&[a-z#0-9]+;/gi, " ")
  .replace(/\s+/g, " ");

const skelett = (h, tagg) => {
  const m = h.match(new RegExp(`<${tagg}[\\s>][\\s\\S]*?</${tagg}>`, "i"));
  return m ? m[0].match(/<([a-z0-9]+)/gi).join("") : "";
};

function profil(sajt) {
  const dist = path.join(SITES, sajt, "dist");
  const filer = htmlFiler(dist);
  const meningar = new Map(), klasser = new Set();
  let huvud = "", fot = "";
  for (const f of filer) {
    const h = fs.readFileSync(f, "utf8");
    for (const m of h.matchAll(/class="([^"]+)"/g)) for (const k of m[1].split(/\s+/)) if (k && !/^astro-|^\d/.test(k)) klasser.add(k);
    for (const s of synligText(h).split(/(?<=[.!?])\s+/)) {
      const n = s.trim().toLowerCase().replace(/\d+([,.:]\d+)?/g, "#");
      if (n.split(" ").length >= 8) meningar.set(n, s.trim());
    }
    if (!huvud) { huvud = skelett(h, "header"); fot = skelett(h, "footer"); }
  }
  return { sajt, sidor: filer.length, meningar, klasser, huvud, fot };
}

const sajter = fs.readdirSync(SITES).filter((s) => fs.existsSync(path.join(SITES, s, "dist")) && htmlFiler(path.join(SITES, s, "dist")).length > 1);
const profiler = sajter.map(profil);
const brott = [];
console.log(`Likhet mellan ${profiler.length} byggda sajter (upp till ${MAX_SIDOR} sidor per sajt). Gränser: högst ${GRANS.text} gemensamma meningar, klasslikhet under ${GRANS.klasser}, eget sidhuvud och egen sidfot.\n`);
for (let i = 0; i < profiler.length; i++) for (let j = i + 1; j < profiler.length; j++) {
  const a = profiler[i], b = profiler[j];
  if (valda.length && !valda.includes(a.sajt) && !valda.includes(b.sajt)) continue;
  const gemText = [...a.meningar.keys()].filter((k) => b.meningar.has(k));
  const gemKl = [...a.klasser].filter((k) => b.klasser.has(k)).length;
  const jac = gemKl / Math.max(1, new Set([...a.klasser, ...b.klasser]).size);
  const sammaHuvud = a.huvud && a.huvud === b.huvud, sammaFot = a.fot && a.fot === b.fot;
  const fel = [];
  if (gemText.length > GRANS.text) fel.push(`${gemText.length} gemensamma meningar`);
  if (jac >= GRANS.klasser) fel.push(`klasslikhet ${jac.toFixed(2)}`);
  if (sammaHuvud) fel.push("samma sidhuvud");
  if (sammaFot) fel.push("samma sidfot");
  if (fel.length) {
    console.log(`✖ ${a.sajt} ↔ ${b.sajt}: ${fel.join(", ")}`);
    for (const k of gemText.slice(0, 3)) console.log(`    "${a.meningar.get(k).slice(0, 110)}"`);
    brott.push([a.sajt, b.sajt]);
  }
}
if (!brott.length) console.log("✔ Inga sajtpar över gränserna.");
if (strikt && valda.length && brott.some(([a, b]) => valda.includes(a) || valda.includes(b))) process.exit(1);
