// Jämförelser för parkerings- och kommunsidorna: mot kommunen, länet och hela landet, ur samma data som resten av sajten.
//
// Meningarna väljs, de skrivs inte på varje sida. Varje sida får kandidatmeningar med ett värde (hur mycket de säger om
// just den här sidan), och varje meningstyp används på högst cirka 3 % av sajtens sidor: de sidor där typen säger mest.
// Sedan visas de högst värderade på sidan (mönster: brevladorna, postombud/oppet.tsx). En mening tas bara med när den
// klarar sin tröskel, till exempel att priset är minst dubbelt så högt som i landet eller att parkeringen är störst.
// Tabellerna (jämförelse och placering) står på alla sidor där uppgifterna finns.
import { KAT, MED_SIDA, bilZoner } from "./site.js";
import { HUS, median, tal, timprisAv, dygnspris, platser, publik, krTim, nyckeltal, arGratis, jamforbartPris } from "./fakta.js";
// Parkeringar vars taxa gäller per påbörjad 45 minuter (e.extra.periodtaxa) har inget jämförbart timpris och hålls utanför
// mittenvärden, placering och billigast/dyrast i jämförelserna. Kommunens nyckeltal (fakta.js) är oförändrade.
const tp = jamforbartPris;
import { laddstationerNara } from "./omgivning.js";
import { fryst } from "./frys.js";
import { kmText } from "@natverk/core/katalog.js";

export const grupp = (e) => (HUS.includes(e.typ) ? "hus" : e.typ === "pendlarparkering" ? "pendlar" : e.typ === "flygplatsparkering" ? "flyg" : "mark");
export const PLUR = { hus: "parkeringshus och garage", pendlar: "pendlarparkeringar", flyg: "flygplatsparkeringar", mark: "utomhusparkeringar" };
export const KORT = { hus: "p-hus och garage", pendlar: "pendlarparkeringar", flyg: "flygplatsparkeringar", mark: "utomhusparkeringar" };

export const ordtal = (n) => (n === 1 ? "första" : n === 2 ? "andra" : n === 3 ? "tredje" : n === 4 ? "fjärde" : n === 5 ? "femte" : `${n}:${[1, 2].includes(n % 10) && ![11, 12].includes(n % 100) ? "a" : "e"}`);
export const pct = (x) => `${Math.round(x * 100)} procent`;
const hojd = (e) => e.extra?.hojdbegransning ?? null;
const ladd = (e) => e.extra?.laddplatser ?? null;
const hcp = (e) => e.extra?.handikapplatser ?? null;
const m = (h) => `${String(h).replace(".", ",")} m`;

// Grupper: kommun, län och riket per typgrupp.
const per = (nyckel) => { const out = new Map(); for (const e of KAT.enheter) { const k = nyckel(e); (out.get(k) ?? out.set(k, []).get(k)).push(e); } return out; };
const KOMMUN_G = per((e) => `${e.kommunSlug}|${grupp(e)}`);
const LAN_G = per((e) => `${e.lan}|${grupp(e)}`);
const RIKE_G = per((e) => grupp(e));
const KOMMUN_ALLA = per((e) => e.kommunSlug);
export const iKommun = (e) => KOMMUN_G.get(`${e.kommunSlug}|${grupp(e)}`) ?? [];
export const iLan = (e) => LAN_G.get(`${e.lan}|${grupp(e)}`) ?? [];
export const iRiket = (e) => RIKE_G.get(grupp(e)) ?? [];

/** Mittenvärden för en mängd parkeringar (null när färre än min har uppgiften). */
export function mitten(alla, min = 3) {
  const v = (f) => { const x = alla.map(f).filter((y) => y > 0); return x.length >= min ? { m: median(x), n: x.length } : null; };
  return { tim: v(tp), dygn: v(dygnspris), platser: v(platser) };
}
// Andelar där båda talen är kända (laddplatser och HCP-platser per plats).
function andel(alla, f) {
  const b = alla.filter((e) => f(e) != null && f(e) > 0 && platser(e) > 0 && f(e) < platser(e));
  const p = b.reduce((s, e) => s + platser(e), 0);
  return b.length >= 3 && p ? { a: b.reduce((s, e) => s + f(e), 0) / p, n: b.length } : null;
}
const ALLA_RIKET = KAT.enheter;
export const RIKET = {
  laddAndel: andel(ALLA_RIKET, ladd), hcpAndel: andel(ALLA_RIKET, hcp),
  gratisAndel: ALLA_RIKET.filter(arGratis).length / ALLA_RIKET.length,
  tim: median(ALLA_RIKET.map(timprisAv).filter(Boolean)), dygn: median(ALLA_RIKET.map(dygnspris).filter(Boolean)),
  husTim: median(RIKE_G.get("hus").map(timprisAv).filter(Boolean)),
};

/** Placering i kommunen inom samma typgrupp: storlek, timpris (billigast först), dygnspris, laddplatser och takhöjd. */
export function placering(e) {
  const k = iKommun(e), rad = [];
  const plats = (lista, f, stigande) => {
    const b = lista.filter((x) => f(x) > 0).sort((a, b2) => (stigande ? f(a) - f(b2) : f(b2) - f(a)));
    const v = f(e);
    if (!(v > 0) || b.length < 3) return null;
    return { r: b.filter((x) => (stigande ? f(x) < v : f(x) > v)).length + 1, n: b.length, delad: b.filter((x) => f(x) === v).length > 1 };
  };
  const g = KORT[grupp(e)];
  // Första plats skrivs "billigast"/"störst", sista plats (ensam) med motsatsordet: "dyrast av 67", inte "67:e billigast av 67".
  const ord = (p, forst, sist) => (p.r === 1 ? forst : p.r === p.n && !p.delad ? sist : `${ordtal(p.r)} ${forst}`) + (p.delad ? " (delad)" : "") + ` av ${p.n}`;
  const s = plats(k, platser, false); if (s) rad.push({ namn: `Storlek bland ${g}`, text: ord(s, "störst", "minst") });
  const t = plats(k, tp, true); if (t) rad.push({ namn: `Timpris bland ${g}`, text: ord(t, "billigast", "dyrast") });
  const d = plats(k, dygnspris, true); if (d) rad.push({ namn: `Dygnspris bland ${g}`, text: ord(d, "billigast", "dyrast") });
  const l = plats(KOMMUN_ALLA.get(e.kommunSlug) ?? [], ladd, false); if (l) rad.push({ namn: "Laddplatser, alla parkeringar", text: ord(l, "flest", "färst") });
  if (grupp(e) === "hus") { const h = plats(k, hojd, false); if (h) rad.push({ namn: "Takhöjd bland p-hus och garage", text: ord(h, "högst", "lägst") }); }
  return rad;
}

// ---------- Kandidatmeningar ----------
const KANDIDATER = new Map(); // href → [{ typ, v, m }]
const lagg = (href, typ, v, text) => { if (v > 0) (KANDIDATER.get(href) ?? KANDIDATER.set(href, []).get(href)).push({ typ, v, m: text }); };
// Sammanslagna parkeringar (site.js) som hade egen sida räknas med här, så att urvalet för sidor i ett pågående SEO-test
// (frys.js) blir exakt som före sammanslagningen. Övriga sidor får urvalet bland de sidor som finns kvar (se TAK nedan).
const sidorEnhet = KAT.enheter.filter((e) => e.egenSida || e.sammanslagen?.varEgenSida);
const sammanslagnaHref = new Set(KAT.enheter.filter((e) => e.sammanslagen).map((e) => e.href));
const kommunNamn = (e) => KAT.kommuner.find((k) => k.slug === e.kommunSlug)?.namn ?? e.kommun;
const lanNamn = (e) => e.lan;
const unik = (lista, f, v) => lista.filter((x) => f(x) === v).length === 1;

for (const e of sidorEnhet) {
  const g = grupp(e), pl = PLUR[g], K = kommunNamn(e), k = iKommun(e), t = tp(e), d = dygnspris(e), p = platser(e);
  // Storlek i kommunen och länet.
  const medP = k.filter((x) => platser(x) > 0).sort((a, b) => platser(b) - platser(a));
  if (p && medP.length >= 4 && medP[0] === e && platser(medP[1]) < p) lagg(e.href, "storst_kommun", 2 + Math.min(3, Math.log2(medP.length) / 2),
    `${e.namn} är störst av de ${medP.length} ${pl} i ${K} som har ett känt antal platser: ${tal(p)}, mot ${tal(platser(medP[1]))} i ${medP[1].namn}.`);
  else if (p && medP.length >= 8 && (medP[1] === e || medP[2] === e) && unik(medP, platser, p)) lagg(e.href, "storlek_topp", 1.2,
    `Med ${tal(p)} platser är ${e.namn} ${medP[1] === e ? "näst störst" : "tredje störst"} av ${medP.length} ${pl} i ${K} med känt antal platser.`);
  const lanP = iLan(e).filter((x) => platser(x) > 0).sort((a, b) => platser(b) - platser(a));
  if (p && lanP.length >= 6 && lanP[0] === e && platser(lanP[1]) < p && lanP[0].kommunSlug !== lanP[1].kommunSlug) lagg(e.href, "storst_lan", 3.5,
    `I hela ${lanNamn(e)} har ingen av de ${lanP.length} ${pl} med känt antal platser fler platser än ${e.namn}. Näst flest har ${lanP[1].namn} i ${lanP[1].kommun} med ${tal(platser(lanP[1]))}.`);

  // Pris i kommunen.
  // Samma underlag i mening och tabell: alla med jämförbart timpris räknas (som i placeringen); bara publika kan kallas billigast.
  const medT = k.filter(tp).sort((a, b) => tp(a) - tp(b)), medTp = medT.filter(publik);
  const mT = median(medT.map(tp));
  if (t && publik(e) && medT.length >= 4 && medT[0] === e && tp(medT[1]) > t) lagg(e.href, "billigast_kommun", 2 + (3 * (mT - t)) / mT,
    `Bland ${medT.length} ${pl} i ${K} med känt timpris har ${e.namn} lägst pris, ${krTim(t)}. Mittenvärdet för dem är ${krTim(mT)}.`);
  if (t && medT.length >= 5 && medTp.length && medT.at(-1) === e && tp(medT.at(-2)) < t) lagg(e.href, "dyrast_kommun", 1.5 + (2 * (t - mT)) / t,
    `${e.namn} har högst timpris av ${medT.length} ${pl} i ${K} med känt pris. Mittenvärdet är ${krTim(mT)}, och billigast är ${medTp[0].namn} med ${krTim(tp(medTp[0]))}.`);
  // Pris mot hela landet.
  const R = median(iRiket(e).map(tp).filter(Boolean));
  if (t && R) {
    const q = t / R;
    const jamf = q >= 3 ? `mer än tre gånger så högt som` : q >= 2 ? `mer än dubbelt så högt som` : q <= 0.5 ? `under hälften av` : null;
    if (jamf) lagg(e.href, q >= 2 ? "riket_dyrare" : "riket_billigare", 0.5 + Math.abs(Math.log2(q)) * 1.5,
      `Timpriset ${krTim(t)} är ${jamf} mittenvärdet för ${pl} i hela landet, ${krTim(R)}.`);
  }
  // Dygnspris.
  const medD = k.filter(dygnspris).sort((a, b) => dygnspris(a) - dygnspris(b));
  const mD = median(k.map(dygnspris).filter(Boolean));
  if (d && publik(e) && medD.length >= 3 && medD[0] === e && dygnspris(medD[1]) > d) lagg(e.href, "dygn_billigast", 2 + (2 * (mD - d)) / mD,
    `Dygnspriset ${tal(d)} kr är det lägsta bland ${medD.length} ${pl} i ${K} som har en dygnstaxa. Mittenvärdet för dem är ${tal(mD)} kr.`);
  // Takhöjd (p-hus och garage).
  if (g === "hus" && hojd(e)) {
    const medH = k.filter(hojd).sort((a, b) => hojd(a) - hojd(b));
    if (medH.length >= 3 && medH[0] === e && hojd(medH[1]) > hojd(e)) lagg(e.href, "hojd_lagst", hojd(e) < 2 ? 2.6 : 1.8,
      `Takhöjden ${m(hojd(e))} är den lägsta bland ${medH.length} parkeringshus och garage i ${K} med känd höjd. Högst tak har ${medH.at(-1).namn}, ${m(hojd(medH.at(-1)))}.`);
    if (medH.length >= 3 && medH.at(-1) === e && hojd(medH.at(-2)) < hojd(e)) lagg(e.href, "hojd_hogst", 2 + Math.max(0, hojd(e) - 2.1) * 2,
      `Med ${m(hojd(e))} har ${e.namn} högst takhöjd av ${medH.length} parkeringshus och garage i ${K} med känd höjd.`);
  }
  // Laddning.
  const kl = (KOMMUN_ALLA.get(e.kommunSlug) ?? []).filter((x) => ladd(x) > 0).sort((a, b) => ladd(b) - ladd(a));
  if (ladd(e) && kl.length >= 3 && kl[0] === e && ladd(kl[1]) < ladd(e)) lagg(e.href, "ladd_flest", 2.5,
    `${e.namn} har flest laddplatser av de ${kl.length} parkeringar i ${K} där antalet är känt: ${tal(ladd(e))}.`);
  if (ladd(e) >= 5 && p >= 20 && ladd(e) < p && RIKET.laddAndel && ladd(e) / p >= 0.2) lagg(e.href, "ladd_andel", (ladd(e) / p) * 5,
    `${pct(ladd(e) / p)} av platserna här har laddning. På de parkeringar i landet där både platser och laddplatser är kända är andelen ${pct(RIKET.laddAndel.a)}.`);
  if (!ladd(e)) {
    const s = laddstationerNara(e, 0.4, 20).find((x) => x.dc && x.kw >= 50);
    if (s) lagg(e.href, "snabbladd_nara", 2.2 - s.km * 2,
      `${e.namn} har inga kända laddplatser, men ${s.namn} med snabbladdning på upp till ${s.kw} kW ligger ${kmText(s.km)} bort fågelvägen.`);
  }
  // Rörelsehindrade.
  if (hcp(e) >= 4 && p >= 40 && hcp(e) < p && RIKET.hcpAndel && hcp(e) / p >= 2 * RIKET.hcpAndel.a) lagg(e.href, "hcp_andel", Math.min(4, hcp(e) / p / RIKET.hcpAndel.a),
    `${tal(hcp(e))} av ${tal(p)} platser är reserverade för rörelsehindrade, ${pct(hcp(e) / p)}. Där båda talen är kända är andelen i landet ${pct(RIKET.hcpAndel.a)}.`);
  // Mot kommunens gatutaxa.
  const kk = KAT.kommuner.find((x) => x.slug === e.kommunSlug);
  const zon = bilZoner(kk?.taxa).map((z) => z.timpris).filter((x) => x > 0);
  if (t && zon.length >= 2) {
    const lo = Math.min(...zon), hi = Math.max(...zon);
    if (t < lo) lagg(e.href, "gata_billigare", 2 + (3 * (lo - t)) / lo,
      `Timpriset är lägre än i alla avgiftszoner på gatorna i ${K} dagtid, där kommunens taxa är ${lo === hi ? tal(lo) : `${tal(lo)}–${tal(hi)}`} kr i timmen.`);
    else if (t > hi) lagg(e.href, "gata_dyrare", 1.5 + (2 * (t - hi)) / t,
      `Här kostar en timme mer än i den dyraste gatuzonen i ${K} dagtid, där kommunens högsta taxa är ${tal(hi)} kr i timmen.`);
  }
}

// ---------- Kommunsidor ----------
const kommunTal = MED_SIDA.map((k) => ({ k, s: nyckeltal(k.enheter) }));
const medMinst10 = kommunTal.filter((x) => x.s.medPris.length >= 10).sort((a, b) => a.s.medianTim - b.s.medianTim);
const gatuMax = (k) => { const z = bilZoner(k.taxa).map((x) => x.timpris).filter((x) => x > 0); return z.length ? Math.max(...z) : null; };
const medGata = MED_SIDA.filter((k) => gatuMax(k)).sort((a, b) => gatuMax(b) - gatuMax(a));
for (const { k, s } of kommunTal) {
  const K = k.namn;
  if (s.medianTim && s.medPris.length >= 10 && RIKET.tim) {
    const q = s.medianTim / RIKET.tim;
    if (q >= 1.5 || q <= 0.67) lagg(k.href, q > 1 ? "k_dyrare_riket" : "k_billigare_riket", Math.abs(Math.log2(q)) * 2,
      `Mittenvärdet för timpriset i ${K} är ${krTim(s.medianTim)}, ${q > 1 ? "högre" : "lägre"} än i landet som helhet, där det är ${krTim(RIKET.tim)}.`);
  }
  const r = medMinst10.findIndex((x) => x.k === k);
  if (r >= 0 && medMinst10.length >= 10) {
    const fran = medMinst10.length - r;
    if (r < 5) lagg(k.href, "k_rank_billig", 3 - r * 0.4, `Bland ${medMinst10.length} kommuner där vi har minst tio timpriser har ${K} ${r === 0 ? "lägst mittenvärde" : `det ${ordtal(r + 1)} lägsta mittenvärdet`}.`);
    else if (fran <= 5) lagg(k.href, "k_rank_dyr", 3 - (fran - 1) * 0.4, `Bland ${medMinst10.length} kommuner där vi har minst tio timpriser har ${K} ${fran === 1 ? "högst mittenvärde" : `det ${ordtal(fran)} högsta mittenvärdet`}.`);
  }
  if (s.n >= 15) {
    const a = s.gratis.length / s.n, diff = a - RIKET.gratisAndel;
    if (Math.abs(diff) >= 0.15) lagg(k.href, "k_gratis", Math.abs(diff) * 6,
      `${pct(a)} av parkeringarna i ${K} är avgiftsfria enligt källorna, mot ${pct(RIKET.gratisAndel)} i hela landet.`);
  }
  const la = andel(k.enheter, ladd);
  if (la && RIKET.laddAndel && la.a >= 2 * RIKET.laddAndel.a && la.n >= 3) lagg(k.href, "k_ladd", Math.min(4, la.a / RIKET.laddAndel.a),
    `På de ${la.n} parkeringar i ${K} där både platser och laddplatser är kända har ${pct(la.a)} av platserna laddning, mot ${pct(RIKET.laddAndel.a)} i landet.`);
  const gm = gatuMax(k);
  if (gm && medGata.length >= 5) {
    const ri = medGata.indexOf(k) + 1, lika = medGata.filter((x) => x !== k && gatuMax(x) === gm).map((x) => x.namn);
    const lista = (x) => (x.length <= 1 ? x.join("") : `${x.slice(0, -1).join(", ")} och ${x.at(-1)}`);
    const text = lika.length ? `Lika mycket kostar den dyraste zonen i ${lista(lika.slice(0, 4))}${lika.length > 4 ? ` och ${lika.length - 4} kommuner till` : ""}.`
      : ri === 1 ? `Ingen av de ${medGata.length} kommuner vars gatutaxa vi har hämtat från kommunen har en dyrare gatuzon.`
      : ri === medGata.length ? `Det är den lägsta högsta taxan bland de ${medGata.length} kommuner vars gatutaxa vi har hämtat från kommunen.`
      : `Det ger plats ${ri} av ${medGata.length} bland kommunerna vars gatutaxa vi har hämtat från kommunen, räknat från den dyraste.`;
    lagg(k.href, "k_gata_rank", !lika.length && (ri <= 3 || ri >= medGata.length - 2) ? 2.5 : 1, `Dyraste gatuzonen i ${K} kostar ${tal(gm)} kr i timmen dagtid. ${text}`);
    const hm = median(s.hus.map(timprisAv).filter(Boolean));
    if (hm && s.hus.filter(timprisAv).length >= 3) lagg(k.href, "k_hus_mot_gata", 2,
      `Mittenvärdet för parkeringshus och garage i ${K} är ${krTim(hm)}, ${hm < gm ? "lägre än" : hm > gm ? "högre än" : "lika med"} gatans dyraste zon dagtid.`);
  }
  // Flest pendlarparkeringar i länet.
  const lanK = kommunTal.filter((x) => x.k.lanSlug === k.lanSlug).sort((a, b) => b.s.pendlar.length - a.s.pendlar.length);
  if (s.pendlar.length >= 3 && lanK[0]?.k === k && (lanK[1]?.s.pendlar.length ?? 0) < s.pendlar.length) lagg(k.href, "k_pendlar", 2,
    `${K} har ${s.pendlar.length} pendlarparkeringar i vår lista, flest av kommunerna med egen sida i länet.`);
  // Största parkeringen i kommunen mot länet.
  const st = [...k.enheter].filter((e) => platser(e) > 0).sort((a, b) => platser(b) - platser(a))[0];
  const lanAlla = KAT.enheter.filter((e) => e.lan === st?.lan && platser(e) > 0).sort((a, b) => platser(b) - platser(a));
  if (st && lanAlla[0] === st && lanAlla.length >= 10) lagg(k.href, "k_storst_lan", 2.2,
    `Länets största parkering i vår lista ligger här: ${st.namn} med ${tal(platser(st))} platser.`);
}

// Tak per meningstyp: cirka 3 % av sajtens sidor, de sidor där typen säger mest.
// Två urval: "fore" räknar med sammanslagna parkeringars gamla sidor (för frysta sidor, oförändrade under mätperioden),
// "nu" bara sidorna som byggs, plus de meningar de redan hade.
const takFor = (n) => Math.max(3, Math.round((n + MED_SIDA.length + KAT.lan.length + 25) * 0.03));
const TAK_FORE = takFor(sidorEnhet.length);
export const TAK = takFor(sidorEnhet.filter((e) => e.egenSida).length);
const perTyp = new Map();
for (const [href, l] of KANDIDATER) for (const c of l) (perTyp.get(c.typ) ?? perTyp.set(c.typ, []).get(c.typ)).push({ href, c });
const valdaFore = new Set(), valda = new Set();
for (const l of perTyp.values()) {
  const sorterad = l.sort((a, b) => b.c.v - a.c.v);
  for (const { c } of sorterad.slice(0, TAK_FORE)) valdaFore.add(c);
  const kvar = sorterad.filter(({ href }) => !sammanslagnaHref.has(href));
  // Sidor får bara växa: en mening som stod på en kvarvarande sida före sammanslagningen står kvar (valdaFore), även om
  // taket räknat på färre sidor är lägre. Antalet sidor per meningstyp blir då aldrig fler än före sammanslagningen.
  for (const { c } of kvar.slice(0, TAK)) valda.add(c);
  for (const { c } of kvar) if (valdaFore.has(c)) valda.add(c);
}
/** De meningar som säger mest om sidan (högst n), efter taket per meningstyp. */
export const meningarFor = (href, n = 3) => (KANDIDATER.get(href) ?? []).filter((c) => (fryst(href) ? valdaFore : valda).has(c)).sort((a, b) => b.v - a.v).slice(0, n).map((c) => c.m);
/** För kontroll: antal sidor per meningstyp efter taket. */
export const typStatistik = () => Object.fromEntries([...perTyp].map(([t, l]) => [t, { kandidater: l.length, valda: l.filter(({ c }) => valda.has(c)).length }]));
