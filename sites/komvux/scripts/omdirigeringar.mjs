// Äkta 301 för varje URL som fanns före sammanslagningen 2026-12-03 men inte längre byggs.
// Anropas av astro.config.mjs (hooken astro:build:done) vid VARJE bygge, även "npx astro build" i
// scripts/uppdatera.mjs, och skriver dist/_redirects. Listan följer alltså datan: får en sida tillbaka
// sin plats försvinner dess regel samma bygge.
//
// Underlag: data/gamla-url.txt (sitemapen före sammanslagningen, fryst, 686 URL:er).
// Mål:
//   /<kommun>/<skolenhet>/ → /<kommun>/#<skolenhet> (skolenheten finns kvar som avsnitt med ankare #<skolenhet>)
//   /lan/gotland/          → /gotland/        (Gotland är både län och kommun – samma fråga, samma sida)
//   /lan/<län>/            → /#lan-<län>      (länet finns som avsnitt #lan-<län> på startsidan)
//   /guider/               → /#guider         (guiderna listas på startsidan, #guider)
//   övrigt                 → närmaste befintliga föräldersida, annars startsidan
// Cloudflare Pages tillåter 2 000 statiska + 100 dynamiska regler och följer en regel även när filen finns.
// Därför: aldrig en regel vars källa finns som sida, inga kedjor, och bygget stoppas hellre än att ge 404.
//
//   node scripts/omdirigeringar.mjs          → skriver dist/_redirects (som hooken)
//   node scripts/omdirigeringar.mjs --csv    → skriver även sammanslagning-utford.csv (fran;till;skal)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MAX_STATISKA = 2000;
const SARSKILDA = { "/lan/gotland/": "/gotland/", "/guider/": "/" };

export const gamlaUrl = () => fs.readFileSync(path.join(ROT, "data/gamla-url.txt"), "utf8").split(/\r?\n/).filter(Boolean);

export function regler(dist = path.join(ROT, "dist")) {
  const finns = (u) => fs.existsSync(path.join(dist, decodeURIComponent(u), "index.html"));
  const malFor = (u) => {
    if (SARSKILDA[u]) return SARSKILDA[u];
    if (u.startsWith("/lan/")) return "/";
    const d = u.split("/").filter(Boolean);
    for (let i = d.length - 1; i >= 1; i--) { const f = `/${d.slice(0, i).join("/")}/`; if (finns(f)) return f; }
    return "/";
  };
  // Ankaret där innehållet nu står (Cloudflare behåller #ankare i 301-målet).
  const ankare = (u, till) => {
    const d = u.split("/").filter(Boolean);
    if (u === "/guider/") return "guider";
    if (d[0] === "lan" && till === "/") return `lan-${d[1]}`;
    if (d.length === 2 && till === `/${d[0]}/`) return d[1];
    return null;
  };
  const ut = gamlaUrl().filter((u) => !finns(u)).map((u) => { const t = malFor(u), a = ankare(u, t); return { fran: u, till: a ? `${t}#${a}` : t, sida: t, ankare: a }; });
  for (const r of ut) {
    if (!finns(r.sida)) throw new Error(`Målet finns inte: ${r.fran} → ${r.till}`);
    if (r.fran === r.sida) throw new Error(`Omdirigering till sig själv: ${r.fran}`);
    // Skolenheten kan ha lagts ned eller bytt namn i färsk data från Skolverket. Då finns inget avsnitt att
    // peka på: 301 till kommunsidan utan ankare, i stället för att stoppa hela bygget.
    if (r.ankare && !fs.readFileSync(path.join(dist, decodeURIComponent(r.sida), "index.html"), "utf8").includes(`id="${r.ankare}"`)) {
      console.warn(`[komvux] Ankaret saknas i färsk data, 301 utan ankare: ${r.fran} → ${r.sida}`);
      r.till = r.sida; r.ankare = null;
    }
  }
  if (ut.length > MAX_STATISKA) throw new Error(`${ut.length} regler – Cloudflare Pages tillåter ${MAX_STATISKA} statiska.`);
  return ut;
}

export function skrivOmdirigeringar(dist = path.join(ROT, "dist")) {
  const r = regler(dist);
  fs.writeFileSync(path.join(dist, "_redirects"), [
    "# Genereras av sites/komvux/scripts/omdirigeringar.mjs vid varje bygge – ändra inte för hand.",
    `# ${r.length} sammanslagna URL:er (2026-12-03), alla statiska 301 (gräns ${MAX_STATISKA}).`,
    ...r.map((x) => `${x.fran} ${x.till} 301`),
  ].join("\n") + "\n");
  console.log(`[komvux] _redirects: ${r.length} statiska 301-regler.`);
  return r;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = skrivOmdirigeringar();
  if (process.argv.includes("--csv")) {
    // Var innehållet finns nu: skolenheten som ankare på kommunsidan, länet som ankare på startsidan.
    const skal = (x) => x.fran.startsWith("/lan/gotland/") ? "Gotlands län = Gotlands kommun; samma fråga som kommunsidan (kannibalisering)"
      : x.fran.startsWith("/lan/") ? "Länssida på ca 100 ord utan egen efterfrågan; länets kommuner listas på startsidan"
      : x.fran === "/guider/" ? "Hubbsida på ca 100 ord utan visningar; guiderna listas på startsidan"
      : "Skolenhetssida utan egen efterfrågan i Search Console (eller enda skolenheten i kommunen); hela innehållet finns som avsnitt på kommunsidan";
    const rader = ["fran;till;skal", ...r.map((x) => `${x.fran};${x.till};${skal(x)}`)];
    fs.writeFileSync(path.join(ROT, "sammanslagning-utford.csv"), rader.join("\n") + "\n");
    console.log(`sammanslagning-utford.csv: ${r.length} rader.`);
  }
}
