/** Lägger till den första tillägget som ger 140–160 tecken (eller det längsta som ryms). */
export function fyll(s: string, tillagg: string[]): string {
  if (s.length >= 140) return s;
  const passar = tillagg.map((t) => `${s} ${t}`).filter((x) => x.length <= 160);
  return passar.find((x) => x.length >= 140) ?? passar.sort((a, b) => b.length - a.length)[0] ?? s;
}

/** Description på högst 160 tecken: kortas vid ett ordslut och avslutas med punkt. */
export function beskr(s: string): string {
  if (s.length <= 160) return s;
  const kort = s.slice(0, 160);
  // Hellre en hel mening än en avklippt: sluta vid sista punkten om den ger minst 140 tecken.
  const punkt = kort.lastIndexOf(". ");
  if (punkt >= 140) return kort.slice(0, punkt + 1);
  return kort.slice(0, kort.lastIndexOf(" ")).replace(/[,:;–\s]+$/, "").replace(/\s+(och|i|med|på|av|för|som)$/, "") + ".";
}
