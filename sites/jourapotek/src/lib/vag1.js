// SEO-test våg 1 (SEO-plan avsnitt 6 och 10.3, 2026-12-02).
// TEST: sidor som skräddarsys (ny titel, svaret först, tjockare med fakta).
// KONTROLL: jämförbara sidor som INTE får ändras under mätperioden (minst 14 dagar). Mallen för kontrollsidorna
// rörs inte; de får bara den klistrade CTA:n som alla sidor får.
// Urvalet bygger på Search Console 2026-11-03–2026-11-30 (visningar och position per sida). Samma listor står i seo-test.json.

export const TEST_ORTER = [
  "svenljunga", "valdemarsvik", "vingaker", "sater", "herrljunga", "storuman", "ostra-goinge", "are", "vaggeryd",
  "surahammar", "kinda", "arjang", "ale", "haparanda", "alvsbyn", "lilla-edet", "rattvik", "malung-salen", "ockero",
  "flen", "salem", "orkelljunga", "lysekil", "mullsjo", "vannas", "munkedal", "ragunda", "grums", "bollebygd", "svalov",
  "aneby", "torsby", "tibro", "toreboda", "dals-ed", "gnosjo", "hofors",
];
/** Kommuner nära Stockholm som i dag tävlar med /stockholm/ om "jourapotek stockholm". */
export const TEST_STHLM_GRANNAR = ["sundbyberg", "huddinge", "danderyd", "solna"];
export const TEST_KOMMUNER = new Set(["stockholm", ...TEST_STHLM_GRANNAR, ...TEST_ORTER]);
export const TEST_OMRADEN = new Set(["stockholm/bandhagen", "stockholm/vasastan"]);
export const TEST_LAN = new Set(["stockholm"]);

export const TEST = [
  "/", "/stockholm/", "/lan/stockholm/", "/dygnet-runt/", "/sondagsoppet/", "/sjukhusapotek/", "/oppet-nu/",
  "/stockholm/bandhagen/", "/stockholm/vasastan/",
  ...TEST_STHLM_GRANNAR.map((s) => `/${s}/`), ...TEST_ORTER.map((s) => `/${s}/`),
];

export const KONTROLL = [
  // Små kommunsidor på plats 8–13 (två per testort, valda efter visningar och position)
  "/nassjo/", "/nordmaling/", "/bracke/", "/alvesta/", "/kungsor/", "/lessebo/", "/boxholm/", "/emmaboda/", "/smedjebacken/",
  "/ljusdal/", "/filipstad/", "/hallstahammar/", "/lekeberg/", "/savsjo/", "/gagnef/", "/gullspang/", "/vimmerby/", "/torsas/",
  "/osby/", "/jokkmokk/", "/munkfors/", "/arjeplog/", "/fargelanda/", "/alvdalen/", "/arboga/", "/ydre/", "/ockelbo/",
  "/lycksele/", "/astorp/", "/vindeln/", "/hammaro/", "/atvidaberg/", "/eksjo/", "/vargarda/", "/markaryd/", "/sunne/",
  "/bjuv/", "/bastad/", "/alvkarleby/", "/hultsfred/", "/oxelosund/", "/gnesta/", "/krokom/", "/arvika/", "/odeshog/",
  "/solleftea/", "/mellerud/", "/borgholm/", "/overtornea/", "/ovanaker/", "/finspang/", "/perstorp/", "/knivsta/", "/habo/",
  "/hogsby/", "/nora/", "/robertsfors/", "/kiruna/",
  // Kommuner i Stockholms län
  "/ekero/", "/sollentuna/", "/tyreso/", "/taby/", "/botkyrka/", "/norrtalje/", "/nacka/", "/jarfalla/",
  // Storstäder, län, ämnessidor och stadsdelar
  "/goteborg/", "/malmo/", "/uppsala/", "/lan/uppsala/", "/lan/skane/", "/lan/orebro/",
  "/lordagsoppet/", "/oppet-tidigt/", "/oppet-sent/", "/jul-och-nyar/",
  "/stockholm/enskede-skarpnack/", "/stockholm/spanga/", "/stockholm/johanneshov/", "/goteborg/linne-majorna/",
];
