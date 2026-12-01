// Lokal förhandsvisning av dist/ som Cloudflare Pages serverar den: /x -> dist/x.html (eller dist/x/index.html), 404.html annars.
//   node scripts/visa.mjs [port]
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../dist");
const PORT = Number(process.argv[2] ?? 4360);
const TYP = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8", ".png": "image/png", ".pbf": "application/x-protobuf" };
http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const kandidater = [path.join(DIST, p), path.join(DIST, p + ".html"), path.join(DIST, p, "index.html")];
  const fil = kandidater.find((f) => f.startsWith(DIST) && fs.existsSync(f) && fs.statSync(f).isFile());
  if (!fil) { res.writeHead(404, { "content-type": TYP[".html"] }); return res.end(fs.readFileSync(path.join(DIST, "404.html"))); }
  res.writeHead(200, { "content-type": TYP[path.extname(fil)] ?? "application/octet-stream" });
  fs.createReadStream(fil).pipe(res);
}).listen(PORT, () => console.log(`brevladorna.se lokalt: http://localhost:${PORT}`));
