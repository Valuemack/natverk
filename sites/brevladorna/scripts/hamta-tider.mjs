// Hämtar brevlådor och tömningstider från brevlådor.nu till en lokal cache (.cache/brevladornu/).
//
//   node scripts/hamta-tider.mjs            hämtar alla rutor som saknas i cachen (kan avbrytas och köras igen)
//   node scripts/hamta-tider.mjs --test     bara tre rutor (Stockholm, Göteborg, Malmö)
//
// Ägaren har muntligt tillstånd från brevlådor.nu (2026-11-30). Hämtningen är artig: ärlig User-Agent,
// en fråga i taget med 1,5 sekunders paus, och den slutar direkt om servern svarar 403 eller 429.
// Varje fråga ger alla lådor inom 10 km från en punkt. Punkterna ligger i ett rutnät med 13 km mellanrum
// över Sveriges kommuner, så att cirklarna täcker hela landytan.
// Cachen används av scripts/sla-ihop-tider.mjs. Den checkas inte in.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { lokalisera } from "../../../../postabrev-brev/data-pipeline/geo.mjs";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CACHE = path.join(ROT, ".cache/brevladornu");
fs.mkdirSync(CACHE, { recursive: true });
const UA = "brevladorna-import/1.0";
const PAUS_MS = 1500;
const STEG_KM = 13;

const sov = (ms) => new Promise((r) => setTimeout(r, ms));
const r4 = (x) => Math.round(x * 1e4) / 1e4;

function rutnat() {
  const ut = [];
  const dLat = STEG_KM / 111.2;
  for (let lat = 55.3; lat <= 69.1; lat += dLat) {
    const dLon = STEG_KM / (111.2 * Math.cos((lat * Math.PI) / 180));
    for (let lon = 10.9; lon <= 24.2; lon += dLon) if (lokalisera(lat, lon)) ut.push([r4(lat), r4(lon)]);
  }
  return ut;
}

const punkter = process.argv.includes("--test") ? [[59.3293, 18.0686], [57.7089, 11.9746], [55.605, 13.0038]] : rutnat();
const kvar = punkter.filter(([la, lo]) => !fs.existsSync(path.join(CACHE, `${la}_${lo}.json`)));
console.log(`${punkter.length} punkter, ${kvar.length} kvar att hämta (cirka ${Math.round((kvar.length * PAUS_MS) / 60000)} min).`);

let n = 0, lador = 0;
for (const [la, lo] of kvar) {
  const url = `https://www.xn--brevldor-e0a.nu/api.php?lat=${la}&long=${lo}&tid=&metadata=1`;
  let svar;
  for (let forsok = 1; ; forsok++) {
    try {
      svar = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" } });
      break;
    } catch (e) {
      if (forsok >= 3) throw e;
      await sov(10000 * forsok);
    }
  }
  if (svar.status === 403 || svar.status === 429) {
    console.log(`Servern svarade ${svar.status}. Avbryter. ${n} punkter hämtade den här gången.`);
    process.exit(1);
  }
  if (!svar.ok) {
    console.log(`  ${la},${lo}: HTTP ${svar.status}, hoppar över`);
  } else {
    const j = await svar.json();
    fs.writeFileSync(path.join(CACHE, `${la}_${lo}.json`), JSON.stringify(j.mailboxes ?? []));
    lador += j.mailboxes?.length ?? 0;
  }
  if (++n % 50 === 0) console.log(`${new Date().toISOString().slice(11, 19)} ${n}/${kvar.length} punkter, ${lador} träffar`);
  await sov(PAUS_MS);
}
console.log(`Klart: ${n} punkter, ${lador} träffar (med dubbletter mellan rutorna).`);
