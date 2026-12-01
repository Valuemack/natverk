// Datadriven analystext för kommunsidorna (förskolor.nu). Varje mening bygger på kommunens egna värden i
// Skolverkets kommunala jämförelsetal och sajtens katalog: placering bland landets kommuner, jämförelse med länet
// och riket, riktmärket för barngrupper, kommunal mot enskild regi och huvudmän/inriktningar i kommunen.
// All synlig text här är förskolor.nu:s egen – inget ligger i packages/core.
import { RIKET, KAT, statFor } from "./site.js";
import { KOMMUNSTAT, RIKTMARKE } from "./guider.js";

const tal = (v, d = 1) => Number(v).toLocaleString("sv-SE", { maximumFractionDigits: d, minimumFractionDigits: 0 });
const pct = (v, d = 0) => `${tal(v, d)} procent`;
const gen = (x) => (/[sxz]$/i.test(x) ? x : `${x}s`);

/** Placering: 1 = lägst värde när lagstForst, annars högst. */
const RANG = {};
function rang(falt, k, lagstForst) {
  const key = `${falt}:${lagstForst}`;
  RANG[key] ??= KOMMUNSTAT.filter((x) => x.s[falt] != null).sort((a, b) => (lagstForst ? a.s[falt] - b.s[falt] : b.s[falt] - a.s[falt]));
  const lista = RANG[key];
  const i = lista.findIndex((x) => x.k.slug === k.slug);
  return i < 0 ? null : { r: i + 1, n: lista.length };
}
const LANV = {};
function lanVarde(falt, lanSlug) {
  const key = `${falt}:${lanSlug}`;
  if (!(key in LANV)) {
    const rader = KOMMUNSTAT.filter((x) => x.k.lanSlug === lanSlug && x.s[falt] != null && x.s.barn_inskrivna);
    const vikt = rader.reduce((a, x) => a + x.s.barn_inskrivna, 0);
    LANV[key] = vikt && rader.length > 1 ? rader.reduce((a, x) => a + x.s[falt] * x.s.barn_inskrivna, 0) / vikt : null;
  }
  return LANV[key];
}
/** Ord för placeringen: [superlativ, komparativ] för början respektive slutet av listan. */
function lage({ r, n }, [forstSup, forstKomp], [sistSup, sistKomp], vad) {
  const q = r / n;
  if (q <= 0.1) return `bland de tio procent av kommunerna som har ${forstSup} ${vad}`;
  if (q <= 0.35) return `${forstKomp} ${vad} än i de flesta kommuner`;
  if (q >= 0.9) return `bland de tio procent av kommunerna som har ${sistSup} ${vad}`;
  if (q >= 0.65) return `${sistKomp} ${vad} än i de flesta kommuner`;
  return "nära mitten bland landets kommuner";
}
const diff = (a, b, enhet, fler = "fler", farre = "färre") => {
  const d = a - b;
  if (Math.abs(d) < 0.05) return `lika många ${enhet} som`;
  return `${tal(Math.abs(d))} ${enhet} ${d > 0 ? fler : farre} än`;
};

/** Returnerar avsnitt [{ id, rubrik, stycken: [html] }] för kommunen, bara de som har data. */
export function kommunAnalys(k) {
  const s = statFor(k);
  const R = RIKET;
  if (!s || !R) return [];
  const lan = KAT.lan.find((l) => l.slug === k.lanSlug);
  const lnamn = lan?.namn ?? "länet";
  const ut = [];

  // 1. Barngrupper
  if (s.barn_per_grupp != null) {
    const p = rang("barn_per_grupp", k, true);
    const lv = lanVarde("barn_per_grupp", k.lanSlug);
    const st = [];
    st.push(`I ${k.namn} går i snitt <strong>${tal(s.barn_per_grupp)} barn per barngrupp</strong>. Det placerar kommunen på plats ${p.r} av ${p.n} när kommunerna ordnas från minst till störst grupper, ${lage(p, ["minst", "mindre"], ["störst", "större"], "barngrupper")}. Riksgenomsnittet är ${tal(R.barn_per_grupp)}${lv != null ? `, och i ${lnamn} är snittet ${tal(lv)}, alltså ${diff(s.barn_per_grupp, lv, "barn")} länet` : ""}.`);
    const r13 = s.barn_per_grupp_1_3_ar, r45 = s.barn_per_grupp_4_5_ar;
    if (r13 != null || r45 != null) {
      const delar = [];
      if (r13 != null) delar.push(`grupperna med barn upp till tre år i snitt ${tal(r13)} barn, ${r13 > RIKTMARKE.yngre[1] ? `${tal(r13 - RIKTMARKE.yngre[1])} över` : "inom"} Skolverkets riktmärke på 6–12`);
      if (r45 != null) delar.push(`grupperna med fyra- och femåringar ${tal(r45)}, ${r45 > RIKTMARKE.aldre[1] ? `${tal(r45 - RIKTMARKE.aldre[1])} över` : "inom"} riktmärket 9–15`);
      const over = (r13 != null && r13 > RIKTMARKE.yngre[1]) || (r45 != null && r45 > RIKTMARKE.aldre[1]);
      st.push(`Uppdelat på ålder har ${delar.join(", och ")}. ${over ? "Riktmärket är inte juridiskt bindande. Skolverket motiverar det med att barnen bara ska behöva hantera ett begränsat antal relationer under dagen." : "Snittet ligger alltså inom riktmärket, även om enskilda grupper kan vara större."}`);
    }
    if (s.barn_per_grupp_enskild != null && s.barn_per_grupp_kommunal != null) {
      const d = s.barn_per_grupp_enskild - s.barn_per_grupp_kommunal;
      st.push(Math.abs(d) < 0.5
        ? `Kommunala och fristående förskolor har ungefär lika stora grupper här, ${tal(s.barn_per_grupp_kommunal)} respektive ${tal(s.barn_per_grupp_enskild)} barn.`
        : `De ${d < 0 ? "fristående" : "kommunala"} förskolorna har mindre grupper: ${tal(Math.min(s.barn_per_grupp_kommunal, s.barn_per_grupp_enskild))} barn mot ${tal(Math.max(s.barn_per_grupp_kommunal, s.barn_per_grupp_enskild))} i de ${d < 0 ? "kommunala" : "fristående"}.${d < 0 ? "" : " Det är tvärtom mot riket, där de fristående har något mindre grupper."}`);
    }
    ut.push({ id: "barngrupper", rubrik: `Barngrupperna i ${k.namn}`, stycken: st });
  }

  // 2. Personal och förskollärare
  if (s.andel_forskollarexamen != null) {
    const p = rang("andel_forskollarexamen", k, false);
    const lv = lanVarde("andel_forskollarexamen", k.lanSlug);
    const st = [];
    st.push(`<strong>${pct(s.andel_forskollarexamen)}</strong> av heltidstjänsterna i ${gen(k.namn)} förskolor har förskollärarexamen. Det är plats ${p.r} av ${p.n}, räknat från högst andel, och ${lage(p, ["högst", "högre"], ["lägst", "lägre"], "andel förskollärare")}. I riket är andelen ${pct(R.andel_forskollarexamen)}${lv != null ? ` och i ${lnamn} ${pct(lv)}` : ""}.${s.andel_forskollarlegitimation != null ? ` Andelen med förskollärarlegitimation är ${pct(s.andel_forskollarlegitimation, 1)}.` : ""}`);
    if (s.andel_forskollarexamen_enskild != null && s.andel_forskollarexamen_kommunal != null) {
      const d = s.andel_forskollarexamen_kommunal - s.andel_forskollarexamen_enskild;
      st.push(Math.abs(d) < 3
        ? `Skillnaden mellan kommunala (${pct(s.andel_forskollarexamen_kommunal)}) och fristående förskolor (${pct(s.andel_forskollarexamen_enskild)}) är liten i ${k.namn}.`
        : `I de kommunala förskolorna har ${pct(s.andel_forskollarexamen_kommunal)} förskollärarexamen och i de fristående ${pct(s.andel_forskollarexamen_enskild)}, en skillnad på ${tal(Math.abs(d), 0)} procentenheter${d > 0 ? "" : " till de friståendes fördel"}.`);
    }
    if (s.barn_per_heltidstjanst != null) {
      const pb = rang("barn_per_heltidstjanst", k, true);
      const perFsk = s.andel_forskollarexamen > 0 ? s.barn_per_heltidstjanst / (s.andel_forskollarexamen / 100) : null;
      const perFskR = R.barn_per_heltidstjanst / (R.andel_forskollarexamen / 100);
      st.push(`Det går ${tal(s.barn_per_heltidstjanst)} barn på varje heltidstjänst (riket ${tal(R.barn_per_heltidstjanst)}, plats ${pb.r} av ${pb.n} räknat från lägst).${perFsk ? ` Räknar man bara tjänster med förskollärarexamen blir det ungefär ${tal(perFsk, 0)} barn per förskollärare, mot ${tal(perFskR, 0)} i riket.` : ""}`);
    }
    ut.push({ id: "personal", rubrik: `Förskollärare och personal i ${k.namn}`, stycken: st });
  }

  // 3. Kommunal eller fristående
  {
    const st = [];
    const STATLIG = /^Sameskolstyrelsen/;
    const sameS = k.enheter.filter((e) => STATLIG.test(e.kedja ?? ""));
    const fr = k.enheter.filter((e) => e.typ !== "kommunal förskola" && !STATLIG.test(e.kedja ?? ""));
    const ek = s.forskoleenheter_kommunal, ee = s.forskoleenheter_enskild;
    const sameText = sameS.length ? `${sameS.length === 1 ? "En förskola" : `${sameS.length} förskolor`} i katalogen drivs av Sameskolstyrelsen, som är en statlig myndighet och alltså varken kommunal eller fristående.` : null;
    if (!ee && !fr.length) {
      st.push(`Skolverket räknar ${tal(ek, 0)} kommunala förskoleenheter i ${k.namn} och ingen med enskild huvudman, så den som vill ha en fristående förskola får söka i en grannkommun.`);
      if (sameText) st.push(sameText);
    } else {
      const p = s.andel_barn_enskild_regi ? rang("andel_barn_enskild_regi", k, false) : null;
      st.push(`Skolverket räknar ${tal(ek, 0)} kommunala och ${tal(ee, 0)} enskilda förskoleenheter i ${k.namn}.${p ? ` ${pct(s.andel_barn_enskild_regi, 1)} av barnen går i förskola med enskild huvudman, jämfört med ${pct(R.andel_barn_enskild_regi, 1)} i riket. Det är plats ${p.r} av ${p.n} räknat från högst andel.` : ""}`);
      if (sameText) st.push(sameText);
      const hm = Object.entries(fr.reduce((m, e) => { const h = e.kedja && e.kedja !== e.namn ? e.kedja : null; if (h) m[h] = (m[h] || 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1]);
      if (hm[0] && hm[0][1] >= 2) st.push(`Största fristående huvudman i katalogen är ${hm[0][0]} med ${hm[0][1]} av ${fr.length} fristående förskolor${hm[1] && hm[1][1] >= 2 ? `, följd av ${hm[1][0]} med ${hm[1][1]}` : ""}.`);
      else if (fr.length >= 3) st.push(`De ${fr.length} fristående förskolorna i katalogen drivs av olika huvudmän – ingen har mer än en förskola i kommunen.`);
    }
    const inr = {};
    for (const e of k.enheter) for (const i of [].concat(e.extra?.inriktning ?? [])) inr[i] = (inr[i] || 0) + 1;
    const inrL = Object.entries(inr).sort((a, b) => b[1] - a[1]);
    const INR = { Föräldrakooperativ: "föräldrakooperativ", Personalkooperativ: "personalkooperativ", Kristen: "med kristen profil", Islamisk: "med islamisk profil", Judisk: "med judisk profil", Musikprofil: "med musikprofil", Språkprofil: "med språkprofil", Ridprofil: "med ridprofil", "Reggio Emilia": "med Reggio Emilia-inspiration" };
    const FORM = { Naturförskola: ["naturförskola", "naturförskolor"], Montessori: ["montessoriförskola", "montessoriförskolor"], Waldorf: ["waldorfförskola", "waldorfförskolor"], "I Ur och Skur": ["I Ur och Skur-förskola", "I Ur och Skur-förskolor"] };
    const inrText = (i, c) => FORM[i] ? FORM[i][c === 1 ? 0 : 1] : INR[i] ?? `med inriktningen ${i}`;
    if (inrL.length) st.push(`Av namnen att döma finns här ${inrL.map(([i, c]) => `${c} ${inrText(i, c)}`).join(", ").replace(/, ([^,]*)$/, " och $1")}. Fler kan arbeta med en särskild pedagogik utan att det syns i namnet.`);
    ut.push({ id: "huvudman", rubrik: `Kommunal eller fristående förskola i ${k.namn}`, stycken: st });
  }

  // 4. Inskrivna barn
  if (s.barn_inskrivna != null) {
    const st = [];
    const enh = (s.forskoleenheter_kommunal ?? 0) + (s.forskoleenheter_enskild ?? 0);
    const snitt = enh ? s.barn_inskrivna / enh : null;
    const snittR = R.barn_inskrivna / ((R.forskoleenheter_kommunal ?? 0) + (R.forskoleenheter_enskild ?? 0));
    let t = `Hösten ${s.ar} var ${tal(s.barn_inskrivna, 0)} barn inskrivna i förskolan i ${k.namn}.`;
    if (s.andel_barn_1_5_inskrivna != null) {
      const p = rang("andel_barn_1_5_inskrivna", k, false);
      t += ` Det motsvarar ${pct(s.andel_barn_1_5_inskrivna, 1)} av alla barn mellan ett och fem år i kommunen, mot ${pct(R.andel_barn_1_5_inskrivna)} i riket (plats ${p.r} av ${p.n}).`;
    }
    if (snitt) t += ` I snitt går ${tal(snitt, 0)} barn på varje förskoleenhet, ${snitt > snittR * 1.15 ? "större enheter än" : snitt < snittR * 0.85 ? "mindre enheter än" : "ungefär som"} rikssnittet på ${tal(snittR, 0)}.`;
    st.push(t);
    ut.push({ id: "inskrivna", rubrik: `Hur många barn går i förskola i ${k.namn}?`, stycken: st });
  }
  return ut;
}
