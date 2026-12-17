// vårdcentralen.nu:s egen röst för katalogmallarna (se packages/core/src/rost.js).
// Vinkel: var du får vård i din kommun – vårdcentralen, dess huvudman och var närmaste alternativ finns.

import { talText, kmText, veckoSammanfattning, kmText as km2, talText as tt2 } from "@natverk/core/katalog.js";
import { arTest, noter, telefoner, avgift, listningsUrl, listningsKo, TEST_KOMMUNER } from "./lib/vag1.js";
import { kommunSvarVag1, kommunTitelVag1, kommunBeskVag1 } from "./lib/vag1-kommun.js";
// Sidor utanför seo-test.json får text byggd av det som sticker ut för just dem (lib/unik.js, 2026-12-08).
import * as U from "./lib/unik.js";

import { valj } from "./lib/rubrik.js";
import VISN from "./data/visningar.json";
import GULD from "./data/guldgruvor.json";
// Granskare 2 (2026-12-10): oskyddade mottagningssidor som får visningar på frågor om drop-in och har drop-in enligt
// 1177 får titeln "[Namn] – drop-in och öppettider" (Gilleberget har den redan). Bara när titeln ryms (60 tecken)
// med orten kvar, så att inget sökord med visningar faller bort.
const dropinTitel = (e, n, harOrt, plats) => (VISN.fragor.dropin[e.href] ?? 0) >= 2 && e.extra?.dropin === true ? `${n}${harOrt ? "" : `, ${plats}`} – drop-in och öppettider` : null;

// Rubriker på sidor utanför testet och de skyddade sidorna (2026-12-10): med sidans eget namn och uppgifter, i flera
// formuleringar, eftersom "Hitta dit och kontakta mottagningen" m.fl. stod ordagrant på 65–80 % av sidorna.
const nyE = (e) => ny(e) && !arTest(e);
// Kontakt- och närhetsrubrikerna saknar sökord och varieras även på skyddade sidor och kontrollsidor.
const ejTest = (e) => !arTest(e);
const nyK = (k) => ny(k) && !TEST_KOMMUNER.has(k.slug);
const plats = (e) => e.ort ?? e.kommun;
const ksn = (e) => kortNamn(e);
const ny = (x) => !U.last(x);
const sonText = (e) => veckoSammanfattning({ sun: e.oppettider.sun }).replace(/^sön /, "");

// Våg 1 (seo-test.json): svaret först, 50–80 ord, i den ordning som sidans sökfrågor efterfrågar.
const kortNamn = (e) => e.namn.replace(/,.*$/, "");
function svarVag1(e, adress, vs) {
  const N = noter(e) ?? {};
  const x = e.extra ?? {};
  const t = telefoner(e).find((p) => p.titel === "Telefonnummer") ?? telefoner(e)[0];
  const dv = x.dropin_tider ? veckoSammanfattning(x.dropin_tider) : null;
  const del = {
    // Ombyggnaden 2026-12-17: tre formuleringar var (samma mening stod på 20–32 testsidor).
    tider: vs ? (U.last(e) || U.TOPP_SKYDDAD.has(e.href) ? (x) => x[0] : (x) => valj(`${e.href}#st`, x))([`Mottagningen på ${adress} har öppet ${vs}.`, `Öppet ${vs} på ${adress}.`, `${kortNamn(e)} på ${adress} tar emot ${vs}.`]) : `Mottagningen ligger på ${adress}.`,
    telefon: t ? (U.last(e) || U.TOPP_SKYDDAD.has(e.href) ? (x) => x[0] : (x) => valj(`${e.href}#sf`, x))([`Telefonnumret är ${t.nummer}${t.tider ? ` och telefonen är öppen ${t.tider}` : ""}.`, `Ring ${t.nummer}${t.tider ? `, ${t.tider}` : ""}.`, `Telefon: ${t.nummer}${t.tider ? ` (svarar ${t.tider})` : ""}.`]) : null,
    dropin: N.dropin ? N.dropin.split(/(?<=\.)\s/)[0]
      : x.dropin === true ? `Drop-in finns${dv ? ` ${dv}` : ""}.`
      : x.dropin === false && x.dropin_endast_provtagning ? `Drop-in finns bara för provtagning${x.dropin_prov ? `: ${x.dropin_prov}` : dv ? `, ${dv}` : ""}.`
      // Rättat 2026-12-08 (granskning): tider utan angiven inriktning och blodtryckskontroll visas som de står på 1177.
      : x.dropin_okand ? `1177 visar drop-in-tider utan angiven inriktning: ${x.dropin_okand}.`
      : x.dropin_blodtryck ? `Drop-in finns bara för blodtryckskontroll, ${x.dropin_blodtryck}.`
      : x.dropin === false ? "Det finns ingen drop-in, så du behöver boka tid."
      : "1177 anger inga drop-in-tider, så ring eller boka i e-tjänsterna.",
  };
  const A = avgift(e.lan);
  const drift = x.huvudman === "privat" ? `${kortNamn(e)} drivs privat${e.kedja && !/^Region|regionen$/i.test(e.kedja) ? ` av ${e.kedja}` : ""} på uppdrag av regionen` : `${kortNamn(e)} drivs av ${e.kedja ?? "regionen"}`;
  const pris = A ? `, och ett läkarbesök kostar ${A.lakare} kronor` : "";
  // Granskning omgång 2 (2026-12-11): oskyddade testsidor får också en första mening med namnet och det som sticker
  // ut (lib/unik.js, högst 3 % av sidorna per meningstyp). Den del som första meningen redan säger stryks.
  const F = U.forstaMening(e);
  const bort = { tider: "tider", telefon: "telefon", dropin: "dropin", dropinNej: "dropin" }[F?.typ];
  const driftTyp = ["regionDrift", "privatDrift", "kedja", "kedjaEnda", "endaRegion", "endaPrivat"].includes(F?.typ);
  const slut = driftTyp ? (A ? `Ett läkarbesök kostar ${A.lakare} kronor.` : null) : `${drift}${pris}.`;
  const svar = [F?.m, ...(N.fokus ?? ["tider", "telefon", "dropin"]).filter((k) => k !== bort).map((k) => del[k]), slut].filter(Boolean).join(" ");
  // Under 50 ord: lägg till hur man listar sig, enligt mottagningens kontaktkort på 1177.
  const lista = listningsUrl(e) ? `Du listar dig här via 1177${listningsKo(e) ? ", men mottagningen har kö för listning" : ""}.` : null;
  return lista && svar.split(/\s+/).length < 50 ? `${svar} ${lista}` : svar;
}

export const ROST = {
  enhetTitel: ({ e, titelNamn: n, plats, harOrt, vs }) => [
    arTest(e) && noter(e)?.titel,
    ny(e) && !arTest(e) && dropinTitel(e, n, harOrt, plats),
    ...(ny(e) && !arTest(e) ? U.enhetTitlar({ e, titelNamn: n, plats, harOrt, vs }) : []),
    `${n}${harOrt ? "" : `, ${plats}`} | ${vs ? "öppet idag, adress, telefon" : "adress och telefon"}`,
    `${n}${harOrt ? "" : `, ${plats}`} | ${vs ? "öppet idag" : "kontakt"}`,
  ],
  enhetSvar: ({ e, adress, plats, vs, kommun }) => arTest(e) ? svarVag1(e, adress || plats, vs) : ny(e) ? U.enhetSvar(e, kommun, adress || plats) :
    `${e.namn} tar emot patienter på ${adress || plats}.${e.kedja && e.kedja !== e.namn ? ` Huvudman eller vårdgivare: ${e.kedja}.` : ""}${vs ? ` Mottagningen har öppet ${vs}.` : ""}`,
  enhetBesk: ({ nara, vs, e }) => !arTest(e) && ny(e) ? U.enhetBesk({ e, vs }) : arTest(e)
    ? [telefoner(e)[0] && `Telefon ${telefoner(e)[0].nummer}${telefoner(e)[0].tider ? ` (${telefoner(e)[0].tider})` : ""}.`, "Drop-in, lista dig, avgift och jour när det är stängt."]
    : [vs && "Se om mottagningen har öppet just nu.", e.kedja && `Vårdgivare: ${e.kedja}.`, nara.length && "Närmaste andra vårdcentral med avstånd.", "Vid akut sjukdom: 112."],
  // Skribenten 2026-12-11: oskyddade guldgruvor får titeln med kartans primära sökord först (data/guldgruvor.json).
  kommunTitel: ({ k, n }) => [ny(k) && GULD[k.slug]?.titel?.replace("{n}", n), TEST_KOMMUNER.has(k.slug) && kommunTitelVag1(k, n), `Vårdcentraler i ${k.namn} | ${n} st, öppet idag`, `Vårdcentraler i ${k.namn} | ${n} st`],
  kommunSvar: ({ k, n, kedjor }) => TEST_KOMMUNER.has(k.slug) ? kommunSvarVag1(k) : ny(k) ? U.kommunSvar(k) :
    `${n === 1 ? `${k.namn} har en vårdcentral` : `Invånarna i ${k.namn} kan välja mellan ${n} vårdcentraler`}.${kedjor.length > 1 ? ` De drivs av ${kedjor.length} olika vårdgivare, oftast ${kedjor[0][0]}.` : ""}`,
  kommunBesk: ({ k }) => TEST_KOMMUNER.has(k.slug) ? kommunBeskVag1(k) : ny(k) ? U.kommunBesk(k) : ["Öppettider, vårdgivare och närmaste alternativ i grannkommunerna.", "Du får lista dig var du vill.", "Vid akut sjukdom: ring 112."],
  lanTitel: ({ l }) => [`Vårdcentraler i ${l.namn} | ${l.antal} st`, `Vårdcentraler i ${l.kortnamn}`],
  // Ombyggnaden 2026-12-17: andra meningen var samma på alla 21 länssidor; nu länets egen fördelning.
  // Länssidor med klick (GSC 17 sep–16 dec 2026: Skåne 2, Örebro 1) och skyddade län behåller svaret som förut.
  lanSvar: ({ l, perLan, talText: tt, L }) => (U.last(l) || U.TOPP_SKYDDAD.has(l.href) || ["/lan/skane/", "/lan/orebro/"].includes(l.href)) ? `${l.namn} har ${l.antal} vårdcentraler i ${l.kommuner.length} kommuner${perLan ? `, i snitt en per ${tt(perLan)} invånare` : ""}. Region och privata vårdgivare driver dem sida vid sida.` : `${l.namn} har ${l.antal} vårdcentraler i ${l.kommuner.length} kommuner${perLan ? `, i snitt en per ${tt(perLan)} invånare` : ""}.${L ? ` ${valj(l.href, [`${L.region} drivs av regionen och ${L.privat} av privata vårdgivare.`, `Regionen har ${L.region} av dem och privata vårdgivare ${L.privat}.`, `${L.privat} är privata, ${L.region} regionens egna.`])}` : ""}`,
  lanBesk: () => ["Antal per kommun och invånare per vårdcentral.", "Jämför täckningen mellan kommunerna i länet.", "Regionens och de privata vårdgivarnas mottagningar."],
  rubrik: {
    tider: (e) => (nyE(e) ? valj(e.href, [`Öppettider för ${ksn(e)}`, `${ksn(e)} har öppet`, `När ${ksn(e)} har öppet`, `Veckans tider hos ${ksn(e)}`, `Öppet hos ${ksn(e)} i ${plats(e)}`]) : valj(`${e.href}#rt`, [`När har ${e.namn} öppet?`, `Öppettider, ${ksn(e)}`, `${ksn(e)}: tider`])),
    kontakt: (e) => (ejTest(e) ? valj(e.href, [e.gatuadress && `${ksn(e)}, ${e.gatuadress}`, `Adress till ${ksn(e)}`, `Kontaktuppgifter för ${ksn(e)}`, `Så når du ${ksn(e)}`, e.kedja && `${ksn(e)} drivs av ${e.kedja}`]) : "Hitta dit och kontakta mottagningen"),
    nara: (e) => (ejTest(e) ? valj(e.href, [`Närmaste alternativ till ${ksn(e)}`, e.gatuadress && `Vårdcentraler nära ${e.gatuadress}`, `Andra mottagningar runt ${plats(e)}`, `Om ${ksn(e)} inte passar`]) : "Andra vårdcentraler i närheten"),
    fler: (k) => `Fler mottagningar i ${k.namn}`,
    // Granskning omgång 2: singular när kommunen bara har en vårdcentral (skyddade sidor som förut).
    alla: (k) => (ny(k) && !U.TOPP_SKYDDAD.has(k.href) && k.enheter.length === 1 ? `Vårdcentralen i ${k.namn}` : `Alla vårdcentraler i ${k.namn}`),
    ort: (ort) => `Vårdcentraler i ${ort}`,
    tidtabell: (k) => (nyK(k) ? valj(k.href, [`Mottagningstider i ${k.namn}`, `Öppettiderna i ${k.namn}`, `Tider per mottagning i ${k.namn}`, `${k.namn}: vardag och helg`]) : `Mottagningstider i ${k.namn}`),
    tathet: (k) => (nyK(k) ? valj(k.href, [`Invånare per vårdcentral i ${k.namn}`, `Invånare per mottagning i ${k.namn}`, `${k.namn} mot riket`]) : "Invånare per vårdcentral"),
    utanfor: (k) => (nyK(k) ? valj(k.href, [`Närmast utanför ${k.namn}`, `Vårdcentraler strax utanför ${k.namn}`, `Över kommungränsen från ${k.namn}`]) : "Närmaste vårdcentraler i grannkommunerna"),
    grannar: (k) => (nyK(k) ? valj(k.href, [`Kommuner som gränsar till ${k.namn}`, `Grannkommunerna till ${k.namn}`, `Runt ${k.namn}`]) : "Grannkommuner"),
    lanTathet: (l) => `Vårdcentraler per invånare ${l.kortnamn === "Gotland" ? "på" : "i"} ${l.kortnamn}`,
    lanStorst: () => "Flest vårdcentraler",
  },
  ordning: {
    // Ombyggnaden 2026-12-17: sidtyperna har olika uppbyggnad. Mottagningssidan börjar med faktarutan (profil) och har
    // tiderna efter den; kommunsidan har egen tabell, löptext, jämförelse och bild i rubrikytan (pages/[kommun]) och
    // kärnmallens lista och tidtabell är borttagna.
    enhet: ["kontakt", "tider", "helg", "slot", "nara"],
    kommun: ["slot", "tathet", "grannar"],
    lan: ["tabell", "tathet", "storst"],
  },
  // Mallmeningen om telefontider (på 1 568 sidor) är borttagen 2026-12-02; testsidorna visar i stället
  // mottagningens verkliga telefontider från 1177.
  tidNot: null,
  lage: ({ nara }) => nara[0] ? `Närmaste andra vårdcentral är ${nara[0].enhet.namn}, ${kmText(nara[0].km)} bort.` : null,
  tathet: ({ t, k }) => `På varje vårdcentral i ${k.namn} går det ${talText(t.per)} invånare. Riksgenomsnittet är ${talText(t.perRiket)}${t.perLan ? `, och i ${t.lan.namn} ${talText(t.perLan)}` : ""}. Bland ${t.antal} kommuner är ${k.namn} nummer ${t.plats} räknat per invånare.`,
  utanforIntro: () => null,
  lanTathet: ({ l, perLan, perRiket, tatast, glesast, talText: tt }) => `I ${l.namn} delar ${tt(perLan)} invånare på varje vårdcentral, mot ${tt(perRiket)} i hela landet.${tatast && glesast ? ` Bäst täckning har ${tatast.k.namn} (${tt(tatast.per)} per vårdcentral), sämst ${glesast.k.namn} (${tt(glesast.per)}).` : ""}`,
  fel: { text: "Fel uppgift?", lank: "Meddela oss" },
  faq: {
    // Enhetssidornas frågelista upprepade bara adress, tider, telefon och närmaste alternativ som redan står
    // i faktarutan, med samma fråga på upp till 682 sidor (kvalitetsspärren 2026-12-02). Borttagen; svaren
    // står kvar i sidans brödtext.
    enhet: () => [],
    kommun: ({ k, lordag }) => [
      lordag.length > 0 && { fraga: valj(`${k.href}#fl`, [`Vilka vårdcentraler i ${k.namn} har lördagsöppet?`, `Har någon vårdcentral i ${k.namn} öppet på lördag?`, `Lördagsöppet i ${k.namn}?`, `Var i ${k.namn} har vårdcentralen öppet på lördagar?`]), svar: lordag.map((x) => x.namn).join(", ") + "." },
    ],
  },
  lage: ({ e, iKommunen, kommun, nara, perInv }) => iKommunen === 1 ? `${e.namn} är den enda vårdcentralen i ${kommun.namn}.${nara[0] ? ` Närmaste alternativ är ${nara[0].enhet.namn}, ${km2(nara[0].km)} bort.` : ""}` : `${kommun.namn} har ${iKommunen} vårdcentraler${perInv ? ` på ${tt2(kommun.folk)} invånare, i snitt ${tt2(perInv)} per mottagning` : ""}.${nara[0] ? ` Närmaste andra vårdcentral är ${nara[0].enhet.namn}, ${km2(nara[0].km)} bort.` : ""}`,
};
