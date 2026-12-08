// Datakontrakt mellan data-pipeline/ och sidorna. Ändra här först om formatet ändras.

/** Tömningstider. Värdet är "HH:MM" (en tömning), "HH:MM,HH:MM" (flera) eller null om okänt. */
export type Tomning = { vardag: string | null; lordag: string | null; sondag: string | null; ra: string | null };

export type Brevlada = {
  id: string;            // "osm-n123456"
  lat: number; lon: number;
  adress: string | null; // gatuadress om den finns
  plats: string | null;  // platsbeskrivning: "vid ICA Kvantum", närmaste namngivna väg osv.
  postnummer: string | null;
  ort: string | null;    // tätort eller stadsdel
  kommun: string; kommunkod: string; lan: string;
  operator: string | null; // "PostNord" oftast
  tomning: Tomning;
  tomningRa: string | null;  // råvärdet collection_times från OSM
  kontrollerad: string | null; // datum då uppgiften senast kontrollerades (OSM check_date, survey:date eller vår egen kontroll)
  kalla: "osm" | "rapport" | "brevladornu";
  pnid?: number;               // PostNords lådnummer (från brevlådor.nu)
  varannan?: "X" | "Y" | "1" | "2" | "3" | "4" | "5" | "U" | null; // tömningsdagar (se components/brevlada/tid.ts), null = varje vardag
  daglig?: boolean;      // strategisk låda enligt PostNords lista: töms varje vardag
  tidKalla?: "brevladornu";    // vardagstiden kommer från brevlådor.nu
  tidDatum?: string | null;    // dataläge för den tiden
  tomningOsm?: Tomning;        // OSM:s tid när den skiljer sig från brevlådor.nu
};

export type Ombud = {
  id: string; typ: "postombud" | "paketbox" | "foretagscenter" | "brevlada_ombud" | "annat";
  natverk: "PostNord" | "DHL" | "Schenker" | "Budbee" | "Instabox" | "Bring" | "Annat";
  namn: string; adress: string | null; postnummer: string | null; ort: string | null;
  kommun: string; kommunkod: string; lan: string; lat: number; lon: number;
  oppettider: Record<"mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun", string> | null;
  kalla: "postnord-api" | "dhl-api" | "bring-api" | "osm"; uppdaterad: string;
  /** Bara Brings lista: om stället står ute eller inne, och om det tar emot paket och returer med fraktsedel. */
  lage?: "ute" | "inne" | null; inlamning?: boolean; retur?: boolean;
};

export type Kommun = {
  kommunkod: string; namn: string; slug: string; lan: string; lanSlug: string;
  invanare: number | null;
  antalBrevlador: number; medTid: number; senasteTomning: string | null; vanligasteTid: string | null;
  orter: { namn: string; antal: number }[];
  antalOmbud: number;
  indexera: boolean; // kvalitetskrav: tillräckligt med riktig data
};

export type Lan = { namn: string; slug: string; kommuner: string[]; antalBrevlador: number; medTid: number };

export type Meta = { osmTid: string | null; byggd: string; attribution: string; antalBrevlador: number; medTid: number; antalOmbud: number; kallor: string[] };
