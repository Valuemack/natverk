// Kontroll av löptexterna (src/content/brevsidor/texter/*.json) mot faktabladen (.cache/faktablad.json, skrivs av bygget).
//
//   node scripts/kolla-texter.mjs [--fil stockholm.json ...]
//
// Rapporterar per fil: siffror som inte finns i sidans faktablad, ordantal, förbjudna ord, och meningar som efter
// normalisering (siffror -> #, egennamn -> X) står på fler än två sidor. Exitkod 1 om något fel finns.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIR = path.join(ROT, "src/content/brevsidor/texter");
const BLAD = new Map(JSON.parse(fs.readFileSync(path.join(ROT, ".cache/faktablad.json"), "utf8")).map((b) => [b.path, b]));
const arg = process.argv.slice(2);
const bara = arg.includes("--fil") ? new Set(arg.slice(arg.indexOf("--fil") + 1)) : null;

const TAL = /\d{1,3}(?:[  ]\d{3})+(?:,\d+)?|\d+(?::\d{2}|,\d+)?/g;
const norm = (s) => s.replace(/[  ]/g, " ");
const FRIA = new Set(["1", "2", "3", "4", "5", "10", "12", "16", "2024", "2025", "2026", "2027", "100"]);
const tillatna = (b) => {
  const s = new Set(FRIA);
  const ta = (x) => { for (const m of norm(x).matchAll(TAL)) { s.add(m[0]); s.add(m[0].replace(/:00$/, "")); } };
  for (const [k, v] of Object.entries(b.fakta)) { ta(k); ta(v); }
  for (const l of Object.values(b.listor ?? {})) for (const x of l) ta(x);
  return s;
};
const FORBJUDNA = [/\bAI\b/, /postabrev/i, /brevlådor\.nu/i, /skicka-brev/i, /\bvi på\b/i, /\bChristofer\b/];
const VERSAL = /^[A-ZÅÄÖÉÜ]/;
const meningar = (t) => t.split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter((x) => x.split(/\s+/).length >= 6);
const normal = (m) => m.split(/\s+/).map((w, i) => (i > 0 && VERSAL.test(w) ? "X" : w)).join(" ").toLowerCase()
  .replace(/\d+([.,:]\d+)*/g, "#").replace(/x( x)+/g, "x").replace(/[^\p{L}#x ]/gu, "").replace(/\s+/g, " ").trim();
const ord = (t) => t.split(/\s+/).filter((w) => /[a-zåäö0-9]/i.test(w)).length;

const filer = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter((f) => f.endsWith(".json")) : [];
const texter = filer.map((f) => ({ f, t: JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8")) }));
const forekomst = new Map();
for (const { f, t } of texter) {
  const alla = [t.ingress, ...t.stycken.map((s) => s.text)].join(" ");
  for (const n of new Set(meningar(alla).map(normal))) forekomst.set(n, [...(forekomst.get(n) ?? []), f]);
}
let fel = 0;
const sammanfattning = [];
for (const { f, t } of texter) {
  if (bara && !bara.has(f)) continue;
  const b = BLAD.get(t.path);
  const rader = [];
  if (!b) rader.push(`ingen sida med sökvägen ${t.path} i faktabladen`);
  const alla = [t.ingress, ...t.stycken.flatMap((s) => [s.rubrik ?? "", s.text])].join("\n");
  if (b) {
    const ok = tillatna(b);
    const dåliga = [...new Set([...norm(alla).matchAll(TAL)].map((m) => m[0]).filter((x) => !ok.has(x)))];
    if (dåliga.length) rader.push(`siffror som inte finns i faktabladet: ${dåliga.join(", ")}`);
  }
  for (const r of FORBJUDNA) if (r.test(alla)) rader.push(`förbjudet ord: ${r}`);
  const upprepade = meningar([t.ingress, ...t.stycken.map((s) => s.text)].join(" ")).filter((m) => (forekomst.get(normal(m))?.length ?? 0) > 2);
  for (const m of upprepade) rader.push(`meningen står på ${forekomst.get(normal(m)).length} sidor: "${m}"`);
  const n = ord([t.ingress, ...t.stycken.map((s) => s.text)].join(" "));
  if (n < 250) rader.push(`bara ${n} ord (minst 250)`);
  sammanfattning.push(`${f}: ${n} ord${rader.length ? `, ${rader.length} fel` : ""}`);
  if (rader.length) { fel++; console.log(`✖ ${f}`); for (const r of rader) console.log(`   – ${r}`); }
}
console.log(`\n${texter.length} texter, ${fel} med fel.`);
if (fel) process.exit(1);
