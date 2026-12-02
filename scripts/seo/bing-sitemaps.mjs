// Skickar in sitemap-index.xml för nätverkets sajter i Bing Webmaster Tools via API.
// Kräver BING_API_KEY i .env (Bing Webmaster → Inställningar → API-åtkomst). Nyckeln skrivs aldrig ut.
//   node --env-file=.env scripts/seo/bing-sitemaps.mjs          (visar bara läget)
//   node --env-file=.env scripts/seo/bing-sitemaps.mjs --skicka (skickar in det som saknas)
import { domainToASCII } from "node:url";
import { HUVUD } from "../drift/domaner.mjs";

const NYCKEL = process.env.BING_API_KEY;
if (!NYCKEL) { console.log("BING_API_KEY saknas i .env"); process.exit(1); }
const BAS = "https://ssl.bing.com/webmaster/api.svc/json";
const VARA = new Set(HUVUD.map((h) => h.ascii));
const skicka = process.argv.includes("--skicka");

async function api(metod, params = {}, kropp) {
  const q = new URLSearchParams({ ...params, apikey: NYCKEL });
  const r = await fetch(`${BAS}/${metod}?${q}`, {
    method: kropp ? "POST" : "GET",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: kropp && JSON.stringify(kropp),
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`${metod} ${r.status}: ${text.replaceAll(NYCKEL, "***").slice(0, 200)}`);
  return text ? JSON.parse(text).d : null;
}

const sajter = (await api("GetUserSites")) ?? [];
const egna = sajter.filter((s) => VARA.has(domainToASCII(new URL(s.Url).hostname)));
console.log(`Bing: ${sajter.length} sajter totalt, ${egna.length} av nätverkets ${VARA.size}.`);
for (const s of egna) {
  const host = domainToASCII(new URL(s.Url).hostname);
  const sm = `https://${host}/sitemap-index.xml`;
  const finns = ((await api("GetFeeds", { siteUrl: s.Url })) ?? []).map((f) => f.Url);
  const har = finns.some((u) => u.replace(/\/$/, "") === sm);
  let status = har ? "sitemap finns" : "sitemap saknas";
  if (!har && skicka) { await api("SubmitFeed", {}, { siteUrl: s.Url, feedUrl: sm }); status = "sitemap inskickad"; }
  console.log(`${host.padEnd(26)} ${s.IsVerified ? "verifierad" : "EJ verifierad"}  ${status}`);
}
const saknas = [...VARA].filter((d) => !egna.some((s) => domainToASCII(new URL(s.Url).hostname) === d));
if (saknas.length) console.log("Inte i Bing:", saknas.join(", "));
