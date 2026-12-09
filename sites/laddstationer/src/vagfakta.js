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
      `E4 är Sveriges längsta väg, och i vägdatan är den ${tal(v.langdKm)} km från Helsingborg till Haparanda. Längs den finns ${v.stopp.length} laddstopp med snabbladdare. Från Helsingborg till och med Stockholms län är de ${syd.length} och ligger i snitt ${tal(snittKm(syd))} km isär; norr om Stockholms län är de ${norr.length}, med i snitt ${tal(snittKm(norr))} km mellan stoppen.`,
      `Det längsta avståndet utan snabbladdare är ${tal(g.tillNasta)} km, mellan ${ort(g)} och ${ort(nasta(v, g))} i ${g.st[0].e.lan}. Där bör bilen ha laddats ordentligt före avfärd. Störst är stoppet vid ${ort(st.s)} (km ${tal(st.s.km)}), där ${lista([...new Set(st.s.st.map((r) => r.e.kedja).filter(Boolean))])} tillsammans har ${st.u} registrerade uttag.`,
    ];
  },
  e6: (v) => {
    const g = v.storstaGlapp, st = storst(v);
    const skane = iLan(v, /Skåne/), halland = iLan(v, /Halland/), vg = iLan(v, /Västra Götaland/);
    return [
      `Längs E6 från Trelleborg till norska gränsen vid Svinesund finns ${v.stopp.length} laddstopp med snabbladdare på ${tal(v.langdKm)} km, ett var ${tal(v.snitt)}:e km i snitt. ${[...VAGAR].sort((a, b) => a.snitt - b.snitt)[0] === v ? "Det är tätast av de fyra E-vägarna här, och ingen" : "Ingen"} sträcka är längre än ${tal(g.tillNasta)} km (${ort(g)} – ${ort(nasta(v, g))}).`,
      `Skåne har ${skane.length} av stoppen, Halland ${halland.length} och Västra Götaland ${vg.length}. Flest uttag har stoppet vid ${ort(st.s)} (km ${tal(st.s.km)}) med ${st.u}, där ${lista([...new Set(st.s.st.map((r) => r.e.kedja).filter(Boolean))])} har laddare.`,
    ];
  },
  e18: (v) => {
    const g = v.storstaGlapp, st = storst(v);
    const varm = iLan(v, /Värmland/);
    const h = v.stopp.filter((s) => s.maxKw >= 150);
    const hg = h.slice(1).map((s, i) => ({ a: h[i], b: s, km: s.km - h[i].km })).sort((x, y) => y.km - x.km)[0];
    return [
      `E18 går in i Sverige från Norge vid Töcksfors och fortsätter via Karlstad, Örebro och Västerås till Stockholm. På de ${tal(v.langdKm)} km som finns i vägdatan ligger ${v.stopp.length} laddstopp med snabbladdare, och ${varm.length} av dem finns redan i Värmland.`,
      `Glesast är det i början: mellan ${ort(g)} och ${ort(nasta(v, g))} är det ${tal(g.tillNasta)} km utan snabbladdare.${hg ? ` Räknar du bara laddare med 150 kW eller mer är det längsta avståndet ${tal(hg.km)} km, ${ort(hg.a)} – ${ort(hg.b)}.` : ""} Störst är stoppet i ${ort(st.s)} vid km ${tal(st.s.km)} med ${st.u} uttag.`,
    ];
  },
  e20: (v) => {
    const e6 = new Set(VAGAR.find((x) => x.slug === "e6")?.rader.map((r) => r.e.id) ?? []);
    const gem = v.rader.filter((r) => e6.has(r.e.id));
    const g = v.storstaGlapp;
    const ost = v.stopp.filter((s) => s.km > (gem.at(-1)?.km ?? 0));
    return [
      `E20 börjar vid Öresundsbron i Malmö och följer E6 upp till Göteborg, innan den viker av österut mot Örebro och Stockholm. I vägdatan är den ${tal(v.langdKm)} km, och ${gem.length} av de ${v.rader.length} stationerna längs E20 är därför samma som längs E6.`,
      `Från Göteborg och österut finns ${ost.length} laddstopp med snabbladdare. ${g.km > (gem.at(-1)?.km ?? 0) ? "Där ligger också det längsta glappet" : "Det längsta glappet på hela E20"}: ${tal(g.tillNasta)} km mellan ${ort(g)} och ${ort(nasta(v, g))}.`,
    ];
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
