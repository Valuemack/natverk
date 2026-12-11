import { ROST } from "./rost.js";
import { idagStockholm, iso } from "@natverk/core/datum.js";
import { laddaKatalog, veckoSammanfattning, harOppettider } from "@natverk/core/katalog.js";
import { AKTIVA } from "./lib/sammanslagning.js";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

export const IDAG = idagStockholm();
export const UPPDATERAD = iso(IDAG);

/** Ordformer som mallarna använder. art: "en" | "ett". */
export const ORD = {"sing":"bibliotek","plur":"bibliotek","art":"ett"};
export const SCHEMA_TYP = "Library";
export const TITEL_ORD = "öppettider";
export const KALLA = "Källor: Kungliga bibliotekets biblioteksdatabas och öppna kartdata.";

const MAN = ["januari","februari","mars","april","maj","juni","juli","augusti","september","oktober","november","december"];
const fran = (f) => (!f ? null : /^v\d+/.test(f) ? `vecka ${+f.slice(1)}` : `${+f.slice(3)} ${MAN[+f.slice(0, 2) - 1]}`);

// Rättelser som kontrollerats mot bibliotekets egen webbplats (src/data/rattelser.json). Felaktig adress eller
// fel öppettider är värre än saknade, så de verifierade uppgifterna går före nattens data.
const RATTELSER = JSON.parse(readFileSync(resolve(process.cwd(), "src/data/rattelser.json"), "utf8"));
const STANGT = { mon: "stängt", tue: "stängt", wed: "stängt", thu: "stängt", fri: "stängt", sat: "stängt", sun: "stängt" };
// Ägarbeslut 2026-12-09: data som redan samlats in får stå kvar oavsett källa, så länge den är rätt. Flaggan
// kallaBlockerad är bara dokumentation och styr inte vad som visas. Där en tillåten källa visar något annat
// (avviker) har posten rättats i rattelser.json, eller så listar hoppaOver de delar som inte ska användas
// (t.ex. ["tider"]), med förklaring i hoppaOverKommentar.
const tillaten = (r) => {
  if (!r?.hoppaOver?.length) return r;
  const ut = { ...r, falt: { ...(r.falt ?? {}) } };
  for (const d of r.hoppaOver) {
    if (d.startsWith("falt.")) delete ut.falt[d.slice(5)];
    else if (d === "meroppet") { delete ut.meroppet; delete ut.meroppet_tider; }
    else delete ut[d];
  }
  return ut;
};
const rattad = (e) => {
  const r = tillaten(RATTELSER[e.id]);
  if (!r || (r.fran && UPPDATERAD < r.fran) || (r.till && UPPDATERAD > r.till)) return e;
  const extra = { ...(e.extra ?? {}) };
  if ("meroppet" in r) { extra.meroppet = r.meroppet; extra.meroppet_tider = r.meroppet_tider ?? null; }
  if (r.stangt) { extra.tillfalligt_stangt = r.stangt; extra.stangt_till = r.till ?? null; extra.oppnar = r.oppnar ?? null; }
  if (r.tiderKalla) extra.tider_kalla = r.tiderKalla;
  // 2026-12-09: status (t.ex. stängt för renovering) och förklaring när tider saknas, utan att röra tider eller
  // metabeskrivning; notis = belagd uppgift om enheten (t.ex. att KB-posten avser samma bibliotek som en annan).
  if (r.status) { extra.status = r.status; extra.status_kort = r.statusKort ?? r.status; }
  if (r.tiderNot) extra.tider_not = r.tiderNot;
  if (r.notis) extra.notis = r.notis;
  return { ...e, ...(r.falt ?? {}), oppettider: r.stangt ? STANGT : { ...e.oppettider, ...(r.tider ?? {}) }, extra };
};

// Några gatuadresser i KB har postnummer och ort på slutet ("Hamntorget 1 234 40 Lomma"). De står redan i egna
// fält, så de tas bort ur gatuadressen; annars hamnar de dubbelt i texten och i JSON-LD:s streetAddress.
const renAdress = (e) => {
  if (!e.gatuadress || !e.postnummer) return e;
  const pn = e.postnummer.replace(/\s/g, "");
  const re = new RegExp(",?\\s+" + pn.slice(0, 3) + "\\s?" + pn.slice(3) + "\\s+" + (e.ort ?? "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$", "i");
  const g = e.gatuadress.replace(re, "").trim();
  return g === e.gatuadress ? e : { ...e, gatuadress: g };
};

// Rad för öppettider när veckans tider saknas: förklaringen om den finns, annars kontaktvägen (webbplats och telefon).
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const tiderRad = (e, x) => {
  if (x.tider_not) return { namn: "Öppettider", varde: x.tider_not };
  const webb = e.webb && /^https?:\/\//.test(e.webb) ? e.webb : null;
  const tel = e.telefon ? e.telefon : null;
  if (!webb && !tel) return null;
  const doman = webb ? webb.replace(/^https?:\/\/(www\.)?/, "").replace(/[/?#].*$/, "") : null;
  const delar = [
    webb && `<a href="${esc(webb)}" rel="nofollow noopener" target="_blank">${esc(doman)}</a>`,
    tel && `<a href="tel:${esc(tel.replace(/[^\d+]/g, ""))}">${esc(tel)}</a>`,
  ].filter(Boolean);
  return { namn: "Fråga biblioteket om öppettider", varde: { __html: delar.join(" · ") } };
};

export const KAT = laddaKatalog("data/bibliotek.json", {
  forbered: (ra) => {
    const e = renAdress(rattad(ra));
    const x = e.extra ?? {};
    const sommar = x.oppettider_sommar, vinter = x.oppettider_vinter;
    const annan = x.oppettider_sasong === "vinter" ? sommar && { namn: "Sommartider", s: sommar } : vinter && { namn: "Vintertider", s: vinter };
    // Vilka enheter som får egen sida avgörs av grunddatan före rättelserna, så att rättelserna inte skapar nya URL:er.
    return Object.defineProperty({
      ...e,
      fakta: [
        x.status && { namn: "Status", varde: x.status },
        x.tillfalligt_stangt && { namn: "Tillfälligt stängt", varde: x.tillfalligt_stangt },
        // 2026-12-10: saknade tider visas inte längre som en tom rad ("Saknas i våra källor" stod på 130 sidor).
        // Har vi en belagd förklaring (tider_not) står den kvar; annars visas vägen till tiderna – bibliotekets egen
        // webbplats och/eller telefon – som data. Finns ingen kontaktväg visas ingen rad alls.
        !x.status && !x.tillfalligt_stangt && !harOppettider(e) && tiderRad(e, x),
        x.notis && { namn: "Obs", varde: x.notis },
        x.tider_kalla && { namn: "Källa för öppettiderna", varde: x.tider_kalla },
        x.meroppet === true && { namn: "Meröppet", varde: x.meroppet_tider ? `Ja, ${typeof x.meroppet_tider === "string" ? x.meroppet_tider : veckoSammanfattning(x.meroppet_tider) ?? "med lånekort och PIN-kod"}` : "Ja, med lånekort och PIN-kod utanför ordinarie tider" },
        annan && annan.s.tider && { namn: annan.namn, varde: `${veckoSammanfattning(annan.s.tider) ?? ""}${annan.s.fran ? ` (${fran(annan.s.fran)}–${fran(annan.s.till)})` : ""}` },
      ].filter(Boolean),
    }, "_ra", { value: ra, enumerable: false });
  },
  harEgenSida: (e) => { const g = e._ra ?? e; return !!(g.gatuadress && (harOppettider(g) || g.telefon)); },
});

// Sammanslagningar med 301 (src/lib/sammanslagning.js, ägarens beslut 2026-12-11). Gäller bara aktiva rader, alltså först
// när frysningen av både från- och målsidan har släppt. Biblioteket finns kvar i listor och antal:
// - utanSida: listas utan egen sida (core visar adress, telefon och tider med ankaret #slug),
// - annars: sidan byggs inte och alla länkar pekar direkt på avsnittet på målsidan (components/Sammanslagen.astro).
for (const r of AKTIVA) {
  const e = KAT.enheter.find((x) => x.egenSida && `/${x.kommunSlug}/${x.slug}/` === r.fran);
  if (!e) continue;
  if (r.utanSida) { e.egenSida = false; e.href = r.till; }
  else { e.sammanslagen = r.till; e.href = r.till; }
}

export const SITE = {
  rost: ROST,
  tema: "bibliotek",
  tagline: "Sveriges folkbibliotek",
  tjanstText: "Oberoende biblioteksguide · Uppgifter från Kungliga bibliotekets biblioteksdatabas",
  kallor: ["Kungliga biblioteket, Biblioteksdatabasen","SCB"],
  licenser: [{ text: "Platsuppgifter och kartdata: © OpenStreetMap-bidragsgivare, tillgängliga under Open Database License (ODbL)", url: "https://www.openstreetmap.org/copyright", lanktext: "openstreetmap.org/copyright" }],
  namn: "Biblioteken",
  visningsnamn: "biblioteken.nu",
  url: "https://biblioteken.nu",
  beskrivning: "Alla folkbibliotek i Sverige med adress, telefon och öppettider – se vilka bibliotek som har öppet nu och på helger. Uppdateras varje natt.",
  organisation: "biblioteken.nu",
  // Utgivar-ID från AdSense ("ca-pub-" + 16 siffror). När det fylls i laddas AdSense-skriptet,
  // ads.txt skapas och länken "Cookieinställningar" visas i sidfoten.
  adsense: "ca-pub-8625943466316201",
  kontakt: "info@biblioteken.nu",
  ansvar: "Fristående tjänst utan koppling till Kungliga biblioteket, kommuner eller bibliotek.",
  farg: "#7a3e9d",
  meny: [{"namn":"Öppet idag","href":"/oppet-idag/"},{"namn":"Stadsbibliotek","href":"/stadsbibliotek/"},{"namn":"Guider","href":"/guider/"},{"namn":"Alla län","href":"/#lan"},{"namn":"Om","href":"/om/"}],
  sidfot: [
    { namn: "Om biblioteken.nu", href: "/om/" },
    { namn: "Källor", href: "/om/#kallor" },
    { namn: "Kontakt", href: "/om/#kontakt" },
    { namn: "Integritet och cookies", href: "/integritet/" },
  ],
  sidfotText: "Källor: Kungliga bibliotekets biblioteksdatabas och öppna kartdata.",
  natverk: [],
};
