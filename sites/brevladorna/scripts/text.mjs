// Gemensam textanalys för unikhetstesterna (scripts/unikhet.mjs och scripts/mot-postabrev.mjs).
import fs from "node:fs";
import path from "node:path";

// Minimal tokenisering av Reacts välformade statiska HTML.
const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
const BLOCK = new Set(["p", "li", "h1", "h2", "h3", "h4", "h5", "h6", "dd", "dt", "div", "section", "figcaption", "summary", "nav", "ul", "ol", "dl", "article", "aside", "header", "footer", "figure", "blockquote", "form", "label", "button"]);
const HOPPA = new Set(["script", "style", "table", "svg", "noscript", "template"]);
const avkoda = (s) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&nbsp;|&#160;/g, " ");

export function brodtext(html, { hoppaGemensam = true } = {}) {
  const block = [];
  let cur = "";
  const stack = [];
  let hoppaDjup = 0;
  const re = /<(\/?)([a-zA-Z0-9]+)([^>]*?)(\/?)>|([^<]+)/g;
  let m;
  const bryt = () => { if (cur.trim()) block.push(cur.replace(/\s+/g, " ").trim()); cur = ""; };
  while ((m = re.exec(html))) {
    if (m[5] !== undefined) { if (!hoppaDjup) cur += avkoda(m[5]); continue; }
    const [, slut, tagg0, attr, sjalv] = m;
    const tagg = tagg0.toLowerCase();
    if (!slut) {
      if (VOID.has(tagg) || sjalv) { if (tagg === "br" && !hoppaDjup) cur += " "; continue; }
      const hoppa = HOPPA.has(tagg) || (hoppaGemensam ? /data-mall="gemensam"|data-lista="platser"/ : /data-lista="platser"/).test(attr) || /aria-hidden="true"/.test(attr) || /class="[^"]*\bhidden\b/.test(attr);
      stack.push({ tagg, hoppa });
      if (hoppa) hoppaDjup++;
      if (BLOCK.has(tagg) && !hoppaDjup) bryt();
    } else {
      // stäng till närmaste matchande tagg
      while (stack.length) {
        const s = stack.pop();
        if (s.hoppa) hoppaDjup--;
        if (s.tagg === tagg) break;
      }
      if (BLOCK.has(tagg) && !hoppaDjup) bryt();
    }
  }
  bryt();
  return block;
}

export function meningar(html, namn, val) {
  const ut = [];
  for (const b0 of brodtext(html, val)) {
    // Förkortningar avslutar inte en mening ("kl. 16", "t.ex.", "ca.").
    const b = b0.replace(/\b(kl|ca|t\.ex|bl\.a|st|nr|resp|jfr|tel)\. /g, "$1._");
    for (const s of b.split(/(?<=[.!?])\s+(?=[A-ZÅÄÖ0-9"§(])/u)) {
      const t = utanNamn(s.trim(), namn);
      if ((t.match(/[\p{L}\p{N}§]+/gu) ?? []).length >= 3) ut.push(t);
    }
  }
  return ut;
}


export const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export const utanNamn = (text, namnRe) => text.replace(namnRe, "§");
export const lasJson = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : []);

/** Regex för alla kommun-, läns- och ortnamn (byts mot § innan meningar jämförs). */
export function namnRegex(data, kommun) {
  const kommuner = lasJson(path.join(data, "kommuner.json"));
  const lan = lasJson(path.join(data, "lan.json"));
  const namn = new Set([...kommuner.map((k) => k.namn), ...lan.map((l) => l.namn), ...lan.map((l) => l.namn.replace(/s? län$/, ""))]);
  for (const k of kommun ? [kommun] : kommuner) {
    for (const o of k.orter ?? []) namn.add(o.namn);
    if (kommun) {
      for (const b of lasJson(path.join(data, "brevlador", `${k.kommunkod}.json`))) if (b.ort) namn.add(b.ort);
      for (const o of lasJson(path.join(data, "ombud", `${k.kommunkod}.json`))) if (o.ort) namn.add(o.ort);
    }
  }
  const alla = [...namn].filter((n) => n && n.length >= 2).sort((a, b) => b.length - a.length);
  return new RegExp(`(?<![\\p{L}])(?:${alla.map(escRe).join("|")})(?=s?(?![\\p{L}]))`, "gu");
}

/** Innehållet i <main> på en byggd sida i dist/. */
export function huvudinnehall(fil) {
  const h = fs.readFileSync(fil, "utf8");
  return /<main[^>]*>([\s\S]*)<\/main>/.exec(h)?.[1] ?? h;
}
