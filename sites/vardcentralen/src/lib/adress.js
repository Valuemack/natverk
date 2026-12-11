// Gatuadressen städad (faktagranskning 2026-12-11). I några 1177-kort står våningen, en vägbeskrivning eller
// postnumret i adressfältet: Prima vårdcentral i Västerås hade "Våning 1 och 2" som gatuadress, Prima Vård Söder i
// Växjö "Trädgårdsgatan 10 och till sjukgymnaster Storgatan 88 på Vida Arena.". Då hämtas gata och nummer ur
// kortets besöks- eller postadress, och våningen sparas för sig. data/* ändras inte.
const VANING = /^(våning|plan)\s+\d/i;
const GATA = /^[A-ZÅÄÖÉa-zåäöé][^,\d]*\s\d+(\s?[A-Za-z])?$/;
const delar = (s) => String(s ?? "").split(",").map((x) => x.trim()).filter(Boolean);

/** { gatuadress, vaning } eller null när adressen redan är ren. c = 1177-kortet. */
export function stadaAdress(g0, c) {
  const g = String(g0 ?? "").trim();
  if (!g) return null;
  const golv = g.match(/^(.*\d[A-Za-z]?)\s+((?:våning|plan)\s+\d.*)$/i);
  if (golv) return { gatuadress: golv[1], vaning: golv[2].toLowerCase() };
  const trasig = VANING.test(g) || /\boch till\b/i.test(g) || /\s\d{3}\s?\d{2}$/.test(g) || /\.$/.test(g);
  if (!trasig) return null;
  const ren = g.replace(/\.+$/, "").replace(/\s\d{3}\s?\d{2}$/, "").trim();
  const kand = [...delar(c?.Address), ...delar(c?.PostalAddress)].find((x) => GATA.test(x) && !VANING.test(x) && !/^box\s/i.test(x))
    ?? (GATA.test(ren) && !VANING.test(ren) ? ren : null);
  if (!kand) return null;
  const vaning = delar(c?.Address).find((x) => VANING.test(x)) ?? (VANING.test(g) ? g : null);
  return { gatuadress: kand, vaning: vaning ? vaning.toLowerCase() : null };
}
