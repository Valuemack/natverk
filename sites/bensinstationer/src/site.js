import { ROST } from "./rost.js";
import { idagStockholm, iso } from "@natverk/core/datum.js";
import { laddaKatalog, veckoSammanfattning, titelNamn as kortTitelNamn } from "@natverk/core/katalog.js";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { harEgenSida } from "./grind.js";

export const IDAG = idagStockholm();
export const UPPDATERAD = iso(IDAG);

/** Ordformer som mallarna använder. art: "en" | "ett". */
export const ORD = {"sing":"bensinstation","plur":"bensinstationer","art":"en"};
export const SCHEMA_TYP = "GasStation";
export const TITEL_ORD = "öppettider och drivmedel";
export const KALLA = "Källor: bensinbolagens egna stationsuppgifter och öppna kartdata.";

/** Drivmedel i visningsordning: nyckel, kort namn, långt namn, slug för drivmedelssida (null = ingen egen sida). */
export const DRIVMEDEL = [
  ["bensin95", "95", "Bensin 95", null],
  ["bensin98", "98", "Bensin 98", "bensin-98"],
  ["diesel", "diesel", "Diesel", null],
  ["hvo100", "HVO100", "HVO100", "hvo100"],
  ["e85", "E85", "Etanol E85", "e85"],
  ["biogas", "fordonsgas", "Fordonsgas (biogas)", "fordonsgas"],
  ["el", "laddning", "Elbilsladdning", "laddning"],
  ["adblue", "AdBlue", "AdBlue", "adblue"],
  ["biodiesel", "biodiesel", "Biodiesel", null],
  ["b100", "B100", "B100", null],
  ["lng", "LNG", "Flytande gas (LNG)", null],
  ["lpg", "LPG", "Gasol för fordon (LPG)", null],
  ["vatgas", "vätgas", "Vätgas", "vatgas"],
  ["alkylat", "alkylat", "Alkylatbensin", null],
];
const TJANST = {
  butik: "Butik", mat: "Mat", kaffe_dryck: "Kaffe", toalett: "Toalett", skotbord: "Skötbord", biltvatt: "Biltvätt",
  dammsugare: "Dammsugare", luft_vatten: "Luft och vatten", gasol: "Gasol", slaputhyrning: "Släpvagnsuthyrning",
  biluthyrning: "Biluthyrning", receptfria_lakemedel: "Receptfria läkemedel", postombud: "Postombud", bankomat: "Bankomat",
  verkstad: "Verkstad", truckdiesel: "Lastbilsdiesel", lastbilsparkering: "Lastbilsparkering", laddning_lastbil: "Laddning för lastbil",
  dusch: "Dusch", sittplatser: "Sittplatser",
};
export const harDrivmedel = (e, nyckel) => e.extra?.drivmedel?.[nyckel] === true;
export const drivmedelFor = (e) => DRIVMEDEL.filter(([k]) => harDrivmedel(e, k));

// Kedjornas listpriser (företagspris inkl. moms). Gäller kedjan, inte enskild station.
export const LISTPRISER = JSON.parse(readFileSync(resolve(process.cwd(), "data/listpriser.json"), "utf8"));
export const listprisFor = (kedja) => LISTPRISER.kedjor.find((k) => k.kedja === kedja) ?? null;
export const kr = (v) => `${Number(v).toLocaleString("sv-SE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kr`;

// Samma bolag stavas olika i källorna.
const KEDJENAMN = { "fordonsgas sverige": "Fordonsgas", "fordonsgas": "Fordonsgas", "oljeshejkerna johnsson": "Oljeshejkerna" };
const kedjaNamn = (k) => (k ? KEDJENAMN[k.toLowerCase().replace(/\s+ab$/, "")] ?? k.replace(/\s+AB$/, "") : k);

// Vissa kedjor skriver adresser i versaler ("SMEDSMÄSTARG."). Ord på minst fyra versaler görs om till gemener (kortare är förkortningar som IDS, CNG) med stor begynnelsebokstav.
// JS-regexens \b fungerar inte med åäö, därför matchas ordgränsen explicit.
const versaler = (s) => (s ? s.replace(/(^|[\s,(\/-])([A-ZÅÄÖÉ]{4,})(?=[\s.,)\/-]|$)/g, (m, fore, w) => fore + w[0] + w.slice(1).toLowerCase()) : s);
const fixaNamn = versaler;

// Hur många stationer som delar samma webbadress (kedjans startsida räknas inte som stationens egen sida).
const WEBB = new Map();
for (const e of JSON.parse(readFileSync(resolve(process.cwd(), process.env.DATAFIL ?? "data/stationer.json"), "utf8"))) if (e.webb) WEBB.set(e.webb, (WEBB.get(e.webb) ?? 0) + 1);

// Sammanslagning 2026-12-03 (scripts/sammanslagning.mjs): stationssidor utan egen efterfrågan i Search Console blir
// rader med ankare på kommunsidan. Filen listar deras gamla sökvägar; scripts/omdirigeringar.mjs ger dem 301.
const utford = resolve(process.cwd(), "sammanslagning-utford.csv");
export const SAMMANSLAGNA = new Set(existsSync(utford) ? readFileSync(utford, "utf8").split(/\r?\n/).slice(1).filter(Boolean).map((r) => r.split(";")[0]) : []);

export const KAT = laddaKatalog("data/stationer.json", {
  // Kvalitetsgrinden (src/grind.js) körs på rådatan, innan kundtjänstnumret fylls i som telefon.
  harEgenSida: (e) => e.grind === true && !SAMMANSLAGNA.has(`/${e.kommunSlug}/${e.slug}/`),
  forbered: (e) => {
    const x = e.extra ?? {};
    const kedja = kedjaNamn(e.kedja);
    const d = drivmedelFor(e);
    const tjanster = Object.entries(TJANST).filter(([k]) => x.tjanster?.[k] === true).map(([, v]) => v);
    const lp = listprisFor(kedja);
    const kundtjanst = !e.telefon && x.kundtjanst_telefon;
    const butikAnnan = x.oppettider_butik && e.oppettider && JSON.stringify(x.oppettider_butik) !== JSON.stringify(e.oppettider);
    return {
      ...e,
      grind: harEgenSida(e, WEBB),
      typRa: e.typ ?? null,
      telefonEgen: e.telefon ?? null,
      namn: fixaNamn(e.namn),
      gatuadress: versaler(e.gatuadress),
      ort: e.ort && e.ort === e.ort.toUpperCase() ? e.ort[0] + e.ort.slice(1).toLowerCase() : e.ort,
      kedja,
      telefon: e.telefon ?? x.kundtjanst_telefon ?? null,
      telefon_typ: kundtjanst ? "kundservice" : e.telefon_typ,
      typ: e.typ === "obemannad" ? "obemannad station" : e.typ === "bemannad" ? "bemannad station" : e.typ === "truckstation" ? "truckstation" : null,
      listaRad: [kedja, d.filter(([k]) => !["bensin95", "bensin98", "diesel"].includes(k)).map(([, kort]) => kort).join(", "), x.tankning_dygnet_runt && "dygnet runt"].filter(Boolean).join(" · "),
      fakta: [
        d.length > 0 && { namn: "Drivmedel", varde: d.map(([, , lang]) => lang).join(", ") },
        x.tankning_dygnet_runt && { namn: "Tankning", varde: "Dygnet runt med kort" },
        tjanster.length > 0 && { namn: "Service", varde: tjanster.join(", ") },
        butikAnnan && { namn: "Butikens öppettider", varde: Object.values(x.oppettider_butik).every((v) => v === "00:00-24:00") ? "Dygnet runt" : veckoSammanfattning(x.oppettider_butik) ?? "Se stationens webbplats" },
        x.max_fordonslangd_m && { namn: "Max fordonslängd", varde: `${String(x.max_fordonslangd_m).replace(".", ",")} m` },
        x.f_d_shell && { namn: "Tidigare", varde: "Shell-station" },
        lp && { namn: `${kedja}s listpris idag`, varde: { __html: `${["bensin95", "diesel", "e85", "hvo100"].filter((k) => lp.priser?.[k] && harDrivmedel(e, k)).map((k) => `${DRIVMEDEL.find((y) => y[0] === k)[2]}: <strong>${kr(lp.priser[k].pris)}</strong>/l`).join("<br>")}<br><small>Företagslistpris inkl. moms, ${LISTPRISER.datum}.</small>` } },
      ].filter(Boolean),
    };
  },
});

// Varje sammanslagen sökväg ska motsvara en station som nu är en rad med ankare på kommunsidan. Saknas den (stationen
// har lagts ned i datan) går omdirigeringen ändå till kommunsidan, men det loggas så att det syns i nattbygget.
{
  const ankare = new Set(KAT.enheter.filter((e) => !e.egenSida).map((e) => `/${e.kommunSlug}/${e.slug}/`));
  const saknas = [...SAMMANSLAGNA].filter((u) => !ankare.has(u));
  if (saknas.length) console.warn(`Sammanslagna sidor utan station med ankare på kommunsidan: ${saknas.slice(0, 10).join(", ")}${saknas.length > 10 ? ` (+${saknas.length - 10})` : ""}`);
}

// Stationer med samma namn (motorvägsstationer i båda körriktningarna, två stationer på samma gata) fick identiska
// titlar och H1. Katalogen sätter e.skilj (gatuadress, kommun eller löpnummer); kedjans egen stationsadress säger ofta
// körriktningen, som är det besökaren känner igen. Namnet byggs ut så att titel och H1 blir unika.
const RIKTNING = [[/norrgaende|-norr\/?$/, "norrgående"], [/sodergaende|-soder\/?$/, "södergående"], [/-vast\/?$/, "västra"], [/-ost\/?$/, "östra"]];
for (const e of KAT.enheter) {
  if (!e.skilj || !e.egenSida) continue;
  const r = e.webb && RIKTNING.find(([re]) => re.test(e.webb));
  const tillagg = r ? r[1] : e.skilj;
  e.titelNamn = `${e.titelNamn ?? kortTitelNamn(e.namn)} (${tillagg})`;
  e.namn = `${e.namn} (${tillagg})`;
}

export const SITE = {
  rost: ROST,
  tema: "bensin",
  tagline: "Alla bensinstationer i Sverige",
  tjanstText: "Oberoende guide till tankställen · Uppdateras varje natt",
  kallor: ["Bensinbolagens stationssök","Kedjornas publicerade listpriser","EU-kommissionen, Weekly Oil Bulletin (CC BY 4.0)"],
  licenser: [{ text: "Platsuppgifter och kartdata: © OpenStreetMap-bidragsgivare, tillgängliga under Open Database License (ODbL)", url: "https://www.openstreetmap.org/copyright", lanktext: "openstreetmap.org/copyright" }],
  namn: "Bensinstationer",
  visningsnamn: "bensinstationer.nu",
  url: "https://bensinstationer.nu",
  beskrivning: "Alla bensinstationer i Sverige med adress, öppettider och drivmedel, dagens bensin- och dieselpris per kedja, prishistorik sedan 2005 och priser i Europa. Uppdateras varje natt.",
  organisation: "bensinstationer.nu",
  farg: "#1f4f8f",
  meny: [{"namn":"Bensinpris idag","href":"/bensinpris/"},{"namn":"Dieselpris","href":"/dieselpris/"},{"namn":"Drivmedel","href":"/drivmedel/"},{"namn":"Kedjor","href":"/kedja/"},{"namn":"Historik","href":"/historik/"},{"namn":"Räkna","href":"/rakna/"},{"namn":"Guider","href":"/guider/"}],
  sidfot: [
    { namn: "Om bensinstationer.nu", href: "/om/" },
    { namn: "Källor och metod", href: "/om/#kallor" },
    { namn: "Bensinpris i Europa", href: "/europa/" },
    { namn: "Öppna prisdata (JSON)", href: "/om/#data" },
    { namn: "Integritet och cookies", href: "/integritet/" },
  ],
  sidfotText: "Källor: bensinbolagens egna stationsuppgifter och öppna kartdata.",
  natverk: [],
};
