// biblioteken.nu:s egen röst för katalogmallarna (se packages/core/src/rost.js).
// Vinkel: folkbiblioteken som en del av kommunen – huvudbibliotek, filialer och hur tätt biblioteken ligger.

import { talText, veckoSammanfattning, kmText as km2, talText as tt2, tolkaIntervall } from "@natverk/core/katalog.js";
const sonText = (e) => veckoSammanfattning({ sun: e.oppettider.sun }).replace(/^sön /, "");
const tolkSon = (x) => (tolkaIntervall(x.oppettider?.sun) ?? []).length > 0;

// KB-statistiken på kommunsidorna (components/KbKommun.astro). Meningarna väljs efter vad siffrorna visar:
// samma mening dyker bara upp när kommunens tal hamnar i samma läge mot riket, inte som fast mall.
const tal1 = (x) => (x == null ? "–" : x.toFixed(1).replace(".", ","));
const tal0 = (x) => (x == null ? "–" : String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, " "));
const lage = (v, ref) => {
  if (v == null || !ref) return null;
  const q = v / ref;
  return q >= 1.3 ? "långt över" : q >= 1.08 ? "över" : q > 0.92 ? "ungefär som" : q > 0.7 ? "under" : "långt under";
};
const platsText = (p) => (p ? (p.plats <= 10 ? `bland de tio högsta i landet (plats ${p.plats} av ${p.av})` : p.plats > p.av - 10 ? `bland de tio lägsta (plats ${p.plats} av ${p.av})` : `plats ${p.plats} av ${p.av}`) : "");
const lista = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} och ${xs.at(-1)}`);
const miljoner = (kr) => (kr >= 1e7 ? tal0(kr / 1e6) : tal1(kr / 1e6));

const KB_TEXT = {
  rubrik: {
    anvandning: (k) => `Besök och lån i ${k.namn}`,
    nat: (k) => `Huvudbibliotek, filialer och bokbuss i ${k.namn}`,
    tider: () => "Kvällar, helger och meröppet",
    digitalt: () => "E-böcker och fjärrlån",
    pengar: () => "Kostnad, personal och program",
    tabell: (k) => `${k.namn} bredvid grannarna`,
  },
  anvandning: ({ k, r, t, R, AR, p, grannar }) => {
    const s = [];
    if (t.besok != null) s.push(`Under ${AR} registrerade kommunens bemannade bibliotek ${tal0(r.besok)} besök. Det blir ${tal1(t.besok)} per invånare, ${lage(t.besok, R.besok)} rikets ${tal1(R.besok)}${p.besok ? ` och ${platsText(p.besok)}` : ""}.`);
    else s.push(`${k.namn} lämnade inga besökssiffror till KB för ${AR}, så besöken kan inte jämföras.`);
    if (t.lan != null) {
      const fler = t.besok != null && t.lan > t.besok * 1.15, farre = t.besok != null && t.lan < t.besok * 0.85;
      s.push(fler
        ? `Utlånen är fler än besöken: ${tal0(r.lan_fysiska)} fysiska lån, eller ${tal1(t.lan)} per invånare. Många lånar alltså flera saker per gång eller lånar om hemifrån.`
        : farre
          ? `Lånen är färre än besöken – ${tal1(t.lan)} fysiska lån per invånare – så många kommer för att sitta, studera, använda datorer eller gå på program snarare än för att låna.`
          : `Fysiska lån: ${tal0(r.lan_fysiska)} under året, ${tal1(t.lan)} per invånare mot ${tal1(R.lan)} i landet som helhet.`);
    }
    if (t.aktiva != null && t.aktiva < 90) s.push(`${tal0(r.aktiva_lantagare)} personer räknades som aktiva låntagare, alltså ${tal0(t.aktiva)} procent av befolkningen (riket: ${tal0(R.aktiva)} procent).`);
    if (t.barnLan != null) s.push(`Tryckta barn- och ungdomsböcker lånades ut ${tal1(t.barnLan)} gånger per invånare under 18 år.`);
    const g = grannar.filter((x) => x.t?.lan != null);
    if (g.length >= 2) {
      const hog = [...g].sort((a, b) => b.t.lan - a.t.lan)[0], lag = [...g].sort((a, b) => a.t.lan - b.t.lan)[0];
      s.push(t.lan != null && t.lan > hog.t.lan
        ? `Ingen av grannkommunerna lånar lika mycket per invånare – närmast kommer ${hog.namn} med ${tal1(hog.t.lan)}.`
        : t.lan != null && t.lan < lag.t.lan
          ? `Alla grannkommuner lånar mer per invånare, från ${tal1(lag.t.lan)} i ${lag.namn} till ${tal1(hog.t.lan)} i ${hog.namn}.`
          : `Bland grannarna lånar ${hog.namn} mest (${tal1(hog.t.lan)} per invånare) och ${lag.namn} minst (${tal1(lag.t.lan)}).`);
    }
    return s;
  },
  nat: ({ k, t, R, huvud, filialer, ovriga }) => {
    const s = [];
    if (huvud) s.push(`Huvudbiblioteket är <a href="${huvud.href}">${huvud.namn}</a>${filialer.length ? `, och i vår katalog finns ${filialer.length === 1 ? "en filial" : `${filialer.length} filialer`} till: ${lista(filialer.slice(0, 8).map((e) => e.namn))}${filialer.length > 8 ? " med flera" : ""}` : ". Kommunen har inga filialer i vår katalog"}.`);
    else if (ovriga.length) s.push(`Vår katalog har ${ovriga.length === 1 ? "ett bibliotek" : `${ovriga.length} bibliotek`} i ${k.namn} men inget som är märkt som huvudbibliotek.`);
    if (t.bemannade) s.push(`Till KB redovisade kommunen ${t.bemannade === 1 ? "ett bemannat serviceställe" : `${t.bemannade} bemannade serviceställen`}${t.integrerade ? `, varav ${t.integrerade} ${t.integrerade === 1 ? "är ett integrerat folk- och skolbibliotek" : "är integrerade folk- och skolbibliotek"}` : ""}. Det är ${tal1(t.stallen)} per 10 000 invånare, ${lage(t.stallen, R.stallen)} rikets ${tal1(R.stallen)}.`);
    if (t.bokbussar) s.push(`${t.bokbussar === 1 ? "En bokbuss" : `${t.bokbussar} bokbussar`} ${t.hallplatser ? `stannar vid ${tal0(t.hallplatser)} fasta hållplatser` : "kör ut i kommunen"} – ${R.medBokbuss} av landets ${R.antal} kommuner har bokbuss, bokbåt eller liknande.`);
    if (t.obemannade) s.push(`Dessutom finns ${tal0(t.obemannade)} obemannade utlåningsställen, till exempel bokdepåer på äldreboenden eller i föreningslokaler.`);
    return s;
  },
  tider: ({ k, r, t, R, sondag, medTider }) => {
    const s = [];
    const merH = r.meroppet_huvud ?? 0;
    if (t.timmar != null) {
      s.push(`Enligt KB har biblioteket med längst öppettid i ${k.namn} öppet ${tal0(t.timmar)} timmar i veckan${merH ? `, varav ${tal0(merH)} som meröppet utan personal` : ""}. Mitten bland landets kommuner ligger på ${tal0(R.medianTimmar)} timmar.`);
      s.push(t.kvallHelg ? `${tal0(t.kvallHelg)} av timmarna ligger efter klockan 18 eller på lördag och söndag.` : `Inga av de timmarna ligger efter klockan 18 eller på helger, enligt kommunens svar till KB.`);
    }
    if (t.meroppet > 0) s.push(`Räknat över alla serviceställen har kommunen ${tal0(t.meroppet)} meröppna timmar i veckan – ${R.medMeroppet} kommuner har meröppet någonstans. <a href="/guider/meroppet-bibliotek/">Så fungerar meröppet</a>.`);
    else if (t.timmar != null) s.push(`Meröppet, där låntagare själva låser upp med kort och pinkod, fanns inte i kommunen enligt KB. ${R.medMeroppet} av landets kommuner har det.`);
    if (medTider > 0) s.push(sondag.length ? `I våra öppettider har ${lista(sondag.slice(0, 5).map((e) => e.namn))} öppet på söndagar.` : `Inget av kommunens bibliotek har söndagsöppet enligt de tider vi har.`);
    return s;
  },
  digitalt: ({ r, t, R, AR }) => {
    const s = [];
    if (t.eLan != null) s.push(`Invånarna lånade ${tal0(r.e_nedladdningar)} e-böcker och e-ljudböcker under ${AR}, ${tal0(t.eLan)} per 1 000 invånare. Snittet i landet är ${tal0(R.eLan)}, så kommunen ligger ${lage(t.eLan, R.eLan)} riket.${t.eLan > 3 * R.eLan ? " Så höga tal beror ofta på att kommunen räknat nedladdningar eller sökningar på ett annat sätt än andra, så jämför med försiktighet." : ""}${t.emedia != null && t.media != null ? ` Biblioteket lade ${tal1(t.emedia)} kronor per invånare på e-medier och ${tal1(t.media)} kronor på fysiska medier.` : ""} <a href="/guider/e-bocker-och-ljudbocker/">Låna e-böcker och ljudböcker</a>.`);
    if (t.fjarr != null) s.push(`Fjärrinlånen – böcker som biblioteket beställt från andra bibliotek åt sina låntagare – var ${tal0(r.fjarrinlan)}, eller ${tal1(t.fjarr)} per 1 000 invånare (riket ${tal1(R.fjarr)}). <a href="/guider/fjarrlan/">Om fjärrlån</a>.`);
    return s;
  },
  pengar: ({ r, t, R, p }) => {
    const s = [];
    if (t.kostnad != null) s.push(`Driften kostade ${miljoner(r.driftskostnad)} miljoner kronor, ${tal0(t.kostnad)} kronor per invånare – ${lage(t.kostnad, R.kostnad)} rikets ${tal0(R.kostnad)} kronor${p.kostnad ? ` och ${platsText(p.kostnad)}` : ""}.`);
    if (t.arsverken != null) s.push(`Personalen motsvarade ${tal1(r.arsverken)} årsverken, ${tal1(t.arsverken)} per 10 000 invånare.`);
    if (r.aktiviteter) {
      const delar = [r.sagostunder && `${tal0(r.sagostunder)} sagostunder`, r.forfattarbesok && `${tal0(r.forfattarbesok)} författarbesök`, r.datakurser && `${tal0(r.datakurser)} tillfällen med it-hjälp`].filter(Boolean);
      s.push(`Programmet bestod av ${tal0(r.aktiviteter)} tillfällen${r.aktiviteter_barn ? `, ${tal0((100 * r.aktiviteter_barn) / r.aktiviteter)} procent för barn och unga` : ""}${delar.length ? `, bland annat ${lista(delar)}` : ""}.`);
    }
    return s;
  },
  tabellNot: ({ AR }) => `Siffrorna gäller ${AR} och kommer från Kungliga bibliotekets officiella biblioteksstatistik. Länet och riket är summor delade med invånarna i de kommuner som redovisat uppgiften.`,
  faq: ({ k, r, t, R, AR }) => [
    t.besok != null && { fraga: `Hur många besöker biblioteken i ${k.namn}?`, svar: `${tal0(r.besok)} besök under ${AR}, enligt KB. Det är ${tal1(t.besok)} per invånare; snittet i Sverige är ${tal1(R.besok)}.` },
    t.timmar != null && { fraga: `Har biblioteket i ${k.namn} meröppet?`, svar: t.meroppet > 0 ? `Ja. Kommunen redovisade ${tal0(t.meroppet)} timmar meröppet i veckan till KB för ${AR}. Då kommer du in med lånekort och pinkod när personalen inte är där.` : `Nej, inte enligt kommunens svar till KB för ${AR}.` },
  ].filter(Boolean),
};

export const ROST = {
  kb: KB_TEXT,
  enhetTitel: ({ titelNamn: n, plats, harOrt, vs }) => [
    `${n}${harOrt ? "" : `, ${plats}`}: ${vs ? "öppettider veckan" : "adress"}`,
    `${n}: ${vs ? "öppettider" : "adress"}`,
  ],
  enhetSvar: ({ e, adress, plats, kommun }) =>
    `${e.namn} är ett av folkbiblioteken i ${kommun.namn}${kommun.enheter.length > 1 ? ` (${kommun.enheter.length} totalt)` : ""} och finns på ${adress || plats}.`,
  enhetBesk: ({ kommun }) => ["Veckans öppettider och kontaktuppgifter.", `Alla bibliotek i ${kommun.namn}.`, "Från KB:s biblioteksdatabas."],
  kommunTitel: ({ k, n }) => [`Bibliotek i ${k.namn}: ${n} st och deras öppettider`, `Bibliotek i ${k.namn}: ${n} st`],
  kommunSvar: ({ k, n, orter }) => `${k.namn} kommun driver ${n === 1 ? "ett folkbibliotek" : `${n} folkbibliotek`}${orter.length > 1 ? ` på ${orter.length} orter` : ""}.`,
  kommunBesk: ({ k }) => ["Huvudbibliotek och filialer med öppettider.", `Så tätt ligger biblioteken i ${k.namn} jämfört med landet.`, "Källa: KB:s biblioteksdatabas."],
  lanTitel: ({ l }) => [`Folkbibliotek i ${l.namn}: alla ${l.antal}`, `Bibliotek i ${l.kortnamn}`],
  lanSvar: ({ l, storst }) => `Länets ${l.kommuner.length} kommuner har tillsammans ${l.antal} folkbibliotek. Störst nät har ${storst[0].namn} med ${storst[0].enheter.length}.`,
  lanBesk: () => ["Antal bibliotek och invånare per bibliotek i varje kommun.", "Vilken kommun har tätast biblioteksnät?", "Källa: Kungliga biblioteket."],
  rubrik: {
    tider: () => "Öppet den här veckan",
    kontakt: (e) => `Hitta till ${e.namn}`,
    fler: (k) => `Övriga bibliotek i ${k.namn}`,
    alla: (k) => `Folkbiblioteken i ${k.namn}`,
    ort: (ort) => `${ort}`,
    tidtabell: () => "Öppettider sida vid sida",
    tathet: (k) => `${k.namn} jämfört med landet`,
    utanfor: () => "Bibliotek i grannkommunerna",
    grannar: (k) => `Bibliotek runt ${k.namn}`,
    lanTathet: () => "Täthet",
    nara: () => "Kortast väg till ett annat bibliotek",
  },
  ordning: {
    enhet: ["tider", "slot", "kontakt", "nara", "fler"],
    kommun: ["lista", "tathet", "tidtabell", "slot"],
    lan: ["tathet", "tabell"],
  },
  tathet: ({ t, k }) => `Ett bibliotek per ${talText(t.per)} invånare gör ${k.namn} till nummer ${t.plats} av ${t.antal} kommuner. För hela Sverige är talet ${talText(t.perRiket)}.`,
  utanforIntro: () => "Lånekortet gäller ofta i hela regionen. De här biblioteken ligger närmast utanför kommungränsen.",
  lanTathet: ({ l, perLan, perRiket, tatast, glesast, talText: tt }) => `Ett folkbibliotek per ${tt(perLan)} invånare i ${l.namn}, jämfört med ${tt(perRiket)} i riket.${tatast && glesast ? ` ${tatast.k.namn} har tätast nät och ${glesast.k.namn} glesast.` : ""}`,
  faq: {
    enhet: ({ e, vs, kommun, sondag, nara }) => [
      vs && { fraga: `När är ${e.namn} öppet?`, svar: `Biblioteket har öppet ${vs}.` },
      sondag && { fraga: `Kan jag låna böcker på ${e.namn} en söndag?`, svar: sondag.length ? `Ja, biblioteket håller öppet ${sonText(e)} på söndagar.` : `Nej, söndagar är biblioteket stängt.${nara.find((x) => tolkSon(x.enhet)) ? ` ${nara.find((x) => tolkSon(x.enhet)).enhet.namn} har söndagsöppet.` : ""}` },
      nara[0] && { fraga: `Hur långt är det till närmaste andra bibliotek?`, svar: `${nara[0].enhet.namn}${nara[0].enhet.kommun && nara[0].enhet.kommun !== e.kommun ? ` i ${nara[0].enhet.kommun}` : ""} ligger ${km2(nara[0].km)} från ${e.namn}.` },
      e.gatuadress && { fraga: `Vilken adress har ${e.namn}?`, svar: `${e.gatuadress}${e.ort ? `, ${e.ort}` : ""}.` },
      kommun.enheter.length > 1 && { fraga: `Vilka andra bibliotek finns i ${kommun.namn}?`, svar: kommun.enheter.filter((x) => x !== e).slice(0, 6).map((x) => x.namn).join(", ") + "." },
    ],
    kommun: ({ k, n, orter }) => [
      { fraga: `Hur många bibliotek har ${k.namn}?`, svar: `${n === 1 ? "Ett" : n} folkbibliotek${orter.length > 1 ? ` på ${orter.length} orter` : ""}.` },
    ],
  },
  lage: ({ e, iKommunen, kommun, perInv }) => `${e.namn} är ${iKommunen === 1 ? "kommunens enda bibliotek" : `ett av ${iKommunen} bibliotek i ${kommun.namn}`}${perInv ? `, som har ett bibliotek per ${tt2(perInv)} invånare` : ""}.`,
};
