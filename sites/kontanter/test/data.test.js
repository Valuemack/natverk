// Varje CSV-rad ska hamna i en kommun eller loggas, och texterna om aktörerna ska stämma med datan.
import { test } from "node:test";
import assert from "node:assert/strict";
import { bygg, lasCsv, avgift } from "../scripts/bygg-data.mjs";
import { normalForm, slug } from "../src/lib/text.js";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DATA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "data");
const { uttag, insattning, meta, logg } = bygg();

test("varje rad i båda CSV-filerna hamnar i en kommun eller i loggen", () => {
  const u = lasCsv(path.join(DATA, "pts", "uttag.csv"));
  const i = lasCsv(path.join(DATA, "pts", "insattning.csv"));
  assert.equal(u.length, 3242);
  assert.equal(i.length, 885);
  const loggade = new Set(logg.map((l) => `${l.typ === "uttag" ? "u" : "i"}:${l.serviceId}`));
  const insIds = new Set(insattning.flatMap((x) => x.serviceIds));
  const uttIds = new Set(uttag.flatMap((x) => x.serviceIds));
  for (const r of u) assert.ok(uttIds.has(r["service id"]) || loggade.has(`u:${r["service id"]}`), `uttag ${r["service id"]}`);
  for (const r of i) assert.ok(insIds.has(r["service id"]) || loggade.has(`i:${r["service id"]}`), `insättning ${r["service id"]}`);
  assert.equal(meta.placeradeUttag + logg.filter((l) => l.typ === "uttag").length, 3242);
  assert.equal(meta.placeradeInsattning + logg.filter((l) => l.typ === "insattning").length, 885);
  for (const x of [...uttag, ...insattning]) assert.ok(x.kommun && x.lan && x.kommunkod, x.namn);
});

test("öar utanför SCB:s förenklade gränser får rätt kommun", () => {
  const ort = (o) => uttag.find((x) => x.ort === o)?.kommun;
  assert.equal(ort("Seskarö"), "Haparanda");
  assert.equal(ort("Sydkoster"), "Strömstad");
  assert.equal(ort("Donsö"), "Göteborg");
  assert.equal(ort("Styrsö"), "Göteborg");
  assert.equal(ort("Drottningskär"), "Karlskrona");
  assert.equal(uttag.find((x) => /Arlanda/.test(x.adress))?.kommun, "Sigtuna");
});

test("normalisering av postort och slug", () => {
  assert.equal(normalForm("VÄSTRA FRÖLUNDA"), "Västra Frölunda");
  assert.equal(normalForm("STOCKHOLM-ARLANDA"), "Stockholm-Arlanda");
  assert.equal(normalForm("MALMÖ"), "Malmö");
  assert.equal(slug("Västra Götalands län"), "vastra-gotalands-lan");
  assert.ok(!uttag.some((x) => /^[A-ZÅÄÖ\s-]{4,}$/.test(x.ort)), "ingen postort i versaler");
});

test("avgiftskolumnerna tolkas som i rådatan", () => {
  const rad = (f1, r1, f2, r2, k = "") => avgift({ fast_min_avgift_uttag: f1, "rörlig_min_avgift_uttag": r1, fast_max_avgift_uttag: f2, "rörlig_max_avgift_uttag": r2, kommentar_avgift_uttag: k });
  assert.equal(rad("0", "0", "0", "0").text, "0 kr");
  assert.equal(rad("15", "0", "25", "0").text, "15–25 kr");
  assert.equal(rad("35", "0", "35", "0").text, "35 kr");
  assert.equal(rad("50", "0", "50", "4,5", "Avgiften bestäms till det största av de bägge beloppen.").text, "50 kr el. 4,5 %, högsta");
});

// Låser uppgifterna som står i löptext på startsidan, insättningssidan och valutasidan.
test("aktörstexterna stämmer med datan", () => {
  const av = (a) => uttag.filter((x) => x.aktor === a);
  const rader = (xs) => xs.reduce((s, x) => s + x.antal, 0);
  assert.ok(av("Bankomat").every((x) => x.max === 20000 && /40 sedlar/.test(x.maxKommentar) && x.avgift.text === "0 kr"));
  assert.ok(av("ICA Banken").every((x) => x.avgift.text === "0 kr" && x.max === (x.form === "ombud" ? 2000 : 5000)));
  assert.equal(av("ICA Banken").filter((x) => x.form === "ombud" && x.dygnetRunt).length, 0);
  const nokas = av("Nokas");
  assert.ok(nokas.every((x) => x.max === 2000));
  assert.ok(nokas.filter((x) => x.avgift.text !== "0 kr").every((x) => x.avgift.text === "15–25 kr"));
  assert.ok(nokas.some((x) => /100-200 = 15 kr.*300-1000 = 20 kr.*1100-2000 = 25 kr/.test(x.avgift.kommentar)));
  const forex = av("FOREX Bank");
  assert.ok(forex.every((x) => x.avgift.text === "0 kr"));
  assert.ok(forex.filter((x) => x.form === "automat").every((x) => x.max === 5000 && x.dygnetRunt));
  assert.ok(forex.filter((x) => x.form === "ombud").every((x) => x.max === null && /första kronan/.test(x.maxKommentar) && x.timmar === 119));
  assert.ok(forex.some((x) => /kortutgivande bank/.test(x.avgift.kommentar)));
  const cg = av("ChangeGroup");
  assert.equal(cg.length, 24);
  assert.ok(cg.every((x) => x.max === 10000 && x.avgift.fastMax === 50 && !x.dygnetRunt));
  assert.equal(cg.filter((x) => x.avgift.rorligMax === 4.5).length, 23);
  assert.equal(cg.filter((x) => x.avgift.rorligMax === 3.5).length, 1);
  const eu = av("Euronet");
  assert.ok(eu.length === 7 && eu.every((x) => x.avgift.text === "35 kr" && x.max === 20000 && x.veckorStangt === 12));
  assert.equal(rader(uttag), 3242);
  // Insättning
  const bi = insattning.filter((x) => x.aktor === "Bankomat");
  assert.ok(bi.every((x) => x.max === 100000 && x.maxVecka === null && /kortutgivare/.test(x.maxKommentar)));
  const lo = insattning.filter((x) => x.aktor === "Loomis");
  assert.ok(lo.every((x) => x.max === null && /efterskott/.test(x.maxKommentar)));
  assert.ok(insattning.filter((x) => x.aktor === "ChangeGroup").every((x) => /individuella avtal/i.test(x.maxKommentar)));
  // Storstadstexterna
  const k = (n) => uttag.filter((x) => x.kommun === n);
  const d = (xs) => xs.filter((x) => x.dygnetRunt).length;
  const ak = (n, a) => k(n).filter((x) => x.aktor === a);
  assert.equal(ak("Göteborg", "Bankomat").length, ak("Göteborg", "ICA Banken").length);
  assert.equal(ak("Malmö", "Nokas").length, ak("Malmö", "Bankomat").length);
  assert.ok(ak("Stockholm", "ICA Banken").length > ak("Stockholm", "Bankomat").length);
  assert.ok(d(ak("Stockholm", "Bankomat")) > d(ak("Stockholm", "Nokas")));
  assert.equal(k("Göteborg").filter((x) => /liseberg/i.test(`${x.namn} ${x.hinderKommentar}`)).length, 2);
  assert.ok(k("Uppsala").some((x) => x.aktor === "FOREX Bank" && x.form === "automat" && x.dygnetRunt && /Marknadsgatan 1/.test(x.adress)));
});
