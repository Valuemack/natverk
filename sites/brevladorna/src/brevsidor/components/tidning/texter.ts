// Löptexterna: en fil per sida i src/content/brevsidor/texter/<fil>.json (filnamn = sajtens sökväg med "/" -> "__",
// startsidan "index"). Texten är skriven för just den sidan ur sidans faktablad (faktablad.ts), med Christofer från
// brevladorna.se som avsändare. Bygget stoppar om en siffra i texten inte finns i faktabladet, så att texten aldrig
// säger något annat än tabellerna och korten (regeln om att siffror ska stämma mellan sidor).
import type { Blad } from "./faktablad";

export type Stycke = { rubrik?: string; text: string };
export type Text = { path: string; skrivet: string; ingress: string; stycken: Stycke[] };

const filer = import.meta.glob<Text>("/src/content/brevsidor/texter/*.json", { eager: true, import: "default" });
const PER_PATH = new Map<string, Text>(Object.values(filer).filter((t) => t && t.path).map((t) => [t.path, t]));

export const textFor = (sajtPath: string): Text | null => PER_PATH.get(sajtPath) ?? null;

/** Siffertoken: "1 234", "5,8", "16:00", "23". Mellanslag i tusental kan vara vanligt eller hårt. */
const TAL = /\d{1,3}(?:[  ]\d{3})+(?:,\d+)?|\d+(?::\d{2}|,\d+)?/g;
const norm = (s: string) => s.replace(/[  ]/g, " ");
/** Små tal och årtal som får stå utan att finnas i bladet (räkneord, "kl. 16", "2026"). */
const FRIA = new Set(["1", "2", "3", "4", "5", "10", "12", "16", "2024", "2025", "2026", "2027", "100"]);

export function tillatnaTal(b: Blad): Set<string> {
  const s = new Set<string>(FRIA);
  const ta = (x: string) => { for (const m of norm(x).matchAll(TAL)) { s.add(m[0]); s.add(m[0].replace(/:00$/, "")); } };
  for (const [k, v] of Object.entries(b.fakta)) { ta(k); ta(v); }
  for (const l of Object.values(b.listor ?? {})) for (const x of l) ta(x);
  return s;
}

/** Siffror i texten som inte finns i bladet. */
export function felaktigaTal(t: Text, b: Blad): string[] {
  const ok = tillatnaTal(b);
  const all = [t.ingress, ...t.stycken.flatMap((x) => [x.rubrik ?? "", x.text])].map(norm).join("\n");
  return [...new Set([...all.matchAll(TAL)].map((m) => m[0]).filter((x) => !ok.has(x)))];
}
