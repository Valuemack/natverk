// Offline: plockar ut kursavgifter för simskola ur de cachade kommunsidorna (data/raw/pages) -> data/simskola.json.
// Bara rader där kursnamn och pris står på samma rad på kommunens eller badets egen sida. Priser per tillfälle,
// per timme och för privatlektioner tas inte med. Används av kommunsidorna och guiden /simskola/.
import fs from 'node:fs';
import path from 'node:path';
import { DATA_DIR, RAW_DIR } from './lib.mjs';

const KURS = /simskol|simkurs|crawlkurs|babysim|baddaren|plask och lek|miniplask|minisim|vattenvana/i;
const SKIP = /tillfälle\b(?!n)|\/tillfälle|per gång|\/timme|kr\/tim|privat|hyra|1 gång|klippkort.*vuxen.*\d+ x/i;
const PRIS = /(?<![\w])(\d{1,2}[\s\u00a0]\d{3}|\d{3,4})\s*(?:kr\b|kronor|:-)/i;
const grupp = (t) => (/baby|miniplask|minisim|vattenvana|sjöstjärnan|sjöhästen|korallen/i.test(t) ? 'baby' : /vuxen|vuxna|från 16 år|från 18 år/i.test(t) && !/inklusive/i.test(t) ? 'vuxen' : 'barn');

const ut = {};
const dir = path.join(RAW_DIR, 'pages');
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.json'))) {
  const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const sett = new Set();
  const rader = [];
  for (const p of d.pages ?? []) {
    for (const rad of p.lines ?? []) {
      if (rad.length > 220 || !KURS.test(rad) || SKIP.test(rad)) continue;
      const m = rad.match(PRIS);
      if (!m) continue;
      const pris = Number(m[1].replace(/[\s ]/g, ''));
      if (pris < 300 || pris > 5000) continue;
      const forsta = rad.split(/\s*\|\s*/)[0];
      const mening = forsta.split(/(?<=[.!?])\s+/).find((x) => KURS.test(x)) ?? forsta;
      const text = mening.replace(/\s+/g, ' ').replace(/:\s*\d[\d\s]*\s*(kr|kronor|:-).*$/i, '').replace(/\s*(kostar\s*)?\d[\d\s]*\s*(kr|kronor|:-)\S*\.?$/i, '').replace(/,?\s*(pris|kostnad)\s*:?$/i, '').replace(/[\s/,:]+$/, '').trim().slice(0, 90);
      const icke = /ej skrivna|inte .*kommuninvånare|övriga|utanför kommunen/i.test(rad);
      const nyckel = `${text.toLowerCase()}|${pris}`;
      if (sett.has(nyckel)) continue;
      sett.add(nyckel);
      rader.push({ text, pris, grupp: grupp(rad), ickeKommuninvanare: icke || undefined, url: p.url.replace(/\.printable$/, '') });
    }
  }
  if (rader.length) ut[d.kommunkod] = { namn: d.namn, rader: rader.slice(0, 12) };
}
const fil = path.join(DATA_DIR, 'simskola.json');
fs.writeFileSync(fil, JSON.stringify({ skapad: new Date().toISOString().slice(0, 10), kommuner: ut }, null, 1));
console.log(`simskola: ${Object.keys(ut).length} kommuner, ${Object.values(ut).reduce((s, k) => s + k.rader.length, 0)} kursavgifter -> ${fil}`);
