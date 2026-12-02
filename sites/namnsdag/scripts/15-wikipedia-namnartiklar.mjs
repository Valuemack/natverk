// Hela texten (ren text) i svenska Wikipedias artiklar om förnamnen på testsidorna i seo-test.json, som underlag för
// redaktionen när namnsidorna skrivs (data/vag1-fakta.json). Texten publiceras inte; sajten skriver egna
// formuleringar och anger källa. Artikeltitlarna kommer från data/wikipedia-namn.json.
// Wikimedias regler: beskrivande User-Agent (lib.mjs), maxlag=5, 2 s mellan anrop.
//   node scripts/15-wikipedia-namnartiklar.mjs [namn …]
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { hamta, lasJson, skrivJson, ROT } from "./lib.mjs";

const WIKI = lasJson("wikipedia-namn.json", { namn: {} });
const NL = lasJson("namnlangd.json");
const test = JSON.parse(readFileSync(join(ROT, "seo-test.json"), "utf8"));
const allaNamn = Object.keys(WIKI.namn);
const slug = (s) => s.toLowerCase().replace(/[åä]/g, "a").replace(/ö/g, "o").replace(/é/g, "e").replace(/[^a-z0-9]+/g, "-");
const MAN = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];
let onskade = process.argv.slice(2);
if (!onskade.length) {
  const urls = test.flatMap((t) => t.test);
  const namnSlugs = new Set(urls.map((u) => u.match(/\/namn\/([^/]+)\//)?.[1]).filter(Boolean));
  const dagar = urls.map((u) => u.match(/\/(\d+)-([a-z]+)\/$/)).filter(Boolean).map((m) => `${String(MAN.indexOf(m[2]) + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}`);
  onskade = [...allaNamn.filter((n) => namnSlugs.has(slug(n))), ...NL.namn.filter((n) => dagar.includes(n.datum)).map((n) => n.namn)];
}
const ut = lasJson("raw/wikipedia-namnartiklar.json", { kalla: "Svenska Wikipedia (CC BY-SA 4.0), artiklar om förnamn – bara underlag, publiceras inte", namn: {} });
ut.hamtad = new Date().toISOString().slice(0, 10);
for (const namn of [...new Set(onskade)]) {
  const titel = WIKI.namn[namn]?.titel ?? namn;
  const q = new URLSearchParams({ action: "query", format: "json", formatversion: "2", prop: "extracts", explaintext: "1", titles: titel, redirects: "1" });
  try {
    const j = await hamta(`https://sv.wikipedia.org/w/api.php?${q}&maxlag=5`, { json: true, paus: 2000 });
    const s = j.query?.pages?.[0];
    if (s?.extract) ut.namn[namn] = { titel: s.title, url: `https://sv.wikipedia.org/wiki/${encodeURIComponent(s.title.replace(/ /g, "_"))}`, text: s.extract };
    console.log(namn, s?.extract?.length ?? 0);
  } catch (e) { console.log(`fel: ${namn} ${e.message}`); }
}
skrivJson("raw/wikipedia-namnartiklar.json", ut);
