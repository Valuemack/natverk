// Väljer kontrollsidor till våg 1 och skriver sites/biblioteken/seo-test.json.
// Kontroll = samma sidtyp (enhet/kommun), närmast i visningar (Search Console, 28 dagar), ingen fördjupning,
// ingen rättad grunddata, inte i en kommun som har en testsida och inte del av ett kannibaliseringspar.
//   node sites/biblioteken/scripts/seo/valj-kontroller.mjs <gsc.json från hamta-gsc.mjs>
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const sajtRot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const BAS = "https://biblioteken.nu";
const g = JSON.parse(readFileSync(process.argv[2], "utf8"));
const test = readdirSync(resolve(sajtRot, "src/data/fordjupning")).filter((f) => f.endsWith(".json"))
  .map((f) => "/" + f.replace(/\.json$/, "").split("--").join("/") + "/");
const typ = (u) => (u.split("/").filter(Boolean).length === 1 ? "kommun" : "enhet");
const kommunAv = (u) => u.split("/").filter(Boolean)[0];

// Enheter med rättad grunddata och deras kommuner.
const rattelser = JSON.parse(readFileSync(resolve(sajtRot, "src/data/rattelser.json"), "utf8"));
const bib = JSON.parse(readFileSync(resolve(sajtRot, "data/bibliotek.json"), "utf8"));
const rattadeKommuner = new Set(bib.filter((e) => rattelser[e.id]).map((e) => e.extra?.kommunkod));
const kodPerSlug = new Map();
const dist = resolve(sajtRot, "dist");
// Kommunslug -> kommunkod via kommuner.json
for (const k of JSON.parse(readFileSync(resolve(sajtRot, "data/kommuner.json"), "utf8"))) {
  const slug = k.namn.toLowerCase().replace(/å|ä/g, "a").replace(/ö/g, "o").replace(/é/g, "e").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  kodPerSlug.set(slug, k.kommunkod);
}
const kannibal = new Set(["/kavlinge/", "/ljungby/ljungby-kommunbibliotek/", "/nacka/", "/upplands-vasby/", "/simrishamn/simrishamns-bibliotek/", "/ornskoldsvik/"]);
const testKommuner = new Set(test.map(kommunAv));
const visn = new Map(g.page.map((p) => [p.keys[0].replace(BAS, ""), p.impressions]));

const kandidater = [...visn.entries()]
  .filter(([u]) => u !== "/" && !/^\/(lan|guider|om|stadsbibliotek|integritet|datakallor)\b/.test(u) && !u.includes("#"))
  .filter(([u]) => !test.includes(u) && !kannibal.has(u) && !testKommuner.has(kommunAv(u)))
  .filter(([u]) => !rattadeKommuner.has(kodPerSlug.get(kommunAv(u))))
  .map(([u, v]) => ({ u, v, t: typ(u) }));

const anvanda = new Set();
const par = [];
for (const u of [...test].sort((a, b) => (visn.get(b) ?? 0) - (visn.get(a) ?? 0))) {
  const v = visn.get(u) ?? 0;
  const valda = kandidater.filter((c) => c.t === typ(u) && !anvanda.has(c.u))
    .sort((a, b) => Math.abs(a.v - v) - Math.abs(b.v - v)).slice(0, 2);
  valda.forEach((c) => anvanda.add(c.u));
  par.push({ test: u, visningar: v, kontroll: valda.map((c) => `${c.u} (${c.v})`) });
}
const ut = [{
  namn: "biblioteken-v1",
  sajt: "sc-domain:biblioteken.nu",
  publicerad: null,
  test: test.map((u) => BAS + u),
  kontroll: [...anvanda].map((u) => BAS + u),
}];
writeFileSync(resolve(sajtRot, "seo-test.json"), JSON.stringify(ut, null, 2) + "\n");
for (const p of par) console.log(`${String(p.visningar).padStart(5)} ${p.test} -> ${p.kontroll.join(", ")}`);
console.log(`test ${ut[0].test.length}, kontroll ${ut[0].kontroll.length}`);
