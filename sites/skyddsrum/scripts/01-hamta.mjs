// Hämtar MCF:s (f.d. MSB) skyddsrumsregister från INSPIRE-nedladdningstjänsten (OGC API Features)
// och SCB:s folkmängd per kommun. Skriver data/raw/skyddsrum-raw.json och data/raw/folkmangd.json.
// Max 1 anrop per sekund, generisk User-Agent.
import { writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROT = join(dirname(fileURLToPath(import.meta.url)), "..");
const RAW = join(ROT, "data", "raw");
mkdirSync(RAW, { recursive: true });
const UA = { "user-agent": "narmasteskyddsrum-datahamtning/1.0 (+https://xn--nrmasteskyddsrum-vnb.se/om/)" };
const vanta = (ms) => new Promise((r) => setTimeout(r, ms));

async function hamtaJson(url, init = {}, forsok = 4) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { ...init, headers: { ...UA, ...(init.headers ?? {}) } });
      if (!r.ok) throw new Error(`${r.status} ${r.statusText}`);
      return await r.json();
    } catch (e) {
      if (i >= forsok) throw e;
      console.log(`  fel (${e.message}), försöker igen om ${i * 5} s`);
      await vanta(i * 5000);
    }
  }
}

// ---- Skyddsrum (MCF, INSPIRE US.civilProtectionSite) ----
const BAS = "https://inspire.mcf.se/skyddsrum/ogc/features/v1/collections/US_civilProtectionSite/items";
const SIDA = 2000;
const objekt = [];
let total = null, tidsstampel = null;
for (let start = 0; total === null || start < total; start += SIDA) {
  const j = await hamtaJson(`${BAS}?f=application%2Fjson&limit=${SIDA}&startIndex=${start}`);
  total = j.numberMatched ?? j.totalFeatures;
  tidsstampel = j.timeStamp;
  for (const f of j.features) {
    const p = f.properties, [lon, lat] = f.geometry.coordinates[0];
    objekt.push({
      nr: p.name, fastighet: p.additionallocationdescription?.trim() || null, platser: p.numberofoccupants ?? null,
      status: p.status, statustyp: p.statustype, variant: p.variantnamn, version: p.beginlifespanversion,
      lat: +lat.toFixed(6), lon: +lon.toFixed(6),
    });
  }
  console.log(`skyddsrum: ${objekt.length} av ${total}`);
  await vanta(1100);
}
writeFileSync(join(RAW, "skyddsrum-raw.json"), JSON.stringify({ hamtad: new Date().toISOString(), tidsstampel, total, objekt }));


// ---- MCF:s skyddsrumskarta (samma register, med gatuadress, tätort, teknisk regel och luftrenare) ----
// Öppen ArcGIS-tjänst bakom mcf.se/skyddsrumskarta. Metadatan för registret: inga villkor (noConditionsApply).
// Misslyckas hämtningen behålls förra filen och sajten byggs utan de extra fälten.
try {
  const KARTA = "https://services6.arcgis.com/NThLsKaeOKhGxBBE/arcgis/rest/services/Skyddsrum_220225/FeatureServer/1/query";
  const falt = "Skyddsrumsnr,Gatuadress,Ortsnamn,Kommunnamn,LuftrenareNamn,TeknBestRegelNamn,StatusID,TillfalligbegransningFran,TillfalligbegransningTom,FMEDatum";
  const rader = [];
  for (let off = 0; ; off += 2000) {
    const j = await hamtaJson(`${KARTA}?where=1%3D1&outFields=${falt}&returnGeometry=false&orderByFields=OBJECTID&resultOffset=${off}&resultRecordCount=2000&f=json`);
    for (const f of j.features ?? []) {
      const a = f.attributes;
      rader.push({ nr: a.Skyddsrumsnr, adress: a.Gatuadress?.trim() || null, tatort: a.Ortsnamn?.trim() || null, kommun: a.Kommunnamn, luft: a.LuftrenareNamn, regel: a.TeknBestRegelNamn,
        status: a.StatusID, begrFran: a.TillfalligbegransningFran, begrTom: a.TillfalligbegransningTom, fme: a.FMEDatum });
    }
    console.log(`karta: ${rader.length}`);
    if (!j.exceededTransferLimit && (j.features ?? []).length < 2000) break;
    await vanta(1100);
  }
  if (rader.length > 50000) writeFileSync(join(RAW, "skyddsrum-karta.json"), JSON.stringify({ hamtad: new Date().toISOString(), rader }));
} catch (e) { console.log(`karta: hämtningen misslyckades (${e.message}) – behåller förra filen`); }

// ---- Folkmängd per kommun (SCB, CC0) ----
// Tabellen BefolkningNy (API v1) slutar på 2024. Folkmängden 31 december 2025 och senare finns i TAB628 (PxWeb API v2),
// innehållet BE0101U2 "Folkmängd". Senaste året tas ur tabellens metadata.
const PX = "https://statistikdatabasen.scb.se/api/v2/tables/TAB628";
const meta = await hamtaJson(`${PX}/metadata?lang=sv`);
const tider = Object.keys(meta.dimension.Tid.category.index);
const kommunKoder = Object.keys(meta.dimension.Region.category.index).filter((k) => /^\d{4}$/.test(k));
await vanta(1100);
const fm = await hamtaJson(`${PX}/data?lang=sv&valueCodes[Region]=${kommunKoder.join(",")}&valueCodes[Kon]=1%2B2&valueCodes[ContentsCode]=BE0101U2&valueCodes[Tid]=${tider.at(-1)}&outputFormat=json-stat2`);
const regIdx = fm.dimension.Region.category.index;
const folkmangd = {};
for (const [kod, i] of Object.entries(regIdx)) if (fm.value[i] != null) folkmangd[kod] = fm.value[i];
writeFileSync(join(RAW, "folkmangd.json"), JSON.stringify({ ar: tider.at(-1), tabell: "SCB TAB628 (BE0101U2)", folkmangd }));
console.log(`folkmängd: ${Object.keys(folkmangd).length} kommuner, år ${tider.at(-1)}`);
