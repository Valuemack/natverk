// Isof:s namnsidor ("Lär dig mer om årets namn") för almanackans namn: typ, tidigast belagt, starkaste tidsperiod,
// namnsdagens ursprung, namn som delar dagen och dagen i finlandssvenska almanackan.
// Källa: Institutet för språk och folkminnen (Isof), texter ur Eva Brylla, "Förnamn i Sverige" (2004).
// Faktafälten används på sajten med källa. Brödtexten (falt "text") sparas bara som underlag för redaktionen –
// den är upphovsrättsskyddad och återges ALDRIG på sajten; sidorna skriver egna formuleringar med källhänvisning.
// Hämtning: robots.txt tillåter sökvägen, generisk User-Agent, minst 1,1 s mellan anrop.
//   node scripts/13-isof-namn.mjs [namn …]   (utan argument: alla namn med länk i data/raw/isof-alla-namn.html)
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { hamta, text, skrivJson, lasJson, DATA } from "./lib.mjs";

const BAS = "https://www.isof.se";
const html = readFileSync(join(DATA, "raw", "isof-alla-namn.html"), "utf8");
const lankar = [...new Set([...html.matchAll(/href="(\/utforska\/kunskapsbanker\/lar-dig-mer-om-arets-namn-och-handelser\/namn\/[^"#?]+)"/g)].map((m) => m[1]))];
const onskade = process.argv.slice(2).map((x) => x.toLowerCase());
const gammal = lasJson("isof-namn.json", { namn: {} });
const ut = { kalla: "Institutet för språk och folkminnen (Isof), Lär dig mer om årets namn och händelser – namnsidorna (text ur Eva Brylla, Förnamn i Sverige, 2004)", hamtad: new Date().toISOString().slice(0, 10), not: "Fältet text är upphovsrättsskyddat och visas aldrig på sajten.", namn: { ...gammal.namn } };

const falt = (t, etikett, slut) => {
  const i = t.indexOf(etikett);
  if (i < 0) return null;
  const rest = t.slice(i + etikett.length);
  const j = Math.min(...slut.map((s) => { const k = rest.indexOf(s); return k < 0 ? Infinity : k; }));
  return rest.slice(0, j === Infinity ? 200 : j).trim() || null;
};
const ETIKETTER = ["Typ:", "Tidigast belagt:", "Starkaste tidsperiod:", "Namnsdag ", "Delar namnsdag med:", "Namnsdag i finlandssvenska almanackan:", "Läs mer om namnsdagar", "Texten på sidan"];

let n = 0;
for (const l of lankar) {
  const sl = l.split("/").pop();
  if (onskade.length && !onskade.includes(sl)) continue;
  let h;
  try { h = await hamta(BAS + l); } catch (e) { console.log(`fel: ${sl} ${e.message}`); continue; }
  const t = text(h);
  const titel = (h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? "").replace(/<[^>]+>/g, "").trim();
  // Brödtexten står mellan "Aktivera Lyssna <namn>" och "Typ:".
  const a = t.indexOf("Aktivera Lyssna");
  const start = a >= 0 ? a + "Aktivera Lyssna".length : 0;
  const seg = t.slice(start, t.indexOf("Texten på sidan", start) > 0 ? t.indexOf("Texten på sidan", start) : start + 3000);
  const typI = seg.indexOf("Typ:");
  const brod = (typI > 0 ? seg.slice(0, typI) : seg).trim().replace(new RegExp(`^${titel}\\s+`), "");
  const efter = (e) => ETIKETTER.filter((x) => x !== e);
  const nd = seg.match(/Namnsdag (?!i finlandssvenska)([^]*?)(?=Delar namnsdag med:|Namnsdag i finlandssvenska|Läs mer om namnsdagar|$)/)?.[1]?.trim() ?? null;
  // Rubriken kan ha andra stavningar i parentes: "Oskar (Oscar)", "Noa(h)" → nyckel Oskar resp. Noa.
  const nyckel = (titel || sl).replace(/\s*\(.*\)\s*$/, "").replace(/\(.*\)$/, "").trim();
  const former = (titel.match(/\((.*)\)/)?.[1] ?? "").split(/,\s*/).map((x) => x.trim()).filter((x) => x && !/m\.fl\./.test(x));
  ut.namn[nyckel] = {
    url: BAS + l,
    former: former.length ? former : undefined,
    text: brod || null,
    typ: falt(seg, "Typ:", efter("Typ:")),
    tidigast: falt(seg, "Tidigast belagt:", efter("Tidigast belagt:")),
    starkast: falt(seg, "Starkaste tidsperiod:", efter("Starkaste tidsperiod:")),
    namnsdag: nd,
    delar: falt(seg, "Delar namnsdag med:", efter("Delar namnsdag med:")),
    finland: falt(seg, "Namnsdag i finlandssvenska almanackan:", efter("Namnsdag i finlandssvenska almanackan:")),
  };
  n++;
  if (n % 50 === 0) { console.log(`${n} namn`); skrivJson("isof-namn.json", ut); }
}
skrivJson("isof-namn.json", ut);
console.log(`Isof: ${n} namnsidor hämtade, ${Object.keys(ut.namn).length} i filen`);
