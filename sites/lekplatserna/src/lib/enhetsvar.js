// Svaret överst på lekplatssidor som inte är skyddade (2026-12-11, granskning omg 2). Förut inleddes 722 sidor med
// samma ram, "X är en lekplats i Y med …". Nu väljs för varje sida den formulering som bär det som sticker ut just där:
// flest redskap i kommunen, ensamt läge eller granne tätt intill, hållplats, toalett, grillplats eller parkering nära,
// temat, tätorten. Varje formulering står på högst cirka 3 % av sajtens sidor (lib/varianter.js). Alla siffror kommer ur
// samma uppslag som resten av sidan (lib/fordjupning.js), så svaret och tabellerna längre ned säger samma sak.
import { KAT, UTRUSTNING, utrustning } from "../site.js";
import { INFO } from "./fordjupning.js";
import { fordela } from "./varianter.js";
import { meter } from "./kommuntext.js";
import SKYDDADE from "./skyddade.json";

const lista = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} och ${xs.at(-1)}`);
const plats = (e) => (e.ort && e.ort !== e.kommun ? `${e.ort} i ${e.kommun}` : e.kommun);
const NAMN_ANT = new Map(); for (const e of KAT.enheter) NAMN_ANT.set(e.namn, (NAMN_ANT.get(e.namn) ?? 0) + 1);

/** Redskapen som text: de sex första, resten som "och N redskap till" (ett redskap: "ett redskap till"). */
export function redskapLista(u) {
  const namn = u.slice(0, 6).map((v) => UTRUSTNING[v].toLowerCase());
  const rest = u.length - 6;
  return lista(rest > 0 ? [...namn, rest === 1 ? "ett redskap till" : `${rest} sorters redskap till`] : namn);
}

function kandidater(e) {
  const u = utrustning(e), i = INFO.get(e) ?? {}, N = e.namn, P = plats(e), R = redskapLista(u), typ = e.typ;
  const k = KAT.kommuner.find((x) => x.namn === e.kommun);
  const medRed = k ? k.enheter.filter((y) => utrustning(y).length) : [];
  const rang = 1 + medRed.filter((y) => utrustning(y).length > u.length).length;
  const c = (t, vikt, text) => ({ typ: t, vikt, text });
  const ut = [
    c("bas-a", 0, `${N} är en ${typ} i ${P} med ${R}.`),
    c("bas-b", 0, `I ${P} ligger ${N}, en ${typ} med ${R}.`),
    c("bas-c", 0, `${N}, en ${typ} i ${P}, har ${R}.`),
    c("bas-d", 0, `På ${N} i ${P} finns ${R}.`),
    c("bas-f", 0, `${P} har ${N}, där barnen hittar ${R}.`),
    c("bas-g", 0, `Registrerat på ${N} i ${P}: ${R}.`),
    c("bas-h", 0, `Hit till ${N} i ${P} kommer man för ${R}.`),
  ];
  if (u.length === 1) ut.push(c("ett", 2, `${N} i ${P} har ett redskap registrerat: ${R}.`));
  if (u.length >= 6 && medRed.length >= 5 && rang <= 3) ut.push(
    c("rang-a", 3, rang === 1 ? `Ingen lekplats i ${e.kommun} har fler registrerade redskap än ${N} i ${e.ort && e.ort !== e.kommun ? e.ort : "kommunen"}: ${R}.` : `Bara ${rang - 1 === 1 ? "en lekplats" : "två lekplatser"} i ${e.kommun} har fler registrerade redskap än ${N}, där det finns ${R}.`),
    c("rang-b", 3, `Med ${u.length} sorters redskap hör ${N} i ${P} till de bäst utrustade i kommunen: ${R}.`),
  );
  if (e.extra?.tema) ut.push(
    c("tema-a", 3, `${N} i ${P} är en lekplats med temat ${e.extra.tema.toLowerCase()} och ${R}.`),
    c("tema-b", 3, `Temat på ${N} i ${P} är ${e.extra.tema.toLowerCase()}, och här finns ${R}.`),
  );
  const nn = i.nn;
  if (nn && nn.km <= 0.12 && nn.e.namn !== N) ut.push(
    c("nara-a", 2, `Bara ${meter(nn.km)} från ${N} i ${P} ligger nästa lekplats, ${nn.e.namn}; här finns ${R}.`),
    c("nara-b", 2, `${N} i ${P} har ${R}, och ${nn.e.namn} ligger ${meter(nn.km)} bort.`),
  );
  if (nn && nn.km >= 1) ut.push(
    c("ensam-a", 3, `${N} i ${P} ligger för sig själv, ${meter(nn.km)} från närmaste andra lekplats, och har ${R}.`),
    c("ensam-b", 3, `Det är ${meter(nn.km)} från ${N} i ${P} till närmaste andra lekplats, så det är här barnen har ${R}.`),
  );
  if (nn && nn.km > 0.12 && nn.km < 1 && nn.e.namn !== N) ut.push(
    c("nn-a", 1, `${N} i ${P} har ${R}; närmaste andra lekplats, ${nn.e.namn}, ligger ${meter(nn.km)} bort.`),
    c("nn-b", 1, `Från ${N} i ${P}, med ${R}, är det ${meter(nn.km)} till ${nn.e.namn}.`),
  );
  if (i.hall && i.hall.km <= 0.3 && i.hall.namn) ut.push(
    c("hall-a", 2, `Hållplatsen ${i.hall.namn} ligger ${meter(i.hall.km)} från ${N} i ${P}, där det finns ${R}.`),
    c("hall-b", 2, `${N} i ${P} har ${R}, och närmaste hållplats, ${i.hall.namn}, ligger ${meter(i.hall.km)} bort.`),
  );
  if (i.toa && i.toa.km <= 0.3) ut.push(
    c("toa-a", 2, `${N} i ${P} har ${R}, och en offentlig toalett finns ${meter(i.toa.km)} bort.`),
    c("toa-b", 2, `En offentlig toalett ligger ${meter(i.toa.km)} från ${N} i ${P}, som har ${R}.`),
  );
  if (i.grill && i.grill.km <= 0.3) ut.push(
    c("grill-a", 2, `En grillplats ligger ${meter(i.grill.km)} från ${N} i ${P}, där barnen har ${R}.`),
    c("grill-b", 2, `${N} i ${P} har ${R}, och det går att grilla ${meter(i.grill.km)} bort.`),
  );
  if (i.park) ut.push(
    c("park-a", 1, `${N} i ${P} har ${R}, och en parkering finns ${meter(i.park.km)} bort.`),
    c("park-b", 1, `Kommer man med bil till ${N} i ${P} finns parkering ${meter(i.park.km)} bort; på lekplatsen finns ${R}.`),
  );
  if (i.tatort && i.tatort.namn && e.ort !== i.tatort.namn && !N.includes(i.tatort.namn)) ut.push(
    c("tat-a", 1, `${N} ligger i tätorten ${i.tatort.namn} i ${e.kommun} och har ${R}.`),
  );
  if (!i.tatort && e.lat != null) ut.push(
    c("land-a", 2, `${N} ligger utanför tätorterna i ${e.kommun}, ${e.ort && e.ort !== e.kommun ? `vid ${e.ort}, ` : ""}och har ${R}.`),
  );
  return ut;
}

let PLAN = null;
function plan() {
  if (PLAN) return PLAN;
  const skydd = new Set(SKYDDADE.sidor);
  const poster = KAT.enheter.filter((e) => e.egenSida && !e.sammanslagen && !skydd.has(e.href) && utrustning(e).length)
    .map((e) => ({ id: e, nyckel: e.href, kand: kandidater(e) }));
  PLAN = fordela(poster);
  return PLAN;
}
/** Svarets text för lekplatsen, eller null (skyddade sidor, sidor utan redskap). */
export const enhetSvar = (e) => plan().get(e)?.text ?? null;
export const enhetSvarOver = () => plan().over.length;
