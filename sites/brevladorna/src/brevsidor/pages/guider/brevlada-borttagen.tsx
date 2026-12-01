import { Faktaruta, Tabell, type Guide } from "../../components/guider/GuideMall";
import { KALLOR } from "../../components/guider/kallor";

export const brevladaBorttagen: Guide = {
  path: "/guider/brevlada-borttagen",
  title: "Brevlåda borttagen – så hittar du en annan låda i dag",
  description: "Har din gula brevlåda försvunnit? Se hur många lådor PTS räknar kvar, vilka som töms varje dag och var du lämnar brevet i stället: annan låda eller ombud.",
  h1: "Brevlådan är borttagen – så hittar du en annan låda",
  kort: "Hur många gula lådor som står kvar enligt PTS, vilka som töms varje dag och var du lämnar brevet när din låda är borta.",
  publicerad: "2026-11-26",
  uppdaterad: "2026-11-26",
  vinkel: "brevlada",
  svar: (
    <p>
      Brevlåda borttagen? PTS räknade cirka 20 600 gula insamlingslådor i januari 2024, cirka 17 700 i januari 2025 och drygt 15 500 i
      början av 2026. Skälet är att det postas allt färre brev. Leta upp närmaste låda som står kvar, läs tömningstiden på skylten eller
      lämna brevet hos ett postombud.
    </p>
  ),
  avsnitt: [
    {
      id: "hitta-annan-lada",
      rubrik: "Så hittar du en låda som står kvar",
      innehall: (
        <ol>
          <li>
            <strong>Sök upp närmaste låda.</strong> På kartan <a href="/brevlada/nara-mig">brevlådor nära mig</a> ser du lådorna runt din
            position och deras tömningstider, när de finns registrerade.
          </li>
          <li>
            <strong>Läs skylten innan du går dit.</strong> Den nya lådan kan sitta längs en brevbärarslinga och tömmas tidigare på dagen än
            den du brukade använda.
          </li>
          <li>
            <strong>Välj en prioriterad låda</strong> om brevet måste i väg i dag. Sådana lådor töms varje dag, se nästa avsnitt.
          </li>
          <li>
            <strong>Gå till ett postombud.</strong> Många <a href="/postombud">postombud</a> tar emot brev som redan har frimärke.
          </li>
        </ol>
      ),
    },
    {
      id: "toms-i-dag",
      rubrik: "Töms lådan i dag? Det beror på sorten",
      innehall: (
        <>
          <p>
            PTS delar upp lådorna som står kvar i två sorter. Vilken sort du har framför dig avgör hur snart brevet kommer i väg.
          </p>
          <h3>Prioriterade lådor töms varje dag</h3>
          <p>
            Lite mer än 3 000 lådor är prioriterade. De töms dagligen och är placerade där mycket folk passerar. När PostNord lade ner
            postflyget i september 2025 tillkom fem prioriterade lådor till, mitt i Gällivare, Haparanda, Kalix, Kiruna och Överkalix. Med
            dem ska brev från landets nordligaste delar gå en dag fortare.
          </p>
          <h3>Lådor längs brevbärarens runda</h3>
          <p>
            Resten, ungefär 12 500 lådor, sitter utmed brevbärarnas slingor. De töms i samband med att posten delas ut. Enligt PTS delar
            PostNord numera ut varannan dag för de flesta tjänster, så en sådan låda töms inte säkert varje vardag.
          </p>
          <p>
            Måste brevet i väg i dag är en prioriterad låda oftast tryggast, men skylten på lådan gäller alltid. Hur du tolkar den står på
            sidan om <a href="/brevlada/tomningstider">tömningstider</a>. Ser du två lådor i olika färger bredvid varandra, läs{" "}
            <a href="/brevlada/gul-eller-bla">gul eller blå brevlåda</a>.
          </p>
        </>
      ),
    },
    {
      id: "darfor",
      rubrik: "Därför tar PostNord bort brevlådor",
      innehall: (
        <>
          <p>
            PostNord har gett ett enkelt skäl: för få brev postas. Det var beskedet i maj 2024, när bolaget meddelade att 2 900 gula lådor
            skulle bort. Enligt PTS har antalet brevförsändelser i Sverige minskat med 72 procent sedan slutet av 1990-talet. Bara under 2025
            föll de traditionella breven med 9 procent.
          </p>
          <p>
            Under 2024 gick PostNord igenom hur många lådor som behövs och var de ska stå. PTS beskriver översynen i rapporten Svensk
            postmarknad 2025. Från ungefär 20 600 lådor i januari 2024 gick antalet ner till ungefär 17 700 i januari 2025, cirka 14 procent
            färre. Lådorna som blev kvar behöll sina tömningstider, bortsett från några enstaka undantag.
          </p>
          <p>
            Sedan dess har fler försvunnit. PTS rapport Svensk postmarknad 2026 anger drygt 15 500 insamlingslådor i början av 2026, omkring
            2 200 färre än året innan.
          </p>
          <Tabell rubrik="Antal insamlingslådor hos PostNord, enligt PTS">
            <thead>
              <tr><th scope="col">När</th><th scope="col">Lådor</th><th scope="col">Skillnad</th></tr>
            </thead>
            <tbody>
              <tr><td>Januari 2024</td><td>cirka 20 600</td><td>–</td></tr>
              <tr><td>Januari 2025</td><td>cirka 17 700</td><td>cirka −14 %</td></tr>
              <tr><td>Början av 2026</td><td>drygt 15 500</td><td>omkring 2 200 färre</td></tr>
            </tbody>
          </Tabell>
          <p className="text-sm text-muted-foreground">
            PTS räknar platser, inte lådor: två lådor sida vid sida blir en i statistiken.
          </p>
        </>
      ),
    },
    {
      id: "andra-stallen",
      rubrik: "Andra ställen att lämna brevet",
      innehall: (
        <>
          <p>
            En brevlåda är inte enda vägen. I början av 2026 fanns enligt PTS 8 953 unika servicepunkter där post lämnas in eller hämtas ut.
            Hit räknas postombud i butiker, paketboxar och företagscenter. Inte alla tar emot brev, så kolla vad stället erbjuder innan du går.
          </p>
          <ul>
            <li>
              <strong>Postombud:</strong> smidigt om du ändå ska handla, eftersom du lämnar brevet över disk.{" "}
              <a href="/postombud/nara-mig">Se ombuden närmast dig</a>.
            </li>
            <li><strong>Prioriterad brevlåda:</strong> töms varje dag och står enligt PTS där många människor rör sig.</li>
          </ul>
        </>
      ),
    },
    {
      id: "paverka",
      rubrik: "Kan du stoppa att en låda tas bort?",
      innehall: (
        <>
          <p>
            Postlagen säger att expeditions- och inlämningsställen ska finnas så tätt att hänsyn tas till användarnas behov. Det är PTS som
            har tillsyn över att PostNord uppfyller kraven för den samhällsomfattande posttjänsten. Något bestämt maxavstånd till närmaste gula
            låda har vi inte hittat i reglerna. Vi har inte heller hittat något krav på att PostNord ska samråda innan en insamlingslåda tas
            bort.
          </p>
          <p>
            Du kan lämna synpunkter till PostNord, som redovisar dem för PTS. År 2025 fick PostNord in 17 981 synpunkter om brev. Flest, 10 678,
            gällde utdelning och insamling. Anser du att servicen där du bor inte når upp till lagens krav kan du vända dig till PTS.
          </p>
          <h3>Vad tycker de som använder posten?</h3>
          <p>
            PTS mäter återkommande hur folk använder posten. I Svensk postmarknad 2026 svarar en klar majoritet att de är ganska eller mycket
            nöjda med hur lång tid det tar att ta sig till ett serviceställe. Andelen som säger sig vara beroende av utdelning fem dagar i
            veckan har nästan halverats sedan 2014. En majoritet uppger också att de inte skulle påverkas om breven tog en dag längre.
          </p>
          <p>
            Mot den bakgrunden anpassar både PostNord och staten nätet till färre brev. Skickar du fortfarande viktiga brev lönar det sig att ha
            koll på tre saker: var närmaste prioriterade låda står, när den töms och vilket ombud som tar emot brev.
          </p>
        </>
      ),
    },
    {
      id: "din-egen-lada",
      rubrik: "Gäller det lådan där du får din post?",
      innehall: (
        <>
          <p>
            Brevlåda kan betyda två saker. Den gula lådan där du <em>skickar</em> brev hör till PostNord. Lådan där du <em>tar emot</em> post
            hemma heter postanordning i regelverket, och för den gäller andra regler.
          </p>
          <p>
            Vill PostNord att du ska få posten på en ny plats gäller PTS föreskrifter om utdelning av post (PTSFS 2022:20). Huvudregeln är att
            den nya platsen inte får ligga mer än 200 meter från din entré. Samrådet med berörda mottagare och fastighetsägare ska starta
            senast sex månader före ändringen, och enligt PTS allmänna råd bör du få besked senast tre månader innan. Detaljerna finns i
            guiden <a href="/guider/regler-for-egen-postlada">regler för postlådan hemma</a>.
          </p>
          <Faktaruta rubrik="Två olika lådor">
            <ul>
              <li>
                <strong>Insamlingsbrevlåda:</strong> den gula lådan för brev du skickar. PostNord bestämmer hur många det ska finnas, inom
                postlagens krav på tillräckligt täta inlämningsställen.
              </li>
              <li>
                <strong>Postanordning:</strong> din postlåda, ditt brevinkast eller ditt fack i fastighetsboxen. Var den får sitta regleras i
                PTSFS 2022:20.
              </li>
            </ul>
          </Faktaruta>
        </>
      ),
    },
  ],
  fragor: [
    {
      fraga: "Hur många brevlådor har försvunnit?",
      svar: <p>PTS siffror: cirka 20 600 insamlingslådor i januari 2024, cirka 17 700 i januari 2025 och drygt 15 500 i början av 2026. På två år blev det ungefär 5 100 lådor färre.</p>,
    },
    {
      fraga: "Varför försvinner de gula lådorna?",
      svar: <p>Enligt PostNord postas det för få brev. PTS beskriver att bolaget har sett över både hur många lådor som behövs och var de står.</p>,
    },
    {
      fraga: "Måste PostNord fråga de boende innan en låda tas bort?",
      svar: <p>Något sådant krav har vi inte hittat för de gula insamlingslådorna. Samråd krävs däremot när PostNord vill flytta platsen där du får din post hemma.</p>,
    },
    {
      fraga: "Var står den brevlåda som är närmast mig nu?",
      svar: <p>Öppna <a href="/brevlada/nara-mig">brevlådor nära mig</a>. Kartan visar lådorna runt dig och tömningstiden när den finns registrerad.</p>,
    },
    {
      fraga: "Töms lådorna som finns kvar varje dag?",
      svar: <p>Daglig tömning gäller bara de drygt 3 000 prioriterade lådorna. Lådorna längs slingorna töms när brevbäraren delar ut post, och enligt PTS sker det varannan dag för de flesta tjänster. Kontrollera skylten.</p>,
    },
  ],
  relaterat: [
    { href: "/brevlada/nara-mig", namn: "Brevlådor nära mig", text: "kartan över lådorna runt dig" },
    { href: "/brevlada/tomningstider", namn: "Tömningstider", text: "så läser du skylten på lådan" },
    { href: "/brevlada/sen-tomning", namn: "Brevlådor med sen tömning" },
    { href: "/brevlada/gul-eller-bla", namn: "Gul eller blå brevlåda" },
    { href: "/brevlada", namn: "Alla brevlådor i Sverige" },
    { href: "/postombud/nara-mig", namn: "Postombud nära mig" },
    { href: "/guider/regler-for-egen-postlada", namn: "Regler för postlådan hemma" },
  ],
  kallor: [KALLOR.ptsMarknad2025, KALLOR.ptsMarknad2026, KALLOR.srBrevlador, KALLOR.ptsfs, KALLOR.ptsRegler],
};
