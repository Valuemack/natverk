// Skriver ett underlag per testsida (frågor ur Search Console + badens källsidor ur data/simhallar.json)
// för faktainsamlingen till src/data/fordjupning/.
//   node sites/simhallar/scripts/seo/uppdrag-vag1.mjs <gsc-mapp> <val.json> <ut.json>
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const [mapp, valFil, ut] = process.argv.slice(2);
const SAJT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const data = JSON.parse(readFileSync(join(SAJT, "data/simhallar.json"), "utf8"));
const qp = JSON.parse(readFileSync(join(mapp, "gsc-query-page.json"), "utf8")).rader;
const val = JSON.parse(readFileSync(valFil, "utf8"));
const slug = (t) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const kommunSlug = (k) => slug(k);
const bad = (e) => ({ namn: e.namn, typ: e.typ, adress: [e.gatuadress, e.postnummer, e.ort].filter(Boolean).join(", ") || null, webb: e.webb, telefon: e.telefon,
  kallor: e.extra?.kalla_urls ?? [], bassanger: (e.extra?.bassanger ?? []).map((b) => [b.namn, b.langd_m && `${b.langd_m} m`, b.temp_c && `${b.temp_c} °C`].filter(Boolean).join(" ")),
  priser: e.extra?.priser ?? null });
const uppdrag = val.test.map((url) => {
  const p = new URL(url).pathname, d = p.split("/").filter(Boolean);
  const iKommun = data.filter((e) => e.kommun && kommunSlug(e.kommun) === d[0]);
  const fragor = qp.filter((r) => r.keys[1] === url).sort((a, b) => b.impressions - a.impressions).slice(0, 15)
    .map((r) => `${r.keys[0]} (${r.impressions} visn., plats ${r.position.toFixed(1)})`);
  const fil = d.join("--") + ".json";
  if (d.length === 1) return { url, typ: "kommun", fil, kommun: iKommun[0]?.kommun, fragor, bad: iKommun.map(bad) };
  const e = iKommun.find((x) => slug(x.namn) === d[1] || x.extra?.slug === d[1]) ?? null;
  return { url, typ: "enhet", fil, kommun: e?.kommun ?? d[0], fragor, bad: e ? [bad(e)] : [], andraIKommunen: iKommun.filter((x) => x !== e).map((x) => x.namn) };
});
writeFileSync(ut, JSON.stringify(uppdrag, null, 2));
for (const u of uppdrag) console.log(u.typ.padEnd(6), u.url.replace("https://simhallar.se", ""), u.bad.length, u.bad.map((b) => b.namn).join(" | ").slice(0, 100));
