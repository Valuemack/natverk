// Almanackans historia per dag ur svenska Wikipedias datumartiklar, avsnittet "Namnsdagar":
//   - "Föregående i bokstavsordning": per namn en not om när namnet infördes/utgick/flyttades
//   - "Föregående i kronologisk ordning": vilka namn dagen hade under varje period (före 1901, 1901–1985 …)
//   - "Finlandssvenska almanackan": nuvarande namn
// Artiklarnas källor är Eva Brylla (red.), Namnlängdsboken (2000) och Bengt af Klintberg, Namnen i almanackan (2001),
// samt Helsingfors universitets almanacksbyrå för Finland. Licens CC BY-SA 4.0.
// Noterna sparas som underlag; på sajten skrivs historiken med egna ord och källhänvisning.
// Wikimedias regler: beskrivande User-Agent (lib.mjs), maxlag=5, 2 s mellan anrop.
import { hamta, skrivJson, MANADER } from "./lib.mjs";

const API = "https://sv.wikipedia.org/w/api.php";
const ren = (s) => s
  .replace(/<ref[^>]*\/>/g, "").replace(/<ref[\s\S]*?<\/ref>/g, "").replace(/\{\{Anmärkning[\s\S]*?\}\}/gi, "").replace(/<[^>]+>/g, "")
  .replace(/\{\{[^{}]*\}\}/g, "").replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1").replace(/'{2,}/g, "").replace(/\s+/g, " ").trim();
const pad = (n) => String(n).padStart(2, "0");
const ut = { kalla: "Svenska Wikipedia, datumartiklarna, avsnittet Namnsdagar (källor där: Brylla, Namnlängdsboken 2000; af Klintberg, Namnen i almanackan 2001; Helsingfors universitets almanacksbyrå)", licens: "CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/deed.sv)", hamtad: new Date().toISOString().slice(0, 10), dagar: {} };
const enDag = process.argv[2]; // t.ex. "08-19" för test
for (let m = 1; m <= 12; m++) {
  const antal = new Date(Date.UTC(2024, m, 0)).getUTCDate();
  for (let d = 1; d <= antal; d++) {
    const k = `${pad(m)}-${pad(d)}`;
    if (enDag && enDag !== k) continue;
    const titel = `${d} ${MANADER[m - 1]}`;
    const q = new URLSearchParams({ action: "parse", format: "json", formatversion: "2", prop: "wikitext", page: titel, redirects: "1" });
    let wt = "";
    try { wt = (await hamta(`${API}?${q}&maxlag=5`, { json: true, paus: 2000 })).parse?.wikitext ?? ""; } catch { console.log(`fel: ${titel}`); continue; }
    const avsn = wt.split(/\n==\s*Namnsdagar?\s*==\s*\n/)[1]?.split(/\n==[^=]/)[0] ?? "";
    const sv = avsn.split(/\n===\s*Finlandssvenska[^=]*===/)[0];
    const fi = avsn.split(/\n===\s*Finlandssvenska[^=]*===/)[1] ?? "";
    const rader = sv.split("\n");
    const del = (rubrik) => {
      const i = rader.findIndex((r) => new RegExp(`^\\*\\s*${rubrik}`, "i").test(r));
      if (i < 0) return [];
      const ut2 = [];
      for (let j = i + 1; j < rader.length && /^\*\*/.test(rader[j]); j++) ut2.push(rader[j].replace(/^\*\*\s*/, ""));
      return ut2;
    };
    const noter = del("Föregående i bokstavsordning").map((r) => {
      const mm = r.match(/^'''\s*\[\[(?:[^\]|]*\|)?([^\]]*)\]\]\s*'''\s*[–-]\s*([\s\S]*)$/) ?? r.match(/^'''([^']+)'''\s*[–-]\s*([\s\S]*)$/);
      return mm ? { namn: ren(mm[1]), text: ren(mm[2]) } : null;
    }).filter(Boolean);
    const perioder = del("Föregående i kronologisk ordning").map((r) => {
      const mm = r.match(/^'''([^']+)'''\s*[–-]\s*([\s\S]*)$/);
      return mm ? { period: ren(mm[1]), namn: ren(mm[2]) } : null;
    }).filter(Boolean);
    const nu = ren((rader.find((r) => /^\*\s*Nuvarande/i.test(r)) ?? "").replace(/^\*\s*Nuvarande\s*[–-]?\s*/i, ""));
    const fiRad = fi.split("\n").find((r) => /Nuvarande/i.test(r)) ?? "";
    const finland = ren(fiRad).replace(/^\*\s*Nuvarande[^–]*–\s*/i, "");
    const fiFran = fiRad.match(/från\s+(\d{4})/)?.[1] ?? null;
    ut.dagar[k] = { url: `https://sv.wikipedia.org/wiki/${encodeURIComponent(titel.replace(/ /g, "_"))}`, nuvarande: nu || null, noter, perioder, finland: finland || null, finlandFran: fiFran };
  }
  console.log(`${MANADER[m - 1]} klar`);
  if (!enDag) skrivJson("wikipedia-namnsdagshistorik.json", ut);
}
if (enDag) console.log(JSON.stringify(ut.dagar[enDag], null, 1));
else skrivJson("wikipedia-namnsdagshistorik.json", ut);
