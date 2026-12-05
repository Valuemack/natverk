// dagensbensinpris.se och de andra domänerna som föll i Google 25–28 nov 2026 är nedlagda (ägarens beslut 2026-12-04).
// Bygget för dem är scripts/nedlagd.mjs: varje adress ska svara 410, robots.txt ska tillåta genomsökning
// så att Google ser 410, och ingenting får omdirigera (301) till en ny domän.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, copyFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const skript = fileURLToPath(new URL("../../../scripts/nedlagd.mjs", import.meta.url));

test("nedlagd sajt svarar 410 på alla adresser och omdirigerar aldrig", async () => {
  const ut = join(mkdtempSync(join(tmpdir(), "nedlagd-")), "dist");
  execFileSync(process.execPath, [skript, ut]);
  assert.ok(!existsSync(join(ut, "_redirects")), "ingen _redirects");
  copyFileSync(join(ut, "_worker.js"), join(ut, "worker.mjs"));
  const w = (await import(pathToFileURL(join(ut, "worker.mjs")).href)).default;
  for (const p of ["/", "/stockholm/", "/diesel/", "/sitemap-index.xml"]) {
    const r = await w.fetch(new Request(`https://exempel.se${p}`));
    assert.equal(r.status, 410, p);
    assert.equal(r.headers.get("location"), null, p);
  }
  const robots = await w.fetch(new Request("https://exempel.se/robots.txt"));
  assert.equal(robots.status, 200);
  assert.match(await robots.text(), /Allow: \//);
  assert.deepEqual(JSON.parse(readFileSync(join(ut, "_routes.json"), "utf8")).include, ["/*"]);
});
