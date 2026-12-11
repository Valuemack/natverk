// Skriver äkta 301:or efter bygget för varje gammal URL som inte längre finns (beslut 2026-11-27, SEO-playbook §0).
// Körs av "npm run build" efter astro build, så filerna följer datan: en parkering som får egen sida igen försvinner
// ur listorna samma natt.
//
// Underlag: data/gamla-url.txt = alla HTML-sidor i dist före rensningen (2026-11-27, 5 112 st, fryst).
// Mål:
//   /<kommun>/<parkering>/      → samlingssidan om parkeringen hör till en (SAMLINGAR i site.js, SEO-test v1),
//                                 annars /<kommun>/ om kommunsidan finns, annars länssidan /lan/<län>/ (raden finns där med ankare)
//   /<kommun>/                  → /lan/<län>/ (kommunen har en egen sektion där)
//   /flygplatsparkering/<x>/    → /flygplatsparkering/
//   övrigt                      → närmaste befintliga föräldersida, annars /
//   sammanslagna parkeringssidor → kommunsidan#ankare (AKTIVA_SAMMANSLAGNINGAR i site.js, ägarens beslut 2026-12-11).
//                                 Raderna följer frysningen i src/frys.js: en sammanslagning vars från- eller målsida ingår i
//                                 ett pågående SEO-test får sin 301 först i nattbygget efter mätperioden. I _redirects skrivs
//                                 de både med och utan avslutande snedstreck; workern hanterar båda formerna själv.
//
// Mekanism (Cloudflare Pages, kontrollerat i developers.cloudflare.com/pages/configuration/redirects/ 2026-11-27):
//   _redirects tillåter 2 000 statiska + 100 dynamiska regler, och en regel följs alltid, även om en fil finns.
//   Här behövs fler än 2 000, så de kommuner som har flest borttagna sidor hanteras av en liten worker (dist/_worker.js,
//   Pages "advanced mode") som svarar 301 och annars lämnar över till de statiska filerna (env.ASSETS). dist/_routes.json
//   begränsar workern till de kommunerna, så övriga sidor serveras statiskt utan anrop. Workern har ändå HELA kartan,
//   så omdirigeringarna fungerar även om _routes.json skulle ignoreras. Inga regler pekar på en sida som saknas.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROT, "dist");
const MAX_STATISKA = 2000, MAX_DYNAMISKA = 100, MAX_ROUTES = 100, MARGINAL = 100;
process.chdir(ROT); // site.js läser data relativt sajtmappen
const { KAT, SAMLINGAR, DUBBLETT_MAL, AKTIVA_SAMMANSLAGNINGAR } = await import(pathToFileURL(path.join(ROT, "src/site.js")).href);

const utanAnkare = (u) => u.split("#")[0];
const finns = (u) => fs.existsSync(path.join(DIST, decodeURIComponent(utanAnkare(u)), "index.html"));
const html = (u) => fs.readFileSync(path.join(DIST, decodeURIComponent(utanAnkare(u)), "index.html"), "utf8");
const lasLista = (fil) => (fs.existsSync(path.join(ROT, fil)) ? fs.readFileSync(path.join(ROT, fil), "utf8").split(/\r?\n/).map((r) => r.trim()).filter((r) => r && !r.startsWith("#")) : []);
const gamla = lasLista("data/gamla-url.txt");
// Adresser med visningar i Search Console som inte fanns i den frysta listan och gav 404 (granskning 2026-12-10).
// De är mest "-2"-varianter som försvann när källdatan ändrades. Målet väljs i malForNy nedan.
const gscUrl = lasLista("data/url-fran-search-console.txt");
const lanFor = new Map(KAT.kommuner.map((k) => [k.slug, `/lan/${k.lanSlug}/`]));
// Parkeringar som hör till en samlingssida: den gamla adressen pekar dit i stället för till kommunsidan.
const samlingFor = new Map(SAMLINGAR.flatMap((s) => s.enheter.map(({ e }) => [e.href, s.href])));

export function malFor(u) {
  const d = u.split("/").filter(Boolean);
  if (d[0] === "flygplatsparkering") return "/flygplatsparkering/";
  if (samlingFor.has(u) && finns(samlingFor.get(u))) return samlingFor.get(u);
  if (lanFor.has(d[0])) {
    if (d.length >= 2 && finns(`/${d[0]}/`)) return `/${d[0]}/`;
    if (finns(lanFor.get(d[0]))) return lanFor.get(d[0]);
  }
  for (let i = d.length - 1; i >= 1; i--) { const f = `/${d.slice(0, i).join("/")}/`; if (finns(f)) return f; }
  return "/";
}

// Slopade dubbletter (src/site.js, data/dubbletter.json) och Search Console-adresserna: först en sida för samma
// anläggning (dubblettens behållna variant, eller samma namn utan löpnummer i samma kommun), annars malFor.
// De 1 322 tidigare reglerna i gamla-url.txt får samma mål som förut (malFor), utom slopade dubbletter.
const utanNummer = (u) => u.replace(/-\d+\/$/, "/");
export function malForNy(u) {
  if (DUBBLETT_MAL.has(u) && finns(DUBBLETT_MAL.get(u))) return DUBBLETT_MAL.get(u);
  const bas = utanNummer(u);
  if (bas !== u) {
    if (DUBBLETT_MAL.has(bas) && finns(DUBBLETT_MAL.get(bas))) return DUBBLETT_MAL.get(bas);
    if (finns(bas)) return bas;
    // Bara en levande variant med samma namn och annat löpnummer (juneparkeringen-6 → juneparkeringen-5).
    const [kommun, slug] = bas.split("/").filter(Boolean);
    const dir = path.join(DIST, kommun);
    const syskon = fs.existsSync(dir) ? fs.readdirSync(dir).filter((n) => new RegExp(`^${slug}-\\d+$`).test(n)).map((n) => `/${kommun}/${n}/`).filter(finns) : [];
    if (syskon.length === 1) return syskon[0];
  }
  // Samma parkering som källdatan nu lägger i en annan kommun (Ekbacksgränd 4-6: Sundbyberg → Stockholm): dess sida,
  // annars kommunsidan där den står som rad.
  const slugBas = utanNummer(u).split("/").filter(Boolean).at(-1);
  const annan = KAT.enheter.filter((e) => e.slug === slugBas && !u.startsWith(`/${e.kommunSlug}/`));
  if (annan.length === 1) {
    const e = annan[0], m = e.egenSida ? e.href : `/${e.kommunSlug}/`;
    if (finns(m)) return m;
  }
  return malFor(u);
}
const nya = new Set([...gscUrl, ...DUBBLETT_MAL.keys()]);
// Sammanslagningar går före: en sådan adress kan också stå i gamla-url.txt, men ska till sitt ankare.
const samman = new Map(AKTIVA_SAMMANSLAGNINGAR.map((r) => [r.fran, r.till]));
const regler = [
  ...[...new Set([...gamla, ...nya])].filter((u) => !finns(u) && !samman.has(u)).map((u) => ({ fran: u, till: nya.has(u) ? malForNy(u) : malFor(u) })),
  ...[...samman].map(([fran, till]) => ({ fran, till, samman: true })),
];
for (const r of regler) {
  if (!finns(r.till)) throw new Error(`Målet finns inte: ${r.fran} → ${r.till}`);
  if (finns(r.fran)) throw new Error(`Källan finns som sida: ${r.fran}`);
  const ankare = r.till.split("#")[1];
  if (ankare && !html(r.till).includes(`id="${ankare}"`)) throw new Error(`Ankaret saknas på målsidan: ${r.fran} → ${r.till}`);
}
// Antal rader i _redirects för en regel: sammanslagningar skrivs med och utan avslutande snedstreck.
const vikt = (r) => (r.samman ? 2 : 1);
const summa = (rs) => rs.reduce((s, r) => s + vikt(r), 0);

// Gruppera undersidor per första segment.
const forsta = (u) => u.split("/").filter(Boolean)[0] ?? "";
const undersidor = (k) => fs.existsSync(path.join(DIST, k)) && fs.readdirSync(path.join(DIST, k), { withFileTypes: true }).some((x) => x.isDirectory());
const perSeg = new Map();
for (const r of regler) { const s = forsta(r.fran); if (!perSeg.has(s)) perSeg.set(s, []); perSeg.get(s).push(r); }

// 1) Dynamiska regler: kommuner utan kvarvarande undersidor där alla undersidor har samma mål.
const dynamiska = [];
for (const [s, rs] of perSeg) {
  const under = rs.filter((r) => r.fran.split("/").filter(Boolean).length === 2);
  if (!lanFor.has(s) || under.length < 2 || undersidor(s) || new Set(under.map((r) => r.till)).size !== 1) continue;
  dynamiska.push({ seg: s, till: under[0].till, tackta: new Set(under.map((r) => r.fran)), n: under.length });
}
dynamiska.sort((a, b) => b.n - a.n);
const valdaDyn = dynamiska.slice(0, MAX_DYNAMISKA);
const tacktaDyn = new Set(valdaDyn.flatMap((d) => [...d.tackta]));
let statiska = regler.filter((r) => !tacktaDyn.has(r.fran));

// 2) Worker för segmenten med flest statiska regler tills resten ryms med marginal.
const antalPerSeg = new Map();
for (const r of statiska) antalPerSeg.set(forsta(r.fran), (antalPerSeg.get(forsta(r.fran)) ?? 0) + vikt(r));
const workerSeg = [];
let kvar = summa(statiska);
for (const [s, n] of [...antalPerSeg.entries()].sort((a, b) => b[1] - a[1])) {
  if (kvar <= MAX_STATISKA - MARGINAL) break;
  if (!lanFor.has(s)) continue; // bara kommunprefix
  workerSeg.push(s); kvar -= n;
}
if (workerSeg.length > MAX_ROUTES - 5) throw new Error(`${workerSeg.length} worker-prefix – _routes.json tillåter ${MAX_ROUTES} regler.`);
const iWorker = new Set(workerSeg);
// Dynamiska regler för worker-segment flyttas inte (de segmenten har undersidor kvar och är därför aldrig dynamiska).
statiska = statiska.filter((r) => !iWorker.has(forsta(r.fran)));
if (summa(statiska) > MAX_STATISKA) throw new Error(`${summa(statiska)} statiska regler – gränsen är ${MAX_STATISKA}.`);

const rader = [
  "# Genereras av scripts/omdirigeringar.mjs vid varje bygge – ändra inte för hand.",
  `# ${regler.length} borttagna URL:er (varav ${samman.size} sammanslagna med kommunsidan): ${summa(statiska)} statiska + ${valdaDyn.length} dynamiska regler här, ${regler.length - statiska.length - [...tacktaDyn].length} i _worker.js (${workerSeg.join(", ") || "inga"}).`,
  ...statiska.flatMap((r) => (r.samman ? [`${r.fran} ${r.till} 301`, `${r.fran.replace(/\/$/, "")} ${r.till} 301`] : [`${r.fran} ${r.till} 301`])),
  ...valdaDyn.map((d) => `/${d.seg}/:parkering/ ${d.till} 301`),
];
fs.writeFileSync(path.join(DIST, "_redirects"), rader.join("\n") + "\n");

// Workern: hela kartan (alla borttagna URL:er), så att 301:orna gäller oavsett hur Pages routar.
const karta = Object.fromEntries(regler.map((r) => [r.fran, r.till]));
const worker = `// Genereras av scripts/omdirigeringar.mjs – ändra inte för hand. Äkta 301 för borttagna sidor, annars statiska filer.
const R = ${JSON.stringify(karta)};
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const p = url.pathname;
    const till = R[p] ?? (p.endsWith("/") ? undefined : R[p + "/"]);
    if (till) return new Response(null, { status: 301, headers: { Location: url.origin + till, "Cache-Control": "public, max-age=86400" } });
    return env.ASSETS.fetch(request);
  },
};
`;
fs.writeFileSync(path.join(DIST, "_worker.js"), worker);
fs.writeFileSync(path.join(DIST, "_routes.json"), JSON.stringify({ version: 1, include: workerSeg.length ? workerSeg.map((s) => `/${s}/*`) : ["/__ingen-worker/*"], exclude: ["/_astro/*"] }, null, 2) + "\n");
console.log(`_redirects: ${regler.length} borttagna URL:er (${samman.size} sammanslagna) → ${summa(statiska)} statiska + ${valdaDyn.length} dynamiska regler; _worker.js: ${workerSeg.length} kommuner (${workerSeg.join(", ")}), ${Object.keys(karta).length} URL:er i kartan.`);
