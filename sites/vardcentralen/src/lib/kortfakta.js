import EGNA from "../data/kort-egna.json";
// Mottagningens egna texter i 1177-kortet, återgivna som egna faktarader i stället för ordagranna citat
// (granskning omgång 2, 2026-12-11: citaten var dubblettinnehåll mot 1177). Bara uppgifter som går att läsa ut säkert
// – linjer, hållplatser, våning, hiss, parkering, vacciner, bokningssätt, telefonnummer och tider – blir rader.
// Det som inte går att sammanfatta säkert utelämnas; källan (kontaktkortet) länkas under avsnittet.
const TEL = /\b0\d{1,3}[-–]\s?\d{2,3}(?:\s\d{2}){1,3}\b|\b0\d{2,3}\s\d{2,3}(?:\s\d{2}){1,3}\b/g;
const TID = /\b(?:kl\.?\s*)?([0-2]?\d)[.:]([0-5]\d)\s*[-–]\s*([0-2]?\d)[.:]([0-5]\d)\b/g;
const uniq = (xs) => [...new Set(xs.filter(Boolean))];
const lista = (xs) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} och ${xs.at(-1)}`);
const nummer = (s) => uniq((s.match(/\d+[A-Z]?/g) ?? [])).slice(0, 12);
const tider = (s) => uniq([...s.matchAll(TID)].map((m) => `${m[1].padStart(2, "0")}.${m[2]}–${m[3].padStart(2, "0")}.${m[4]}`.replace(/\.00(?=–|$)/g, "")));
// Tider ur den mening som nämner ordet (inte ur hela texten).
const meningMed = (t, re) => t.split(/(?<=[.!?])\s+/).find((m) => re.test(m)) ?? "";
const tidI = (t, re) => tider(meningMed(t, re))[0] ?? null;
const NAMN ="([A-ZÅÄÖ][\\wåäöé-]+(?:\\s(?:[A-ZÅÄÖ][\\wåäöé-]+|torg|centrum|station|resecentrum|busstation|sjukhus))*)";

function hitta(rader) {
  const t = rader.join(" ");
  const ut = [];
  const buss = uniq([...t.matchAll(/\bbuss(?:linje|linjerna|arna|ar)?\s+(?:nr\.?\s*|nummer\s+)?((?:\d{1,4}[A-Z]?(?:\s*(?:,|och|eller|&|\/|samt)\s*)?)+)/gi)].flatMap((m) => nummer(m[1])));
  if (buss.length) ut.push({ namn: "Buss", varde: `linje ${lista(buss)}` });
  const spv = uniq([...t.matchAll(/\bspårvagn(?:slinje|ar|en)?\s+((?:\d{1,2}(?:\s*(?:,|och|&)\s*)?)+)/gi)].flatMap((m) => nummer(m[1])));
  if (spv.length) ut.push({ namn: "Spårvagn", varde: `linje ${lista(spv)}` });
  const hpl = uniq([...t.matchAll(new RegExp(`(?:hållplats(?:en|erna)?|busshållplats(?:en)?)\\s+(?:är\\s+|heter\\s+)?"?${NAMN}`, "g"))].map((m) => m[1])).slice(0, 4);
  if (hpl.length) ut.push({ namn: hpl.length === 1 ? "Hållplats" : "Hållplatser", varde: lista(hpl) });
  const tb = [...t.matchAll(new RegExp(`(?:tunnelbana(?:n)?|t-bana(?:n)?)[^.]{0,40}?(?:station(?:en)?|till)\\s+${NAMN}`, "gi"))].map((m) => m[1]);
  if (tb.length) ut.push({ namn: "Tunnelbana", varde: `till ${lista(uniq(tb).slice(0, 2))}` });
  else if (/tunnelbana|t-bana/i.test(t)) ut.push({ namn: "Tunnelbana", varde: "nämns i vägbeskrivningen" });
  if (/pendeltåg/i.test(t)) ut.push({ namn: "Pendeltåg", varde: "nämns i vägbeskrivningen" });
  else if (/\btåg(et)?\b|järnvägsstation|resecentrum/i.test(t)) ut.push({ namn: "Tåg", varde: /resecentrum/i.test(t) ? "resecentrum i närheten" : "station i närheten" });
  const vag = uniq([...t.matchAll(/\b(E\s?\d{1,2}|[Rr]iksväg\s\d+|[Rr]v\.?\s?\d+|[Vv]äg\s\d{2,3})\b/g)].map((m) => m[1].replace(/\s/, " ")));
  const avfart = [...t.matchAll(new RegExp(`(?:avfart|trafikplats)\\s+(?:\\d+\\s+)?(?:mot\\s+)?"?${NAMN}`, "gi"))].map((m) => m[1]);
  if (vag.length || avfart.length) ut.push({ namn: "Med bil", varde: [vag.length && lista(vag.slice(0, 3)), avfart.length && `avfart ${lista(uniq(avfart).slice(0, 2))}`].filter(Boolean).join(", ") });
  const nara = uniq([...t.matchAll(new RegExp(`(?:bredvid|invid|intill|mittemot|granne med|i samma hus som|i anslutning till)\\s+${NAMN}`, "g"))].map((m) => m[1])).slice(0, 2);
  if (nara.length) ut.push({ namn: "Granne med", varde: lista(nara) });
  const park = parkering(t);
  if (park) ut.push({ namn: "Parkering", varde: park });
  const vaning = t.match(/\b(?:på\s+)?(plan|våning)\s+(\d+|en|ett|två|tre|fyra|fem|sex|sju|åtta)\b/i) ?? t.match(/\b(entréplan|bottenvåningen|bottenplan|markplan)\b/i);
  if (vaning) ut.push({ namn: "Våning", varde: vaning[2] ? `${vaning[1].toLowerCase()} ${vaning[2]}` : vaning[1].toLowerCase() });
  if (/\b(ingen|saknar)\s+hiss/i.test(t)) ut.push({ namn: "Hiss", varde: "nej, enligt kortet" });
  else if (/\bhiss(ar|en)?\b/i.test(t)) ut.push({ namn: "Hiss", varde: "ja" });
  const ing = t.match(/\b(?:ingång|entré)\s+([A-ZÅÄÖ0-9]{1,2})\b/);
  if (ing) ut.push({ namn: "Ingång", varde: ing[1] });
  return ut;
}
function parkering(t) {
  if (!/parker|p-plats|p-hus|p-skiva|parkeringsdäck/i.test(t)) return null;
  const d = [];
  if (/avgiftsfri|gratis|kostnadsfri|fri parkering/i.test(t)) d.push("avgiftsfri");
  else if (/avgift|betal/i.test(t)) d.push("med avgift");
  if (/p-skiva|parkeringsskiva/i.test(t)) d.push("med p-skiva");
  if (/handikapp|rörelsehinder|funktionsneds|rörelsenedsättning|\bRWC\b/i.test(t)) d.push("platser för rörelsehindrade");
  if (/garage|p-hus|parkeringshus|parkeringsdäck/i.test(t)) d.push("i garage eller parkeringshus");
  const max = t.match(/(\d+)\s*(?:tim(?:mar|me)?|h)\b[^.]{0,20}?(?:parker|gratis|avgiftsfri)|parker[^.]{0,40}?(\d+)\s*(?:tim(?:mar|me)?|h)\b/i);
  if (max) d.push(`högst ${max[1] ?? max[2]} timmar`);
  if (/svårt att (hitta )?parkera|begränsat (antal )?parkering|få parkeringsplatser/i.test(t)) d.push("begränsat med platser");
  return d.length ? `ja, ${d.join(", ")}` : "finns enligt kortet";
}
const VACCINER = [["influensa", /influensa/i], ["covid-19", /covid|corona/i], ["pneumokocker", /pneumokock|lunginflammation/i], ["TBE", /\btbe\b|fästing/i], ["HPV", /\bhpv\b/i], ["bältros", /bältros/i], ["kikhosta", /kikhosta/i], ["hepatit", /hepatit/i], ["resevaccin", /resevacc|reseva/i], ["mässling", /mässling|\bmpr\b/i], ["RS-virus", /\brs\b|rs-virus/i]];
function vaccin(rader) {
  const t = rader.join(" ");
  const ut = [];
  const v = VACCINER.filter(([, re]) => re.test(t)).map(([n]) => n);
  if (v.length) ut.push({ namn: "Vacciner som nämns", varde: lista(v) });
  const satt = [/1177|e-tjänst|webbtidbok|boka (din )?tid (på|via) nätet|mittvaccin/i.test(t) && (/mittvaccin/i.test(t) ? "mittvaccin.se" : "1177 eller e-tjänst"), /\bring\b|telefon/i.test(t) && "telefon", /drop-in|drop in|utan tidsbokning|utan bokad tid/i.test(t) && "drop-in"].filter(Boolean);
  if (satt.length) ut.push({ namn: "Så bokar du", varde: lista(uniq(satt)) });
  const tel = uniq(t.match(TEL) ?? []).slice(0, 2);
  if (tel.length && satt.includes("telefon")) ut.push({ namn: "Telefon för vaccination", varde: lista(tel) });
  const tt = tider(t).slice(0, 3);
  if (tt.length && satt.includes("drop-in")) ut.push({ namn: "Drop-in-tider som nämns", varde: lista(tt) });
  const slut = VACCINER.filter(([, re]) => new RegExp(`(${re.source})[^.]{0,60}(slut|restnoter|leveransproblem)|(slut|restnoter)[^.]{0,40}(${re.source})`, "i").test(t)).map(([n]) => n);
  if (slut.length) ut.push({ namn: "Tillfälligt slut", varde: lista(slut) });
  const kr = uniq([...t.matchAll(/(\d{2,4})\s*(?:kr|kronor)\b/gi)].map((m) => `${m[1]} kr`)).slice(0, 3);
  if (kr.length) ut.push({ namn: "Avgift som nämns", varde: lista(kr) });
  const alder = uniq([...t.matchAll(/(\d{2})\s*år\s*(?:och|eller)\s*äldre|över\s*(\d{2})\s*år|från\s*(\d{2})\s*år/gi)].map((m) => `${m[1] ?? m[2] ?? m[3]} år och äldre`)).slice(0, 2);
  if (alder.length) ut.push({ namn: "Åldersgrupp som nämns", varde: lista(alder) });
  if (/riskgrupp/i.test(t)) ut.push({ namn: "Riskgrupper", varde: "nämns särskilt" });
  return ut;
}
function praktiskt(rader) {
  const t = rader.join(" ");
  const ut = [];
  const anm = [/skärm|automat|incheckning|självanmälan|anmäl dig själv/i.test(t) && "själv i automat eller på skärm", /anmäl(er)? (dig|er)? ?(i|vid) (receptionen|kassan|disken)/i.test(t) && "i receptionen"].filter(Boolean);
  if (anm.length) ut.push({ namn: "Anmälan vid besök", varde: lista(anm) });
  const bet = [/\bkort(betalning)?\b/i.test(t) && /betal/i.test(t) && "kort", /swish/i.test(t) && "Swish", /faktura/i.test(t) && "faktura"].filter(Boolean);
  if (bet.length) ut.push({ namn: "Betalning", varde: lista(bet) });
  if (/(tar ej|tar inte|inga) (emot )?kontant|kontantfri/i.test(t)) ut.push({ namn: "Kontanter", varde: "tas inte emot" });
  const rad = tidI(t, /telefonrådgivning/i);
  if (rad) ut.push({ namn: "Telefonrådgivning", varde: rad });
  const prov = tidI(t, /provtagning|laboratori|blodprov/i);
  if (prov) ut.push({ namn: "Provtagning", varde: prov });
  const ald = t.match(/(äldretelefon|seniortelefon|äldrelinje)/i);
  const aldTel = ald && t.slice(t.search(/äldretelefon|seniortelefon|äldrelinje/i)).match(TEL)?.[0];
  if (aldTel) ut.push({ namn: ald[1][0].toUpperCase() + ald[1].slice(1).toLowerCase(), varde: aldTel });
  if (/tolk/i.test(t)) ut.push({ namn: "Tolk", varde: "nämns i kortet" });
  if (/hörslinga|hörselslinga/i.test(t)) ut.push({ namn: "Hörslinga", varde: "ja" });
  if (/planeringsdag|stängt för (utbildning|planering)/i.test(t)) ut.push({ namn: "Planeringsdagar", varde: "mottagningen stänger vissa dagar, se kortet" });
  if (/lunchstäng|stängt (för|under) lunch/i.test(t)) ut.push({ namn: "Lunchstängt", varde: tidI(t, /lunch/i) ?? "ja" });
  if (/jourcentral|jourmottagning|närakut/i.test(t)) { const j = t.match(new RegExp(`(?:hänvisas (?:du )?(?:som patient )?till|till)\\s+${NAMN}\\s*(?:jourcentral|jour|närakut)?`, "i")); if (j && /jour|närakut/i.test(j[0])) ut.push({ namn: "Jour som nämns", varde: j[1] }); }
  if (/lättakut/i.test(t)) ut.push({ namn: "Lättakut", varde: tidI(t, /lättakut/i) ?? "ja, enligt kortet" });
  if (/äldremottagning|äldreteam/i.test(t)) ut.push({ namn: "Äldremottagning", varde: "ja, enligt kortet" });
  if (/\bchatt/i.test(t)) ut.push({ namn: "Chatt", varde: "ja, enligt kortet" });
  if (/inga bokningar[^.]{0,30}via 1177|kan inte boka[^.]{0,30}1177/i.test(t)) ut.push({ namn: "Boka läkartid på 1177", varde: "nej, ring eller chatta" });
  if (/endast bokade tider|bara bokade tider|endast tidsbok/i.test(t)) ut.push({ namn: "Tidsbokning", varde: "bara bokade tider för det som nämns i kortet" });
  if (/röntgen/i.test(t)) ut.push({ namn: "Röntgen", varde: "nämns i kortet" });
  return ut;
}
function aktuellt(rader) {
  const t = rader.join(" ");
  const ut = [];
  if (/stängt|stänger|håller stängd|stängd/i.test(t)) ut.push({ namn: "Stängning", varde: /planeringsdag|utbildning|möte/i.test(t) ? "stängt för planering, utbildning eller möte vissa tider" : "tillfälligt stängt vissa tider" });
  if (/flytt|ny adress|nya lokaler/i.test(t)) ut.push({ namn: "Flytt", varde: "mottagningen har flyttat eller ska flytta" });
  if (/ombyggnad|renovering/i.test(t)) ut.push({ namn: "Ombyggnad", varde: "pågår enligt kortet" });
  if (/nytt telefonnummer|ändrade telefontider|telefonen är stängd/i.test(t)) ut.push({ namn: "Telefon", varde: "ändrade telefontider eller nytt nummer" });
  if (/drop-in|drop in/i.test(t)) ut.push({ namn: "Drop-in", varde: "nämns i meddelandet" });
  if (/parker/i.test(t)) ut.push({ namn: "Parkering", varde: parkering(t) ?? "nämns i meddelandet" });
  const tt = tider(t).slice(0, 2);
  if (tt.length && ut.length) ut.push({ namn: "Tider som nämns", varde: lista(tt) });
  return ut;
}
/** Faktarader per avsnitt ur kortTexter(): { tillf, vaccin, hitta, bra } (tomma listor när inget går att läsa ut). */
export function kortFakta(T) {
  if (!T) return null;
  return { tillf: aktuellt(T.tillf), vaccin: vaccin(T.vaccin), hitta: hitta(T.hitta), bra: praktiskt(T.bra) };
}

// Omgång 3 (2026-12-11): kortets texter återberättade med egna ord i samma omfång som originalet (data/kort-egna.json,
// kontrollerat: inga sex ord i följd från källan, alla siffror kvar, minst lika många ord). Faktaraderna används bara
// där en egen återberättelse saknas.
export function kortEget(e, T) {
  if (!T) return null;
  const F = kortFakta(T);
  const E = EGNA.enheter[e.extra?.hsa_id] ?? {};
  const ut = {};
  for (const s of ["tillf", "vaccin", "hitta", "bra"]) {
    ut[s] = E[s] ? { text: E[s].split(/\n\n+/).map((x) => x.trim()).filter(Boolean), rader: [] } : { text: [], rader: F?.[s] ?? [] };
    ut[s].har = ut[s].text.length > 0 || ut[s].rader.length > 0;
  }
  return ut;
}
