// närmasteskyddsrum.se: konfiguration och all data som sidorna bygger på.
// Källor: Myndigheten för civilt försvar (MCF) – skyddsrumsregistret (INSPIRE-nedladdningstjänsten) och
// skyddsrumskartans öppna datatjänst (gatuadress, tätort, teknisk regel, luftrenare), SCB:s folkmängd per kommun
// och OpenStreetMap för kommungräns och stadsdel. Alla siffror på sajten räknas här, en gång, så att de är lika överallt.
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { idagStockholm, iso, franIso, MANADER, VECKODAGAR } from "@natverk/core/datum.js";
import { slug, lanKortnamn, avstandKm, kmText } from "@natverk/core/katalog.js";
import { helgdagarAr } from "../../rodadagar/src/lib/helgdagar.js";

export { slug, kmText };
export const IDAG = idagStockholm();
export const UPPDATERAD = iso(IDAG);

const las = (f) => JSON.parse(readFileSync(resolve(process.cwd(), f), "utf8"));
const RAW = las("data/skyddsrum.json");
const KRAW = las("data/kommuner.json");
// Kommuner och stadsdelar där Google autocomplete visar sökningen "skyddsrum <namn>" (seo/sokord.md).
const ORTTYP = existsSync(resolve(process.cwd(), "data/orttyp.json")) ? las("data/orttyp.json") : {};
const EFTER = existsSync(resolve(process.cwd(), "seo/efterfragan.json")) ? las("seo/efterfragan.json") : { kommuner: [], orter: [] };

// SCB:s befolkning per 1 km-ruta och statistikområden (RegSO) 2025, CC0: små härledda värden ur scripts/06-scb-harled.mjs.
export const SCB = existsSync(resolve(process.cwd(), "data/scb.json")) ? las("data/scb.json") : null;
export const SCB_RUTOR = "https://www.scb.se/hitta-statistik/regional-statistik-och-kartor/geodata/oppna-geodata/statistik-pa-rutor/";
export const SCB_REGSO = "https://www.scb.se/hitta-statistik/regional-statistik-och-kartor/regionala-indelningar/regso/";
export const SCB_VILLKOR = "https://scb.se/om-scb/om-scb.se-och-anvandningsvillkor/";
export const REGISTERDATUM = RAW.registerdatum;
export const HAMTAD = RAW.hamtad;
export const FOLKMANGD_AR = KRAW.folkmangdAr;
export const MCF_KARTA = "https://www.mcf.se/sv/verktyg--tjanster/skyddsrumskarta/";
export const MCF_BRA_ATT_VETA = "https://www.mcf.se/sv/rad-till-privatpersoner/skyddsrum-utrymning-och-varningssystem/bra-att-veta-om-skyddsrum/";
export const KRISINFO = "https://www.krisinformation.se";

export const SITE = {
  tema: "skydd",
  tagline: "Skyddsrum nära dig – med adress och vägbeskrivning",
  tjanstText: "Oberoende tjänst – bygger på Myndigheten för civilt försvars öppna skyddsrumsregister",
  kallor: ["Myndigheten för civilt försvar (MCF): skyddsrumsregistret", "SCB: folkmängd per kommun, befolkning per km-ruta och statistikområden 2025 (CC0)", "© OpenStreetMap-bidragsgivare (ODbL): kommungränser och stadsdelar"],
  namn: "Närmaste skyddsrum",
  visningsnamn: "närmasteskyddsrum.se",
  url: "https://xn--nrmasteskyddsrum-vnb.se",
  beskrivning: "Hitta närmaste skyddsrum med adress, antal platser och vägbeskrivning. Alla skyddsrum i Sveriges kommuner ur Myndigheten för civilt försvars öppna register.",
  organisation: "närmasteskyddsrum.se",
  kontakt: "info@närmasteskyddsrum.se",
  kontaktHref: "mailto:info@xn--nrmasteskyddsrum-vnb.se",
  farg: "#23272e",
  meny: [
    { namn: "Närmaste skyddsrum", href: "/#narmaste" },
    { namn: "Kommuner", href: "/kommuner/" },
    { namn: "Hesa Fredrik", href: "/hesa-fredrik/" },
    { namn: "Packlista", href: "/vad-ska-man-ha-med-sig-till-skyddsrum/" },
    { namn: "Så fungerar det", href: "/sa-fungerar-ett-skyddsrum/" },
  ],
  sidfot: [
    { namn: "Om närmasteskyddsrum.se, källor och metod", href: "/om/" },
    { namn: "Skyddsrum i Sverige i siffror", href: "/skyddsrum-i-sverige/" },
    { namn: "Kommuner utan skyddsrum", href: "/kommuner-utan-skyddsrum/" },
    { namn: "Nya skyddsrumslagen", href: "/skyddsrum-ny-lag-fastighetsagare/" },
    { namn: "Integritet", href: "/integritet/" },
  ],
  sidfotText: "Oberoende tjänst, inte en myndighet. Vi visar var skyddsrummen finns enligt registret – inte om de är iordningställda eller öppna. Officiell information vid kris: krisinformation.se, Sveriges Radio P4 och din kommun. Vid fara för liv: ring 112.",
  natverk: [],
};

// ---------- Tal och text ----------
export const tal = (n) => Math.round(n).toLocaleString("sv-SE");
export const dec = (x, d = 1) => x.toLocaleString("sv-SE", { minimumFractionDigits: d, maximumFractionDigits: d });
// Avrundning får aldrig visa 0 % för något som finns eller 100 % för något som inte är allt.
export const pct = (x, d = 0) => {
  const f = (v) => v.toLocaleString("sv-SE", { minimumFractionDigits: d, maximumFractionDigits: d });
  const steg = 10 ** -d, v = x * 100;
  if (v > 0 && v < steg / 2) return `<${f(steg)} %`;
  if (v < 100 && v >= 100 - steg / 2) return `>${f(100 - steg)} %`;
  return `${f(v)} %`;
};
export const procent = (x) => `${Math.round(x * 100)} procent`;
export const st = (n, sing, plur) => `${tal(n)} ${n === 1 ? sing : plur}`;
export const lista = (a) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} och ${a.at(-1)}`);
export const datumText = (s) => { const d = franIso(s); return `${d.getUTCDate()} ${MANADER[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
export const kortDatum = (d) => `${VECKODAGAR[d.getUTCDay()]} ${d.getUTCDate()} ${MANADER[d.getUTCMonth()]}`;
export const stor = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const PA = /^(Södermalm|Östermalm|Kungsholmen|Norrmalm|Lidingö|Värmdö|Gotland|Öland|Tjörn|Orust|Hisingen|Möllevången|Väster|Öster)$/;
/** "i Malmö" / "på Södermalm". */
export const iOrt = (namn) => `${PA.test(namn) ? "på" : "i"} ${namn}`;
export const iHela = (namn) => `${PA.test(namn) ? "på" : "i"} hela ${namn}`;
export const vagLank = (s) => `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lon}`;
/** Gatuadress om registret har en, annars fastighetsbeteckningen. */
// Adresser som registret skriver med versaler ("SL MÖRBY CENTRUM") skrivs med vanlig skiftläge; korta förkortningar (SL) behålls.
const versaler = (t) => (t && t.length > 6 && t === t.toUpperCase() && /[A-ZÅÄÖ]{3}/.test(t)
  ? t.split(" ").map((w) => (w.length <= 2 ? w : w[0] + w.slice(1).toLowerCase())).join(" ") : t);
export const plats = (s) => versaler(s.adress) ?? s.fastighet ?? `skyddsrum nr ${s.nr}`;
/** Registret har 42 poster med 1 plats (ett kodvärde, SR 15 5:21 kräver minst 30 platser för nya). De räknas inte som "minsta". */
export const MIN_VERKLIG = 10;
export const minstaSkyddsrum = (sr) => [...sr].filter((s) => s.platser >= MIN_VERKLIG).sort((a, b) => a.platser - b.platser || a.nr.localeCompare(b.nr))[0] ?? null;
export const median = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : 0; };

// ---------- Tekniska regler (byggnormer) i registret ----------
// Äldst först, med de år reglerna gällde enligt MCF:s handbok Skyddsrumskontroll SK 16 (seo/fakta-kallor.md).
export const SK16 = "https://www.mcf.se/siteassets/dokument/amnesomraden/krisberedskap-och-civilt-forsvar/befolkningsskydd/skyddsrum/handbocker/skyddsrumskontroll-sk-16_160201.pdf";
export const REGEL_AR = { A6: "1938–1940", S3: "1940–1945", S7: "1945–1950", ASKR: "1950–1961", NSKR: "1961–1974", TB74: "1974–1978", TB78: "1978–1992", SR: "1992–" };
export const REGLER = ["A6", "S3", "S7", "ASKR", "NSKR", "TB74", "TB78", "TB78 i bef byggnad", "SR", "SR ombyggnad"];
export const regelOrdning = (r) => { const i = REGLER.indexOf(r); return i < 0 ? 99 : i; };
const OMBYGGD = { "TB78 i bef byggnad": "Ombyggnad i befintlig byggnad (TB78)", "SR ombyggnad": "Ombyggnad i befintlig byggnad (SR)" };
export const regelText = (r) => (!r ? "Uppgift saknas" : REGEL_AR[r] ? `${r} (${REGEL_AR[r]})` : OMBYGGD[r] ?? r);
/** Luftrenarens status enligt handboken SK 16 (FAG enda godkända typen för normalskyddsrum; sandfilter ska bytas;
 * gas- och dimfilter godtas inte längre). LRA och "saknas" kommenteras inte (ej belagt, seo/fakta-kallor.md). */
export const LUFT_STATUS = { FAG: "Godkänd typ (SK 16)", Sandfilter: "Ska bytas (SK 16)", "Gas- och dimfilter": "Godtas inte längre (SK 16)" };
/** Byggperioder enligt byggregeln. Registret har inget byggår, bara regeln; årtalen är reglernas giltighet enligt SK 16. */
export const PERIODER = [
  { namn: "1938–1961", regler: ["A6", "S3", "S7", "ASKR"], text: "A6–ASKR (1938–1961)" },
  { namn: "1961–1992", regler: ["NSKR", "TB74", "TB78", "TB78 i bef byggnad"], text: "NSKR–TB78 (1961–1992)" },
  { namn: "1992–", regler: ["SR", "SR ombyggnad"], text: "SR (1992–)" },
];
export const periodAndelar = (a) => PERIODER.map((p) => (a.length ? a.filter((s) => p.regler.includes(s.regel)).length / a.length : 0));
const regelGrupp = (r) => (!r ? null : /^(S3|S7|A6)$/.test(r) ? "aldst" : /^(ASKR|NSKR)$/.test(r) ? "mellan" : /^TB/.test(r) ? "tb" : /^SR/.test(r) ? "sr" : null);

// ---------- Skyddsrum ----------
export const ALLA = RAW.skyddsrum.map((s) => ({ ...s, kommunSlug: slug(s.kommun), grupp: regelGrupp(s.regel) }));
const summa = (a) => a.reduce((x, s) => x + s.platser, 0);
const andel = (a, f) => (a.length ? a.filter(f).length / a.length : 0);
export const TOTALT = {
  antal: ALLA.length, platser: summa(ALLA), begransade: ALLA.filter((s) => s.begransad).length,
  median: median(ALLA.map((s) => s.platser)), medAdress: ALLA.filter((s) => s.adress).length,
};
export const FOLK_SVERIGE = KRAW.kommuner.reduce((a, k) => a + (k.folkmangd ?? 0), 0);
export const TACKNING_SVERIGE = TOTALT.platser / FOLK_SVERIGE;
export const RIKET = {
  begr: TOTALT.begransade / TOTALT.antal,
  sr: andel(ALLA, (s) => s.grupp === "sr"), aldst: andel(ALLA, (s) => s.grupp === "aldst"),
  sand: andel(ALLA, (s) => s.luft === "Sandfilter"), stora: andel(ALLA, (s) => s.platser >= 500),
  sma: andel(ALLA, (s) => s.platser < 60),
  perioder: periodAndelar(ALLA),
};

// ---------- Kommuner ----------
const perKommun = new Map();
for (const s of ALLA) (perKommun.get(s.kommunkod) ?? perKommun.set(s.kommunkod, []).get(s.kommunkod)).push(s);
const sokta = new Set(EFTER.kommuner);
/** Kommuner med minst så här många skyddsrum (och sökefterfrågan) får egen sida; övriga blir avsnitt på länssidan. */
export const MIN_KOMMUN = 5;
// Sammanslagningar med 301 (ägarens beslut 2026-12-11, src/data/sammanslagningar.json): sidan byggs inte, länkar går
// direkt till målet och 301-raderna skrivs vid bygget (astro.config.mjs). Gotlands län har en enda kommun, så länssidan
// är kommunsidan; små kommuner blir avsnitt på länssidan och små stadsdelar avsnitt på kommunsidan.
export const SAMMANSLAGNINGAR = las("src/data/sammanslagningar.json");
const SAMMAN = new Map(SAMMANSLAGNINGAR.map((r) => [r.fran, r.till]));

export const KOMMUNER = KRAW.kommuner.map((k) => {
  const sr = (perKommun.get(k.kommunkod) ?? []).sort((a, b) => b.platser - a.platser || a.nr.localeCompare(b.nr));
  const tackning = k.folkmangd ? k.platser / k.folkmangd : 0;
  const lat = sr.length ? sr.reduce((a, s) => a + s.lat, 0) / sr.length : k.mitt?.lat ?? null;
  const lon = sr.length ? sr.reduce((a, s) => a + s.lon, 0) / sr.length : k.mitt?.lon ?? null;
  // Habo och Håbo blir båda "habo": då får båda länet i adressen.
  const s = KRAW.kommuner.filter((x) => slug(x.namn) === slug(k.namn)).length > 1 ? `${slug(k.namn)}-${slug(lanKortnamn(k.lan))}` : slug(k.namn);
  return {
    ...k, slug: s, skyddsrum: sr, tackning, lat, lon,
    median: median(sr.map((x) => x.platser)),
    egenSida: sr.length >= MIN_KOMMUN && (sokta.size === 0 || sokta.has(k.namn.toLowerCase())) && !SAMMAN.has(`/${s}/`),
    sammanslagen: SAMMAN.has(`/${s}/`),
  };
}).sort((a, b) => a.namn.localeCompare(b.namn, "sv"));

[...KOMMUNER].sort((a, b) => b.tackning - a.tackning).forEach((k, i) => { k.rank = i + 1; });
export const kommunMedKod = (kod) => KOMMUNER.find((k) => k.kommunkod === kod);

// ---------- Län ----------
export const LAN = [...new Set(KOMMUNER.map((k) => k.lan))].filter(Boolean).sort((a, b) => a.localeCompare(b, "sv")).map((namn) => {
  const kommuner = KOMMUNER.filter((k) => k.lan === namn);
  const sr = kommuner.flatMap((k) => k.skyddsrum);
  const platser = summa(sr), folk = kommuner.reduce((a, k) => a + (k.folkmangd ?? 0), 0);
  return { namn, kortnamn: lanKortnamn(namn), slug: slug(lanKortnamn(namn)), kommuner, skyddsrum: sr, antal: sr.length, platser, folk, tackning: folk ? platser / folk : 0 };
});
[...LAN].sort((a, b) => b.tackning - a.tackning).forEach((l, i) => { l.rank = i + 1; });
for (const k of KOMMUNER) {
  k.lanObj = LAN.find((l) => l.namn === k.lan);
  const iLan = [...k.lanObj.kommuner].sort((a, b) => b.tackning - a.tackning);
  k.lanRank = iLan.indexOf(k) + 1;
  k.lanAntal = iLan.length;
}
/** Sant om länet har egen sida (inte sammanslagen med en kommunsida). */
export const lanEgenSida = (l) => !SAMMAN.has(`/lan/${l.slug}/`);
/** Sökväg till länets innehåll: länssidan, eller avsnittet på kommunsidan som länssidan slagits ihop med. */
export const lanHref = (l) => SAMMAN.get(`/lan/${l.slug}/`) ?? `/lan/${l.slug}/`;
/** Sökväg till kommunens innehåll: egen sida, annars avsnittet på länssidan eller sidan för kommuner utan skyddsrum. */
export const kommunHref = (k) => (k.egenSida ? `/${k.slug}/` : k.antal === 0 ? `/kommuner-utan-skyddsrum/#${k.slug}` : `/lan/${k.lanObj.slug}/#${k.slug}`);

// ---------- Stadsdelar och orter (OSM-koppling, inom kommunen) ----------
const sokOrt = new Set(EFTER.orter);
export const MIN_ORT = 40;
for (const k of KOMMUNER) {
  const m = new Map();
  for (const s of k.skyddsrum) {
    const n = s.ort ?? "Övriga";
    (m.get(n) ?? m.set(n, { namn: n, slug: slug(n), skyddsrum: [] }).get(n)).skyddsrum.push(s);
  }
  k.orter = [...m.values()].map((o) => ({ ...o, antal: o.skyddsrum.length, platser: summa(o.skyddsrum), kommun: k }))
    .sort((a, b) => b.antal - a.antal || a.namn.localeCompare(b.namn, "sv"));
  // Egen sida bara med sökefterfrågan, tillräckligt med egen data och när orten inte är (nästan) hela kommunen.
  for (const o of k.orter) {
    o.egenSida = k.egenSida && o.namn !== "Övriga" && o.namn !== k.namn && o.antal >= MIN_ORT && o.antal < 0.8 * k.antal
      && sokOrt.has(o.namn.toLowerCase()) && !["kommuner", "lan", "om"].includes(o.slug);
    o.sammanslagen = SAMMAN.has(`/${k.slug}/${o.slug}/`);
    if (o.sammanslagen) o.egenSida = false;
    o.lat = o.skyddsrum.reduce((a, s) => a + s.lat, 0) / o.antal;
    o.lon = o.skyddsrum.reduce((a, s) => a + s.lon, 0) / o.antal;
    o.median = median(o.skyddsrum.map((s) => s.platser));
  }
}
// Sökningen "skyddsrum norrmalm" gäller en plats, inte alla med samma namn: bara den ort med flest skyddsrum
// får sidan, och namn som också är ett kommunnamn (Sjöbo, Bräcke) räknas som kommunsökningar.
{
  const kommunNamn = new Set(KOMMUNER.map((k) => k.namn.toLowerCase()));
  const basta = new Map();
  for (const o of KOMMUNER.flatMap((k) => k.orter)) {
    const n = o.namn.toLowerCase();
    if (!basta.has(n) || basta.get(n).antal < o.antal) basta.set(n, o);
  }
  for (const o of KOMMUNER.flatMap((k) => k.orter)) {
    if (!o.egenSida) continue;
    const n = o.namn.toLowerCase();
    // Finns namnet (med minst 10 skyddsrum) i flera kommuner: den kommun som autocomplete nämner.
    // Nämner förslagen ingen kommun gäller sökningen troligen den folkrikaste kommunen med namnet.
    const med = KOMMUNER.filter((k) => k.orter.some((x) => x.namn.toLowerCase() === n && x.antal >= 10)).sort((x, y) => y.folkmangd - x.folkmangd);
    const forslag = (EFTER.forslag?.[n] ?? []).map((f) => f.toLowerCase());
    const namnad = med.find((k) => forslag.some((f) => f.includes(k.namn.toLowerCase())));
    const ratt = med.length > 1 ? (namnad ?? med[0]) === o.kommun : basta.get(n) === o;
    if (kommunNamn.has(n) || !ratt) o.egenSida = false;
  }
}
// Varje skyddsrum kopplas till närmaste ortnamnspunkt, så en stor ort delas på angränsande delområden.
// Grannområden (tyngdpunkt inom 2 km, samma kommun) visas på sidan; är de tillsammans större än
// en stad (OSM place=city/town) själv beskriver namnet bara stadskärnan (t.ex. Visby) och får ingen egen sida.
for (const k of KOMMUNER) for (const o of k.orter) {
  o.nara = k.orter.filter((x) => x !== o && x.namn !== "Övriga" && x.namn !== k.namn && avstandKm(o, x) <= 2)
    .sort((a, b) => b.antal - a.antal);
  const stad = (ORTTYP[o.namn] ?? []).some((t) => t === "city" || t === "town");
  if (o.egenSida && stad && o.nara.reduce((a, x) => a + x.antal, 0) > o.antal) o.egenSida = false;
}
export const ORTER = KOMMUNER.flatMap((k) => k.orter.filter((o) => o.egenSida));
export const ortHref = (o) => (o.egenSida ? `/${o.kommun.slug}/${o.slug}/` : o.kommun.egenSida ? `/${o.kommun.slug}/#${o.slug}` : kommunHref(o.kommun));
export const KOMMUNSIDOR = KOMMUNER.filter((k) => k.egenSida);
export const UTAN = KOMMUNER.filter((k) => k.antal === 0);

// ---------- SCB:s tätorter 2025 och MCF:s skyddsrumstätorter (SR 15, bilaga A) ----------
// data/tatorter.json byggs av scripts/04-tatorter.mjs: skyddsrummen innanför SCB:s (förenklade) tätortsgräns
// och det närmaste skyddsrummet från tätortens mittpunkt.
const TRAW = existsSync(resolve(process.cwd(), "data/tatorter.json")) ? las("data/tatorter.json") : { tatorter: [] };
const SR15RAW = las("data/sr15-skyddsrumstatorter.json");
export const SR15 = { url: SR15RAW.url, kalla: SR15RAW.kalla, orter: SR15RAW.orter };
export const SCB_TATORT = { kalla: TRAW.kalla, url: TRAW.url, ar: (TRAW.referensdag ?? "2025").slice(0, 4) };
const srMedNr = new Map(ALLA.map((s) => [s.nr, s]));
const sr15Namn = new Set(SR15RAW.orter);
// SCB slår ibland ihop tätorter ("Sundsvall och Timrå"); en tätort räknas som skyddsrumstätort om något av namnen finns i bilaga A.
const delnamn = (n) => n.split(/, | och /);
export const TATORTER = TRAW.tatorter.map((t) => {
  const sr = t.sr.map((nr) => srMedNr.get(nr)).filter(Boolean);
  const platser = summa(sr);
  const kommuner = new Set(sr.map((s) => s.kommunkod));
  const n = t.narmast && srMedNr.get(t.narmast.nr);
  return {
    kod: t.kod, namn: t.namn, kommunkod: t.kommunkod, bef: t.bef, lat: t.lat, lon: t.lon, skyddsrum: sr, antal: sr.length, platser,
    tackning: t.bef ? platser / t.bef : 0, flerKommuner: kommuner.size > 1, narmast: n ? { s: n, km: t.narmast.km } : null,
    sr15: delnamn(t.namn).filter((x) => sr15Namn.has(x)),
  };
});
// Ett namn i bilaga A gäller bara den största tätorten som bär namnet: "Mora" i "Enbacka, Mora och Naglarby"
// (Säters kommun) är inte skyddsrumstätorten Mora.
for (const t of TATORTER) t.sr15 = t.sr15.filter((n) => TATORTER.filter((x) => delnamn(x.namn).includes(n)).sort((a, b) => b.bef - a.bef)[0] === t);
// Varje namn i bilaga A kopplas till en kommun: kommunnamnet, annars SCB-tätorten med flest invånare, annars handkopplat.
export const SR15_KOMMUN = new Map(SR15RAW.orter.map((n) => {
  const k = KOMMUNER.find((x) => x.namn === n);
  const t = TATORTER.filter((x) => delnamn(x.namn).includes(n)).sort((a, b) => b.bef - a.bef)[0];
  return [n, k?.kommunkod ?? SR15RAW.kommun[n] ?? t?.kommunkod ?? null];
}));
for (const k of KOMMUNER) {
  k.sr15 = SR15RAW.orter.filter((n) => SR15_KOMMUN.get(n) === k.kommunkod);
  // Kommunens egna tätorter plus tätorter i en grannkommun som har skyddsrum i den här kommunen (t.ex. Solna i Stockholms tätort).
  k.tatorter = TATORTER.filter((t) => t.kommunkod === k.kommunkod || t.skyddsrum.some((s) => s.kommunkod === k.kommunkod))
    .sort((a, b) => b.bef - a.bef);
  k.iTatort = k.skyddsrum.length ? k.tatorter.reduce((a, t) => a + t.skyddsrum.filter((s) => s.kommunkod === k.kommunkod).length, 0) : 0;
}
for (const l of LAN) l.tatorter = TATORTER.filter((t) => KOMMUNER.find((k) => k.kommunkod === t.kommunkod)?.lan === l.namn).sort((a, b) => b.bef - a.bef);
// Skyddsrum innanför SCB-gränsen för tätorter som finns i bilaga A (för Sundsvall och Timrå m.fl. hela den sammanslagna tätorten).
{
  const tat = new Set();
  for (const n of SR15RAW.orter) { const t = TATORTER.filter((x) => delnamn(x.namn).includes(n)).sort((a, b) => b.bef - a.bef)[0]; if (t) tat.add(t); }
  const sr = [...tat].flatMap((t) => t.skyddsrum);
  SR15.tatorter = [...tat];
  SR15.antal = sr.length; SR15.platser = summa(sr); SR15.bef = [...tat].reduce((a, t) => a + t.bef, 0);
}
export const I_TATORT = TATORTER.reduce((a, t) => a + t.antal, 0);
/** Storleksklasser. 120 platser är det största som får byggas enligt SR 15 (5:21). */
export const STORLEK = [
  { namn: "Under 60 platser", f: (s) => s.platser < 60 },
  { namn: "60–120 platser", f: (s) => s.platser >= 60 && s.platser <= 120 },
  { namn: "121–499 platser", f: (s) => s.platser > 120 && s.platser < 500 },
  { namn: "500 platser eller fler", f: (s) => s.platser >= 500 },
];

/** Närmaste skyddsrum från en punkt. */
export function narmast(punkt, n = 5, filter = () => true) {
  return ALLA.filter(filter).map((s) => ({ s, km: avstandKm(punkt, s) })).sort((a, b) => a.km - b.km).slice(0, n);
}
/** Grannkommuner efter avstånd mellan skyddsrummens medelpunkter. */
export function grannar(k, n = 6) {
  if (k.lat == null) return [];
  return KOMMUNER.filter((x) => x !== k && x.lat != null && x.antal > 0)
    .map((x) => ({ k: x, km: avstandKm(k, x) })).sort((a, b) => a.km - b.km).slice(0, n);
}

// ---------- Hesa Fredrik: provlarm 15.00 första helgfria måndagen i mars, juni, september och december ----------
export function provlarm(fran = IDAG, antal = 4) {
  const ut = [];
  for (let y = fran.getUTCFullYear(); ut.length < antal; y++) {
    const helg = new Set(helgdagarAr(y).filter((h) => h.typ === "rod").map((h) => iso(h.datum)));
    for (const m of [3, 6, 9, 12]) {
      let d = new Date(Date.UTC(y, m - 1, 1));
      while (d.getUTCDay() !== 1 || helg.has(iso(d))) d = new Date(d.getTime() + 86400000);
      if (iso(d) >= iso(fran) && ut.length < antal) ut.push(d);
    }
  }
  return ut;
}

// ---------- Rutor för verktyget "Närmaste skyddsrum" (0,5 × 0,5 grader) ----------
export const RUTA = 0.5;
export const rutaAv = (lat, lon) => `${Math.floor(lat / RUTA)}_${Math.floor(lon / RUTA)}`;
export function rutor() {
  const m = new Map();
  for (const s of ALLA) {
    const r = rutaAv(s.lat, s.lon);
    (m.get(r) ?? m.set(r, []).get(r)).push([s.lat, s.lon, s.platser, s.begransad ? 1 : 0, plats(s), s.tatort ?? s.ort ?? "", s.kommun, kommunHref(KOMMUNER.find((k) => k.kommunkod === s.kommunkod))]);
  }
  return m;
}

// SCB-värden per kommun och län (null om data/scb.json saknas).
export const scbKommun = (k) => SCB?.kommuner?.[k.kommunkod] ?? null;
export const scbLan = (l) => SCB?.lan?.[l.kommuner[0]?.kommunkod.slice(0, 2)] ?? null;
// Placering bland 290 kommuner efter andel invånare inom 2 km från ett skyddsrum (1 = störst andel).
export const AVST_RANG = (() => {
  if (!SCB) return {};
  const l = Object.entries(SCB.kommuner).sort((a, b) => b[1].inom[2] - a[1].inom[2]);
  return Object.fromEntries(l.map(([kod], i) => [kod, i + 1]));
})();
// Statistikområden (RegSO) som har minst ett av ortens skyddsrum.
export const regsoForOrt = (o) => (SCB?.regso?.[o.kommun.kommunkod] ?? []).filter((r) => r.orter[o.namn]).sort((a, b) => b.orter[o.namn] - a.orter[o.namn]);
