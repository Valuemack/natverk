// Bygger brevladorna.se till dist/ som färdiga statiska HTML-sidor (Cloudflare Pages).
//
//   node scripts/bygg.mjs            hela bygget
//   node scripts/bygg.mjs --snabb    bara HTML-sidorna (klientskriptet från förra bygget återanvänds)
//
// 1. Vite bygger klientskriptet och stilen (src/klient.tsx, src/stil.css) till dist/assets/.
// 2. Vite SSR laddar generatorn (src/brevsidor/generera/index.tsx), som renderar varje sida till HTML.
// 3. Sidorna läggs i skalet (scripts/layout.mjs) och skrivs till dist/<sökväg>.html (Cloudflare Pages serverar den på /<sökväg> utan omdirigering), tillsammans med
//    kartpunkter (dist/data/karta/), sitemap-0.xml och sitemap-index.xml, robots.txt, _headers, 404.html och /om.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build, createServer } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { sida, LOGGA } from "./layout.mjs";
import { omSida } from "./om.mjs";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// BL_DIST: egen utmapp (t.ex. när flera bygger samtidigt). Standard: dist/.
const DIST = process.env.BL_DIST ? path.resolve(process.env.BL_DIST) : path.join(ROT, "dist");
const SITE = "https://brevladorna.se";
const snabb = process.argv.includes("--snabb");
const gemensam = { root: ROT, configFile: false, logLevel: "warn", resolve: { alias: { "@": path.join(ROT, "src") } } };

// ------------------------------------------------------------ 1. klienten
const manifestFil = path.join(DIST, ".vite/manifest.json");
if (!snabb || !fs.existsSync(manifestFil)) {
  await build({
    ...gemensam,
    plugins: [tailwindcss()],
    publicDir: path.join(ROT, "public"),
    build: { outDir: DIST, emptyOutDir: true, manifest: true, rollupOptions: { input: path.join(ROT, "src/klient.tsx") }, chunkSizeWarningLimit: 900 },
  });
}
const manifest = JSON.parse(fs.readFileSync(manifestFil, "utf8"));
const ingang = manifest["src/klient.tsx"];
const css = (ingang.css ?? []).map((c) => "/" + c);
const js = ["/" + ingang.file];

// ------------------------------------------------------------ 2. sidorna
// Ägarens regel (2026-12-02): ingen sida under 1 500 ord. Orden räknas som scripts/seo/kvalitet.mjs gör (texten i <main>).
// En kommunsida under gränsen slås ihop med sin länssida (blir ett avsnitt där), en länssida under gränsen med navet.
// Bygget renderar om tills inget mer behöver slås ihop och skriver 301-regler till dist/_redirects. Annan sida under
// gränsen (nav, guide, /om) stoppar bygget. Samma regel gäller sidor som fas.ts släpper senare.
const GRANS = 1500;
const avkoda = (s) => s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&[a-z]+;/gi, " ");
const huvudtext = (h) => {
  const m = h.match(/<main[\s\S]*?<\/main>/i);
  return avkoda((m ? m[0] : h)
    .replace(/<(script|style|nav|svg|noscript|template)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/(p|li|h[1-6]|td|th|dd|dt|div|tr|section|article)>/gi, ".\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " "));
};
const ordI = (html) => huvudtext(html).split(/\s+/).filter((w) => /[a-zåäöé0-9]/i.test(w)).length;

let sidor, kartor, ctaHtml, regler, omData, postnummer, blad;
const LIVE = JSON.parse(fs.readFileSync(path.join(ROT, "src/brevsidor/live-2026-12-08.json"), "utf8"));
const LAN_AV = new Map(JSON.parse(fs.readFileSync(path.join(ROT, "src/content/brevsidor/data/kommuner.json"), "utf8")).map((k) => [k.slug, k.lanSlug]));
const underGrans = new Set();
const sammanslagna = [];
for (let varv = 1; ; varv++) {
  if (varv > 8) throw new Error("Sammanslagningen blev inte stabil efter 8 varv");
  process.env.BL_UNDER_GRANS = [...underGrans].join(",");
  const server = await createServer({
    ...gemensam,
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    appType: "custom",
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  try {
    const mod = await server.ssrLoadModule("/src/brevsidor/generera/index.tsx");
    sidor = mod.generera();
    kartor = mod.KARTOR;
    ctaHtml = mod.ctaHtml();
    regler = mod.omdirigeringar([...underGrans]);
    omData = mod.omData();
    postnummer = mod.postnummerData();
    blad = mod.faktablad(sidor.map((s) => s.mallPath));
  } finally {
    await server.close();
  }
  for (const s of sidor) s.ord = ordI(sida({ ...s, css, js, lastmod: s.lastmod }));
  const korta = sidor.filter((s) => s.ord < GRANS);
  // Kommunsidor först: när de blir avsnitt växer länssidan, som då ofta klarar gränsen.
  let nasta = korta.some((s) => s.niva === "kommun") ? korta.filter((s) => s.niva === "kommun") : korta.filter((s) => s.niva === "lan");
  // Ägarens regel 2026-12-08: länssidor som var live slås inte ihop före core update + en vecka. Hamnar en sådan under
  // gränsen hålls i stället länets nya kommunsidor (som inte var live) tillbaka, så att de förblir avsnitt på länssidan.
  if (nasta.length && nasta[0].niva === "lan") {
    const tillbaka = [];
    nasta = nasta.filter((s) => {
      if (!LIVE.lan.includes(s.mallPath)) return true;
      const [, sektion, , lanSlug] = s.mallPath.split("/");
      const nya = sidor.filter((x) => x.niva === "kommun" && x.mallPath.startsWith(`/${sektion}/`) && !LIVE.kommuner.includes(x.mallPath) && LAN_AV.get(x.mallPath.split("/")[2]) === lanSlug);
      tillbaka.push(...nya);
      return nya.length === 0;
    });
    nasta = [...nasta, ...tillbaka];
  }
  // BL_ANALYS=1: bygg alla sidor utan sammanslagning (bara för granskning lokalt, aldrig i nattbygget).
  if (!nasta.length || process.env.BL_ANALYS) break;
  for (const s of nasta) { underGrans.add(s.mallPath); sammanslagna.push({ path: s.path, ord: s.ord }); }
  console.log(`Varv ${varv}: ${nasta.length} sidor under ${GRANS} ord slås ihop (${nasta.slice(0, 6).map((s) => `${s.path} ${s.ord}`).join(", ")}${nasta.length > 6 ? " …" : ""}).`);
}
// Faktabladen (underlag för löptexterna) till .cache/faktablad.json, utanför dist och git.
fs.mkdirSync(path.join(ROT, ".cache"), { recursive: true });
fs.writeFileSync(path.join(ROT, ".cache/faktablad.json"), JSON.stringify(blad, null, 1));
// Löptexterna kontrolleras mot faktabladen: ett tal som inte finns i sidans underlag, ett förbjudet ord eller en mening
// som står på fler än två sidor stoppar bygget (ombyggnaden 2026-12-17).
if (!process.env.BL_ANALYS) {
  const { spawnSync } = await import("node:child_process");
  const k = spawnSync(process.execPath, [path.join(ROT, "scripts/kolla-texter.mjs")], { encoding: "utf8" });
  if (k.status !== 0) throw new Error(`Löptexterna klarar inte kontrollen:\n${(k.stdout + k.stderr).slice(-4000)}`);
}
// ------------------------------------------------------------ 3. filer
const varningar = [];
const datum = sidor.map((s) => s.lastmod).sort().at(-1);
const skriv = (p, innehall) => {
  const fil = p === "/" ? path.join(DIST, "index.html") : path.join(DIST, p.slice(1) + ".html");
  fs.mkdirSync(path.dirname(fil), { recursive: true });
  fs.writeFileSync(fil, innehall);
};
// Ägarens regel: brevladorna.se nämner eller länkar inte till postabrev.se. Bygget stoppar om det händer.
const FORBJUDET = /[Pp]ostabrev|POSTABREV|Posta Brev|skapa-brev/;
const fynd = sidor.filter((s) => FORBJUDET.test(s.html + s.title + s.description + JSON.stringify(s.ld)));
if (fynd.length) throw new Error(`Postabrev nämns på ${fynd.length} sidor, t.ex. ${fynd.slice(0, 5).map((s) => s.path).join(", ")}`);
for (const s of sidor) {
  if (s.title.length > 60) varningar.push(`${s.path}: title ${s.title.length} tecken`);
  if (s.description.length < 140 || s.description.length > 160) varningar.push(`${s.path}: description ${s.description.length} tecken`);
  skriv(s.path, sida({ ...s, css, js, lastmod: s.lastmod }));
}
const om = omSida({ sidor, datum, d: omData, regler });
const omHtml = sida({ ...om, html: om.html + ctaHtml, css, js, lastmod: datum });
const forKorta = [...sidor.filter((s) => s.ord < GRANS).map((s) => `${s.path} (${s.ord} ord)`), ...(ordI(omHtml) < GRANS ? [`/om (${ordI(omHtml)} ord)`] : [])];
if (forKorta.length && !process.env.BL_ANALYS) throw new Error(`Sidor under ${GRANS} ord (ägarens regel): ${forKorta.join(", ")}`);
skriv("/om", omHtml);
// Sidor från tidigare bygg som inte längre finns tas bort, så att 301-reglerna gäller och inget gammalt serveras.
const aktuella = new Set([...sidor.map((s) => s.path), "/om"].map((p) => (p === "/" ? path.join(DIST, "index.html") : path.join(DIST, p.slice(1) + ".html"))));
const gamla = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (["assets", "data", "vendor", ".vite"].includes(e.name) && dir === DIST ? [] : gamla(path.join(dir, e.name))) : e.name.endsWith(".html") && e.name !== "404.html" ? [path.join(dir, e.name)] : []));
for (const f of gamla(DIST)) if (!aktuella.has(f)) fs.rmSync(f);
// 301 för sammanslagna sidor (Cloudflare Pages läser dist/_redirects).
fs.writeFileSync(path.join(DIST, "_redirects"), regler.map((r) => `${r.fran} ${r.till} 301`).join("\n") + "\n");
fs.writeFileSync(path.join(DIST, "404.html"), sida({
  path: "/404", title: "Sidan finns inte – Brevlådorna", description: "Sidan finns inte.", css, js,
  html: `<h1>Sidan finns inte</h1><p class="mt-4">Adressen leder ingenstans. Börja på <a class="underline" href="/">startsidan</a> och välj din kommun, eller sök från din position under <a class="underline" href="/#hitta">Nära mig</a>.</p>`,
}).replace('<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large">', ""));

// Kartpunkter per sida (samlas av components/KartaRuta.tsx under renderingen).
const KARTA = path.join(DIST, "data/karta");
fs.mkdirSync(KARTA, { recursive: true });
for (const [s, punkter] of kartor) fs.writeFileSync(path.join(KARTA, `${s.replace(/^\//, "").replace(/\//g, "__")}.json`), JSON.stringify(punkter));
// Lådorna per postnummer (ön PostnummerDagar). Länken till kommunsidan tas bort om sidan inte är publicerad, eller blir
// avsnittets ankare på länssidan om kommunen har slagits ihop dit.
{
  const finns = new Set(sidor.map((s) => s.path));
  for (const r of Object.values(postnummer)) if (r[1] && !finns.has(r[1].replace(/#.*$/, "") || "/")) r[1] = null;
  fs.writeFileSync(path.join(DIST, "data/postnummer.json"), JSON.stringify(postnummer));
}

// Sitemap, robots, headers, favicon.
const alla = [...sidor.map((s) => ({ path: s.path, lastmod: s.lastmod })), { path: "/om", lastmod: datum }].sort((a, b) => a.path.localeCompare(b.path));
// Samma namn som Astro-sajterna (sitemap-0.xml + sitemap-index.xml), så att packages/core/scripts/indexnow.mjs fungerar.
fs.writeFileSync(path.join(DIST, "sitemap-0.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${alla.map((s) => `  <url><loc>${SITE}${s.path}</loc><lastmod>${s.lastmod}</lastmod></url>`).join("\n")}
</urlset>
`);
fs.writeFileSync(path.join(DIST, "sitemap-index.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>${SITE}/sitemap-0.xml</loc></sitemap></sitemapindex>
`);
fs.writeFileSync(path.join(DIST, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap-index.xml\n`);
fs.writeFileSync(path.join(DIST, "_headers"), `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: geolocation=(self), camera=(), microphone=()
/assets/*
  Cache-Control: public, max-age=31536000, immutable
/vendor/*
  Cache-Control: public, max-age=31536000, immutable
/data/*
  Cache-Control: public, max-age=3600
`);
fs.writeFileSync(path.join(DIST, "favicon.svg"), LOGGA.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" '));

const ord = sidor.map((s) => s.ord).sort((a, b) => a - b);
console.log(`Byggde ${sidor.length + 1} sidor till dist/ (ord per sida: minst ${ord[0]}, median ${ord[Math.floor(ord.length / 2)]}), ${kartor.size} kartfiler, ${regler.length} 301-regler i _redirects.`);
if (sammanslagna.length) console.log(`Sammanslagna (under ${GRANS} ord):\n  ` + sammanslagna.map((s) => `${s.path} (${s.ord})`).join("\n  "));
if (varningar.length) console.log("Varningar:\n  " + varningar.join("\n  "));
