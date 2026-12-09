// Gemensamma räknehjälpare för sidorna: egenkostnad, scenarier och korta åtgärdsnamn.
// Alla belopp kommer från ref() (TLV) och stod.js (Försäkringskassans regler) – samma siffra överallt.
import { ref, kr, procent, RIKS, RANG, KP_PERIOD, REF_NASTA } from "./priser.js";
import { beraknaKostnad, atbBelopp, steKod } from "./stod.js";

/**
 * Vad patienten betalar för koder till referenspris (eller egna priser i pris{nr}).
 * alder = ålder man fyller under året, redan = belopp redan i högkostnadsskyddet, bidrag (std: årets ATB),
 * ste = räkna med särskild tandvårdsersättning för de koder som kan ingå (std: ja för "ja", nej för "framtand").
 */
export function betala({ koder, alder, redan = 0, bidrag, pris = {}, ar = 2026, ste = "auto" }) {
  const rader = koder.map((nr) => {
    const r = ref(nr), refP = ar === 2027 ? r.nasta ?? r.allman : r.allman;
    const k = steKod(nr);
    return { pris: pris[nr] ?? refP, ref: refP, antal: 1, ste: ste === "auto" ? k === "ja" : ste === "alla" ? k !== "nej" : false };
  });
  return beraknaKostnad({ rader, alder, redan, bidrag: bidrag ?? atbBelopp(alder, ar) }).betala;
}

export const summa = (koder, falt = "allman") => koder.reduce((s, nr) => s + (ref(nr)?.[falt] ?? 0), 0);
export const R = (nr) => { const r = ref(nr); if (!r) throw new Error(`Okänd åtgärd ${nr}`); return r; };

/** Hjälpobjektet som texterna i behandlingar.js får. */
export const X = { R, kr, pct: procent, summa, betala, RIKS, RANG, KP_PERIOD, REF_NASTA };

// Korta namn (högst fem ord) för tabeller som visas på flera sidor – TLV:s fullständiga namn står på /priser/.
export const KORT = {
  "101": "Basundersökning, tandläkare", "103": "Akut undersökning, tandläkare", "107": "Omfattande undersökning",
  "108": "Utredning med undersökning", "111": "Basundersökning, tandhygienist", "112": "Hygienistundersökning med fickstatus",
  "113": "Akut undersökning, tandhygienist", "121": "Röntgen, en bild", "123": "Röntgen, helstatus", "124": "Panoramaröntgen",
  "127": "Röntgen, delstatus", "204": "Profylaxskena", "205": "Fluorbehandling, kort", "206": "Fluorbehandling",
  "207": "Tandsten, förebyggande", "208": "Tandsten, omfattande", "209": "Tandsten, särskilt tidskrävande",
  "301": "Smärtbehandling, mindre", "302": "Smärtbehandling", "303": "Smärtbehandling, omfattande", "304": "Smärtbehandling, tidskrävande",
  "340": "Tandlossningsbehandling", "341": "Tandlossningsbehandling, omfattande", "342": "Tandlossningsbehandling, tidskrävande",
  "343": "Tandlossning, särskilt tidskrävande", "401": "Tanduttagning, en tand", "402": "Uttagning med friläggning",
  "403": "Tanduttagning, enkel", "404": "Kirurgisk tandborttagning", "405": "Komplicerad käkkirurgi", "410": "Ytterligare tand, samma dag",
  "420": "Implantat, per styck", "421": "Implantatoperation, ett implantat", "422": "Friläggning av implantat",
  "423": "Operation, 2–3 implantat", "425": "Operation, 4+ implantat", "427": "Benuppbyggnad, egen vävnad", "428": "Benuppbyggnad, ersättningsmaterial",
  "501": "Rotfyllning, en kanal", "502": "Rotfyllning, två kanaler", "503": "Rotfyllning, tre kanaler", "504": "Rotfyllning, fyra+ kanaler",
  "520": "Akut rotbehandling, annan behandlare", "521": "Akut trepanation", "522": "Svår kanallokalisering", "523": "Stiftborttagning",
  "541": "Rotspetsoperation", "601": "Bettskena, överkäke", "602": "Bettskena, underkäke", "603": "Reponeringsskena",
  "604": "Mjukplastskena", "607": "Bettslipning", "701": "Fyllning, framtand 1 yta", "702": "Fyllning, framtand 2 ytor",
  "703": "Fyllning, framtand 3+ ytor", "704": "Fyllning, kindtand 1 yta", "705": "Fyllning, kindtand 2 ytor",
  "706": "Fyllning, kindtand 3+ ytor", "707": "Plastkrona på kliniken", "708": "Stift vid fyllning", "711": "Fyllning, tandhygienist",
  "800": "Krona, första i käken", "801": "Krona, ytterligare i käken", "802": "Pelare med stift, labb", "803": "Pelare med stift, klinik",
  "804": "Brolänk (hängande led)", "805": "Limmat brostöd", "807": "Semipermanent krona", "809": "Långtidstemporär krona",
  "811": "Återcementering av krona", "813": "Broreparation", "814": "Broreparation, omfattande",
  "822": "Tillfällig delprotes, 1–3 tänder", "823": "Tillfällig delprotes, 4+ tänder", "824": "Delprotes med skelett",
  "825": "Komplicerad delprotes", "827": "Helprotes, underkäke", "828": "Helprotes, överkäke", "829": "Immediatprotes, hel käke",
  "831": "Justering av protes", "832": "Lagning av protes", "833": "Rebasering av protes", "835": "Rebasering och lagning",
  "850": "Implantatkrona, första i käken", "852": "Implantatkrona, ytterligare", "858": "Distans till implantat",
  "861": "Implantatbro överkäke, 4 implantat", "865": "Implantatbro underkäke", "871": "Täckprotes på implantat",
  "900": "Tandreglering, 1 käke ≤6 mån", "901": "Tandreglering, 1 käke ≤1 år", "902": "Tandreglering, 1 käke 1–1,5 år",
  "903": "Tandreglering, 1 käke 1,5–2 år", "904": "Tandreglering, 1 käke >2 år", "905": "Tandreglering, 2 käkar ≤1 år",
  "906": "Tandreglering, 2 käkar 1–1,5 år", "907": "Tandreglering, 2 käkar 1,5–2 år", "908": "Tandreglering, 2 käkar >2 år",
  "921": "Utbyte: krona i st.f. fyllning, fram", "922": "Utbyte: krona i st.f. fyllning, kind", "926": "Utbyte: implantat i st.f. bro",
};
export const kortNamn = (nr) => KORT[nr] ?? ref(nr)?.namn;

/** Egenavgift inom särskild tandvårdsersättning (10 %) eller null om åtgärden inte kan ingå. */
export const steAvgift = (nr, falt = "allman") => (steKod(nr) === "nej" ? null : Math.round(ref(nr)[falt] * 0.1));

/** Åldersgrupper för egenkostnadstabellerna (ålder som man fyller under 2026). */
export const ALDRAR = [
  { namn: "Fyller 20–23 år", alder: 22 },
  { namn: "Fyller 24–65 år", alder: 40 },
  { namn: "Fyller 66 år 2026", alder: 66 },
  { namn: "Fyller 67 år eller mer", alder: 70 },
];
