import { SAJT_URL } from "../sajt.js";

export const GET = () => new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL("/sitemap-index.xml", SAJT_URL).href}\n`, {
  headers: { "Content-Type": "text/plain; charset=utf-8" },
});
