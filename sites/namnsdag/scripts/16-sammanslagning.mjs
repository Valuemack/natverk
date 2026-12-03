// Sammanslagning efter Search Console (ägaren 2026-12-03, natverk/scripts/seo/REGLER-AGENTER.md):
//   Namnsidor med egna visningar de senaste 90 dagarna behålls och förstärks. Namnsidor utan egen efterfrågan slås ihop
//   med en starkare sida där innehållet finns kvar – almanacksnamn med sin datumsida (eget avsnitt #slug med namnets
//   fakta), namn utan namnsdag med sin rad på /namn-utan-namnsdag/ (#slug) när raden bär allt sidan hade.
//   Test- och kontrollsidor i seo-test.json och namn vars målsida är en sådan sida rörs inte.
//
//   node scripts/16-sammanslagning.mjs [--gsc fil.json] [--urval 02-14,08-21] [--torr]
//     --gsc    läs Search Console-data från fil ({ start, slut, sidor: [{ keys:[url], impressions, clicks, position }] })
//              i stället för att hämta via natverk/scripts/seo/gsc.mjs
//     --urval  genomför bara sammanslagningen för almanacksnamn med de här datumen (steg 1: test på ett litet urval)
//     --torr   skriv bara förslaget, inte data/sammanslagning-gsc.json
// Skriver: sammanslagning-forslag.csv (alla namnsidor, beslut och skäl), data/sammanslagning-gsc.json (det som genomförs,
// läses av src/site.js) och sammanslagning-utford.csv (fran;till;skal).
process.env.NAMNSDAG_FORE_GSC = "1"; // räkna på sajten som den var före sammanslagningen
import { register } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { ROT } from "./lib.mjs";

process.chdir(ROT);
register("./test/json-hook.mjs", pathToFileURL(join(ROT, "/")));
const arg = process.argv.slice(2);
const flagga = (n) => { const i = arg.indexOf(n); return i < 0 ? null : arg[i + 1]; };
const S = await import("../src/site.js");
const N = await import("../src/lib/namndata.js");
const { NAMNSIDOR, sidNamn } = await import("../src/lib/namnsidor.js");
const { isof } = await import("../src/lib/vag1.js");

const SAJT = "sc-domain:namnsdagaridag.se";
const DAGAR = 90;
let gsc;
if (flagga("--gsc")) gsc = JSON.parse(readFileSync(flagga("--gsc"), "utf8"));
else {
  const { gsc: anrop } = await import(pathToFileURL(join(ROT, "../../scripts/seo/gsc.mjs")).href);
  const iso = (d) => d.toISOString().slice(0, 10);
  const slut = new Date(Date.now() - 864e5), start = new Date(slut - DAGAR * 864e5);
  const sidor = [];
  for (let s = 0; ; s += 25000) {
    const j = await anrop(`sites/${encodeURIComponent(SAJT)}/searchAnalytics/query`, { startDate: iso(start), endDate: iso(slut), dimensions: ["page"], rowLimit: 25000, startRow: s, dataState: "all" });
    sidor.push(...(j.rows ?? []));
    if ((j.rows ?? []).length < 25000) break;
  }
  gsc = { start: iso(start), slut: iso(slut), sidor };
}
const visn = new Map(gsc.sidor.map((r) => [new URL(r.keys[0]).pathname, r]));
const TEST = JSON.parse(readFileSync("seo-test.json", "utf8"));
// Testgruppen för den här sammanslagningen räknas inte (dess sidor är resultatet, inte förutsättningen).
const fryst = new Set(TEST.filter((t) => t.namn !== "sammanslagning-gsc").flatMap((t) => [...t.test, ...t.kontroll]).map((u) => new URL(u).pathname));
const urval = flagga("--urval")?.split(",") ?? null;
// Ord i huvudinnehållet per namnsida efter omskrivningen (data/namnsidor-ord.json, uppmätt i bygget 2026-12-03). En sida
// utan efterfrågan som då har under MIN_ORD ord är tunn och slås ihop, med sina fakta som avsnitt på målsidan.
const MIN_ORD = 350;
const ORD = (() => { try { return JSON.parse(readFileSync(join("data", "namnsidor-ord.json"), "utf8")).ord; } catch { return {}; } })();

// Beslut 2026-12-03 (samordnaren): sidor med bara 1–2 visningar som efter omskrivningen har under MIN_ORD ord och inga
// fler belagda fakta slås ihop – en tunn sida väger tyngre på sajtnivå än enstaka visningar.
const TUNNA_MED_VISNINGAR = new Set(["Åse", "Elton", "Elvy", "Katarzyna", "Lars-Göran"]);

const rader = [];
for (const s of NAMNSIDOR) {
  const namn = sidNamn(s), url = `/namn/${s.slug}/`, g = visn.get(url);
  const b = {
    scb: (N.scb(namn)?.tilltal ?? 0) > 0,
    isof: s.typ === "namn" && !!isof(namn),
    betydelse: !!N.ursprung(namn),
    personer: N.kandaPersoner(namn).length >= 3,
    nyfodda: N.nyfodda(namn).filter((r) => r.x > 0).length >= 3,
    utland: N.utlandskaDagar(namn).length > 0,
    stavningar: N.stavningarPaSida(namn).length > 0,
  };
  const fakta = Object.entries(b).filter(([, v]) => v).map(([k]) => k).join(" ");
  const mal = s.typ === "namn" ? `${S.dagHref(s.n.datum)}#${s.slug}` : s.typ === "utan" ? `/namn-utan-namnsdag/#${s.slug}` : `/namn/${s.n.slug}/#${s.slug}`;
  let beslut, skal;
  if (TUNNA_MED_VISNINGAR.has(namn) && !fryst.has(url)) [beslut, skal] = ["slå ihop", `${g?.impressions ?? 0} visningar men under ${MIN_ORD} ord efter omskrivningen och inga fler belagda fakta (beslut 2026-12-03); namnets fakta blir ett avsnitt på målsidan`];
  else if (g?.impressions > 0) [beslut, skal] = ["behåll", "egen efterfrågan i Search Console – förstärks"];
  else if (fryst.has(url)) [beslut, skal] = ["behåll", "test- eller kontrollsida i seo-test.json"];
  else if (fryst.has(mal.split("#")[0])) [beslut, skal] = ["behåll", "målsidan är test- eller kontrollsida i seo-test.json"];
  else if (s.typ === "namn" && s.n.fran > S.AR) [beslut, skal] = ["behåll", `nytt namn i almanackan från ${s.n.fran}`];
  else if (s.typ === "namn") [beslut, skal] = ["slå ihop", "ingen efterfrågan; datumsidan får namnets fakta som eget avsnitt"];
  else if (s.typ === "utan" && !b.stavningar && ORD[url] < MIN_ORD) [beslut, skal] = ["slå ihop", `ingen efterfrågan och ${ORD[url]} ord efter omskrivningen; namnets fakta blir ett avsnitt på /namn-utan-namnsdag/`];
  else if (s.typ === "utan" && !b.betydelse && !b.personer && !b.utland && !b.stavningar) [beslut, skal] = ["slå ihop", "ingen efterfrågan; raden på /namn-utan-namnsdag/ bär sidans fakta (antal, kön, nyfödda, dag att fira)"];
  else [beslut, skal] = ["behåll", "ingen efterfrågan, men egen belagd fakta (betydelse, kända personer, andra länder eller stavningar) som ingen målsida bär – rapporteras"];
  rader.push({ url, namn, typ: s.typ, visningar: g?.impressions ?? 0, klick: g?.clicks ?? 0, position: g ? g.position.toFixed(1).replace(".", ",") : "", fakta, beslut, mal: beslut === "slå ihop" ? mal : "", skal, datum: s.n.datum });
}
const csv = (rs, kol) => [kol.join(";"), ...rs.map((r) => kol.map((k) => String(r[k] ?? "").replace(/;/g, ",")).join(";"))].join("\n") + "\n";
writeFileSync("sammanslagning-forslag.csv", csv(rader, ["url", "namn", "typ", "visningar", "klick", "position", "fakta", "beslut", "mal", "skal"]));
const ihop = rader.filter((r) => r.beslut === "slå ihop" && (!urval || (r.typ === "namn" && urval.includes(r.datum))));
console.log(`Search Console ${gsc.start}–${gsc.slut}: ${rader.length} namnsidor, ${rader.filter((r) => r.visningar > 0).length} med visningar.`);
console.log(`Förslag: slå ihop ${rader.filter((r) => r.beslut === "slå ihop").length}, behåll ${rader.filter((r) => r.beslut === "behåll").length}. Genomförs nu: ${ihop.length}${urval ? ` (urval ${urval.join(", ")})` : ""}.`);
if (!arg.includes("--torr")) {
  writeFileSync(join("data", "sammanslagning-gsc.json"), JSON.stringify({
    kalla: `Search Console ${gsc.start}–${gsc.slut} (${DAGAR} dagar), scripts/16-sammanslagning.mjs`,
    urval: urval ?? "alla",
    namn: Object.fromEntries(ihop.map((r) => [r.namn, { typ: r.typ, mal: r.mal }])),
  }, null, 1) + "\n");
  writeFileSync("sammanslagning-utford.csv", csv(ihop.map((r) => ({ fran: r.url, till: r.mal, skal: r.skal })), ["fran", "till", "skal"]));
}
