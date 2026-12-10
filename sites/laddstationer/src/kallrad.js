// En källrad per sida (granskning 2026-12-10): i stället för samma källmening på varje sida skrivs en rad som säger
// vilka källor och vilket dataläge som gäller just den sidans siffror – antal stationer i uttaget, hur många av dem som
// har effekt, kontakter och operatör angivna, Trafikanalys-årgång och kommun-/länskod, SCB-året. Förbehållet om hur
// mycket OpenStreetMap täcker står utförligt på /om/#tackning och bara som kort notis där det spelar roll.
import { DATA_DATUM, ELBILAR, FOLKMANGD_AR, RIKET, ST, tal } from "./site.js";

export const OSM = "OpenStreetMap (© OpenStreetMap-bidragsgivare, ODbL)";
const TRAFA = `${ELBILAR.kalla ?? "Trafikanalys"}`;
const lastTrafa = ELBILAR.hamtad ? `, läst ${ELBILAR.hamtad}` : "";

/** Hur väl stationerna i en lista är beskrivna: effekt, kontakter, operatör och uppgifter om tillgång. */
export function uppgiftslage(enheter) {
  const n = enheter.length;
  const kw = enheter.filter((e) => e.extra.maxKw).length;
  const kont = enheter.filter((e) => Object.keys(e.extra.kontakter ?? {}).length).length;
  const op = enheter.filter((e) => e.kedja).length;
  const tillg = enheter.filter((e) => e.extra.dygnetRunt || e.extra.kund || e.extra.avgift != null || e.extra.parkeringsavgift
    || e.extra.betalning?.length || e.extra.app?.length || e.extra.opening_hours_osm).length;
  return { n, kw, kont, op, tillg };
}

// "operatör angiven för 12, effekt för 18 och kontakter för 19 av dem" – fälten med luckor räknas upp med den
// sämst beskrivna först; fält där alla stationer har uppgiften sägs för sig. Ett fält som är påtagligt sämre beskrivet
// än i riket (minst 15 procentenheter) får en egen jämförelse.
let RIKET_U = null;
function fullstandighet(u) {
  RIKET_U ??= uppgiftslage(ST);
  const falt = [["effekt", u.kw, RIKET_U.kw], ["kontakter", u.kont, RIKET_U.kont], ["operatör", u.op, RIKET_U.op]];
  const alla = falt.filter(([, a]) => a === u.n).map(([f]) => f);
  const delvis = falt.filter(([, a]) => a < u.n).sort((x, y) => x[1] - y[1]);
  const lst = (a) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} och ${a.at(-1)}`);
  const pr = (a, b) => Math.round((100 * a) / b);
  const delar = [];
  if (alla.length) delar.push(`alla med angiven ${lst(alla)}`);
  if (delvis.length) delar.push(`${lst(delvis.map(([f, a], i) => (i === 0 ? `${f} angiven för ${tal(a)}` : `${f} för ${tal(a)}`)))} av dem`);
  const samst = delvis.find(([, a, r]) => u.n >= 10 && pr(r, RIKET_U.n) - pr(a, u.n) >= 15);
  if (samst) delar.push(`${samst[0]} saknas alltså oftare än i landet (${pr(samst[1], u.n)} % angivna mot ${pr(samst[2], RIKET_U.n)} %)`);
  const t = u.tillg === 0 ? "ingen med uppgift om öppettider, avgift eller betalning"
    : u.tillg === u.n ? "alla med någon uppgift om öppettider, avgift eller betalning"
    : `${tal(u.tillg)} med någon uppgift om öppettider, avgift eller betalning`;
  return `${delar.join(", ")}, ${t}`;
}

/**
 * Källrad för en kommun (slag "kommun") eller ett län (slag "lan").
 * opts.laddtid: sidan visar beräknade laddtider. opts.tackning: kort notis om OpenStreetMaps täckning just här.
 */
export function kallradOmrade(x, slag, opts = {}) {
  const u = uppgiftslage(x.enheter);
  const delar = [];
  if (slag === "lan") {
    const m = x.allaKommuner?.length ?? x.kommuner.length;
    delar.push(`${tal(u.n)} registrerade laddstationer i ${x.kommuner.length === m ? (m === 1 ? "länets enda kommun" : `alla länets ${m} kommuner`) : `${x.kommuner.length} av länets ${m} kommuner`} enligt ${OSM}, uttag ${DATA_DATUM}, ${fullstandighet(u)}`);
    if (x.bilar) delar.push(`elbilar, laddhybrider och nyregistreringar ur ${TRAFA}${lastTrafa}, summerade för ${m === 1 ? "länets enda kommun" : `länets ${m} kommuner`}${x.kod ? ` (länskod ${x.kod})` : ""} och räknade i ägarens hemkommun${x.utanStation?.length ? `, även för ${x.utanStation.length === 1 ? `${x.utanStation[0].namn}, som saknar registrerad laddstation i uttaget` : `de ${x.utanStation.length} kommuner som saknar registrerad laddstation i uttaget`}` : ""}`);
  } else {
    delar.push(`${tal(u.n)} registrerade laddstationer enligt ${OSM}, uttag ${DATA_DATUM}, ${fullstandighet(u)}`);
    if (x.bilar) delar.push(`elbilar, laddhybrider och nyregistreringar ur ${TRAFA}${lastTrafa}, kommunkod ${x.kod}, räknade i ägarens hemkommun`);
  }
  if (x.folk) delar.push(`folkmängd ${tal(x.folk)} ur SCB ${FOLKMANGD_AR}`);
  if (opts.laddtid) delar.push(`laddtiderna är egen beräkning för ett batteri på 64 kWh som laddas från 10 till 80 procent i en bil som tar emot högst 150 kW`);
  if (opts.tackning) delar.push(opts.tackning);
  return `Källor för ${x.namn}: ${delar.join("; ")}.`;
}

/** Kort täckningsnotis med områdets egna siffror – bara där kartan har påtagligt färre stationer per invånare än riket. */
export function tackningsnotis(x, namn) {
  if (!x.folk) return null;
  const per = (x.enheter.length * 1e4) / x.folk, riket = (RIKET.n * 1e4) / RIKET.folk;
  if (per >= riket * 0.4) return null;
  return `i ${namn} har kartan ${tal(per, 1)} stationer per 10 000 invånare mot ${tal(riket, 1)} i riket, så här saknas sannolikt fler stationer än i landet i övrigt`;
}
