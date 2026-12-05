// Bygger en "nedlagd" version av en sajt: varje adress svarar 410 Gone (borttagen för gott),
// utom robots.txt som tillåter genomsökning så att Google ser 410 och tar bort sidorna ur indexet.
// Ägarens beslut 2026-12-04: de sajter som föll i Google 25–28 nov tas ned. Koden finns kvar i
// sites/<sajt>/ och byggs om internt för nya domäner. Peka aldrig om gamla domäner till nya (ingen 301).
//   node scripts/nedlagd.mjs <utmapp>
import fs from "node:fs";
import path from "node:path";

const ut = process.argv[2];
if (!ut) throw new Error("Ange utmapp: node scripts/nedlagd.mjs <utmapp>");
fs.rmSync(ut, { recursive: true, force: true });
fs.mkdirSync(ut, { recursive: true });

const html = `<!doctype html><html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Sajten är nedlagd</title><style>body{font:18px/1.5 system-ui,sans-serif;max-width:36rem;margin:15vh auto;padding:0 1rem;color:#222;background:#fff}</style></head><body><h1>Sajten är nedlagd</h1><p>Den här webbplatsen finns inte längre.</p></body></html>`;

fs.writeFileSync(path.join(ut, "_worker.js"), `const HTML = ${JSON.stringify(html)};
export default {
  async fetch(req) {
    const u = new URL(req.url);
    if (u.pathname === "/robots.txt") return new Response("User-agent: *\\nAllow: /\\n", { headers: { "content-type": "text/plain; charset=utf-8" } });
    return new Response(req.method === "HEAD" ? null : HTML, { status: 410, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=3600" } });
  },
};
`);
fs.writeFileSync(path.join(ut, "_routes.json"), JSON.stringify({ version: 1, include: ["/*"], exclude: [] }));
fs.writeFileSync(path.join(ut, "index.html"), html);
console.log(`Nedlagd sajt byggd i ${ut}`);
