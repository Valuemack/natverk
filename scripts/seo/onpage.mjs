// On-page-kontroll mot sajtens sökordskarta (SIDSTANDARD avsnitt 2 och 6.3). Körs mot en byggd sajt, från natverk-roten:
//
//   node scripts/seo/onpage.mjs <mapp> [--strikt] [--sidor fil] [--json ut.json] [--karta fil] [--min-tackning 0.5]
//        [--faq-brist]
//
// Läser sites/<mapp>/seo/sokordskarta.json (eller --karta fil). Schema:
//   { "sidor": { "/sökväg/": { "primart": { "ord", "volym", "visn90", "pos" }, "sekundara": [{ "ord" }], "fragor": [],
//                               "intention", "skyddad", "guldgruva", "kannibal": [] } } }
// Saknas kartan avslutas skriptet med ett meddelande och exitkod 0.
//
// Per sida i kartan (som finns i dist/):
//   titel   – primärt sökord (eller nära variant: böjning, ordföljd, utan åäö) finns; helst först (annars varning);
//             högst 65 tecken.
//   h1      – primärt sökord finns i H1 (en H1).
//   inledning – primärt sökord i första meningen i huvudinnehållet (första stycket med minst fem ord).
//   meta    – primärt sökord i meta description; längd 110–160 tecken.
//   rubriker – andel av sekundära sökord och frågor som täcks av någon H2/H3, minst --min-tackning (0,5).
//   schema  – JSON-LD finns, går att parsa, har en relevant @type (se TILLATNA). FAQPage rapporteras som varning
//             (skriptet kan inte se om den är ny eller fanns före förbudet); med --faq-brist blir den en brist.
// Skyddade sidor (skyddad: true) får inte ändras högst upp: brister i titel, H1, meta och första meningen rapporteras
// som info men underkänner aldrig sidan. Kannibalisering (kannibal-listan, eller samma primära sökord på flera sidor)
// rapporteras som varning.
// --sidor fil: en sökväg per rad, bara de bedöms. --strikt: exitkod 1 om någon bedömd sida har brister.
import fs from "node:fs";
import path from "node:path";
import { ROT, argument, distFor, htmlFiler, lasSida, lasUrval, nyckel, ord, meningar, forstaStycke } from "./_sida.mjs";

const { flagga, mapp, har } = argument(process.argv);
if (!mapp) { console.error("Ange sajtmapp, t.ex. node scripts/seo/onpage.mjs brevladorna [--strikt] [--sidor fil]"); process.exit(2); }
const kartfil = flagga("--karta", null) ?? path.join(ROT, "sites", mapp, "seo", "sokordskarta.json");
if (!fs.existsSync(kartfil)) {
  console.log(`${mapp}: ingen sökordskarta (${path.relative(ROT, kartfil)}). Inget att kontrollera – bygg kartan först.`);
  process.exit(0);
}
const strikt = har("--strikt");
const faqBrist = har("--faq-brist");
const jsonUt = flagga("--json", null);
const MIN_TACKNING = +flagga("--min-tackning", 0.5);
const urval = lasUrval(flagga("--sidor", null));
const dist = distFor(mapp);
const karta = JSON.parse(fs.readFileSync(kartfil, "utf8"));
const kartsidor = karta.sidor ?? karta;

export const TILLATNA = new Set(["Library", "PublicSwimmingPool", "Pharmacy", "MedicalClinic", "MedicalOrganization", "Dentist",
  "ParkingFacility", "Playground", "TouristAttraction", "Place", "LocalBusiness", "BreadcrumbList", "Dataset", "Article",
  "NewsArticle", "WebPage", "CollectionPage", "ItemList"]);

// ---- Sökordsmatchning ----------------------------------------------------------------------------------------
const norm = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const STOPP = new Set("i pa for och med till av en ett vid om hos fran den det de som ar the mig nara".split(" "));
const FRAGESTOPP = new Set("nar hur vad var vilka vilken vilket kan jag man ska far vem varfor much".split(" "));
const innehall = (kw, fraga) => norm(kw).split(" ").filter((t) => t && !STOPP.has(t) && !(fraga && FRAGESTOPP.has(t)));
const prefix = (a, b) => { let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; return i; };
/** Samma ord eller böjning/sammansättning: lika, eller gemensam början på minst 4 tecken som täcker nästan hela det kortare ordet. */
// Sammansättningar räknas också: "pollen" i "pollenprognos" eller "björkpollen" (kortare ordet minst 5 tecken).
function lika(t, k) {
  if (t === k) return true;
  const kort = Math.min(t.length, k.length);
  if (kort < 4) return false;
  const p = prefix(t, k);
  if (p >= 4 && p >= kort - 2 && Math.abs(t.length - k.length) <= 6) return true;
  if (kort < 5) return false;
  const [a, b] = t.length < k.length ? [t, k] : [k, t];
  return b.startsWith(a) || b.endsWith(a);
}
/** "exakt" | "variant" | null */
function traff(kw, text, { fraga = false } = {}) {
  if (!kw) return null;
  const nk = norm(kw), nt = ` ${norm(text)} `;
  if (nk && nt.includes(` ${nk} `)) return "exakt";
  const k = innehall(kw, fraga);
  if (!k.length) return null;
  const tt = nt.trim().split(" ");
  if (k.every((x) => tt.some((t) => lika(t, x)))) return "variant";
  // Särskrivet/hopskrivet: "al pollen" ↔ "alpollen", "gräs pollen" ↔ "gräspollen".
  const ihop = k.join("");
  if (k.length > 1 && ihop.length >= 6 && tt.some((t) => t.length >= ihop.length - 2 && lika(t, ihop))) return "variant";
  if (k.length === 1 && tt.some((t, i) => i + 1 < tt.length && lika(t + tt[i + 1], k[0]))) return "variant";
  return null;
}
/** Står sökordet först i titeln? Den första delen (före – : |) eller de första orden ska täcka det. */
function forst(kw, titel) {
  const k = innehall(kw);
  const del = titel.split(/\s[–—|:-]\s|:\s/)[0];
  const borjan = norm(titel).split(" ").slice(0, k.length + 1).join(" ");
  return !!traff(kw, borjan) || (norm(del).split(" ").length <= k.length + 3 && !!traff(kw, del));
}
const ordAv = (x) => (typeof x === "string" ? x : x?.ord ?? x?.fraga ?? x?.text ?? "");

// ---- JSON-LD -------------------------------------------------------------------------------------------------
function schema(raa) {
  const typer = new Set(), fel = [];
  let faq = false;
  const allaTyper = (o) => {
    if (Array.isArray(o)) return o.forEach(allaTyper);
    if (!o || typeof o !== "object") return;
    for (const t of [].concat(o["@type"] ?? [])) if (t === "FAQPage") faq = true;
    Object.values(o).forEach(allaTyper);
  };
  for (const r of raa) {
    let j;
    try { j = JSON.parse(r); } catch (e) { fel.push(`JSON-LD går inte att parsa (${e.message.slice(0, 60)})`); continue; }
    for (const o of [].concat(j)) {
      for (const t of [].concat(o?.["@type"] ?? [])) typer.add(t);
      for (const g of [].concat(o?.["@graph"] ?? [])) for (const t of [].concat(g?.["@type"] ?? [])) typer.add(t);
    }
    allaTyper(j);
  }
  return { typer: [...typer], fel, faq, relevant: [...typer].some((t) => TILLATNA.has(t)) };
}

// ---- Sidorna i bygget ----------------------------------------------------------------------------------------
const byggda = new Map();
for (const f of htmlFiler(dist)) { const u = nyckel((f.slice(dist.length).split(path.sep).join("/"))); byggda.set(u, f); }

const primarer = new Map();
for (const [u, d] of Object.entries(kartsidor)) {
  const p = norm(ordAv(d?.primart));
  if (p) { if (!primarer.has(p)) primarer.set(p, []); primarer.get(p).push(u); }
}

const resultat = [];
const saknas = [];
for (const [sokvag, d] of Object.entries(kartsidor).sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
  const k = nyckel(sokvag);
  if (urval && !urval.has(k)) continue;
  const fil = byggda.get(k);
  if (!fil) { saknas.push(sokvag); continue; }
  const s = lasSida(dist, fil);
  const p = ordAv(d.primart);
  const skyddad = !!d.skyddad;
  const brister = [], varningar = [], info = [];
  // Skyddade sidor: titel, H1, meta och svaret högst upp rörs inte – brister där blir info.
  const topp = (text) => (skyddad ? info.push(`skyddad, ändras inte: ${text}`) : brister.push(text));
  const titel = s.titel, h1 = s.h1[0] ?? "", meta = s.beskrivning ?? "";
  const forsta = forstaStycke(s.huvud, h1);
  const forstaMening = meningar(forsta)[0] ?? "";
  const m = { titel: traff(p, titel), h1: traff(p, h1), inledning: traff(p, forstaMening), meta: traff(p, meta) };
  if (!p) brister.push("kartan saknar primärt sökord");
  else {
    if (!m.titel) topp(`titeln saknar "${p}" – lägg det först, t.ex. "${p[0].toUpperCase() + p.slice(1)} – …"`);
    else if (!forst(p, titel)) (skyddad ? info : varningar).push(`"${p}" står inte först i titeln`);
    if (!h1) topp("H1 saknas");
    else if (!m.h1) topp(`H1 saknar "${p}" – H1 ska bära primärt sökord, nära titeln men inte identisk`);
    if (!m.inledning) topp(`första meningen saknar "${p}" – börja med svaret och sökordet ("${forstaMening.slice(0, 70)}${forstaMening.length > 70 ? "…" : ""}")`);
    if (!m.meta) topp(`meta description saknar "${p}"`);
  }
  if (s.h1.length > 1) varningar.push(`${s.h1.length} H1 på sidan`);
  if (titel.length > 65) topp(`titeln är ${titel.length} tecken – korta till högst 65`);
  if (!meta) topp("meta description saknas");
  else if (meta.length < 110 || meta.length > 160) topp(`meta description är ${meta.length} tecken – sikta på 110–160 med sidans egna siffror`);
  // Rubrikerna ska följa sekundära sökord och frågor.
  const rub = s.huvud.rubriker.filter((r) => r.niva === 2 || r.niva === 3).map((r) => r.text);
  const mal = [...(d.sekundara ?? []).map((x) => ({ ord: ordAv(x), fraga: false })), ...(d.fragor ?? []).map((x) => ({ ord: ordAv(x), fraga: true }))].filter((x) => x.ord);
  let tackning = null;
  if (mal.length) {
    // Böjningar av samma sökord ("brevlåda umeå", "brevlådor umeå") räknas som ett: en rubrik räcker för gruppen.
    const grupper = [];
    for (const x of mal) {
      const g = grupper.find((gr) => traff(x.ord, gr[0].ord) && traff(gr[0].ord, x.ord));
      g ? g.push(x) : grupper.push([x]);
    }
    const utan = grupper.filter((gr) => !gr.some((x) => rub.some((r) => traff(x.ord, r, { fraga: x.fraga })))).map((gr) => gr[0]);
    tackning = (grupper.length - utan.length) / grupper.length;
    if (tackning < MIN_TACKNING) brister.push(`H2/H3 täcker ${Math.round(tackning * 100)} % av sekundära sökord/frågor – lägg rubriker för: ${utan.slice(0, 5).map((x) => `"${x.ord}"`).join(", ")}`);
    else if (utan.length) varningar.push(`utan egen rubrik: ${utan.slice(0, 5).map((x) => `"${x.ord}"`).join(", ")}`);
  }
  const sc = schema(s.jsonld);
  if (!s.jsonld.length) brister.push("JSON-LD saknas – lägg till rätt typ (t.ex. Place/ItemList/BreadcrumbList) med uppgifter som syns på sidan");
  brister.push(...sc.fel);
  if (s.jsonld.length && !sc.fel.length && !sc.relevant) brister.push(`JSON-LD har ingen relevant @type (har ${sc.typer.join(", ") || "ingen"})`);
  if (sc.faq) (faqBrist ? brister : varningar).push("FAQPage i JSON-LD – ny FAQPage är förbjuden (ägarens regel); kontrollera att den inte har tillkommit");
  // Kannibalisering
  const andra = (primarer.get(norm(p)) ?? []).filter((u) => nyckel(u) !== k);
  if (andra.length) varningar.push(`samma primära sökord som ${andra.slice(0, 3).join(", ")} (kannibalisering)`);
  if (d.kannibal?.length) varningar.push(`kannibal enligt kartan: ${d.kannibal.slice(0, 3).map(ordAv).join(", ")}`);
  resultat.push({
    url: sokvag, primart: p, volym: d.primart?.volym ?? null, visn90: d.primart?.visn90 ?? null, pos: d.primart?.pos ?? null,
    skyddad, guldgruva: !!d.guldgruva, titel, h1, meta: meta.length, traffar: m, tackning: tackning == null ? null : Math.round(tackning * 100) / 100,
    schema: sc.typer, godkand: !brister.length, brister, varningar, info,
  });
}

// ---- Rapport ------------------------------------------------------------------------------------------------
const ok = resultat.filter((r) => r.godkand).length;
console.log(`\n${mapp}: ${resultat.length} sidor ur sökordskartan kontrolleras (${path.relative(ROT, kartfil)}).`);
if (saknas.length) console.log(`Obs: ${saknas.length} sökvägar i kartan finns inte i bygget: ${saknas.slice(0, 5).join(", ")}${saknas.length > 5 ? " …" : ""}`);
const kortTr = (x) => (x === "exakt" ? "E" : x === "variant" ? "v" : "–");
console.log("Kolumner: titel/H1/första meningen/meta (E = exakt, v = variant, – = saknas), rubriktäckning.\n");
for (const r of [...resultat].sort((a, b) => a.godkand - b.godkand || (b.visn90 ?? 0) - (a.visn90 ?? 0))) {
  const flaggor = [r.skyddad ? "skyddad" : "", r.guldgruva ? "guldgruva" : ""].filter(Boolean).join(", ");
  console.log(`${r.godkand ? "✔" : "✖"} ${r.url}  "${r.primart}"${r.visn90 != null ? ` (${r.visn90} visn/90 d${r.pos != null ? `, pos ${r.pos}` : ""})` : ""}${flaggor ? ` [${flaggor}]` : ""}`);
  console.log(`    ${kortTr(r.traffar.titel)} ${kortTr(r.traffar.h1)} ${kortTr(r.traffar.inledning)} ${kortTr(r.traffar.meta)}  rubriker ${r.tackning == null ? "–" : `${Math.round(r.tackning * 100)} %`}  schema ${r.schema.join(", ") || "–"}`);
  for (const b of r.brister) console.log(`    ✖ ${b}`);
  for (const v of r.varningar) console.log(`    · ${v}`);
  for (const i of r.info) console.log(`    i ${i}`);
}
console.log(`\nSammanfattning: ${ok} av ${resultat.length} godkända, ${resultat.length - ok} med brister.`);
if (jsonUt) fs.writeFileSync(jsonUt, JSON.stringify({ mapp, karta: path.relative(ROT, kartfil), resultat, saknas }, null, 1));
if (strikt && ok < resultat.length) { console.error(`On-page-spärren stoppar ${mapp}: ${resultat.length - ok} sidor med brister.`); process.exit(1); }
