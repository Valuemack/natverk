// Skriver dist/_redirects efter bygget: äkta 301 för varje gammal URL som inte längre finns.
// Körs efter varje astro build via integrationen i astro.config.mjs (även nattbyggets "npx astro build"),
// så filen följer datan. Samma upplägg som sites/loppisar/scripts/omdirigeringar.mjs.
//
// Underlag: data/gamla-url.txt = alla URL:er i sitemapen före sammanslagningen 2026-12-03 (2 018 st, fryst).
// Mål (sammanslagning-forslag.csv):
//   /<kommun>/<förskola>/ → /<kommun>/#<förskola>  (förskolan står kvar som rad med ankare på kommunsidan)
//   /lan/<län>/           → /#lan-<län>           (länets kommuner i startsidans länslista)
//   /guider/              → /#guider              (guidelistan på startsidan)
//   övrigt                → närmaste befintliga föräldersida, annars startsidan
// Cloudflare Pages: högst 2 000 statiska + 100 dynamiska regler, och en regel följs ALLTID, även om en fil finns
// (developers.cloudflare.com/pages/configuration/redirects/). Därför aldrig en regel vars källa finns som sida.
// Varje URL får 301 både med och utan avslutande snedstreck (statiskt eller via kommunens mönsterregel nedan).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROT, "dist");
const MAX_STATISKA = 2000, MAX_DYNAMISKA = 100;

const fil = (u) => path.join(DIST, decodeURIComponent(u.split("#")[0]), "index.html");
const finns = (u) => fs.existsSync(fil(u));
const html = new Map();
/** Målet finns och, om det har ett ankare, finns id:t på sidan. */
function malOk(u) {
  if (!finns(u)) return false;
  const [, ankare] = u.split("#");
  if (!ankare) return true;
  const f = fil(u);
  if (!html.has(f)) html.set(f, fs.readFileSync(f, "utf8"));
  return html.get(f).includes(`id="${ankare}"`);
}

export function malFor(u) {
  const d = u.split("/").filter(Boolean);
  if (d[0] === "lan" && d.length === 2 && malOk(`/#lan-${d[1]}`)) return `/#lan-${d[1]}`;
  if (u === "/guider/") return "/#guider";
  if (d.length === 2 && malOk(`/${d[0]}/#${d[1]}`)) return `/${d[0]}/#${d[1]}`;
  for (let i = d.length - 1; i >= 1; i--) {
    const f = `/${d.slice(0, i).join("/")}/`;
    if (finns(f)) return f;
  }
  return "/";
}

// Mönsterregler: för en kommun där ALLA förskolesidor är sammanslagna (kommunmappen i dist har inga undersidor)
// ersätts de statiska reglerna av "/<kommun>/:slug/ /<kommun>/#:slug 301" och samma utan snedstreck.
// Cloudflare: en placeholder matchar inte över "/", och målet får innehålla fragment och placeholders
// (developers.cloudflare.com/pages/configuration/redirects/, läst 2026-12-03). Två regler per kommun eftersom
// dokumentationen inte lovar att snedstrecket matchas valfritt. Bara kommuner (inte /lan/, /_astro/ m.fl.).
// Varje gammal URL ska få 301 både med och utan snedstreck, med minst MARGINAL statiska regler kvar till taket.
const MARGINAL = 150;
const SKYDDADE = new Set(["lan", "guider", "om", "_astro", "integritet", "datakallor", "jamfor", "maxtaxa"]);
const harUndersidor = (k) => fs.readdirSync(path.join(DIST, k), { withFileTypes: true }).some((x) => x.isDirectory());

export function skrivOmdirigeringar() {
  const gamla = fs.readFileSync(path.join(ROT, "data/gamla-url.txt"), "utf8").split(/\r?\n/).filter(Boolean);
  const borta = [...new Set(gamla)].filter((u) => u.endsWith("/") && !finns(u));
  const med = borta.map((u) => ({ fran: u, till: malFor(u) }));
  for (const r of med) {
    if (!malOk(r.till)) throw new Error(`Målet finns inte: ${r.fran} → ${r.till}`);
  }

  // Kandidater: /<kommun>/<slug>/ → /<kommun>/#<slug>, kommunsidan finns, inga undersidor kvar.
  const perKommun = new Map();
  for (const r of med) {
    const d = r.fran.split("/").filter(Boolean);
    if (d.length !== 2 || SKYDDADE.has(d[0]) || r.till !== `/${d[0]}/#${d[1]}`) continue;
    if (!perKommun.has(d[0])) perKommun.set(d[0], []);
    perKommun.get(d[0]).push(r);
  }
  const monster = [...perKommun.entries()].filter(([k, rs]) => rs.length >= 2 && finns(`/${k}/`) && !harUndersidor(k))
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])).slice(0, MAX_DYNAMISKA / 2);
  const tackta = new Set(monster.flatMap(([, rs]) => rs.map((r) => r.fran)));
  const rest = med.filter((r) => !tackta.has(r.fran));
  // Mönsterreglerna räcker inte: de kommuner som har flest kvarvarande statiska regler (och har kvar förskolesidor,
  // så att ett mönster skulle träffa dem) hanteras i stället av dist/_worker.js med en JSON-karta, som parkeringar.
  // _routes.json skickar bara /<kommun>/* dit; allt annat är statiska filer där _redirects gäller.
  const perRest = new Map();
  for (const r of rest) {
    const d = r.fran.split("/").filter(Boolean);
    if (d.length === 2 && !SKYDDADE.has(d[0])) perRest.set(d[0], [...(perRest.get(d[0]) ?? []), r]);
  }
  const workerKommuner = [];
  // Mönstret utan snedstreck (/<kommun>/:slug) träffar också filen /<kommun>/index.html. Den får därför en egen
  // statisk regel före mönstren, till kommunsidan (samma sak som Cloudflare själv gör med index.html).
  const indexRegler = monster.map(([k]) => ({ fran: `/${k}/index.html`, till: `/${k}/` }));
  let antalStat = rest.length * 2 - 1 + indexRegler.length;
  for (const [k, rs] of [...perRest.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))) {
    if (antalStat <= MAX_STATISKA - MARGINAL) break;
    workerKommuner.push(k); antalStat -= rs.length * 2;
  }
  const iWorker = (r) => workerKommuner.includes(r.fran.split("/")[1]);
  const statMed = rest.filter((r) => !iWorker(r));
  const statUtan = statMed.filter((r) => r.fran !== "/").map((r) => ({ fran: r.fran.slice(0, -1), till: r.till }));
  const statiska = [...statMed, ...statUtan, ...indexRegler];
  const dynamiska = monster.flatMap(([k]) => [`/${k}/:slug/ /${k}/#:slug 301`, `/${k}/:slug /${k}/#:slug 301`]);
  const workerKarta = Object.fromEntries(rest.filter(iWorker).map((r) => [r.fran, r.till]));

  for (const r of [...statMed, ...statUtan, ...rest.filter(iWorker)]) if (finns(r.fran)) throw new Error(`Källan finns som sida: ${r.fran}`);
  if (workerKommuner.length) {
    fs.writeFileSync(path.join(DIST, "_worker.js"), [
      "// Genereras av scripts/omdirigeringar.mjs – ändra inte för hand. Äkta 301 för sammanslagna förskolesidor",
      `// i ${workerKommuner.join(", ")} (med och utan snedstreck), annars statiska filer.`,
      `const R = ${JSON.stringify(workerKarta)};`,
      "export default {",
      "  async fetch(request, env) {",
      "    const url = new URL(request.url);",
      "    const p = decodeURIComponent(url.pathname);",
      "    const till = R[p] ?? (p.endsWith(\"/\") ? undefined : R[p + \"/\"]);",
      "    if (till) return new Response(null, { status: 301, headers: { Location: url.origin + encodeURI(till), \"Cache-Control\": \"public, max-age=86400\" } });",
      "    return env.ASSETS.fetch(request);",
      "  },",
      "};",
    ].join("\n") + "\n");
    fs.writeFileSync(path.join(DIST, "_routes.json"), JSON.stringify({ version: 1, include: workerKommuner.map((k) => `/${k}/*`), exclude: ["/_astro/*"] }, null, 2) + "\n");
  } else {
    for (const f of ["_worker.js", "_routes.json"]) fs.rmSync(path.join(DIST, f), { force: true });
  }
  if (statiska.length > MAX_STATISKA - MARGINAL) throw new Error(`${statiska.length} statiska regler – högst ${MAX_STATISKA - MARGINAL} (Cloudflares gräns ${MAX_STATISKA} minus ${MARGINAL} i marginal). Använd en Pages Function med JSON-karta.`);
  if (dynamiska.length > MAX_DYNAMISKA) throw new Error(`${dynamiska.length} dynamiska regler – gränsen är ${MAX_DYNAMISKA}.`);

  const rader = [
    "# Genereras av scripts/omdirigeringar.mjs vid varje bygge – ändra inte för hand.",
    `# ${borta.length} borttagna URL:er (sammanslagningen 2026-12-03), alla med och utan snedstreck: ${statiska.length} statiska + ${dynamiska.length} dynamiska regler (${monster.length} kommuner utan förskolesidor) här, ${Object.keys(workerKarta).length} URL:er i _worker.js (${workerKommuner.join(", ") || "inga"}). Gräns ${MAX_STATISKA} + ${MAX_DYNAMISKA}.`,
    ...statiska.map((r) => `${r.fran} ${r.till} 301`),
    ...dynamiska,
  ];
  fs.writeFileSync(path.join(DIST, "_redirects"), rader.join("\n") + "\n");
  console.log(`_redirects: ${borta.length} borttagna URL:er → ${statiska.length} statiska + ${dynamiska.length} dynamiska regler + ${Object.keys(workerKarta).length} i _worker.js (${workerKommuner.join(", ") || "inga"}) (gräns ${MAX_STATISKA} + ${MAX_DYNAMISKA}, marginal ${MAX_STATISKA - statiska.length}).`);
  return med;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) skrivOmdirigeringar();
