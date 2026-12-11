// Det som sticker ut i varje län, valt med kandidatmeningar och trösklar mot riket och de andra länen.
// Varje kandidat har en typ (en meningsform) och en familj (samma sorts uppgift för olika åtgärder).
// En typ står på högst EN länssida och en familj på högst två, så att ingen mening står i samma form på
// många sidor (granskning 2026-12-10: högst ca 3 % av sidtypens sidor). Varje län får de 2–4 kandidater som
// avviker mest; ett län utan tydliga avvikelser får färre meningar – vi fyller aldrig ut.
// Allt räknas ur samma data som resten av sajten: TLV:s kommunpriser (december 2024), Folktandvårdens
// prislistor och klinikregistret (1177 Vårdguiden, OpenStreetMap och klinikernas prislistor).
import { LAN, RANG, RANG_INDEX, RIKS, KOMMUNATGARDER, kr, kommunPris, median, ref } from "./priser.js";
import { FTV_LAN, klinikerILan, harTider, oppenSent, oppenHelg } from "./kliniker.js";
import { REGIONER, privataPriser, iReg } from "./regioner.js";
import { betala } from "./rakna.js";
import { lanText } from "./lantext.js";

const TAK_TYP = 1, TAK_FAMILJ = 2, MAX = 4;
const NAMN = { "101": "en basundersökning", "705": "en fyllning med två ytor", "503": "en rotfyllning med tre kanaler", "800": "en tandkrona" };
// Åtgärder i Folktandvårdens prislistor som jämförs mellan regionerna (samma urval som tabellen på länssidan).
const FTV_NAMN = {
  "101": "en basundersökning hos tandläkare", "111": "en basundersökning hos tandhygienist", "207": "förebyggande tandstensborttagning",
  "705": "en fyllning med två ytor på en kindtand", "706": "en fyllning med tre eller fler ytor", "503": "en rotfyllning med tre kanaler",
  "401": "att dra ut en tand", "404": "kirurgisk tandborttagning", "800": "en tandstödd krona", "601": "en bettskena", "828": "en hel överkäksprotes",
};
const pct = (a, b) => Math.round(((a - b) / b) * 100);
const andel = (a, b) => Math.round((a / b) * 100);
const lista = (v) => (v.length < 2 ? v.join("") : `${v.slice(0, -1).join(", ")} och ${v.at(-1)}`);

const lanSidor = LAN.filter((l) => l.href);
// Jämförelser "av alla län" görs mot alla län, Gotland inräknat (Gotland har ingen egen sida men ingår i jämförelsen).
const ALLA = LAN;
const lanMed = (nr) => ALLA.filter((l) => l.median[nr]).sort((a, b) => a.median[nr] - b.median[nr]);
const spann = (l, nr) => { const v = l.kommuner.map((k) => k.atgarder[nr]?.median).filter(Boolean); return v.length > 1 ? Math.max(...v) - Math.min(...v) : 0; };

// Mottagningarna per län: öppettider och Folktandvårdens andel.
const mott = new Map(ALLA.map((l) => {
  const ks = klinikerILan(l.kort), tider = ks.filter(harTider);
  const perKommun = {};
  for (const k of ks) perKommun[k.kommun] = (perKommun[k.kommun] ?? 0) + 1;
  const storst = Object.entries(perKommun).sort((a, b) => b[1] - a[1])[0];
  return [l, { antal: ks.length, ftv: ks.filter((k) => k.ftv).length, tider: tider.length, sent: tider.filter(oppenSent).length, lor: tider.filter((k) => oppenHelg(k, "sat")).length, storst }];
}));
const rangPa = (f) => [...ALLA].filter((l) => f(l) != null).sort((a, b) => f(b) - f(a));
// Ensam först eller sist: ingen annan har samma värde (annars är "mest/minst av alla" inte sant).
const ensamForst = (r, f, l) => r[0] === l && (r.length < 2 || f(r[1]) !== f(l));
const ensamSist = (r, f, l) => r.at(-1) === l && (r.length < 2 || f(r.at(-2)) !== f(l));
// Andelar räknas för alla län med minst fem mottagningar med kända tider, så att Gotland (8) ingår.
const sentAndel = (l) => { const m = mott.get(l); return m.tider >= 5 ? m.sent / m.tider : null; };
const lorAndel = (l) => { const m = mott.get(l); return m.tider >= 5 ? m.lor / m.tider : null; };
const ftvAndel = (l) => { const m = mott.get(l); return m.antal >= 10 ? m.ftv / m.antal : null; };

// Folktandvårdens lista i länet mot de andra regionernas.
const regionJmf = (kort, nr) => {
  const egen = FTV_LAN[kort]?.priser?.[nr];
  const alla = REGIONER.filter((r) => r.priser[nr]).map((r) => r.priser[nr]);
  if (!egen || alla.length < 10) return null;
  return { egen, antal: alla.length, lagre: alla.filter((p) => p < egen).length, hogre: alla.filter((p) => p > egen).length, med: median(alla) };
};
// Åtgärder där regionens pris är lägst (eller delat lägst) respektive högst av alla regioner, minst 3 % från medianen.
const ytterlagen = (kort, sida) => Object.keys(FTV_NAMN).filter((nr) => { const j = regionJmf(kort, nr); return j && (sida < 0 ? j.lagre === 0 && pct(j.egen, j.med) <= -3 : j.hogre === 0 && pct(j.egen, j.med) >= 3); });
const flestYtter = (sida) => Math.max(...REGIONER.map((r) => ytterlagen(r.kort, sida).length));
const ftvUnderMed = (l) => { const v = Object.keys(FTV_NAMN).map((nr) => regionJmf(l.kort, nr)).filter(Boolean); return v.length >= 8 ? v.filter((x) => x.egen < x.med).length / v.length : null; };

// Rotfyllning + krona till kommunens medianpris, egenkostnad för en 40-åring (samma beräkning som tabellen på sidan).
const paket = (l) => l.kommuner.filter((k) => k.atgarder["503"]?.median && k.atgarder["800"]?.median).map((k) => {
  const pris = { "503": k.atgarder["503"].median, "800": k.atgarder["800"].median };
  return { k, egen: betala({ koder: ["503", "800"], alder: 40, pris, ste: "ingen" }) };
}).sort((a, b) => a.egen - b.egen);
const paketSpann = (l) => { const p = paket(l); return p.length > 2 ? p.at(-1).egen - p[0].egen : null; };

function kandidater(l) {
  const ut = [];
  // amne: vad meningen handlar om (t.ex. Folktandvårdens pris för 111), ett eller flera – samma ämne står bara en gång per sida.
  const add = (familj, typ, poang, text, amne = typ) => ut.push({ familj, typ, poang, text, amne });
  const kort = l.kort;

  // TLV:s kommunpriser: landets ytterlägen, länets placering och spridningen inom länet.
  for (const { nr } of KOMMUNATGARDER) {
    const n = NAMN[nr], rang = RANG[nr], lm = lanMed(nr);
    const forst = rang[0], sist = rang.at(-1);
    // Lika värden: alla kommuner med landets lägsta (högsta) median delar platsen, och meningen säger det.
    const v = (k) => k.atgarder[nr].median;
    const lagstaGrupp = rang.filter((k) => v(k) === v(forst)), hogstaGrupp = rang.filter((k) => v(k) === v(sist));
    const egnaL = lagstaGrupp.filter((k) => k.lan === kort), egnaH = hogstaGrupp.filter((k) => k.lan === kort);
    const andra = (grupp, egna) => { const o = grupp.filter((k) => !egna.includes(k)); return o.length <= 2 ? lista(o.map((k) => k.namn)) : `${o.length} kommuner i andra län`; };
    if (egnaL.length) add("billigast", `billigast-${nr}`, 100, lagstaGrupp.length === 1
      ? `${forst.namn} har landets lägsta medianpris för ${n}: ${kr(v(forst))}, mot riksmedianen ${kr(RIKS[nr])}.`
      : egnaL.length === lagstaGrupp.length
        ? `${lista(egnaL.map((k) => k.namn))} delar landets lägsta medianpris för ${n}, ${kr(v(forst))}.`
        : `${lista(egnaL.map((k) => k.namn))} delar landets lägsta medianpris för ${n}, ${kr(v(forst))}, med ${andra(lagstaGrupp, egnaL)}.`, `kp-${nr}`);
    if (egnaH.length) add("dyrast", `dyrast-${nr}`, 98, hogstaGrupp.length === 1
      ? `Ingen kommun i Sverige hade högre medianpris för ${n} än ${sist.namn}, ${kr(v(sist))}.`
      : `${lista(egnaH.map((k) => k.namn))} delar landets högsta medianpris för ${n}, ${kr(v(sist))}${egnaH.length < hogstaGrupp.length ? `, med ${andra(hogstaGrupp, egnaH)}` : ""}.`, `kp-${nr}`);
    const plats = lm.indexOf(l) + 1;
    const lv = (x) => x.median[nr];
    if (plats === 1 && lm.length > 1 && lv(lm[1]) === lv(l)) { /* delad plats – ingen mening */ }
    else if (plats === 1) add("lanbillig", `lanbillig-${nr}`, 90, `Räknat som median av kommunerna är ${l.namn} det län där ${n} kostar minst: ${kr(l.median[nr])}.`, `kp-${nr}`);
    if (plats === lm.length && lm.length > 1 && lv(lm.at(-2)) !== lv(l)) add("landyr", `landyr-${nr}`, 88, `Inget län har högre kommunmedian för ${n} än ${l.namn}, där den ligger på ${kr(l.median[nr])}.`, `kp-${nr}`);
    // Störst skillnad mellan billigaste och dyraste mottagning inom en och samma kommun, i hela landet.
    const inom = Object.values(rang).filter((k) => k.atgarder[nr].hogst && k.atgarder[nr].lagst).sort((a, b) => (b.atgarder[nr].hogst - b.atgarder[nr].lagst) - (a.atgarder[nr].hogst - a.atgarder[nr].lagst))[0];
    if (inom?.lan === kort) add("inomspann", `inomspann-${nr}`, 85, `Inom en och samma kommun är skillnaden för ${n} störst i ${inom.namn}: billigaste mottagningen tog ${kr(inom.atgarder[nr].lagst)} och dyraste ${kr(inom.atgarder[nr].hogst)}, mer än i någon annan kommun i landet.`);
    const sp = spann(l, nr), spRang = [...lanSidor].sort((a, b) => spann(b, nr) - spann(a, nr)).indexOf(l);
    const ks = l.kommuner.filter((k) => k.atgarder[nr]?.median).sort((a, b) => a.atgarder[nr].median - b.atgarder[nr].median);
    if (ks.length > 1 && spRang < 4) add("spann", `spann-${nr}`, 70 - spRang, `För ${n} skiljer det ${kr(sp)} mellan kommunernas medianpriser i länet – från ${kr(ks[0].atgarder[nr].median)} i ${ks[0].namn} till ${kr(ks.at(-1).atgarder[nr].median)} i ${ks.at(-1).namn}.`);
    if (ks.length >= 3 && ks.at(-1).atgarder[nr].median <= RIKS[nr] * 0.98) add("allaunder", `allaunder-${nr}`, 58 + ks.length, `Samtliga ${ks.length} kommuner i länet med TLV-uppgifter hade ett medianpris för ${n} under riksmedianen (${kr(RIKS[nr])}); även den högsta kommunmedianen stannade på ${kr(ks.at(-1).atgarder[nr].median)}.`, `kp-${nr}`);
    if (ks.length >= 3 && ks[0].atgarder[nr].median >= RIKS[nr] * 1.02) add("allaover", `allaover-${nr}`, 58 + ks.length, `Ingen av länets ${ks.length} kommuner med TLV-uppgifter kom under riksmedianen för ${n}; även den lägsta kommunmedianen låg på ${kr(ks[0].atgarder[nr].median)} mot ${kr(RIKS[nr])}.`, `kp-${nr}`);
    // Samma medianpris i de flesta kommunerna (oftast Folktandvårdens regionpris som slår igenom).
    const vanl = Object.entries(ks.reduce((o, k) => ((o[k.atgarder[nr].median] = (o[k.atgarder[nr].median] ?? 0) + 1), o), {})).sort((a, b) => b[1] - a[1])[0];
    if (ks.length >= 4 && vanl && vanl[1] / ks.length >= 0.6) add("likapris", `likapris-${nr}`, 55 + andel(vanl[1], ks.length) / 4, `I ${vanl[1]} av länets ${ks.length} kommuner med TLV-uppgifter var medianpriset för ${n} exakt detsamma: ${kr(+vanl[0])}.`);
    // En kommun i länet bland landets fem billigaste eller dyraste (men inte först/sist, det har egna meningar).
    // Plats räknas med lika värden: plats = 1 + antalet kommuner med strikt lägre pris. Kommuner som delar
    // landets lägsta eller högsta pris har redan meningen ovan.
    const platsL = (k) => rang.filter((x) => v(x) < v(k)).length + 1, hogreAn = (k) => rang.filter((x) => v(x) > v(k)).length;
    const topp = rang.find((k) => k.lan === kort && v(k) !== v(forst) && platsL(k) <= 5);
    const botten = [...rang].reverse().find((k) => k.lan === kort && v(k) !== v(sist) && hogreAn(k) <= 4);
    if (topp) add("topp", `topp-${nr}`, 62 - platsL(topp), `${topp.namn} hör till landets billigaste kommuner för ${n}: bara ${platsL(topp) - 1} av ${rang.length} kommuner hade lägre medianpris än ${kr(v(topp))}.`);
    if (botten) add("botten", `botten-${nr}`, 62 - hogreAn(botten), `Bara ${hogreAn(botten)} av landets ${rang.length} kommuner hade högre medianpris för ${n} än ${botten.namn}, där det låg på ${kr(v(botten))}.`);
    // De flesta (men inte alla) kommunerna på samma sida om riksmedianen.
    const under = ks.filter((k) => k.atgarder[nr].median < RIKS[nr]).length, over = ks.filter((k) => k.atgarder[nr].median > RIKS[nr]).length;
    if (ks.length >= 4 && under < ks.length && under / ks.length >= 0.75) add("mest-under", `mest-under-${nr}`, 48 + andel(under, ks.length) / 10, `${under} av länets ${ks.length} kommuner med TLV-uppgifter hade lägre medianpris för ${n} än riksmedianen, ${kr(RIKS[nr])}.`, `kp-${nr}`);
    if (ks.length >= 4 && over < ks.length && over / ks.length >= 0.75) add("mest-over", `mest-over-${nr}`, 48 + andel(over, ks.length) / 10, `För ${n} låg ${over} av ${ks.length} kommuner i länet över riksmedianens ${kr(RIKS[nr])}.`, `kp-${nr}`);
    if (plats > 1 && plats < lm.length) {
      const diff = l.median[nr] - RIKS[nr];
      if (Math.abs(diff) / RIKS[nr] > 0.04) add(diff < 0 ? "mot-riket-under" : "mot-riket-over", `mot-riket-${nr}-${diff < 0 ? "under" : "over"}`, 40 + Math.abs(diff) / RIKS[nr] * 100, diff < 0
        ? `Kommunmedianen för ${n} är ${kr(-diff)} lägre i ${l.namn} än riksmedianen.`
        : `I ${l.namn} ligger kommunmedianen för ${n} ${kr(diff)} över riksmedianen.`, `kp-${nr}`);
    }
  }
  const idx = l.kommuner.map((k) => kommunPris(k.namn)).filter((k) => k?.index != null).sort((a, b) => a.index - b.index);
  if (RANG_INDEX[0].lan === kort && RANG_INDEX[1].index !== RANG_INDEX[0].index) add("index-lagst", "index-lagst", 99, `Vägt över de fyra behandlingarna har ${RANG_INDEX[0].namn} det lägsta prisindexet av landets ${RANG_INDEX.length} kommuner med TLV-priser, ${String(RANG_INDEX[0].index).replace(".", ",")} där 100 är riksmedianen.`);
  if (RANG_INDEX.at(-1).lan === kort && RANG_INDEX.at(-2).index !== RANG_INDEX.at(-1).index) add("index-hogst", "index-hogst", 97, `Högst prisindex i hela landet har ${RANG_INDEX.at(-1).namn}: ${String(RANG_INDEX.at(-1).index).replace(".", ",")}, alltså i snitt ${Math.round(RANG_INDEX.at(-1).index - 100)} procent över riksmedianen för de fyra behandlingarna.`);
  if (idx.length > 2) add("index-lan", "index-lan", 30, `Vägt över alla fyra behandlingarna är ${idx[0].namn} billigast i länet och ${idx.at(-1).namn} dyrast.`);

  // Rotfyllning + krona: skillnaden i egenkostnad mellan billigaste och dyraste kommun.
  const ps = paketSpann(l), psRang = rangPa(paketSpann).indexOf(l);
  if (ps && psRang >= 0 && psRang < 2 && rangPa(paketSpann).filter((x) => paketSpann(x) === ps).length === 1) { const p = paket(l); add("paket", `paket-${psRang}`, 66 - psRang, psRang === 0
    ? `Rotfyllning och krona till kommunernas medianpris kostar en 40-åring ${kr(p[0].egen)} i ${p[0].k.namn} men ${kr(p.at(-1).egen)} i ${p.at(-1).k.namn} – den största skillnaden inom något län.`
    : `Mellan ${p[0].k.namn} och ${p.at(-1).k.namn} skiljer det ${kr(ps)} i vad en 40-åring själv betalar för rotfyllning plus krona till kommunernas medianpris, näst mest bland länen.`); }

  // Folktandvårdens prislista i länet mot de andra regionernas och mot TLV:s referenspris.
  const ftv = FTV_LAN[kort];
  if (ftv?.priser && Object.keys(ftv.priser).length) {
    for (const nr of Object.keys(FTV_NAMN)) {
      const j = regionJmf(kort, nr); if (!j) continue;
      const d = pct(j.egen, j.med);
      const bas = j.antal < REGIONER.length ? `de ${j.antal} regioner som anger ett pris för ${FTV_NAMN[nr]}` : `de ${j.antal} regionerna med publicerad prislista`;
      const likaR = j.antal - j.lagre - j.hogre - 1;
      if (j.lagre === 0 && likaR <= 1 && d <= -3) add("ftv-billigast", `ftv-billigast-${nr}`, 70 + Math.abs(d), `Ingen av ${bas} tar mindre${j.antal < REGIONER.length ? "" : ` för ${FTV_NAMN[nr]}`} än Folktandvården ${iReg(kort)}: ${kr(j.egen)}, mot ${kr(j.med)} i regionernas median${likaR ? `; ${likaR === 1 ? "en region till tar" : `${likaR} regioner till tar`} lika mycket` : ""}.`, `ftv-${nr}`);
      if (j.lagre === 1 && d <= -3) add("ftv-nara-lag", `ftv-nara-lag-${nr}`, 52 + Math.abs(d), `Bara en region tar mindre än Folktandvården ${iReg(kort)} för ${FTV_NAMN[nr]}; här kostar det ${kr(j.egen)}, ${Math.abs(d)} % under regionernas median.`, `ftv-${nr}`);
      if (j.hogre === 1 && d >= 3) add("ftv-nara-hog", `ftv-nara-hog-${nr}`, 52 + d, `Näst dyrast bland ${j.antal} regioner för ${FTV_NAMN[nr]} är Folktandvården ${iReg(kort)}, ${kr(j.egen)} eller ${d} % över medianen.`, `ftv-${nr}`);
      if (j.hogre === 0 && d >= 3) add("ftv-dyrast", `ftv-dyrast-${nr}`, 70 + d, `Folktandvården ${iReg(kort)} ${likaR ? "delar" : "har"} den högsta prislappen bland ${bas}, ${kr(j.egen)}, att jämföra med regionernas median ${kr(j.med)}.`, `ftv-${nr}`);
    }
    for (const sida of [-1, 1]) {
      const v = ytterlagen(kort, sida);
      // Andra regioner med lika många ytterlägen nämns i meningen i stället för att påstå "ingen annan".
      const sammaAntal = REGIONER.filter((r) => r.kort !== kort && ytterlagen(r.kort, sida).length === v.length).map((r) => r.kort);
      const vlista = lista(v.map((nr) => `${FTV_NAMN[nr]} (${kr(ftv.priser[nr])})`));
      if (v.length >= 2 && v.length === flestYtter(sida)) add("ftv-flest", `ftv-flest-${sida < 0 ? "billig" : "dyr"}`, 84 + v.length, sida < 0
        ? `För ${v.length} av de ${Object.keys(FTV_NAMN).length} åtgärder vi jämför tar ingen region mindre än Folktandvården ${iReg(kort)}: ${vlista}.`
        : sammaAntal.length
          ? `Folktandvården ${iReg(kort)} är, liksom ${lista(sammaAntal)}, dyrast i landet på ${v.length} av de ${Object.keys(FTV_NAMN).length} jämförda åtgärderna: ${vlista}.`
          : `Ingen annan region har så många av de jämförda åtgärderna som dyrast i landet som Folktandvården ${iReg(kort)}, ${v.length} stycken: ${vlista}.`, ["ftv-flest", ...v.map((nr) => `ftv-${nr}`)]);
    }
    // Den åtgärd där länets pris avviker mest från referenspriset (2026).
    const avv = Object.keys(FTV_NAMN).filter((nr) => ftv.priser[nr] && ref(nr)?.allman).map((nr) => ({ nr, d: pct(ftv.priser[nr], ref(nr).allman) })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d))[0];
    if (avv && avv.d >= 25) add("ftv-ref-over", `ftv-ref-over-${avv.nr}`, 45 + avv.d / 2, `Folktandvårdens pris för ${FTV_NAMN[avv.nr]} ligger ${avv.d} % över TLV:s referenspris för 2026: ${kr(ftv.priser[avv.nr])} mot ${kr(ref(avv.nr).allman)}, och mellanskillnaden betalar patienten själv.`, `ftv-${avv.nr}`);
    if (avv && avv.d <= -8) add("ftv-ref-under", `ftv-ref-under-${avv.nr}`, 45 + Math.abs(avv.d), `För ${FTV_NAMN[avv.nr]} tar Folktandvården här ${kr(ftv.priser[avv.nr])}, ${Math.abs(avv.d)} % under TLV:s referenspris på ${kr(ref(avv.nr).allman)}.`, `ftv-${avv.nr}`);
    const b = regionJmf(kort, "101");
    if (b && b.lagre > 0 && b.hogre > 0 && (b.lagre <= 2 || b.hogre <= 2)) add("ftv-plats", `ftv-plats-${b.lagre <= 2 ? "lag" : "hog"}`, 60, b.lagre <= 2
      ? `Basundersökningen hos Folktandvården ${iReg(kort)}, ${kr(b.egen)}, är bland de billigaste i landet: bara ${b.lagre} av ${b.antal} regioner tar mindre.`
      : `Bara ${b.hogre} av ${b.antal} regioner tar mer än Folktandvården ${iReg(kort)} för en basundersökning hos tandläkare, ${kr(b.egen)}.`, "ftv-101");
    const u = ftvUnderMed(l), uRang = rangPa(ftvUnderMed);
    if (u != null && ensamForst(uRang, ftvUnderMed, l)) add("ftv-jmf", "ftv-jmf-billig", 72, `Folktandvården ${iReg(kort)} ligger under regionernas median för ${u === 1 ? "samtliga jämförda åtgärder" : `${andel(u, 1)} procent av de jämförda åtgärderna`} – högst andel av alla regioner med publicerad prislista.`);
    if (u != null && ensamSist(uRang, ftvUnderMed, l)) add("ftv-jmf", "ftv-jmf-dyr", 72, `Bland regionerna med publicerad prislista är det Folktandvården ${iReg(kort)} som oftast ligger över regionernas median: ${u === 0 ? "ingen" : `bara ${andel(u, 1)} procent`} av de jämförda åtgärderna kostar mindre än mitten.`);
    if (ftv.galler_fran && ftv.galler_fran < "2026") add("ftv-lista", "ftv-lista-gammal", 80, `Folktandvårdens senaste publicerade prislista ${iReg(kort)} gäller från ${ftv.galler_fran}, medan övriga regioners listor gäller för 2026; priserna kan alltså ha ändrats utan att en ny lista lagts ut.`);
  }

  // Privata kliniker med publicerade priser i länet (koden står på prislistan) mot Folktandvårdens pris.
  const priv = privataPriser(["101"]).filter((x) => x.k.lan === kort);
  if (priv.length >= 3 && ftv?.priser?.["101"]) {
    const m = median(priv.map((x) => x.pris)), d = m - ftv.priser["101"];
    if (Math.abs(d) >= 50) add("privat-ftv", "privat-ftv-101", 64, `De ${priv.length} privata klinikerna i länet som publicerar ett pris för basundersökning tar i median ${kr(m)}, ${kr(Math.abs(d))} ${d > 0 ? "mer" : "mindre"} än Folktandvårdens ${kr(ftv.priser["101"])}.`);
    if (priv.length >= 4) add("privat-spann", "privat-spann-101", 62, `Bland de privata klinikerna med publicerade priser har ${priv[0].k.namn} i ${priv[0].k.kommun} den lägsta basundersökningen (${kr(priv[0].pris)}) och ${priv.at(-1).k.namn} i ${priv.at(-1).k.kommun} den högsta (${kr(priv.at(-1).pris)}).`);
  }

  // Mottagningarna: öppettider och Folktandvårdens andel, mot de andra länen.
  const mo = mott.get(l);
  const sR = rangPa(sentAndel), lR = rangPa(lorAndel), fR = rangPa(ftvAndel);
  if (ensamForst(sR, sentAndel, l)) add("sent", "sent-hog", 74, `${mo.sent} av länets ${mo.tider} mottagningar med kända öppettider har öppet efter klockan 17 minst en vardag, ${andel(mo.sent, mo.tider)} procent – den största andelen bland länen.`);
  if (ensamSist(sR, sentAndel, l)) add("sent", "sent-lag", 74, `Kvällsöppet är ovanligt här: bara ${mo.sent} av ${mo.tider} mottagningar med kända tider stänger senare än 17.00 någon vardag, lägst andel av alla län.`);
  if (ensamForst(lR, lorAndel, l)) add("lor", "lor-hog", 73, `Lördagsöppet har ${mo.lor} av ${mo.tider} mottagningar med kända öppettider, ${andel(mo.lor, mo.tider)} procent, vilket är mer än i något annat län.`);
  if (ensamForst(fR, ftvAndel, l)) add("ftvandel", "ftvandel-hog", 71, `Folktandvården driver ${mo.ftv} av länets ${mo.antal} mottagningar i registret (${andel(mo.ftv, mo.antal)} procent), den högsta andelen i landet.`);
  if (ensamSist(fR, ftvAndel, l)) add("ftvandel", "ftvandel-lag", 71, `Här är privattandvården störst: bara ${mo.ftv} av ${mo.antal} mottagningar (${andel(mo.ftv, mo.antal)} procent) tillhör Folktandvården, lägst andel av länen.`);
  if (mo.storst && mo.antal >= 20 && mo.storst[1] / mo.antal >= 0.4) add("koncentration", "koncentration", 40 + andel(mo.storst[1], mo.antal) / 2, `${andel(mo.storst[1], mo.antal)} procent av länets mottagningar ligger i ${mo.storst[0]} (${mo.storst[1]} av ${mo.antal}).`);

  // Kommuner där Folktandvården är den enda mottagningen i registret.
  const perKommun = Object.groupBy(klinikerILan(kort), (k) => k.kommun);
  const enda = Object.entries(perKommun).filter(([, ks]) => ks.every((k) => k.ftv)).map(([n]) => n).sort((a, b) => a.localeCompare(b, "sv"));
  const endaRang = rangPa((x) => { const pk = Object.values(Object.groupBy(klinikerILan(x.kort), (k) => k.kommun)); return pk.length >= 4 ? pk.filter((ks) => ks.every((k) => k.ftv)).length / pk.length : null; }).indexOf(l);
  if (enda.length >= 3 && endaRang >= 0 && endaRang < 2) add("endaftv", `endaftv-${endaRang}`, 63 - endaRang, endaRang === 0
    ? `I ${enda.length} av länets kommuner – ${lista(enda)} – är Folktandvården den enda tandvårdsmottagningen i registret, en större andel av kommunerna än i något annat län.`
    : `Folktandvården är ensam om tandvården i ${lista(enda)}; där finns ingen privat mottagning i registret, och priset följer regionens prislista.`);

  // Kommuner där TLV inte redovisar några priser.
  const utan = [...new Set(klinikerILan(kort).map((x) => x.kommun))].filter((namn) => !l.kommuner.some((k) => k.namn === namn)).sort((a, b) => a.localeCompare(b, "sv"));
  if (utan.length >= 2) add("utanpris", "utanpris", 50 + utan.length * 3, `TLV:s kommunstatistik saknar priser för ${utan.length} kommuner i länet där det finns mottagningar – ${lista(utan)} – så där visar vi bara klinikerna.`);
  // Dubblettfilter: en kandidat som upprepar en uppgift som länets egen text redan säger stryks, så att samma sak
  // inte står två gånger på sidan. Upprepning = samma kronbelopp, samma "N av M", eller samma jämförelse (samma
  // behandling mot riksmedianen, mot andra regioner eller samma sorts öppettider) i en och samma mening.
  const lt = lanText(l), egenText = lt ? [lt.inledning, ...lt.stycken].join(" ").replace(/<[^>]+>/g, "") : "";
  const belopp = (t) => [...t.matchAll(/(\d(?:\d|[\s  ](?=\d))*)[\s  ]kr/g)].map((m) => m[1].replace(/\D/g, "")).filter((x) => +x >= 100);
  const egnaBelopp = new Set(belopp(egenText));
  const antalPar = (t) => [...t.matchAll(/(\d+) av (?:länets |landets )?(\d+)/g)].map((m) => `${m[1]}/${m[2]}`);
  const egnaPar = new Set(antalPar(egenText));
  const egnaMeningar = egenText.split(/(?<=[.!?])\s+/);
  const ORD = { "101": /undersökning/i, "111": /hygienist/i, "207": /tandsten/i, "705": /(?<!rot)fyllning/i, "706": /(?<!rot)fyllning/i, "503": /rotfyllning/i,
    "401": /dra ut|uttagning/i, "404": /kirurgisk/i, "800": /(?<!implantatstödd )krona|kronan/i, "601": /bettskena/i, "828": /protes/i, "103": /akut/i };
  const sammaMening = (...re) => egnaMeningar.some((m) => re.every((r) => r.test(m)));
  const jamforelse = (c) => [c.amne].flat().some((a) => {
    const [typ, nr] = String(a).split("-");
    if (typ === "kp" && ORD[nr]) return sammaMening(ORD[nr], /riksmedian|landets mitt|lägst av alla län|alla län/i);
    if (typ === "ftv" && ORD[nr]) return sammaMening(ORD[nr], /Folktandvård|region/i);
    return false;
  }) || (/^lor/.test(c.typ) && /lördagsöppet/i.test(egenText)) || (/^sent/.test(c.typ) && /kvällsöppet|efter 17/i.test(egenText))
    || (/^index-/.test(c.typ) && RANG_INDEX.some((k) => k.lan === kort && c.text.includes(k.namn) && sammaMening(new RegExp(k.namn), /index|plats/i)));
  const upprepar = (c) => belopp(c.text).some((b) => egnaBelopp.has(b)) || antalPar(c.text).some((p) => egnaPar.has(p)) || jamforelse(c);
  return ut.filter((c) => !upprepar(c)).sort((a, b) => b.poang - a.poang);
}

// Fördela: i varje runda väljer länen i tur och ordning sin starkaste lediga kandidat (det län vars bästa
// kandidat avviker mest väljer först). Högst MAX meningar per län, en typ på en sida, en familj på två.
const typ = new Map(), familj = new Map();
export const LANFAKTA = new Map(lanSidor.map((l) => [l.kort, []]));
const kand = new Map(lanSidor.map((l) => [l, kandidater(l)]));
const ledig = (c) => (typ.get(c.typ) ?? 0) < TAK_TYP && (familj.get(c.familj) ?? 0) < TAK_FAMILJ;
// Samma ämne eller samma familj står bara en gång per sida.
const amnen = (c) => [c.amne].flat();
// Kronbelopp (minst 100 kr) i en mening – två valda meningar på samma sida får inte citera samma belopp.
const beloppI = (t) => [...t.matchAll(/(\d(?:\d|[\s  ](?=\d))*)[\s  ]kr/g)].map((m) => m[1].replace(/\D/g, "")).filter((x) => +x >= 100);
const sammaBelopp = (a, b) => beloppI(a.text).some((x) => beloppI(b.text).includes(x));
const passar = (l, c) => ledig(c) && !LANFAKTA.get(l.kort).some((v) => v === c || v.familj === c.familj || amnen(v).some((a) => amnen(c).includes(a)) || sammaBelopp(v, c));
for (let runda = 0; runda < MAX; runda++) {
  const ordning = lanSidor.map((l) => ({ l, c: kand.get(l).find((c) => passar(l, c)) })).filter((x) => x.c).sort((a, b) => b.c.poang - a.c.poang);
  for (const { l } of ordning) {
    const c = kand.get(l).find((c) => passar(l, c));
    if (!c) continue;
    LANFAKTA.get(l.kort).push(c);
    typ.set(c.typ, (typ.get(c.typ) ?? 0) + 1);
    familj.set(c.familj, (familj.get(c.familj) ?? 0) + 1);
  }
}
// Utjämning: ett län med färre än två meningar får ta över en familjeplats från ett län som har minst tre.
for (const l of lanSidor) {
  const valda = LANFAKTA.get(l.kort);
  for (const c of kand.get(l)) {
    if (valda.length >= 2) break;
    if ((typ.get(c.typ) ?? 0) >= TAK_TYP || valda.some((v) => v.familj === c.familj || amnen(v).some((a) => amnen(c).includes(a)) || sammaBelopp(v, c))) continue;
    const givare = lanSidor.find((x) => x !== l && LANFAKTA.get(x.kort).length >= 3 && LANFAKTA.get(x.kort).some((v) => v.familj === c.familj));
    if (!givare) continue;
    const g = LANFAKTA.get(givare.kort), bort = g.find((v) => v.familj === c.familj);
    g.splice(g.indexOf(bort), 1); typ.set(bort.typ, typ.get(bort.typ) - 1);
    valda.push(c); typ.set(c.typ, (typ.get(c.typ) ?? 0) + 1);
  }
}
