// Search Console API med tjänstkonto. Nyckeln läses från .hemligt/gsc.json (eller GSC_NYCKEL) och skrivs aldrig ut.
// Användning:
//   node scripts/seo/gsc.mjs sajter
//   node scripts/seo/gsc.mjs fragor <sajt-url> [dagar=28] [rader=1000]   -> JSON till stdout
import { readFileSync } from "node:fs";
import { createSign } from "node:crypto";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";

const ROT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const NYCKEL = process.env.GSC_NYCKEL || join(ROT, ".hemligt", "gsc.json");
const b64 = (s) => Buffer.from(s).toString("base64url");

let token;
async function hamtaToken() {
  if (token && token.utgar > Date.now() + 60_000) return token.v;
  const k = JSON.parse(readFileSync(NYCKEL, "utf8"));
  const nu = Math.floor(Date.now() / 1000);
  const huvud = b64(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const krav = b64(JSON.stringify({
    iss: k.client_email, scope: "https://www.googleapis.com/auth/webmasters",
    aud: "https://oauth2.googleapis.com/token", iat: nu, exp: nu + 3600,
  }));
  const sign = createSign("RSA-SHA256").update(`${huvud}.${krav}`).sign(k.private_key, "base64url");
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${huvud}.${krav}.${sign}` }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`Inloggning misslyckades: ${j.error} ${j.error_description ?? ""}`);
  token = { v: j.access_token, utgar: Date.now() + j.expires_in * 1000 };
  return token.v;
}

export async function gsc(sokvag, kropp, metod) {
  const r = await fetch(`https://searchconsole.googleapis.com/webmasters/v3/${sokvag}`, {
    method: metod ?? (kropp ? "POST" : "GET"),
    headers: { authorization: `Bearer ${await hamtaToken()}`, ...(kropp && { "content-type": "application/json" }) },
    body: kropp && JSON.stringify(kropp),
  });
  const text = await r.text();
  const j = text ? JSON.parse(text) : {};
  if (!r.ok) throw new Error(`${r.status}: ${j.error?.message ?? JSON.stringify(j)}`);
  return j;
}

export const sajter = async () => (await gsc("sites")).siteEntry ?? [];

const iso = (d) => d.toISOString().slice(0, 10);
export async function fragor(sajt, dagar = 28, rader = 1000, dimensioner = ["query", "page"]) {
  const slut = new Date(Date.now() - 2 * 864e5), start = new Date(slut - dagar * 864e5);
  const j = await gsc(`sites/${encodeURIComponent(sajt)}/searchAnalytics/query`, {
    startDate: iso(start), endDate: iso(slut), dimensions: dimensioner, rowLimit: rader, dataState: "all",
  });
  return j.rows ?? [];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [kom, sajt, dagar, rader] = process.argv.slice(2);
  if (kom === "sajter") {
    for (const s of await sajter()) console.log(`${s.permissionLevel.padEnd(22)} ${s.siteUrl}`);
  } else if (kom === "fragor" && sajt) {
    console.log(JSON.stringify(await fragor(sajt, Number(dagar) || 28, Number(rader) || 1000), null, 1));
  } else {
    console.log("node scripts/seo/gsc.mjs sajter | fragor <sajt-url> [dagar] [rader]");
  }
}
