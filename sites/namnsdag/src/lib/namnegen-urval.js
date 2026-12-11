// Urval och kontroll av de egna namntexterna (faktagranskning omgång 3, 2026-12-11).
// Texterna i data/namn-egen.json är skrivna ur ett faktapaket per namn. Här, vid bygget:
//  1. Varje mening får en eller flera meningstyper (Finland, Norge, medelålder, födelseland, län …). Fortsättningsmeningar
//     ("Därefter …", meningar med bara tal) ärver typen från meningen före.
//  2. Varje meningstyp får stå hos högst TAK namn (3 % av sidorna). Namnen väljs efter hur mycket de sticker ut i
//     underlaget för just den typen; hos övriga namn utelämnas meningen. (En tabell med siffrorna provades men gav mallrader på varje sida – se BYGGLOGG.)
//  3. Påståenden om flest/starkast/antal län och kommuner kontrolleras mot Skatteverkets listor; stämmer de inte stryks de.
//  4. Födelseårstalen (SCB:s 100 vanligaste efter födelseår) slår ihop stavningar. Namn där summan ligger mer än 15 %
//     över tilltalsnamnet får inga sådana meningar.
//  5. Namn vars Wikipedia-artikel är en förgreningssida eller handlar om efternamnet får inga Wikipedia-meningar.
export const TAK = 25;

export const TYPER = {
  finland: /Finland|DVV|finländ|finsk/i,
  norge: /Norge|norsk|SSB/i,
  alder: /medelålder|genomsnittsålder/i,
  sprak: /Språkbanken/,
  land: /födda i (Sverige|länder|[A-ZÅÄÖ])|född i Sverige|födelseland|inte redovisas var för sig|utrikes födda|födda utomlands/,
  minst5: /minst fem|minst 5 barn|färre än fem|under fem barn/,
  lan: /\blän\b|länen|kommun/,
  skv: /Skatteverket|plats \d|placering|topplista/,
  trend: /\b1999\b/,
  fodelsear: /födelseår|årgång|bland (dem som är )?födda (år )?(19|20)\d\d|föddes flest|födda (19|20)\d\d/,
  nyfscb: /nyfödda|döptes|fick namnet/,
  wikidata: /Wikidata/,
  belagg: /belägg|belagt|äldsta (svenska )?(kända )?(uppgift|förekomst)/,
  period: /starkaste period|starka perioder|vanligast under/i,
  forn: /bland (sina |alla )?förnamn|som något av förnamnen|i någon position|andranamn|mellannamn/,
};
const SPLIT = /(?<=[.!?])\s+(?=[A-ZÅÄÖ0-9"„])/;
const FORTS = /^(Därefter|Därpå|Dessutom|Även|Samtidigt|Resten|Sedan|Efter det|Det |Den |De |Där |Då |Men |Och |Mest |Flest |Näst |Till skillnad|Bland (dem|övriga)|Totalt|Sammanlagt|År \d{4}|Året |I dag|Nu )/;
// Uppgifter om efternamnet eller andra betydelser av ordet (förgreningssidor) är inte värde för förnamnssidan.
const UTFYLLNAD = /fiskeredskap|spårvagnshållplats|släkter med efternamnet|efternamn[^.]*\d|\d[^.]*efternamn/;
export const delaMeningar = (t) => t.split(SPLIT);
export const typerFor = (s) => Object.keys(TYPER).filter((k) => TYPER[k].test(s));

const summa = (o) => Object.values(o ?? {}).reduce((a, b) => a + (+b || 0), 0);
const logk = (a, b) => (a > 0 && b > 0 ? Math.abs(Math.log(a / b)) : -Infinity);

/** Poäng per typ: hur mycket namnet sticker ut. -Infinity = inget underlag. */
function poang(namn, D) {
  const a = D.scbAlla[namn] ?? [0, 0, 0, 0, 0];
  const tilltal = a[0] + a[1], fornamn = a[2] + a[3];
  const til = D.scbAr.tilltal?.[namn], mal = D.scbAr.medelalder?.[namn], fod = D.scbAr.fodelsear?.[namn];
  const storst = (o) => (o ? Object.entries(o).sort((x, y) => summa(y[1]) - summa(x[1]))[0]?.[1] : null);
  const t = storst(til), m = storst(mal);
  const fi = D.dvv[namn], no = D.ssb[namn], fl = D.fland[namn], sw = D.sw[namn], sk = D.skv[namn];
  const nyf = D.nyf[namn];
  const p = {};
  p.finland = fi ? summa(Object.fromEntries(Object.entries(fi).map(([k, v]) => [k, v.alla ?? 0]))) / Math.max(fornamn, 10) : -Infinity;
  p.norge = no ? summa(Object.fromEntries(Object.entries(no).map(([k, v]) => [k, v.personer?.["2025"] ?? 0]))) / Math.max(tilltal, 10) : -Infinity;
  p.alder = m && m["2005"] != null && m["2020"] != null ? Math.abs(m["2020"] - m["2005"]) : -Infinity;
  p.sprak = sw ? logk(summa(Object.fromEntries(Object.entries(sw).map(([k, v]) => [k, v.antal]))), Math.max(fornamn, 1)) : -Infinity;
  if (fl) { let tot = 0, sv = 0; for (const v of Object.values(fl)) { tot += v.total; sv += v.land?.Sverige ?? 0; } p.land = tot >= 50 ? 1 - sv / tot : -Infinity; } else p.land = -Infinity;
  p.minst5 = -Infinity;
  p.trend = t && t["1999"] && t["2020"] ? logk(t["2020"], t["1999"]) : -Infinity;
  if (sk) {
    const r = (ar) => Math.min(...Object.values(sk.t?.[ar] ?? {}).map((x) => x[0]), Infinity);
    p.skv = Number.isFinite(r("2021")) && Number.isFinite(r("2025")) ? logk(r("2021"), r("2025")) : -Infinity;
    const lan = sk.lan?.["2025"] ?? [], riket = summa(Object.fromEntries(Object.entries(sk.t?.["2025"] ?? {}).map(([k, v]) => [k, v[1]])));
    const per = {}; for (const [l, , , n] of lan) per[l] = (per[l] ?? 0) + n;
    p.lan = riket >= 20 ? Math.max(0, ...Object.values(per)) / riket : -Infinity;
  } else { p.skv = -Infinity; p.lan = -Infinity; }
  const fodSum = fod ? Object.values(fod).reduce((s, o) => s + summa(o), 0) : 0;
  p.fodelsear = fod && fodSum <= 1.15 * Math.max(tilltal, 1) ? Math.max(...Object.values(fod).flatMap((o) => Object.values(o))) / Math.max(tilltal, 1) : -Infinity;
  if (nyf) { const s = Object.values(nyf); const f = s.map((x) => x[0] ?? 0).reduce((a, b) => a + b, 0), l = s.map((x) => x.at(-1) ?? 0).reduce((a, b) => a + b, 0); p.nyfscb = logk(l, f); } else p.nyfscb = -Infinity;
  p.wikidata = D.pers[namn]?.length ? D.pers[namn].length : -Infinity;
  const tid = D.isof[namn]?.tidigast?.match(/\d{3,4}/)?.[0];
  p.belagg = tid ? 3000 - +tid : -Infinity;
  p.period = D.isof[namn]?.starkast ? 1 : -Infinity;
  p.forn = fornamn && tilltal ? fornamn / tilltal : -Infinity;
  return p;
}

// ---------- kontroll av flest/starkast/antal mot Skatteverket ----------
const ORDTAL = { ett: 1, en: 1, två: 2, tre: 3, fyra: 4, fem: 5, sex: 6, sju: 7, åtta: 8, nio: 9, tio: 10, elva: 11, tolv: 12 };
const nyck = (s) => s.toLowerCase().replace(/s län$/, "").replace(/ län$/, "");
function kontrolleraLan(s, sk) {
  if (!sk) return false;
  const ar = s.match(/\b(202[1-5])\b/)?.[1] ?? "2025";
  const kon = /flick|kvinn/.test(s) ? "K" : /pojk|män\b/.test(s) ? "M" : null;
  const lag = s.toLowerCase();
  const niva = (lista) => {
    const per = {}, rang = {};
    for (const [plats, k, r, n] of lista ?? []) { if (kon && k !== kon) continue; const p = plats.toLowerCase(); per[p] = (per[p] ?? 0) + n; rang[p] = Math.min(rang[p] ?? Infinity, r); }
    return { per, rang };
  };
  const L = niva(sk.lan?.[ar]), K = niva(sk.kom?.[ar]);
  const forsta = (lv) => { let b = null, bi = Infinity; for (const p of Object.keys(lv.per)) { const i = lag.indexOf(p); if (i >= 0 && i < bi) { bi = i; b = p; } } return b; };
  const ok = [];
  if (/\bflest\b|\bstörst\b|\bmest\b|\bfler än i något/.test(s)) {
    const test = (lv) => { const p = forsta(lv); if (!p) return null; const max = Math.max(...Object.values(lv.per)); return lv.per[p] === max; };
    const r = [test(L), test(K)].filter((x) => x !== null);
    ok.push(r.length > 0 && r.some(Boolean));
  }
  if (/starkast|bäst|högst placer|bästa placering/.test(s)) {
    const test = (lv) => { const p = forsta(lv); if (!p) return null; return lv.rang[p] === Math.min(...Object.values(lv.rang)); };
    const r = [test(L), test(K)].filter((x) => x !== null);
    ok.push(r.length > 0 && r.some(Boolean));
  }
  for (const m of s.matchAll(/\b(\d+|ett|en|två|tre|fyra|fem|sex|sju|åtta|nio|tio|elva|tolv) (län|kommuner|kommun)\b/g)) {
    const n = ORDTAL[m[1]] ?? +m[1], lv = m[2] === "län" ? L : K;
    ok.push(Object.keys(lv.per).length === n);
  }
  return ok.every(Boolean);
}

/** Wikipedia-artikeln är en förgreningssida eller handlar om efternamnet. */
export const wikiFel = (ra) => !!ra && /kan (avse|syfta på)|är ett (svenskt |engelskt )?efternamn|efternamnet/.test(ra.slice(0, 400));

/** Väljer meningar. EGEN = { namn: { avsnitt, datum } }. Returnerar { namn: { avsnitt, datum, struket } }. */
export function urval(EGEN, D) {
  const P = Object.fromEntries(Object.keys(EGEN).map((n) => [n, poang(n, D)]));
  const tillatna = {};
  for (const typ of Object.keys(TYPER)) {
    const valda = Object.keys(EGEN).filter((n) => Number.isFinite(P[n][typ])).sort((a, b) => P[b][typ] - P[a][typ]).slice(0, TAK);
    for (const n of valda) (tillatna[n] ??= new Set()).add(typ);
  }
  const ut = {};
  for (const [namn, o] of Object.entries(EGEN)) {
    const till = tillatna[namn] ?? new Set();
    const ingenWiki = wikiFel(D.wikiRa[namn]);
    const struket = [];
    const behall = (s, typer, kallor) => {
      if (typer.some((t) => !till.has(t))) return false;
      if (typer.includes("lan") && /flest|störst|mest|starkast|bäst|högst|\d+ (län|kommun)|(två|tre|fyra|fem|sex|sju|åtta|nio|tio) (län|kommun)/.test(s) && !kontrolleraLan(s, D.skv[namn])) return false;
      if (ingenWiki && (/Wikipedia/.test(s) || (kallor.length === 1 && kallor[0] === "wikipedia"))) return false;
      if (UTFYLLNAD.test(s)) return false;
      return true;
    };
    const avsnitt = [];
    for (const a of o.avsnitt ?? []) {
      // Ursprungsavsnitt (Isof/Wikipedia) behåller fristående meningar; i statistikavsnitt står en mening utan egen typ
      // bara kvar om någon typad mening i samma stycke står kvar (annars blir kommentaren föräldralös).
      const ursprung = a.kallor.some((k) => k === "wikipedia" || k === "isof");
      const avsTyper = [...new Set(a.stycken.flatMap((st) => delaMeningar(st).flatMap(typerFor)))];
      const stycken = [];
      for (const st of a.stycken) {
        let forra = [];
        const rader = delaMeningar(st).map((s) => {
          let t = typerFor(s);
          if (!t.length && (FORTS.test(s) || /\d/.test(s))) t = forra.length ? forra : ursprung ? [] : avsTyper;
          if (t.length) forra = t;
          return { s, t, ok: behall(s, t, a.kallor) };
        });
        const typadKvar = rader.some((r) => r.t.length && r.ok);
        const kvar = [];
        for (const r of rader) {
          const ok = r.ok && (r.t.length || ursprung || typadKvar);
          if (ok) kvar.push(r.s); else struket.push(r.s);
        }
        if (kvar.length) stycken.push(kvar.join(" "));
      }
      const ord = stycken.join(" ").split(/\s+/).length;
      if (stycken.length && ord >= 12) avsnitt.push({ ...a, stycken }); else struket.push(...stycken);
    }
    let datum = o.datum ?? null;
    if (datum) { const t = typerFor(datum); if (!behall(datum, t, [])) datum = null; }
    ut[namn] = { ...o, avsnitt, datum, struket };
  }
  return ut;
}
