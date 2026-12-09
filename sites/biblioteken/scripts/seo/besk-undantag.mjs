// Fryser listan över sidor som INTE får öppettider i meta description (omgång 2, 2026-12-08).
// Kör från sajtens mapp med en GSC-export (page-dimension, se hamta-gsc.mjs):
//   node scripts/seo/besk-undantag.mjs <gsc.json>
// Undantas:
//   - kontrollsidor i alla testgrupper i seo-test.json (ska vara orörda),
//   - testsidor i grupper som publicerats för mindre än 14 dagar sedan (deras mätning pågår),
//   - "vinnare": sidor med minst 5 klick och minst dubbla klickfrekvensen mot sajtens snitt på samma position.
// Listan skrivs en gång och ändras inte automatiskt, så att mätningen i biblioteken-v4 går att lita på.
import { readFileSync, writeFileSync } from "node:fs";

const BAS = "https://biblioteken.nu";
const IDAG = "2026-12-08";
const gsc = JSON.parse(readFileSync(process.argv[2], "utf8"));
const grupper = JSON.parse(readFileSync("seo-test.json", "utf8")).filter((g) => g.namn !== "biblioteken-v4");
const dagar = (a, b) => (new Date(b) - new Date(a)) / 864e5;

const sidor = {};
for (const g of grupper) {
  for (const u of g.kontroll) sidor[u.replace(BAS, "")] = `kontroll i ${g.namn}`;
  if (dagar(g.publicerad, IDAG) < 14) for (const u of g.test) sidor[u.replace(BAS, "")] ??= `test i ${g.namn} (publicerad ${g.publicerad})`;
}

const rader = gsc.page.map((r) => ({ href: r.keys[0].replace(BAS, ""), i: r.impressions, c: r.clicks, pos: r.position }));
const snitt = {};
for (const r of rader) { const k = Math.round(r.pos); (snitt[k] ??= { i: 0, c: 0 }); snitt[k].i += r.i; snitt[k].c += r.c; }
for (const r of rader) {
  const s = snitt[Math.round(r.pos)];
  if (r.c >= 5 && r.c / r.i >= 2 * (s.c / s.i)) sidor[r.href] ??= `vinnare: ${r.c} klick på ${r.i} visningar, plats ${r.pos.toFixed(1)}`;
}

writeFileSync("src/data/besk-undantag.json", JSON.stringify({
  _doc: `Sidor som behåller sin tidigare meta description (ingen öppettidsrad). Fryst ${IDAG} av scripts/seo/besk-undantag.mjs från GSC ${gsc.period?.join("–") ?? ""}. Ändras inte automatiskt.`,
  sidor,
}, null, 1) + "\n");
console.log(`${Object.keys(sidor).length} sidor undantas`);
