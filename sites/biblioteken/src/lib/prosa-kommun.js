// Löptexten på kommunsidan (ombyggnaden 2026-12-17): KB:s statistik för kommunen berättad med jämförelser mot riket och
// länet. Varje mening byggs av satsdelar med flera formuleringar som väljs var för sig (fast per kommunkod), och vilka
// meningar som alls finns beror på kommunens data. Därför får två kommuner nästan aldrig samma meningsbyggnad, och ingen
// byggnad står på mer än cirka 3 % av sidorna (kontrolleras med scripts/seo/kvalitet.mjs --andel 0.03).
// Inga påståenden utan siffra: allt kommer ur data/kb-statistik.json (KB, Bibliotek 2025).
import { AR, RIKET } from "./kb.js";
import { hash, t0, t1, kbKommun, kod, lista, procent, antalOrd, forsta } from "./tidning.js";

/** Väljer en formulering per satsdel. Tom sträng är ett giltigt val (delen utelämnas). */
const frasFor = (nyckel) => (id, ...delar) => delar.map((alt, i) => {
  const a = [alt].flat().filter((x) => x != null && x !== false);
  return a.length ? a[hash(`${nyckel}|${id}|${i}`) % a.length] : "";
}).join("");

const gen = (n) => (/[sxz]$/i.test(n) ? n : `${n}s`);
const pa = (s) => (/^(plats|nummer)/.test(s) ? `på ${s}` : s);
/** Plats i länet som alternativa uttryck, eller null. */
function lanAlt(p, ln) {
  if (!p || p.av < 3) return null;
  if (p.plats === 1) return [`högst i ${ln}`, `högst av kommunerna i ${ln}`, `överst bland kommunerna i ${ln}`];
  if (p.plats === p.av) return [`lägst i ${ln}`, `lägst av kommunerna i ${ln}`, `sist bland kommunerna i ${ln}`];
  return [`plats ${p.plats} av ${p.av} i ${ln}`, `plats ${p.plats} av de ${p.av} kommuner i länet som har uppgiften`];
}
/** Plats i landet som alternativa uttryck, bara när kommunen ligger i översta eller nedersta fjärdedelen. */
function landAlt(p) {
  if (!p) return null;
  const a = p.plats / p.av;
  if (a > 0.25 && a < 0.75) return null;
  const topp = a <= 0.25;
  return [
    `plats ${p.plats} av ${p.av} i landet`,
    `plats ${p.plats} av de ${p.av} kommuner som redovisat uppgiften`,
    p.plats <= 10 ? `bland de tio högsta i landet` : p.av - p.plats < 10 ? `bland de tio lägsta i landet` : topp ? `bland den översta fjärdedelen av landets kommuner` : `bland den nedersta fjärdedelen av landets kommuner`,
  ];
}
/** Jämförelse mot riket i procent, som alternativa uttryck. */
function rikAlt(v, ref, mer = "fler", mindre = "färre") {
  const p = procent(v, ref);
  if (Math.abs(p) < 4) return [`ungefär som i riket`, `i nivå med riket`, `nästan exakt rikets nivå`];
  if (p >= 80 && p <= 120) return [`nära dubbelt mot riket`, `${p} procent ${mer} än i riket`];
  if (p > 120) return [`${t1(v / ref)} gånger rikets nivå`, `${p} procent ${mer} än i riket`];
  return p > 0 ? [`${p} procent ${mer} än i riket`, `${p} procent över rikets nivå`] : [`${-p} procent ${mindre} än i riket`, `${-p} procent under rikets nivå`];
}

/** Avsnitt med löptext: [{ id, rubrik, stycken, vikt }]. */
export function kommunProsa(k, salt = "") {
  const kb = kbKommun(k);
  if (!kb) return [];
  const { r, t, lan } = kb;
  const K = k.namn, ln = lan?.namn ?? "länet";
  const f = frasFor(kod(k) + salt);
  const ut = [];
  const ytter = (p) => (p ? Math.abs(0.5 - p.plats / p.av) : 0);

  // 1. Besök och lån
  {
    const s = [];
    if (t.besok != null) {
      const la = lanAlt(kb.lanet("besok"), ln);
      s.push(f("besok",
        [`Under ${AR} registrerade biblioteken i ${K} ${t0(r.besok)} besök`, `${AR} räknade biblioteken i ${K} in ${t0(r.besok)} besök`,
          `I ${K} gjordes ${t0(r.besok)} biblioteksbesök under ${AR}`, `Sammanlagt ${t0(r.besok)} besök tog biblioteken i ${K} emot ${AR}`,
          `Besöken i ${K} summerades till ${t0(r.besok)} för ${AR}`],
        [`, vilket blir ${t1(t.besok)} per invånare`, `, eller ${t1(t.besok)} per invånare`, ` – ${t1(t.besok)} besök per invånare`, `, ${t1(t.besok)} för varje invånare`],
        rikAlt(t.besok, RIKET.besok).flatMap((x) => [`, ${x}`, `; det är ${x}`, ` (${x})`]),
        la ? la.flatMap((x) => [`, och ${pa(x)}`, `; inom länet hamnar kommunen ${pa(x)}`, `; det placerar kommunen ${pa(x)}`]) : [""],
        "."));
    }
    if (t.lan != null) {
      const ld = landAlt(kb.riket("lan"));
      const perBesok = r.besok > 0 ? r.lan_fysiska / r.besok : null;
      s.push(f("lan",
        [`Utlåningen av fysiska medier landade på ${t0(r.lan_fysiska)}`, `${forsta(t0(r.lan_fysiska))} böcker, filmer och andra fysiska medier lånades ut`,
          `På hyllorna gick ${t0(r.lan_fysiska)} fysiska medier ut som lån`, `Antalet fysiska lån blev ${t0(r.lan_fysiska)}`],
        [`, ${t1(t.lan)} per invånare`, `, alltså ${t1(t.lan)} lån per invånare`, ` – ${t1(t.lan)} per person`],
        [` mot ${t1(RIKET.lan)} i riket`, ` där riket har ${t1(RIKET.lan)}`, `; rikets snitt är ${t1(RIKET.lan)}`],
        ld ? ld.flatMap((x) => [`, ${x}`, `; det placerar kommunen ${pa(x)}`]) : [""],
        "."));
    }
    if (r.aktiva_lantagare > 0 && t.aktiva != null && t.aktiva < 90) {
      const perAktiv = r.lan_fysiska > 0 ? r.lan_fysiska / r.aktiva_lantagare : null;
      s.push(f("akt",
        [`${forsta(t0(r.aktiva_lantagare))} personer lånade minst en gång`, `Kretsen av aktiva låntagare omfattade ${t0(r.aktiva_lantagare)} personer`,
          `Minst ett lån under året gjorde ${t0(r.aktiva_lantagare)} personer`, `Som aktiva låntagare räknade KB ${t0(r.aktiva_lantagare)} personer`],
        r.aktiva_under18 > 0 ? [`, varav ${t0(r.aktiva_under18)} under 18 år`, ` (${t0(r.aktiva_under18)} av dem barn och unga)`, ""] : [""],
        [`, ${t0(t.aktiva)} procent av invånarna`, ` – ${t0(t.aktiva)} procent av befolkningen`, `, motsvarande ${t0(t.aktiva)} procent av kommunens invånare`],
        [` (riket ${t0(RIKET.aktiva)} procent)`, ` mot ${t0(RIKET.aktiva)} procent i riket`, ""],
        perAktiv ? [`; fysiska lån delat med antalet aktiva låntagare blir ${t1(perAktiv)}`, `; det blir ${t1(perAktiv)} fysiska lån per aktiv låntagare`, ""] : [""],
        "."));
    }
    if (s.length) ut.push({ id: "anvandning", vikt: Math.max(ytter(kb.riket("besok")), ytter(kb.riket("lan"))),
      rubrik: f("rub-anv", [`Så används biblioteken i ${K}`, `Besök och lån i ${K}`, `Hur flitigt ${K} lånar`, `${gen(K)} biblioteksår ${AR}`, `Lånen och besöken i ${K}`]), stycken: [s.join(" ")] });
  }

  // 2. Pengar och personal
  {
    const s = [];
    if (t.kostnad != null) {
      const ld = landAlt(kb.riket("kostnad")), la = lanAlt(kb.lanet("kostnad"), ln);
      s.push(f("kost",
        [`Driften kostade ${K} ${t1(r.driftskostnad / 1e6)} miljoner kronor`, `Kommunen lade ${t1(r.driftskostnad / 1e6)} miljoner kronor på biblioteken`,
          `${gen(K)} biblioteksbudget för driften var ${t1(r.driftskostnad / 1e6)} miljoner kronor`, `Biblioteken i ${K} kostade ${t1(r.driftskostnad / 1e6)} miljoner kronor att driva`],
        [`, ${t0(t.kostnad)} kronor per invånare`, `, eller ${t0(t.kostnad)} kronor för varje invånare`, ` – ${t0(t.kostnad)} kronor per person och år`],
        rikAlt(t.kostnad, RIKET.kostnad, "mer", "mindre").flatMap((x) => [`, ${x}`, `; det är ${x}`]),
        ld ? ld.map((x) => ` och ${pa(x)}`) : la ? la.map((x) => ` och ${pa(x)}`) : [""],
        "."));
      const perBesok = r.besok > 0 ? r.driftskostnad / r.besok : null, perLan = r.lan_fysiska > 0 ? r.driftskostnad / r.lan_fysiska : null;
      if (perBesok) s.push(f("kpb",
        [`Delat på besöken blir det ${t0(perBesok)} kronor per besök`, `Varje besök motsvarar ${t0(perBesok)} kronor i budgeten`, `Räknat per besök kostar biblioteken ${t0(perBesok)} kronor`, `Driftkostnaden blir ${t0(perBesok)} kronor per besök`, `Ett besök kostar i snitt ${t0(perBesok)} kronor`],
        perLan ? [`, och varje fysiskt lån ${t0(perLan)} kronor`, ` och varje lån ${t0(perLan)} kronor`, `; per lån blir det ${t0(perLan)} kronor`, `, medan ett lån kostar ${t0(perLan)} kronor`] : [""],
        RIKET.kostnad && RIKET.besok ? [`; i riket kostar ett besök ${t0(RIKET.kostnad / RIKET.besok)} kronor`, "", `; rikets snitt är ${t0(RIKET.kostnad / RIKET.besok)} kronor per besök`] : [""],
        "."));
    }
    const media = (r.kostnad_media ?? 0) + (r.kostnad_emedia ?? 0);
    if (media > 0 && r.kostnad_emedia > 0) {
      const andel = Math.round((r.kostnad_emedia / media) * 100);
      const rik = Math.round((RIKET.emedia / (RIKET.media + RIKET.emedia)) * 100);
      s.push(f("med",
        [`Av ${t0(media)} kronor till medier`, `Av mediebudgeten på ${t0(media)} kronor`, `Av pengarna till böcker och andra medier, ${t0(media)} kronor,`],
        [` gick ${andel} procent till e-böcker och e-ljudböcker`, ` gick ${andel} procent till e-medier`, ` användes ${andel} procent till digitala medier`],
        andel === rik ? [`, precis som i riket`, `, samma andel som i riket`] : [`; i riket är andelen ${rik} procent`, ` mot ${rik} procent i riket`, ` (riket ${rik} procent)`],
        "."));
    }
    if (r.arsverken > 0 && t.arsverken != null) {
      s.push(f("pers",
        [`Personalen motsvarade ${t1(r.arsverken)} årsverken`, `${forsta(t1(r.arsverken))} årsverken bemannade biblioteken`, `Biblioteken hade ${t1(r.arsverken)} årsverken`],
        [`, ${t1(t.arsverken)} per 10 000 invånare`, ` – ${t1(t.arsverken)} per 10 000 invånare`, `, alltså ${t1(t.arsverken)} för varje 10 000 invånare`],
        [` (riket ${t1(RIKET.arsverken)})`, ` mot ${t1(RIKET.arsverken)} i riket`, ``],
        r.besok > 0 ? [`, och varje årsverke tog emot ungefär ${t0(r.besok / r.arsverken)} besök`, `; per årsverke blir det ${t0(r.besok / r.arsverken)} besök`, ""] : [""],
        "."));
    }
    if (r.intakt_avgifter > 0 && r.invanare > 0 && r.driftskostnad > 0) {
      const promille = (r.intakt_avgifter / r.driftskostnad) * 100;
      s.push(f("avg",
        [`Avgifterna gav ${t0(r.intakt_avgifter)} kronor`, `Intäkterna från avgifter stannade på ${t0(r.intakt_avgifter)} kronor`, `${forsta(t0(r.intakt_avgifter))} kronor kom in i avgifter`, `Biblioteken i ${K} tog in ${t0(r.intakt_avgifter)} kronor i avgifter`],
        [` under ${AR}`, "", ` (${t1(r.intakt_avgifter / r.invanare)} kronor per invånare)`, ` för helåret`],
        [`, ${t1(promille)} procent av driftkostnaden`, ` – mindre än ${Math.max(1, Math.ceil(promille))} procent av kostnaden`, `, motsvarande ${t1(promille)} procent av vad driften kostar`, `; det täcker ${t1(promille)} procent av driften`, `, en andel på ${t1(promille)} procent av kostnaderna`],
        "."));
    }
    if (s.length) ut.push({ id: "pengar", vikt: ytter(kb.riket("kostnad")),
      rubrik: f("rub-peng", [`Vad biblioteken kostar ${K}`, `Pengar och personal i ${K}`, `Budgeten för ${gen(K)} bibliotek`, `Kronor och årsverken i ${K}`]), stycken: [s.join(" ")] });
  }

  // 3. Barn och program
  {
    const s = [];
    if (t.barnLan != null && r.lan_barn > 0) {
      const ld = landAlt(kb.riket("barnLan"));
      s.push(f("barn",
        [`Barn- och ungdomsböckerna lånades ut ${t0(r.lan_barn)} gånger`, `${forsta(t0(r.lan_barn))} lån gällde barn- och ungdomsböcker`, `Böcker för barn och unga stod för ${t0(r.lan_barn)} lån`, `Barnavdelningarna i ${K} lånade ut ${t0(r.lan_barn)} böcker`],
        r.invanare_0_17 > 0 ? [` till kommunens ${t0(r.invanare_0_17)} barn och unga`, "", ` under ${AR}`] : [""],
        [`, ${t1(t.barnLan)} per invånare under 18 år`, `, vilket blir ${t1(t.barnLan)} per barn`, ` – ${t1(t.barnLan)} lån för varje invånare 0–17 år`],
        ld ? ld.flatMap((x) => [`, ${x}`, `; det är ${pa(x)}`]) : [""],
        "."));
    }
    if (r.aktiviteter > 0) {
      const delar = [r.sagostunder > 0 && `${t0(r.sagostunder)} sagostunder`, r.forfattarbesok > 0 && `${t0(r.forfattarbesok)} författarbesök`, r.datakurser > 0 && `${t0(r.datakurser)} tillfällen med datahjälp`].filter(Boolean);
      const la = lanAlt(kb.lanet("aktiviteter"), ln);
      s.push(f("prog",
        [`Programmet bestod av ${t0(r.aktiviteter)} tillfällen`, `${forsta(t0(r.aktiviteter))} programpunkter stod på schemat`, `Biblioteken ordnade ${t0(r.aktiviteter)} program`, `Under året hölls ${t0(r.aktiviteter)} programtillfällen`],
        r.aktiviteter_barn > 0 ? [`, varav ${t0(r.aktiviteter_barn)} för barn och unga`, ` (${t0(r.aktiviteter_barn)} av dem för barn och unga)`] : [""],
        t.aktiviteter != null && la ? la.map((x) => `, ${t1(t.aktiviteter)} per 1 000 invånare och ${pa(x)}`) : [""],
        delar.length ? [`, bland dem ${lista(delar)}`, `; där ingick ${lista(delar)}`, ` – bland annat ${lista(delar)}`, `, och i räkningen finns ${lista(delar)}`] : [""],
        "."));
    }
    if (s.length) ut.push({ id: "barn", vikt: Math.max(ytter(kb.riket("barnLan")), 0.05),
      rubrik: f("rub-barn", [`Barnen och programmet i ${K}`, `Barnböcker och program i ${K}`, `För barn och unga`, `Sagostunder och barnlån i ${K}`]), stycken: [s.join(" ")] });
  }

  // 4. Nätet av bibliotek och öppettiderna enligt KB
  {
    const s = [];
    const delar = [
      r.bemannade > 0 && (r.bemannade === 1 ? "ett bemannat bibliotek" : `${antalOrd(r.bemannade)} bemannade bibliotek`)
        + (r.integrerade > 0 ? (r.bemannade === 1 ? " (integrerat med en skola)" : (r.integrerade >= r.bemannade ? ` (${r.bemannade === 2 ? "båda" : "alla"} integrerade med en skola)` : ` (${r.integrerade === 1 ? "ett" : antalOrd(r.integrerade)} av dem ${r.integrerade === 1 ? "integrerat" : "integrerade"} med en skola)`)) : ""),
      r.obemannade > 0 && (r.obemannade === 1 ? "ett obemannat utlåningsställe" : `${antalOrd(r.obemannade)} obemannade utlåningsställen`),
      r.bokbussar > 0 && `${antalOrd(r.bokbussar, true)} ${r.bokbussar === 1 ? "bokbuss" : "bokbussar"}${r.bokbusshallplatser > 0 ? ` med ${t0(r.bokbusshallplatser)} hållplatser` : ""}`,
    ].filter(Boolean);
    if (delar.length) s.push(f("nat",
      [`Enligt KB:s statistik hade ${K} ${lista(delar)}`, `Kommunen rapporterade ${lista(delar)} till KB`, `Biblioteksnätet i ${K} bestod av ${lista(delar)}`, `Till KB uppgav ${K} ${lista(delar)}`], "."));
    if (r.timmar_huvud > 0) {
      const mer = r.meroppet_huvud > 0 && r.meroppet_huvud <= r.timmar_huvud ? r.meroppet_huvud : 0;
      s.push(f("tim",
        [`Enligt KB hade biblioteket med längst öppettid i ${K} öppet ${t0(r.timmar_huvud)} timmar i en vanlig vecka`, `Det bibliotek i ${K} som har längst öppet rapporterade ${t0(r.timmar_huvud)} timmar i veckan till KB`, `Längst öppettid i ${K} var ${t0(r.timmar_huvud)} timmar i veckan enligt KB`],
        mer ? [` (varav ${t0(mer)} meröppna)`, ` (${t0(mer)} av dem meröppna)`] : [""],
        [` mot ${t0(RIKET.medianTimmar)} i mittenkommunen`, `, jämfört med ${t0(RIKET.medianTimmar)} i mittenkommunen`, ""],
        r.dagar_huvud > 0 ? [`, och det biblioteket höll öppet ${t0(r.dagar_huvud)} dagar under året`, `; under året blev det ${t0(r.dagar_huvud)} öppetdagar där`, ""] : [""],
        "."));
    }
    const merTot = (r.meroppet_huvud ?? 0) + (r.meroppet_ovriga ?? 0);
    if (merTot > 0) s.push(f("mer",
      [`Sammanlagt ${t0(merTot)} meröppna timmar i veckan`, `${forsta(t0(merTot))} timmar i veckan med meröppet`, `Totalt ${t0(merTot)} timmar meröppet per vecka`],
      [` fanns på kommunens bibliotek`, ` rapporterade ${K}`, ` räknade KB för ${K}`],
      [`; meröppet fanns i ${t0(MER_KOMMUNER())} av landets kommuner enligt KB`, `, och ${K} hör därmed till de ${t0(MER_KOMMUNER())} kommuner som hade meröppet`, "", ` under ${AR}`],
      "."));
    if (s.length) ut.push({ id: "natet", vikt: r.bokbussar > 0 || merTot > 100 ? 0.3 : 0.1,
      rubrik: f("rub-nat", [`Bibliotek och bokbussar i ${K}`, `Nätet av bibliotek i ${K}`, `Öppettimmar och utlåningsställen i ${K}`, `Hur nära biblioteket är`]), stycken: [s.join(" ")] });
  }

  // 5. Samlingen, e-lånen och fjärrlånen
  {
    const s = [];
    const lokDelar = [r.publika_datorer > 0 && `${t0(r.publika_datorer)} datorer för allmänheten`, r.sittplatser > 0 && `${t0(r.sittplatser)} sittplatser`].filter(Boolean);
    if (r.bestand > 0 && r.invanare > 0) s.push(f("best",
      [`Samlingarna rymde ${t0(r.bestand)} medier`, `I bestånden fanns ${t0(r.bestand)} medier`, `Hyllorna och magasinen höll ${t0(r.bestand)} medier`, `Bestånden omfattade ${t0(r.bestand)} medier`],
      [`, ${t1(r.bestand / r.invanare)} per invånare`, ` – ungefär ${t1(r.bestand / r.invanare)} för varje invånare`, ""],
      r.lan_fysiska > 0 ? [`, och varje medium lånades i snitt ${t1(r.lan_fysiska / r.bestand)} gånger`, `; omsättningen blev ${t1(r.lan_fysiska / r.bestand)} lån per medium`, ""] : [""],
      lokDelar.length ? [`, och besökarna hade tillgång till ${lista(lokDelar)}`, `; i lokalerna fanns ${lista(lokDelar)}`, `, medan lokalerna rymde ${lista(lokDelar)}`, `; KB räknar också ${lista(lokDelar)}`] : [""],
      "."));
    if (t.eLan != null && r.e_nedladdningar > 0) {
      const ld = landAlt(kb.riket("eLan"));
      s.push(f("elan",
        [`E-böcker och e-ljudböcker lånades ${t0(r.e_nedladdningar)} gånger`, `De digitala lånen uppgick till ${t0(r.e_nedladdningar)}`, `Via e-tjänsterna gjordes ${t0(r.e_nedladdningar)} lån`, `${forsta(t0(r.e_nedladdningar))} e-lån registrerades`],
        [`, ${t0(t.eLan)} per 1 000 invånare`, ` – ${t0(t.eLan)} per tusen invånare`],
        rikAlt(t.eLan, RIKET.eLan).flatMap((x) => [`, ${x}`, ` (${x})`]),
        ld ? ld.map((x) => ` och ${pa(x)}`) : [""],
        "."));
    }
    if (r.fjarrinlan > 0 || r.fjarrutlan > 0) {
      const inn = r.fjarrinlan ?? 0, utl = r.fjarrutlan ?? 0;
      s.push(inn > utl * 1.15 ? f("fj1", [`${K} lånade in fler böcker från andra bibliotek än man lånade ut`, `Fjärrlånen gick mest inåt`, `Fler fjärrlån kom till ${K} än gick därifrån`, `Inlånen från andra bibliotek var fler än utlånen i ${K}`, `${K} tog emot fler fjärrlån än kommunen skickade`, `Övervikten i fjärrlånen låg på inlån`],
        [`: ${t0(inn)} in och ${t0(utl)} ut`, ` – ${t0(inn)} fjärrinlån mot ${t0(utl)} fjärrutlån`, ` med ${t0(inn)} inlån och ${t0(utl)} utlån`, ` (${t0(inn)} in, ${t0(utl)} ut)`], t.fjarr != null ? [`, ${t1(t.fjarr)} fjärrinlån per 1 000 invånare`, "", `; i riket är det ${t1(RIKET.fjarr)} inlån per 1 000 invånare`, `; per 1 000 invånare blir det ${t1(t.fjarr)} inlån mot ${t1(RIKET.fjarr)} i riket`, `, vilket ger ${t1(t.fjarr)} inlån per 1 000 invånare`] : [""], ".")
        : utl > inn * 1.15 ? f("fj2", [`${K} skickade fler fjärrlån än man tog emot`, `Fjärrlånen gick mest utåt`, `Fler böcker skickades från ${K} till andra bibliotek än tvärtom`, `Utlånen till andra bibliotek var fler än inlånen i ${K}`, `Övervikten i fjärrlånen låg på utlån`, `${K} lånade ut mer till andra bibliotek än kommunen lånade in`],
          [`: ${t0(utl)} ut och ${t0(inn)} in`, ` – ${t0(utl)} fjärrutlån mot ${t0(inn)} fjärrinlån`, ` med ${t0(utl)} utlån och ${t0(inn)} inlån`, ` (${t0(utl)} ut, ${t0(inn)} in)`], t.fjarr != null ? [`, ${t1(t.fjarr)} fjärrinlån per 1 000 invånare`, "", `; i riket är det ${t1(RIKET.fjarr)} inlån per 1 000 invånare`, `; per 1 000 invånare blir det ${t1(t.fjarr)} inlån mot ${t1(RIKET.fjarr)} i riket`, `, vilket ger ${t1(t.fjarr)} inlån per 1 000 invånare`] : [""], ".")
        : f("fj3", [`Fjärrlånen var ungefär i balans`, `In- och utlånen mellan bibliotek var nästan lika många`, `Fjärrlånen gick nästan lika mycket åt båda hållen`],
          [`, ${t0(inn)} in och ${t0(utl)} ut`, ` med ${t0(inn)} fjärrinlån och ${t0(utl)} fjärrutlån`], t.fjarr != null ? [`, ${t1(t.fjarr)} fjärrinlån per 1 000 invånare`, "", `; i riket är det ${t1(RIKET.fjarr)} inlån per 1 000 invånare`, `; per 1 000 invånare blir det ${t1(t.fjarr)} inlån mot ${t1(RIKET.fjarr)} i riket`, `, vilket ger ${t1(t.fjarr)} inlån per 1 000 invånare`] : [""], "."));
    }
    const delar = !(r.bestand > 0 && r.invanare > 0) ? lokDelar : [];
    if (delar.length) s.push(f("lok", [`Besökarna hade tillgång till ${lista(delar)}`, `I lokalerna fanns ${lista(delar)}`, `KB:s uppgifter räknar ${lista(delar)}`, `Lokalerna rymde ${lista(delar)}`],
      r.sittplatser > 0 && r.invanare > 0 ? [`, en sittplats per ${t0(r.invanare / r.sittplatser)} invånare`, ""] : [""], "."));
    if (s.length) ut.push({ id: "samling", vikt: ytter(kb.riket("eLan")),
      rubrik: f("rub-saml", [`Samlingen och e-lånen i ${K}`, `Böcker, e-böcker och fjärrlån`, `Medierna i ${K}`, `Hyllorna och appen i ${K}`]), stycken: [s.join(" ")] });
  }
  return ut;
}

// ---- Kommunen bland grannarna i länet --------------------------------------------------------------------------
import { MATT, lanJamforelse } from "./tidning.js";
import { KAT } from "../site.js";
import { fullVecka, veckoTimmar, oppnaDagar, senast, klock, timText, tatortFor, narhetFor, hallTyp, RIKET_TIDER, platsTimmar, narmasteAnnanKommun, helgTimmar, narmasteAndra, avst, tidigast } from "./djup.js";
import { talText, tolkaIntervall, DAGAR } from "@natverk/core/katalog.js";

const INLEDNING = {
  besok: ["Räknat i besök per invånare", "I besök per invånare", "När det gäller besöken"],
  lan: ["I fysiska lån per invånare", "Räknat i utlåning per invånare", "På utlåningen"],
  kostnad: ["I kronor per invånare", "Räknat i kostnad per invånare", "På kostnadssidan"],
  eLan: ["I e-lån per 1 000 invånare", "På de digitala lånen", "Räknat i e-böcker och e-ljudböcker"],
  aktiviteter: ["I program per 1 000 invånare", "På programverksamheten", "Räknat i aktiviteter per invånare"],
};
/** Ett stycke om var kommunen står i länet på varje mått, med kommunerna närmast över och under. */
export function lanGrannarProsa(k) {
  const lan = KAT_LAN(k);
  if (!lan || lan.kommuner.length < 3) return null;
  const f = frasFor(kod(k) + "gr");
  const ln = lan.namn;
  const s = [];
  for (const m of lanJamforelse(k.lanSlug)) {
    const i = m.rader.findIndex((r) => r.namn === k.namn);
    if (i < 0 || m.rader.length < 3) continue;
    const n = m.rader.length, ov = m.rader[i - 1], un = m.rader[i + 1], topp = m.rader[0];
    const v = m.fmt(m.rader[i].v);
    const plats = i === 0 ? [`först i ${ln}`, `överst i länet`, `i topp bland länets ${n} kommuner`]
      : i === n - 1 ? [`sist i ${ln}`, `längst ned i länet`, `sist bland länets ${n} kommuner`]
      : [`på plats ${i + 1} av ${n}`, `som nummer ${i + 1} av länets ${n} kommuner`];
    const granne = ov && un ? [`, mellan ${ov.namn} (${m.fmt(ov.v)}) och ${un.namn} (${m.fmt(un.v)})`, `; närmast över ligger ${ov.namn} med ${m.fmt(ov.v)} och närmast under ${un.namn} med ${m.fmt(un.v)}`]
      : ov ? [`, efter ${ov.namn} med ${m.fmt(ov.v)}`, `; närmast före ligger ${ov.namn} (${m.fmt(ov.v)})`]
      : [`, före ${un.namn} med ${m.fmt(un.v)}`, `; tvåa är ${un.namn} med ${m.fmt(un.v)}`];
    s.push(f(m.id, INLEDNING[m.id], [` hamnar ${k.namn} `, ` ligger ${k.namn} `, ` står ${k.namn} `], plats, [` med ${v}`, ` (${v})`], granne,
      i > 1 && topp ? [`, medan ${topp.namn} leder med ${m.fmt(topp.v)}`, ""] : [""], "."));
  }
  return s.length >= 2 ? s.join(" ") : null;
}
const KAT_LAN = (k) => KAT.lan.find((l) => l.slug === k.lanSlug) ?? null;

// ---- Biblioteken ett och ett ------------------------------------------------------------------------------------
const VECKODAG = { mon: "måndagar", tue: "tisdagar", wed: "onsdagar", thu: "torsdagar", fri: "fredagar", sat: "lördagar", sun: "söndagar" };
/** En till två meningar om ett bibliotek: öppettimmar mot landet och kommunen, helger, läge och kollektivtrafik. */
export function bibMening(e, k, nyckel = "") {
  const f = frasFor(`${e.id}|${nyckel}`);
  const s = [];
  const medTider = k.enheter.filter(fullVecka);
  if (fullVecka(e)) {
    const h = veckoTimmar(e), d = oppnaDagar(e), sen = senast(e);
    const senDag = DAGAR.find((x) => (tolkaIntervall(e.oppettider?.[x]) ?? []).some(([, b]) => b === sen));
    const iKommun = medTider.length >= 2 ? medTider.filter((x) => veckoTimmar(x) > h).length + 1 : null;
    const helg = helgTimmar(e);
    s.push(f("tid",
      [`${e.namn} har öppet ${timText(h)} timmar i veckan`, `${e.namn} håller öppet ${timText(h)} timmar per vecka`, `På ${e.namn} är dörrarna öppna ${timText(h)} timmar i veckan`],
      (d === 1 ? [` på en enda dag`, `, en dag av sju`, ""] : [` fördelat på ${d} dagar`, `, ${d} dagar av sju`, ""]),
      iKommun ? (iKommun === 1 ? [`, mest i kommunen`, `, flest timmar i ${k.namn}`] : [`, plats ${iKommun} av ${medTider.length} bibliotek med kända tider i kommunen`, ` (plats ${iKommun} bland de ${medTider.length} i ${k.namn} med kända tider)`]) : [""],
      [`, mot ${timText(RIKET_TIDER.median)} för mittenbiblioteket i landet`, `; landets median är ${timText(RIKET_TIDER.median)}`, `; det ger plats ${talText(platsTimmar(h))} av ${talText(RIKET_TIDER.antal)} i landet`],
      "."));
    s.push(f("sen",
      [`Senast stänger det klockan ${klock(sen)}`, `Längst öppet är det till ${klock(sen)}`, `Som senast går det att komma in till ${klock(sen)}`, `Sista stängningen i veckan är klockan ${klock(sen)}`, sen >= 19 * 60 ? `Kvällstiden sträcker sig till ${klock(sen)}` : `Dagen slutar senast klockan ${klock(sen)}`],
      senDag ? [` på ${VECKODAG[senDag]}`, ""] : [""],
      [`, tidigast öppnar det ${klock(tidigast(e))}`, "", ` och första öppning är ${klock(tidigast(e))}`],
      helg > 0 ? [`, och helgerna ger ${timText(helg)} timmar`, `; på helgen blir det ${timText(helg)} timmar`, `, medan lördag och söndag tillsammans ger ${timText(helg)} timmar`] : e.extra?.meroppet === true ? [`, och på helgerna finns ingen bemannad tid`, `; lördag och söndag är biblioteket obemannat`] : [`, och helgerna är stängda`, `; lördag och söndag är det stängt`, `, men helgerna är stängda`],
      e.extra?.meroppet === true ? [`; med meröppet går det att komma in även utan personal`, `; meröppet gör att lånekortet öppnar dörren på fler tider`] : [""],
      "."));
  }
  const tat = tatortFor(e), hp = (narhetFor(e).hall ?? [])[0], kb = narhetFor(e).kb ?? {};
  const na = e.lat != null ? narmasteAndra(e) : null;
  if (tat || hp || kb.skol) s.push(f("lage",
    tat ? [`${e.namn} ligger i SCB:s tätort ${tat.namn} med ${talText(tat.bef)} invånare`, `${e.namn} ligger i ${tat.namn}, en tätort med ${talText(tat.bef)} invånare enligt SCB`, `${e.namn} ligger i SCB:s tätort ${tat.namn} (${talText(tat.bef)} invånare)`, `Enligt SCB:s indelning ligger ${e.namn} i tätorten ${tat.namn}, som har ${talText(tat.bef)} invånare`]
      : [`${e.namn} ligger utanför SCB:s tätorter`, `${e.namn} ligger utanför tätorterna i SCB:s indelning`],
    hp ? [`, ${hp.m} meter från ${hallTyp(hp.typ)} ${hp.namn}`, ` och närmaste ${hallTyp(hp.typ)} är ${hp.namn}, ${hp.m} meter bort`, `; ${hallTyp(hp.typ)}en ${hp.namn} ligger ${hp.m} meter bort`, `, med ${hallTyp(hp.typ)} ${hp.namn} på ${hp.m} meters avstånd`] : [""],
    na ? [`, och närmaste andra bibliotek, ${na.enhet.namn}, ligger ${avst(na.km)} bort`, `; till ${na.enhet.namn} är det ${avst(na.km)}`, ""] : [""],
    kb.skol ? [kb.skola ? `, och det delar lokal med ${kb.skola}` : `, och det fungerar också som skolbibliotek`] : [""],
    "."));
  return s.join(" ");
}

// ---- Enhetssidan: grannbiblioteken och kommunen -----------------------------------------------------------------
import { narmaste, oppetHelg } from "@natverk/core/katalog.js";
/** Meningar om de närmaste biblioteken: avstånd, timmar, helger och meröppet. */
export function grannProsa(e) {
  if (e.lat == null) return [];
  const f = frasFor(`${e.id}|gr`);
  return narmaste(e, KAT.enheter, 3, () => true, 60).map(({ enhet: x, km }, i) => {
    const h = fullVecka(x) ? veckoTimmar(x) : null;
    const sun = oppetHelg(x, "sun"), sat = oppetHelg(x, "sat");
    const egen = x.kommun === e.kommun;
    return f(`n${i}`,
      i === 0 ? [`Närmast ligger ${x.namn}, ${avst(km)} bort`, `Det närmaste andra biblioteket är ${x.namn} på ${avst(km)} avstånd`, `${avst(km)} bort finns ${x.namn}`, `Fågelvägen närmast är ${x.namn}, ${avst(km)} bort`, `Kortast avstånd, ${avst(km)}, har ${x.namn}`]
        : i === 1 ? [`Därefter kommer ${x.namn} på ${avst(km)}`, `Nästa är ${x.namn}, ${avst(km)} härifrån`, `På ${avst(km)} avstånd ligger ${x.namn}`, `Tvåa i avstånd är ${x.namn} med ${avst(km)}`, `Sedan följer ${x.namn}, ${avst(km)} bort`]
        : [`Trea i avstånd är ${x.namn}, ${avst(km)} bort`, `Lite längre bort, ${avst(km)}, finns ${x.namn}`, `${x.namn} ligger ${avst(km)} bort`, `Ett tredje alternativ är ${x.namn} på ${avst(km)}`, `Längre bort ligger ${x.namn}, ${avst(km)} härifrån`],
      x.gatuadress ? [` (${x.gatuadress})`, ""] : [""],
      egen ? [""] : [` i ${x.kommun}`, ` i grannkommunen ${x.kommun}`],
      h != null ? [`, som har öppet ${timText(h)} timmar i veckan`, ` med ${timText(h)} öppettimmar per vecka`, `, öppet ${timText(h)} timmar i veckan`] : [""],
      sun === true ? [` och söndagsöppet`, `, även på söndagar`] : sat === true ? [` och öppet på lördagar`, `, även på lördagar`] : sat === false && sun === false ? [`, men stängt på helgerna`, ` och helgstängt`] : [""],
      x.extra?.meroppet === true ? [`; där finns meröppet`, `, med meröppet`] : [""],
      ".");
  });
}
/** Kort om kommunen för en enhetssida (andra formuleringar än på kommunsidan). */
export function kommunKort(e, k) {
  const kb = kbKommun(k);
  const f = frasFor(`${e.id}|kk`);
  const n = k.enheter.length;
  const inv = kb?.t?.inv ? t0(kb.t.inv) : null;
  const s = [n === 1 ? f("antal1", [`${e.namn} är det enda folkbiblioteket i ${k.namn}`, `${k.namn} har bara ett folkbibliotek, och det är ${e.namn}`, `Kommunens enda folkbibliotek är ${e.namn}`],
      inv ? [`, för ${inv} invånare`, `; kommunen har ${inv} invånare`, ""] : [""], ".")
    : f("antal", [`I ${k.namn} finns ${n} folkbibliotek`, `${k.namn} har ${n} folkbibliotek`, `Kommunen ${k.namn} har ${n} folkbibliotek`, `${forsta(antalOrd(n))} folkbibliotek finns i ${k.namn}`],
      inv ? [`, för ${inv} invånare`, ` på ${inv} invånare`, "", ` (${inv} invånare)`] : [""],
      [`, och ${e.namn} är ett av dem`, `; ett av dem är ${e.namn}`, `, däribland ${e.namn}`, `, ${e.namn} inräknat`], ".")];
  if (kb?.t?.besok != null) s.push(f("kb",
    [`Under ${AR} gjorde kommunens invånare ${t1(kb.t.besok)} biblioteksbesök per person`, `KB:s statistik för ${AR} ger ${k.namn} ${t1(kb.t.besok)} besök per invånare`, `Räknat över hela kommunen blev det ${t1(kb.t.besok)} besök per invånare ${AR}`, `Kommunens bibliotek tog ${AR} emot ${t1(kb.t.besok)} besök per invånare`, `Per invånare räknade KB ${t1(kb.t.besok)} besök i ${k.namn} under ${AR}`],
    kb.t.lan != null ? [` och ${t1(kb.t.lan)} lån per invånare`, `, med ${t1(kb.t.lan)} fysiska lån per invånare`, `, och utlåningen blev ${t1(kb.t.lan)} per invånare`, ""] : [""],
    [`; riket har ${t1(RIKET.besok)} besök`, ` mot ${t1(RIKET.besok)} besök i riket`, ""], "."));
  return s.join(" ");
}

// ---- Grannkommunerna (även över länsgränsen) -----------------------------------------------------------------------
import { grannkommuner } from "@natverk/core/katalog.js";
/** Jämförelse med de tre närmaste kommunerna på besök, lån och kostnad per invånare. */
export function grannkommunProsa(k) {
  const mitt = kbKommun(k);
  if (!mitt) return null;
  const f = frasFor(`${kod(k)}|gk`);
  const g = grannkommuner(k, KAT.kommuner, 3).map((x) => ({ x, kb: kbKommun(x) })).filter((x) => x.kb?.t?.besok != null);
  if (g.length < 2) return null;
  const s = [];
  const namn = lista(g.map(({ x }) => x.namn));
  if (false) s.push(f("intro", [`Närmast ${k.namn} ligger ${namn}`, `Grannkommunerna närmast är ${namn}`, `Runt ${k.namn} ligger bland andra ${namn}`, `De närmaste grannarna heter ${namn}`],
    [`, och jämförelsen med dem säger mer än rikssnittet`, `, som här får stå som jämförelse`, ""], "."));
  for (const [falt, enhet, fmt] of [["besok", "besök", t1], ["lan", "lån", t1], ["kostnad", "kronor", t0]]) {
    const v = mitt.t[falt];
    if (v == null) continue;
    const rader = g.filter(({ kb }) => kb.t[falt] != null);
    if (!rader.length) continue;
    const hogre = rader.filter(({ kb }) => kb.t[falt] > v).map(({ x }) => x.namn), lagre = rader.filter(({ kb }) => kb.t[falt] <= v).map(({ x }) => x.namn);
    const tal = rader.map(({ x, kb }) => `${x.namn} ${fmt(kb.t[falt])}`).join(", ");
    s.push(f(falt,
      falt === "besok" ? [`I besök per invånare har ${k.namn} ${t1(v)}`, `${k.namn} når ${t1(v)} besök per invånare`] : falt === "lan" ? [`Utlåningen per invånare är ${t1(v)} i ${k.namn}`, `${k.namn} lånar ut ${t1(v)} fysiska medier per invånare`] : [`Kostnaden är ${t0(v)} kronor per invånare i ${k.namn}`, `${k.namn} betalar ${t0(v)} kronor per invånare`],
      [` mot ${tal}`, ` (grannarna: ${tal})`],
      !hogre.length ? [`, mest av de ${antalOrd(rader.length + 1)}`, `, högst i jämförelsen`] : !lagre.length ? [`, minst av de ${antalOrd(rader.length + 1)}`, `, lägst i jämförelsen`] : [`; högre ligger ${lista(hogre)}`, `, där ${lista(hogre)} ligger över`],
      "."));
  }
  return s.length >= 2 ? s.join(" ") : null;
}

// ---- Enhetssidan: orterna utan eget bibliotek och hållplatserna -------------------------------------------------
import { NARHET } from "./djup.js";
const UTAN = new Map();
for (const lista of Object.values(NARHET.kommuner ?? {})) for (const t of lista) if (t.narmast?.id) (UTAN.get(t.narmast.id) ?? UTAN.set(t.narmast.id, []).get(t.narmast.id)).push(t);
/** Tätorter utan eget bibliotek där det här är närmaste bibliotek (SCB-tätorter, fågelvägen). */
export function omgivningProsa(e, salt = "") {
  const f = frasFor(`${e.id}|om${salt}`);
  const s = [];
  const orter = (UTAN.get(e.id) ?? []).sort((a, b) => b.bef - a.bef);
  if (orter.length) {
    const namn = orter.slice(0, 6).map((t) => `${t.namn} (${talText(t.bef)} invånare, ${avst(t.narmast.km)})`);
    const summa = orter.reduce((a, t) => a + t.bef, 0);
    s.push(f("utan",
      [`För ${orter.length === 1 ? "tätorten" : `${orter.length} tätorter`} utan eget bibliotek är ${e.namn} det närmaste`, `${e.namn} är närmaste bibliotek för ${orter.length === 1 ? "en tätort" : `${orter.length} tätorter`} som saknar eget`, `Närmast för invånarna i ${orter.length === 1 ? "en ort" : `${orter.length} orter`} utan bibliotek är ${e.namn}`, (orter.length === 1 ? `En närbelägen tätort saknar bibliotek, och därifrån är ${e.namn} närmast` : `Ingen bibliotekslokal finns i ${orter.length} närbelägna tätorter, och för dem är ${e.namn} närmast`), `Den som bor i ${orter.length === 1 ? "en tätort" : `någon av ${orter.length} tätorter`} utan bibliotek har ${e.namn} som närmaste`],
      [`: ${lista(namn)}`, ` – ${lista(namn)}`, `, nämligen ${lista(namn)}`, `; det gäller ${lista(namn)}`],
      orter.length > 1 ? [`, sammanlagt ${talText(summa)} invånare`, ""] : [""], "."));
  }
  const hall = (narhetFor(e).hall ?? []).slice(0, 4);
  if (hall.length >= 2) s.push(f("hall",
    [`Inom 600 meter finns ${hall.length} hållplatser`, `Kollektivtrafiken har ${hall.length} hållplatser inom gångavstånd`, `Runt biblioteket ligger ${hall.length} hållplatser inom 600 meter`],
    [`: ${lista(hall.map((h) => `${h.namn} (${hallTyp(h.typ)}, ${h.m} m)`))}`],
    "."));
  return s.join(" ");
}

// ---- När biblioteket har stängt (ersätter tabellen Behov/Närmaste/Avstånd, samma uppgifter) ----------------------
const BEHOV_ORD = { lor: "lördagar", son: "söndagar", kvall: "kvällar på vardagar", mer: "meröppet" };
/** alt: djup.alternativ(e). Behov med samma närmaste bibliotek slås ihop till en mening. */
export function altProsa(e, alt) {
  const grupper = [];
  for (const a of alt) { const g = grupper.find((x) => x.enhet === a.enhet); if (g) g.behov.push(a.id); else grupper.push({ enhet: a.enhet, km: a.km, behov: [a.id] }); }
  const f = frasFor(`${e.id}|alt`);
  return grupper.map((g, i) => {
    const oppet = g.behov.filter((b) => b !== "mer").map((b) => BEHOV_ORD[b]);
    const mer = g.behov.includes("mer");
    const vad = [oppet.length ? `öppet ${lista(oppet)}` : "", mer ? "meröppet" : ""].filter(Boolean).join(" och ");
    const var_ = `${g.enhet.namn}${g.enhet.kommun !== e.kommun ? ` i ${g.enhet.kommun}` : ""}`;
    return f(`g${i}`,
      [`Närmast med ${vad} är ${var_}`, `Den som behöver ${vad} har närmast till ${var_}`, `För ${vad} är ${var_} det närmaste alternativet`, `${var_} är närmaste bibliotek med ${vad}`],
      [`, ${avst(g.km)} fågelvägen`, ` (${avst(g.km)} bort)`, `, på ${avst(g.km)} avstånd`], ".");
  });
}

// ---- Jämnstora kommuner (KB 2025): kommunen bland de 20 som ligger närmast i folkmängd ---------------------------
import { kbRad as kbRadJ, nyckeltal as nyckeltalJ } from "./kb.js";
const ALLA_NT = KAT.kommuner.map((k) => ({ k, nt: nyckeltalJ(kbRadJ(k.namn)) })).filter((x) => x.nt);
/** { grupp: [{k, nt}] sorterad på folkmängd, egen, stycken: [...] } eller null. */
export function jamnstora(k, antal = 20) {
  const egen = ALLA_NT.find((x) => x.k === k);
  if (!egen) return null;
  const lg = Math.log(egen.nt.inv);
  const grupp = [...ALLA_NT.filter((x) => x !== egen).sort((a, b) => Math.abs(Math.log(a.nt.inv) - lg) - Math.abs(Math.log(b.nt.inv) - lg)).slice(0, antal), egen]
    .sort((a, b) => b.nt.inv - a.nt.inv);
  const f = frasFor(`${k.id ?? k.slug}|js`);
  const andra = grupp.filter((x) => x !== egen);
  const minst = andra.at(-1), storst = andra[0];
  const st = [];
  st.push(f("in",
    [`Här jämförs ${k.namn} med kommunerna närmast i folkmängd`, `Jämförelsegruppen för ${k.namn} väljs efter folkmängd`, `${k.namn} med ${talText(egen.nt.inv)} invånare ställs här mot kommuner med liknande folkmängd`, `Gruppen nedan är kommunerna som ligger närmast ${k.namn} i invånarantal`, `Utöver riket och länet jämförs ${k.namn} med kommuner nära i folkmängd`, `Här står ${k.namn} bredvid kommunerna närmast i storlek`, `Som jämförelse används de kommuner som ligger närmast ${k.namn} i folkmängd`, `Jämförelsen här gäller kommuner nära ${k.namn} i folkmängd`],
    [`: de ${antal} som ligger närmast i folkmängd, från ${minst.k.namn} med ${talText(minst.nt.inv)} till ${storst.k.namn} med ${talText(storst.nt.inv)} invånare`, ` – gruppen är de ${antal} kommuner som ligger närmast i invånarantal, mellan ${talText(minst.nt.inv)} (${minst.k.namn}) och ${talText(storst.nt.inv)} (${storst.k.namn})`, `, och gruppen omfattar ${antal} andra kommuner med ${talText(minst.nt.inv)}–${talText(storst.nt.inv)} invånare, minst ${minst.k.namn} och störst ${storst.k.namn}`, `; i urvalet ingår ${antal} andra kommuner, där ${storst.k.namn} är störst (${talText(storst.nt.inv)}) och ${minst.k.namn} minst (${talText(minst.nt.inv)})`, ` – ${antal} kommuner mellan ${minst.k.namn} (${talText(minst.nt.inv)}) och ${storst.k.namn} (${talText(storst.nt.inv)})`, `, alltså ${antal} kommuner från ${talText(minst.nt.inv)} till ${talText(storst.nt.inv)} invånare`],
    ["", ` enligt KB:s folkmängdsuppgift`, `, alla med KB-siffror för ${AR}`], "."));
  const MATT_J = [...MATT.map((m) => (m.id === "kostnad" ? { ...m, fmt: t0 } : m)),
    { id: "aktiva", kort: "andel aktiva låntagare", fmt: (x) => `${t1(x)} procent`, har: (x) => `en andel aktiva låntagare på ${t1(x)} procent` },
    { id: "barnLan", kort: "barnlån per invånare 0–17 år", fmt: t1 }];
  MATT_J.forEach((m, i) => {
    const v = grupp.filter((x) => x.nt[m.id] != null).sort((a, b) => b.nt[m.id] - a.nt[m.id]);
    const p = v.indexOf(egen);
    if (p < 0 || v.length < 5) return;
    const hog = v[0] === egen ? v[1] : v[0], lag = v.at(-1) === egen ? v.at(-2) : v.at(-1);
    const plats = p === 0 ? `högst av ${v.length}` : p === v.length - 1 ? `lägst av ${v.length}` : `plats ${p + 1} av ${v.length}`;
    const paPlats = p === 0 || p === v.length - 1 ? plats : `på ${plats}`;
    const har = m.har ? m.har(egen.nt[m.id]) : `${m.fmt(egen.nt[m.id])} ${m.kort}`;
    st.push(f(`m${i}`,
      [`I ${m.kort} hamnar ${k.namn} ${paPlats} med ${m.fmt(egen.nt[m.id])}`, `${k.namn} har ${har}, ${plats} i gruppen`, `Räknat i ${m.kort} (${m.fmt(egen.nt[m.id])}) blir det ${plats}`, `Med ${har} ligger ${k.namn} ${paPlats}`, `${forsta(m.kort)}: ${m.fmt(egen.nt[m.id])} för ${k.namn}, ${plats}`, `För ${m.kort} blir utfallet ${m.fmt(egen.nt[m.id])}, ${plats}`],
      p === 0 ? [`, före ${hog.k.namn} med ${m.fmt(hog.nt[m.id])}`, `; närmast efter kommer ${hog.k.namn} (${m.fmt(hog.nt[m.id])})`]
        : [`, där ${hog.k.namn} har mest med ${m.fmt(hog.nt[m.id])}`, `; ${hog.k.namn} toppar med ${m.fmt(hog.nt[m.id])}`, ` medan ${hog.k.namn} leder med ${m.fmt(hog.nt[m.id])}`, `; högst i gruppen är ${hog.k.namn} (${m.fmt(hog.nt[m.id])})`],
      p === v.length - 1 ? [""] : [` och ${lag.k.namn} minst med ${m.fmt(lag.nt[m.id])}`, `; lägst är ${lag.k.namn} (${m.fmt(lag.nt[m.id])})`, "", `, och i botten ligger ${lag.k.namn} med ${m.fmt(lag.nt[m.id])}`], "."));
  });
  return { grupp, egen, stycken: st };
}

/** Antal kommuner med meröppna timmar enligt KB (för meningen om meröppet). */
let _mer = null;
function MER_KOMMUNER() { return _mer ??= KAT.kommuner.filter((k) => { const r = kbRadJ(k.namn); return r && (r.meroppet_huvud ?? 0) + (r.meroppet_ovriga ?? 0) > 0; }).length; }
