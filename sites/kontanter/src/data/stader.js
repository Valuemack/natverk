// Egen text per storstad. Varje mening bygger på uppgifter i PTS-utdraget för just den kommunen
// (siffrorna sätts in vid bygget via c = sammanställningen i [stad].astro).
export const STADSTEXT = {
  stockholm: {
    ingress: (c) => `Stockholms kommun har flest uttagsställen i landet: ${c.n} adresser, varav ${c.dygn} är öppna dygnet runt. ` +
      `Nästan hälften ligger inom postorten Stockholm, och resten är spridda över ${c.orter - 1} andra postorter från Hässelby till Farsta.`,
    noter: (c) => [
      `ICA Banken har flest ställen (${c.a("ICA Banken")}), men det är Bankomat AB som har flest automater öppna dygnet runt (${c.d("Bankomat")}).`,
      `Valutaväxlarna FOREX Bank och ChangeGroup har tillsammans ${c.valuta} adresser i kommunen, bland annat vid Cityterminalen och på Drottninggatan.`,
      `Arlanda ligger inte i Stockholms kommun utan i Sigtuna. Uttagen där finns under flygplatserna på sidan om valutaväxling.`,
    ],
  },
  goteborg: {
    ingress: (c) => `I Göteborgs kommun finns ${c.n} uttagsställen, och ${c.dygn} av dem håller öppet dygnet runt. ` +
      `Bankomat AB och ICA Banken har lika många adresser här, ${c.a("Bankomat")} vardera, men ${c.d("Bankomat")} av Bankomats adresser är öppna hela dygnet mot ${c.d("ICA Banken")} av ICA Bankens.`,
    noter: (c) => [
      `Två uttag ligger inne på Liseberg och kräver entrébiljett, och en av Bankomats automater är en säsongsautomat som enligt rapporten är stängd 30 veckor om året.`,
      `I södra skärgården finns ICA-butiker med uttag på Donsö och Styrsö.`,
      `Landvetter flygplats ligger i Härryda kommun och redovisas på sidan om valutaväxling.`,
    ],
  },
  malmo: {
    ingress: (c) => `Malmö kommun har ${c.n} uttagsställen, ${c.dygn} av dem öppna dygnet runt. ` +
      `Nästan alla ligger inom postorten Malmö; Limhamn, Bunkeflostrand, Oxie och Tygelsjö har några få.`,
    noter: (c) => [
      `Nokas har lika många adresser som Bankomat AB i Malmö (${c.a("Nokas")}), och på ${c.nokasAvgift} av Nokas adresser tar automaten 15–25 kronor per uttag.`,
      `Malmö Airport vid Sturup ligger i Svedala kommun och finns med bland flygplatserna på sidan om valutaväxling.`,
    ],
  },
  uppsala: {
    ingress: (c) => `Uppsala kommun har ${c.n} uttagsställen. ${c.dygn} av dem är öppna dygnet runt, och flest finns inne i staden Uppsala, ${c.ort("Uppsala")} adresser.`,
    noter: (c) => [
      `Utanför staden finns uttag i Almunge, Björklinge, Knutby och Storvreta.`,
      `FOREX Bank har både butik och automat i Gränbystaden, och automaten där är öppen dygnet runt.`,
    ],
  },
  linkoping: {
    ingress: (c) => `Linköpings kommun har ${c.n} uttagsställen, och ${c.dygn} av dem är öppna dygnet runt. ` +
      `Utanför staden finns enstaka uttag i Bestorp, Linghem, Ljungsbro, Sturefors, Vikingstad och Vreta Kloster.`,
    noter: (c) => [
      `Bankomat AB har ${c.a("Bankomat")} adresser i kommunen och ${c.d("Bankomat")} av dem är öppna dygnet runt.`,
      `Både FOREX Bank och ChangeGroup finns i Linköping, så här går det också att växla eller ta ut hos en valutaväxlare.`,
    ],
  },
  orebro: {
    ingress: (c) => `Örebro kommun har ${c.n} uttagsställen, och ${c.dygn} av dem är öppna dygnet runt. ` +
      `Här har Nokas fler adresser än Bankomat AB, ${c.a("Nokas")} mot ${c.a("Bankomat")}, och därför kostar en större andel av uttagsställena en avgift här än i de fem andra storstäderna.`,
    noter: (c) => [
      `${c.nokasAvgift} av Nokas automater i kommunen tar 15–25 kronor per uttag.`,
      `Utanför staden finns uttag i Glanshammar, Odensbacken, Stora Mellösa och Vintrosa.`,
    ],
  },
};
