// Fakta om växten bakom de pollenslag som saknar egen lång guide (al, alm, bok, ek, gran, tall, sälg och viden).
// Arbetssätt (efter granskningen 2026-12-09): uppgifterna togs ut som en faktalista ur Naturhistoriska riksmuseets sidor,
// och texten skrevs sedan från listan i egen ordning, utgående från sajtens egna mätdata. NRM:s webbtext har ingen öppen
// licens, så inga meningar följer källans. Bara ett fåtal uppgifter per slag används, och de anges med källa.
import { REGIONER, kalenderFullFor, nogAr, startText, mmdd, datumText } from "../site.js";
import { rekord, tal } from "./fakta.js";

const NRM = "https://www.nrm.se/natur--och-miljoovervakning/pollenovervakning/pollenrapporten";
const k = (namn, sti, uppd) => ({ namn: `Naturhistoriska riksmuseet – ${namn}`, url: `${NRM}/${sti}`, uppdaterad: uppd, hamtad: "2026-12-09" });

/** Sajtens egna mätdata för ett pollenslag: första och sista ort, nordligaste ort med egna datum, flest höga dagar, rekord. */
const data = (t) => {
  const l = REGIONER.map((r) => ({ r, k: kalenderFullFor(r, t) })).filter((x) => x.k);
  if (!l.length) return null;
  // Första och sista ort väljs bland orter med minst tre giltiga år, som svaret högst upp på sidan.
  const lD = l.filter((x) => nogAr(x.k)).length >= 2 ? l.filter((x) => nogAr(x.k)) : l;
  const s = [...lD].sort((a, b) => a.k.typisk_start.localeCompare(b.k.typisk_start));
  const tidigAlla = [...l].sort((a, b) => a.k.typisk_start.localeCompare(b.k.typisk_start))[0];
  return {
    bland: tidigAlla.k.typisk_start < s[0].k.typisk_start ? " bland orterna med tre mätår" : "",
    n: l.length, forst: s[0], sist: s.at(-1),
    norr: [...l].sort((a, b) => b.r.lat - a.r.lat)[0],
    mest: [...l].sort((a, b) => b.k.dagar_over_mattlig_snitt - a.k.dagar_over_mattlig_snitt)[0],
    rek: rekord(t)[0] ?? null,
  };
};
/** "runt 3 april" eller "den 13 april 2025 och 25 mars 2026". */
/** Årtal efter ett snitt som bygger på färre än tre år: " (2025 och 2026)". */
const fa = (x) => (nogAr(x.k) ? "" : ` (${x.k.ar.map((a) => a.ar).join(" och ")})`);
const nar = (x) => startText(x.k);

const TEXT = {
  al: (d) => [
    `Alpollen fångas${d.bland} först i ${d.forst.r.namn} (${nar(d.forst)}) och sist i ${d.sist.r.namn} (${nar(d.sist)}). Två alarter förklarar en del av spridningen: gråalen kan börja blomma i januari eller februari om vintern är mild, medan klibbalen sällan blommar före mars.`,
    d.rek && `Det högsta dygnsvärdet i vårt underlag är ${tal(d.rek.varde)} korn/m³ i ${d.rek.r.namn} den ${datumText(d.rek.datum)}. Ett år med riklig alblomning kan alltså ge mycket höga halter på en enskild ort. Tidiga fynd kan också vara pollen som vinden fört hit söderifrån, där alen blommar tidigare än i Sverige.`,
    "Al och björk hör till samma familj, och en del björkallergiker märker av alen.",
  ],
  alm: (d) => [
    `I ${d.forst.r.namn} kommer almpollen först${d.bland}, ${nar(d.forst)}, och ${d.n} av de 23 mätorterna har tillräckligt med almpollen för egna datum. Det nordligaste av dem är ${d.norr.r.namn}. Där och på andra nordliga orter kommer pollenet från almar i parker och alléer; vild växer almen i lövskog i södra Sverige.`,
    `På de sydligaste mätorterna syns almpollen redan i mars, men huvuddelen av blomningen ligger i april och början av maj. Höga halter är ovanliga i mätningarna${d.mest.k.dagar_over_mattlig_snitt > 0 ? `: ingen ort har mer än ${d.mest.k.dagar_over_mattlig_snitt} dag${d.mest.k.dagar_over_mattlig_snitt === 1 ? "" : "ar"} per år över gränsen (${d.mest.r.namn})` : ""}. Almsjukan har dessutom tagit många träd. Även almpollen kan ge besvär för en del björkallergiker.`,
  ],
  bok: (d) => [
    `Bokpollen räcker till egna datum på ${d.n} mätorter, och${d.bland} kommer det tidigast i ${d.forst.r.namn} (${nar(d.forst)}). Att orterna ligger i södra Sverige är väntat: som skogsträd växer boken vild bara i Sydsverige, och planterade bokar finns upp till ungefär Uppland.`,
    d.rek && `Boken blommar i maj. Det högsta dygnsvärdet i underlaget är ${tal(d.rek.varde)} korn/m³ i ${d.rek.r.namn} den ${datumText(d.rek.datum)}.`,
  ],
  ek: (d) => [
    `Ekpollen kommer${d.bland} först i ${d.forst.r.namn} (${nar(d.forst)}) och har egna datum ända upp till ${d.norr.r.namn}. Så långt norrut är eken planterad; vild växer den främst söder om Dalälven.`,
    `I ${d.mest.r.namn} blev det i snitt ${d.mest.k.dagar_over_mattlig_snitt} dagar per år med höga halter${fa(d.mest)}, flest av alla mätorter. Ekpollen kan alltså ge flera dagar med höga halter i söder, och hur mycket det blir ett visst år beror till stor del på vädret när eken blommar.`,
    "Eken saknas i de vanligaste allergitesten. Den som får besvär i maj, när björken är på väg att blomma över, kan därför behöva fråga särskilt efter ett test för ek.",
  ],
  gran: (d) => [
    `Granen är det vanligaste trädet i svenska skogar, och granpollen räcker till egna datum på ${d.n} av 23 mätorter. Tidigast${d.bland} kommer det i ${d.forst.r.namn} (${nar(d.forst)}), och i ${d.sist.r.namn} kommer det sist (${nar(d.sist)}). Granen släpper pollen före tallen, ofta från mitten av maj.`,
    `Mängden skiljer sig mellan åren. Museet ser ett samband med kotteåren: en höst när granarna bär ovanligt många kottar har pollenhalterna samma år oftast varit höga.${d.rek ? ` Det högsta dygnsvärdet i underlaget är ${tal(d.rek.varde)} korn/m³ i ${d.rek.r.namn} den ${datumText(d.rek.datum)}.` : ""} Inget annat svenskt träd har så stora pollenkorn som granen, och allergi mot dem är ovanlig.`,
  ],
  tall: (d) => [
    `Tallen blommar rikligt nästan varje år och kommer strax efter granen. Det syns i mätningarna: ${d.mest.r.namn} har i snitt ${d.mest.k.dagar_over_mattlig_snitt} dagar per år över 100 korn/m³${fa(d.mest)}${d.rek ? `, och rekordet i underlaget är ${tal(d.rek.varde)} korn/m³ i ${d.rek.r.namn} den ${datumText(d.rek.datum)}` : ""}.`,
    `I ${d.forst.r.namn} började tallblomningen ${nar(d.forst)}${d.bland ? ", tidigast" + d.bland : ""}. Det gula dammet på bilar och utemöbler vid den tiden är till stor del tallpollen. Kornen har små luftsäckar, så efter regn kan de lägga sig som en gul rand runt pölarna. Trots mängden är allergi mot tallpollen ovanlig.`,
  ],
  "salg-och-viden": (d) => [
    `Släktet Salix har femton till tjugo arter i Sverige, och de blommar inte samtidigt: de tidigaste i mars–april, de sista är klara först i början av juni. Därför blir säsongen lång. ${d.bland ? "Bland mätorterna med tre mätår" : "På mätorterna"} kommer pollenet först i ${d.forst.r.namn} (${nar(d.forst)}) och sist i ${d.sist.r.namn} (${nar(d.sist)}).`,
    `Sälgens pollen sprids både med insekter och med vinden, och pollen från släktet kan ge allergi. ${d.mest.k.dagar_over_mattlig_snitt > 0 ? `Flest dagar med höga halter har ${d.mest.r.namn}, i snitt ${d.mest.k.dagar_over_mattlig_snitt} per år${fa(d.mest)}.` : "Ingen mätort har i snitt någon dag per år med höga halter."} För bin och humlor är sälgen en av de första källorna till pollen och nektar på våren.`,
  ],
};

const RUBRIK = { al: "Två alarter som blommar olika tidigt", alm: "Almen i parker och lövskog", bok: "Boken, ett sydligt träd", ek: "Eken och vädret", gran: "Granen och kotteåren", tall: "Tallen och det gula dammet", "salg-och-viden": "Sälg, viden och pilar" };
const KALLOR = {
  al: [k("Al", "allergiframkallande-pollen/al", "2026-02-26"), k("Liten pollenskola: al", "liten-pollenskola/liten-pollenskola-al", "2026-06-05")],
  alm: [k("Alm", "allergiframkallande-pollen/alm", "2025-02-28")],
  bok: [k("Bok", "allergiframkallande-pollen/bok", "2025-02-25")],
  ek: [k("Ek", "allergiframkallande-pollen/ek", "2025-02-25"), k("Liten pollenskola: ek", "liten-pollenskola/liten-pollenskola-ek", "2026-06-05")],
  gran: [k("Liten pollenskola: gran och tall", "liten-pollenskola/liten-pollenskola-gran-och-tall", "2026-05-25")],
  tall: [k("Liten pollenskola: gran och tall", "liten-pollenskola/liten-pollenskola-gran-och-tall", "2026-05-25")],
  "salg-och-viden": [k("Sälgar, viden och pilar", "allergiframkallande-pollen/salgar-viden-och-pilar", "2025-02-25"), k("Liten pollenskola: viden", "liten-pollenskola/liten-pollenskola-viden", "2026-06-05")],
};

/** Avsnittet om växten för ett pollenslag, eller null. */
export const typFakta = (t) => {
  const f = TEXT[t.slug], d = f && data(t);
  return d ? { rubrik: RUBRIK[t.slug], stycken: f(d).filter(Boolean), kallor: KALLOR[t.slug] } : null;
};
export const TYP_FAKTA_SLAG = Object.keys(TEXT);
