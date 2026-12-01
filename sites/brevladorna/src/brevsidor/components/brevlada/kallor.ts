// Källor för brevlådesektionen. Varje källa är läst av oss; datum = källans datum och när vi kontrollerade den.
import { KALLOR as G } from "../guider/kallor";

export type Kalla = { namn: string; utgivare: string; url: string; datum: string };
const K = "läst av oss 26 november 2026";

export const BK = {
  pts2026: G.ptsMarknad2026,
  pts2025: G.ptsMarknad2025,
  srBort2024: G.srBrevlador,
  svtSondag: {
    namn: "Postnord slutar tömma brevlådor på söndagar",
    utgivare: "SVT Nyheter",
    url: "https://www.svt.se/nyheter/inrikes/postnord-slutar-tomma-brevlador-pa-sondagar",
    datum: `Utgiven 5 april 2019, ${K}`,
  },
  dpsVarannan: {
    namn: "För många tomma brevlådor – Postnords drastiska åtgärd",
    utgivare: "Dagens PS",
    url: "https://www.dagensps.se/foretag/for-manga-tomma-brevlador-postnords-drastiska-atgard",
    datum: `Utgiven 29 april 2024, ${K}`,
  },
  tv4Varannan: {
    namn: "Postnord slutar tömma brevlådor varje dag",
    utgivare: "TV4 Nyheterna",
    url: "https://www.tv4.se/artikel/1czCPJ0eSmvF2K1HNrc8uc/postnord-slutar-toemma-brevlador-varje-dag",
    datum: `Utgiven 29 april 2024, ${K}`,
  },
  sr2009: {
    namn: "Färre brevlådor och tidigare tömning väntar",
    utgivare: "Sveriges Radio",
    url: "https://www.sverigesradio.se/artikel/2762689",
    datum: `Utgiven 12 april 2009, ${K}`,
  },
  pmBrevlador: {
    namn: "Våra brevlådor (digital utställning)",
    utgivare: "Postmuseum",
    url: "https://www.postmuseum.se/digital-utstallningar-kategori/vara-brevlador/",
    datum: K.replace("k", "K"),
  },
  pmLokalpost: {
    namn: "Brevlåda 42 – Lokalpost för snabbare sortering",
    utgivare: "Postmuseum",
    url: "https://www.postmuseum.se/digital-utstallningar-image/brevlada-42-lokalpost-for-snabbare-sortering/",
    datum: K.replace("k", "K"),
  },
  pmRegional: {
    namn: "Brevlåda 45 – Från lokal till regional",
    utgivare: "Postmuseum",
    url: "https://www.postmuseum.se/digital-utstallningar-image/brevlada-45-fran-lokal-till-regional/",
    datum: K.replace("k", "K"),
  },
  pmVanliga: {
    namn: "Brevlåda 47 – Den vanliga just nu",
    utgivare: "Postmuseum",
    url: "https://www.postmuseum.se/digital-utstallningar-image/brevlada-47-den-vanliga-just-nu/",
    datum: `Text från 2021, ${K}`,
  },
  pmTjuvar: {
    namn: "Brevlåda 39 – Tjuvarnas favorit",
    utgivare: "Postmuseum",
    url: "https://www.postmuseum.se/digital-utstallningar-image/brevlada-39-tjuvarnas-favorit/",
    datum: K.replace("k", "K"),
  },
  osmWiki: {
    namn: "Key:collection_times",
    utgivare: "OpenStreetMap Wiki",
    url: "https://wiki.openstreetmap.org/wiki/Key:collection_times",
    datum: K.replace("k", "K"),
  },
  trafa2025: {
    namn: "Postverksamhet 2025 (Statistik 2026:8)",
    utgivare: "Trafikanalys, Sveriges officiella statistik",
    url: "https://www.trafa.se/globalassets/statistik/postverksamhet/2025/postverksamhet-2025.pdf",
    datum: `Utgiven 27 mars 2026, ${K}`,
  },
  postforordningen: {
    namn: "Postförordning (2010:1049) 6 § (ändrad genom SFS 2026:513)",
    utgivare: "Regeringen (via lagen.nu)",
    url: "https://lagen.nu/2010:1049",
    datum: `I kraft 16 juni 2026, ${K}`,
  },
  pnFastaDagar: {
    namn: "PostNords nyhet om försöket med två utdelningsdagar i veckan",
    utgivare: "PostNord",
    url: "https://www.postnord.se/fasta-dagar/",
    datum: K.replace("k", "K"),
  },
  osmPostBox: {
    namn: "Tag:amenity=post_box",
    utgivare: "OpenStreetMap Wiki",
    url: "https://wiki.openstreetmap.org/wiki/Tag:amenity%3Dpost_box",
    datum: K.replace("k", "K"),
  },
  brevladornu: {
    namn: "brevlådor.nu – brevlådor, tömningstider och tömningsdagar",
    utgivare: "brevlådor.nu, används med tillstånd",
    url: "https://www.brevlådor.nu/",
    datum: "Dataläge hösten 2026",
  },
  osm: {
    namn: "OpenStreetMap – brevlådor (amenity=post_box) i Sverige",
    utgivare: "OpenStreetMap-bidragsgivare, ODbL",
    url: "https://www.openstreetmap.org/copyright",
    datum: "Dataläget anges på varje sida",
  },
} satisfies Record<string, Kalla>;
