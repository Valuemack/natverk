// Korta namn på helger när flera dagar hör ihop (används i tabeller över bryggor).
const GRUPP = {
  "nyarsdagen": "nyår", "nyarsafton": "nyår", "trettondedag-jul": "trettondedag jul",
  "langfredagen": "påsk", "paskafton": "påsk", "paskdagen": "påsk", "annandag-pask": "påsk",
  "forsta-maj": "första maj", "kristi-himmelsfardsdag": "Kristi himmelsfärd", "pingstdagen": "pingst",
  "nationaldagen": "nationaldagen", "midsommarafton": "midsommar", "midsommardagen": "midsommar",
  "alla-helgons-dag": "alla helgons dag", "julafton": "jul", "juldagen": "jul", "annandag-jul": "jul",
};

/** "jul och nyår" av en lista med helgdagar. */
export function helgEtikett(helger) {
  const namn = [...new Set(helger.map((h) => GRUPP[h.id] ?? h.namn.toLowerCase()))];
  const s = namn.length < 2 ? namn[0] : `${namn.slice(0, -1).join(", ")} och ${namn.at(-1)}`;
  return s.charAt(0).toUpperCase() + s.slice(1);
}
