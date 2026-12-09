// Steg 21 (körs manuellt, inte i CI): hämtar prislistor från klinikernas egna webbplatser. Följer robots.txt, generisk UA, ~1 anrop/s per värd.
// Användning: node krypa.mjs <tandlakare.json> <referenspriser-2026.json> <utmapp>
import fs from "fs"; import path from "path"; import { execFileSync } from "child_process";
const [, , KLIN, REF, UT] = process.argv;
const UA = "TandprisInsamling/1.0 (+https://xn--tandlkarpriser-9hb.se/om/)";
const REFP = Object.fromEntries(JSON.parse(fs.readFileSync(REF, "utf8")).map((r) => [r.nr, r.allman]));
const KODER = new Set(["101","103","107","108","111","112","113","121","123","124","127","205","206","207","208","209","301","302","303","340","341","342","401","402","403","404","501","502","503","504","521","601","602","701","702","703","704","705","706","707","800","801","802","803","804","420","421","850","858","827","828","824","905"]);
fs.mkdirSync(path.join(UT, "pdf"), { recursive: true }); fs.mkdirSync(path.join(UT, "text"), { recursive: true });
const resfil = path.join(UT, "resultat.jsonl");
const klara = new Set(fs.existsSync(resfil) ? fs.readFileSync(resfil, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l).id) : []);
const kliniker = JSON.parse(fs.readFileSync(KLIN, "utf8")).filter((k) => k.webb && k.kedja !== "Folktandvården" && !klara.has(k.id)).slice(0, Number(process.env.MAX || 1e9));
console.log("att hämta", kliniker.length);

const sov = (ms) => new Promise((r) => setTimeout(r, ms));
const senast = new Map(); // värd -> tid
async function hamta(url, binar = false) {
  const u = new URL(url); const v = u.host;
  const slot = Math.max(Date.now(), (senast.get(v) || 0) + 1100); senast.set(v, slot);
  if (slot > Date.now()) await sov(slot - Date.now());
  const ac = new AbortController(); const to = setTimeout(() => ac.abort(), 20000);
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "sv" }, redirect: "follow", signal: ac.signal });
    const typ = r.headers.get("content-type") || "";
    if (!r.ok) return { status: r.status, url: r.url };
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > 15e6) return { status: "stor", url: r.url };
    return { status: 200, url: r.url, typ, buf, text: binar ? null : buf.toString("utf8") };
  } catch (e) { return { status: "fel:" + (e.name || e.message) }; } finally { clearTimeout(to); }
}
const robotsCache = new Map();
async function tillats(url) {
  const u = new URL(url); const bas = u.protocol + "//" + u.host;
  if (!robotsCache.has(bas)) {
    const r = await hamta(bas + "/robots.txt");
    const regler = [];
    if (r.status === 200 && !/<html/i.test(r.text.slice(0, 300))) {
      let grupp = false, iGrupp = false;
      for (const rad of r.text.split(/\r?\n/)) {
        const m = rad.replace(/#.*/, "").trim().match(/^([A-Za-z-]+)\s*:\s*(.*)$/); if (!m) continue;
        const f = m[1].toLowerCase(), v = m[2].trim();
        if (f === "user-agent") { if (!iGrupp) grupp = false; iGrupp = true; if (v === "*" || /tandpris/i.test(v)) grupp = true; }
        else { iGrupp = false; if (grupp && (f === "disallow" || f === "allow") && v) regler.push({ tillat: f === "allow", v }); }
      }
    } else if (r.status === 401 || r.status === 403) regler.push({ tillat: false, v: "/" });
    robotsCache.set(bas, regler);
  }
  const p = u.pathname + u.search; let bast = null;
  for (const r of robotsCache.get(bas)) {
    const re = new RegExp("^" + r.v.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\\$$/, "$"));
    if (re.test(p) && (!bast || r.v.length > bast.v.length || (r.v.length === bast.v.length && r.tillat))) bast = r;
  }
  return !bast || bast.tillat;
}
const text = (html) => html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<\/(td|th)>/gi, " | ").replace(/<\/(tr|p|li|div|h\d)>|<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, " ").replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&").replace(/&aring;/g, "å").replace(/&auml;/g, "ä").replace(/&ouml;/g, "ö").replace(/&Aring;/g, "Å").replace(/&Auml;/g, "Ä").replace(/&Ouml;/g, "Ö").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#8211;|&ndash;/g, "-").replace(/[ \t ]+/g, " ");
const PRIS = /(\d{1,2}[ .  ]\d{3}|\d{2,5})(?:[,.]00)?\s*(?:kr|:-|sek)\b/gi;
function priser(t) {
  const ut = {};
  for (const rad of t.split("\n")) {
    const m = rad.match(/(?:^|[\s|(])(\d{3})(?=[\s|.:)\-–])/);
    if (!m || !KODER.has(m[1])) continue;
    const kod = m[1]; const rest = rad.slice(m.index + m[0].length);
    const pr = [...rest.matchAll(PRIS)].map((x) => Number(x[1].replace(/\D/g, ""))).filter((n) => n >= 50);
    let vals = pr.length ? pr : [...rest.matchAll(/(?:\||\s)(\d{1,2}[  ]\d{3}|\d{3,5})\s*(?:\||$)/g)].map((x) => Number(x[1].replace(/\D/g, "")));
    vals = vals.filter((n) => n !== Number(kod));
    if (!vals.length) continue;
    const ref = REFP[kod]; if (!ref) continue;
    let p = vals.length >= 2 && vals[0] === ref && vals[1] !== ref ? vals[1] : vals[0];
    if (vals.length >= 2 && vals[1] === ref) p = vals[0];
    if (p < ref * 0.4 || p > ref * 2.5) continue;
    if (!(kod in ut)) ut[kod] = p;
  }
  return ut;
}
function lankar(html, bas) {
  const ut = [];
  for (const m of html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const txt = m[2].replace(/<[^>]+>/g, " ").toLowerCase(); const h = m[1];
    if (/pris|prislista|kostnad|avgift/.test(txt + " " + h.toLowerCase())) { try { ut.push(new URL(h, bas).href); } catch {} }
  }
  for (const m of html.matchAll(/["'](?:\.?\/)?([a-z0-9\-\/]*(?:pris|prislista|priser)[a-z0-9\-]*\/?)["']/gi)) { if (m[1].length < 60 && !/\.(js|css|png|jpe?g|svg|webp)$/i.test(m[1])) { try { ut.push(new URL("/" + m[1].replace(/^\//, ""), bas).href); } catch {} } }
  return [...new Set(ut)];
}
const GISSA = ["/priser", "/prislista", "/priser/", "/prislista/", "/tandvardspriser", "/vara-priser"];
async function sida(url, id, i) {
  if (!(await tillats(url))) return { url, robots: true };
  const r = await hamta(url, /\.pdf($|\?)/i.test(url));
  if (r.status !== 200) return { url, status: r.status };
  if (/pdf/i.test(r.typ) || /\.pdf($|\?)/i.test(url)) {
    const f = path.join(UT, "pdf", `${id}-${i}.pdf`); fs.writeFileSync(f, r.buf);
    try { const t = execFileSync("pdftotext", ["-layout", f, "-"], { encoding: "utf8", maxBuffer: 5e7 }); return { url: r.url, pdf: true, text: t.replace(/ {2,}/g, " | ") }; } catch { return { url: r.url, pdf: true, text: "" }; }
  }
  return { url: r.url, html: r.text, text: text(r.text) };
}
async function klinik(k) {
  let start = k.webb.trim(); if (!/^https?:/i.test(start)) start = "http://" + start;
  const res = { id: k.id, webb: start, hamtad: new Date().toISOString().slice(0, 10), kallor: [] };
  try {
    const hem = await sida(start, k.id, 0);
    if (hem.robots) { res.robots = true; return res; }
    if (!hem.text) { res.status = hem.status; return res; }
    let funna = priser(hem.text); if (Object.keys(funna).length >= 2) res.kallor.push({ url: hem.url, priser: funna });
    const kand = hem.html ? lankar(hem.html, hem.url).filter((u) => { try { const a = new URL(u).host.replace(/^www\./, ""), b = new URL(hem.url).host.replace(/^www\./, ""); return a === b || /\.pdf/i.test(u); } catch { return false; } }).slice(0, 4) : [];
    if (kand.length < 2) for (const g of GISSA) { const u = new URL(g, hem.url).href; if (!kand.includes(u) && kand.length < 4) kand.push(u); }
    let i = 1;
    for (const u of kand) {
      const s = await sida(u, k.id, i++);
      if (s.robots) { res.robotsDelvis = true; continue; }
      if (!s.text) continue;
      if (/\d\s*(kr|:-)/i.test(s.text)) fs.writeFileSync(path.join(UT, "text", `${k.id}-${i}.txt`), s.url + "\n" + s.text);
      if (res.sett?.has(s.url)) continue; (res.sett ||= new Set()).add(s.url);
      const p = priser(s.text);
      if (Object.keys(p).length >= 2) res.kallor.push({ url: s.url, pdf: !!s.pdf, priser: p });
      // en nivå till: prislista-PDF länkad från prissidan
      if (s.html && Object.keys(p).length < 2) for (const u2 of lankar(s.html, s.url).filter((x) => /\.pdf/i.test(x)).slice(0, 2)) {
        const s2 = await sida(u2, k.id, i++); if (s2.text) { const p2 = priser(s2.text); if (Object.keys(p2).length >= 2) res.kallor.push({ url: s2.url, pdf: true, priser: p2 }); }
      }
    }
  } catch (e) { res.fel = String(e).slice(0, 200); }
  return res;
}
const KO = [...kliniker]; let klart = 0;
async function arbetare() { while (KO.length) { const k = KO.shift(); const r = await klinik(k); fs.appendFileSync(resfil, JSON.stringify(r) + "\n"); if (++klart % 50 === 0) console.log(klart, new Date().toISOString()); } }
await Promise.all(Array.from({ length: 20 }, arbetare));
console.log("klart", klart);
