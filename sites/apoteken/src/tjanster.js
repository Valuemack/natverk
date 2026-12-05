// Kedjornas tjänster så som kedjorna själva listar dem på sina tjänstesidor, lästa 2026-12-04.
// Beskrivningarna är våra egna sammanfattningar. "plats" = vad kedjan själv anger:
//   "vissa"   – kedjan skriver att tjänsten finns på flera/vissa apotek, inte alla
//   "apotek"  – tjänsten utförs på apotek, utan uppgift om hur många
//   "digital" – tjänsten sker på nätet, i app eller per telefon
//   null      – kedjans sida anger inte var
// DOZ Apotek: dozapotek.se stänger ute vår läsning i robots.txt, så inga uppgifter om kedjans tjänster.
export const LAST = "2026-12-04";

export const KALLOR = {
  "Kronans Apotek": "https://www.kronansapotek.se/tjanster/",
  "Apoteket": "https://www.apoteket.se/tjanster/",
  "Apotek Hjärtat": "https://www.apotekhjartat.se/tjanster/",
};

// Tjänster som kan jämföras mellan kedjorna (samma sak under olika namn).
export const JAMFORBARA = [
  { id: "vaccination", namn: "Vaccination", Kronan: "Influensa, TBE och resevaccin nämns", Apoteket: "Ja", Hjartat: "På flera apotek, via Min Doktor" },
  { id: "blodtryck", namn: "Blodtrycksmätning", Kronan: "Ja", Apoteket: "Ja", Hjartat: "På flera apotek, via Friska" },
  { id: "oronhal", namn: "Öronhåltagning", Kronan: "Ja, med alternativ vid nickelallergi", Apoteket: "Ja, medicinsk håltagning", Hjartat: "På flera apotek, via Blomdahl Medical" },
  { id: "inhalation", namn: "Hjälp med inhalator", Kronan: "Ja", Apoteket: "Ja", Hjartat: "Nämns inte" },
  { id: "radgivning", namn: "Läkemedelsfrågor utöver disken", Kronan: "Fråga farmaceuten per telefon eller med återuppringning", Apoteket: "Rådgivning om läkemedel och recept", Hjartat: "Nämns inte som egen tjänst" },
  { id: "dos", namn: "Dosförpackade läkemedel / abonnemang", Kronan: "Nämns inte", Apoteket: "Ja, dospåsar som abonnemang", Hjartat: "Abonnemang på läkemedel" },
  { id: "hud", namn: "Hud: födelsemärken eller ansiktsbehandling", Kronan: "Kontroll av födelsemärken och ansiktsbehandling", Apoteket: "Nämns inte", Hjartat: "Ansiktsbehandling" },
  { id: "digital", namn: "Vård på nätet", Kronan: "Nämns inte", Apoteket: "Fysioterapi, psykolog, kvinnohälsa, artros m.m.", Hjartat: "Digital vård, artros, viktstöd, veterinär" },
  { id: "brostpump", namn: "Hyra bröstpump", Kronan: "Nämns inte", Apoteket: "Nämns inte", Hjartat: "På flera apotek" },
];
export const KOLUMN = { "Kronans Apotek": "Kronan", "Apoteket": "Apoteket", "Apotek Hjärtat": "Hjartat" };

// Hela listan per kedja, i den ordning kedjan visar dem.
export const PER_KEDJA = {
  "Kronans Apotek": [
    { namn: "Fråga farmaceuten", text: "läkemedelsfrågor besvaras per telefon, antingen när du ringer eller genom att farmaceuten ringer upp", plats: "digital" },
    { namn: "Vaccination", text: "kedjan nämner influensa, TBE och vaccin inför resor", plats: null },
    { namn: "Kolla prickarna", text: "någon tittar på födelsemärken och leverfläckar", plats: null },
    { namn: "Öronhåltagning", text: "med ett alternativ för den som inte tål nickel", plats: null },
    { namn: "Blodtrycksmätning", text: "mätning av blodtrycket", plats: null },
    { namn: "Ansiktsbehandling", text: "utförs av hudvårdsspecialister", plats: null },
    { namn: "Inhalationsvägledning", text: "genomgång av hur inhalatorn ska användas", plats: null },
  ],
  "Apoteket": [
    { namn: "Vaccination", text: "vaccin ges på apoteket", plats: "apotek" },
    { namn: "Medicinsk öronhåltagning", text: "håltagning i örsnibben som hälsotjänst", plats: null },
    { namn: "Rådgivning om läkemedel och recept", text: "genomgång av vad läkemedlen och recepten innebär", plats: null },
    { namn: "Blodtrycksmätning", text: "personalen hjälper till att mäta", plats: "apotek" },
    { namn: "Hjälp med inhalator", text: "hur inhalatorn används rätt", plats: null },
    { namn: "Mina recept", text: "beställa och förnya recept", plats: "digital" },
    { namn: "Dosförpackade läkemedel", text: "läkemedel sorterade i påsar per tillfälle, som abonnemang; kedjan nämner både Apodos och DosPac", plats: "digital" },
    { namn: "Vård på nätet", text: "bland annat kvinnohälsa, artrosbehandling, fysioterapi och psykolog", plats: "digital" },
    { namn: "Klimakterieappen", text: "stöd under klimakteriet i en app", plats: "digital" },
  ],
  "Apotek Hjärtat": [
    { namn: "Vaccination", text: "tillsammans med Min Doktor", plats: "vissa" },
    { namn: "Blodtrycksmätning", text: "tillsammans med vårdgivaren Friska", plats: "vissa" },
    { namn: "Medicinsk öronhåltagning", text: "tillsammans med Blomdahl Medical", plats: "vissa" },
    { namn: "Hyra bröstpump", text: "uthyrning", plats: "vissa" },
    { namn: "Hjärtats hälsokvitto", text: "gratis test på nätet om levnadsvanor", plats: "digital" },
    { namn: "Abonnemang för läkemedel", text: "läkemedel som skickas regelbundet", plats: null },
    { namn: "Digital vård", text: "bland annat artrosbehandling, viktstöd och veterinär på nätet", plats: "digital" },
  ],
};

export const PLATS_TEXT = { vissa: "på flera av kedjans apotek", apotek: "på apotek", digital: "på nätet eller per telefon" };
