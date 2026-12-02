// Startsidans källbelagda avsnitt (våg 3, 2026-12-03). Samma format som vag1.js: [text, [källid]].
// Texterna är skrivna för startsidan och återanvänder inga meningar från temasidan eller kommunsidorna.
export const START_HAMTAD = "2026-12-03";

export const SAKERHET = [
  { id: "sakerhet", rubrik: "Säkerhet på lekplatsen: regler och standarder", stycken: [
    ["Ansvaret för att en lekplats är säker ligger på fastighetsägaren. På allmän mark är det oftast kommunen, på en gård bostadsrättsföreningen eller hyresvärden. Ett arrende- eller hyresavtal kan flytta ansvaret till exempelvis ett föräldrakooperativ som driver förskola.", ["konsumentverket_lek", "boverket_krav"]],
    ["Två europastandarder används för att visa att lekplatsen håller måttet. SS-EN 1176 del 1 innehåller de allmänna säkerhetskraven och provningsmetoderna för lekredskap, och SS-EN 1177 beskriver hur man bestämmer den kritiska fallhöjden för det stötdämpande underlaget. När Konsumentverket granskade lekredskap och lekplatser i en marknadskontroll 2015 var skillnaderna i säkerhetsnivå stora.", ["konsumentverket_lek"]],
    ["Ett trasigt redskap felanmäler du till den som äger lekplatsen. Kommunerna har egna e-tjänster för felanmälan, och i Göteborg går det snabbare om du anger lekplatsens nummer.", ["konsumentverket_lek", "gbg_hitta", "uppsala_fel"]],
  ] },
];

/** Hur några kommuner själva beskriver skötseln. [kommun, slug, antal, skötsel, källor] */
export const SKOTSEL = [
  ["Göteborg", "goteborg", "290", "Besiktning en gång om året, städning varje vecka, trasiga redskap lagade inom tio arbetsdagar", ["gbg_skotsel"]],
  ["Uppsala", "uppsala", "omkring 160", "Tillsyn varje vecka, årlig genomgång av certifierad besiktare", ["uppsala_lek"]],
  ["Nacka", "nacka", "cirka 100", "Årlig besiktning av oberoende besiktningsman", ["nacka_lek"]],
  ["Västerås", "vasteras", "–", "Farliga fel ska vara åtgärdade dagen efter anmälan", ["vasteras_lek"]],
  ["Helsingborg", "helsingborg", "ungefär 200", "Ett tjugotal temalekar, flera nya eller ombyggda 2025–2026", ["helsingborg_lek"]],
  ["Malmö", "malmo", "–", "24 temalekplatser, varav 10 med offentlig toalett", ["malmo_tema"]],
];

export const TILLGANG = [
  ["Boverkets regler säger att nya lekplatser på allmän plats ska gå att använda även för barn och vuxna med nedsatt rörelse- eller orienteringsförmåga. Kravet gäller lekplatsen som helhet, så varje enskilt redskap behöver inte vara anpassat.", ["boverket_krav"]],
];
