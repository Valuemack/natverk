// Olikhetsbetyg per sida (ägarens krav 2026-12-08: varje kommun- och ombudssida granskas och får ett betyg i hur olik den
// är andra sidor av samma typ, så att ingen sida riskerar att räknas som mallsida eller massproducerad).
// Läser de byggda sidorna i BL_DIST (eller dist/). Bygg med BL_ANALYS=1 för att få med sidor som annars slås ihop.
//
//   node scripts/betyg.mjs                 sammanfattning per typ och betygsfördelning
//   node scripts/betyg.mjs --csv fil.csv   alla sidor med mått och betyg
//
// Mått (samma meningsdelning som scripts/unikhet.mjs; tabeller och listor med platser räknas inte som text):
//   varstaPar  andel av sidans meningar som finns på den mest lika andra sidan av samma typ
//   motAlla    andel av sidans meningar som finns på minst en annan sida av samma typ
//   mall       andel av sidans meningar som finns på minst hälften av sidorna av samma typ (ren malltext)
//   skelett    samma som mall, men med alla tal utbytta mot # (fångar meningar där bara siffrorna skiljer)
//   egna       antal meningar som bara finns på den här sidan
//   ord        ord i <main>, räknat som bygget räknar
// Betyg: A = klart unik, B = godkänd, C = gränsfall (förbättra före publicering), F = publiceras inte.
//   A: varstaPar <= 25 %, mall <= 15 %, skelett <= 40 %, egna >= 25, ord >= 1500
//   B: varstaPar <= 33 %, mall <= 25 %, skelett <= 55 %, egna >= 15, ord >= 1500
//   C: varstaPar <= 40 %, mall <= 35 %, ord >= 1500
//   F: allt annat
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { huvudinnehall, meningar, namnRegex } from "./text.mjs";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = process.env.BL_DIST ? path.resolve(process.env.BL_DIST) : path.join(ROT, "dist");
const DATA = path.join(ROT, "src/content/brevsidor/data");
const args = process.argv.slice(2);

const avkoda = (s) => s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&[a-z#0-9]+;/gi, " ");
const ordI = (html) => {
  const m = html.match(/<main[\s\S]*?<\/main>/i);
  const t = avkoda((m ? m[0] : html).replace(/<(script|style|nav|svg|noscript|template)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " "));
  return t.split(/\s+/).filter((w) => /[a-zåäöé0-9]/i.test(w)).length;
};

const kommuner = JSON.parse(fs.readFileSync(path.join(DATA, "kommuner.json"), "utf8"));
const typer = { brevlada: [], postombud: [] };
for (const k of kommuner) {
  const namn = namnRegex(DATA, k);
  for (const [typ, fil, p] of [["brevlada", path.join(DIST, `${k.slug}.html`), `/${k.slug}`], ["postombud", path.join(DIST, "postombud", `${k.slug}.html`), `/postombud/${k.slug}`]]) {
    if (!fs.existsSync(fil)) continue;
    const html = fs.readFileSync(fil, "utf8");
    const lista = [...new Set(meningar(huvudinnehall(fil), namn))];
    const skelett = [...new Set(lista.filter((t) => t.split(/\s+/).length >= 6).map((t) => t.replace(/\d[\d\s,.:]*/g, "#")))]; // bara löptext, inte rubriker och etiketter
    typer[typ].push({ path: p, lista, mangd: new Set(lista), skelett, ord: ordI(html) });
  }
}

const rader = [];
for (const [typ, sidor] of Object.entries(typer)) {
  const forekomst = new Map();
  for (const s of sidor) for (const t of s.mangd) forekomst.set(t, (forekomst.get(t) ?? 0) + 1);
  const skForekomst = new Map();
  for (const s of sidor) for (const t of s.skelett) skForekomst.set(t, (skForekomst.get(t) ?? 0) + 1);
  const halva = Math.max(2, Math.ceil(sidor.length / 2));
  for (const s of sidor) {
    let varst = 0, mot = "";
    for (const o of sidor) {
      if (o === s) continue;
      let n = 0;
      for (const t of s.lista) if (o.mangd.has(t)) n++;
      const a = s.lista.length ? n / s.lista.length : 0;
      if (a > varst) { varst = a; mot = o.path; }
    }
    const n = s.lista.length || 1;
    const motAlla = s.lista.filter((t) => forekomst.get(t) > 1).length / n;
    const mall = s.lista.filter((t) => forekomst.get(t) >= halva).length / n;
    const egna = s.lista.filter((t) => forekomst.get(t) === 1).length;
    const skelett = s.skelett.filter((t) => skForekomst.get(t) >= halva).length / (s.skelett.length || 1);
    const betyg = s.ord >= 1500 && varst <= 0.25 && mall <= 0.15 && skelett <= 0.4 && egna >= 25 ? "A"
      : s.ord >= 1500 && varst <= 0.33 && mall <= 0.25 && skelett <= 0.55 && egna >= 15 ? "B"
      : s.ord >= 1500 && varst <= 0.4 && mall <= 0.35 ? "C" : "F";
    rader.push({ typ, path: s.path, ord: s.ord, meningar: s.lista.length, egna, varstaPar: varst, varstaParMot: mot, motAlla, mall, skelett, betyg });
  }
}

const pct = (x) => `${(x * 100).toFixed(0)} %`;
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
for (const typ of Object.keys(typer)) {
  const r = rader.filter((x) => x.typ === typ);
  if (!r.length) continue;
  const f = (b) => r.filter((x) => x.betyg === b).length;
  console.log(`${typ}: ${r.length} sidor  A ${f("A")}  B ${f("B")}  C ${f("C")}  F ${f("F")}  | median ord ${median(r.map((x) => x.ord))}, värsta par ${pct(median(r.map((x) => x.varstaPar)))}, mall ${pct(median(r.map((x) => x.mall)))}, skelett ${pct(median(r.map((x) => x.skelett)))}, egna meningar ${median(r.map((x) => x.egna))}`);
}
const ci = args.indexOf("--csv");
if (ci >= 0) {
  const ut = ["typ,sida,betyg,ord,meningar,egna,varsta_par_pct,varsta_par_mot,mot_alla_pct,mall_pct,skelett_pct",
    ...rader.map((x) => [x.typ, x.path, x.betyg, x.ord, x.meningar, x.egna, Math.round(x.varstaPar * 100), x.varstaParMot, Math.round(x.motAlla * 100), Math.round(x.mall * 100), Math.round(x.skelett * 100)].join(","))];
  fs.writeFileSync(args[ci + 1], ut.join("\n") + "\n");
  console.log(`Skrev ${rader.length} rader till ${args[ci + 1]}`);
}
