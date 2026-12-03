// Sajtens egen "röst" för katalogmallarna (enhet, kommun, län).
// Bakgrund (likhetsgranskningen 2026-11-30): tolv sajter delade samma meningar, rubriker, titelformler och
// FAQ-frågor från core, ett tydligt nätverksavtryck. Nu skrivs all synlig mallt text per sajt i SITE.rost.
// Core har bara neutrala reservrubriker och lägger aldrig till egna meningar: ingen FAQ, ingen "tipsa oss",
// ingen helgdagsreservation och ingen täthetstext om inte sajten själv skriver dem.
//
// SITE.rost = {
//   enhetTitel(c), kommunTitel(c), lanTitel(c)  -> titelkandidater (första som ryms på 60 tecken används)
//   enhetBesk(c), kommunBesk(c), lanBesk(c)     -> delar till meta description
//   rubrik: { tider, kontakt, nara, fler, alla, ort, sondag, tidtabell, kedjor, grannar, tathet, utanfor,
//             lanTathet, lanSondag, lanStorst } (funktioner)
//   ordning: { enhet: [...], kommun: [...], lan: [...] }  -> vilka sektioner som visas och i vilken ordning
//   lage(c), tathet(c), utanforIntro(c), lanTathet(c)  -> sajtens egna meningar (null = ingen mening)
//   tidNot, fel: { text, lank } | null, faq: { enhet(c), kommun(c), lan(c) } -> egna frågor, annars inga
//   mallmeningar: true | ["lage", "tathet", ...]  -> se nedan (standard: av)
// }
//
// Mallmeningar (kvalitetsgranskningen 2026-12-03, "scaled content"): lage, tathet, lanTathet, utanforIntro,
// tidNot och fel blev samma mening på hundratals sidor. Som standard visas de därför INTE på varje sida:
//   - siffrorna bakom lage/tathet/lanTathet visas som data (faktarad/dl) – bara om sajten skrivit funktionen
//     (att den returnerar något är sajtens "ja" till sektionen, precis som förut);
//   - förklaringar och uppmaningar (tidNot, fel.text, utanforIntro) hör hemma EN gång på /om/ – lägg in
//     <KatalogMetod> (katalog/KatalogMetod.astro) där. På sidorna står bara länken fel.lank kvar.
// En sajt som ändå vill ha meningarna på varje sida sätter mallmeningar: true (alla) eller en lista.
const MALLMENINGAR = ["lage", "tathet", "lanTathet", "utanforIntro", "tidNot", "fel"];
const plur = (ord) => ord.plur[0].toUpperCase() + ord.plur.slice(1);

export const STANDARDORDNING = {
  enhet: ["tider", "helg", "kontakt", "slot", "nara", "fler"],
  kommun: ["lista", "sondag", "tidtabell", "tathet", "kedjor", "slot", "grannar"],
  lan: ["tabell", "tathet", "sondag", "storst"],
};

export function rost(site, ord) {
  const r = site.rost ?? {};
  if (!site.rost) console.warn(`[rost] ${site.namn} saknar SITE.rost – sidorna får bara neutrala rubriker.`);
  const P = plur(ord);
  const rubrik = {
    tider: (e) => `Öppettider`,
    kontakt: () => "Kontakt",
    nara: () => `I närheten`,
    fler: (k) => `${P} i ${k.namn}`,
    alla: (k) => `${P} i ${k.namn}`,
    ort: (ort) => ort,
    sondag: () => "Söndag",
    tidtabell: () => "Tider",
    kedjor: () => "Kedjor",
    grannar: () => "Grannkommuner",
    tathet: () => "Per invånare",
    utanfor: () => "Utanför kommunen",
    lanTathet: () => "Per invånare",
    lanSondag: () => "Söndag",
    lanStorst: () => "Kommuner",
    ...(r.rubrik ?? {}),
  };
  return {
    enhetTitel: r.enhetTitel ?? null,
    kommunTitel: r.kommunTitel ?? null,
    lanTitel: r.lanTitel ?? null,
    enhetSvar: r.enhetSvar ?? null,
    kommunSvar: r.kommunSvar ?? null,
    lanSvar: r.lanSvar ?? null,
    enhetBesk: r.enhetBesk ?? null,
    kommunBesk: r.kommunBesk ?? null,
    lanBesk: r.lanBesk ?? null,
    rubrik,
    ordning: { ...STANDARDORDNING, ...(r.ordning ?? {}) },
    lage: r.lage ?? (() => null),
    tathet: r.tathet ?? (() => null),
    utanforIntro: r.utanforIntro ?? (() => null),
    lanTathet: r.lanTathet ?? (() => null),
    tidNot: r.tidNot ?? null,
    fel: r.fel ?? null,
    faq: { enhet: () => [], kommun: () => [], lan: () => [], ...(r.faq ?? {}) },
    // Vilka mallmeningar som ska skrivas ut på varje sida (standard: inga).
    meningar: Object.fromEntries(MALLMENINGAR.map((k) => [k, r.mallmeningar === true || (Array.isArray(r.mallmeningar) && r.mallmeningar.includes(k))])),
  };
}

/** Första titelkandidaten som ryms på 60 tecken, annars den sista. */
export const valjTitel60 = (kandidater) => kandidater.filter(Boolean).find((t) => t.length <= 60) ?? kandidater.filter(Boolean).at(-1);
