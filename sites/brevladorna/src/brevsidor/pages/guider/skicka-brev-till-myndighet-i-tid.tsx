import { Faktaruta, Tabell, type Guide } from "../../components/guider/GuideMall";
import { KALLOR } from "../../components/guider/kallor";
import { BK } from "../../components/brevlada/kallor";
import { arbetsdag, dagText, helgdagar, idagISverige, plusDagar } from "../../components/postutdelning/helgdagar";

/** Fem arbetsdagar bakåt från en dag (postförordningen 6 §: 97 procent av inrikesbreven framme inom fem arbetsdagar). */
function femArbetsdagarFore(iso: string): string {
  let d = iso, n = 0;
  while (n < 5) { d = plusDagar(d, -1); if (arbetsdag(d)) n++; }
  return d;
}
const dagarMellan = (a: string, b: string) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 86400000);

/** Helgdagarna det närmaste året: fristen som flyttas till nästa arbetsdag, och när brevet då bör postas. */
function HelgdagsTabell() {
  const idag = idagISverige();
  const ar = Number(idag.slice(0, 4));
  const rader = [...helgdagar(ar), ...helgdagar(ar + 1)]
    .filter((h) => h.typ === "helgdag" && new Date(h.iso + "T12:00:00Z").getUTCDay() % 6 !== 0 && h.iso >= idag && h.iso <= plusDagar(idag, 365))
    .map((h) => {
      let frist = plusDagar(h.iso, 1);
      while (!arbetsdag(frist)) frist = plusDagar(frist, 1);
      const posta = femArbetsdagarFore(frist);
      return { h, frist, posta, dagar: dagarMellan(posta, frist) };
    })
    .filter((r, i, a) => a.findIndex((x) => x.frist === r.frist) === i);
  return (
    <Tabell rubrik="Fristen flyttas, posta tidigare">
      <thead><tr><th scope="col">Helgdag</th><th scope="col">Frist flyttas till</th><th scope="col">Posta senast</th><th scope="col">Kalenderdagar</th></tr></thead>
      <tbody>
        {rader.map((r) => <tr key={r.h.iso}><td>{r.h.namn} {dagText(r.h.iso)}</td><td>{dagText(r.frist)}</td><td>{dagText(r.posta)}</td><td>{r.dagar}</td></tr>)}
      </tbody>
    </Tabell>
  );
}

export const myndighetITid: Guide = {
  path: "/guider/skicka-brev-till-myndighet-i-tid",
  title: "Skicka brev till myndighet i tid: så räknas fristen",
  description: "Ankomstdagen avgör, inte poststämpeln. Så räknas ett brev in enligt förvaltningslagen, vad som gäller vid helgdag och hur tidigt du bör posta inför en frist.",
  h1: "Skicka brev till en myndighet i tid – räkna från ankomstdagen",
  kort: "Vilken dag ett brev räknas in hos myndigheten, vad som händer när sista dagen är en helgdag och hur tidigt du bör posta.",
  publicerad: "2026-11-26",
  uppdaterad: "2026-11-26",
  vinkel: "rek",
  svar: (
    <p>
      Skicka brev till en myndighet i tid genom att räkna bakåt från ankomstdagen. Enligt 22 § förvaltningslagen gäller dagen då brevet når
      myndigheten, inte dagen du postade det. Post som kommer en viss dag, och brev i myndighetens egen brevlåda vid dagens första tömning,
      räknas i regel in föregående arbetsdag. Lägg ändå in flera dagars marginal.
    </p>
  ),
  avsnitt: [
    {
      id: "huvudregeln",
      rubrik: "Ankomstdagen avgör, inte poststämpeln",
      innehall: (
        <>
          <p>
            Poststämpeln säger inget om huruvida brevet kom in i tid. Enligt 22 § förvaltningslagen har en handling kommit in den dag den når
            myndigheten eller en behörig befattningshavare. Det är alltså dagen då myndigheten tar emot brevet som räknas.
          </p>
          <p>
            Det gäller varje frist mot en myndighet: när du överklagar, begär omprövning, svarar på ett föreläggande eller lämnar en
            pappersdeklaration. Postar du brevet på sista dagen är det nästan alltid för sent när det kommer fram.
          </p>
        </>
      ),
    },
    {
      id: "foregaende-arbetsdag",
      rubrik: "Undantaget: brevet räknas in en dag tidigare",
      innehall: (
        <>
          <p>
            För den som skickar med post finns två hjälpregler i förvaltningslagen. Båda utgår från att post i praktiken inte hämtas eller töms
            förrän nästa morgon.
          </p>
          <h3>Brev och avier som kommer med posten</h3>
          <p>
            Kommer en handling med posten en viss dag, eller kommer en avi om en betald postförsändelse som innehåller handlingen, räknas den
            som inkommen närmast föregående arbetsdag. Undantaget är när det framstår som osannolikt att brevet eller avin redan dagen innan
            hade sorterats ut till myndigheten på ett postkontor.
          </p>
          <p>
            Tack vare regeln om avier kan ett brev som myndigheten ska hämta ut mot avi räknas in utifrån avin, även om själva brevet hämtas
            senare.
          </p>
          <h3>Brev i myndighetens egen brevlåda</h3>
          <p>
            Ligger handlingen i myndighetens egen brevlåda när den töms för första gången en dag, räknas även den som inkommen föregående
            arbetsdag. Ett brev du lägger i myndighetens låda på kvällen sista dagen kommer alltså in i tid. Skatteverkets tillfälliga
            deklarationslådor, som beskrivs längre ner, är sådana lådor.
          </p>
          <Faktaruta rubrik="Räkneexempel">
            <p>
              Sista dagen är en onsdag, och myndigheten får ditt brev på torsdagen. Då räknas det in onsdag och är i tid, så länge det inte
              framstår som osannolikt att brevet låg utsorterat för myndigheten redan på onsdagen. Delas brevet ut först på fredagen räknas det
              in torsdag. Då är det en dag sent.
            </p>
          </Faktaruta>
        </>
      ),
    },
    {
      id: "helgdag",
      rubrik: "Sista dagen infaller på en helg eller helgdag",
      innehall: (
        <>
          <p>
            Lagen (1930:173) om beräknande av lagstadgad tid flyttar sista dagen när den infaller på en lördag, en söndag eller en annan allmän
            helgdag, eller på midsommarafton, julafton eller nyårsafton. Då räcker det att du gör det på nästa vardag. Regeln gäller frister som
            står i lag, till exempel överklagandefristen i förvaltningslagen. Vissa frister, bland annat i rättegångsbalken och brottsbalken, är
            undantagna.
          </p>
          <p>
            Fristen flyttas, men posten går inte fortare för det. Runt jul, nyår och påsk är utdelningsdagarna färre, så då behöver du större
            marginal.
          </p>
          <p>
            Tabellen visar varje allmän helgdag det närmaste året som faller på en vardag, vilken dag en frist som går ut på helgdagen flyttas
            till, och när brevet bör ligga i lådan för att hinna fram. Vi räknar med postförordningens krav att 97 procent av inrikesbreven
            ska vara framme inom fem arbetsdagar, och med att lådan töms samma dag som du postar. Aftnar och helger räknas inte som
            arbetsdagar. Regeln om föregående arbetsdag ger i bästa fall en dag till, men den räknar tabellen inte med.
          </p>
          <HelgdagsTabell />
        </>
      ),
    },
    {
      id: "overklaga",
      rubrik: "Överklaga ett beslut inom tre veckor",
      innehall: (
        <>
          <p>
            Ett överklagande ska enligt 44 § förvaltningslagen ha kommit in till myndigheten som fattade beslutet inom tre veckor från dagen då
            du fick del av det. Du skickar det alltså till beslutsmyndigheten och inte till domstolen. Andra lagar kan ha andra frister, och hur
            du överklagar står alltid i beslutet.
          </p>
          <p>
            Beslutsmyndigheten kontrollerar sedan att överklagandet kom in i tid (45 §). Kom det för sent ska det avvisas, och då prövas inte
            det du har skrivit. Två undantag finns: förseningen beror på att myndigheten gav en felaktig besvärshänvisning, eller överklagandet
            har inom fristen kommit in till den myndighet som ska pröva det.
          </p>
        </>
      ),
    },
    {
      id: "skatteverket",
      rubrik: "Skatteverket: deklarationen på papper",
      innehall: (
        <>
          <p>
            Deklarationen för inkomståret 2025 skulle vara inne senast 4 maj 2026 för den som saknade anstånd. I ett pressmeddelande den 13
            april 2026 skrev Skatteverket att den skulle vara framme hos verket senast 4 maj, och rådde den som deklarerade på papper att posta
            senast 22 april. Det ger tolv dagars marginal.
          </p>
          <p>
            På 38 orter fanns dessutom tillfälliga deklarationslådor. Där gick det att lämna deklarationen dygnet runt till och med 4 maj. Den
            som inte hann kunde begära anstånd. Datumen för deklarationen 2027 publiceras av Skatteverket.
          </p>
        </>
      ),
    },
    {
      id: "forsakringskassan",
      rubrik: "Försäkringskassan: två månader",
      innehall: (
        <>
          <p>
            Försäkringskassan har längre frister. Vill du få ett beslut omprövat ska begäran vara inne inom <strong>två månader</strong> från
            dagen då du tog del av beslutet. Den ska vara skriftlig, på blankett 7024 eller som ett eget brev. Adressen som Försäkringskassan
            anger är Försäkringskassan, FE 179, 839 88 Östersund.
          </p>
          <p>
            Är du missnöjd med omprövningsbeslutet går det att överklaga till förvaltningsrätten. Också det överklagandet ska vara hos
            Försäkringskassan inom två månader, räknat från dagen då du tog del av omprövningsbeslutet. Vart du skickar det står i
            omprövningsbeslutet.
          </p>
          <Tabell rubrik="Fristerna i korthet">
            <thead>
              <tr><th scope="col">Vad</th><th scope="col">Frist</th><th scope="col">Räknas från</th></tr>
            </thead>
            <tbody>
              <tr><td>Överklagande enligt förvaltningslagen</td><td>3 veckor</td><td>Dagen du fick del av beslutet</td></tr>
              <tr><td>Omprövning, Försäkringskassan</td><td>2 månader</td><td>Dagen du tog del av beslutet</td></tr>
              <tr><td>Överklagande av omprövningsbeslut, Försäkringskassan</td><td>2 månader</td><td>Dagen du tog del av omprövningsbeslutet</td></tr>
              <tr><td>Deklaration 2026, utan anstånd</td><td>4 maj 2026</td><td>Fast datum</td></tr>
            </tbody>
          </Tabell>
        </>
      ),
    },
    {
      id: "marginal",
      rubrik: "Hur tidigt ska du posta?",
      innehall: (
        <>
          <p>
            Exakt när ett brev kommer fram kan ingen lova, men några siffror hjälper dig att räkna. Enligt PTS rapport Svensk postmarknad 2026
            delar PostNord numera ut varannan dag för de flesta tjänster. Under 2025 kom 94,4 procent av inrikesbreven fram inom två
            arbetsdagar, vilket är under det dåvarande kravet på 95 procent. Sedan 16 juni 2026 gäller ett nytt krav i postförordningen 6 §:
            inom tre arbetsdagar ska 85 procent vara framme och inom fem 97 procent.
          </p>
          <ul>
            <li>Räkna med flera arbetsdagar, och lägg till helger och helgdagar.</li>
            <li>Inför deklarationen rådde Skatteverket själv att posta tolv dagar före sista dagen.</li>
            <li>
              Hinn före lådans sista tömning. Ett brev som läggs i efter tömningen blir liggande till nästa tömningsdag. Tiden står på skylten;
              se <a href="/brevlada/tomningstider">tömningstider</a> eller leta upp en <a href="/brevlada/tomningstider#sena">brevlåda med sen
              tömning</a>.
            </li>
            <li>
              Är lådan redan tömd kan du lämna brevet hos ett postombud. Många tar emot frimärkta brev, se{" "}
              <a href="/postombud#nara-mig">postombud nära mig</a>.
            </li>
          </ul>
        </>
      ),
    },
    {
      id: "bevis",
      rubrik: "Kan du visa att brevet kom fram?",
      innehall: (
        <>
          <p>
            Ett vanligt brev ger inget bevis om när det kom fram. Är det viktigt, till exempel ett överklagande nära slutet av fristen, finns två
            vägar:
          </p>
          <ul>
            <li>
              <strong>Rekommenderat brev.</strong> Brevet får ett spårningsnummer, mottagaren får en avi och kvitterar ut brevet. I efterhand kan
              du se när det lämnades ut.
            </li>
            <li>
              <strong>Myndighetens e-tjänst.</strong> Finns en e-tjänst för ärendet kommer handlingen in direkt. Spara bekräftelsen.
            </li>
          </ul>
          <p>Ange alltid personnummer, ärendenummer och vilket beslut det gäller.</p>
        </>
      ),
    },
  ],
  fragor: [
    {
      fraga: "Räknas poststämpeln när brevet ska till en myndighet?",
      svar: <p>Nej, enligt förvaltningslagen räknas dagen då brevet når myndigheten. Post som kommer en viss dag räknas ändå in föregående arbetsdag, om det inte framstår som osannolikt att den redan då låg utsorterad för myndigheten på ett postkontor.</p>,
    },
    {
      fraga: "Vad händer med ett överklagande som kommer in för sent?",
      svar: <p>Enligt 45 § förvaltningslagen ska myndigheten avvisa det, och innehållet prövas inte. Ett undantag är när förseningen beror på en felaktig besvärshänvisning.</p>,
    },
    {
      fraga: "Sista dagen är en söndag. När måste brevet vara framme?",
      svar: <p>För frister som står i lag räcker det att brevet kommer in nästa vardag. Samma sak gäller lördagar, helgdagar, midsommarafton, julafton och nyårsafton.</p>,
    },
    {
      fraga: "Hur länge kan jag vänta med att begära omprövning hos Försäkringskassan?",
      svar: <p>Begäran ska vara inne inom två månader från dagen då du tog del av beslutet, och den ska vara skriftlig.</p>,
    },
    {
      fraga: "Hinner brevet om jag lägger det i myndighetens egen låda sent på kvällen?",
      svar: <p>Ja. Det som ligger i myndighetens brevlåda vid dagens första tömning räknas in föregående arbetsdag.</p>,
    },
    {
      fraga: "Måste jag skicka rekommenderat?",
      svar: <p>Nej. Men du får spårning och kvittens, och det kan vara värt det när fristen närmar sig.</p>,
    },
  ],
  relaterat: [
    { href: "/brevlada/tomningstider", namn: "Tömningstider", text: "när lådan töms och hur du läser skylten" },
    { href: "/brevlada/tomningstider#sena", namn: "Brevlådor med sen tömning" },
    { href: "/brevlada#hitta", namn: "Brevlådor nära mig" },
    { href: "/postombud#nara-mig", namn: "Postombud nära mig" },
    { href: "/brevlada#borttagen", namn: "Brevlådan är borttagen" },
  ],
  kallor: [KALLOR.forvaltningslagen, KALLOR.lagTid, KALLOR.skvPostaDekl, KALLOR.skvDeklDatum, KALLOR.fkInteNojd, KALLOR.ptsMarknad2026, BK.postforordningen],
};
