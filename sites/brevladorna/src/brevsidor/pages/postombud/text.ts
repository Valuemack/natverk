/** Lägger till den första tillägget som ger 140–160 tecken (eller det längsta som ryms). */
export function fyll(s: string, tillagg: string[]): string {
  if (s.length >= 140) return s;
  const passar = tillagg.map((t) => `${s} ${t}`).filter((x) => x.length <= 160);
  return passar.find((x) => x.length >= 140) ?? passar.sort((a, b) => b.length - a.length)[0] ?? s;
}

/** Description på högst 160 tecken: kortas vid ett ordslut och avslutas med punkt. */
export function beskr(s: string): string {
  if (s.length <= 160) return s;
  const kort = s.slice(0, 159);
  return kort.slice(0, kort.lastIndexOf(" ")).replace(/[,:;–\s]+$/, "") + ".";
}
