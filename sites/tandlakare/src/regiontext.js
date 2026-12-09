// Folktandvårdens regionpriser på behandlingssidorna: vilka åtgärder som jämförs och en kort text per behandling.
// Texterna är skrivna för sin behandling (ingen gemensam mall) och alla siffror räknas ur ftv-prislistor.json
// via regionPris(), så de stämmer med tabellen under. kr = formatering, s = regionPris(huvud).
import { regionPris, iReg } from "./regioner.js";

const st = (n, sing, plur) => `${n} ${n === 1 ? sing : plur}`;
const diff = (s) => s.max.pris - s.min.pris;

export const REGION = {
  undersokning: {
    huvud: ["101"], extra: ["111", "124"], namn: "en basundersökning",
    text: (s, kr) => {
      const h = regionPris(["111"]);
      return [
        `Folktandvården tar mellan ${kr(s.min.pris)} (${s.min.region.kort}) och ${kr(s.max.pris)} (${s.max.region.kort}) för en basundersökning hos tandläkare. ${s.overAntal} av ${s.antal} regioner ligger över referenspriset ${kr(s.refSumma)}, och mittregionen tar ${kr(s.med)}.`,
        `En undersökning ensam ligger under 3 000 kr och ger därför ingen ersättning från högkostnadsskyddet: för den som fyller 24–65 år är skillnaden mellan dyraste och billigaste region ${kr(s.max.du - s.min.du)}.`,
        h ? `Hos tandhygienist (111) tar ${st(h.likaAntal, "region", "regioner")} exakt referenspriset ${kr(h.refSumma)}; spannet är ${kr(h.min.pris)} ${iReg(h.min.region.kort)} till ${kr(h.max.pris)} ${iReg(h.max.region.kort)}.` : null,
      ];
    },
  },
  tandstensborttagning: {
    huvud: ["207"], extra: ["208"], namn: "förebyggande tandstensborttagning",
    text: (s, kr) => {
      const o = regionPris(["208"]);
      return [
        `En förebyggande tandstensborttagning (207) kostar hos Folktandvården från ${kr(s.min.pris)} ${iReg(s.min.region.kort)} upp till ${kr(s.max.pris)} ${iReg(s.max.region.kort)}. ${st(s.likaAntal, "region tar", "regioner tar")} samma belopp som referenspriset ${kr(s.refSumma)} och ${s.overAntal} tar mer.`,
        o ? `Den mer omfattande borttagningen (208) skiljer ${kr(diff(o))} mellan billigaste och dyraste region: ${kr(o.min.pris)} ${iReg(o.min.region.kort)} mot ${kr(o.max.pris)} ${iReg(o.max.region.kort)}.` : null,
      ];
    },
  },
  fyllning: {
    huvud: ["705"], extra: ["704", "706", "701"], namn: "en fyllning på två ytor i kindtand",
    text: (s, kr) => [
      s.overAntal === s.antal
        ? `Alla ${s.antal} regioner med en publicerad lista tar mer än referenspriset ${kr(s.refSumma)} för en tvåytsfyllning i en kindtand (705).`
        : `${s.overAntal} av ${s.antal} regioner tar mer än referenspriset ${kr(s.refSumma)} för en tvåytsfyllning i en kindtand (705).`,
      `Lägst är ${s.min.region.kort} med ${kr(s.min.pris)}, högst ${s.max.region.kort} med ${kr(s.max.pris)}. Det som ligger över referenspriset räknas inte in i högkostnadsskyddet, och ${iReg(s.max.region.kort)} är det ${kr(s.max.over)} per fyllning.`,
    ],
  },
  rotfyllning: {
    huvud: ["503"], extra: ["501", "502", "521"], namn: "en rotfyllning med tre kanaler",
    text: (s, kr) => {
      const t = regionPris(["521"]);
      return [
        `För en rotfyllning med tre kanaler (503) tar Folktandvården ${iReg(s.max.region.kort)} ${kr(s.max.pris)} och ${iReg(s.min.region.kort)} ${kr(s.min.pris)}. Gör en 40-åring rotfyllningen som periodens första behandling blir egenkostnaden ${kr(s.max.du)} respektive ${kr(s.min.du)}: högkostnadsskyddet räknar på referenspriset ${kr(s.refSumma)}, och allt däröver betalar du själv.`,
        t ? `Den akuta trepanationen (521) kostar mellan ${kr(t.min.pris)} ${iReg(t.min.region.kort)} och ${kr(t.max.pris)} ${iReg(t.max.region.kort)}, mot referenspriset ${kr(t.refSumma)}.` : null,
      ];
    },
  },
  visdomstand: {
    huvud: ["401"], extra: ["404", "402"], namn: "en tanduttagning",
    text: (s, kr) => {
      const k = regionPris(["404"]);
      return [
        `Att dra ut en tand (401) kostar hos Folktandvården mellan ${kr(s.min.pris)} (${s.min.region.kort}) och ${kr(s.max.pris)} (${s.max.region.kort}); mittregionen tar ${kr(s.med)}.`,
        k ? `Kirurgisk tandborttagning (404) har ett spann från ${kr(k.min.pris)} ${iReg(k.min.region.kort)} till ${kr(k.max.pris)} ${iReg(k.max.region.kort)}. Ligger den ensam på perioden blir egenkostnaden för en 40-åring ${kr(k.min.du)} i den billigaste regionen och ${kr(k.max.du)} i den dyraste.` : null,
      ];
    },
  },
  krona: {
    huvud: ["800"], extra: ["801", "802"], namn: "en tandkrona",
    text: (s, kr) => [
      `För en tandstödd krona (800) skiljer Folktandvårdens pris ${kr(diff(s))} mellan billigaste region (${s.min.region.kort}, ${kr(s.min.pris)}) och dyraste (${s.max.region.kort}, ${kr(s.max.pris)}).${s.overAntal === s.antal ? ` Ingen region tar referenspriset ${kr(s.refSumma)} eller mindre.` : ""}`,
      `Den som fyller 67 eller mer och får kronan på tandposition 1–5 inom den särskilda tandvårdsersättningen betalar ändå samma belopp i alla regioner, eftersom kliniken då inte får ta mer än referenspriset.`,
    ],
  },
  implantat: {
    huvud: ["420", "421", "858", "850"], extra: [], namn: "ett implantat med krona",
    text: (s, kr) => [
      `Ett implantat med krona – implantatet (420), operationen (421), distansen (858) och implantatkronan (850) – kostar hos Folktandvården från ${kr(s.min.pris)} ${iReg(s.min.region.kort)} till ${kr(s.max.pris)} ${iReg(s.max.region.kort)}.`,
      `I den dyraste regionen är det ${kr(s.max.over)} över summan av referenspriserna, ett belopp som inte ger någon ersättning. Tabellen tar bara med de ${s.antal} regioner där alla fyra åtgärderna har ett fast pris i listan; för övriga saknas något av priserna i vår sammanställning.`,
    ],
  },
  bro: {
    huvud: ["800", "801", "804"], extra: [], namn: "en bro med två kronor och en hängande led",
    text: (s, kr) => [
      `En bro med två stödkronor och en hängande led (800 + 801 + 804) kostar hos Folktandvården ${kr(s.min.pris)} ${iReg(s.min.region.kort)} och ${kr(s.max.pris)} ${iReg(s.max.region.kort)}.`,
      `Eftersom bron ligger över 3 000 kr ger högkostnadsskyddet ersättning redan första gången, men bara på referenspriserna (${kr(s.refSumma)}): en 40-åring betalar ${kr(s.min.du)} respektive ${kr(s.max.du)}.`,
    ],
  },
  tandprotes: {
    huvud: ["828"], extra: ["827"], namn: "en helprotes i överkäken",
    text: (s, kr) => [
      `En helprotes i överkäken (828) kostar lika mycket som referenspriset ${kr(s.refSumma)} i ${st(s.likaAntal, "region", "regioner")}. Dyrast är ${s.max.region.kort} med ${kr(s.max.pris)}, och mittregionen tar ${kr(s.med)}.`,
      `Avtagbara proteser kan ingå i den särskilda tandvårdsersättningen för den som fyller 67 eller mer, och då gäller referenspriset som tak oavsett region.`,
    ],
  },
  bettskena: {
    huvud: ["601"], extra: ["602"], namn: "en hård bettskena",
    text: (s, kr) => [
      `Referenspriset ${kr(s.refSumma)} för en hård bettskena i överkäken (601) är också priset i ${st(s.likaAntal, "region", "regioner")}. Dyrast är ${s.max.region.kort} med ${kr(s.max.pris)}, ${kr(s.max.over)} över referenspriset, och mittregionen tar ${kr(s.med)}.`,
    ],
  },
  "akut-tandvard": {
    huvud: ["103", "121", "521"], extra: ["301", "302"], namn: "ett akut besök med trepanation",
    text: (s, kr) => {
      const u = regionPris(["103"]);
      return [
        `Ett akut besök med undersökning (103), en röntgenbild (121) och akut trepanation (521) kostar hos Folktandvården från ${kr(s.min.pris)} ${iReg(s.min.region.kort)} till ${kr(s.max.pris)} ${iReg(s.max.region.kort)}.`,
        u ? `Den akuta undersökningen ensam (103) kostar ${kr(u.min.pris)}–${kr(u.max.pris)}, och ${u.overAntal === u.antal ? "alla regioner" : `${u.overAntal} av ${u.antal} regioner`} tar mer än referenspriset ${kr(u.refSumma)}. Jour- och helgtillägg ingår inte i siffrorna.` : null,
      ];
    },
  },
  tandreglering: { huvud: ["905"], extra: ["900", "901", "902", "903", "904", "906", "907", "908"], namn: "tandreglering", text: () => [] },
};
