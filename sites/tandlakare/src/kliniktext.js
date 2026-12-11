// Kliniktexterna: en egen inledning och ett eget analysavsnitt för varje klinik med egen sida, skrivna för hand
// utifrån det som sticker ut i klinikens prislista. Varje siffra räknas vid bygget ur samma data som tabellerna
// (klinikens prislista, TLV:s referenspriser, Folktandvårdens lista och TLV:s kommunpriser), så texten och
// tabellerna visar alltid samma tal. Kliniker utan skriven text visar bara tabellerna.
import { ref, kr, kommunPris, REF_NASTA } from "./priser.js";
import { betala } from "./rakna.js";
import { KLINIKER, oppetKort } from "./kliniker.js";
import { ftvPris } from "./regioner.js";

const P = (a, b) => Math.round((a / b - 1) * 100);
const median = (v) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/** Allt som kliniktexten får använda. */
export function klinikUnderlag(k) {
  const rader = Object.entries(k.priser ?? {}).filter(([nr, p]) => ref(nr)?.allman && !p.benamning)
    .map(([nr, p]) => ({ nr, pris: p.pris, ref: ref(nr).allman, nasta: ref(nr).nasta, procent: P(p.pris, ref(nr).allman), hamtad: p.hamtad }));
  const pris = (nr) => k.priser?.[nr]?.pris ?? null;
  const grupp = (fran, till) => rader.filter((x) => +x.nr >= fran && +x.nr <= till);
  const motFtv = rader.filter((x) => ftvPris(k.lan, x.nr)).map((x) => ({ ...x, ftv: ftvPris(k.lan, x.nr) }));
  const kp = kommunPris(k.kommun);
  // Egenkostnad för en 40-åring som periodens första behandling, till klinikens pris, referenspriset eller Folktandvårdens.
  const egen = (koder, kalla = "klinik") => betala({ koder, alder: 40, ste: "ingen",
    pris: Object.fromEntries(koder.map((nr) => [nr, kalla === "ref" ? ref(nr).allman : kalla === "ftv" ? ftvPris(k.lan, nr) : pris(nr)])) });
  const summa = (koder, kalla = "klinik") => koder.reduce((s, nr) => s + (kalla === "ref" ? ref(nr).allman : kalla === "ftv" ? ftvPris(k.lan, nr) : pris(nr)), 0);
  return {
    k, rader, pris, grupp, motFtv, egen, summa, ref: (nr) => ref(nr),
    antal: rader.length,
    over: rader.filter((x) => x.procent > 0), under: rader.filter((x) => x.procent < 0), lika: rader.filter((x) => x.pris === x.ref),
    medianProcent: rader.length ? median(rader.map((x) => x.procent)) : null,
    ftv: (nr) => ftvPris(k.lan, nr), kommun: (nr) => kp?.atgarder?.[nr] ?? null,
    hojs: rader.filter((x) => x.nasta && x.nasta > x.ref).length, sanks: rader.filter((x) => x.nasta && x.nasta < x.ref).length,
    oppet: oppetKort(k.oppettider),
    hamtad: rader.map((x) => x.hamtad).sort().at(-1),
  };
}

const IMPLANTAT = ["420", "421", "858", "850"];

const TEXT = {
  "smile-of-sweden": (f) => {
    const alla = f.lika.length === f.antal;
    const andra = KLINIKER.filter((x) => x !== f.k && x.priser && x.prisTyp !== "ftv" && Object.keys(x.priser).length >= 20
      && Object.entries(x.priser).every(([nr, p]) => p.pris === ref(nr)?.allman));
    const billigare = f.motFtv.filter((x) => x.pris < x.ftv), dyrare = f.motFtv.filter((x) => x.pris > x.ftv);
    const storst = [...billigare].sort((a, b) => (b.ftv - b.pris) - (a.ftv - a.pris))[0];
    const par = ["503", "800"];
    return {
      inledning: alla
        ? `Smile of Sweden i Malmö tar exakt TLV:s referenspris för samtliga ${f.antal} åtgärder i sin prislista${andra.length ? "" : ", och ingen annan klinik i vår sammanställning med minst 20 publicerade priser gör det"}. Basundersökningen kostar därför ${kr(f.pris("101"))}, en fyllning med två ytor ${kr(f.pris("705"))} och en krona ${kr(f.pris("800"))}.`
        : `Smile of Sweden i Malmö tar TLV:s referenspris för ${f.lika.length} av de ${f.antal} åtgärderna i sin prislista.`,
      rubrik: "Referenspriset rakt igenom – vad det betyder för dig",
      stycken: [
        `Referenspriset är det pris som Försäkringskassan räknar ersättningen på. När kliniken tar exakt det priset finns ingen mellanskillnad som du betalar vid sidan av högkostnadsskyddet; hela beloppet räknas in. En 40-åring som behöver rotfyllning (503) och krona (800) som periodens första behandling betalar ${kr(f.egen(par))} här. Hos Folktandvården Skåne kostar samma två åtgärder ${kr(f.summa(par, "ftv"))} i stället för ${kr(f.summa(par))}, och egenkostnaden blir ${kr(f.egen(par, "ftv"))}.`,
        `Av de ${f.motFtv.length} åtgärder som både kliniken och Folktandvården Skåne publicerar är Smile of Sweden billigare på ${billigare.length}${dyrare.length ? ` och dyrare på ${dyrare.length}` : " och aldrig dyrare"}. Störst skillnad gäller ${({ "402": "en tanduttagning där tanden måste delas eller friläggas (402)", "801": "kronor när flera görs i samma käke (801)" })[storst.nr] ?? `åtgärd ${storst.nr}`}: ${kr(storst.pris)} mot ${kr(storst.ftv)}. En akut undersökning hos tandläkare kostar ${kr(f.pris("103"))} mot Folktandvårdens ${kr(f.ftv("103"))}, och att dra ut en tand ${kr(f.pris("401"))} mot ${kr(f.ftv("401"))}.`,
        `Listan är ovanligt bred: ${f.grupp(800, 899).length} åtgärder inom protetik, ${f.grupp(400, 499).length} inom kirurgi och implantat och ${f.grupp(900, 999).length} inom tandreglering och utbyte. En implantatstödd bro i överkäken på fyra implantat (861) kostar ${kr(f.pris("861"))}, och tandreglering i båda käkarna med högst ett års aktiv behandling (905) ${kr(f.pris("905"))}. Ett ensamt implantat med operation, distans och krona kostar ${kr(f.summa(IMPLANTAT))}, och en 40-åring betalar ${kr(f.egen(IMPLANTAT))} av det.`,
        `Från ${REF_NASTA} får ${f.hojs} av klinikens ${f.antal} åtgärder ett högre referenspris och ${f.sanks} ett lägre; basundersökningen går till ${kr(f.ref("101").nasta)} och kronan till ${kr(f.ref("800").nasta)}. Prislistan som vi läste ${f.hamtad} visar 2026 års nivåer. Enligt registret har kliniken öppet ${[].concat(f.oppet).join(", ").toLowerCase()} och är stängd på helger.`,
      ],
    };
  },
  "lillhagens-tandklinik": (f) => {
    const rot = f.grupp(501, 504), p = rot.map((x) => -x.procent), km = f.kommun("503");
    const R423 = f.ref("423"), R448 = f.ref("448");
    return {
      inledning: `Lillhagens Tandklinik i Hisings Backa, Göteborg, tar enligt sin prislista mindre än TLV:s referenspris för 2026 för rotfyllningar: en rotfyllning med tre kanaler kostar ${kr(f.pris("503"))} mot referenspriset ${kr(R503(f))}. Vi har läst in ${f.antal} av listans åtgärder ${f.hamtad}; listan är inte daterad och kan vara äldre än 2026.`,
      rubrik: "Rotfyllning under referenspriset, implantat över",
      stycken: [
        `Alla fyra rotfyllningarna (501–504) ligger ${Math.min(...p)}–${Math.max(...p)} procent under referenspriset och under Folktandvården Västra Götalands pris, som för tre kanaler är ${kr(f.ftv("503"))}. Bland mottagningarna i Göteborg var medianpriset för samma åtgärd ${kr(km.median)} i december 2024 (TLV). En 40-åring betalar ${kr(f.egen(["503"]))} för rotfyllningen här som periodens första behandling, mot ${kr(f.egen(["503"], "ftv"))} hos Folktandvården. Tilläggen runt rotbehandlingen – akut trepanation (521), komplicerad kanallokalisering (522) och stiftborttagning (523) – ligger däremot ${f.pris("521") > R521(f) ? `${P(f.pris("521"), R521(f))}–${P(f.pris("523"), f.ref("523").allman)} procent över` : "nära"} referenspriset.`,
        `Implantatkirurgin är dyrare. Operationen för två eller tre implantat (423) kostar ${kr(f.pris("423"))}, ${P(f.pris("423"), R423.allman)} procent över referenspriset ${kr(R423.allman)}, och ett fritt bindvävstransplantat som tillägg vid lambåoperation (448) ${kr(f.pris("448"))} mot ${kr(R448.allman)}. Själva implantatet (420) kostar ${kr(f.pris("420"))}, ${P(f.pris("420"), f.ref("420").allman)} procent över. Det som ligger över referenspriset ingår inte i högkostnadsskyddet.`,
        `Bland de inlästa åtgärderna finns ${f.grupp(100, 199).length} undersöknings- och röntgenåtgärder, bland dem den omfattande undersökningen (107) för ${kr(f.pris("107"))}, ${P(f.pris("107"), f.ref("107").allman)} procent över referenspriset, och en bettskena i hård akrylat för överkäken (601) för ${kr(f.pris("601"))}. En fyllning av en yta på en framtand (701) kostar ${kr(f.pris("701"))}. Fler åtgärder, till exempel basundersökningen, finns på klinikens egen lista, som vi inte har kunnat läsa in fullständigt – kontrollera priset där. Enligt registret har kliniken öppet ${[].concat(f.oppet).join(", ").toLowerCase()} och är stängd på helger.`,
      ],
    };
  },
  "swedish-dental-group-norrmalm": (f) => {
    const fy = f.grupp(701, 707), fp = fy.map((x) => x.procent);
    const under = f.under.sort((a, b) => a.procent - b.procent);
    const topp = [...f.rader].sort((a, b) => b.procent - a.procent).slice(0, 3);
    const dyrare = f.motFtv.filter((x) => x.pris > x.ftv), billigare = f.motFtv.filter((x) => x.pris < x.ftv);
    const NAMN = { "865": "en implantatstödd bro i underkäken (865)", "426": "kirurgisk friläggning av fyra eller fler implantat (426)", "421": "operationen för ett implantat (421)", "410": "ytterligare tanduttagning samma dag (410)", "852": "ytterligare implantatkronor i samma käke (852)", "895": "åtgärd 895", "863": "åtgärd 863" };
    const km = f.kommun("705");
    return {
      inledning: `Swedish Dental Group, Norrmalm, i Stockholm publicerar ${f.antal} priser, och ${f.over.length} av dem ligger över TLV:s referenspris – i median ${f.medianProcent} procent över. Basundersökningen kostar ${kr(f.pris("101"))}, ${P(f.pris("101"), f.ref("101").allman)} procent över referenspriset, medan ett implantat i en tandlucka kostar ${P(f.summa(IMPLANTAT), f.summa(IMPLANTAT, "ref"))} procent mer än referenspriset.`,
      rubrik: "Swedish Dental Group: vad påslaget kostar patienten",
      stycken: [
        `Kliniken får sätta sitt eget pris, men Försäkringskassan räknar ersättningen på referenspriset, och allt över det betalar du själv utan hjälp av högkostnadsskyddet. Ett implantat i en tandlucka – implantat (420), operation (421), distans (858) och implantatstödd krona (850) – kostar här ${kr(f.summa(IMPLANTAT))} mot referenspriset ${kr(f.summa(IMPLANTAT, "ref"))}. Som periodens första behandling betalar en 40-åring ${kr(f.egen(IMPLANTAT))}; till referenspriset hade det blivit ${kr(f.egen(IMPLANTAT, "ref"))}.`,
        `Störst påslag i listan har ${topp.slice(0, -1).map((x) => `${NAMN[x.nr] ?? `åtgärd ${x.nr}`} (${x.procent} procent)`).join(", ")} och ${NAMN[topp.at(-1).nr] ?? `åtgärd ${topp.at(-1).nr}`} (${topp.at(-1).procent} procent). En implantatstödd bro i överkäken på fyra implantat (861) kostar ${kr(f.pris("861"))} mot referenspriset ${kr(f.ref("861").allman)}. Helproteserna är ett annat exempel: i överkäken (828) kostar den ${kr(f.pris("828"))} och i underkäken (827) ${kr(f.pris("827"))}, trots att referenspriset är detsamma för båda, ${kr(f.ref("828").allman)}.`,
        `Fyllningarna ligger ${Math.min(...fp)}–${Math.max(...fp)} procent över referenspriset. En fyllning med två ytor på en kindtand (705) kostar ${kr(f.pris("705"))}, att jämföra med ${kr(f.ftv("705"))} hos Folktandvården i Stockholm och medianpriset ${kr(km.median)} bland mottagningarna i Stockholms kommun i december 2024 (TLV). En 40-åring betalar ${kr(f.egen(["705"]))} för fyllningen här och ${kr(f.egen(["705"], "ftv"))} hos Folktandvården.`,
        `De vanligaste besöken visar samma mönster i mindre skala. Basundersökning (101) och förebyggande tandstensborttagning (207) kostar tillsammans ${kr(f.summa(["101", "207"]))} här och ${kr(f.summa(["101", "207"], "ftv"))} hos Folktandvården Stockholm, och en akut undersökning (103) ${kr(f.pris("103"))} mot Folktandvårdens ${kr(f.ftv("103"))}. En rotfyllning med tre kanaler (503) kostar ${kr(f.pris("503"))}, medan medianen bland mottagningarna i Stockholms kommun var ${kr(f.kommun("503").median)}. Kronan (800) kostar ${kr(f.pris("800"))}, och lika mycket tar kliniken för varje ytterligare krona i samma käke (801), trots att referenspriset där är ${kr(f.ref("801").allman)} – ${P(f.pris("801"), f.ref("801").allman)} procent över.`,
        `Även kirurgi och bettskenor ligger över Folktandvården Stockholm. Att dra ut en tand (401) kostar ${kr(f.pris("401"))} mot ${kr(f.ftv("401"))}, en kirurgisk tandborttagning (404) ${kr(f.pris("404"))} mot ${kr(f.ftv("404"))} och en bettskena för överkäken (601) ${kr(f.pris("601"))} mot ${kr(f.ftv("601"))}. Mellanskillnaden mot referenspriset är ${kr(f.pris("401") - f.ref("401").allman)} för uttagningen och ${kr(f.pris("601") - f.ref("601").allman)} för skenan, belopp som patienten står för själv även när högkostnadsskyddet har nått 85 procent.`,
        `${under.length ? `${under.length === 1 ? "En åtgärd" : `${under.length} åtgärder`} kostar mindre än referenspriset. ` : ""}Basundersökningen med fullständig parodontal undersökning hos tandhygienist (112) kostar ${kr(f.pris("112"))} mot ${kr(f.ref("112").allman)}, och den kompletterande undersökningen hos tandhygienist (114) ${kr(f.pris("114"))} mot ${kr(f.ref("114").allman)}. Jämfört med Folktandvården Stockholm är kliniken dyrare på ${dyrare.length} och billigare på ${billigare.length} av de ${f.motFtv.length} åtgärder som båda publicerar.`,
        `Från ${REF_NASTA} höjs referenspriset för ${f.hojs} av klinikens ${f.antal} åtgärder, bland dem basundersökningen till ${kr(f.ref("101").nasta)}; klinikens pris i listan som vi läste ${f.hamtad} ligger ändå över den nivån. Registret har inga öppettider för kliniken, så kontrollera dem på klinikens webbplats innan du bokar.`,
      ],
    };
  },
};
const R503 = (f) => f.ref("503").allman;
const R521 = (f) => f.ref("521").allman;

/** Kliniktexten för kliniken k, eller null om ingen text är skriven. */
export function klinikText(k) {
  const t = TEXT[k.slug];
  return t ? t(klinikUnderlag(k)) : null;
}
