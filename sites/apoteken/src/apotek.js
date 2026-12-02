// apoteken.nu: fakta och jämförelser per apotek, kommun och län. Allt räknas ur data/apotek.json
// (Läkemedelsverkets register + kedjornas egna öppettider + OpenStreetMap för DOZ och fristående).
// Regel (SEO-plan 3.2 och 10.2): inga mallmeningar. Saknas en uppgift blir värdet null och sidan visar
// ingenting – aldrig en mening om att något saknas. Jämförelser görs bara mellan apotek med kända tider.
import { DAGAR, tolkaIntervall, dagText, harOppettider, avstandKm, kmText, talText, invanarePer, FOLK_SVERIGE, FOLKMANGD_AR } from "@natverk/core/katalog.js";
import { avvikandePerDatum, kommandeHelger } from "@natverk/core/helgtider.js";
import { franIso, kort, veckodag, MANADER } from "@natverk/core/datum.js";
import { KAT, IDAG, UPPDATERAD } from "./site.js";
import { BUTIKER } from "./grupper.js";

export { FOLKMANGD_AR, kmText, talText, dagText };
export const E = KAT.enheter;
const VARDAG = DAGAR.slice(0, 5);

/** 1200 → "20", 570 → "09.30", 1440 → "24". */
export const kl = (m) => {
  if (m == null) return null;
  if (m >= 1440 && m % 1440 === 0) return "24";
  const h = Math.floor(m / 60) % 24, mm = m % 60;
  return mm ? `${String(h).padStart(2, "0")}.${String(mm).padStart(2, "0")}` : String(h).padStart(2, "0");
};
export const versal = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
export const lista = (xs) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} och ${xs.at(-1)}`);
const tal = (n) => talText(n);
const median = (xs) => { const s = xs.filter((x) => x != null).sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : null; };
const manadAr = (d) => (d ? `${MANADER[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}` : null);
const datumText = (d) => (d ? `${+d.slice(8, 10)} ${MANADER[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}` : null);
export { manadAr, datumText };

// ---------------------------------------------------------------------------------------------
// Läge: bara det som står i apotekets namn eller adress i registret (inget tolkas in).
const LAGEN = [
  { id: "sjukhus", re: /sjukhus|lasarett|universitetssjukhus|\bNUS\b|Sahlgrenska/i, namn: "sjukhus" },
  { id: "vardcentral", re: /vårdcentral|hälsocentral/i, namn: "vårdcentral" },
  { id: "icamaxi", re: /ica maxi/i, namn: "ICA Maxi" },
  { id: "kvantum", re: /kvantum/i, namn: "ICA Kvantum" },
  { id: "supermarket", re: /ica supermarket/i, namn: "ICA Supermarket" },
  { id: "handel", re: /galleria|köpcentrum|handelsplats/i, namn: "köpcentrum" },
];
export const lage = (e) => LAGEN.find((l) => l.re.test(`${e.namn} ${e.gatuadress ?? ""}`)) ?? null;
export const arSjukhus = (e) => lage(e)?.id === "sjukhus";
/** Samlingssidan för apotekets butiksläge ("Apotek på ICA Maxi"), om apoteket finns med där. */
export const lageSida = (e) => BUTIKER.find((b) => b.enheter.includes(e)) ?? null;
const LAGE_ANTAL = Object.fromEntries(LAGEN.map((l) => [l.id, E.filter((e) => lage(e)?.id === l.id).length]));

// ---------------------------------------------------------------------------------------------
// Mått per apotek ur öppettiderna.
const cache = new WeakMap();
export function matt(e) {
  if (cache.has(e)) return cache.get(e);
  const iv = Object.fromEntries(DAGAR.map((d) => [d, tolkaIntervall(e.oppettider?.[d])]));
  const stanger = (d) => (iv[d] === null ? null : iv[d].length ? Math.max(...iv[d].map(([, b]) => b)) : 0);
  const oppnar = (d) => (iv[d] === null || !iv[d].length ? null : Math.min(...iv[d].map(([a]) => a)));
  const komplett = DAGAR.every((d) => iv[d] !== null);
  const vardagKand = VARDAG.every((d) => iv[d] !== null);
  const vardagOppen = VARDAG.filter((d) => iv[d]?.length);
  const m = {
    kand: harOppettider(e),
    komplett,
    iv,
    timmar: komplett ? Math.round(DAGAR.reduce((s, d) => s + iv[d].reduce((t, [a, b]) => t + b - a, 0), 0) / 6) / 10 : null,
    sentVardag: vardagKand && vardagOppen.length ? Math.max(...vardagOppen.map(stanger)) : null,
    tidigVardag: vardagKand && vardagOppen.length ? Math.min(...vardagOppen.map(oppnar)) : null,
    lordag: iv.sat === null ? null : iv.sat.length > 0,
    sondag: iv.sun === null ? null : iv.sun.length > 0,
    lordagStanger: stanger("sat"),
    sondagStanger: stanger("sun"),
    lunch: VARDAG.some((d) => (iv[d]?.length ?? 0) > 1),
    dygnet: komplett && DAGAR.every((d) => iv[d].some(([a, b]) => b - a >= 1439)),
    allaDagar: komplett && DAGAR.every((d) => iv[d].length > 0),
  };
  cache.set(e, m);
  return m;
}
const MED_TIDER = E.filter((e) => matt(e).kand);
export const RIKET = {
  n: E.length,
  medTider: MED_TIDER.length,
  sondag: MED_TIDER.filter((e) => matt(e).sondag).length,
  timmarMedian: median(MED_TIDER.map((e) => matt(e).timmar)),
  sentMedian: median(MED_TIDER.map((e) => matt(e).sentVardag)),
  per: invanarePer(FOLK_SVERIGE, E.length),
};
/** Antal apotek i landet som stänger klockan m eller senare på vardagar. */
const sentAntal = (m) => MED_TIDER.filter((e) => (matt(e).sentVardag ?? 0) >= m).length;
const timmarAndel = (t) => Math.round((100 * MED_TIDER.filter((e) => (matt(e).timmar ?? Infinity) < t).length) / MED_TIDER.length);

// ---------------------------------------------------------------------------------------------
// Öppettider för en enhet: ordinarie vecka, källa och avvikande dagar.
export const tidKalla = (e) => {
  const k = e.oppettider_kalla ?? "";
  if (/OpenStreetMap/.test(k)) return { namn: "OpenStreetMap", text: "OpenStreetMap-bidragsgivare (ODbL)", url: "https://www.openstreetmap.org/copyright" };
  if (/^Kronans/.test(k)) return { namn: "Kronans Apotek", text: "Kronans Apoteks apotekssök (ordinarie tider)", url: e.webb };
  if (/^Apoteket/.test(k)) return { namn: "Apoteket", text: "Apotekets apotekssök (de kommande sju dagarnas tider)", url: e.webb };
  if (/^Apotek Hjärtat/.test(k)) return { namn: "Apotek Hjärtat", text: "Apotek Hjärtats apotekssök (de kommande sju dagarnas tider)", url: e.webb };
  return null;
};

/** Publicerade avvikande dagar från i dag och framåt: [{ iso, datumText, veckodag, orsak, text }]. */
export function avvikelser(e) {
  const avv = avvikandePerDatum(e);
  return Object.entries(avv).filter(([d]) => d >= UPPDATERAD).sort(([a], [b]) => a.localeCompare(b)).map(([d, a]) => {
    const dt = franIso(d);
    const iv = tolkaIntervall(a.tid);
    return { iso: d, datumText: kort(dt), veckodag: veckodag(dt), orsak: a.orsak, text: iv && iv.length === 0 ? "Stängt" : dagText(a.tid) };
  });
}
/** Kommande helgdagar (45 dagar) – för kommunens jul- och nyårstabell. */
export const HELGER = kommandeHelger(IDAG, 45);

// ---------------------------------------------------------------------------------------------
// Grannskap: närmaste apotek, och närmaste som löser ett behov när just det här apoteket har stängt.
export function narmast(e, filter = () => true, maxKm = 80, n = 1) {
  if (e.lat == null) return [];
  return E.filter((x) => x !== e && x.lat != null && filter(x)).map((x) => ({ e: x, km: avstandKm(e, x) }))
    .filter((x) => x.km <= maxKm).sort((a, b) => a.km - b.km).slice(0, n);
}
export function omStangt(e) {
  const m = matt(e);
  const rader = [];
  if (m.sentVardag != null && m.sentVardag < 21 * 60) {
    const x = narmast(e, (y) => (matt(y).sentVardag ?? 0) >= Math.max(m.sentVardag + 60, 20 * 60), 60)[0];
    if (x) rader.push({ behov: `Öppet efter ${kl(m.sentVardag)} vardagar`, ...x, tid: `till ${kl(matt(x.e).sentVardag)}` });
  }
  if (m.sondag === false) {
    const x = narmast(e, (y) => matt(y).sondag === true, 60)[0];
    if (x) rader.push({ behov: "Söndagsöppet", ...x, tid: dagText(x.e.oppettider.sun) });
  }
  if (m.lordag === false) {
    const x = narmast(e, (y) => matt(y).lordag === true, 60)[0];
    if (x) rader.push({ behov: "Lördagsöppet", ...x, tid: dagText(x.e.oppettider.sat) });
  }
  const sent = narmast(e, (y) => (matt(y).sentVardag ?? 0) >= 22 * 60, 100)[0];
  if (sent && !rader.some((r) => r.e === sent.e) && (m.sentVardag ?? 0) < 22 * 60) rader.push({ behov: "Öppet till 22 eller senare", ...sent, tid: `till ${kl(matt(sent.e).sentVardag)}` });
  if (!arSjukhus(e)) {
    const x = narmast(e, arSjukhus, 100)[0];
    if (x && !rader.some((r) => r.e === x.e)) rader.push({ behov: "Apotek på sjukhus", ...x, tid: matt(x.e).sentVardag != null ? `vardagar till ${kl(matt(x.e).sentVardag)}` : "–" });
  }
  return rader;
}

// ---------------------------------------------------------------------------------------------
// Kommun- och länsfakta.
const kommunCache = new Map();
export function kommunFakta(k) {
  if (kommunCache.has(k)) return kommunCache.get(k);
  const n = k.enheter.length;
  const med = k.enheter.filter((e) => matt(e).kand);
  const sort = (f, dir = -1) => [...med].filter((e) => f(e) != null).sort((a, b) => dir * (f(a) - f(b)));
  const senast = sort((e) => matt(e).sentVardag);
  const tidigast = sort((e) => matt(e).tidigVardag, 1);
  const timmar = sort((e) => matt(e).timmar);
  const lan = KAT.lan.find((l) => l.slug === k.lanSlug);
  const f = {
    n, med, senast, tidigast, timmar, lan,
    sondag: med.filter((e) => matt(e).sondag),
    lordag: med.filter((e) => matt(e).lordag),
    kvall: med.filter((e) => (matt(e).sentVardag ?? 0) >= 20 * 60),
    sjukhus: k.enheter.filter(arSjukhus),
    orter: [...new Set(k.enheter.map((e) => e.ort).filter(Boolean))],
    kedjor: [...k.enheter.reduce((m, e) => m.set(e.kedja ?? "Fristående", (m.get(e.kedja ?? "Fristående") ?? 0) + 1), new Map())].sort((a, b) => b[1] - a[1]),
    th: [...k.enheter.reduce((m, e) => m.set(e.tillstandshavare, (m.get(e.tillstandshavare) ?? 0) + 1), new Map())].sort((a, b) => b[1] - a[1]),
    per: invanarePer(k.folk, n),
    perLan: lan ? invanarePer(lan.folk, lan.antal) : null,
    nyast: [...k.enheter].filter((e) => e.tillstand_fran).sort((a, b) => b.tillstand_fran.localeCompare(a.tillstand_fran))[0] ?? null,
  };
  kommunCache.set(k, f);
  return f;
}
/** Rangordning av kommunerna efter invånare per apotek (1 = flest apotek per invånare). */
const TATHET = KAT.kommuner.filter((k) => k.folk).sort((a, b) => b.enheter.length / b.folk - a.enheter.length / a.folk);
export const tathetPlats = (k) => ({ plats: TATHET.indexOf(k) + 1, av: TATHET.length });

/** Närmaste apotek utanför kommunen (från kommunens medelpunkt) som uppfyller filter. */
export function utanfor(k, filter = () => true, n = 1, maxKm = 100) {
  if (k.lat == null) return [];
  return E.filter((e) => e.kommun !== k.namn && e.lat != null && filter(e)).map((e) => ({ e, km: avstandKm(k, e) }))
    .filter((x) => x.km <= maxKm).sort((a, b) => a.km - b.km).slice(0, n);
}
export function grannar(k, n = 6) {
  if (k.lat == null) return [];
  return KAT.kommuner.filter((x) => x !== k && x.lat != null).map((x) => ({ k: x, km: avstandKm(k, x) }))
    .sort((a, b) => a.km - b.km).slice(0, n);
}

// ---------------------------------------------------------------------------------------------
// Det som utmärker ett apotek. Varje fakta räknas fram ur datan och får en vikt; sidan visar de
// viktigaste (högst fyra), parvis i två meningar. Ett apotek utan utmärkande fakta får ingen text.
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
export function utmarker(e) {
  const k = KAT.kommuner.find((x) => x.slug === e.kommunSlug);
  const f = kommunFakta(k);
  const m = matt(e);
  const ut = [];
  const n = f.n;
  const add = (id, vikt, t) => ut.push({ id, vikt, t });
  if (n === 1) add("ensam", 9, (s) => `${s} är det enda apoteket i ${k.namn} enligt Läkemedelsverkets register`);
  if (m.dygnet) add("dygnet", 10, (s) => `${s} har öppet dygnet runt, alla dagar`);
  else if ((m.sentVardag ?? 0) >= 21 * 60) {
    const c = sentAntal(m.sentVardag);
    if (c / RIKET.medTider < 0.12) add("sent", 7, (s) => `${s} har öppet till ${kl(m.sentVardag)} på vardagar, något bara ${c} av landets ${tal(RIKET.medTider)} apotek med kända tider gör`);
  }
  if (n >= 2 && f.senast[0] === e && matt(f.senast[1] ?? {}).sentVardag !== m.sentVardag && !m.dygnet)
    add("senast", 8, (s) => `${s} stänger senast av de ${n} apoteken i ${k.namn} på vardagar, klockan ${kl(m.sentVardag)}`);
  if (n >= 3 && f.tidigast[0] === e && (f.tidigast[1] ? matt(f.tidigast[1]).tidigVardag !== m.tidigVardag : true) && !m.dygnet)
    add("tidigast", 6, (s) => `${s} öppnar tidigast i ${k.namn} på vardagar, klockan ${kl(m.tidigVardag)}`);
  if (n >= 2 && m.sondag && f.sondag.length === 1) add("sondagEnsam", 8, (s) => `${s} är det enda apoteket i ${k.namn} med söndagsöppet (${dagText(e.oppettider.sun)})`);
  else if (n >= 4 && m.sondag && f.sondag.length <= 3) add("sondagFa", 5, (s) => `${s} hör till de ${f.sondag.length} apotek i ${k.namn} som har öppet på söndagar`);
  if (n >= 3 && f.timmar[0] === e && m.timmar) add("timmarKommun", 5, (s) => `${s} har flest öppettimmar i ${k.namn}, ${String(m.timmar).replace(".", ",")} i veckan`);
  else if (m.timmar && !m.dygnet) {
    const p = timmarAndel(m.timmar);
    if (p >= 92) add("timmarHog", 4, (s) => `${s} har ${String(m.timmar).replace(".", ",")} öppettimmar i veckan, fler än ${p} procent av landets apotek`);
    if (p <= 6) add("timmarLag", 4, (s) => `${s} har ${String(m.timmar).replace(".", ",")} öppettimmar i veckan, färre än ${100 - p} procent av landets apotek`);
  }
  const l = lage(e);
  if (l?.id === "sjukhus") add("sjukhus", 6, (s) => `${s} ligger på sjukhus enligt namn och adress i registret, som ${LAGE_ANTAL.sjukhus} av landets apotek`);
  else if (l) add(`lage-${l.id}`, 4, (s) => `${s} ligger i anslutning till ${l.namn === "köpcentrum" ? "ett köpcentrum" : l.namn === "vårdcentral" ? "en vårdcentral" : l.namn}, ett läge som ${LAGE_ANTAL[l.id]} apotek i landet har`);
  const nara = narmast(e, () => true, 200)[0];
  if (nara && nara.km < 0.3) add("granne", 5, (s) => `${s} har ${nara.e.namn} bara ${kmText(nara.km)} bort`);
  if (nara && nara.km >= 12) add("langt", 7, (s) => `${s} har ${kmText(nara.km)} fågelvägen till närmaste andra apotek, ${nara.e.namn}${nara.e.ort ? ` i ${nara.e.ort}` : ""}`);
  if (!nara && e.lat != null) add("ensligt", 7, (s) => `${s} har mer än 20 mil till närmaste andra apotek`);
  if (m.lunch) {
    const d = VARDAG.find((x) => (m.iv[x]?.length ?? 0) > 1);
    add("lunch", 4, (s) => `${s} stänger mitt på dagen på vardagar (${dagText(e.oppettider[d])})`);
  }
  if (m.lordag === false && n >= 2 && f.lordag.length > 0) add("lordagStangt", 4, (s) => `${s} har stängt på lördagar, till skillnad från ${f.lordag.length === 1 ? f.lordag[0].namn : `${f.lordag.length} andra apotek i kommunen`}`);
  if (m.allaDagar && !m.dygnet && n >= 2 && f.sondag.length > 1) add("allaDagar", 2, (s) => `${s} har öppet alla veckans dagar`);
  if (e.tillstand_fran && e.tillstand_fran >= `${IDAG.getUTCFullYear() - 1}${UPPDATERAD.slice(4)}`)
    add("nytt", 5, (s) => `${s} fick sitt nu gällande tillstånd från Läkemedelsverket i ${manadAr(e.tillstand_fran)}`);
  if (!e.kedja || e.kedja === "Fristående") add("fri", 5, (s) => `${s} är ett fristående apotek utan kedja, med ${e.tillstandshavare} som tillståndshavare`);
  else if (e.tillstandshavare && !e.tillstandshavare.toLowerCase().startsWith(e.kedja.toLowerCase().split(" ")[0]))
    add("franchise", 3, (s) => `${s} drivs av ${e.tillstandshavare} inom ${e.kedja}`);
  return ut.sort((a, b) => b.vikt - a.vikt || hash(e.slug + a.id) - hash(e.slug + b.id)).slice(0, 4);
}
/** Två meningar av fyra fakta: "A, och det B. Apoteket C, och det D." */
export function utmarkerText(e, namn = e.namn) {
  const alla = utmarker(e);
  // Fakta parvis: tre blir två, så att ingen ensam bisats blir en egen standardmening.
  const f = alla.length === 3 ? alla.slice(0, 2) : alla;
  const ut = [];
  for (let i = 0; i < f.length; i += 2) {
    const s1 = f[i].t(i === 0 ? namn : "Apoteket");
    ut.push(f[i + 1] ? `${s1}, och ${f[i + 1].t("det")}.` : `${s1}.`);
  }
  return ut.join(" ");
}

/** Det som utmärker en kommun – samma princip, kommunens viktigaste fakta parvis. */
export function kommunUtmarker(k) {
  const f = kommunFakta(k);
  const ut = [];
  const add = (id, vikt, t) => ut.push({ id, vikt, t });
  const n = f.n;
  if (n === 1) {
    const e = k.enheter[0];
    add("ensam", 9, () => `${e.namn} på ${e.gatuadress ?? e.ort} är kommunens enda apotek`);
  }
  if (f.senast[0] && n >= 2) add("senast", 7, () => `längst öppet på vardagar har ${f.senast[0].namn}, till ${kl(matt(f.senast[0]).sentVardag)}`);
  if (f.med.length >= 2) {
    if (f.sondag.length === 0) add("sondag0", 6, () => `inget av apoteken i kommunen har öppet på söndagar`);
    else if (f.sondag.length === f.med.length) add("sondagAlla", 5, () => `samtliga ${f.med.length} apotek med kända tider har öppet även på söndagar`);
    else add("sondagNagra", 5, () => `${f.sondag.length} av ${f.med.length} apotek har söndagsöppet, bland dem ${f.sondag[0].namn}`);
  } else if (n === 1 && f.med.length === 1) {
    const e = k.enheter[0];
    add(matt(e).sondag ? "ensamSon" : "ensamSonStangt", 6, () => matt(e).sondag ? `apoteket har öppet även på söndagar (${dagText(e.oppettider.sun)})` : `apoteket har stängt på söndagar`);
  }
  const dygnet = f.med.filter((e) => matt(e).dygnet);
  if (dygnet.length) add("dygnet", 10, () => `${dygnet[0].namn} har öppet dygnet runt`);
  if (f.sjukhus.length) add("sjukhus", 6, () => f.sjukhus.length === 1 ? `${f.sjukhus[0].namn} har sjukhus i namnet eller adressen i registret` : `${f.sjukhus.length} apotek har sjukhus i namnet eller adressen: ${lista(f.sjukhus.map((e) => e.namn))}`);
  const t = tathetPlats(k);
  if (f.per && t.plats && t.plats <= 25) add("tatt", 6, () => `med ett apotek per ${tal(f.per)} invånare hör ${k.namn} till de ${t.plats <= 10 ? "tio" : "25"} kommuner i landet som har flest apotek i förhållande till folkmängden`);
  if (f.per && t.plats && t.plats > t.av - 25) add("glest", 6, () => `${tal(k.folk)} invånare delar på ${n === 1 ? "ett apotek" : `${n} apotek`}, vilket gör ${k.namn} till en av de 25 kommuner som har minst apotek per invånare`);
  if (f.kedjor.length === 1 && n >= 2) add("enKedja", 5, () => `samtliga ${n} apotek hör till ${f.kedjor[0][0] === "Fristående" ? "gruppen fristående apotek" : f.kedjor[0][0]}`);
  else if (f.kedjor.length >= 4) add("mangaKedjor", 4, () => `${f.kedjor.length} olika kedjor finns representerade, flest apotek har ${f.kedjor[0][0]} med ${f.kedjor[0][1]}`);
  if (f.orter.length >= 3) add("orter", 4, () => `apoteken är utspridda på ${f.orter.length} orter, från ${f.orter[0]} till ${f.orter.at(-1)}`);
  if (n <= 2) {
    const x = utanfor(k)[0];
    if (x) add("utanfor", 5, () => `närmaste apotek utanför kommunen är ${x.e.namn} i ${x.e.kommun}`);
  }
  if (f.nyast && f.nyast.tillstand_fran >= `${IDAG.getUTCFullYear() - 1}${UPPDATERAD.slice(4)}`) add("nyast", 5, () => `${f.nyast.namn} fick sitt nu gällande tillstånd i ${manadAr(f.nyast.tillstand_fran)}`);
  if (f.tidigast[0] && n >= 3) add("tidigast", 3, () => `tidigast öppnar ${f.tidigast[0].namn}, klockan ${kl(matt(f.tidigast[0]).tidigVardag)}`);
  const valda = ut.sort((a, b) => b.vikt - a.vikt || hash(k.slug + a.id) - hash(k.slug + b.id)).slice(0, 4);
  const val = valda.length === 3 ? valda.slice(0, 2) : valda;
  const s = [];
  for (let i = 0; i < val.length; i += 2) s.push(`${versal(val[i].t())}${val[i + 1] ? `, och ${val[i + 1].t()}` : ""}.`);
  return s.join(" ");
}

/** Antal apotek per tillståndshavare i landet. */
const TH = E.reduce((m, e) => m.set(e.tillstandshavare, (m.get(e.tillstandshavare) ?? 0) + 1), new Map());
export const thAntal = (th) => TH.get(th) ?? 0;

/** Telefon: apotekets eget nummer eller kedjans kundtjänst – etiketten säger vilket, ingen mening om det som saknas. */
export const telEtikett = (e) => (e.telefon_typ === "kundservice" ? `Kundtjänst ${e.kedja ?? ""}`.trim() : "Telefon");
