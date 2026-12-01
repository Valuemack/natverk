// Unikhetstest inom sajten: hur mycket av texten på en kommunsida som är samma mening som på en annan kommunsida
// av samma typ, när kommun-, läns- och ortnamn byts mot en platshållare. Läser de byggda sidorna i dist/.
//
//   node scripts/unikhet.mjs              tabell per sidtyp och de 10 sämsta sidorna
//   node scripts/unikhet.mjs --meningar   visar också de mest delade meningarna
//   node scripts/unikhet.mjs --sida /x    visar meningarna som /x delar med sitt värsta par
//
// Mått per sida: andelen av sidans meningar som också finns på den mest lika andra sidan av samma typ (värsta paret).
// Mål: ingen sida över 40 % mot sitt värsta par. Räknas inte: tabeller och listor med lådor och ombud
// (data-lista="platser"), och delar markerade data-mall="gemensam" (brödsmulor, metodruta, källor, länklistor).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { huvudinnehall, meningar, namnRegex } from "./text.mjs";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// BL_DIST: egen utmapp (t.ex. när flera bygger samtidigt). Standard: dist/.
const DIST = process.env.BL_DIST ? path.resolve(process.env.BL_DIST) : path.join(ROT, "dist");
const DATA = path.join(ROT, "src/content/brevsidor/data");
const GRANS = 0.4;
const args = process.argv.slice(2);

const kommuner = JSON.parse(fs.readFileSync(path.join(DATA, "kommuner.json"), "utf8"));
const lan = JSON.parse(fs.readFileSync(path.join(DATA, "lan.json"), "utf8"));
const typer = { brevlada: [], postombud: [], lan: [], "postombud-lan": [] };
const lagg = (typ, p, fil, namn) => {
  if (!fs.existsSync(fil)) return;
  const mangd = new Set(meningar(huvudinnehall(fil), namn));
  typer[typ].push({ path: p, lista: [...mangd], mangd });
};
for (const k of kommuner) {
  const namn = namnRegex(DATA, k);
  lagg("brevlada", `/${k.slug}`, path.join(DIST, `${k.slug}.html`), namn);
  lagg("postombud", `/postombud/${k.slug}`, path.join(DIST, "postombud", `${k.slug}.html`), namn);
}
const allaNamn = namnRegex(DATA);
for (const l of lan) {
  lagg("lan", `/lan/${l.slug}`, path.join(DIST, "lan", `${l.slug}.html`), allaNamn);
  lagg("postombud-lan", `/postombud/lan/${l.slug}`, path.join(DIST, "postombud/lan", `${l.slug}.html`), allaNamn);
}

const resultat = [];
const delade = new Map();
for (const [typ, sidor] of Object.entries(typer)) {
  const forekomst = new Map();
  for (const s of sidor) for (const t of s.mangd) forekomst.set(t, (forekomst.get(t) ?? 0) + 1);
  for (const s of sidor) {
    let varst = 0, varstMot = "";
    for (const o of sidor) {
      if (o === s) continue;
      let n = 0;
      for (const t of s.lista) if (o.mangd.has(t)) n++;
      const andel = s.lista.length ? n / s.lista.length : 0;
      if (andel > varst) { varst = andel; varstMot = o.path; }
    }
    const motAlla = s.lista.length ? s.lista.filter((t) => forekomst.get(t) > 1).length / s.lista.length : 0;
    resultat.push({ typ, path: s.path, meningar: s.lista.length, varstaPar: varst, varstaParMot: varstMot, motAlla });
  }
  for (const [t, n] of forekomst) if (n > 1) delade.set(`${typ}\t${t}`, n);
}

const pct = (x) => `${(x * 100).toFixed(1)} %`;
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
console.log("Typ            Sidor  Värsta par: min / median / max      Mot alla: min / median / max   Över 40 %");
for (const typ of Object.keys(typer)) {
  const r = resultat.filter((x) => x.typ === typ);
  if (!r.length) continue;
  const v = r.map((x) => x.varstaPar), a = r.map((x) => x.motAlla);
  console.log(`${typ.padEnd(14)} ${String(r.length).padStart(5)}  ${pct(Math.min(...v))} / ${pct(median(v))} / ${pct(Math.max(...v))}`.padEnd(58) +
    `   ${pct(Math.min(...a))} / ${pct(median(a))} / ${pct(Math.max(...a))}   ${r.filter((x) => x.varstaPar > GRANS).length}`);
}
console.log("\nDe 10 sämsta sidorna (värsta par):");
for (const x of [...resultat].sort((a, b) => b.varstaPar - a.varstaPar).slice(0, 10)) {
  console.log(`  ${pct(x.varstaPar).padStart(7)}  ${x.path.padEnd(34)} mot ${x.varstaParMot}  (${x.meningar} meningar)`);
}
const si = args.indexOf("--sida");
if (si >= 0) {
  const x = resultat.find((r) => r.path === args[si + 1]);
  const a = x && typer[x.typ].find((p) => p.path === x.path), b = x && typer[x.typ].find((p) => p.path === x.varstaParMot);
  if (a && b) { console.log(`\nDelade meningar mellan ${a.path} och ${b.path}:`); for (const t of a.lista) if (b.mangd.has(t)) console.log("  " + t); }
}
if (args.includes("--meningar")) {
  console.log("\nMest delade meningar:");
  for (const [k, n] of [...delade].sort((a, b) => b[1] - a[1]).slice(0, 60)) console.log(`  ${String(n).padStart(4)}  ${k}`);
}
const over = resultat.filter((x) => x.varstaPar > GRANS).length;
console.log(over ? `\n${over} sidor över ${pct(GRANS)}.` : `\nIngen sida över ${pct(GRANS)}.`);
process.exitCode = over ? 1 : 0;
