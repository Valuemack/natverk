// Säsongsarkivet: lägger varje provsvar och varje årsklassning från HaV-hämtningen (../api-data/data/badplatser.json)
// i data/provarkiv.json och behåller dem för alltid. HaV:s API lämnar bara de senaste säsongerna, så utan arkivet
// skulle äldre säsonger försvinna när en ny börjar. Körs efter hämtningen: npm run data.
//
// Format: { uppdaterad, badplatser: { <HaV-id>: { p: [[datum, ecoli, enterokocker, bedömning, °C, alger]], k: { år: klass } } } }
//   ecoli/enterokocker: tal, eller sträng med prefix ("<10", ">2420") när värdet ligger utanför mätområdet
//   bedömning: T tjänligt, A tjänligt med anmärkning, O otjänligt, U uppgift saknas
//   alger: B blomning, N ingen blomning, null ingen uppgift
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const HAR = dirname(fileURLToPath(import.meta.url));
const KALLA = join(HAR, "..", "..", "api-data", "data", "badplatser.json");
const ARKIV = join(HAR, "..", "data", "provarkiv.json");

const BED = { "Tjänligt": "T", "Tjänligt m. Anm.": "A", "Otjänligt": "O" };
const varde = (v, op) => (v == null ? null : op ? `${op}${v}` : v);
export const provRad = (p) => [
  p.datum,
  varde(p.ecoli, p.ecoli_operator),
  varde(p.enterokocker, p.enterokocker_operator),
  BED[p.bedomning] ?? "U",
  p.vattentemp ?? null,
  p.algblomning === "Blomning" ? "B" : p.algblomning === "Ingen blomning" ? "N" : null,
];

export function slaIhop(arkiv, badplatser, idag) {
  const ut = { uppdaterad: idag, badplatser: { ...(arkiv?.badplatser ?? {}) } };
  for (const e of badplatser) {
    const gammal = ut.badplatser[e.id] ?? { p: [], k: {} };
    const prov = new Map(gammal.p.map((r) => [`${r[0]}|${r[1]}|${r[2]}`, r]));
    for (const p of e.extra?.senaste_prov ?? []) {
      if (!p.datum) continue;
      const r = provRad(p);
      prov.set(`${r[0]}|${r[1]}|${r[2]}`, r); // nyare hämtning vinner (kommunen kan rätta ett svar)
    }
    const k = { ...gammal.k };
    for (const c of e.extra?.klassificeringar ?? []) if (c.ar && c.klass) k[c.ar] = c.klass;
    ut.badplatser[e.id] = { p: [...prov.values()].sort((a, b) => b[0].localeCompare(a[0])), k };
  }
  return ut;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!existsSync(KALLA)) { console.error(`Hittar inte ${KALLA} – kör hämtningen först.`); process.exit(1); }
  const badplatser = JSON.parse(readFileSync(KALLA, "utf8"));
  const arkiv = existsSync(ARKIV) ? JSON.parse(readFileSync(ARKIV, "utf8")) : null;
  const fore = arkiv ? Object.values(arkiv.badplatser).reduce((a, b) => a + b.p.length, 0) : 0;
  const ut = slaIhop(arkiv, badplatser, new Date().toISOString().slice(0, 10));
  const efter = Object.values(ut.badplatser).reduce((a, b) => a + b.p.length, 0);
  mkdirSync(dirname(ARKIV), { recursive: true });
  // En badplats per rad: små diffar i git när en ny säsong fylls på.
  const rader = Object.entries(ut.badplatser).sort(([a], [b]) => a.localeCompare(b)).map(([id, v]) => `${JSON.stringify(id)}:${JSON.stringify(v)}`);
  writeFileSync(ARKIV, `{"uppdaterad":${JSON.stringify(ut.uppdaterad)},"badplatser":{\n${rader.join(",\n")}\n}}\n`, "utf8");
  console.log(`Provarkiv: ${efter} provsvar (${efter - fore >= 0 ? "+" : ""}${efter - fore}) för ${rader.length} badplatser`);
}
