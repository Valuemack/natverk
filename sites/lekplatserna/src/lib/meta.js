// Meta-beskrivningar (2026-12-11, granskning omg 2): byggs av hela satser i prioritetsordning, så att texten aldrig kapas
// mitt i ett ord. Första satsen kortas vid listgräns (", ") om den ensam är för lång. Fyll på med sidans egna siffror tills
// texten är minst cirka 120 tecken, men aldrig över max (158).
export function metaAv(delar, { max = 158, mal = 130 } = {}) {
  const d = delar.filter(Boolean).map((x) => String(x).replace(/\s+/g, " ").trim());
  if (!d.length) return "";
  let t = d[0];
  while (t.length > max && /, [^,]+([.:])?$/.test(t)) t = t.replace(/, [^,]+?([.:]?)$/, "$1");
  if (t.length > max) t = t.slice(0, max - 1).replace(/[\s,;:–-]+\S*$/, "") + ".";
  for (const x of d.slice(1)) {
    if (t.length >= mal) break;
    if ((t + " " + x).length <= max) t += " " + x;
  }
  return t;
}
