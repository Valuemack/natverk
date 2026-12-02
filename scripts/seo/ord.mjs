// Räknar ord i guidens brödtext (<article class="guide">) för byggda sidor. Exkluderar skript, stil och källistan.
//   node scripts/seo/ord.mjs sites/<sajt>/dist/<sökväg>/index.html [fler filer]
import { readFileSync } from "node:fs";
for (const f of process.argv.slice(2)) {
  const h = readFileSync(f, "utf8");
  const a = h.match(/<article class="guide"[^>]*>([\s\S]*?)<\/article>/)?.[1] ?? h.match(/<main[^>]*>([\s\S]*?)<\/main>/)?.[1] ?? "";
  const text = a.replace(/<section class="kallor"[\s\S]*?<\/section>/, "").replace(/<(script|style)[\s\S]*?<\/\1>/g, "").replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/g, " ");
  const ord = text.split(/\s+/).filter((w) => /[a-zåäö0-9]/i.test(w)).length;
  const h2 = (a.match(/<h2[\s>]/g) ?? []).length, h3 = (a.match(/<h3[\s>]/g) ?? []).length;
  const titel = h.match(/<title>([^<]*)/)?.[1] ?? "";
  console.log(`${String(ord).padStart(5)} ord  h2=${h2} h3=${h3}  titel(${titel.length})="${titel}"  ${f}`);
}
