// tandläkarpriser.se – en prissajt med TLV:s referens- och kommunpriser, Folktandvårdens regionala prislistor och
// privata klinikers publicerade priser. Mottagningarna (1177 Hitta vård + OpenStreetMap) visas enligt ägarbeslut
// 2026-12-09; licensfrågan med Inera är öppen, se data/LICENS-OCH-KALLOR.txt.

// Datum då innehållet och datan senast granskades (inte byggdagen – ändra bara när något faktiskt ändras).
export const UPPDATERAD = "2026-12-09";
export const PUBLICERAD = "2026-12-09";

export const SITE = {
  tema: "tand",
  tagline: "Vad tandvården kostar – och vad du betalar själv",
  tjanstText: "Oberoende tjänst · Prisinformation, inte vårdråd · Tandvärk när kliniken är stängd: 1177 · Livsfara: 112",
  kallor: ["TLV: referenspriser och Tandpriskollens kommunstatistik", "Folktandvården: regionernas prislistor", "Klinikernas egna prislistor", "1177 Vårdguiden och © OpenStreetMaps bidragsgivare: mottagningar", "Försäkringskassan: tandvårdsstödet", "Regeringen: tandvård för äldre 2026"],
  namn: "Tandläkarpriser",
  visningsnamn: "tandläkarpriser.se",
  url: "https://xn--tandlkarpriser-9hb.se",
  beskrivning: "Vad kostar tandläkaren? Referenspriser för 200 behandlingar, prisskillnader mellan kommuner och en kalkylator för vad du betalar efter tandvårdsstödet.",
  organisation: "tandläkarpriser.se",
  kontakt: "info@tandläkarpriser.se",
  kontaktHref: "mailto:info@xn--tandlkarpriser-9hb.se",
  farg: "#0e5c6b",
  meny: [
    { namn: "Räkna ut", href: "/#kalkylator" },
    { namn: "Alla priser", href: "/priser/" },
    { namn: "Billigaste tandläkaren per kommun", href: "/billigast-tandlakare/" },
    { namn: "Högkostnadsskydd", href: "/hogkostnadsskydd-tandvard/" },
    { namn: "67 år och äldre", href: "/tandvard-67-ar/" },
  ],
  sidfot: [
    { namn: "Om tandläkarpriser.se", href: "/om/" },
    { namn: "Källor och metod", href: "/om/#kallor" },
    { namn: "Tandvårdsbidrag", href: "/tandvardsbidrag/" },
    { namn: "Integritet och cookies", href: "/integritet/" },
  ],
  sidfotText: "Allmän prisinformation, inte vårdråd. Vilken behandling du behöver avgör tandläkaren. Du har rätt till en prisuppgift innan behandlingen.",
  natverk: [],
};

// Klistrad CTA: samma uppgift på varje sida – räkna ut sitt eget pris.
export const CTA = { huvud: { text: "Räkna ut ditt pris", href: "/#kalkylator" }, sekundar: { text: "Alla priser", href: "/priser/" } };
export const CTA_START = { huvud: { text: "Jämför kommuner", href: "/billigast-tandlakare/" }, sekundar: { text: "Alla priser", href: "/priser/" } };
