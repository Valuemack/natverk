// Hämtar två av Läkemedelsverkets öppna register till data/:
//   data/lv-ombud.json  apoteksombud (där receptläkemedel kan hämtas ut): namn, företag, ort, adress, kommun, ansvarigt
//                       apotek, startdatum. Ett anrop ger alla ombud.
//   data/lv-otc.json    försäljningsställen för vissa receptfria läkemedel utanför apotek (butiker, macker), per kommun.
//                       API:t ger också avslutade anmälningar; bara de med approvalEnd efter i dag sparas.
//
// Källa: Läkemedelsverket, "Sök apoteksombud" och "Sök försäljningsställen"
//   https://www.lakemedelsverket.se/api/pharmacyrepresentative/search
//   https://www.lakemedelsverket.se/api/otc/search?municipality=<kommun>
// Villkor: listade på https://www.lakemedelsverket.se/sv/om-webbplatsen/oppna-data (öppna data, CC0 1.0 eller CC BY 4.0).
// Ange "Källa: Läkemedelsverket" och hämtdatum på sidorna. robots.txt spärrar bara /api/lmfrest/ och /api/sts/.
// Ärlig user agent, ett anrop i taget med paus, inget förbi inloggning eller blockering.
//
//   node scripts/lv-register.mjs          (från sites/jourapotek; nattligt efter apoteksdatan)
//
// Ägarens godkännande enligt koordinatorn 2026-12-11. Skriptet har skrivits men inte körts av skribenten.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const SAJT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BAS = "https://www.lakemedelsverket.se/api";
const UA = "jourapotek.se-bygge/1.0 (+https://jourapotek.se/om/)";
const idag = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm" }).format(new Date());
const paus = (ms) => new Promise((r) => setTimeout(r, ms));
async function hamta(url) {
  const r = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" } });
  if (!r.ok) throw new Error(`HTTP ${r.status} ${url}`);
  return r.json();
}
const behall = (fil, fel) => { console.error(`${fil}: ${fel.message} – behåller befintlig fil`); };

// Apoteksombud
try {
  const j = await hamta(`${BAS}/pharmacyrepresentative/search`);
  const ombud = (j.documents ?? []).map((d) => ({
    namn: d.name, foretag: d.company, ort: d.city, gatuadress: d.streetAddress, postnummer: d.postalcode,
    kommun: d.municipality, apotek: d.actorName, agare: d.actorOwnerName, fran: d.approvalStart?.slice(0, 10) ?? null,
  })).filter((o) => o.namn && o.kommun);
  if (ombud.length < 100) throw new Error(`bara ${ombud.length} ombud`);
  writeFileSync(resolve(SAJT, "data/lv-ombud.json"), JSON.stringify({ kalla: "Läkemedelsverket, Sök apoteksombud", url: `${BAS}/pharmacyrepresentative/search`, licens: "Öppna data (CC0 1.0/CC BY 4.0)", hamtad: idag, ombud }));
  console.log(`data/lv-ombud.json: ${ombud.length} ombud`);
} catch (e) { behall("lv-ombud.json", e); }

// Försäljningsställen för receptfria läkemedel, per kommun (kommunnamnen ur apoteksdatan)
try {
  const apotek = JSON.parse(readFileSync(resolve(SAJT, "../apoteken/data/apotek.json"), "utf8"));
  const kommuner = [...new Set(apotek.map((a) => a.kommun).filter(Boolean))].sort((a, b) => a.localeCompare(b, "sv"));
  const ut = {}; let fel = 0;
  for (const k of kommuner) {
    try {
      const j = await hamta(`${BAS}/otc/search?municipality=${encodeURIComponent(k)}`);
      ut[k] = (j.documents ?? []).filter((d) => (!d.approvalEnd || d.approvalEnd.slice(0, 10) >= idag) && (!d.approvalStart || d.approvalStart.slice(0, 10) <= idag))
        .filter((d) => (d.municipality ?? k) === k)
        .map((d) => ({ namn: d.name, ort: d.city, gatuadress: d.streetAddress, postnummer: d.postalcode, aktor: d.actorName, fran: d.startDate?.slice(0, 10) ?? d.approvalStart?.slice(0, 10) ?? null }));
    } catch (e) { fel++; console.error(`${k}: ${e.message}`); }
    await paus(300);
  }
  if (fel > kommuner.length / 10) throw new Error(`${fel} kommuner misslyckades`);
  const fil = resolve(SAJT, "data/lv-otc.json");
  if (fel && existsSync(fil)) { const gammal = JSON.parse(readFileSync(fil, "utf8")).kommuner ?? {}; for (const k of kommuner) ut[k] ??= gammal[k]; }
  writeFileSync(fil, JSON.stringify({ kalla: "Läkemedelsverket, Sök försäljningsställen (receptfria läkemedel utanför apotek)", url: `${BAS}/otc/search`, licens: "Öppna data (CC0 1.0/CC BY 4.0)", hamtad: idag, kommuner: ut }));
  console.log(`data/lv-otc.json: ${Object.values(ut).reduce((s, x) => s + (x?.length ?? 0), 0)} aktiva försäljningsställen i ${Object.keys(ut).length} kommuner`);
} catch (e) { behall("lv-otc.json", e); }
