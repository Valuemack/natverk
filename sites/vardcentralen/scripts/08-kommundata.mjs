// Sammanställer data per vårdcentral och per kommun för kommunsidorna (ingen nätverkstrafik – bara redan hämtade råfiler).
//   in:  data/enheter.json, data/kommuner.json, data/guidedata.json, data/raw/1177-kort/*.json,
//        data/raw/1177-vardtyper.json, data/raw/vardbetyg-vardcentraler.csv
//   ut:  data/kommundata.json
//     enhet[hsa]  = { npe: {beh, bem, kont, till, del, inf, tillCi, svar, period} | null, boka, recept, digital, journal, ko }
//     kommun[kod] = { bvc: [...], mvc: [...], umo: [...], prov, dsm, jour: [{namn, narakut}] }
import fs from 'node:fs';
import path from 'node:path';
import { RAW_DIR, DATA_DIR, writeJson, readJson, parseCsv } from './lib.mjs';

const enheter = readJson(path.join(DATA_DIR, 'enheter.json'));
const kommuner = readJson(path.join(DATA_DIR, 'kommuner.json'));
const G = readJson(path.join(DATA_DIR, 'guidedata.json'));
const hsaSet = new Set(enheter.map((e) => e.extra?.hsa_id).filter(Boolean));
const tal = (x) => { const n = parseFloat(x); return Number.isFinite(n) ? n : null; };

// Nationell patientenkät per vårdcentral (via Vårdbetyg, CC BY 4.0). Vi använder enkätens egna dimensioner,
// inte Vårdbetygs sammanvägda betyg.
const npe = {};
for (const r of parseCsv(fs.readFileSync(path.join(RAW_DIR, 'vardbetyg-vardcentraler.csv'), 'utf8'))) {
  if (!r.hsa_id) continue;
  const till = tal(r['dim:Tillgänglighet']);
  if (till == null) continue;
  npe[r.hsa_id] = {
    beh: tal(r['dim:Vård och behandling']), bem: tal(r['dim:Bemötande']), kont: tal(r['dim:Kontinuitet']), till,
    del: tal(r['dim:Delaktighet']), inf: tal(r['dim:Information']), tillCi: tal(r['dim_ci:Tillgänglighet']),
    svar: parseInt(r.answered, 10) || 0, period: r.measurement_period,
  };
}

// E-tjänster i kontaktkorten på 1177.
const kort = {};
for (const f of fs.readdirSync(path.join(RAW_DIR, '1177-kort'))) {
  const c = readJson(path.join(RAW_DIR, '1177-kort', f)).card;
  if (!c?.HsaId) continue;
  const es = (c._flags?.eServiceNames ?? []).map((s) => s.trim());
  kort[c.HsaId] = {
    boka: es.some((s) => /^boka tid$/i.test(s)),
    recept: es.some((s) => /förnya recept på läkemedel/i.test(s)),
    digital: es.some((s) => /sök vård digitalt|digital vårdentré|chatt|video/i.test(s)),
    journal: es.some((s) => /journal/i.test(s)),
    ko: !!c.UnitListingRelation?.HasListingQueue,
  };
}

const enhet = {};
for (const h of hsaSet) enhet[h] = { npe: npe[h] ?? null, ...(kort[h] ?? { boka: null, recept: null, digital: null, journal: null, ko: false }) };

// Andra vårdtyper per kommun.
const vt = readJson(path.join(RAW_DIR, '1177-vardtyper.json')).typer;
const kommun = Object.fromEntries(kommuner.map((k) => [k.kommunkod, { bvc: [], mvc: [], umo: [], prov: 0, dsm: 0, jour: [] }]));
// Koordinaterna på 1177 hamnar ibland strax över kommungränsen. Om postorten i adressen är namnet på en annan
// kommun i samma län litar vi på adressen (t.ex. "…, Sundbyberg" som punkten lagt i Solna).
const kommunPerNamn = new Map(kommuner.map((k) => [k.kommun.toLowerCase(), k]));
const kodFor = (e) => {
  const postort = (e.adress ?? '').split(',').at(-1)?.trim().toLowerCase();
  const k = postort && kommunPerNamn.get(postort);
  return k && k.lan === e.lan ? k.kommunkod : e.kommunkod;
};
const lista = (typ, nyckel) => {
  for (const e of vt[typ].enheter) {
    const k = kommun[kodFor(e)];
    if (!k) continue;
    if (nyckel === 'prov' || nyckel === 'dsm') k[nyckel]++;
    else k[nyckel].push({ namn: e.namn, adress: e.adress ?? null, url: e.url ? `https://www.1177.se${e.url}` : null });
  }
};
lista('Barnavårdscentral', 'bvc');
lista('Barnmorskemottagning', 'mvc');
lista('Ungdomsmottagning', 'umo');
lista('Provtagning', 'prov');
lista('Distriktssköterskemottagning', 'dsm');
for (const k of Object.values(kommun)) for (const t of ['bvc', 'mvc', 'umo']) k[t].sort((a, b) => a.namn.localeCompare(b.namn, 'sv'));

// Jour och närakut per kommun (kommunnamn från guidedata).
const kodFranNamn = Object.fromEntries(kommuner.map((k) => [k.kommun, k.kommunkod]));
for (const j of G.narakutEllerJour.lista) {
  const kod = kodFranNamn[j.kommun];
  if (kod && kommun[kod]) kommun[kod].jour.push({ namn: j.namn, narakut: j.narakut });
}

const ut = { skapad: new Date().toISOString().slice(0, 10), npePeriod: Object.values(npe)[0]?.period ?? null, enhet, kommun };
writeJson(path.join(DATA_DIR, 'kommundata.json'), ut);
const medNpe = Object.values(enhet).filter((e) => e.npe).length;
console.log(`kommundata: ${Object.keys(enhet).length} vårdcentraler (${medNpe} med patientenkät), ${Object.keys(kommun).length} kommuner`);
