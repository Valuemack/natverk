// Hittar datakonflikter mellan källorna för varje bibliotek (ombyggnaden 2026-12-17):
//   - KB:s biblioteksdatabas (data/bibliotek.json, byggd ur data/raw/bibdb-se.json)
//   - OpenStreetMap (data/raw/osm-libraries.json, matchad via extra.osm_id)
//   - fördjupningarna (src/data/fordjupning/*.json, kontrollerade mot bibliotekets eller kommunens webbplats)
//   - rättelserna (src/data/rattelser.json), som sajten lägger ovanpå grunddatan
//
// Kontrollerna görs på uppgifterna SOM DE VISAS, alltså efter rättelserna. En konflikt som redan rättats syns inte.
// Varje träff skrivs med båda värdena och källorna; den bäst belagda källan avgör (bibliotekets egen webbplats via
// fördjupningen > rättelse med källa > KB > OSM). Rättelsen förs in för hand i src/data/rattelser.json.
//
//   node scripts/datakonflikter.mjs [--json data/datakonflikter.json]
//
// Utfall: tabell per konflikttyp till stdout, och hela listan som JSON om --json anges.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const rot = resolve(import.meta.dirname, "..");
const las = (p) => JSON.parse(readFileSync(resolve(rot, p), "utf8").replace(/^﻿/, ""));
const BIB = las("data/bibliotek.json");
const RATT = las("src/data/rattelser.json");
const OSM = new Map(las("data/raw/osm-libraries.json").libraries.map((o) => [o.osm, o]));
const FD = readdirSync(resolve(rot, "src/data/fordjupning")).filter((f) => f.endsWith(".json"))
  .map((f) => ({ fil: f, ...las(`src/data/fordjupning/${f}`) }));
const SAMMAN = las("src/data/sammanslagningar.json");

// ---- Rättelserna, samma regler som src/site.js ----------------------------------------------------------------
const IDAG = new Date().toISOString().slice(0, 10);
function rattad(e) {
  let r = RATT[e.id];
  if (!r || typeof r !== "object" || (r.fran && IDAG < r.fran) || (r.till && IDAG > r.till)) return { ...e, _ratt: null };
  if (r.hoppaOver?.length) {
    r = { ...r, falt: { ...(r.falt ?? {}) } };
    for (const d of r.hoppaOver) { if (d.startsWith("falt.")) delete r.falt[d.slice(5)]; else if (d === "meroppet") { delete r.meroppet; delete r.meroppet_tider; } else delete r[d]; }
  }
  const extra = { ...e.extra };
  if ("meroppet" in r) { extra.meroppet = r.meroppet; extra.meroppet_tider = r.meroppet_tider ?? null; }
  if (r.stangt) extra.tillfalligt_stangt = r.stangt;
  if (r.status) extra.status = r.status;
  return { ...e, ...(r.falt ?? {}), oppettider: r.stangt ? {} : { ...e.oppettider, ...(r.tider ?? {}) }, extra, _ratt: r };
}
// Dubbletter i KB:s databas (rättelse med dubblettAv) visas inte på sajten och kontrolleras inte.
const ENHETER = BIB.filter((e) => !RATT[e.id]?.dubblettAv).map(rattad);

// ---- Hjälpare -------------------------------------------------------------------------------------------------
const gataNyckel = (s) => String(s ?? "").toLowerCase().replace(/\bs:t\b/g, "sankt").replace(/[^a-zåäöé0-9]/g, "");
// Samma adress skriven olika ("Carl Krooks gata 24" / "Krooks gata 24", "Rundgatan 4, 294 31 Sölvesborg" / "Rundgatan 4",
// "Poesigatan 20" / "Poesigatan 20D") räknas inte som konflikt.
const sammaAdress = (a, b) => { const x = gataNyckel(String(a).replace(/,.*$/, "")), y = gataNyckel(String(b).replace(/,.*$/, ""));
  return !!x && !!y && (x === y || x.includes(y) || y.includes(x) || x.replace(/[a-zåäö]$/, "") === y.replace(/[a-zåäö]$/, "")); };
const gataUtanNr = (s) => String(s ?? "").replace(/\s*\d+.*$/, "").trim();
const siffror = (s) => String(s ?? "").replace(/\D/g, "").replace(/^46/, "0");
const SUFFIX = "vägen|gatan|torget|torg|plan|platsen|plats|gränd|grand|allé|allén|backe|backen|stigen|leden|väg|gata|stråket|esplanaden|promenaden|kajen|parken|gården|ringen|längan|vägen|liden|höjden|slingan|kroken|bron";
const ADRESS = new RegExp(`\\b((?:[A-ZÅÄÖ][\\wåäöéü:.-]*\\s)?[A-ZÅÄÖ]?[\\wåäöéü-]*(?:${SUFFIX}))\\s(\\d{1,4}[A-Za-z]?)(?![\\d–-])`, "g");
const GENERISKA = new Set(["bibliotek", "biblioteket", "stadsbibliotek", "stadsbiblioteket", "kommunbibliotek", "folkbibliotek", "filial", "och", "i", "på", "kommuns", "kommun", "huvudbibliotek", "sockenbibliotek", "biblioteksfilial", "närbibliotek", "ab"]);
const kannetecken = (e) => e.namn.toLowerCase().replace(/[(),]/g, " ").split(/\s+/)
  .map((w) => w.replace(/s$/, "")).filter((w) => w.length > 2 && !GENERISKA.has(w) && !GENERISKA.has(w + "s"));
const meningar = (t) => String(t).split(/(?<=[.!?])\s+/).filter(Boolean);
const DAG = { måndag: "mon", tisdag: "tue", onsdag: "wed", torsdag: "thu", fredag: "fri", lördag: "sat", söndag: "sun" };
const ORDNING = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const tidMin = (s) => { const [h, m = "0"] = String(s).split(/[.:]/); return +h * 60 + +m; };
const intervall = (v) => { const m = String(v ?? "").match(/(\d{1,2})[:.](\d{2})\s*-\s*(\d{1,2})[:.](\d{2})/); return m ? [+m[1] * 60 + +m[2], +m[3] * 60 + +m[4]] : null; };

// Texter i en fördjupning, med avsnittets rubrik (för att veta vilket bibliotek en mening gäller).
const texter = (d) => [
  ...(d.svar ? [{ rubrik: "", text: d.svar, kallor: [] }] : []),
  ...(d.avsnitt ?? []).flatMap((a) => [...(a.stycken ?? []), ...(a.punkter ?? [])].map((t) => ({ rubrik: a.rubrik, text: t, kallor: a.kallor ?? [] }))),
  ...(d.fragor ?? []).map((f) => ({ rubrik: f.fraga, text: f.svar, kallor: f.kallor ?? [] })),
];
// Vilka bibliotek en fördjupning handlar om: enhetssidans bibliotek, eller alla i kommunen för en kommunsida.
const sidansEnheter = (d) => {
  const [kommunSlug, enhetSlug] = d.sida.split("/").filter(Boolean);
  return ENHETER.filter((e) => (e.kommunSlug ?? slugKommun(e)) === kommunSlug && (!enhetSlug || e.extra?.slug === enhetSlug));
};
const slugKommun = (e) => e.kommun.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const konflikter = [];
const sett = new Set();
const lagg = (typ, e, falt) => { const n = `${typ}|${e.id}|${falt.dag ?? ""}|${falt.annan}`; if (sett.has(n)) return; sett.add(n); konflikter.push({ typ, id: e.id, namn: e.namn, kommun: e.kommun, ...falt }); };

// ---- 1. OSM mot visad adress --------------------------------------------------------------------------------
for (const e of ENHETER) {
  const o = e.extra?.osm_id && OSM.get(e.extra.osm_id);
  const t = o?.tags ?? {};
  if (t["addr:street"] && e.gatuadress) {
    const osmAdr = `${t["addr:street"]}${t["addr:housenumber"] ? " " + t["addr:housenumber"] : ""}`;
    const sammaGata = gataNyckel(gataUtanNr(osmAdr)) === gataNyckel(gataUtanNr(e.gatuadress));
    const sammaNr = !t["addr:housenumber"] || gataNyckel(e.gatuadress).endsWith(gataNyckel(t["addr:housenumber"]));
    if ((!sammaGata || !sammaNr) && !sammaAdress(osmAdr, e.gatuadress) && !gataNyckel(e.gatuadress).includes(gataNyckel(osmAdr))) lagg("adress_osm", e, { visad: e.gatuadress, annan: osmAdr, kalla: `https://www.openstreetmap.org/${o.osm}`, rattad: !!e._ratt?.falt?.gatuadress });
  }
  // Meröppet i OSM (opening_hours:self_service) när sajten säger att biblioteket inte har meröppet.
  if (t["opening_hours:self_service"] && e.extra?.meroppet === false) {
    lagg("meroppet_osm", e, { visad: "inte meröppet", annan: `OSM self_service: ${t["opening_hours:self_service"]}`, kalla: `https://www.openstreetmap.org/${o.osm}`, rattad: e._ratt && "meroppet" in e._ratt });
  }
}

// ---- 2–5. Fördjupningarna mot visade uppgifter ---------------------------------------------------------------
for (const d of FD) {
  const sidans = sidansEnheter(d);
  if (!sidans.length) { konflikter.push({ typ: "fordjupning_utan_enhet", sida: d.sida }); continue; }
  const enhetssida = d.sida.split("/").filter(Boolean).length === 2;
  // Alla bibliotek i kommunen, för att se vilket bibliotek en mening handlar om (en enhetssida nämner ofta grannarna).
  const kommunens = ENHETER.filter((e) => slugKommun(e) === d.sida.split("/")[1]);
  const kalla = (idx) => idx.map((i) => d.kallor?.[i]?.url).filter(Boolean).join(" ");
  const namnPos = (e, lc) => { for (const w of [e.namn.toLowerCase(), ...kannetecken(e)]) { const i = lc.indexOf(w); if (i >= 0) return i; } return -1; };
  for (const { rubrik, text, kallor } of texter(d)) {
    for (const m of meningar(text)) {
      const lc = m.toLowerCase().replace(/\S+@\S+|https?:\/\/\S+|www\.\S+/g, " ");
      const namnda = kommunens.filter((e) => namnPos(e, lc) >= 0);
      // Meningen gäller ett bibliotek när den nämner just det (och inget annat), när avsnittets rubrik nämner det, eller
      // – på en enhetssida – när den säger "biblioteket" utan att nämna något annat bibliotek.
      let galler = namnda.length === 1 ? namnda : [];
      if (!namnda.length) galler = enhetssida ? sidans : kommunens.filter((e) => namnPos(e, rubrik.toLowerCase()) >= 0);
      const e = galler.length === 1 ? galler[0] : null;
      if (e) {
        // 2. Adress: meningen säger var biblioteket ligger.
        if (/\b(ligger|finns|adress|besöksadress|inrymt)\b/i.test(m) && !/\b(flyttade|flyttat|tidigare|förr|år \d{4}|\d{4} flyttade)\b/i.test(m) && e.gatuadress) {
          for (const [, gata, nr] of m.matchAll(ADRESS)) {
            const adr = `${gata.trim()} ${nr}`;
            if (/^plan$/i.test(gata.trim()) || sammaAdress(adr, e.gatuadress) || gataNyckel(e.gatuadress).includes(gataNyckel(adr))) continue;
            const fore = m.slice(0, m.indexOf(gata)).toLowerCase();
            if (/entré|ingång|parkering|medborgarkontor|turistinformation/.test(fore)) continue;
            lagg("adress_fordjupning", e, { visad: e.gatuadress, annan: adr, sida: d.sida, mening: m, kalla: kalla(kallor), rattad: !!e._ratt?.falt?.gatuadress });
          }
        }
        // 3. Telefon.
        const tel = m.match(/\b[Tt]elefon(?:nummer)?\s*:?\s*((?:0|\+46)[\d\s-]{6,14}\d)/);
        if (tel && e.telefon && siffror(tel[1]) !== siffror(e.telefon) && !/biljett|fritidsenhet|bokning|kassa/i.test(m)) lagg("telefon_fordjupning", e, { visad: e.telefon, annan: tel[1], sida: d.sida, mening: m, kalla: kalla(kallor) });
        // 5. Ordinarie tider: "måndag–torsdag 10–19" när meningen gäller bibliotekets egna tider.
        if (/\böppet\b/i.test(m) && !/meröpp|konsthall|medborgarkontor|café|kafé|drop-in|bokbuss|simhall|museum|sommar|jul|vecka \d/i.test(m) && Object.values(e.oppettider ?? {}).some(Boolean)) {
          const re = /(måndag|tisdag|onsdag|torsdag|fredag|lördag|söndag)(?:ar)?(?:\s*(?:–|-|till)\s*(måndag|tisdag|onsdag|torsdag|fredag|lördag|söndag)(?:ar)?)?\s*(?:klockan\s*)?(\d{1,2}(?:[.:]\d{2})?)\s*–\s*(\d{1,2}(?:[.:]\d{2})?)/gi;
          for (const [, d1, d2, a, b] of m.matchAll(re)) {
            const i1 = ORDNING.indexOf(DAG[d1.toLowerCase()]), i2 = d2 ? ORDNING.indexOf(DAG[d2.toLowerCase()]) : i1;
            for (let i = i1; i <= i2; i++) {
              const v = intervall(e.oppettider[ORDNING[i]]);
              if (v && (v[0] !== tidMin(a) || v[1] !== tidMin(b))) lagg("tider_fordjupning", e, { dag: ORDNING[i], visad: e.oppettider[ORDNING[i]], annan: `${a}–${b}`, sida: d.sida, mening: m, kalla: kalla(kallor) });
            }
          }
        }
        // 6. Stängt: texten säger att biblioteket är stängt men sajten visar tider utan status.
        if (/\b(är|håller) (tillfälligt )?stängt\b|stängt för renovering/i.test(m) && !/\b(söndag|lördag|måndag|helg|jul|midsommar|påsk|sommar|december|januari|halva|del av)/i.test(m) && !/\b(var|hade|\d{4}–\d{4})\b/.test(m)
          && !e.extra?.status && !e.extra?.tillfalligt_stangt) lagg("stangt_fordjupning", e, { visad: "öppet enligt tiderna", annan: "texten säger stängt", sida: d.sida, mening: m, kalla: kalla(kallor) });
      }
      // 4. Meröppet, per bibliotek som meningen nämner (listor som "meröppet finns i Molkom, Skåre och Väse").
      if (/meröpp/i.test(m)) {
        const kand = namnda.length ? namnda : e ? [e] : [];
        const positiv = /(?:^|\s)(har|finns|erbjuder|blev|är)\s[^.]{0,80}meröpp|meröpp[^.]{0,40}\s(på|i|finns)\s|meröppna bibliotek(en)? (i|är)|kommunens (första |enda )?meröppna/i.test(m)
          && !/registrera sig|registrering|lista över|inga meröppna|anger inte|anger inga|fungerar inte|kan inte läsas|upphör|avregistreras|använt meröppet|spärrat|planen|satsningen/i.test(m);
        for (const x of kand) {
          const i = namnPos(x, lc);
          const fore = i >= 0 ? lc.slice(Math.max(0, i - 30), i) : "";
          const efter = i >= 0 ? lc.slice(i, i + 70) : "";
          const nej = /\b(inte|men inte|ej|utom)\s*$/.test(fore.trim() + " ").valueOf() || /\binte\s+\S*\s*$/.test(fore)
            || /\b(saknar|saknas|finns inte|inte med|inte i)\b/.test(efter) || (!namnda.length && /\b(inte|saknar|ingen|inget)\b[^.]{0,40}meröpp/i.test(m));
          if (nej && x.extra?.meroppet === true) lagg("meroppet_fordjupning", x, { visad: "meröppet", annan: "texten säger inte meröppet", sida: d.sida, mening: m, kalla: kalla(kallor) });
          else if (!nej && positiv && x.extra?.meroppet !== true) lagg("meroppet_fordjupning", x, { visad: x.extra?.meroppet === false ? "inte meröppet" : "okänt", annan: "texten säger meröppet", sida: d.sida, mening: m, kalla: kalla(kallor) });
        }
        // "X är kommunens meröppna bibliotek": då har inget annat bibliotek i kommunen meröppet.
        if (e && /kommunens (enda )?meröppna bibliotek|det är [^.]* som har meröppet/i.test(m)) {
          for (const x of kommunens.filter((x) => x !== e && x.extra?.meroppet === true)) {
            lagg("meroppet_fordjupning", x, { visad: "meröppet", annan: `${e.namn} beskrivs som kommunens meröppna bibliotek`, sida: d.sida, mening: m, kalla: kalla(kallor) });
          }
        }
      }
    }
  }
}

// ---- 7. Sammanslagningar som pekar på bibliotek som inte finns ----------------------------------------------------
for (const r of SAMMAN) {
  const [k, s] = r.fran.split("/").filter(Boolean);
  if (!BIB.some((e) => e.extra?.slug === s && slugKommun(e) === k)) konflikter.push({ typ: "sammanslagning_utan_enhet", fran: r.fran });
}

// ---- Rapport --------------------------------------------------------------------------------------------------
const perTyp = Map.groupBy(konflikter, (k) => k.typ);
console.log(`Datakonflikter efter rättelserna (${konflikter.length}):`);
for (const [typ, l] of perTyp) {
  console.log(`\n${typ} (${l.length})`);
  for (const k of l) console.log(`  ${k.namn ?? k.sida ?? k.fran} (${k.kommun ?? ""}) ${k.dag ?? ""}: visas "${k.visad ?? ""}", annan källa "${k.annan ?? ""}"${k.sida ? ` [${k.sida}]` : ""}${k.mening && process.argv.includes("--mening") ? `\n      » ${k.mening}` : ""}`);
}
const i = process.argv.indexOf("--json");
if (i > 0) writeFileSync(resolve(rot, process.argv[i + 1]), JSON.stringify({ kord: IDAG, antal: konflikter.length, konflikter }, null, 1));
