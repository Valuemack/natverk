import fs from "fs";
const p = JSON.parse(fs.readFileSync("full/priser.json", "utf8"));
const UA = "TandprisInsamling/1.0 (+https://xn--tandlkarpriser-9hb.se/om/)";
const AI = /claudebot|claude-user|claude-searchbot|anthropic-ai|claude-web/i;
const urls = new Map();
for (const [id, v] of Object.entries(p)) for (const x of Object.values(v)) { const u = new URL(x.url); const b = u.protocol + "//" + u.host; (urls.get(b) ?? urls.set(b, { ids: new Set(), paths: new Set() }).get(b)).ids.add(id); urls.get(b).paths.add(u.pathname); }
const spärr = {};
for (const [bas, info] of urls) {
  await new Promise((r) => setTimeout(r, 300));
  let t = ""; try { const r = await fetch(bas + "/robots.txt", { headers: { "User-Agent": UA } }); if (r.ok) t = await r.text(); } catch {}
  const grupper = []; let cur = null, iUa = false;
  for (const rad of t.split(/\r?\n/)) { const m = rad.replace(/#.*/, "").trim().match(/^([\w-]+)\s*:\s*(.*)$/); if (!m) continue; const f = m[1].toLowerCase(), v = m[2].trim();
    if (f === "user-agent") { if (!iUa) { cur = { ua: [], dis: [] }; grupper.push(cur); } cur.ua.push(v); iUa = true; } else { iUa = false; if (cur && f === "disallow" && v) cur.dis.push(v); } }
  const blockerar = grupper.some((g) => g.ua.some((u) => AI.test(u)) && [...info.paths].some((pa) => g.dis.some((d) => pa.startsWith(d.replace(/\*.*$/, "")))));
  if (blockerar) for (const id of info.ids) spärr[id] = bas;
}
fs.writeFileSync("full/ai-sparr.json", JSON.stringify(spärr, null, 1));
console.log("värdar", urls.size, "kliniker med AI-spärr", Object.keys(spärr).length, [...new Set(Object.values(spärr))]);
