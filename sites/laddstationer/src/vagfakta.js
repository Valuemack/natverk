// Egen inledning per E-väg, skriven för just den vägen. Alla siffror räknas ur vägdatan (data/vagar.json + stationerna i
// OpenStreetMap), så texten följer med när datan uppdateras. Vägsträckningen (orter som vägen passerar) är allmänt känd
// vägfakta; ingen annan uppgift skrivs in för hand.
import { VAGAR, sumUttag, tal, lista } from "./site.js";

const ort = (s) => s.st[0].e.ort ?? s.st[0].e.kommun;
const iLan = (v, re) => v.stopp.filter((s) => re.test(s.st[0].e.lan));
const nasta = (v, s) => v.stopp[v.stopp.indexOf(s) + 1];
const storst = (v) => [...v.stopp].map((s) => ({ s, u: sumUttag(s.st.map((r) => r.e)) })).sort((a, b) => b.u - a.u)[0];
const snittKm = (stopp) => (stopp.length > 1 ? (stopp.at(-1).km - stopp[0].km) / (stopp.length - 1) : null);

export const VAGTEXT = {
  e4: (v) => {
    const syd = iLan(v, /Skåne|Kronoberg|Jönköping|Östergötland|Södermanland|Stockholm/);
    const norr = iLan(v, /Uppsala|Gävleborg|Västernorrland|Västerbotten|Norrbotten/);
    const g = v.storstaGlapp, st = storst(v);
    return [
      `Laddstationer längs E4, Sveriges längsta väg, finns vid ${v.stopp.length} laddstopp med snabbladdare på de ${tal(v.langdKm)} km från Helsingborg till Haparanda som ingår i vägdatan. Från Helsingborg till och med Stockholms län är de ${syd.length} och ligger i snitt ${tal(snittKm(syd))} km isär; norr om Stockholms län är de ${norr.length}, med i snitt ${tal(snittKm(norr))} km mellan stoppen.`,
      `Det längsta avståndet utan snabbladdare är ${tal(g.tillNasta)} km, mellan ${ort(g)} och ${ort(nasta(v, g))} i ${g.st[0].e.lan}. Där bör bilen ha laddats ordentligt före avfärd. Störst är stoppet vid ${ort(st.s)} (km ${tal(st.s.km)}), där ${lista([...new Set(st.s.st.map((r) => r.e.kedja).filter(Boolean))])} tillsammans har ${st.u} registrerade uttag.`,
    ];
  },
  e6: (v) => {
    const g = v.storstaGlapp, st = storst(v);
    const skane = iLan(v, /Skåne/), halland = iLan(v, /Halland/), vg = iLan(v, /Västra Götaland/);
    return [
      `Laddstationer längs E6 från Trelleborg till norska gränsen vid Svinesund finns vid ${v.stopp.length} laddstopp med snabbladdare på ${tal(v.langdKm)} km, ett var ${tal(v.snitt)}:e km i snitt. ${[...VAGAR].sort((a, b) => a.snitt - b.snitt)[0] === v ? "Det är tätast av de fyra E-vägarna här, och ingen" : "Ingen"} sträcka är längre än ${tal(g.tillNasta)} km (${ort(g)} – ${ort(nasta(v, g))}).`,
      `Skåne har ${skane.length} av stoppen, Halland ${halland.length} och Västra Götaland ${vg.length}. Flest uttag har stoppet vid ${ort(st.s)} (km ${tal(st.s.km)}) med ${st.u}, där ${lista([...new Set(st.s.st.map((r) => r.e.kedja).filter(Boolean))])} har laddare. Mellan Malmö och Göteborg delar E6 sträckning med E20, så de stoppen finns också i listan för E20; söder om Malmö, ner mot Trelleborg, och norr om Göteborg är E6 ensam.`,
      (() => {
        const hpc = v.stopp.filter((s) => s.maxKw >= 150), norr = vg.filter((s) => s.km > (vg[0]?.km ?? 0) && !/Göteborg|Mölndal|Kungälv/.test(s.st[0].e.kommun));
        const sista = v.stopp.at(-1);
        return `${hpc.length} av stoppen har minst en laddare på 150 kW eller mer. Norr om Göteborgsområdet finns ${norr.length} stopp fram till ${ort(sista)} vid km ${tal(sista.km)}, det sista före norska gränsen (se tabellen nedan).`;
      })(),
    ];
  },
  e18: (v) => {
    const g = v.storstaGlapp, st = storst(v);
    const varm = iLan(v, /Värmland/);
    const h = v.stopp.filter((s) => s.maxKw >= 150);
    const hg = h.slice(1).map((s, i) => ({ a: h[i], b: s, km: s.km - h[i].km })).sort((x, y) => y.km - x.km)[0];
    return [
      `Laddstationer längs E18 finns vid ${v.stopp.length} laddstopp med snabbladdare på de ${tal(v.langdKm)} km som ingår i vägdatan, från norska gränsen vid Töcksfors via Karlstad, Örebro och Västerås till Stockholm. ${varm.length} av stoppen ligger redan i Värmland.`,
      `Glesast är det i början: mellan ${ort(g)} och ${ort(nasta(v, g))} är det ${tal(g.tillNasta)} km utan snabbladdare.${hg ? ` Räknar du bara laddare med 150 kW eller mer är det längsta avståndet ${tal(hg.km)} km, ${ort(hg.a)} – ${ort(hg.b)}.` : ""} Störst är stoppet i ${ort(st.s)} vid km ${tal(st.s.km)} med ${st.u} uttag.`,
      (() => {
        const ost = v.stopp.filter((s) => /Stockholm|Uppsala|Västmanland/.test(s.st[0].e.lan));
        const tesla = v.stopp.filter((s) => s.st.some((r) => r.e.kedja === "Tesla"));
        return `På den östra delen, från Västmanland in mot Stockholm, finns ${ost.length} av stoppen, i Västmanlands, Uppsala och Stockholms län.${tesla.length ? ` Tesla har Supercharger vid ${tesla.length} av stoppen längs vägen (${lista(tesla.map((s) => ort(s)))}).` : ""}`;
      })(),
    ];
  },
  e20: (v) => {
    const e6 = new Set(VAGAR.find((x) => x.slug === "e6")?.rader.map((r) => r.e.id) ?? []);
    const gem = v.rader.filter((r) => e6.has(r.e.id));
    const g = v.storstaGlapp;
    const ost = v.stopp.filter((s) => s.km > (gem.at(-1)?.km ?? 0));
    return [
      `Laddstationer längs E20 finns från Öresundsbron i Malmö, där vägen följer E6 upp till Göteborg, och vidare österut mot Örebro och Stockholm. I vägdatan är den ${tal(v.langdKm)} km, och ${gem.length} av de ${v.rader.length} stationerna längs E20 är därför samma som längs E6.`,
      `Från Göteborg och österut finns ${ost.length} laddstopp med snabbladdare. ${g.km > (gem.at(-1)?.km ?? 0) ? "Där ligger också det längsta glappet" : "Det längsta glappet på hela E20"}: ${tal(g.tillNasta)} km mellan ${ort(g)} och ${ort(nasta(v, g))}.`,
    ];
  },
};

// Ett eget avsnitt per väg om det som skiljer just den vägen från de andra, och hur listan över alla stopp delas upp.
const ortK = (s) => (ort(s) === s.st[0].e.kommun ? ort(s) : `${ort(s)} i ${s.st[0].e.kommun}`);
const vagRad = (v, s) => ({ s, ort: ort(s), kommun: s.st[0].e.kommun, km: s.km, kw: s.maxKw, ops: [...new Set(s.st.map((r) => r.e.kedja).filter(Boolean))], tillNasta: s.tillNasta });
export const VAGAVSNITT = {
  e4: (v) => {
    const lan = [...new Set(v.stopp.map((s) => s.st[0].e.lan))];
    const rader = lan.map((l) => { const st = v.stopp.filter((s) => s.st[0].e.lan === l); const g = [...st].filter((s) => s.tillNasta != null).sort((a, b) => b.tillNasta - a.tillNasta)[0];
      return { l, n: st.length, snitt: snittKm(st), hpc: st.filter((s) => s.maxKw >= 150).length, glapp: g ? `${tal(g.tillNasta)} km från ${ort(g)}` : "–" }; });
    const tat = [...rader].filter((r) => r.snitt != null).sort((a, b) => a.snitt - b.snitt);
    return { id: "per-lan-snitt", rubrik: "Avstånd mellan stoppen, län för län",
      text: `E4 går genom ${lan.length} län, och tätheten skiljer sig mycket. Tätast mellan stoppen är det i ${tat[0].l} (i snitt ${tal(tat[0].snitt)} km), glesast i ${tat.at(-1).l} (${tal(tat.at(-1).snitt)} km).`,
      kolumner: ["Län", "Stopp", "Snitt km", "150 kW+", "Längsta glapp efter"], rader: rader.map((r) => [r.l, r.n, r.snitt != null ? tal(r.snitt) : "–", r.hpc, r.glapp]),
      delar: [["Laddstationer på E4 söder om Stockholm", (s) => !/Uppsala|Gävleborg|Västernorrland|Västerbotten|Norrbotten/.test(s.st[0].e.lan)], ["Laddstationer på E4 norr om Stockholm", (s) => /Uppsala|Gävleborg|Västernorrland|Västerbotten|Norrbotten/.test(s.st[0].e.lan)]] };
  },
  e6: (v) => {
    const norr = v.stopp.filter((s) => /Västra Götaland/.test(s.st[0].e.lan) && !/Göteborg|Mölndal|Kungälv|Partille|Härryda/.test(s.st[0].e.kommun) && s.km > (v.stopp.find((x) => /Göteborg/.test(x.st[0].e.kommun))?.km ?? 0));
    if (norr.length < 2) return null;
    const sista = norr.at(-1);
    return { id: "fore-norge", rubrik: "Sista laddstoppen före Norge",
      text: `Från Göteborgsområdet till ${ortK(sista)} finns ${norr.length} laddstopp. Det sista ligger vid km ${tal(sista.km)}${sista.maxKw ? ` och har laddare på upp till ${sista.maxKw} kW` : ""}${sista.st.length > 1 ? `, med ${sista.st.length} stationer` : ""}. Efter det fortsätter E6 över gränsen vid Svinesund.`,
      kolumner: ["Ort", "Km", "Max kW", "Operatörer", "Till nästa"], rader: norr.map((s) => { const r = vagRad(v, s); return [`${r.ort}${r.kommun !== r.ort ? `, ${r.kommun}` : ""}`, tal(r.km), r.kw ?? "–", r.ops.length ? lista(r.ops) : "ej angiven", r.tillNasta != null ? `${tal(r.tillNasta)} km` : "–"]; }),
      delar: [["E6 i Skåne", (s) => /Skåne/.test(s.st[0].e.lan)], ["E6 i Halland", (s) => /Halland/.test(s.st[0].e.lan)], ["E6 i Västra Götaland", (s) => /Västra Götaland/.test(s.st[0].e.lan)]] };
  },
  e18: (v) => {
    const varm = iLan(v, /Värmland/);
    if (varm.length < 2) return null;
    return { id: "varmland", rubrik: "E18 genom Värmland",
      text: `${varm.length} av de ${v.stopp.length} laddstoppen längs E18 ligger i Värmlands län, från ${ortK(varm[0])} vid km ${tal(varm[0].km)} till ${ortK(varm.at(-1))} vid km ${tal(varm.at(-1).km)}. ${varm.filter((s) => s.maxKw >= 150).length} av dem har laddare på 150 kW eller mer.`,
      kolumner: ["Ort", "Km", "Max kW", "Operatörer", "Till nästa"], rader: varm.map((s) => { const r = vagRad(v, s); return [`${r.ort}${r.kommun !== r.ort ? `, ${r.kommun}` : ""}`, tal(r.km), r.kw ?? "–", r.ops.length ? lista(r.ops) : "ej angiven", r.tillNasta != null ? `${tal(r.tillNasta)} km` : "–"]; }),
      delar: [["E18 i Värmland", (s) => /Värmland/.test(s.st[0].e.lan)], ["E18 från Örebro län till Stockholm", (s) => !/Värmland/.test(s.st[0].e.lan)]] };
  },
  e20: (v) => {
    const e6 = new Set(VAGAR.find((x) => x.slug === "e6")?.rader.map((r) => r.e.id) ?? []);
    const egen = v.stopp.filter((s) => !s.st.some((r) => e6.has(r.e.id)));
    if (egen.length < 2) return null;
    const lan = [...new Set(egen.map((s) => s.st[0].e.lan))];
    return { id: "egen-vag", rubrik: "Där E20 går egen väg",
      text: `Efter Göteborg skiljs E20 från E6 och går genom ${lista(lan)}. På den delen finns ${egen.length} laddstopp med snabbladdare, ${egen.filter((s) => s.maxKw >= 150).length} av dem med laddare på 150 kW eller mer.`,
      kolumner: ["Ort", "Km", "Max kW", "Operatörer", "Till nästa"], rader: egen.map((s) => { const r = vagRad(v, s); return [`${r.ort}${r.kommun !== r.ort ? `, ${r.kommun}` : ""}`, tal(r.km), r.kw ?? "–", r.ops.length ? lista(r.ops) : "ej angiven", r.tillNasta != null ? `${tal(r.tillNasta)} km` : "–"]; }),
      delar: [["E20 tillsammans med E6", (s) => s.st.some((r) => e6.has(r.e.id))], ["E20 från Göteborg till Stockholm", (s) => !s.st.some((r) => e6.has(r.e.id))]] };
  },
};

/**
 * Resplan: laddstopp längs vägen så att det aldrig är mer än `rackvidd` km mellan två stopp (eller från start/till mål).
 * Väljer helst stopp med 150 kW eller mer och tar då det som ligger längst bort inom räckvidden; finns inget sådant tas
 * den längst bort belägna snabbladdaren. Ingen hänsyn till färdriktning, kö eller hur många uttag som fungerar.
 */
export function resplan(v, rackvidd = 200) {
  const ut = [];
  let pos = 0;
  while (v.langdKm - pos > rackvidd) {
    const inom = v.stopp.filter((s) => s.km > pos + 1 && s.km - pos <= rackvidd);
    if (!inom.length) return { stopp: ut, avbrott: pos };
    const hpc = inom.filter((s) => s.maxKw >= 150);
    const val = (hpc.length ? hpc : inom).at(-1);
    ut.push({ s: val, sedan: val.km - pos, hpc: hpc.length > 0 });
    pos = val.km;
  }
  return { stopp: ut, sista: v.langdKm - pos, avbrott: null };
}

// Kontakter och betalning vid laddstoppen: hur många stopp som har en snabbladdare med en viss kontakt, och det längsta
// avståndet mellan två sådana stopp. För den som kör en bil med CHAdeMO är det glappet som avgör planeringen.
const KORT = /^(cards|credit_cards|debit_cards|visa|visa_debit|mastercard|contactless|apple_pay|google_pay)$/;
export const harKortBetalning = (e) => (e.extra.betalning ?? []).some((b) => KORT.test(b));
export function kontaktStopp(v, typ) {
  const stopp = v.stopp.filter((s) => s.st.some((r) => r.e.extra.dc && r.e.extra.kontakter[typ]));
  const glapp = stopp.slice(1).map((s, i) => ({ fran: stopp[i], till: s, km: s.km - stopp[i].km })).sort((a, b) => b.km - a.km)[0] ?? null;
  return { n: stopp.length, glapp, forsta: stopp[0] ?? null, sista: stopp.at(-1) ?? null };
}
export const kortStopp = (v) => v.stopp.filter((s) => s.st.some((r) => harKortBetalning(r.e))).length;
