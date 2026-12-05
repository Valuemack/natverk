import { absolut } from "../sajt.js";

export const GET = () => new Response(`User-agent: *\nAllow: /\n\nSitemap: ${absolut("/sitemap-index.xml")}\n`, {
  headers: { "Content-Type": "text/plain; charset=utf-8" },
});
