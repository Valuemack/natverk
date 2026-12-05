import { absolut } from "../konfig.js";
export const GET = () => new Response(`User-agent: *\nAllow: /\n\nSitemap: ${absolut("/sitemap-index.xml")}\n`, { headers: { "content-type": "text/plain; charset=utf-8" } });
