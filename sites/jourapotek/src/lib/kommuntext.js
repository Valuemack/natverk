// Text för kommunsidorna på jourapotek.se. Varje mening väljs efter kommunens egna tider, så att sidorna inte
// blir samma mening med ett nytt namn (likhetsgranskningen 2026-11-30). Inga påhittade uppgifter – allt räknas ur
// apotekens ordinarie tider och kedjornas publicerade helgtider.
import { MED_TIDER, KOMMUNER, senastVardag, oppetDag, klSlut, kl, lista, kmText, DAGAR, DAGNAMN_LITEN, efterStangning, efterOppning } from "../site.js";

const ORDTAL = ["inga", "ett", "två", "tre", "fyra", "fem", "sex", "sju", "åtta", "nio", "tio", "elva", "tolv"];
/** "tre apotek", "14 apotek" */
export const nApotek = (n) => `${n <= 12 ? ORDTAL[n] : n.toLocaleString("sv-SE")} apotek`;
const Stor = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);

// Riket: andel apotek med söndagsöppet och med öppet till minst 21 en vardag.
const R_SON = pct(MED_TIDER.filter((a) => oppetDag(a, "sun")).length, MED_TIDER.length);
const R_21 = pct(MED_TIDER.filter((a) => senastVardag(a) >= 21 * 60).length, MED_TIDER.length);
export const RIKET = { son: R_SON, sent: R_21 };

/** Ingressen: vardagskväll + söndag, formulerad efter läget i kommunen. */
export function ingress(k, { ap, vardagSist, vSen, son, dygnet, altSent }) {
  if (!ap.length) return `${k.namn} har ${nApotek(k.apotek.length)} i Läkemedelsverkets register, men inget av dem har lagt ut öppettider som vi kan läsa. Ring före besöket.`;
  let a;
  if (dygnet.length) a = `${lista(dygnet.map((x) => x.namn))} i ${k.namn} stänger aldrig – det är ett av de få apotek i landet som har öppet dygnet runt.`;
  else if (vSen >= 22 * 60) a = `Behöver du ett apotek sent i ${k.namn} är ${vardagSist.namn} rätt adress: det har öppet till ${klSlut(vSen)} på vardagskvällar.`;
  else if (vSen >= 21 * 60) a = `${vardagSist.namn} är det som ligger närmast ett jourapotek i ${k.namn}, med öppet till ${klSlut(vSen)} på vardagar.`;
  else if (vSen >= 20 * 60) a = `Klockan ${klSlut(vSen)} stänger det sista apoteket i ${k.namn} på vardagarna, ${vardagSist.namn}. Efter 21 är alla stängda.`;
  else {
    const alt = altSent?.[0], km = alt ? alt.km : Infinity;
    if (ap.length === 1 && km <= 30) a = `Kommunens enda apotek, ${vardagSist.namn}, stänger ${klSlut(vSen)}. Kvällstid är ${alt.a.namn} i ${alt.a.kommun} närmast, ungefär ${kmText(km)} bort.`;
    else if (ap.length === 1) a = `${vardagSist.namn} är ensamt i ${k.namn} och har öppet till ${klSlut(vSen)} på vardagar – efter det är det ${alt ? `${kmText(km)} till ${alt.a.kommun}` : "långt"} för den som behöver ett apotek.`;
    else if (km <= 30) a = `Inget av apoteken i ${k.namn} har kvällsöppet; sist stänger ${vardagSist.namn} ${klSlut(vSen)}. Grannkommunen ${alt.a.kommun} har ett som stänger ${klSlut(senastVardag(alt.a))}, cirka ${kmText(km)} härifrån.`;
    else a = `Klockan ${klSlut(vSen)} slår det sista apoteket i ${k.namn} igen (${vardagSist.namn}). Närmaste kvällsöppna ligger ${alt ? `${kmText(km)} bort, i ${alt.a.kommun}` : "mer än 150 km bort"}.`;
  }
  let b;
  if (!son.length) b = ap.length === 1 ? " På söndagar är apoteket stängt." : ap.length === 2 ? " Båda har stängt på söndagar." : ` På söndagar är alla ${nApotek(ap.length)} stängda.`;
  else if (son.length === ap.length && ap.length > 1) b = ` Alla har söndagsöppet, längst ${son[0].namn} som stänger ${klSlut(son[0].stanger.sun)}.`;
  else if (son.length === 1) b = ` En söndag är det bara ${son[0].namn} som håller öppet (${kl(son[0].oppnar.sun)}–${klSlut(son[0].stanger.sun)}).`;
  else b = ` ${Stor(nApotek(son.length))} av ${ap.length} har öppet på söndagar, och ${son[0].namn} är sist att stänga där, ${klSlut(son[0].stanger.sun)}.`;
  return a + b;
}

/** Hur kommunen står sig mot länet och riket. Returnerar 2–3 meningar. */
export function jamforelse(k, { ap, vardagSist, vSen, son }) {
  if (!ap.length) return [];
  const ut = [];
  const lanAp = MED_TIDER.filter((a) => a.lan === k.lan);
  const lanSist = [...lanAp].sort((x, y) => senastVardag(y) - senastVardag(x))[0];
  const lanSen = lanSist ? senastVardag(lanSist) : 0;
  const lanKort = k.lan.replace(/ län$/, "");
  if (lanSist && vSen >= lanSen) {
    const delar = KOMMUNER.filter((x) => x.lan === k.lan && x !== k && x.medTider.some((a) => senastVardag(a) >= lanSen)).map((x) => x.namn);
    ut.push(delar.length ? `Ingen i ${lanKort} har öppet senare än ${klSlut(vSen)} på vardagar – den tiden delar ${k.namn} med ${lista(delar.slice(0, 3))}${delar.length > 3 ? " med flera" : ""}.` : `${k.namn} har länets senaste vardagsapotek; ingen annan kommun i ${lanKort} har öppet efter ${klSlut(vSen)}.`);
  } else if (lanSist) {
    const diff = Math.round((lanSen - vSen) / 60);
    if (diff >= 4) ut.push(`Länets kvällsapotek finns på annat håll: ${lanSist.namn} (${lanSist.kommun}) håller öppet till ${klSlut(lanSen)}, alltså ${diff} timmar längre än något apotek här.`);
    else if (diff >= 2) ut.push(`${klSlut(lanSen)} är länets senaste stängningstid, hos ${lanSist.namn} i ${lanSist.kommun} – ${diff} timmar senare än i ${k.namn}.`);
    else ut.push(`Skillnaden mot länets senaste apotek, ${lanSist.namn} i ${lanSist.kommun} (${klSlut(lanSen)}), är bara någon timme.`);
  }
  const andel = pct(son.length, ap.length);
  if (ap.length >= 3) {
    if (andel === 0) ut.push(`Ingen söndagsöppning alls är ovanligt för en kommun med ${nApotek(ap.length)}; i landet har ${R_SON} procent av apoteken öppet på söndagar.`);
    else if (andel >= R_SON + 25) ut.push(`Här har ${andel} procent av apoteken söndagsöppet, klart över riksnivån på ${R_SON} procent.`);
    else if (andel <= R_SON - 25) ut.push(`Söndagsutbudet är tunt: ${andel} procent av apoteken har öppet, mot ${R_SON} procent i hela landet.`);
    else ut.push(`Andelen apotek med söndagsöppet, ${andel} procent, ligger i linje med riket (${R_SON} procent).`);
  }
  // Lördag mot söndag: stänger kommunen tidigare på söndagen?
  const lorSist = ap.filter((a) => oppetDag(a, "sat")).sort(efterStangning("sat"))[0];
  if (lorSist && son[0] && lorSist.stanger.sat - son[0].stanger.sun >= 120) ut.push(`Söndagen är kortare än lördagen: på lördagar går det att handla till ${klSlut(lorSist.stanger.sat)}, på söndagar bara till ${klSlut(son[0].stanger.sun)}.`);
  else if (lorSist && !son.length) ut.push(lorSist.stanger.sat <= 14 * 60
    ? `Lördagen är kort – ${klSlut(lorSist.stanger.sat)} stänger sista apoteket, och sedan är det stängt till måndag morgon.`
    : `Helgens sista chans i kommunen är lördag fram till ${klSlut(lorSist.stanger.sat)}.`);
  return ut;
}

/** Dagar med samma första/sista apotek och tider slås ihop till en rad ("mån–fre"). */
export function grupperadeDagar(ap) {
  const rader = [];
  for (const d of DAGAR) {
    const oppna = ap.filter((a) => oppetDag(a, d));
    const sist = [...oppna].sort(efterStangning(d))[0], forst = [...oppna].sort(efterOppning(d))[0];
    const nyckel = sist ? `${sist.id}|${sist.stanger[d]}|${forst.id}|${forst.oppnar[d]}` : "stangt";
    const prev = rader.at(-1);
    if (prev && prev.nyckel === nyckel) prev.dagar.push(d);
    else rader.push({ nyckel, dagar: [d], sist, forst, stanger: sist?.stanger[d], oppnar: forst?.oppnar[d] });
  }
  const kort = (d) => DAGNAMN_LITEN[d].slice(0, 3);
  return rader.map((r) => ({ ...r, etikett: Stor(r.dagar.length === 1 ? DAGNAMN_LITEN[r.dagar[0]] : `${kort(r.dagar[0])}–${kort(r.dagar.at(-1))}`) }));
}

/** Rubrik för kvällslistan. */
export function rubrikSent(k, sent, ap) {
  if (!sent.length) return "Kvällsöppet i närheten";
  if (sent.length === 1) return `${sent[0].namn}: ensam om kvällsöppet`;
  if (sent.length === ap.length) return `Samtliga ${nApotek(sent.length)} har kvällsöppet`;
  return `${Stor(nApotek(sent.length))} med öppet efter 20`;
}
export function rubrikSon(k, son, ap) {
  if (!son.length) return "Söndagsöppet närmast";
  if (son.length === 1) return `Bara ett söndagsöppet apotek`;
  if (son.length === ap.length) return `Söndagsöppet överallt i ${k.namn}`;
  return `Söndagar: ${nApotek(son.length)} av ${ap.length}`;
}
export function rubrikAlla(k, ap) {
  if (ap.length <= 1) return null;
  if (ap.length <= 4) return `Veckan för ${k.namn}s ${nApotek(ap.length)}`.replace(/ss /, "s ");
  return `Veckoschema, ${ap.length} apotek`;
}

/** Helgdagstabellens sammanfattning – en mening som säger något om de kommande dagarna. */
export function helgSammanfattning(k, helger) {
  const kanda = helger.filter((h) => h.kanda > 0);
  if (!kanda.length) return "";
  const stangda = kanda.filter((h) => !h.oppna.length).map((h) => h.h.namn.toLowerCase());
  const basta = [...kanda].sort((a, b) => b.oppna.length - a.oppna.length)[0];
  if (stangda.length === kanda.length) return `Alla apotek i ${k.namn} som har publicerat helgtider håller stängt ${lista(stangda)}. Planera hämtningen av recept före helgen.`;
  if (stangda.length) return `${Stor(lista(stangda))} är stängt i ${k.namn} enligt de tider som är publicerade. Flest öppna apotek har ${basta.h.namn.toLowerCase()} (${basta.oppna.length}).`;
  return `Någon har öppet alla de kommande helgdagarna i ${k.namn}; ${basta.h.namn.toLowerCase()} har flest öppna (${basta.oppna.length}).`;
}

/** FAQ: tre frågor valda efter vad som är intressant i just den här kommunen. */
export function fragorFor(k, { ap, vardagSist, vSen, son, dygnet, altSent, altSon, tidig, sjukhus }) {
  const f = [];
  if (dygnet.length) f.push({ fraga: `Har ${k.namn} ett apotek som är öppet dygnet runt?`, svar: `Ja, ${lista(dygnet.map((a) => `${a.namn} (${a.adress})`))}.` });
  else if (vSen >= 21 * 60) f.push({ fraga: `Vilket är jourapoteket i ${k.namn}?`, svar: `Det finns inget officiellt jourapotek i Sverige. Längst öppet i ${k.namn} har ${vardagSist.namn}, till ${klSlut(vSen)} på vardagar.` });
  else if (altSent[0]) f.push({ fraga: `Var finns närmaste kvällsöppna apotek från ${k.namn}?`, svar: `${altSent[0].a.namn} i ${altSent[0].a.kommun}, ${kmText(altSent[0].km)} fågelvägen, har öppet till ${klSlut(senastVardag(altSent[0].a))} på vardagar.` });
  if (son.length) f.push({ fraga: `Vilket apotek har öppet på söndag i ${k.namn}?`, svar: `${lista(son.slice(0, 3).map((a) => `${a.namn} (${kl(a.oppnar.sun)}–${klSlut(a.stanger.sun)})`))}${son.length > 3 ? ` och ${son.length - 3} till` : ""}.` });
  if (sjukhus.length) f.push({ fraga: `Har sjukhusapoteket i ${k.namn} längre öppet?`, svar: `${sjukhus[0].namn} har ${sjukhus[0].stanger.sun ? `öppet även på söndagar, till ${klSlut(sjukhus[0].stanger.sun)}` : `vardagsöppet till ${klSlut(senastVardag(sjukhus[0]))} och stängt på söndagar`}. Det tar emot alla kunder, inte bara patienter.` });
  else if (tidig) { const t = Math.min(...DAGAR.slice(0, 5).map((d) => tidig.oppnar[d] ?? 9999)); if (t <= 8 * 60) f.push({ fraga: `Kan jag handla på apotek före jobbet i ${k.namn}?`, svar: `Ja, ${tidig.namn} öppnar redan ${kl(t)}.` }); }
  return f;
}
