// Källor för postombudssektionen. Varje källa är läst av oss. "datum" = källans eget datum (om det finns) och när vi kontrollerade den.
// PostNords webbplats tar inte emot automatiska anrop, så PostNord-uppgifterna är kontrollerade mot PostNords egna sidor
// som de visas i sökmotorernas index. Uppgifter vi inte har kunnat kontrollera skrivs inte som fakta.
import { KALLOR as G } from "../guider/kallor";

export type Kalla = { namn: string; utgivare: string; url: string; datum: string };
const K26 = "läst av oss 26 november 2026";
const K27 = "läst av oss 27 november 2026";

export const OK = {
  pts2026: { ...G.ptsMarknad2026, datum: `Utgiven 17 april 2026; vi använder tabell 8, tabell 9 och avsnitt 3.10, ${K27}` },
  ptsAnv2025: { namn: "Befolkningens användning av posttjänster 2025 (PTS-ER-2025:17)", utgivare: "Post- och telestyrelsen", url: "https://pts.se/contentassets/6b5e117b84ca442b87340969ba998275/rapport-befolkningens-anvandning-av-posttjanster-2025-002.pdf", datum: `Utgiven 14 januari 2026, ${K27}` },
  trafa2025: { namn: "Postverksamhet 2025 (Statistik 2026:8, Sveriges officiella statistik)", utgivare: "Trafikanalys", url: "https://www.trafa.se/globalassets/statistik/postverksamhet/2025/postverksamhet-2025.pdf", datum: `Utgiven 27 mars 2026, ${K27}` },

  // PostNord
  pnHamta: { namn: "Fullmakter och legitimering vid uthämtning", utgivare: "PostNord", url: "https://www.postnord.se/foretag/ta-emot/hamta-ut-paket/", datum: K27 },
  pnLeg: { namn: "Frågesvar om legitimation när du hämtar ut", utgivare: "PostNord kundservice", url: "https://www.postnord.se/kundservice-faq/g62-maste-jag-ha-med-mig-legitimation-naer-jag-haemtar-en-foersaendelse", datum: K27 },
  pnRetur: { namn: "När returneras min försändelse?", utgivare: "PostNord kundservice", url: "https://www.postnord.se/kundservice-faq/g66-naer-returneras-min-foersaendelse", datum: K27 },
  pnBankId: { namn: "Hämta ut paket med hjälp av BankID", utgivare: "PostNord", url: "https://www.postnord.se/om-oss/nyheter-press-och-artiklar/2023/hamta-ut-dina-postnord-paket-med-hjalp-av-digitalt-id-kort-fran-bankid/", datum: `Utgiven 2023, ${K27}` },
  pnFreja: { namn: "Nyhet om Freja eID som legitimation hos ombud", utgivare: "PostNord", url: "https://www.postnord.se/om-oss/nyheter-press-och-artiklar/2021/nu-kan-du-legitimera-dig-med-freja-eid-hos-postnords-ombud/", datum: `Utgiven 2021, ${K27}` },
  pnLiggetidBox: { namn: "Kortare liggetid i paketboxarna (engelska)", utgivare: "PostNord", url: "https://www.postnord.se/en/business/retention-time-in-parcel-boxes/", datum: `Gäller i Sverige sedan 2 november 2026, ${K27}` },
  pnBoxFaq: { namn: "Frågor och svar om paketboxar", utgivare: "PostNord", url: "https://www.postnord.se/privat/paketboxar/vanliga-fragor-och-svar-kring-paketboxar/", datum: K27 },
  pnBoxDela: { namn: "Nyhet om att dela paketboxens nyckel", utgivare: "PostNord", url: "https://www.postnord.se/om-oss/nyheter-press-och-artiklar/e-handel/har-ar-nyckeln-till-frihet--och-den-gar-att-dela/", datum: K27 },
  pnBoxRetur: { namn: "Så gör du en retur i paketbox", utgivare: "PostNord", url: "https://www.postnord.se/privat/skicka/returer/retur-i-paketbox/", datum: K27 },
  pnValjOmbud: { namn: "Artikel om att välja ombud i appen", utgivare: "PostNord", url: "https://postnord.se/vara-losningar/artiklar/valj-ditt-ombud", datum: K27 },
  pnForetagscenter: { namn: "PostNords företagscenter förändras", utgivare: "PostNord", url: "https://www.postnord.se/foretag/foretagscenter-forandras/", datum: `Ändringen gäller från 1 april 2026, ${K27}` },
  pnServicePoint: { namn: "PostNord Service Point – skicka paket upp till 20 kg", utgivare: "PostNord", url: "https://www.postnord.se/en/private/sending/letters-and-parcels/postnord-service-point/", datum: K27 },
  pnServicestalle: { namn: "Hitta serviceställe (sök på postnummer)", utgivare: "PostNord", url: "https://www.postnord.se/en/our-tools/find-service-point/", datum: K27 },
  pnSokOmbud: { namn: "Sök brevlåda eller serviceställe – postombud", utgivare: "PostNord", url: "https://www.postnord.se/vara-verktyg/sok-brevlada-eller-servicestalle/postombud/", datum: K27 },
  pnBrevskola: { namn: "Brevskola – skrivövningar för brev", utgivare: "PostNord", url: "https://www.postnord.se/brevskola/", datum: K27 },
  pnPav: { namn: "PostNords allmänna villkor (PAV 2025)", utgivare: "PostNord", url: "https://intl.postnord.com/siteassets/pdf/villkor/pav-och-pakn/pav_2025.pdf", datum: `Villkor 2025, ${K27}` },
  pnPrislista: { namn: "Brev inrikes, prislista (gäller från 4 maj 2026)", utgivare: "PostNord", url: "https://api2.postnord.com/rest/customer/v2/ptm/file/download/0000.29645?disposition=inline", datum: `Daterad 25 mars 2026, ${K26}` },

  // DHL
  dhlHamta: { namn: "Hjälpsida om uthämtning hos ServicePoint", utgivare: "DHL Freight Sverige", url: "https://www.dhl.com/se-sv/home/frakt/hjalpcenter-for-europeisk-vag-och-jarnvag/hur-man-hamtar-ett-paket-fran-en-service-point.html", datum: K26 },
  dhlPrivat: { namn: "Frågor och svar om att skicka privat", utgivare: "DHL Freight Sverige", url: "https://www.dhl.com/se-sv/home/frakt/hjalpcenter-for-europeisk-vag-och-jarnvag/vanliga-fragor-for-dig-som-ska-skicka-paket-privat.html", datum: K26 },
  dhlSparning: { namn: "Frågor och svar om spårning", utgivare: "DHL Freight Sverige", url: "https://www.dhl.com/se-sv/home/kundtjanst/dhl-freight-kundtjanst/vanliga-fragor-om-sparning-och-sandningsstatus.html", datum: K26 },
  dhlSok: { namn: "DHL ServicePoint-sökning", utgivare: "DHL", url: "https://www.dhl.com/se-sv/home/frakt/hjalpcenter-for-europeisk-vag-och-jarnvag/dhl-servicepoint-sokning.html", datum: K26 },
  dhlSkap2024: { namn: "Pressmeddelande om paketskåp i Sverige", utgivare: "DHL", url: "https://www.dhl.com/se-sv/home/press/pressarkiv/2024/dhl-utokar-e-handelserbjudande-i-sverige-med-paketskap.html", datum: `Utgiven 2 april 2024, ${K26}` },
  dhl2026: { namn: "Pressmeddelande om utbyggt nät för e-handel", utgivare: "DHL", url: "https://www.dhl.com/se-sv/home/press/pressarkiv/2026/dhl-satsar-2-miljarder-for-kraftfull-utveckling-av-sveriges-e-handelsnatverk.html", datum: `Utgiven 28 maj 2026, ${K26}` },

  // DSV / Schenker
  dsvKlart: { namn: "DSV completes acquisition of Schenker", utgivare: "DSV", url: "https://www.dsv.com/en/about-dsv/press/news/com/2025/04/dsv-completes-acquisition-of-schenker", datum: `Utgiven 30 april 2025, ${K26}` },
  dsvSverige: { namn: "Nyhet om sammanslagningen i Sverige", utgivare: "DSV", url: "https://www.dsv.com/sv-se/om-dsv/media/nyheter/se/2026/02/dsv-och-schenker-ar-nu-integrerade-i-sverige", datum: `Utgiven 2 februari 2026, ${K26}` },
  dsvPrivat: { namn: "Privatperson – ta emot och skicka paket", utgivare: "DSV", url: "https://www.dsv.com/sv-se/privat", datum: K26 },
  dsvLeg: { namn: "Giltig legitimation (paket via ombud)", utgivare: "DSV kundservice", url: "https://dsv.kb.kundo.se/guide/giltig-legitimation?category=paket-via-ombud", datum: `Ändrad av utgivaren 18 november 2026, ${K26}` },
  dsvLiggOmbud: { namn: "Liggetid hos ombud", utgivare: "DSV kundservice", url: "https://dsv.kb.kundo.se/guide/liggetid-hos-ombud?category=paket-via-ombud", datum: `Ändrad av utgivaren 18 november 2026, ${K26}` },
  dsvLiggBox: { namn: "Liggetid hos paketbox", utgivare: "DSV kundservice", url: "https://dsv.kb.kundo.se/guide/liggetid-hos-paketbox?category=paket-via-ombud", datum: `Ändrad av utgivaren 17 november 2026, ${K26}` },
  dsvSok: { namn: "Sök ombud", utgivare: "DSV", url: "https://www.dsv.com/sv-se/support/kundservice/sok-ombud", datum: K26 },

  // Instabee: Instabox och Budbee
  instaboxTid: { namn: "Hjälpsida om liggetid i skåpet", utgivare: "Instabox", url: "https://instabox.com/help/i-cant-pick-up-my-package-today-how-long-will-it-be-there", datum: K26 },
  instaboxKod: { namn: "Hjälpsida om koden till skåpet", utgivare: "Instabox", url: "https://instabox.com/help/where-do-i-find-the-code-for-collecting-my-package", datum: K26 },
  instaboxEid: { namn: "Varför behöver jag e-legitimation?", utgivare: "Instabox", url: "https://instabox.com/help/why-eid", datum: K26 },
  instaboxVad: { namn: "Vad är Instabox?", utgivare: "Instabox", url: "https://instabox.com/help/what-is-instabox", datum: K26 },
  instaboxRetur: { namn: "Skapa en retur", utgivare: "Instabox", url: "https://instabox.com/help/create-a-return", datum: K26 },
  instaboxStorlek: { namn: "Hur stora paket får plats i boxarna?", utgivare: "Instabox", url: "https://instabox.com/help/how-big-a-package-can-the-boxes-hold", datum: K26 },
  instaboxOm: { namn: "Om Instabox", utgivare: "Instabox", url: "https://instabox.com/about", datum: K26 },
  instabox350: { namn: "Pressmeddelande om 350 000 skåpluckor", utgivare: "Instabee Group", url: "https://press.instabee.com/posts/pressreleases/instabox-nar-ny-milstolpe-nu-over-350-000-ska", datum: `Utgiven 26 januari 2026, ${K26}` },
  instabee: { namn: "Instabee Group", utgivare: "Instabee", url: "https://www.instabee.com/", datum: K26 },
  budbeeKundtjanst: { namn: "Kundtjänst och vanliga frågor", utgivare: "Budbee", url: "https://budbee.com/se/kundtjanst/", datum: K26 },
  budbeeSe: { namn: "Budbee Sverige", utgivare: "Budbee", url: "https://budbee.com/se/", datum: K26 },

  // Bring
  bringVillkor: { namn: "Tjänstevillkor Bring E-commerce & Logistics", utgivare: "Bring", url: "https://www.bring.se/villkor/Tj%C3%A4nstevillkor-bring-ecommerce-logistics_01102026.pdf", datum: `Gäller från 1 oktober 2026 (avsnitt 5), ${K26}` },
  bringApi: { namn: "Bring Pickup Point API – alla utlämningsställen i Sverige (ombud och paketboxar)", utgivare: "Bring", url: "https://developer.bring.com/api/pickup-point/", datum: "Hämtad 8 december 2026" },
  bringOmbud: { namn: "Hämta paket hos paketombud", utgivare: "Bring", url: "https://www.bring.se/privat/ta-emot/paketombud", datum: K26 },
  bringBox: { namn: "Hämta paket i paketbox", utgivare: "Bring", url: "https://www.bring.se/privat/ta-emot/paketbox", datum: K26 },
  bringJul2026: { namn: "Pressmeddelande inför julhandeln 2026", utgivare: "Posten Bring", url: "https://www.mynewsdesk.com/se/posten-and-bring/pressreleases/julhandeln-naermar-sig-saa-har-bring-foerberett-sig-3473824", datum: `Utgiven 26 oktober 2026, ${K26}` },

  // Data
  osm: { namn: "Kartdata för postkontor, postombud och paketskåp (hämtad via Overpass API)", utgivare: "OpenStreetMap-bidragsgivare, ODbL", url: "https://www.openstreetmap.org/copyright", datum: "Datum för hämtningen står på sidan" },
} satisfies Record<string, Kalla>;

export type KallNyckel = keyof typeof OK;
