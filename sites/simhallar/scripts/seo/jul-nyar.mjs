// Bygger data/jul-nyar-2026.json: badens egna publicerade tider för jul och nyår 2026/27, ur fältet
// extra.avvikande_tider i data/simhallar.json (avläst från badens och kommunernas sidor). Inget hämtas på nytt.
// Regler: bara dagar som badet själv anger; rader där veckodagen inte stämmer med 2026/27 räknas som fjolårets
// och tas bort; har ett bad bara fjolårets rader tas badet bort. Anger sidan flera tider samma dag (till exempel
// för gym eller relax) visas den första och dagen märks "flera". Meningar som inte går att tolka säkert är
// handlästa i HAND nedan, med badets egen formulering som grund.
// Kör: node scripts/seo/jul-nyar.mjs (från sites/simhallar)
import { readFileSync, writeFileSync } from "node:fs";

const DATA = JSON.parse(readFileSync("data/simhallar.json", "utf8"));
const DAGAR = ["d23", "d24", "d25", "d26", "d31", "d01", "d06"];
const DATUM = { d23: "2026-12-23", d24: "2026-12-24", d25: "2026-12-25", d26: "2026-12-26", d31: "2026-12-31", d01: "2027-01-01", d06: "2027-01-06" };

// Handlästa: badets text är en mening eller ett datumspann. Värdena återger exakt det sidan säger.
const S = "stängt";
const HAND = {
  "osm-node-2271651113": { d26: "11.00–15.00", d06: "11.00–15.00" }, // Arvika: annandag jul och trettondag jul kl 11–15
  "web-1460-simhallen-i-bengtsfors": { d24: S, d25: S, d26: S, d31: S, d01: S }, // 24–27 dec och 31 dec–3 jan stängt
  "web-1382-klitterbadet": { d24: S, d25: S, d31: S, d01: S, d06: "09.00–15.30" }, // stängt fyra dagar; trettondagen simhall 9–15.30
  "osm-way-453769887": { d23: "10.00–17.00", d06: "10.00–17.00" }, // Odenbadet: 23 dec och trettondedag jul 10–17
  "osm-way-1417573733": { d24: S, d25: S, d26: S, d31: S, d01: S, d06: S }, // Hällefors: julafton, nyårsafton och alla röda dagar stängt
  "osm-way-335899280": { d23: "09.00–18.00", d24: S, d25: S, d26: "09.00–18.00", d31: S, d01: S, d06: "09.00–18.00" }, // Hylliebadet
  "osm-way-492620276": { d24: S, d25: S, d31: S, d01: S }, // Sjöbo: stängt julafton, juldagen, nyårsafton, nyårsdagen
  "osm-way-25016662": { d24: "06.30–13.00", d31: "06.30–13.00" }, // Fyrishov
  "osm-way-475819848": { d23: S, d24: S, d25: S, d26: S, d31: S }, // Alfta: stängd till och med 31/12 2026
  "web-1273-lonsboda-simhall": { d23: S, d24: S, d25: S, d26: S, d31: S, d01: S, d06: S },
  "web-1273-osby-simhall": { d24: S, d25: S, d26: S, d31: S, d01: S, d06: S },
  "osm-way-620143559": { d23: S, d24: S, d25: S, d26: S, d31: S, d01: S, d06: S }, // Ekängsbadet: 23/12–26/12, 31/12–1/1 och 6/1 stängt
  "osm-node-9152780384": { d23: "stänger 18.00", d24: S, d25: S, d26: "10.00–14.00", d01: S, d06: "10.00–14.00" }, // Värnamo: simhallens tider (inte receptionens)
};
// Inte med: bara relaxavdelningen (Medevi), bara vissa aktiviteter (Alnöbadet), inga helgdagar (övriga).
const UTESLUT = new Set(["osm-way-1536649596", "web-2281-alnobadet"]);

const VECKODAG = { söndag: 0, måndag: 1, tisdag: 2, onsdag: 3, torsdag: 4, fredag: 5, lördag: 6 };
const MAN = { dec: 12, december: 12, jan: 1, januari: 1 };
const nyckel = (dag, man) => (man === 12 ? { 23: "d23", 24: "d24", 25: "d25", 26: "d26", 31: "d31" }[dag] : man === 1 ? { 1: "d01", 6: "d06" }[dag] : null) ?? null;
const DATUM_RE = /\b(\d{1,2})\s*\/\s*(\d{1,2})\b|\b(\d{1,2})(?::?[ae])?\s+(dec|december|jan|januari)\b/gi;
const datumI = (s) => [...s.matchAll(DATUM_RE)].map((m) => (m[1] ? { dag: +m[1], man: +m[2] } : { dag: +m[3], man: MAN[m[4].toLowerCase()] }));
function dagFranNamn(s) {
  const t = s.toLowerCase();
  if (/(dag(en)?|dagen) (före|innan) julafton|lillejulafton|uppes?itt?ar/.test(t)) return "d23";
  if (/(före|innan) (nyårsafton|trettondag)|trettondagsafton|trettonafton/.test(t)) return null;
  if (/julafton/.test(t)) return "d24";
  if (/juldag/.test(t)) return "d25";
  if (/annandag jul/.test(t)) return "d26";
  if (/nyårsafton/.test(t)) return "d31";
  if (/nyårs ?dag/.test(t)) return "d01";
  if (/trettond/.test(t)) return "d06";
  return null;
}
const tid = (h, m) => `${String(+h).padStart(2, "0")}.${m ?? "00"}`;
function varde(s0) {
  const kandidater = [];
  const till = s0.match(/öppet till (\d{1,2})[.:](\d{2}) \(som senast\)/i);
  if (till) kandidater.push({ i: till.index, v: `öppet till senast ${tid(till[1], till[2])}` });
  // Parenteser är tillägg om kafé, kassa eller avdelning – inte badets tider.
  const ren = s0.replace(DATUM_RE, " ").replace(/\([^)]*\)/g, " ");
  for (const m of ren.matchAll(/(kl(?:ockan|\.)?\s*)?\b(\d{1,2})(?:[.:](\d{2}))?\s*[-–]\s*(\d{1,2})(?:[.:](\d{2}))?\b/gi)) {
    if (!(m[3] || m[5] || m[1])) continue;
    if (+m[2] > 24 || +m[4] > 24) continue;
    kandidater.push({ i: m.index, v: `${tid(m[2], m[3])}–${tid(m[4], m[5])}` });
  }
  for (const m of ren.matchAll(/stäng(t|d|da)\b/gi)) {
    if (/stänger/i.test(ren.slice(m.index, m.index + 8))) continue;
    kandidater.push({ i: m.index, v: "stängt" });
  }
  const st = ren.match(/(?<!kassan )stänger\s*(?:kl(?:ockan|\.)?\s*)?(\d{1,2})[.:](\d{2})/i);
  if (st) kandidater.push({ i: st.index, v: `stänger ${tid(st[1], st[2])}` });
  if (!kandidater.length && /(^|[\s:])öppet(?![\p{L}])/iu.test(ren)) kandidater.push({ i: 0, v: "öppet" });
  kandidater.sort((a, b) => a.i - b.i);
  return { v: kandidater[0]?.v ?? null, flera: new Set(kandidater.map((k) => k.v)).size > 1 };
}
function veckodagStammer(s) {
  const vd = s.toLowerCase().match(/\b(måndag|tisdag|onsdag|torsdag|fredag|lördag|söndag)\b/);
  const d = datumI(s)[0];
  if (!vd || !d || !(d.man === 12 || d.man === 1)) return null;
  const ar = d.man === 12 ? 2026 : 2027;
  return new Date(Date.UTC(ar, d.man - 1, d.dag)).getUTCDay() === VECKODAG[vd[1]];
}
const kallaUrl = (e) => { const u = e.extra.kalla_urls ?? []; return u.find((x) => /oppet|tider/i.test(x)) ?? u.find((x) => !/e-srv\.se/.test(x)) ?? u[0] ?? e.webb; };

const ut = [], bort = [];
for (const e of DATA) {
  const text = e.extra?.avvikande_tider;
  if (!text || UTESLUT.has(e.id)) continue;
  let dagar = {};
  if (HAND[e.id]) dagar = Object.fromEntries(Object.entries(HAND[e.id]).map(([k, v]) => [k, { v, flera: false }]));
  else {
    const seg = text.split(/;\s*/).map((s) => s.trim()).filter(Boolean);
    const vd = seg.map(veckodagStammer);
    if (vd.some((x) => x !== null) && vd.every((x) => x !== true)) { bort.push(`${e.namn} (${e.kommun}): veckodagarna gäller ett tidigare år`); continue; }
    seg.forEach((s, i) => {
      if (vd[i] === false || /\(2027\)/.test(s) && /dec/i.test(s)) return;
      const d = datumI(s)[0];
      const k = (d && nyckel(d.dag, d.man)) ?? (d ? null : dagFranNamn(s));
      if (!k) return;
      const { v, flera } = varde(s);
      if (!v) return;
      if (!dagar[k]) dagar[k] = { v, flera };
      else if (dagar[k].v !== v) dagar[k].flera = true;
    });
  }
  if (!Object.keys(dagar).length) continue;
  ut.push({ id: e.id, namn: e.namn, kommun: e.kommun, lan: e.lan, kalla: kallaUrl(e), avlast: e.extra.senast_kontrollerad, dagar: Object.fromEntries(DAGAR.filter((k) => dagar[k]).map((k) => [k, dagar[k]])) });
}
ut.sort((a, b) => a.lan.localeCompare(b.lan, "sv") || a.kommun.localeCompare(b.kommun, "sv") || a.namn.localeCompare(b.namn, "sv"));
writeFileSync("data/jul-nyar-2026.json", JSON.stringify({ skapad: new Date().toISOString().slice(0, 10), datum: DATUM, bad: ut, borttagna: bort }, null, 2));
console.log(`${ut.length} bad i ${new Set(ut.map((x) => x.lan)).size} län; borttagna: ${bort.join(" | ") || "inga"}`);
