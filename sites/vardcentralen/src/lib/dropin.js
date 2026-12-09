// Drop-in tolkat ur mottagningens kontaktkort på 1177 (2026-12-08, efter granskning).
// Datakedjans extra.dropin var sann även för mottagningar som bara har drop-in för provtagning eller labb,
// där drop-in var tillfälligt stängd, eller som saknade schema (t.ex. Hammarstrand, Meliva Lindbacken,
// Capio Skogås, Vårdcentralen Arlöv, Lindövägen, Myrviken, Bäckagård, Selma och Kry Hornstull).
// Här klassas varje rad i schemat efter kommentaren. Bara rader för läkar- eller sjuksköterskebesök räknas som
// drop-in; rader utan kommentar räknas bara om kortets text säger läkare, sjuksköterska eller akuta besvär.
// Filen importerar inte site.js (används av site.js när katalogen laddas).
import { kort } from "./vag1.js";

const DAG = { "Måndag": 0, "Tisdag": 1, "Onsdag": 2, "Torsdag": 3, "Fredag": 4, "Lördag": 5, "Söndag": 6 };
export const DAGKORT = ["mån", "tis", "ons", "tors", "fre", "lör", "sön"];
const KEY = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

// Kommentarer som inte säger något om drop-in (granskning 2026-12-08) visas inte och tolkas som tom kommentar.
const TOM = /^(helgfria )?vardagar$|^helgfri vardag$|^bokade tider$|^drop-?in-?tider$|^drop-?in$|^se övrig info$|^stängt helgdagar$|^ej helgdagar?$|^öppet$|^info på hemsidan?$|^se aktuellt( hos oss)?$|^se hemsida(n)?$|^vårdcentralen$|^reception(en)?$/i;
export const rensaKommentar = (om) => { let t = (om ?? "").replace(/\s+/g, " ").trim(); while (/^\(.*\)$/.test(t)) t = t.slice(1, -1).trim(); t = t.replace(/^\d+\.\s*/, ""); return TOM.test(t) ? "" : t; };

/** Typ av rad efter 1177:s kommentar: vard | prov | blodtryck | stangd | annat | okand. */
export function radTyp(om) {
  const t = (om ?? "").toLowerCase().trim();
  if (!t) return "okand";
  if (/blodtryck/.test(t)) return "blodtryck";
  // En lunchkommentar säger bara när det är stängt mitt på dagen; raden tolkas som en rad utan kommentar.
  if (/lunch/.test(t)) return "okand";
  if (/tillfälligt stäng|^stängt$|prov\w* stäng|stängd/.test(t)) return "stangd";
  if (/läk|sjukskö|skötersk|\bssk\b|akut|besvär|öppen mottagning|drop-?in ?mottagning|distriktssköt|stygn|sårskad|vaxpropp/.test(t)) return "vard";
  if (/prov|lab|blod|remiss|pk-/.test(t)) return "prov";
  if (/vacc/.test(t)) return "annat";
  return "okand";
}

/** Grupperar rader ([{dag, tid, om}]) till "mån–fre 08–10". */
function gruppera(rader) {
  const g = [];
  for (const r of [...rader].sort((a, b) => a.dag - b.dag || a.tid.localeCompare(b.tid))) {
    const x = g.find((y) => y.tid === r.tid && y.om === r.om && y.sista === r.dag - 1);
    if (x) x.sista = r.dag; else g.push({ forsta: r.dag, sista: r.dag, tid: r.tid, om: r.om, typ: r.typ });
  }
  return g.map((x) => ({ dagar: x.forsta === x.sista ? DAGKORT[x.forsta] : `${DAGKORT[x.forsta]}${x.sista - x.forsta > 1 ? "–" : ", "}${DAGKORT[x.sista]}`, tid: x.tid, om: x.om, typ: x.typ }));
}
const tid = (p) => p.replace(/\.00(?=\D|$)/g, "").replace(/\s+/g, "");

function rader(schedule) {
  const ut = [];
  for (const d of schedule ?? []) for (const sp of d.Spans ?? []) if (/\d/.test(sp.Period ?? "") && DAG[d.Day] != null) {
    const om = rensaKommentar(sp.Comment);
    ut.push({ dag: DAG[d.Day], tid: tid(sp.Period), raw: sp.Period.replace(/\s+/g, ""), om, typ: radTyp(om) });
  }
  return ut;
}

const cache = new Map();
/**
 * { alla, vard, prov, stangd, dropin, strikt }
 *  alla:   alla grupperade rader med kommentar (för tabellen)
 *  vard:   rader som räknas som drop-in till läkare/sjuksköterska (kommentaren eller kortets text säger det)
 *  okand:  rader utan angiven inriktning (räknas inte)
 *  dropin: true | false | null (null = inget schema, eller bara tider utan angiven inriktning)
 *  strikt: drop-in till läkare eller sjuksköterska är uttryckligen angivet (krävs för titel och "enda"-meningar)
 */
export function dropinKlass(e) {
  const h = e.extra?.hsa_id;
  if (h && cache.has(h)) return cache.get(h);
  const c = kort(e);
  const r = rader(c?.BusinessHours?.Dropin?.Schedule);
  const harProv = r.some((x) => x.typ === "prov");
  const harVard = r.some((x) => x.typ === "vard");
  // Rader utan kommentar: har mottagningen andra rader för läkare eller sjuksköterska och inga provrader
  // gäller de samma mottagning (t.ex. Opaltorget tis "Drop-in mottagning", tors utan kommentar). Annars avgör
  // kortets egen text om drop-in; säger den läkare, sjuksköterska eller akuta besvär räknas raderna, annars
  // visas de som tider utan angiven inriktning (de räknas för sig, inte som drop-in till läkare/sjuksköterska).
  const text = c?._flags?.dropinText ?? "";
  const textVard = /läkar|sjukskö|skötersk|akut|besvär|öppen mottagning/i.test(text);
  const okandSom = harProv ? "okand" : harVard || textVard ? "vard" : "okand";
  for (const x of r) if (x.typ === "okand") x.typ = okandSom;
  const vardRader = r.filter((x) => x.typ === "vard");
  const okandRader = r.filter((x) => x.typ === "okand");
  const res = {
    alla: gruppera(r),
    vard: gruppera(vardRader),
    prov: gruppera(r.filter((x) => x.typ === "prov")),
    blodtryck: gruppera(r.filter((x) => x.typ === "blodtryck")),
    okand: gruppera(okandRader),
    stangd: r.length > 0 && r.every((x) => x.typ === "stangd"),
    // true: drop-in till läkare/ssk; "okand": tider utan angiven inriktning; false: bara prov/blodtryck/stängt; null: inget schema
    dropin: r.length === 0 ? null : vardRader.length > 0 ? true : okandRader.length > 0 ? "okand" : false,
    strikt: vardRader.length > 0,
  };
  if (h) cache.set(h, res);
  return res;
}

/** Öppettidsobjekt (mon…sun) för drop-in-raderna som räknas, för sammanfattningar. */
export function dropinTider(e) {
  const k = dropinKlass(e);
  if (!k.vard.length) return null;
  const c = kort(e);
  const r = rader(c?.BusinessHours?.Dropin?.Schedule).filter((x) => k.vard.some((v) => v.tid === x.tid && v.om === x.om));
  const o = {};
  for (let i = 0; i < 7; i++) { const t = r.filter((x) => x.dag === i).map((x) => x.raw.replace(/\./g, ":").replace("–", "-")); o[KEY[i]] = t.length ? t.join(",") : "stängt"; }
  return o;
}

/** Text för raderna: "mån–fre 08–10 (läkare), tis 13–15". Kommentaren visas alltid när 1177 har en. */
export const raderText = (g) => g.map((x) => `${x.dagar} ${x.tid}${x.om ? ` (${x.om.charAt(0).toLowerCase() + x.om.slice(1)})` : ""}`).join(", ");

/** Kommentarer till öppettiderna i kortet (t.ex. "Endast Lättakuten" på helgen). */
export function oppetKommentarer(e) {
  const r = rader(kort(e)?.BusinessHours?.Open?.Schedule).filter((x) => x.om);
  return gruppera(r);
}

/**
 * Telefontider när en dag har flera rader (t.ex. Fosietorp: fysioterapi 08–09, recept 08–15, rådgivning 08–16.45).
 * null när varje dag har högst en rad (då räcker de vanliga tiderna). tabell: alla rader med kommentar;
 * kort (för meta): bara raden för rådgivning eller växel, annars null.
 */
export function telefonFlera(schedule) {
  const r = rader(schedule);
  if (!r.some((x, i) => r.findIndex((y) => y.dag === x.dag) !== i)) return null;
  const rad = r.filter((x) => /rådgivning|växel/i.test(x.om));
  return { tabell: raderText(gruppera(r)), kort: rad.length ? gruppera(rad).map((x) => `${x.om.toLowerCase()} ${x.dagar} ${x.tid}`).join(", ") : null };
}
