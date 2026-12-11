// Länstexterna: en egen inledning och ett eget analysavsnitt per län, skrivna för hand utifrån det som sticker ut
// i länets data (se lanunderlag.js och lanfakta.js). Ingen mening står i samma form på två länssidor. Varje siffra
// hämtas ur underlaget vid bygget, så texten följer datan och visar samma tal som tabellerna på sidan.
// inledning: sidans första stycke (börjar med "Tandläkarpriser i …", svaret direkt).
// rubrik + stycken: avsnittet "vad som sticker ut", placerat efter länsfakta. Stycken får innehålla länkar (HTML).
import { kr } from "./priser.js";
import { lanUnderlag } from "./lanunderlag.js";

const I = (x) => String(x).replace(".", ",");
const P = (a, b) => Math.round((a / b - 1) * 100);
const lista = (v) => (v.length < 2 ? v.join("") : `${v.slice(0, -1).join(", ")} och ${v.at(-1)}`);
const antalOrd = (n) => ["noll", "en", "två", "tre", "fyra", "fem", "sex", "sju", "åtta", "nio", "tio", "elva", "tolv"][n] ?? String(n);
const forst = (s) => s[0].toUpperCase() + s.slice(1);
const fattigast = (f) => f.paket[0], rikast = (f) => f.paket.at(-1);
const minstMott = (f, max) => Object.entries(f.perKommun).filter(([, n]) => n <= max).map(([k]) => k);
const lika = (f) => f.overRef.filter((x) => x.procent === 0).length;
const under = (f) => f.overRef.filter((x) => x.procent < 0);
const DAGNAMN = { mon: "måndag", tue: "tisdag", wed: "onsdag", thu: "torsdag", fri: "fredag" };
const DAGORDN = ["mon", "tue", "wed", "thu", "fri"];
/** "måndag–onsdag", "tisdag och torsdag" eller "en vardag". */
const dagar = (d = []) => {
  const i = d.map((x) => DAGORDN.indexOf(x)).sort((a, b) => a - b);
  if (!i.length) return "en vardag";
  if (i.length >= 3 && i.at(-1) - i[0] === i.length - 1) return `${DAGNAMN[DAGORDN[i[0]]]}–${DAGNAMN[DAGORDN[i.at(-1)]]}`;
  return lista(i.map((x) => DAGNAMN[DAGORDN[x]]));
};
// Folktandvårdens åtgärder som texterna namnger när de anger lägsta och högsta påslag.
const ATGNAMN = { "206": "fluorbehandling", "207": "förebyggande tandstensborttagning", "208": "omfattande tandstensborttagning", "801": "en andra krona i samma käke", "111": "hygienistens basundersökning", "521": "akut trepanation" };
/** Åtgärderna med lägst (sida -1) eller högst (1) påslag över referenspriset, med namn. */
const ytterRef = (f, sida) => { const v = f.overRef.map((x) => x.procent); const m = sida < 0 ? Math.min(...v) : Math.max(...v); return lista(f.overRef.filter((x) => x.procent === m).map((x) => ATGNAMN[x.nr] ?? `åtgärd ${x.nr}`)); };
/** "är billigast i Sverige" eller "delar landets lägsta med X" för kommunens medianpris. */
const lagstI = (f, nr, namn) => { const a = f.likaI(nr, namn); return f.platsI(nr, namn) === 1 ? (a.length ? `delar landets lägsta med ${a.length <= 2 ? lista(a) : `${a.length} andra kommuner`}` : "är billigast i Sverige") : `har plats ${f.platsI(nr, namn)} i landet`; };
/** Plats i landets prisindex, med "delad" när en annan kommun har exakt samma index. */
const pI = (f, namn) => { const a = f.likaIndex(namn); return `${f.platsIndex(namn)}${a.length ? ` (delad med ${lista(a)})` : ""}`; };
const spannRef = (f) => { const v = f.overRef.map((x) => x.procent); return { min: Math.min(...v), max: Math.max(...v) }; };

const TEXT = {
  Stockholm: (f) => {
    const s = f.inomSpann("101"), R503 = f.region("503"), R800 = f.region("800"), R101 = f.region("101");
    const i0 = f.index[0], iN = f.index.at(-1);
    return {
      inledning: `Tandläkarpriser i Stockholms län skiljer sig kraftigt mellan mottagningarna: i Stockholms kommun tog den billigaste ${kr(s.lagst)} och den dyraste ${kr(s.hogst)} för en basundersökning. Länets kommunmedian för undersökningen, ${kr(f.lansmedian("101"))}, ligger ändå under riksmedianen, medan kronan kostar mer än på andra håll: ${kr(f.lansmedian("800"))} mot ${kr(f.riks("800"))}.`,
      rubrik: "Stockholm: billig kontroll, dyr krona hos Folktandvården",
      stycken: [
        `Av länets ${f.mott} mottagningar i registret drivs ${f.privataMott} privat. Folktandvården Stockholms lista är låg för de enkla besöken – basundersökningen kostar ${kr(R101.pris)}, precis referenspriset – men hög för de stora ingreppen. En rotfyllning med tre kanaler kostar ${kr(R503.pris)} och en krona ${kr(R800.pris)}, mest av alla ${R800.antal} regioner. En 40-åring som behöver kronan betalar själv ${kr(f.egen("800", R800.pris))}, eftersom de ${kr(R800.pris - R800.ref)} som ligger över referenspriset inte räknas in i högkostnadsskyddet.`,
        `Kommunerna följer samma mönster. ${i0.namn} har länets lägsta prisindex (${I(i0.index)}, plats ${pI(f, i0.namn)} i landet) och ${iN.namn} det högsta (${I(iN.index)}, plats ${pI(f, iN.namn)} av ${f.antalIndex}). Räknat på kommunernas medianpriser blir notan för rotfyllning plus krona ${kr(fattigast(f).egen)} för en 40-åring i ${fattigast(f).namn} och ${kr(rikast(f).egen)} i ${rikast(f).namn}. Kvällstider är vanliga: ${f.sent} av ${f.medTider} mottagningar med kända öppettider har öppet efter 17 någon vardag, ${f.lordag} har öppet på lördag och ${f.sondag} på söndag.`,
      ],
    };
  },
  Uppsala: (f) => {
    const b = ["101", "705", "503", "800"].map((nr) => f.billigast(nr));
    const samma = b.every((k) => k.namn === b[0].namn);
    const R828 = f.region("828"), R207 = f.region("207"), R801 = f.region("801"), s = f.inomSpann("800");
    return {
      inledning: samma
        ? `Tandläkarpriser i Uppsala län ligger nära landets mitt, men ${b[0].namn} är billigast i länet på alla fyra behandlingar som TLV redovisar per kommun: ${kr(b[0].atgarder["101"].median)} för en basundersökning, ${kr(b[0].atgarder["705"].median)} för en fyllning med två ytor, ${kr(b[0].atgarder["503"].median)} för en rotfyllning och ${kr(b[0].atgarder["800"].median)} för en krona.`
        : `Tandläkarpriser i Uppsala län ligger nära landets mitt: kommunmedianen för en basundersökning är ${kr(f.lansmedian("101"))} och för en krona ${kr(f.lansmedian("800"))}.`,
      rubrik: "Uppsala: Folktandvårdens lista följer referenspriset",
      stycken: [
        `Folktandvården i Uppsala tar exakt TLV:s referenspris för ${lika(f)} av de ${f.overRef.length} åtgärder vi har jämfört, och ingen åtgärd ligger under. Det gör listan förutsägbar: ingen region tar mindre för en hel överkäksprotes (${kr(R828.pris)}), och förebyggande tandstensborttagning kostar ${kr(R207.pris)}. Störst påslag har en andra krona i samma käke (801): ${kr(R801.pris)} mot referenspriset ${kr(R801.ref)}, ${P(R801.pris, R801.ref)} procent mer.`,
        `${s.namn} kommun har ${f.perKommun[s.namn]} av länets ${f.mott} mottagningar, och där är prisspannet stort: kronan kostade från ${kr(s.lagst)} till ${kr(s.hogst)} beroende på mottagning. I ${lista(minstMott(f, 2))} finns två mottagningar vardera i registret. ${forst(String(f.sent))} av ${f.medTider} mottagningar med kända tider har kvällsöppet och ${f.lordag} har öppet på lördag.`,
      ],
    };
  },
  Södermanland: (f) => {
    const R101 = f.region("101"), R207 = f.region("207"), R421 = f.region("421"), R858 = f.region("858");
    const u = under(f).sort((a, b) => a.procent - b.procent), i0 = f.index[0], iN = f.index.at(-1);
    return {
      inledning: `Tandläkarpriser i Södermanlands län är bland de lägsta i landet för de vanliga besöken: Folktandvårdens basundersökning kostar ${kr(R101.pris)}, mindre än i någon annan region och under TLV:s referenspris på ${kr(R101.ref)}.`,
      rubrik: "Billiga kontroller, dyra implantat i Sörmland",
      stycken: [
        `Folktandvården i Södermanland hör till de få regioner som tar mindre än referenspriset: ${u.length} av ${f.overRef.length} jämförda åtgärder ligger under, mest den korta fluorbehandlingen (${u[0].nr}) med ${kr(u[0].pris)}, ${-u[0].procent} procent under. Förebyggande tandstensborttagning kostar ${kr(R207.pris)}, lägst av ${R207.antal} regioner. Implantatbehandlingen går åt andra hållet: operationen för ett implantat (421) kostar ${kr(R421.pris)} mot referenspriset ${kr(R421.ref)}, och distansen (858) ${kr(R858.pris)} mot ${kr(R858.ref)}. Det som ligger över referenspriset betalar patienten själv.`,
        `Bland kommunerna är ${i0.namn} billigast vägt över de fyra behandlingarna, plats ${pI(f, i0.namn)} av ${f.antalIndex} i landet; där kostar en krona i median ${kr(f.atg(i0.namn, "800").median)}. Högst index i länet har ${iN.namn}, ${I(iN.index)}. En 40-åring som behöver rotfyllning och krona betalar ${kr(fattigast(f).egen)} i ${fattigast(f).namn} och ${kr(rikast(f).egen)} i ${rikast(f).namn} med kommunernas medianpriser. Ingen mottagning i registret har lördagsöppet, och ${f.sent} av ${f.medTider} har öppet efter 17.`,
      ],
    };
  },
  Östergötland: (f) => {
    const i0 = f.index[0], iN = f.index.at(-1), sr = spannRef(f), s = f.inomSpann("800");
    const R101 = f.region("101"), R705 = f.region("705"), R800 = f.region("800");
    const stora = ["Linköping", "Norrköping"];
    const ovriga = f.mott - stora.reduce((x, k) => x + (f.perKommun[k] ?? 0), 0);
    return {
      inledning: `Tandläkarpriser i Östergötlands län spänner från landets lägre till dess övre del: i ${i0.namn} är kommunmedianen för en krona ${kr(f.atg(i0.namn, "800").median)} och för en rotfyllning ${kr(f.atg(i0.namn, "503").median)}, i ${iN.namn} ${kr(f.atg(iN.namn, "800").median)} respektive ${kr(f.atg(iN.namn, "503").median)}.`,
      rubrik: "Folktandvården sätter priset i halva Östergötland",
      stycken: [
        `Utanför Linköping (${f.perKommun.Linköping} mottagningar) och Norrköping (${f.perKommun.Norrköping}) finns ${ovriga} mottagningar i registret, och i ${minstMott(f, 1).length} kommuner bara en. Där är regionens prislista ofta det pris som gäller: basundersökning ${kr(R101.pris)}, fyllning med två ytor ${kr(R705.pris)} och krona ${kr(R800.pris)}. Listan ligger över referenspriset på varje åtgärd vi har jämfört, från ${sr.min} procent för ${ytterRef(f, -1)} till ${sr.max} procent för ${ytterRef(f, 1)}.`,
        `I ${s.namn} varierade kronpriset mellan ${kr(s.lagst)} och ${kr(s.hogst)} mellan mottagningarna, så där lönar det sig att jämföra. En 40-åring med rotfyllning och krona betalar i median ${kr(fattigast(f).egen)} i ${fattigast(f).namn} och ${kr(rikast(f).egen)} i ${rikast(f).namn}. Öppettiderna är snävare än i storstadslänen: ${f.sent} av ${f.medTider} mottagningar har kvällsöppet och ${f.lordag} har öppet på lördag.`,
      ],
    };
  },
  Jönköping: (f) => {
    const topp = f.index.filter((k) => f.platsIndex(k.namn) <= 50), over = f.index.filter((k) => k.index > 100);
    const R404 = f.region("404"), R103 = f.region("103");
    return {
      inledning: `Tandläkarpriser i Jönköpings län är låga för lagningar men inte för kontroller: kommunmedianen för en fyllning med två ytor är ${kr(f.lansmedian("705"))}, lägst av alla län, medan bara ${antalOrd(f.underRiket("101"))} av ${f.ordnade("101").length} kommuner har en billigare basundersökning än riksmedianen.`,
      rubrik: `Jönköpings län: ${antalOrd(topp.length)} kommuner bland landets 50 billigaste`,
      stycken: [
        `Vägt över alla fyra behandlingarna hamnar ${antalOrd(topp.length)} av länets ${f.index.length} kommuner bland de 50 billigaste av landets ${f.antalIndex}, med ${topp[0].namn} först (plats ${pI(f, topp[0].namn)}). Bara ${lista(over.map((k) => k.namn))} ligger över landets mitt, med index ${lista(over.map((k) => I(k.index)))}.`,
        `Folktandvården i Jönköping ligger nära referenspriset: ${lika(f)} åtgärder kostar exakt referenspriset, ingen kostar mindre och störst påslag har den akuta undersökningen (103), ${kr(R103.pris)} mot ${kr(R103.ref)}. Kirurgisk tandborttagning kostar ${kr(R404.pris)}, och bara ${antalOrd(R404.plats - 1)} av ${R404.antal} regioner tar mindre. Kvällsöppet har ${f.sent} av ${f.medTider} mottagningar med kända tider, men ingen har öppet på lördag.`,
      ],
    };
  },
  Kronoberg: (f) => {
    const i0 = f.index[0], iN = f.index.at(-1), R800 = f.region("800"), R103 = f.region("103"), R801 = f.region("801");
    const a = f.atg(iN.namn, "800");
    return {
      inledning: `Tandläkarpriser i Kronobergs län är lägst i ${i0.namn} och högst i ${iN.namn}: vägt över de fyra behandlingarna har ${i0.namn} index ${I(i0.index)} och plats ${pI(f, i0.namn)} i landet, ${iN.namn} ${I(iN.index)} och plats ${pI(f, iN.namn)}.`,
      rubrik: "Kronoberg: kronan kostar minst hos Folktandvården",
      stycken: [
        `Länets kommunmedian för en krona, ${kr(f.lansmedian("800"))}, ligger ${kr(f.riks("800") - f.lansmedian("800"))} under riksmedianen, och Folktandvårdens eget pris, ${kr(R800.pris)}, är det näst lägsta bland ${R800.antal} regioner. I ${iN.namn} drog mottagningarnas priser åt båda håll: den billigaste kronan kostade ${kr(a.lagst)} och den dyraste ${kr(a.hogst)}, och medianen låg på ${kr(a.median)}. Med rotfyllning och krona till kommunens medianpris betalar en 40-åring ${kr(rikast(f).egen)} i ${rikast(f).namn}, ${kr(rikast(f).egen - fattigast(f).egen)} mer än i ${fattigast(f).namn}.`,
        `Folktandvården driver ${f.ftvMott} av länets ${f.mott} mottagningar i registret. Den akuta undersökningen (103) kostar där ${kr(R103.pris)}, och bara ${antalOrd(R103.plats - 1)} regioner tar mindre, men en andra krona i samma käke (801) ligger ${P(R801.pris, R801.ref)} procent över referenspriset. ${forst(antalOrd(f.specialist))} av mottagningarna är specialistkliniker, och ingen har öppet på lördag.`,
      ],
    };
  },
  Kalmar: (f) => {
    const R503 = f.region("503"), R404 = f.region("404"), R601 = f.region("601"), R521 = f.region("521");
    const i0 = f.index[0], iN = f.index.at(-1), sma = minstMott(f, 2);
    return {
      inledning: `Tandläkarpriser i Kalmar län är höga för undersökningar och fyllningar men låga för de större ingreppen: ingen av länets kommuner kom under riksmedianen för en basundersökning, men Folktandvårdens rotfyllning med tre kanaler kostar ${kr(R503.pris)}, exakt referenspriset och lägst av alla regioner.`,
      rubrik: "Kalmar län: Folktandvårdens kortare lista",
      stycken: [
        `Folktandvårdens lista i Kalmar län har priser för ${f.overRef.length} åtgärder med referenspris, färre än i de flesta regioner, och ${lika(f)} av dem kostar exakt referenspriset. Bland dem finns kirurgisk tandborttagning (${kr(R404.pris)}) och bettskena (${kr(R601.pris)}); ingen region tar mindre för någon av dem. Den akuta trepanationen (521) är undantaget: ${kr(R521.pris)} mot referenspriset ${kr(R521.ref)}.`,
        `I registret finns ${f.mott} mottagningar för länets ${f.antalKommuner} kommuner, och i ${antalOrd(sma.length)} av kommunerna högst två. Dyrast vägt över de fyra behandlingarna är ${iN.namn} (index ${I(iN.index)}), billigast ${i0.namn} (${I(i0.index)}). För rotfyllning och krona till medianpris får en 40-åring betala ${kr(fattigast(f).egen)} i ${fattigast(f).namn} och ${kr(rikast(f).egen)} i ${rikast(f).namn}.`,
      ],
    };
  },
  Blekinge: (f) => {
    const R101 = f.region("101"), R111 = f.region("111"), R521 = f.region("521"), R121 = f.region("121");
    return {
      inledning: `Tandläkarpriser i Blekinge län är höga för undersökningen men låga för rotfyllningen: alla ${f.ordnade("101").length} kommuner hade en kommunmedian för basundersökning över riksmedianen (${kr(f.riks("101"))}), men ingen av dem för en rotfyllning med tre kanaler. Hos Folktandvården kostar undersökningen ${kr(R101.pris)}; om det allmänna tandvårdsbidraget används till besöket betalar en 40-åring ${kr(f.egen("101", R101.pris))}.`,
      rubrik: "Blekinge: där undersökningen kostar mest",
      stycken: [
        `Folktandvården Blekinges lista ligger över referenspriset på samtliga ${f.overRef.length} åtgärder vi har jämfört. Störst är påslaget för akut trepanation (521), ${P(R521.pris, R521.ref)} procent, och för en röntgenbild, ${kr(R121.pris)} mot ${kr(R121.ref)}. Ett basbesök hos tandhygienist (111) ligger däremot nästan i nivå med referenspriset: ${kr(R111.pris)} mot ${kr(R111.ref)}, eller ${kr(R101.pris - R111.pris)} mindre än tandläkarens basundersökning.`,
        `Länets ${f.mott} mottagningar ligger i fem kommuner, flest i Karlskrona (${f.perKommun.Karlskrona}) och Karlshamn (${f.perKommun.Karlshamn}). Ingen har öppet på lördag, och ${f.sent} av ${f.medTider} med kända tider har öppet efter 17. Rotfyllning och krona till kommunernas medianpris kostar en 40-åring mellan ${kr(fattigast(f).egen)} i ${fattigast(f).namn} och ${kr(rikast(f).egen)} i ${rikast(f).namn}. Skillnaden, ${kr(rikast(f).egen - fattigast(f).egen)}, är den minsta av alla län, eftersom kommunpriserna ligger tätt.`,
      ],
    };
  },
  Skåne: (f) => {
    const R101 = f.region("101"), R601 = f.region("601"), R401 = f.region("401"), R402 = f.region("402");
    const kedja = Object.entries(f.kedjor).sort((a, b) => b[1] - a[1])[0];
    const iN = f.index.at(-1);
    return {
      inledning: `Tandläkarpriser i Skåne län hör till de lägsta i landet i flera kommuner: ${f.index[0].namn} har plats ${pI(f, f.index[0].namn)} och ${f.index[1].namn} plats ${pI(f, f.index[1].namn)} av landets ${f.antalIndex} kommuner när prisindexet räknas från det billigaste, medan ${iN.namn} ligger på plats ${pI(f, iN.namn)}.`,
      rubrik: "Skåne: billiga kontroller, dyra uttagningar",
      stycken: [
        `Folktandvården Skåne tar referenspriset ${kr(R101.pris)} för en basundersökning – bara en region tar mindre – och ${kr(R601.pris)} för en bettskena, där ingen region är billigare. Att dra ut en tand kostar däremot ${kr(R401.pris)}, ${P(R401.pris, R401.ref)} procent över referenspriset, och en uttagning med friläggning (402) ${kr(R402.pris)}, ${P(R402.pris, R402.ref)} procent över. För en 40-åring blir den vanliga uttagningen ${kr(f.egen("401", R401.pris))} om tandvårdsbidraget används.`,
        `Malmö har ${f.perKommun.Malmö} av länets ${f.mott} mottagningar, Helsingborg ${f.perKommun.Helsingborg} och Lund ${f.perKommun.Lund}. Kedjan ${kedja[0]} har ${kedja[1]} mottagningar i länet, fler än någon annan privat kedja här. Kvällsöppet finns hos ${f.sent} av ${f.medTider} mottagningar med kända tider, ${f.lordag} har lördagsöppet och ${f.sondag} söndagsöppet. <a href="/klinik/smile-of-sweden/">Smile of Sweden i Malmö</a> publicerar så många priser att kliniken har en egen sida, och <a href="/lan/skane/#odonto">Odontos tio priser i Helsingborg</a> står i ett eget avsnitt under Helsingborg längre ned.`,
      ],
    };
  },
  Halland: (f) => {
    const R705 = f.region("705"), R421 = f.region("421"), R858 = f.region("858"), i0 = f.index[0], iN = f.index.at(-1);
    const ha = f.atg("Halmstad", "705");
    return {
      inledning: `Tandläkarpriser i Hallands län är jämna mellan kommunerna men höga hos Folktandvården: kommunernas prisindex ligger mellan ${I(i0.index)} i ${i0.namn} och ${I(iN.index)} i ${iN.namn}, medan regionens fyllning med två ytor kostar ${kr(R705.pris)}, mest av alla ${R705.antal} regioner.`,
      rubrik: "Halland: implantat och fyllningar långt över referenspriset",
      stycken: [
        `Folktandvården Halland tar ${kr(R421.pris)} för implantatoperationen (421) och ${kr(R858.pris)} för distansen (858), ${P(R421.pris, R421.ref)} respektive ${P(R858.pris, R858.ref)} procent över TLV:s referenspriser. Kliniken sätter sitt eget pris, men statens ersättning räknas på referenspriset, så det överskjutande betalar patienten själv. För en fyllning med två ytor betalar en 40-åring ${kr(f.egen("705", R705.pris))} hos Folktandvården; i Halmstad låg kommunmedianen på ${kr(ha.median)}, alltså under regionens pris.`,
        `Länet har ${f.mott} mottagningar i registret, varav ${f.privataMott} privata. Kvällsöppet är vanligt: ${f.sent} av ${f.medTider} med kända tider har öppet efter 17 minst en vardag, men ingen har öppet på lördag. Rotfyllning och krona till kommunens medianpris kostar en 40-åring ${kr(fattigast(f).egen)} i ${fattigast(f).namn} och ${kr(rikast(f).egen)} i ${rikast(f).namn}.`,
      ],
    };
  },
  "Västra Götaland": (f) => {
    const k800 = f.billigast("800"), k705 = f.billigast("705"), u = under(f).sort((a, b) => a.procent - b.procent);
    const R111 = f.region("111"), R112 = f.region("112"), s = f.inomSpann("800");
    return {
      inledning: `Tandläkarpriser i Västra Götalands län omfattar ${f.antalKommuner} kommuner, och flera av landets lägsta kommunmedianer finns här: kronan i ${k800.namn} (${kr(k800.atgarder["800"].median)}) ${lagstI(f, "800", k800.namn)}, och fyllningen i ${k705.namn} (${kr(k705.atgarder["705"].median)}) ${lagstI(f, "705", k705.namn)}.`,
      rubrik: "Västra Götaland: hygienistbesöket under referenspriset",
      stycken: [
        `Folktandvården Västra Götaland är en av få regioner som tar mindre än referenspriset: ${u.length} åtgärder ligger under, mest hygienistens basundersökning (111) för ${kr(R111.pris)} och undersökningen med fickstatus (112) för ${kr(R112.pris)}, båda ${-P(R111.pris, R111.ref)} procent under. En 40-åring som använder tandvårdsbidraget till hygienistbesöket betalar ${kr(f.egen("111", R111.pris))}.`,
        `${s.namn} har ${f.perKommun[s.namn]} av länets ${f.mott} mottagningar, och där skilde kronpriset mellan ${kr(s.lagst)} och ${kr(s.hogst)}. Med kommunernas medianpriser betalar en 40-åring ${kr(fattigast(f).egen)} för rotfyllning och krona i ${fattigast(f).namn} men ${kr(rikast(f).egen)} i ${rikast(f).namn}. ${forst(String(f.sondag))} mottagningar i länet har söndagsöppet och ${f.lordag} lördagsöppet. <a href="/klinik/lillhagens-tandklinik/">Lillhagens Tandklinik</a> i Göteborg publicerar så många priser att den har en egen sida.`,
      ],
    };
  },
  Värmland: (f) => {
    const over = f.index.filter((k) => k.index > 100), underIdx = f.index.filter((k) => k.index <= 100);
    const R800 = f.region("800"), R828 = f.region("828");
    const storst = Object.entries(f.perKommun).sort((a, b) => b[1] - a[1])[0];
    return {
      inledning: `Tandläkarpriser i Värmlands län ligger över landets mitt i nästan varje kommun: ${over.length} av ${f.index.length} har ett prisindex över 100, och bara ${lista(underIdx.map((k) => `${k.namn} (${I(k.index)})`))} ligger under.`,
      rubrik: "Värmland: dyra kronor och proteser",
      stycken: [
        `Folktandvården i Värmland tar ${kr(R800.pris)} för en krona, och bara ${antalOrd(R800.antal - R800.plats)} av ${R800.antal} regioner tar mer. En hel överkäksprotes kostar ${kr(R828.pris)}, ${P(R828.pris, R828.ref)} procent över referenspriset ${kr(R828.ref)}. För en 40-åring blir kronan ${kr(f.egen("800", R800.pris))}. Den som fyllt 67 och får kronan på en framtand (tandposition 1–5) inom den särskilda tandvårdsersättningen betalar i stället 10 procent av referenspriset, ${kr(f.egen("800", R800.pris, 70))}, och då får kliniken inte ta mer än referenspriset.`,
        `${storst[0]} har ${storst[1]} av länets ${f.mott} mottagningar; ${minstMott(f, 3).length === Object.keys(f.perKommun).length - 1 ? `i samtliga ${Object.keys(f.perKommun).length - 1} övriga kommuner` : `i ${minstMott(f, 3).length} av de övriga kommunerna`} finns högst tre. Kvällsöppet är ovanligt: ${f.sent} av ${f.medTider} mottagningar med kända tider har öppet efter 17. Rotfyllning och krona, räknat med medianpriset i kommunen, landar på ${kr(fattigast(f).egen)} för en 40-åring i ${fattigast(f).namn} och på ${kr(rikast(f).egen)} i ${rikast(f).namn}.`,
      ],
    };
  },
  Örebro: (f) => {
    const i0 = f.index[0], iN = f.index.at(-1), R103 = f.region("103"), R521 = f.region("521");
    const alla = f.index.every((k) => k.index > 100);
    return {
      inledning: alla
        ? `Tandläkarpriser i Örebro län ligger över riksmedianen i samtliga ${f.index.length} kommuner med TLV-uppgifter, räknat som prisindex över de fyra behandlingarna; lägst är ${i0.namn} med ${I(i0.index)}, högst ${iN.namn} med ${I(iN.index)}.`
        : `Tandläkarpriser i Örebro län är lägst i ${i0.namn} (index ${I(i0.index)}) och högst i ${iN.namn} (${I(iN.index)}).`,
      rubrik: "Örebro län: dyrt att söka akut",
      stycken: [
        `Folktandvården i Örebro län tar ${kr(R103.pris)} för en akut undersökning (103), mest av alla ${R103.antal} regioner och ${P(R103.pris, R103.ref)} procent över referenspriset ${kr(R103.ref)}. Akut trepanation (521) kostar ${kr(R521.pris)}, ${P(R521.pris, R521.ref)} procent över. Den som söker för tandvärk betalar alltså mer här än på de flesta håll; en 40-åring betalar ${kr(f.egen("103", R103.pris))} för den akuta undersökningen om tandvårdsbidraget används.`,
        `Örebro kommun har ${f.perKommun.Örebro} av länets ${f.mott} mottagningar, och ${antalOrd(f.specialist)} av mottagningarna i länet är specialistkliniker. Bara ${antalOrd(f.lordag)} har öppet på lördag. Rotfyllning och krona till kommunens medianpris kostar en 40-åring från ${kr(fattigast(f).egen)} i ${fattigast(f).namn} till ${kr(rikast(f).egen)} i ${rikast(f).namn}.`,
      ],
    };
  },
  Västmanland: (f) => {
    const t = f.index.slice(0, 3), sr = spannRef(f), R705 = f.region("705"), R800 = f.region("800"), R103 = f.region("103");
    const s = f.inomSpann("800"), dyrUs = f.dyrast("101");
    const pk = (n) => f.paket.find((p) => p.namn === n);
    return {
      inledning: `Tandläkarpriser i Västmanlands län är bland de lägsta i landet: ${lista(t.map((k) => k.namn))} har plats ${lista(t.map((k) => String(pI(f, k.namn))))} av ${f.antalIndex} kommuner i TLV:s jämförelse, vägt över de fyra behandlingarna.`,
      rubrik: "Västmanland: Folktandvården nära referenspriset",
      stycken: [
        `Folktandvården Västmanlands lista lägger ett jämnt påslag på ${sr.min}–${sr.max} procent över referenspriset på alla ${f.overRef.length} åtgärder vi har jämfört. Det ger regionernas lägsta pris för en fyllning med två ytor (${kr(R705.pris)}), en krona (${kr(R800.pris)}) och en akut undersökning (${kr(R103.pris)}). En 40-åring betalar ${kr(f.egen("705", R705.pris))} för fyllningen och ${kr(f.egen("800", R800.pris))} för kronan.`,
        `${s.namn} har ${f.perKommun[s.namn]} av länets ${f.mott} mottagningar, och där varierade kronpriset mellan ${kr(s.lagst)} och ${kr(s.hogst)}. I ${dyrUs.namn} var basundersökningen dyr, ${kr(dyrUs.atgarder["101"].median)} i median, men rotfyllning plus krona kostar en 40-åring ${kr(pk(dyrUs.namn).egen)} där mot ${kr(pk(s.namn).egen)} i ${s.namn}. ${f.senast.namn} i ${f.senast.kommun} har öppet till ${f.senast.tid} ${dagar(f.senast.dagar)}, senast i länet.`,
      ],
    };
  },
  Dalarna: (f) => {
    const underIdx = f.index.filter((k) => k.index <= 100), iN = f.index.at(-1);
    const R111 = f.region("111"), R127 = f.region("127"), R103 = f.region("103"), R828 = f.region("828");
    return {
      inledning: `Tandläkarpriser i Dalarnas län är höga i nästan alla kommuner: utom ${lista(underIdx.map((k) => `${k.namn} (index ${I(k.index)})`))} ligger samtliga ${f.index.length - underIdx.length} övriga kommuner med TLV-uppgifter över landets mitt, med ${iN.namn} högst på ${I(iN.index)}.`,
      rubrik: "Dalarna: dyra hygienistbesök och röntgen",
      stycken: [
        `Folktandvården Dalarna tar ${kr(R111.pris)} för en basundersökning hos tandhygienist, mest av alla ${R111.antal} regioner, och ${kr(R127.pris)} för röntgen av en del av tänderna (127), nästan dubbla referenspriset ${kr(R127.ref)}. Den akuta undersökningen kostar ${kr(R103.pris)}, och bara ${antalOrd(R103.antal - R103.plats)} region tar mer. Undantaget är helproteserna, som kostar exakt referenspriset ${kr(R828.ref)}.`,
        `Falun har ${f.perKommun.Falun} av länets ${f.mott} mottagningar och Borlänge ${f.perKommun.Borlänge}; i ${minstMott(f, 2).length} kommuner finns en eller två. ${forst(antalOrd(f.lordag))} mottagningar har lördagsöppet. Samma behandlingspar – rotfyllning och krona – kostar en 40-åring ${kr(fattigast(f).egen)} i ${fattigast(f).namn} men ${kr(rikast(f).egen)} i ${rikast(f).namn} vid kommunens medianpris.`,
      ],
    };
  },
  Gävleborg: (f) => {
    const sr = spannRef(f), R101 = f.region("101"), R207 = f.region("207");
    const lagst = f.paket.filter((p) => p.egen === f.paket[0].egen).map((p) => p.namn), iN = f.index.at(-1);
    return {
      inledning: `Tandläkarpriser i Gävleborgs län ligger något under landets mitt: länets kommunmedian för en fyllning med två ytor är ${kr(f.lansmedian("705"))} och för en krona ${kr(f.lansmedian("800"))}, mot ${kr(f.riks("705"))} och ${kr(f.riks("800"))} som riksmedian.`,
      rubrik: `Gävleborg: Folktandvården högst ${sr.max} procent över referenspriset`,
      stycken: [
        `Folktandvården i Gävleborg tar exakt referenspriset för ${lika(f)} av ${f.overRef.length} jämförda åtgärder, bland dem förebyggande tandstensborttagning (${kr(R207.pris)}) och bettskena. Inget pris i listan ligger mer än ${sr.max} procent över referenspriset; bara Västmanlands lista är jämnare. Basundersökningen kostar ${kr(R101.pris)}, och en 40-åring betalar ${kr(f.egen("101", R101.pris))} om tandvårdsbidraget används.`,
        `Gävle kommun har ${f.perKommun.Gävle} av länets ${f.mott} mottagningar. I ${iN.namn} är kommunpriserna höga, index ${I(iN.index)}, och rotfyllning plus krona kostar en 40-åring ${kr(rikast(f).egen)} mot ${kr(f.paket[0].egen)} i ${lista(lagst)}. Kvällsöppet har ${f.sent} av ${f.medTider} mottagningar med kända tider; ingen har öppet på lördag.`,
      ],
    };
  },
  Västernorrland: (f) => {
    const t = f.index.slice(-2).reverse(), l = f.index.filter((k) => k.index < 100);
    const s8 = f.atg("Härnösand", "800"), s1 = f.atg("Härnösand", "101");
    const R101 = f.region("101"), R401 = f.region("401"), R421 = f.region("421"), R828 = f.region("828");
    return {
      inledning: `Tandläkarpriser i Västernorrlands län är högst i ${t[0].namn} och ${t[1].namn}: de två kommunerna har prisindex ${I(t[0].index)} och ${I(t[1].index)}, plats ${pI(f, t[0].namn)} och ${pI(f, t[1].namn)} av ${f.antalIndex}, medan ${lista(l.map((k) => k.namn))} ligger under landets mitt.`,
      rubrik: "Västernorrland: stora skillnader inom Härnösand",
      stycken: [
        `I Härnösand skilde det ${kr(s8.hogst - s8.lagst)} mellan den billigaste och den dyraste kronan, ${kr(s8.lagst)} mot ${kr(s8.hogst)}, och undersökningen kostade mellan ${kr(s1.lagst)} och ${kr(s1.hogst)}. Med kommunernas medianpriser betalar en 40-åring ${kr(rikast(f).egen)} för rotfyllning och krona i ${rikast(f).namn} och ${kr(fattigast(f).egen)} i ${fattigast(f).namn}, en skillnad på ${kr(rikast(f).egen - fattigast(f).egen)}.`,
        `Folktandvården Västernorrland ligger nära regionernas mitt: basundersökningen kostar ${kr(R101.pris)}, att dra ut en tand ${kr(R401.pris)} (bara ${antalOrd(R401.plats - 1)} regioner tar mindre) och helproteserna exakt referenspriset, ${kr(R828.pris)}. Implantatoperationen (421) är dyr, ${kr(R421.pris)} mot referenspriset ${kr(R421.ref)}. Sundsvall har ${f.perKommun.Sundsvall} av länets ${f.mott} mottagningar, och ingen mottagning i länet har lördagsöppet.`,
      ],
    };
  },
  Jämtland: (f) => {
    const os = "Östersund", u = f.atg(os, "101"), y = f.atg(os, "705"), i0 = f.index[0], iN = f.index.at(-1);
    return {
      inledning: `Tandläkarpriser i Jämtlands län är bland de högsta i landet: kommunmedianen för en basundersökning är ${kr(f.lansmedian("101"))} och för en krona ${kr(f.lansmedian("800"))}, mot ${kr(f.riks("101"))} och ${kr(f.riks("800"))} som riksmedian.`,
      rubrik: "Jämtland: utan Folktandvårdens prislista",
      stycken: [
        `Folktandvården driver ${f.ftvMott} av länets ${f.mott} mottagningar i registret men är den enda regionen utan en publicerad prislista som vi har hittat. Det som går att jämföra är därför TLV:s kommunstatistik och klinikernas egna uppgifter. I ${os}, där ${f.perKommun[os]} av mottagningarna ligger, varierade basundersökningen mellan ${kr(u.lagst)} och ${kr(u.hogst)} och fyllningen med två ytor mellan ${kr(y.lagst)} och ${kr(y.hogst)}.`,
        `Vägt över de fyra behandlingarna är ${i0.namn} billigast i länet (index ${I(i0.index)}, plats ${pI(f, i0.namn)}) och ${iN.namn} dyrast (${I(iN.index)}, plats ${pI(f, iN.namn)} av ${f.antalIndex}). I ${fattigast(f).namn} betalar en 40-åring ${kr(fattigast(f).egen)} för rotfyllning och krona till kommunens medianpris; i ${rikast(f).namn} blir summan ${kr(rikast(f).egen)}. ${forst(antalOrd(f.akut))} av mottagningarna i länet är akutmottagningar, och ${antalOrd(f.lordag)} har lördagsöppet.`,
      ],
    };
  },
  Västerbotten: (f) => {
    const b = f.billigast("101"), iN = f.index.at(-1), R101 = f.region("101"), R705 = f.region("705"), R801 = f.region("801"), R850 = f.region("850");
    return {
      inledning: `Tandläkarpriser i Västerbottens län är lägst i ${b.namn} och högst i ${iN.namn}: ${b.namn} har länets lägsta kommunmedian för undersökning (${kr(b.atgarder["101"].median)}), fyllning (${kr(b.atgarder["705"].median)}) och rotfyllning (${kr(b.atgarder["503"].median)}), medan ${iN.namn} har länets högsta prisindex, ${I(iN.index)}.`,
      rubrik: "Västerbotten: regionens pris gäller i de flesta kommuner",
      stycken: [
        `Eftersom Folktandvården är ensam i många av länets mindre kommuner är det regionens prislista som avgör vad tandvården kostar där. Listan ligger nära referenspriset för de vanliga åtgärderna: basundersökning ${kr(R101.pris)} mot ${kr(R101.ref)}, och för en fyllning med två ytor, ${kr(R705.pris)}, tar bara ${antalOrd(R705.plats - 1)} regioner mindre. Störst påslag har en andra krona i samma käke (801), ${P(R801.pris, R801.ref)} procent, och implantatkronan (850), ${P(R850.pris, R850.ref)} procent.`,
        `Umeå har ${f.perKommun.Umeå} av länets ${f.mott} mottagningar och Skellefteå ${f.perKommun.Skellefteå}. Lägst egenkostnad för rotfyllning och krona har ${fattigast(f).namn}, ${kr(fattigast(f).egen)} för en 40-åring, och högst ${rikast(f).namn}, ${kr(rikast(f).egen)}. ${forst(String(f.sent))} av ${f.medTider} mottagningar med kända tider har öppet efter 17, och ${antalOrd(f.lordag)} har lördagsöppet.`,
      ],
    };
  },
  Norrbotten: (f) => {
    const h = f.dyrast("800"), sr = spannRef(f), R101 = f.region("101"), t = f.index.slice(0, 2);
    const minRef = [...f.overRef].sort((a, b) => a.procent - b.procent)[0], maxRef = [...f.overRef].sort((a, b) => b.procent - a.procent)[0];
    return {
      inledning: `Tandläkarpriser i Norrbottens län skiljer sig mer mellan kommunerna än i något annat län: i ${rikast(f).namn} kostar rotfyllning och krona en 40-åring ${kr(rikast(f).egen)} med kommunens medianpriser, i ${fattigast(f).namn} ${kr(fattigast(f).egen)}.`,
      rubrik: `Norrbotten: ${h.namn} drar upp priserna`,
      stycken: [
        `${h.namn} har landets högsta kommunmedian för både basundersökning (${kr(h.atgarder["101"].median)}), rotfyllning (${kr(h.atgarder["503"].median)}) och krona (${kr(h.atgarder["800"].median)}). I resten av länet ligger kommunmedianerna betydligt lägre; ${lista(t.map((k) => k.namn))} är billigast vägt över behandlingarna, med index ${lista(t.map((k) => I(k.index)))}${t.filter((k) => Object.keys(k.atgarder).filter((nr) => k.atgarder[nr]?.median).length < 4).map((k) => ` (${k.namn} på ${antalOrd(Object.keys(k.atgarder).filter((nr) => k.atgarder[nr]?.median).length)} av de fyra behandlingarna)`).join("")}.`,
        `Folktandvården Norrbotten ligger över referenspriset på alla ${f.overRef.length} jämförda åtgärder, från ${sr.min} procent (${minRef.nr === "111" ? "hygienistens basundersökning" : `åtgärd ${minRef.nr}`}) till ${sr.max} procent (${maxRef.nr === "521" ? "akut trepanation" : `åtgärd ${maxRef.nr}`}). Tandläkarens basundersökning kostar ${kr(R101.pris)}; en 40-åring betalar ${kr(f.egen("101", R101.pris))} efter tandvårdsbidraget. Luleå har ${f.perKommun.Luleå} av länets ${f.mott} mottagningar och Kiruna ${f.perKommun.Kiruna}; ingen har öppet på lördag.`,
      ],
    };
  },
};

// Rubriken på avsnittet om mottagningarna, skriven för varje län utifrån det som utmärker länets mottagningar.
const pr = (a, b) => Math.round((a / b) * 100);
const KLINIKRUBRIK = {
  Stockholm: (f) => `${f.perKommun.Stockholm} av ${f.mott} mottagningar i Stockholms kommun, ${f.sondag} öppna på söndagar`,
  Uppsala: (f) => `${pr(f.perKommun.Uppsala, f.mott)} procent av länets mottagningar ligger i Uppsala kommun`,
  Södermanland: (f) => f.perKommun.Eskilstuna === f.perKommun.Nyköping ? `Eskilstuna och Nyköping: ${f.perKommun.Eskilstuna} mottagningar vardera` : `Eskilstuna ${f.perKommun.Eskilstuna}, Nyköping ${f.perKommun.Nyköping}: mottagningarna i Sörmland`,
  Östergötland: (f) => `Kvällsöppet hos ${f.sent} av ${f.medTider} mottagningar i Östergötland`,
  Jönköping: (f) => (f.lordag + f.sondag === 0 ? "Tandvård i Jönköpings län: ingen helgöppen mottagning i registret" : `Tandvård i Jönköpings län: ${f.lordag} med lördagsöppet`),
  Kronoberg: (f) => `Folktandvården driver ${f.ftvMott} av ${f.mott} mottagningar i Kronoberg`,
  Kalmar: (f) => `Mottagningarna i Kalmar län: ${f.perKommun.Kalmar} i Kalmar, ${f.akut} akutmottagningar`,
  Blekinge: (f) => `Karlskrona och Karlshamn har ${f.perKommun.Karlskrona + f.perKommun.Karlshamn} av Blekinges ${f.mott} mottagningar`,
  Skåne: (f) => `Skånes ${f.mott} mottagningar: ${f.kedjor["Oris Dental"]} hos Oris Dental, ${f.perKommun.Malmö} i Malmö`,
  Halland: (f) => (f.perKommun.Halmstad === f.perKommun.Kungsbacka ? `Halmstad och Kungsbacka: ${f.perKommun.Halmstad} mottagningar vardera` : `Halmstad ${f.perKommun.Halmstad}, Kungsbacka ${f.perKommun.Kungsbacka}: mottagningarna i Halland`),
  "Västra Götaland": (f) => `Mottagningarna i Västra Götaland: ${f.perKommun.Göteborg} av ${f.mott} i Göteborg`,
  Värmland: (f) => `Karlstad och resten av Värmland: ${f.perKommun.Karlstad} mot ${f.mott - f.perKommun.Karlstad} mottagningar`,
  Örebro: (f) => `${f.sent} av ${f.medTider} mottagningar i Örebro län har kvällsöppet`,
  Västmanland: (f) => `Västerås står för ${f.perKommun.Västerås} av Västmanlands ${f.mott} mottagningar`,
  Dalarna: (f) => `Lördagsöppen tandvård i Dalarna: ${f.lordag} av ${f.medTider} mottagningar`,
  Gävleborg: (f) => `Gävle och övriga Gävleborg: ${f.perKommun.Gävle} respektive ${f.mott - f.perKommun.Gävle} mottagningar`,
  Västernorrland: (f) => `Sundsvall har ${f.perKommun.Sundsvall} av länets ${f.mott} tandvårdsmottagningar`,
  Jämtland: (f) => `${forst(antalOrd(f.perKommun.Östersund))} av Jämtlands ${f.mott} mottagningar ligger i Östersund`,
  Västerbotten: (f) => `Folktandvården har ${f.ftvMott} av Västerbottens ${f.mott} mottagningar`,
  Norrbotten: (f) => `Luleå ${f.perKommun.Luleå}, Kiruna ${f.perKommun.Kiruna}: utspridd tandvård i Norrbotten`,
};

/** Länstexten för länet l, eller null om ingen text är skriven. */
export function lanText(l) {
  const t = TEXT[l.kort];
  if (!t) return null;
  const f = lanUnderlag(l);
  return { ...t(f), klinikRubrik: KLINIKRUBRIK[l.kort]?.(f) ?? null };
}
