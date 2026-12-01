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
const server = await createServer({
  ...gemensam,
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  appType: "custom",
  optimizeDeps: { noDiscovery: true, include: [] },
});
let sidor, kartor;
try {
  const mod = await server.ssrLoadModule("/src/brevsidor/generera/index.tsx");
  sidor = mod.generera();
  kartor = mod.KARTOR;
} finally {
  await server.close();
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
const om = omSida({ sidor, datum });
skriv("/om", sida({ ...om, css, js, lastmod: datum }));
fs.writeFileSync(path.join(DIST, "404.html"), sida({
  path: "/404", title: "Sidan finns inte – Brevlådorna", description: "Sidan finns inte.", css, js,
  html: `<h1>Sidan finns inte</h1><p class="mt-4">Adressen leder ingenstans. Börja på <a class="underline" href="/">startsidan</a> och välj din kommun, eller sök från din position under <a class="underline" href="/nara-mig">Nära mig</a>.</p>`,
}).replace('<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large">', ""));

// Kartpunkter per sida (samlas av components/KartaRuta.tsx under renderingen).
const KARTA = path.join(DIST, "data/karta");
fs.mkdirSync(KARTA, { recursive: true });
for (const [s, punkter] of kartor) fs.writeFileSync(path.join(KARTA, `${s.replace(/^\//, "").replace(/\//g, "__")}.json`), JSON.stringify(punkter));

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
console.log(`Byggde ${sidor.length + 1} sidor till dist/ (ord per sida: minst ${ord[0]}, median ${ord[Math.floor(ord.length / 2)]}), ${kartor.size} kartfiler.`);
if (varningar.length) console.log("Varningar:\n  " + varningar.join("\n  "));
