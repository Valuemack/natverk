// Kedjornas tjänster enligt kedjornas egna webbplatser (lästa 2026-12-02, sammanfattade med egna ord).
// Bara tjänster som kedjan själv listar. Att en tjänst finns i kedjan betyder inte att varje apotek erbjuder den;
// kedjorna anger själva "på flera apotek" för en del. DOZ Apotek: dozapotek.se spärrar vår läsning i robots.txt,
// därför inga uppgifter här. Kundtjänstnumret räknas fram ur kedjornas apotekssök (data/apotek.json).
export const HAMTAD = "2026-12-02";

export const TJANSTER = {
  "Apoteket": {
    url: "https://www.apoteket.se/tjanster/",
    lista: [
      ["Vaccination", "vaccinering på apotek"],
      ["Medicinsk håltagning i öronen", "öronhåltagning som utförs som en hälsotjänst"],
      ["Läkemedels- och receptrådgivning", "hjälp att förstå sina läkemedel och recept"],
      ["Blodtrycksmätning", "mätning av blodtrycket"],
      ["Inhalationshjälp", "genomgång av hur en inhalator används"],
      ["Beställa och förnya recept", "via tjänsten Mina recept"],
      ["ApoDos", "läkemedel förpackade i dospåsar som abonnemang"],
      ["Digitala vårdtjänster", "bland annat fysioterapi, psykolog, kvinnohälsa och artrosbehandling på nätet"],
    ],
  },
  "Kronans Apotek": {
    url: "https://www.kronansapotek.se/tjanster/",
    lista: [
      ["Fråga farmaceuten", "frågor om läkemedel per telefon eller med återuppringning"],
      ["Vaccination", "bland annat mot influensa och TBE samt inför resor"],
      ["Kolla prickarna", "kontroll av födelsemärken och leverfläckar"],
      ["Öronhåltagning", "även ett alternativ för den som är nickelallergisk"],
      ["Blodtrycksmätning", "mätning av blodtrycket"],
      ["Ansiktsbehandling", "utförs av hudvårdsspecialister"],
      ["Inhalationsvägledning", "hjälp att använda inhalatorn rätt"],
    ],
  },
  "Apotek Hjärtat": {
    url: "https://www.apotekhjartat.se/tjanster/",
    lista: [
      ["Vaccination", "på flera apotek, i samarbete med Min Doktor"],
      ["Blodtrycksmätning", "på flera apotek, i samarbete med vårdgivaren Friska"],
      ["Medicinsk öronhåltagning", "på flera apotek, i samarbete med Blomdahl Medical"],
      ["Hyra bröstpump", "uthyrning på flera apotek"],
      ["Hjärtats hälsokvitto", "kostnadsfria hälsotester på nätet om levnadsvanor"],
      ["Abonnemang för läkemedel", "återkommande leverans av läkemedel"],
      ["Digital vård", "bland annat artrosbehandling, viktrådgivning och veterinär på nätet"],
    ],
  },
};
