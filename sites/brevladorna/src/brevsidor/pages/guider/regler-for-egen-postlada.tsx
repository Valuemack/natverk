import { Faktaruta, Tabell, type Guide } from "../../components/guider/GuideMall";
import { KALLOR } from "../../components/guider/kallor";

export const reglerEgenPostlada: Guide = {
  path: "/guider/regler-for-egen-postlada",
  title: "Regler för postlåda hemma: 200 meter, höjd, lås och namn",
  description: "Var får postlådan sitta, hur högt, får den ha lås och måste namnet stå på den? Så säger PTS och Skatteverket, och det här är fortfarande oklart om lådan.",
  h1: "Regler för postlådan hemma – avstånd, höjd, lås och namn",
  kort: "Avståndsregeln på 200 meter, samråd före en flytt, lås, namn på lådan och fastighetsbox, enligt PTS och Skatteverket.",
  publicerad: "2026-11-26",
  uppdaterad: "2026-11-26",
  vinkel: "utdelning",
  svar: (
    <p>
      Regler för postlåda hemma: din post ska delas ut i din postanordning, det vill säga postlådan, brevinkastet eller ditt fack i en
      fastighetsbox. Anvisar PostNord en ny plats får den enligt PTS ligga högst 200 meter från entrén, och samråd krävs först. Mått och
      utformning ska PostNord publicera. Namnet ska enligt Skatteverket stå både på dörren och på lådan.
    </p>
  ),
  avsnitt: [
    {
      id: "vem-bestammer",
      rubrik: "Vem bestämmer vad som gäller?",
      innehall: (
        <>
          <p>
            Tre aktörer styr. <strong>PTS</strong> (Post- och telestyrelsen) har gett ut föreskrifter om utdelning av post, PTSFS 2022:20. De
            gäller från 1 april 2023 och riktar sig till den postoperatör som ansvarar för den samhällsomfattande posttjänsten, vilket i dag är
            PostNord. <strong>PostNord</strong> ska enligt föreskrifterna göra specifikationer tillgängliga för hur en fungerande postlåda ska
            se ut och placeras. <strong>Skatteverket</strong> påverkar genom folkbokföringen vad som ska stå på lådan.
          </p>
          <p>
            Föreskrifterna använder ordet <em>postanordning</em> för allt som tar emot post: postlåda, brevinkast, fack i en fastighetsbox och
            liknande. Grundregeln är att posten ska delas ut där. Undantagen tar vi upp i avsnitten om avstånd och lås.
          </p>
          <Faktaruta rubrik="Därför saknas vissa mått här">
            <p>
              PostNord publicerar sina specifikationer för höjd, mått och utformning på postnord.se. Sajten blockerar automatiska besök, så de
              exakta måtten har vi inte kunnat läsa. I guiden står bara regler som vi har sett i källan, och det framgår när något är osäkert.
            </p>
          </Faktaruta>
        </>
      ),
    },
    {
      id: "placering",
      rubrik: "Var får postlådan sitta? Högst 200 meter bort",
      innehall: (
        <>
          <p>
            PostNord får anvisa en ny plats för din låda. 6 § i PTS föreskrifter sätter gränsen: platsen får ligga <strong>högst 200 meter
            från adressplatsen</strong>, som oftast är husets entré. Först måste PostNord ha utrett att en låda faktiskt kan sättas upp där och
            att placeringen inte bryter mot någon lag. Går det inte, fortsätter utdelningen till lådan du redan har.
          </p>
          <p>Enligt 7 § får avståndet bli längre än 200 meter i fyra fall:</p>
          <ol>
            <li>du och PostNord har kommit överens om det,</li>
            <li>den nya platsen ligger inte längre bort än den nuvarande,</li>
            <li>du bor inte stadigvarande på adressen, det vill säga inte i sex månader i sträck eller längre, eller</li>
            <li>det krävs för utdelningen utanför tätort, och den nya platsen ligger inte längre bort än den gamla.</li>
          </ol>
          <p>
            Dessutom säger PTS allmänna råd att lådan bör sitta ihop med andra lådor och där mottagarna ändå brukar röra sig.
          </p>
          <h3>Samråd innan lådan flyttas</h3>
          <p>
            Före en ny anvisning ska PostNord inleda samråd med de postmottagare och fastighetsägare som berörs, och med andra som har ett
            befogat intresse (8 §). Samrådet ska starta senast sex månader före ändringen och dokumenteras. PostNord ska berätta varför
            ändringen görs, ta ställning till andra förslag och tala om att du kan klaga både hos PostNord och hos PTS.
          </p>
          <p>
            Är PostNord, fastighetsägaren och övriga med befogat intresse överens får flytten genomföras, även om en enskild mottagare är emot.
            Enligt de allmänna råden bör besked om ändringar i utdelningen komma senast tre månader i förväg.
          </p>
        </>
      ),
    },
    {
      id: "utanfor-tatort",
      rubrik: "På landsbygden: lådan vid vägen",
      innehall: (
        <>
          <p>
            Utanför tätort, alltså utanför orter med minst 200 invånare, gäller 10 §. Där delas posten ut i en låda utmed brevbärarens färdväg,
            antingen vid en huvudväg eller vid en sidoväg.
          </p>
          <Tabell rubrik="Var lådan sitter utanför tätort (PTSFS 2022:20)">
            <thead>
              <tr><th scope="col">Om</th><th scope="col">Då sitter lådan</th></tr>
            </thead>
            <tbody>
              <tr><td>Adressplatsen ligger närmare huvudvägen än 200 meter</td><td>Vid huvudvägen</td></tr>
              <tr><td>Sidovägen har minst två lådor per kilometer som används stadigvarande</td><td>Vid sidovägen</td></tr>
              <tr><td>Avståndet mellan två platser för postmottagning</td><td>Minst 200 meter, enligt de allmänna råden</td></tr>
            </tbody>
          </Tabell>
          <p>
            Vilket fordon och vilken väg som används bestämmer PostNord. Enligt de allmänna råden bör färdvägen gå på vägar som går att köra
            året om och där det finns plats att vända. Det kan betyda att lådan måste stå på en bestämd sida av vägen eller på en gemensam
            plats. Hör med PostNord innan du sätter upp en ny låda.
          </p>
        </>
      ),
    },
    {
      id: "hojd",
      rubrik: "Hur högt ska postlådan sitta?",
      innehall: (
        <>
          <p>
            PTS föreskrifter innehåller inget mått. Enligt 5 § är det PostNord som ska tillgängliggöra specifikationerna för en ändamålsenligt
            utformad och placerad låda, och det är dem du ska rätta dig efter.
          </p>
          <p>
            Ett färskt exempel visar att höjden spelar roll. I oktober 2026 skrev Ystads Allehanda att villaägare runt Bussjö hade fått brev
            från PostNord med rubriken <em>Din postlåda – min arbetsmiljö</em>, där de ombads se över sina lådor. Bakgrunden var brevbärarnas
            arbetsmiljö i nya, högre fordon. En av de boende hade höjt sin låda till 110 centimeter över marken, vilket tidningen kallade
            önskad höjd.
          </p>
          <p>
            Butiker och andra guider brukar ange 100–115 centimeter till öppningen. Den uppgiften har vi inte kunnat stämma av mot PostNords
            egen sida. Se den som ett riktvärde och fråga PostNord innan du borrar. Har PostNord skickat brev om just din låda är det brevet som
            gäller.
          </p>
        </>
      ),
    },
    {
      id: "las",
      rubrik: "Får postlådan ha lås?",
      innehall: (
        <>
          <p>
            Någon regel från PTS som förbjuder eller kräver lås har vi inte hittat. Det avgörande är att brevbäraren kommer åt att lägga i
            posten. Som exempel på ett varaktigt hinder nämner föreskrifterna att PostNord under en längre tid inte har tillgång till lådan
            längs färdvägen. Då får posten lämnas på ett utlämningsställe i stället (11 §).
          </p>
          <p>
            En låsbar låda med ett inkast som brevbäraren kan använda utan nyckel fungerar därför. Behövs nyckel även för inkastet kan
            posten i stället hänvisas till ett <a href="/postombud">postombud</a>. Samma paragraf tillåter att brev som ska kvitteras,
            eller som inte får plats i lådan, lämnas ut via ett utlämningsställe.
          </p>
        </>
      ),
    },
    {
      id: "namnskylt",
      rubrik: "Måste ditt namn stå på brevlådan?",
      innehall: (
        <>
          <p>
            Ja. Enligt Skatteverket ska namnet stå på dörren och på post- eller fastighetsboxen i entrén. Det gäller också om du är inneboende
            eller hyr i andra hand. Det är namnet som talar om för brevbäraren att posten är din.
          </p>
          <p>
            Är du inneboende ska du inte skriva c/o i flyttanmälan. Skatteverket registrerar inte c/o i folkbokföringsadressen, så det är
            namnet på lådan som gör att posten hittar fram.
          </p>
          <p>
            Regler om skyltens storlek eller material har vi inte hittat. Skriv tydligt, ta med alla efternamn i hushållet och välj en skylt som
            klarar regn och kyla.
          </p>
        </>
      ),
    },
    {
      id: "flerfamiljshus",
      rubrik: "Fastighetsbox i flerbostadshus",
      innehall: (
        <>
          <p>
            I många flerbostadshus kommer posten till en fastighetsbox i entrén och inte till ett inkast i lägenhetsdörren. PTS räknar ett fack
            i fastighetsboxen som en postanordning, på samma sätt som en vanlig postlåda.
          </p>
          <ul>
            <li><strong>Namn:</strong> på facket i boxen och på lägenhetsdörren.</li>
            <li><strong>Lägenhetsnummer:</strong> ingår i din folkbokföringsadress och skrivs ut på post från myndigheter. Uppge rätt nummer när du flyttar.</li>
            <li><strong>Ett fack per hushåll:</strong> enligt PTS allmänna råd bör post till alla i samma hushåll delas ut i en och samma postanordning. Har någon i hushållet företag på adressen bör företagets post också hamna där.</li>
          </ul>
          <p>
            Boxen sitter i husets gemensamma entré. Är facket trasigt eller saknar ditt namn är det därför i regel hyresvärden eller
            bostadsrättsföreningen du ska vända dig till, inte PostNord.
          </p>
        </>
      ),
    },
    {
      id: "oklart",
      rubrik: "Det här har vi inte kunnat bekräfta",
      innehall: (
        <>
          <p>Följande har vi inte kunnat kontrollera i någon officiell källa, och vi gissar inte:</p>
          <ul>
            <li>vilken höjd och vilka mått PostNord kräver för postlådan,</li>
            <li>om namnskylten har krav på storlek eller utformning,</li>
            <li>om PostNord ställer allmänna krav på lås eller inkast, utöver att brevbäraren ska komma åt att lägga i posten.</li>
          </ul>
          <p>
            Tänker du sätta upp en ny låda eller ändra den du har? Stäm av med PostNord innan du börjar.
          </p>
        </>
      ),
    },
  ],
  fragor: [
    {
      fraga: "Hur långt från huset får postlådan sitta?",
      svar: <p>Anvisar PostNord en ny plats får den som huvudregel ligga högst 200 meter från entrén. Ett längre avstånd är bara tillåtet i undantagsfallen i 7 § PTSFS 2022:20.</p>,
    },
    {
      fraga: "Får PostNord flytta min postlåda utan att fråga mig?",
      svar: <p>Nej. Samråd med postmottagare och fastighetsägare ska inledas senast sex månader innan PostNord anvisar en ny plats. Är PostNord och fastighetsägaren överens kan flytten ändå bli av.</p>,
    },
    {
      fraga: "Är lås på postlådan tillåtet?",
      svar: <p>Något förbud har vi inte hittat, men brevbäraren måste kunna lägga i posten. Kommer PostNord inte åt lådan under en längre tid kan posten hänvisas till ett utlämningsställe.</p>,
    },
    {
      fraga: "Behöver mitt namn stå på postlådan?",
      svar: <p>Ja. Skatteverket skriver att namnet ska finnas på dörren och på post- eller fastighetsboxen, även för den som är inneboende eller hyr i andra hand.</p>,
    },
    {
      fraga: "Vilken höjd ska postlådan ha?",
      svar: <p>Specifikationerna ska PostNord publicera, och dem har vi inte kunnat kontrollera. I ett aktuellt fall i Skåne beskrevs 110 centimeter över marken som önskad höjd.</p>,
    },
    {
      fraga: "Var klagar jag på en ny placering?",
      svar: <p>Börja hos PostNord. Under samrådet ska PostNord enligt PTS allmänna råd också berätta att du kan klaga hos PTS.</p>,
    },
  ],
  relaterat: [
    { href: "/guider/brevlada-borttagen", namn: "Brevlådan är borttagen", text: "när den gula lådan på gatan försvinner" },
    { href: "/brevlada/nara-mig", namn: "Brevlådor nära mig" },
    { href: "/brevlada", namn: "Alla brevlådor i Sverige" },
    { href: "/postombud/nara-mig", namn: "Postombud nära mig", text: "om posten hänvisas till ett ombud" },
    { href: "/guider/skicka-brev-till-myndighet-i-tid", namn: "Skicka brev till myndighet i tid" },
  ],
  kallor: [KALLOR.ptsfs, KALLOR.ptsRegler, KALLOR.skvPostRattAdress, KALLOR.skvLagenhetsnummer, KALLOR.ystadPostlada],
};
