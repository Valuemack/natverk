// Sökordskarta per livesajt (SIDSTANDARD avsnitt 1, masterclass 7 steg 1 + 7B).
// Bygger sites/<mapp>/seo/sokordskarta.json (gitignorerad) och .hemligt/analys/sokordskarta-sammanfattning.md.
// Skriptet innehåller ingen data – allt läses från:
//   .hemligt/analys/<ascii-domän>.json   (Search Console 90 dagar: sidor, fragaSida)
//   ~/Downloads/Keyword Stats *.csv      (sökordsplaneraren, UTF-16LE, tabbar; filer med fel land hoppas över)
//   ../Sokordsplaneraren/sokord-10000-med-nisch.csv (nisch per sökord), ../sokordsdata-2026-11-19.csv
//   sites/brevladorna/seo/sokordsplaneraren-*.csv, sites/<mapp>/seo/sokord.md
//   sites/<mapp>/dist (sitemap, titel, H1)
// Saknas analysfil för en sajt hämtas 90 dagar fråga×sida via scripts/seo/gsc.mjs (cache i .hemligt/analys/).
// Användning: node scripts/seo/sokordskarta.mjs [mapp ...]
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync } from "node:fs";
import { tillampaRattelser, lasRattelser } from "./_rattelser.mjs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";

const ROT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const PROJ = join(ROT, "..");
const ANALYS = join(ROT, ".hemligt", "analys");
const DL = join(homedir(), "Downloads");
const IDAG = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);

// ---------- sajtkonfiguration (ämne, varumärken, standardintention) ----------
const GENERISKT = "(öppettider|företagscenter|kundservice|spåra|spåra paket|track|kundtjänst|logga in|login|app|appen|telefon|telefonnummer|nummer|kontakt|nära mig|online|se|\\.se|recept|jobb|lediga jobb|aktie|rabattkod|karta)";
const varum = (namn) => new RegExp(`^(${namn})( ${GENERISKT})*$`);
const SAJTER = [
  { mapp: "biblioteken", domän: "biblioteken.nu", ascii: "biblioteken.nu", nischer: ["bibliotek"], ämne: "bibliotek",
    topic: /bibliotek|bibblan|stadsbibl|låna (bok|böcker)|boklån|läsesal/, brand: varum("libris|bibblo|biblio|biblio app|bibliotek\.se"), hem: "plats", anlaggning: "oppettider" },
  { mapp: "simhallar", domän: "simhallar.se", ascii: "simhallar.se", nischer: ["simhall"], ämne: "simhall",
    topic: /simhall|badhus|badet|simbass|äventyrsbad|\S+badet\b|simskol|simning|badland|bassäng/, brand: /^$/, hem: "plats", anlaggning: "oppettider" },
  { mapp: "parkeringar", domän: "parkeringar.nu", ascii: "parkeringar.nu", nischer: ["parkering"], ämne: "parkering",
    topic: /parker|p-hus|p hus|p-plats|parkeringsskiva|p-skiva|garage/, brand: varum("easypark|parkster|aimo|aimo park|apcoa|apcoa flow|q-park|qpark|mobilpark|onepark|smspark|parkman|parkera"), hem: "pris", anlaggning: "pris" },
  { mapp: "jourapotek", domän: "jourapotek.se", ascii: "jourapotek.se", nischer: ["apotek"], ämne: "apotek",
    topic: /apotek/, brand: varum("apotekstjänst|apoteket|apotek hjärtat|hjärtat|kronans apotek|kronans|lloyds apotek|lloyds|apoteksgruppen|apotea|apohem|meds|doz apotek|apoteket ab"), hem: "oppettider", anlaggning: "oppettider" },
  { mapp: "vardcentralen", domän: "vårdcentralen.nu", ascii: "xn--vrdcentralen-tcb.nu", nischer: ["vårdcentral"], ämne: "vårdcentral",
    topic: /vårdcentral|vardcentral|husläkar|1177|närakut|jourcentral|hälsocentral|vårdcentrum|läkarmottagning|familjeläkar/, brand: varum("1177|1177 vårdguiden|kry|min doktor|mindoktor|doktor24|capio|praktikertjänst|doktor\\.se"), hem: "plats", anlaggning: "oppettider" },
  { mapp: "namnsdag", domän: "namnsdagaridag.se", ascii: "namnsdagaridag.se", nischer: ["namnsdag", "röda dagar"], ämne: "namnsdag",
    topic: /namnsdag|röda? dag|helgdag|klämdag/, brand: /^$/, hem: "svar", anlaggning: "svar", annan: "svar" },
  { mapp: "lekplatserna", domän: "lekplatserna.nu", ascii: "lekplatserna.nu", nischer: ["lekplats"], ämne: "lekplats",
    topic: /lekplats|lekpark|plaskdamm|äventyrslek/, brand: /^$/, hem: "plats", anlaggning: "plats" },
  { mapp: "pollenlaget", domän: "pollenläget.se", ascii: "xn--pollenlget-w5a.se", nischer: [], ämne: "pollen",
    topic: /pollen|allergi|hösnuva/, brand: /^$/, hem: "svar", anlaggning: "svar" },
  { mapp: "brevladorna", domän: "brevladorna.se", ascii: "brevladorna.se", nischer: ["brevlåda"], ämne: "brevlåda",
    topic: /brevlåd|postlåd|brevlad|postlad|postombud|paketombud|ombud|paketautomat|paketbox|tömning|när töms|när kommer posten|postutdelning|utdelningsdag/, utesluten: /porto|frimärk|skicka (brev|paket)|brev pris|vad kostar (ett )?brev/, brand: varum("postnord|budbee|instabox|dhl|schenker|db schenker|bring|earlybird|airmee|ups|citymail|best transport"), hem: "plats", anlaggning: "plats" },
  { mapp: "dagensgodanyheter", domän: "dagensgodanyheter.se", ascii: "dagensgodanyheter.se", nischer: [], ämne: "goda nyheter",
    topic: /goda nyhet|positiva nyhet|glada nyhet|bra nyhet|positiv nyhet/, brand: /^$/, hem: "svar", anlaggning: "svar", annan: "svar" },
  { mapp: "vinter", domän: "snödjupet.se", ascii: "xn--sndjupet-o4a.se", prefix: "https://xn--sndjupet-o4a.se/", nischer: [], ämne: "snödjup", ortH1: /^Snödjup /,
    topic: /snödjup|snöläge|snömängd|snörapport|snökarta|snö (idag|nu|i |till|jul|just)|första snön|kommer snön|vit jul|skidspår|elljusspår|längdspår|längdskidspår|skidback|skidort|snörekord/, brand: varum("smhi|yr|snörapporten"), hem: "svar", anlaggning: "svar" },
  { mapp: "laddstationer", domän: "laddstationerna.se", ascii: "laddstationerna.se", nischer: [], ämne: "laddstationer",
    topic: /laddstation|laddstolp|laddplats|laddkarta|snabbladd|supercharger|ionity|chademo|ladda elbil|laddning elbil|elbil ladd|laddtid|laddkostnad/, brand: varum("tesla|ionity|mer|recharge|clever|vattenfall incharge|incharge|plugsurfing|chargefinder"), hem: "plats", anlaggning: "plats" },
  { mapp: "tandlakare", domän: "tandläkarpriser.se", ascii: "xn--tandlkarpriser-9hb.se", prefix: "https://xn--tandlkarpriser-9hb.se/", nischer: [], ämne: "tandläkare priser",
    topic: /tandläk|tandvård|tandpris|referenspris|rotfyll|tandkrona|implantat|tandsten|visdomstand|bettskena|tandregler|tandprotes|tandställning/, brand: varum("folktandvården|tandpriskollen|praktikertjänst|smile|distriktstandvården|colosseum"), hem: "pris", anlaggning: "pris", annan: "pris" },
  { mapp: "friluft", domän: "vindskydden.se", ascii: "vindskydden.se", nischer: [], ämne: "vindskydd",
    topic: /vindskydd|eldningsförbud|grillplats|elda i (skogen|naturreservat)/, brand: /^$/, hem: "plats", anlaggning: "plats" },
  { mapp: "skyddsrum", domän: "närmasteskyddsrum.se", ascii: "xn--nrmasteskyddsrum-vnb.se", prefix: "https://xn--nrmasteskyddsrum-vnb.se/", nischer: [], ämne: "skyddsrum",
    topic: /skyddsrum|hesa fredrik|\bvma\b|flyglarm|viktigt meddelande till allmänheten/, brand: varum("mcf|msb|skyddsrumskarta mcf|skyddsrumskarta msb"), hem: "plats", anlaggning: "plats" },
];
const NEDLAGDA = ["apoteken.nu", "bensinstationer.nu", "loppisar.nu", "xn--frskolor-n4a.nu", "xn--badstrnder-v5a.se", "komvux.nu", "xn--rdadagar-n4a.nu", "dagensbensinpris.se"];
const STOPP = new Set("nära mig närmaste närmsta öppet öppna öppettider idag ikväll imorgon natt nu dygnet runt söndag lördag helg helgen jul julafton nyårsafton midsommar påsk karta pris priser gratis billig billigast bästa bäst inomhus utomhus barn för med i på och av till vid app online sverige stora stor liten små nya ny gamla adress telefon jobb parkering hus garage centrum city station kundtjänst logga recept ombud lås låsbar utan privat digital postnummer avgift".split(" "));
const skrap = (q) => (q.match(/[a-zåäöé]/g) || []).length < 3 || /^\+?\d[\d\s-]{5,}$/.test(q) || /\+46|\d{2,3}[\s-]\d{2,3}[\s-]\d{2}/.test(q);
const BORTSE = /^\/(404|sok|om|om-oss|om-sajten|kontakt|integritet|integritetspolicy|cookies|villkor|tillganglighet)(\/|$)/;

// ---------- hjälpfunktioner ----------
const fold = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
const nyckel = (s) => fold(s).split(" ").filter(Boolean).sort().join(" ");
const ren = (s) => s.toLowerCase().replace(/\s+/g, " ").trim();
const ord = (s) => ren(s).split(" ").filter(Boolean).length;
const runda = (x, d = 1) => (x == null ? null : Math.round(x * 10 ** d) / 10 ** d);
const las = (p) => readFileSync(p, "utf8");
const lasJson = (p) => (existsSync(p) ? JSON.parse(las(p)) : null);

function avkoda(html) {
  return html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;|&#160;/g, " ").replace(/\s+/g, " ").trim();
}

// ---------- volymer (senaste värdet per sökord vinner) ----------
function laddaVolymer() {
  const kallor = []; // {datum, namn, rader:[[ord, vol]]}
  const sd = join(PROJ, "sokordsdata-2026-11-19.csv");
  if (existsSync(sd)) {
    const rader = las(sd).split(/\r?\n/).slice(1).map((l) => l.split(";")).filter((r) => r[0] && r[1] !== "").map((r) => [r[0], +r[1]]);
    kallor.push({ datum: "2026-11-19", namn: "sokordsdata-2026-11-19.csv", rader });
  }
  for (const f of existsSync(DL) ? readdirSync(DL).filter((f) => /^Keyword Stats .*\.csv$/.test(f)) : []) {
    const buf = readFileSync(join(DL, f));
    const s = buf[0] === 0xff && buf[1] === 0xfe ? buf.toString("utf16le") : buf.toString("utf8");
    const L = s.replace(/^\uFEFF/, "").split(/\r?\n/);
    const hi = L.findIndex((l) => l.startsWith("Keyword\t"));
    if (hi < 0) continue;
    const h = L[hi].split("\t");
    const iK = h.indexOf("Keyword"), iV = h.indexOf("Avg. monthly searches"), iS = h.indexOf("Segmentation");
    const seg = L.slice(hi + 1).map((l) => l.split("\t")).filter((r) => !r[iK] && r[iS]).map((r) => r[iS]);
    if (seg.length && !seg.includes("Sverige")) { kallor.push({ datum: "x", namn: `${f} (hoppad: land ${seg.join("/")})`, rader: [] }); continue; }
    const rader = L.slice(hi + 1).map((l) => l.split("\t")).filter((r) => r[iK] && r[iV] !== "" && r[iV] != null && !isNaN(+r[iV])).map((r) => [r[iK], Math.round(+r[iV])]);
    const m = f.match(/(\d{4}-\d{2}-\d{2}) at (\d\d)_(\d\d)_(\d\d)/);
    kallor.push({ datum: m ? `${m[1]}T${m[2]}:${m[3]}:${m[4]}` : f, namn: f, rader });
  }
  const bd = join(ROT, "sites", "brevladorna", "seo");
  for (const f of existsSync(bd) ? readdirSync(bd).filter((f) => /^sokordsplaneraren-.*\.csv$/.test(f)) : []) {
    const L = las(join(bd, f)).split(/\r?\n/);
    const rader = L.slice(1).map((l) => l.match(/^([^,]+),(\d+)/)).filter(Boolean).map((m) => [m[1], +m[2]]);
    kallor.push({ datum: (f.match(/\d{4}-\d{2}-\d{2}/) || ["x"])[0], namn: `sites/brevladorna/seo/${f}`, rader });
  }
  kallor.sort((a, b) => (a.datum < b.datum ? -1 : 1));
  const vol = new Map(); // nyckel -> {ord, vol}
  for (const k of kallor) for (const [o, v] of k.rader) vol.set(nyckel(o), { ord: ren(o), vol: v });
  return { vol, kallor: kallor.map((k) => k.namn) };
}

function laddaNischer() {
  const m = new Map();
  const f = join(PROJ, "Sokordsplaneraren", "sokord-10000-med-nisch.csv");
  if (existsSync(f)) for (const l of las(f).split(/\r?\n/).slice(1)) { const [o, n] = l.split(";"); if (o && n) m.set(nyckel(o), n.trim()); }
  return m;
}

// ---------- sokord.md: volymer, sidrader och mallar ----------
const ORDKLASS = /^[a-zåäöéü0-9][a-zåäöéü0-9 .\-–]*$/;
function mdOrd(cell) {
  return cell.replace(/\([^)]*\)/g, "").replace(/\*\*|`|"|“|”|'/g, "").split(/[,;]/).map((x) => ren(x.replace(/\s+–\s+.*$/, "")))
    .filter((x) => x.length >= 3 && x.length <= 60 && ORDKLASS.test(x) && ord(x) <= 8 && !/^\d+( \d{3})*$/.test(x));
}
function lasSokordMd(mapp) {
  const f = join(ROT, "sites", mapp, "seo", "sokord.md");
  const ut = { volymer: [], sidor: new Map(), mallar: [] };
  if (!existsSync(f)) return ut;
  const t = las(f);
  for (const m of t.matchAll(/`?([a-zåäö][a-zåäö0-9 \-]{2,40}?)`?:? (\d{1,3}(?:[\u00a0 ]\d{3})+|\d{2,3}) ?(?:sök|\/mån)/g)) ut.volymer.push([m[1], +m[2].replace(/\D/g, "")]);
  for (const rad of t.split(/\r?\n/).filter((l) => l.startsWith("|") && !/^\|[\s|:-]+\|?$/.test(l))) {
    const celler = rad.split("|").slice(1, -1).map((c) => c.trim());
    const num = celler.findIndex((c) => /^\d{1,3}([\u00a0 ]\d{3})*$/.test(c));
    if (num > 0) { const o = mdOrd(celler[0]); if (o.length === 1) ut.volymer.push([o[0], +celler[num].replace(/\D/g, "")]); }
    const pi = celler.findIndex((c) => /^(`?\/[^\s`]*`?)(\s|$)|`\/[^`]*`/.test(c) || /^\/\S*$/.test(c));
    if (pi < 0) continue;
    const vagar = [...celler[pi].matchAll(/`?(\/[^\s`,]*)`?/g)].map((m) => m[1]).filter((v) => v.startsWith("/"));
    const sok = celler.filter((_, i) => i !== pi).flatMap((c) => c.replace(/\([^)]*\)/g, "").replace(/\*\*|`|"/g, "").split(/[,;]/).map((x) => ren(x)));
    for (const v of vagar) {
      if (/[<{]/.test(v)) {
        const re = new RegExp("^" + v.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/[<{][^>}]+[>}]/g, "[^/]+") + "$");
        const ordMall = sok.filter((x) => /[<{][^>}]+[>}]/.test(x) && x.length <= 60).map((x) => x.replace(/[<{][^>}]+[>}]/g, "{namn}"));
        if (ordMall.length) ut.mallar.push({ re, ord: [...new Set(ordMall)] });
      } else {
        const o = celler.filter((_, i) => i !== pi).flatMap(mdOrd);
        if (o.length) ut.sidor.set(v.endsWith("/") || v === "/" ? v : v + "/", [...new Set([...(ut.sidor.get(v) || []), ...o])]);
      }
    }
  }
  return ut;
}

// ---------- sidor från dist ----------
function sitemapVagar(mapp) {
  const d = join(ROT, "sites", mapp, "dist");
  if (!existsSync(d)) return [];
  const filer = readdirSync(d).filter((f) => /^sitemap.*\.xml$/.test(f) && !/index/.test(f));
  const v = new Set();
  for (const f of filer) for (const m of las(join(d, f)).matchAll(/<loc>([^<]+)<\/loc>/g)) {
    try { v.add(decodeURIComponent(new URL(m[1]).pathname)); } catch {}
  }
  v.add("/");
  return [...v].filter((p) => !BORTSE.test(p)).sort();
}
function sidHtml(mapp, vag) {
  const d = join(ROT, "sites", mapp, "dist");
  const kand = vag === "/" ? ["index.html"] : [join(vag, "index.html"), vag.replace(/\/$/, "") + ".html"];
  for (const k of kand) { const p = join(d, k); if (existsSync(p)) return las(p); }
  return "";
}
function titelH1(mapp, vag) {
  const h = sidHtml(mapp, vag);
  const t = (h.match(/<title>([^<]*)<\/title>/) || [])[1] || "";
  const h1 = (h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || "";
  return { titel: avkoda(t), h1: avkoda(h1) };
}
// sidans namn: den del av H1 som motsvarar sista sluggen (originalstavning), annars sluggen
function sidnamn(vag, h1) {
  const seg = vag.split("/").filter(Boolean).pop();
  if (!seg) return "";
  const slugText = fold(seg.replace(/-/g, " "));
  const fh = h1.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const i = fh.indexOf(slugText);
  if (i >= 0 && h1.length === fh.length) return ren(h1.slice(i, i + slugText.length));
  return slugText;
}

// ---------- intention ----------
function intentionFor(q) {
  const s = q.toLowerCase();
  if (/öppet|öppettid|stäng|öppnar|stänger/.test(s)) return "oppettider";
  if (/pris|kostar|kostnad|avgift|taxa|billig|gratis|referenspris/.test(s)) return "pris";
  if (/jämför|bäst|bästa|topplista|\bvs\b|skillnad/.test(s)) return "jamforelse";
  if (/^(hur|när|vad|vilk|vem|varför|var |är |kan |får |ska |finns|blir)/.test(s)) return "svar";
  if (/nära mig|närmaste|karta|i närheten|adress|vägbeskrivning|hitta/.test(s)) return "plats";
  if (/lista|antal|per kommun|alla /.test(s)) return "lista";
  return null;
}

// ---------- GSC ----------
async function gscData(cfg) {
  const fil = join(ANALYS, `${cfg.ascii}.json`);
  const j = lasJson(fil);
  if (j && (j.fragaSida?.length || !cfg.prefix)) return { sidor: j.sidor || [], fragaSida: j.fragaSida || [], kalla: `.hemligt/analys/${cfg.ascii}.json` };
  if (!cfg.prefix) return { sidor: [], fragaSida: [], kalla: null };
  const cache = join(ANALYS, `sokordskarta-gsc-${cfg.ascii}.json`);
  let c = lasJson(cache);
  if (!c || c.hamtad !== IDAG) {
    try {
      const { gsc } = await import("./gsc.mjs");
      const slut = new Date(Date.now() - 864e5).toISOString().slice(0, 10), start = new Date(Date.now() - 91 * 864e5).toISOString().slice(0, 10);
      const sv = `sites/${encodeURIComponent(cfg.prefix)}/searchAnalytics/query`;
      const fs = await gsc(sv, { startDate: start, endDate: slut, dimensions: ["query", "page"], rowLimit: 25000, dataState: "all" });
      const sd = await gsc(sv, { startDate: start, endDate: slut, dimensions: ["page"], rowLimit: 25000, dataState: "all" });
      c = { hamtad: IDAG, sidor: sd.rows || [], fragaSida: fs.rows || [] };
      mkdirSync(ANALYS, { recursive: true });
      writeFileSync(cache, JSON.stringify(c));
    } catch (e) { console.error(`GSC-hämtning misslyckades för ${cfg.domän}: ${e.message}`); c = { sidor: [], fragaSida: [] }; }
  }
  return { sidor: c.sidor, fragaSida: c.fragaSida, kalla: `Search Console API 90 dagar (${cfg.prefix})` };
}
function normVag(url, finns) {
  let p;
  try { p = decodeURIComponent(new URL(url).pathname); } catch { return null; }
  if (finns.has(p)) return p;
  if (finns.has(p + "/")) return p + "/";
  if (p.endsWith("/") && finns.has(p.slice(0, -1))) return p.slice(0, -1);
  return null;
}

// ---------- huvudbygget per sajt ----------
async function byggSajt(cfg, gem) {
  const { vol, nischer, ortSet, nedlagdaFragor } = gem;
  const vagar = sitemapVagar(cfg.mapp);
  const finns = new Set(vagar);
  const md = lasSokordMd(cfg.mapp);
  const mdVol = new Map(md.volymer.map(([o, v]) => [nyckel(o), { ord: ren(o), vol: v }]));
  const volFor = (k) => vol.get(k)?.vol ?? mdVol.get(k)?.vol ?? null;
  const g = await gscData(cfg);

  const sida = new Map();
  for (const v of vagar) {
    const { titel, h1 } = titelH1(cfg.mapp, v);
    const segs = v.split("/").filter(Boolean);
    const namn = sidnamn(v, h1);
    const arOrt = segs.length >= 1 && (ortSet.has(fold(segs[segs.length - 1].replace(/-/g, " "))) || (cfg.ortH1 && cfg.ortH1.test(h1)));
    sida.set(v, { vag: v, titel, h1, namn, namnTok: fold(namn).split(" ").filter(Boolean), djup: segs.length, arOrt,
      grupp: `${segs.length}|${arOrt ? "ort" : segs.length > 1 ? segs[0] : "-"}`, klick90: 0, visn90: 0 });
  }
  for (const r of g.sidor) { const v = normVag(r.keys[0], finns); if (v) { const s = sida.get(v); s.klick90 += r.clicks; s.visn90 += r.impressions; } }

  // fråga -> aggregat
  const F = new Map(); // nyckel -> {varianter: Map(ord->visn), sidor: Map(vag->{i,c,pw}), ext, md:Set(vag), relevant}
  const hamta = (k) => { if (!F.has(k)) F.set(k, { varianter: new Map(), sidor: new Map(), ext: 0, mdVag: null, gscUtanSida: 0 }); return F.get(k); };
  for (const r of g.fragaSida) {
    const q = ren(r.keys[0]), k = nyckel(q); if (!k || skrap(q) || (cfg.utesluten && cfg.utesluten.test(q))) continue;
    const f = hamta(k); f.varianter.set(q, (f.varianter.get(q) || 0) + r.impressions);
    const v = normVag(r.keys[1], finns);
    if (!v) { f.gscUtanSida += r.impressions; continue; }
    const s = f.sidor.get(v) || { i: 0, c: 0, pw: 0 };
    s.i += r.impressions; s.c += r.clicks; s.pw += r.position * r.impressions; f.sidor.set(v, s);
  }
  const relevant = (q, k) => !(cfg.utesluten && cfg.utesluten.test(q)) && (cfg.topic.test(q) || cfg.nischer.includes(nischer.get(k)));
  for (const [k, { ord: o }] of vol) if (relevant(o, k)) hamta(k).varianter.set(o, hamta(k).varianter.get(o) || 0);
  for (const [k, { ord: o }] of mdVol) if (relevant(o, k) || F.has(k)) hamta(k).varianter.set(o, hamta(k).varianter.get(o) || 0);
  for (const [v, lista] of md.sidor) if (finns.has(v)) for (const o0 of lista) {
    const o = cfg.topic.test(o0) || intentionFor(o0) === "svar" ? o0 : `${cfg.ämne} ${o0}`; const f = hamta(nyckel(o)); if (!f.varianter.has(o)) f.varianter.set(o, 0); f.mdVag ??= v; }
  for (const [k, n] of nedlagdaFragor) if (relevant(n.ord, k)) { const f = hamta(k); f.ext += n.i; if (!f.varianter.size) f.varianter.set(n.ord, 0); }

  // namnmatchning: längsta sidnamn som ingår i frågan
  const sidLista = [...sida.values()].filter((s) => s.namnTok.length);
  const traff = (qTok, nTok) => {
    for (let i = 0; i + nTok.length <= qTok.length; i++) {
      let ok = true;
      for (let j = 0; j < nTok.length; j++) { const a = qTok[i + j], b = nTok[j]; if (a !== b && a !== b + "s") { ok = false; break; } }
      if (ok) return true;
    }
    return false;
  };
  const namnSida = (q) => {
    const t = fold(q).split(" ");
    let bast = null;
    for (const s of sidLista) if (traff(t, s.namnTok) && (!bast || s.namnTok.length > bast.namnTok.length || (s.namnTok.length === bast.namnTok.length && s.visn90 > bast.visn90))) bast = s;
    return bast;
  };
  // okänd plats: frågan har ett ämnesord och exakt ett ord kvar som varken är ämnesord eller vanligt bestämningsord
  const okandPlats = (q) => {
    const t = ren(q).split(" "); if (t.length < 2 || t.length > 3 || !t.some((w) => cfg.topic.test(w))) return null;
    const rest = t.filter((w) => !cfg.topic.test(w) && !STOPP.has(w) && !/^\d+$/.test(w));
    return rest.length === 1 ? rest[0] : null;
  };
  const harOrt = (q) => { const t = fold(q).split(" "); return t.some((w) => ortSet.has(w)) ? t.find((w) => ortSet.has(w)) : null; };

  const visaOrd = (f) => {
    let bast = null, bv = -1;
    for (const [o, i] of f.varianter) { const v = (vol.get(nyckel(o))?.ord === o ? vol.get(nyckel(o)).vol : 0) * 1 + i * 2; if (v > bv) { bv = v; bast = o; } }
    return bast;
  };

  // ägare per fråga: GSC bäst position > sokord.md > namnmatchning > startsida (generiskt utan ort)
  for (const [k, f] of F) {
    f.ord = visaOrd(f); f.volym = volFor(k); f.brand = cfg.brand.test(f.ord) || [...f.varianter.keys()].some((o) => cfg.brand.test(o));
    f.visn = 0; f.klick = 0;
    for (const s of f.sidor.values()) { f.visn += s.i; f.klick += s.c; }
    // avsedd sida: sokord.md > namnmatchning > startsidan för generiska ord utan ort
    let avsedd = null, avseddKalla = "ingen";
    if (f.mdVag) { avsedd = f.mdVag; avseddKalla = "md"; }
    else { const s = namnSida(f.ord); if (s) { avsedd = s.vag; avseddKalla = "namn"; } else if (!harOrt(f.ord) && !okandPlats(f.ord)) { avsedd = "/"; avseddKalla = "generisk"; } }
    // GSC: bland sidor med betydande visningar (≥ 3 och ≥ 25 % av största) vinner bäst position;
    // den avsedda sidan behåller frågan om den är betydande och högst 3 platser sämre. Enstaka visningar avgör inte.
    const maxI = Math.max(0, ...[...f.sidor.values()].map((s) => s.i));
    // generiska ord (utan ort) kan bara ägas av startsidan eller en sida som inte är ort-/anläggningssida
    // huvudord = generiskt ord utan eget namn (t.ex. "lekplats", "parkering nära mig")
    const huvudord = avseddKalla === "generisk" && ren(f.ord).split(" ").every((w) => cfg.topic.test(w) || STOPP.has(w) || /^\d+$/.test(w) || cfg.topic.test(ren(f.ord)) && w.length <= 3);
    const tillaten = (v) => !huvudord || v === "/" || (!sida.get(v).arOrt && !ortSet.has(fold((v.split("/")[1] || "").replace(/-/g, " "))));
    const bet = [...f.sidor.entries()].filter(([v, s]) => tillaten(v) && s.i >= Math.max(3, 0.25 * maxI)).map(([v, s]) => ({ vag: v, pos: s.pw / s.i, i: s.i }))
      .sort((a, b) => a.pos - b.pos || b.i - a.i);
    if (huvudord && f.sidor.has("/") && f.sidor.get("/").i >= Math.max(3, 0.25 * maxI)) { f.agare = "/"; f.kalla = "gsc"; }
    else if (bet.length) {
      // avsedd sida behåller frågan om den har visningar och den bättre sidan ändå inte ligger på plats 1–20 (brus),
      // eller om den avsedda är högst 3 platser sämre
      const av = bet.find((x) => x.vag === avsedd);
      const avHar = avsedd && f.sidor.has(avsedd);
      f.agare = (av && av.pos <= bet[0].pos + 3) || (avHar && bet[0].pos > 20) || (avseddKalla === "namn" && bet[0].vag === "/") ? avsedd : bet[0].vag; f.kalla = "gsc";
    } else if (avsedd) { f.agare = avsedd; f.kalla = avseddKalla; }
    else if (f.sidor.size) { f.agare = [...f.sidor.entries()].sort((a, b) => b[1].i - a[1].i)[0][0]; f.kalla = "gsc"; }
    else { f.agare = null; f.kalla = "ingen"; }
    f.poang = (f.volym || 0) + f.visn + 0.5 * f.ext + f.gscUtanSida * 0.5;
  }
  const kand = (vag) => [...F.entries()].filter(([, f]) => f.agare === vag);
  const perSida = new Map();
  for (const [k, f] of F) if (f.agare) { if (!perSida.has(f.agare)) perSida.set(f.agare, []); perSida.get(f.agare).push([k, f]); }
  const posPa = (f, v) => { const s = f.sidor.get(v); return s ? runda(s.pw / s.i) : null; };

  // mallar ur data per sidgrupp ({namn} ersätter sidans namn)
  const mallar = new Map(); // grupp -> Map(mall -> {sidor:Set, poang})
  for (const [v, lista] of perSida) {
    const s = sida.get(v); if (!s || !s.namnTok.length) continue;
    for (const [, f] of lista) {
      if (f.brand || (f.kalla !== "gsc" && !f.volym)) continue;
      const fo = fold(f.ord), fn = s.namnTok.join(" ");
      const i = fo.indexOf(fn); if (i < 0) continue;
      const mall = (fo.slice(0, i) + "{namn}" + fo.slice(i + fn.length)).trim();
      if (mall === "{namn}" && !s.arOrt && s.djup < 2) continue;
      if (!mallar.has(s.grupp)) mallar.set(s.grupp, new Map());
      const m = mallar.get(s.grupp); if (!m.has(mall)) m.set(mall, { sidor: new Set(), poang: 0 });
      m.get(mall).sidor.add(v); m.get(mall).poang += f.poang;
    }
  }
  // återställ diakritiska tecken i mallen genom att ta ordet ur en verklig variant
  const mallLista = (grupp) => {
    const m = mallar.get(grupp); if (!m) return [];
    const antalSidor = [...sida.values()].filter((s) => s.grupp === grupp).length;
    return [...m.entries()].filter(([, x]) => x.sidor.size >= Math.max(3, Math.min(10, antalSidor * 0.02))).sort((a, b) => b[1].sidor.size - a[1].sidor.size || b[1].poang - a[1].poang).map(([t]) => t).slice(0, 8);
  };
  const diakrit = new Map();
  for (const f of F.values()) for (const w of ren(f.ord).split(" ")) diakrit.set(fold(w), diakrit.get(fold(w)) || w);
  const fyll = (mall, namn) => mall.split(" ").map((w) => (w === "{namn}" ? namn : diakrit.get(w) || w)).join(" ").replace("{namn}", namn);

  // ---------- sidkartan ----------
  const ut = {};
  const anvant = new Set(); // nycklar som används som primärt/sekundärt/fråga
  const guldLista = [];
  for (const s of sida.values()) {
    // sidor med namn (ort, län, anläggning): frågor av formen "<ämne> <namn>" (bara ämnesord, namnet och småord)
    // väger tre gånger tyngre som primärt; frågor med ämnesord går före frågor utan
    const namnSet = new Set(s.namnTok);
    const hub = (f) => s.namnTok.length > 0 && fold(f.ord).split(" ").every((w) => namnSet.has(w) || namnSet.has(w.replace(/s$/, "")) || cfg.topic.test(w) || ["i", "pa", "oppettider", "lan", "kommun"].includes(w));
    const vikt = (f) => f.poang * (hub(f) ? 3 : 1);
    const amnad = (f) => (cfg.topic.test(f.ord) || (s.namnTok.length && traff(fold(f.ord).split(" "), s.namnTok)) ? 1 : 0);
    const lista = (perSida.get(s.vag) || []).filter(([, f]) => !f.brand && !fold(f.ord).split(" ").every((w) => ortSet.has(w))).sort((a, b) => amnad(b[1]) - amnad(a[1]) || vikt(b[1]) - vikt(a[1]) || ord(a[1].ord) - ord(b[1].ord) || a[1].ord.length - b[1].ord.length);
    const harlett = lista.length === 0;
    let prim, primKey = null;
    const sek = [], fragor = [];
    if (!harlett) {
      const [k, f] = lista[0]; primKey = k;
      prim = { ord: f.ord, volym: f.volym, visn90: f.sidor.get(s.vag)?.i || 0, klick90: f.sidor.get(s.vag)?.c || 0, pos: posPa(f, s.vag) };
      for (const [k2, f2] of lista.slice(1)) {
        if (sek.length < 10) sek.push({ ord: f2.ord, volym: f2.volym, visn90: f2.sidor.get(s.vag)?.i || 0, pos: posPa(f2, s.vag) });
        if (ord(f2.ord) >= 4 && (f2.visn > 0 || f2.volym > 0) && fragor.length < 15) fragor.push(f2.ord);
        if (sek.length >= 10 && fragor.length >= 15) break;
      }
      anvant.add(k);
      for (const [k2] of lista.slice(1, 11)) anvant.add(k2);
      for (const [k2, f2] of lista) if (fragor.includes(f2.ord)) anvant.add(k2);
    }
    // mallar: från sokord.md (sidtyp) och från data (sidgrupp)
    const mdMallar = md.mallar.filter((m) => m.re.test(s.vag)).flatMap((m) => m.ord);
    const dataMallar = s.namnTok.length && (s.arOrt || s.djup >= 2) ? mallLista(s.grupp) : [];
    const harledda = [...new Set([...mdMallar, ...dataMallar].map((t) => fyll(t, s.namn)))].filter((o) => !sek.some((x) => x.ord === o) && o !== prim?.ord);
    if (harlett) {
      const fallback = s.vag === "/" ? cfg.ämne : s.arOrt ? `${cfg.ämne} ${s.namn}` : ren((s.h1 || s.titel || s.namn).split(/ [–|:-] |: /)[0]);
      const o = harledda[0] || fallback;
      const k = nyckel(o), f = F.get(k);
      prim = { ord: o, volym: volFor(k), visn90: f?.sidor.get(s.vag)?.i || 0, klick90: 0, pos: f ? posPa(f, s.vag) : null, harlett: true };
      primKey = k;
    }
    // fyll upp till minst 3 sekundära: först mallar ur data/sokord.md, sedan ämne + namn (markerade som härledda)
    const suffix = { oppettider: "öppettider", pris: "pris", plats: "karta" }[s.djup >= 2 ? cfg.anlaggning : cfg.hem];
    const harAmne = cfg.topic.test(s.namn) || fold(s.namn).includes(fold(cfg.ämne));
    const reserv = !s.namnTok.length || s.vag === "/" ? []
      : harAmne ? [s.namn, suffix && `${s.namn} ${suffix}`, s.djup >= 2 && sida.get(`/${s.vag.split("/")[1]}/`)?.namn && `${s.namn} ${sida.get(`/${s.vag.split("/")[1]}/`).namn}`, `${s.namn} adress`].filter(Boolean)
      : [`${cfg.ämne} ${s.namn}`, `${cfg.ämne} i ${s.namn}`, suffix && `${cfg.ämne} ${s.namn} ${suffix}`].filter(Boolean);
    for (const o of [...harledda, ...reserv].filter((o) => o !== prim.ord)) {
      if (sek.length >= 3) break;
      if (sek.some((x) => nyckel(x.ord) === nyckel(o))) continue;
      sek.push({ ord: o, volym: volFor(nyckel(o)), visn90: 0, pos: null, harlett: true });
    }
    // kannibalisering: andra sidor med visningar på samma primära fråga
    const fp = F.get(primKey);
    const kannibal = fp ? [...fp.sidor.entries()].filter(([v, x]) => v !== s.vag && x.i >= 2).sort((a, b) => b[1].i - a[1].i).map(([v]) => v).slice(0, 20) : [];
    // skyddad: klick 90 dagar eller plats 1–5 på någon fråga med visningar
    let topp5 = false;
    for (const f of F.values()) { const x = f.sidor.get(s.vag); if (x && x.i > 0 && x.pw / x.i <= 5) { topp5 = true; break; } }
    const skyddad = s.klick90 > 0 || topp5;
    // guldgruva
    let guld = false;
    for (const [, f] of perSida.get(s.vag) || []) {
      const x = f.sidor.get(s.vag); if (!x || f.brand) continue;
      const pos = x.pw / x.i;
      if (((f.volym || 0) >= 1000 || x.i >= 300) && pos >= 4 && pos <= 20) { guld = true; guldLista.push({ ord: f.ord, volym: f.volym, visn90: x.i, pos: runda(pos), sida: s.vag }); }
    }
    const intention = intentionFor(prim.ord) || (s.vag === "/" ? cfg.hem : s.arOrt && s.djup === 1 ? "lista" : s.djup >= 2 && s.namnTok.length ? cfg.anlaggning : cfg.annan || "guide");
    ut[s.vag] = { primart: prim, sekundara: sek, fragor, intention, skyddad, guldgruva: guld, kannibal };
  }

  // samma primära sökord får inte ges två sidor: bästa sidan (data före härlett, fler visningar, bättre position,
  // ortsida före län/anläggning) behåller det; de andra tar sitt bästa lediga sekundära eller får "län"/H1-variant
  const primTill = new Map();
  for (const [v, x] of Object.entries(ut)) { const k = nyckel(x.primart.ord); if (!primTill.has(k)) primTill.set(k, []); primTill.get(k).push(v); }
  const rang = (v) => { const x = ut[v], s = sida.get(v); return [x.primart.harlett ? 1 : 0, -x.primart.visn90, x.primart.pos ?? 999, s.arOrt && s.djup === 1 ? 0 : 1, s.djup]; };
  const jmf = (a, b) => { const ra = rang(a), rb = rang(b); for (let i = 0; i < ra.length; i++) if (ra[i] !== rb[i]) return ra[i] - rb[i]; return 0; };
  for (const [k, lista] of primTill) {
    if (lista.length < 2) continue;
    lista.sort(jmf);
    for (const v of lista.slice(1)) {
      const x = ut[v], s = sida.get(v);
      const ledig = x.sekundara.findIndex((y) => !primTill.has(nyckel(y.ord)));
      let ny;
      if (ledig >= 0 && !x.sekundara[ledig].harlett) { ny = x.sekundara.splice(ledig, 1)[0]; ny = { ord: ny.ord, volym: ny.volym, visn90: ny.visn90, klick90: F.get(nyckel(ny.ord))?.sidor.get(v)?.c || 0, pos: ny.pos }; }
      else {
        const lan = /^\/lan\//.test(v) || /län/i.test(s.h1);
        let o = lan ? `${x.primart.ord} län` : ren((s.h1 || s.titel).split(/ [–|:-] |: /)[0]);
        if (primTill.has(nyckel(o))) o = `${x.primart.ord} ${fold(v.split("/").filter(Boolean).join(" "))}`;
        ny = { ord: o, volym: volFor(nyckel(o)), visn90: F.get(nyckel(o))?.sidor.get(v)?.i || 0, klick90: 0, pos: F.get(nyckel(o)) ? posPa(F.get(nyckel(o)), v) : null, harlett: true };
      }
      x.primart = ny;
      const fn = F.get(nyckel(ny.ord));
      x.kannibal = fn ? [...fn.sidor.entries()].filter(([w, y]) => w !== v && y.i >= 2).sort((a, b) => b[1].i - a[1].i).map(([w]) => w).slice(0, 20) : [];
      primTill.set(nyckel(ny.ord), [v]);
    }
  }

  // ---------- luckor ----------
  const luckor = [];
  for (const [k, f] of F) {
    if (anvant.has(k) || f.brand) continue;
    const totVisn = f.visn + f.ext + f.gscUtanSida;
    if (!((f.volym || 0) >= 50 || totVisn >= 30)) continue;
    // bästa sida: den som redan får flest visningar på frågan, annars ägaren
    let basta = f.sidor.size ? [...f.sidor.entries()].sort((a, b) => b[1].i - a[1].i)[0][0] : f.agare, forslag;
    if (basta) forslag = `avsnitt på ${basta}`;
    else {
      const ort = harOrt(f.ord) || okandPlats(f.ord);
      const slug = fold(ort || f.ord).replace(/ /g, "-");
      forslag = `ny sida /${slug}/`;
    }
    luckor.push({ ord: f.ord, volym: f.volym, visn90: totVisn, basta_sida: basta || null, forslag, _p: f.poang });
  }
  luckor.sort((a, b) => b._p - a._p);
  const luckorUt = luckor.slice(0, 200).map(({ _p, ...r }) => r);
  guldLista.sort((a, b) => (b.volym || 0) + b.visn90 - ((a.volym || 0) + a.visn90));

  const kallor = [g.kalla, ...gem.volKallor.filter((x) => !/hoppad/.test(x)), existsSync(join(ROT, "sites", cfg.mapp, "seo", "sokord.md")) ? `sites/${cfg.mapp}/seo/sokord.md` : null,
    "Sokordsplaneraren/sokord-10000-med-nisch.csv (nisch)", `sites/${cfg.mapp}/dist (sitemap, titel, H1)`, "nedlagda sajters GSC-frågor (" + NEDLAGDA.join(", ") + ") där ämnet passar"].filter(Boolean);
  // GSC-närvaro per nyckel för konfliktanalys
  const narvaro = new Map();
  for (const [k, f] of F) if (f.visn + f.gscUtanSida >= 20) narvaro.set(k, { ord: f.ord, visn: f.visn + f.gscUtanSida });
  for (const [v, x] of Object.entries(ut)) if (!x.primart.harlett) narvaro.set(nyckel(x.primart.ord), { ord: x.primart.ord, visn: narvaro.get(nyckel(x.primart.ord))?.visn || 0, primar: v });
  return { karta: { sajt: cfg.domän, mapp: cfg.mapp, genererad: IDAG, kallor, sidor: ut, luckor: luckorUt, konflikt_mellan_sajter: [] }, guldLista, narvaro };
}

// ---------- körning ----------
const valda = process.argv.slice(2);
const { vol, kallor: volKallor } = laddaVolymer();
const nischer = laddaNischer();
// orter: slugg på nivå 1 som finns på minst tre av nätverkets sajter
const sluggRakning = new Map();
for (const m of readdirSync(join(ROT, "sites"))) {
  const set = new Set(sitemapVagar(m).map((p) => p.split("/").filter(Boolean)).filter((s) => s.length === 1).map((s) => fold(s[0].replace(/-/g, " "))));
  for (const s of set) sluggRakning.set(s, (sluggRakning.get(s) || 0) + 1);
}
const ortSet = new Set([...sluggRakning].filter(([, n]) => n >= 3).map(([s]) => s));
const nedlagdaFragor = new Map();
for (const a of NEDLAGDA) {
  const j = lasJson(join(ANALYS, `${a}.json`)); if (!j) continue;
  for (const r of j.fragaSida || []) { const k = nyckel(r.keys[0]); const n = nedlagdaFragor.get(k) || { ord: ren(r.keys[0]), i: 0 }; n.i += r.impressions; nedlagdaFragor.set(k, n); }
}
const gem = { vol, nischer, ortSet, nedlagdaFragor, volKallor };
const resultat = [];
for (const cfg of SAJTER.filter((c) => !valda.length || valda.includes(c.mapp))) {
  const r = await byggSajt(cfg, gem);
  resultat.push({ cfg, ...r });
  console.log(`${cfg.domän}: ${Object.keys(r.karta.sidor).length} sidor, ${r.guldLista.length} guldgruvefrågor, ${r.karta.luckor.length} luckor`);
}
// konflikter mellan sajter: samma fråga med visningar (≥20) eller som primärt sökord på två sajter
const global = new Map();
for (const r of resultat) for (const [k, n] of r.narvaro) { if (!global.has(k)) global.set(k, { ord: n.ord, sajter: new Map() }); global.get(k).sajter.set(r.cfg.domän, n); }
const konflikter = [...global.values()].filter((g) => g.sajter.size >= 2).map((g) => ({ ord: g.ord, sajter: [...g.sajter.keys()], _v: [...g.sajter.values()].reduce((a, n) => a + n.visn, 0), detalj: g.sajter }))
  .sort((a, b) => b._v - a._v);
for (const r of resultat) {
  r.karta.konflikt_mellan_sajter = konflikter.filter((k) => k.sajter.includes(r.cfg.domän)).map(({ ord, sajter }) => ({ ord, sajter }));
  const dir = join(ROT, "sites", r.cfg.mapp, "seo"); mkdirSync(dir, { recursive: true });
  // Manuella rättelser (sites/<mapp>/seo/sokordskarta-rattelser.json) läggs på efter varje körning, se _rattelser.mjs.
  tillampaRattelser(r.karta, lasRattelser(ROT, r.cfg.mapp));
  writeFileSync(join(dir, "sokordskarta.json"), JSON.stringify(r.karta, null, 1));
}

// ---------- sammanfattning ----------
const tal = (x) => (x == null ? "–" : Number(x).toLocaleString("sv-SE"));
let md = `# Sökordskarta – sammanfattning (${IDAG})\n\nGenererad av \`scripts/seo/sokordskarta.mjs\`. Kartorna ligger i \`sites/<mapp>/seo/sokordskarta.json\` (gitignorerade).\n`;
md += `Volym = sökordsplanerarens snitt/mån (senaste fil vinner). Visn/pos = Search Console 90 dagar för sidan. Guldgruva = (volym ≥ 1 000 eller visn ≥ 300) och pos 4–20.\n`;
md += `Hoppade volymfiler (fel land): ${volKallor.filter((x) => /hoppad/.test(x)).join("; ") || "inga"}.\n\n`;
md += `| Sajt | Sidor | Härledda primära | Guldgruvesidor | Skyddade | Kannibal | Luckor |\n|---|---:|---:|---:|---:|---:|---:|\n`;
for (const r of resultat) {
  const s = Object.values(r.karta.sidor);
  md += `| ${r.cfg.domän} | ${s.length} | ${s.filter((x) => x.primart.harlett).length} | ${s.filter((x) => x.guldgruva).length} | ${s.filter((x) => x.skyddad).length} | ${s.filter((x) => x.kannibal.length).length} | ${r.karta.luckor.length} |\n`;
}
for (const r of resultat) {
  const s = Object.entries(r.karta.sidor);
  md += `\n## ${r.cfg.domän}\n\n${s.length} sidor, ${s.filter(([, x]) => x.guldgruva).length} guldgruvesidor (${r.guldLista.length} frågor).\n\n`;
  md += `### Topp 15 guldgruvor\n`;
  if (r.guldLista.length) { md += `| Ord | Volym | Visn 90 | Pos | Sida |\n|---|---:|---:|---:|---|\n`; for (const x of r.guldLista.slice(0, 15)) md += `| ${x.ord} | ${tal(x.volym)} | ${tal(x.visn90)} | ${x.pos} | ${x.sida} |\n`; }
  else md += `Inga (för lite Search Console-data).\n`;
  md += `\n### Topp 10 luckor\n`;
  if (r.karta.luckor.length) { md += `| Ord | Volym | Visn 90 | Förslag |\n|---|---:|---:|---|\n`; for (const x of r.karta.luckor.slice(0, 10)) md += `| ${x.ord} | ${tal(x.volym)} | ${tal(x.visn90)} | ${x.forslag} |\n`; }
  else md += `Inga.\n`;
  const kan = s.filter(([, x]) => x.kannibal.length).sort((a, b) => b[1].primart.visn90 - a[1].primart.visn90);
  md += `\n### Kannibalisering (${kan.length} sidor)\n`;
  for (const [v, x] of kan.slice(0, 15)) md += `- ${v} – "${x.primart.ord}" (visn ${tal(x.primart.visn90)}, pos ${x.primart.pos ?? "–"}) – även: ${x.kannibal.slice(0, 4).join(", ")}${x.kannibal.length > 4 ? ` (+${x.kannibal.length - 4})` : ""}\n`;
  if (kan.length > 15) md += `- … och ${kan.length - 15} till (se JSON)\n`;
}
md += `\n## Konflikter mellan sajter (${konflikter.length})\n\nSamma fråga med ≥ 20 visningar eller som primärt sökord på två egna sajter.\n\n`;
for (const k of konflikter.slice(0, 40)) md += `- "${k.ord}": ${[...k.detalj.entries()].map(([d, n]) => `${d} (${n.visn} visn${n.primar ? `, primärt på ${n.primar}` : ""})`).join(" · ")}\n`;
if (konflikter.length > 40) md += `- … och ${konflikter.length - 40} till (se respektive JSON)\n`;
if (!valda.length) writeFileSync(join(ANALYS, "sokordskarta-sammanfattning.md"), md);
console.log(`Konflikter mellan sajter: ${konflikter.length}`);
