import { abs } from "../konfig.js";

export const GET = () => new Response(`User-agent: *\nAllow: /\n\nSitemap: ${abs("/sitemap-index.xml")}\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
