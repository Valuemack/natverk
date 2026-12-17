// /om: vem som står bakom, källor, metod, tömningsdagar, nedräkningen, postombudens data och rättelser.
// Ägarens beslut 2026-12-02: allt som förut stod som rutor på varje sida ("Om uppgifterna", "Så tas kartan fram",
// "Hur heltäckande är kartan?", oberoenderaden) står bara här. Sidorna har en kort källrad och länkar hit.
// Bara belagda uppgifter: siffrorna räknas ur samma data som sidorna (omData i generera/index.tsx), reglerna har källa.
const tal = (n) => n.toLocaleString("sv-SE");
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const datumSv = (iso) => {
  if (!iso) return "";
  const m = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];
  const [y, mo, d] = iso.slice(0, 10).split("-").map(Number);
  return `${d} ${m[mo - 1]} ${y}`;
};
const k = (url, text) => `(<a href="${url}" rel="noopener">${text}</a>)`;
const KALLA = {
  svtSondag: "https://www.svt.se/nyheter/inrikes/postnord-slutar-tomma-brevlador-pa-sondagar",
  dps: "https://www.dagensps.se/foretag/for-manga-tomma-brevlador-postnords-drastiska-atgard",
  tv4: "https://www.tv4.se/artikel/1czCPJ0eSmvF2K1HNrc8uc/postnord-slutar-toemma-brevlador-varje-dag",
  postforordningen: "https://lagen.nu/2010:1049",
  fastaDagar: "https://www.postnord.se/fasta-dagar/",
  pnKontakt: "https://www.postnord.se/en/contact-us/",
  pts2026: "https://pts.se/",
  osmCopyright: "https://www.openstreetmap.org/copyright",
  osmNote: "https://www.openstreetmap.org/note/new",
  brevladornu: "https://www.brevlådor.nu/",
  scbFolk: "https://www.statistikdatabasen.scb.se/pxweb/sv/ssd/START__BE__BE0101__BE0101A/BefolkningNy/",
  scbAreal: "https://www.statistikdatabasen.scb.se/pxweb/sv/ssd/START__MI__MI0802/Areal2012NN/",
};

export function omSida({ sidor, datum, d, regler = [] }) {
  const kommuner = sidor.filter((s) => s.sektion === "brevlada" && s.niva === "kommun").length;
  const lanBrev = sidor.filter((s) => s.sektion === "brevlada" && s.niva === "lan").length;
  const ombudKommun = sidor.filter((s) => s.sektion === "postombud" && s.niva === "kommun").length;
  const ombudLan = sidor.filter((s) => s.sektion === "postombud" && s.niva === "lan").length;
  const s = d.lador;
  const o = d.ombud;
  const pts = d.pts;
  const SITE = "https://brevladorna.se";
  const KONTAKT = "info@brevladorna.se";
  const sammanslagna = regler;
  return {
    path: "/om",
    title: "Om Brevlådorna – källor, metod och rättelser",
    description: "Så tas brevladorna.se fram: alla lådor och tider från PostNords brevlådelista, regler från lagtext och PostNord, och vad du gör när en låda är fel.",
    ld: [
      { "@context": "https://schema.org", "@type": "Organization", "@id": `${SITE}/#org`, name: "Brevlådorna", url: `${SITE}/`, email: KONTAKT },
      { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Brevlådor", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: "Om sajten", item: `${SITE}/om` },
      ] },
      { "@context": "https://schema.org", "@type": "Person", "@id": `${SITE}/om#christofer`, name: "Christofer", url: `${SITE}/om`, worksFor: { "@id": `${SITE}/#org` } },
      { "@context": "https://schema.org", "@type": "AboutPage", name: "Om Brevlådorna", url: `${SITE}/om`, dateModified: datum, inLanguage: "sv-SE", publisher: { "@id": `${SITE}/#org` }, author: { "@id": `${SITE}/om#christofer` } },
    ],
    html: `<div class="max-w-3xl prosa">
<nav aria-label="Brödsmulor" class="mb-6 text-sm text-muted-foreground"><a href="/">Brevlådor</a> › <span aria-current="page" class="text-foreground">Om sajten</span></nav>
<h1>Om Brevlådorna</h1>
<p class="mt-4 text-lg">Brevlådorna (brevladorna.se) är en fristående karta över Sveriges brevlådor och postombud. Sajten svarar på tre frågor: var står närmaste låda, när töms den, och hinner brevet med i dag. Bakom sajten står varken PostNord, något annat postbolag, något fraktbolag eller någon myndighet, och vi talar inte för någon av dem.</p>
<p>Allt som gäller hela sajten står samlat på den här sidan: varifrån uppgifterna kommer, hur sidorna räknas fram, hur nedräkningen fungerar och vad du gör när något är fel. Längst ner på varje sida står en avsändarruta med sidans egna källor, dagen då siffrorna kontrollerades och en länk hit.</p>

<h2 id="christofer">Christofer från brevladorna.se</h2>
<p>Sajten sköts av Christofer. Det är Christofer som sammanställer listorna, räknar fram jämförelserna, skriver texterna på kommun- och länssidorna, kontrollerar siffrorna mot källorna och tar emot rättelser. Namnet står som avsändare på varje sida, så att du vet vem som svarar för innehållet. Har du synpunkter på en text eller en beräkning går de direkt till samma person, via adressen under <a href="#kontakt">Kontakt</a>.</p>

<h2 id="policy">Redaktionell policy</h2>
<ul>
  <li><strong>Egna texter.</strong> Allt som står på sajten är skrivet för brevladorna.se. Fakta hämtas ur källorna, men inga texter kopieras därifrån.</li>
  <li><strong>Siffror ur data, inte ur minnet.</strong> Varje siffra i löptexten och i nyckeltalskorten räknas fram ur samma underlag som tabellerna. Innan en text publiceras jämförs alla tal i den mot det framräknade underlaget, och en text med ett tal som inte finns där stoppas i bygget.</li>
  <li><strong>Källkrav.</strong> Regler om tömning, utdelning och postens krav tas från lagtext, PostNord och myndigheter. Förändringar som PostNord har gjort beskrivs också med stöd av nyhetsmedier som har citerat bolaget. Uppgifter utan källa används inte.</li>
  <li><strong>Oberoende.</strong> Sajten har inget avtal med PostNord, något annat postbolag, något fraktbolag eller någon myndighet. Ingen av dem har läst eller godkänt texterna i förväg.</li>
  <li><strong>Ingen gissning.</strong> Där underlaget saknar en uppgift, till exempel lördagstider, står det att uppgiften saknas. Sidorna fyller inte i luckor med antaganden.</li>
  <li><strong>Datum.</strong> Varje sida visar när siffrorna senast kontrollerades och vilket dataläge listorna har. Ändras en sida i sak efter en rättelse får den ett nytt kontrolldatum.</li>
</ul>

<h2 id="kallor">Varifrån uppgifterna kommer</h2>
<h3 id="kallor-lador">Brevlådorna</h3>
<p>Alla brevlådor på sajten kommer ur PostNords brevlådelista, som lämnades ut i januari 2026. Listan avgör vilka lådor som står här: varje låda i listan blir en låda på sajten och inga andra. För varje låda anger listan lådnummer, postnummer, kommun, tömningstid på vardagar och om lådan töms varje vardag. Kartan visar just nu ${tal(s.antal)} lådor. De står i ${tal(d.kommunerMedLador)} kommuner, och för ${tal(s.medTid)} lådor är tömningstiden känd. Dataläge: <time datetime="${d.ladDatum}">${datumSv(d.ladDatum)}</time>.</p>
<p>För 442 lådor har tömningstiden ändrats sedan januari 2026. De uppdaterade tiderna kommer från brevlådor.nu, dataläge hösten 2026, och används med tillstånd ${k(KALLA.brevladornu, "brevlådor.nu")}. Alla tider och räkningar på sajten använder de uppdaterade tiderna.</p>
<p>Vi har inte själva stått vid lådorna och läst av skyltarna. Tiden på luckan gäller alltid före det som står här.</p>
<h3 id="kallor-regler">Regler och bakgrund</h3>
<p>Uppgifter om utdelning, tömning och porto tar vi bara från lagtext och PostNord, och om de förändringar som PostNord har gjort också från nyhetsmedier som har citerat bolaget. Historiken om brevlådornas färger kommer från Postmuseum. Varje sådan uppgift har en källa med länk och datum på sidan där den står. Texterna på sajten är våra egna; vi tar bara fakta från källorna.</p>
<h3 id="kallor-ombud">Postombud och paketskåp</h3>
<p>Brings ombud och paketboxar kommer från Brings egen lista över utlämningsställen${d.bring?.datum ? `, hämtad <time datetime="${d.bring.datum}">${datumSv(d.bring.datum)}</time>` : ""}. Listan är fullständig och har adress, öppettider och om stället står ute eller inne: ${tal(d.bring?.antal ?? 0)} ställen. Därför säger sidorna bara att en ort saknar ett paketställe när det gäller Bring.</p>
<p>Övriga postombud, paketskåp och PostNord Inlämning kommer från OpenStreetMap, där frivilliga lägger in och rättar platser. Datan används enligt Open Database License (ODbL) ${k(KALLA.osmCopyright, "OpenStreetMap")}. Senaste hämtning: <time datetime="${d.ombudDatum}">${datumSv(d.ombudDatum)}</time>. Antalet ombud per fraktbolag i landet kommer från Post- och telestyrelsens rapport Svensk postmarknad 2026, och liggetider och villkor från fraktbolagens egna hjälpsidor.</p>
<p>Bakgrundskartan kommer också från OpenStreetMap-bidragsgivare, och det står i kartans hörn.</p>
${d.scb ? `<h3 id="kallor-tatorter">Tätorter och invånare</h3>
<p>Tätorterna, småorterna och deras invånare kommer från SCB:s statistiska tätorter och småorter 2025 (referensdag ${datumSv(d.scb.referensdag)}), som är öppna data under licensen CC0. Gränserna hämtades ${datumSv(d.scb.hamtad)}. En tätort har minst 200 invånare och en småort 50 till 199. En låda eller ett paketställe räknas till orten när det står innanför ortens gräns. Avstånd mäts fågelvägen: till närmaste låda från ortens närmaste låda eller, om orten saknar låda, från tätortens mitt, och till närmaste Bring-ställe från tätortens mitt. Närmaste dagliga låda söks först inom samma kommun. Tabellerna över paketställen per tätort räknar bara Brings ställen; PostNords och andra fraktbolags ställen står i listorna på ombudssidorna. En tätort som korsar en kommungräns står på länssidorna en gång, under den kommun där den har sin kod, med lådorna från alla delar. Totalt ingår ${tal(d.scb.tatorter)} tätorter.</p>` : ""}

<h3 id="kallor-scb">Folkmängd och landareal</h3>
<p>Jämförelserna per invånare bygger på SCB:s folkmängd per kommun den 31 december 2024 ${k(KALLA.scbFolk, "SCB, tabell BE0101A")}. Jämförelserna per yta bygger på SCB:s landareal per kommun 2024, alltså ytan utan sjöar och hav ${k(KALLA.scbAreal, "SCB, tabell MI0802")}. Båda tabellerna hämtades från SCB:s öppna statistikdatabas den 17 december 2026.</p>

<h2 id="metod">Så räknas sidorna fram</h2>
<p>Varje gång PostNord lämnar ut en ny lista, eller när uppgifterna om ombud hämtas på nytt, byggs hela sajten om. Listor, tabeller, kartor och siffror räknas då fram på nytt ur datan: hur många lådor en kommun har, vilka som töms sist, vilka orter och postnummer de står i och hur många som töms varje vardag. Ingen siffra skrivs in för hand.</p>
<h3 id="nyckeltal">Nyckeltalen på sidorna</h3>
<ul>
  <li><strong>Lådor per 10 000 invånare</strong>: antalet lådor i listan delat med folkmängden, gånger 10 000.</li>
  <li><strong>Lådor per 100 km² land</strong>: antalet lådor delat med landarealen, gånger 100. Ett glest län med stor yta får därför ett lågt tal även om det har många lådor per invånare.</li>
  <li><strong>Töms varje vardag</strong>: andelen av alla lådor som PostNords lista markerar som strategiska, alltså tömda måndag till fredag.</li>
  <li><strong>Sen tömning</strong>: lådor vars sista vardagstömning är kl. 16:00 eller senare, som andel av alla lådor. Närmaste låda med sen tömning mäts fågelvägen från mittpunkten av lådorna i kommunens största ort. När länssidorna jämför kommunerna i andel sena lådor tas bara kommuner med minst fem lådor med, eftersom en andel av ett par lådor säger lite.</li>
  <li><strong>Plats i länet eller landet</strong>: ordningen bland de kommuner eller län som har lådor i listan, där plats 1 har högst värde.</li>
  <li><strong>Lördagstömning</strong>: ingen av lådorna i listan har en lördagstid, eftersom listan bara anger vardagar. Därför visar sidorna ingen andel för lördag.</li>
  <li><strong>Förändring över tid</strong>: sajten har hittills bara en version av PostNords lista, från januari 2026. Sidorna kan därför inte visa hur antalet lådor eller tiderna har ändrats. Det blir möjligt först när en nyare lista kan jämföras med den här.</li>
</ul>
<p>En kommun får en egen brevlådesida när den har minst tio lådor, varav minst fem med känd tömningstid. Postombud får en egen kommunsida vid minst fem platser, varav minst tre med adress, öppettider eller namn. Övriga kommuner står som avsnitt på länssidan, eller på översikten när länet saknar egen sida.</p>
<p>Ingen sida på sajten får ha under 1 500 ord. Blir en kommunsida kortare än så slås den ihop med länssidan, och en för kort länssida slås ihop med översikten. Den gamla adressen skickas då vidare med en permanent omdirigering (301), så att länkar och bokmärken fortsätter att fungera.</p>
<p>Just nu har ${tal(kommuner)} kommuner en egen brevlådesida och ${tal(lanBrev)} län en egen länssida för brevlådor. För postombud finns ${tal(ombudKommun)} kommunsidor och ${tal(ombudLan)} länssidor. Senast byggd: <time datetime="${datum}">${datumSv(datum)}</time>.</p>

<h2 id="dagar">Tömningsdagar: varje vardag, varannan vardag eller två fasta dagar</h2>
<p>Den 6 maj 2024 gick de flesta brevlådor över från tömning varje arbetsdag till varannan. PostNord motiverade det med att brevmängden fallit med 65 procent sedan 2010, medan lådorna bara blivit 16 procent färre ${k(KALLA.dps, "Dagens PS")} ${k(KALLA.tv4, "TV4")}. Sedan dess finns tre slags lådor på kartan:</p>
<ul>
  <li><strong>Varje vardag.</strong> ${tal(s.dagliga)} lådor är markerade som strategiska i PostNords lista och töms måndag till fredag. De står oftast i större orter.</li>
  <li><strong>Varannan vardag.</strong> ${tal(s.varannan)} lådor töms varannan vardag. De är uppdelade i två omgångar som turas om, så att en låda töms tre dagar ena veckan och två dagar nästa. Två lådor i samma ort kan därför tömmas på olika dagar, och på kommunsidorna står hur många lådor som hör till varje omgång.</li>
  <li><strong>Två fasta dagar.</strong> ${tal(s.fasta)} lådor töms två bestämda dagar i veckan, till exempel måndag och onsdag. Det hör ihop med PostNords försök att dela ut brev på två fasta dagar i veckan på vissa håll ${k(KALLA.fastaDagar, "PostNord")}.</li>
</ul>
<p>För ${tal(s.okandaDagar)} lådor vet vi att de inte töms varje vardag, men inte vilka dagar. Där räknar sajten inte ut någon tömningsdag, och nedräkningen säger det.</p>

<h2 id="nedrakning">Så fungerar nedräkningen</h2>
<p>Nedräkningen på startsidan och på kommunsidorna räknar fram nästa tömning för närmaste låda. Den räknar i svensk tid och körs i din egen webbläsare när sidan har laddats. Reglerna är:</p>
<ul>
  <li>Måndag till fredag gäller vardagstiden från PostNords lista.</li>
  <li>Söndagar räknas aldrig. Sedan 1 juli 2019 står alla lådor orörda på söndagen ${k(KALLA.svtSondag, "SVT")}.</li>
  <li>De allmänna helgdagar som kan infalla på en vardag räknas som dagar utan tömning, precis som söndagar. Det gäller 1 och 6 januari, 1 maj och 6 juni, påskens långfredag och annandag, Kristi himmelsfärdsdag, midsommardagen samt 25 och 26 december.</li>
  <li>Påskafton, midsommarafton, julafton och nyårsafton har vi inget besked från PostNord om. De hoppas över, och nedräkningen säger att tiden kan avvika.</li>
  <li>En låda som töms varannan vardag räknas bara på sina dagar. Schemat räknas fram från en känd tömningsdag, och efter den 31 januari 2027 visas det som osäkert tills nyare uppgifter finns.</li>
  <li>En låda med två fasta dagar räknas bara på de dagarna.</li>
</ul>
<p>När brevet väl är tömt börjar postens egen tid. Kravet står i postförordningen 6 § och gäller sedan 16 juni 2026: av breven inom Sverige ska 85 procent ha delats ut på tre arbetsdagar och 97 procent på fem, med start vid senaste inlämningstid ${k(KALLA.postforordningen, "postförordningen")}.</p>

<h2 id="position">Din position</h2>
<p>Knapparna för närmaste brevlåda och närmaste postombud frågar efter din position. Avståndet räknas ut i din egen webbläsare, och positionen skickas aldrig till oss. Utan position går det att söka på ort, kommun eller gatuadress. Kartorna laddas först när du scrollar fram till dem eller väljer att visa dem, och på mobilen panorerar du med två fingrar.</p>

<h2 id="ratta">Rätta en låda som är fel</h2>
<p>Lådorna kommer från PostNords lista, så kartan ändras när listan uppdateras. Har en låda flyttats, tagits bort eller fått en ny tid efter januari 2026 kan den därför se annorlunda ut här än på gatan. En låda som satts upp senare saknas tills nästa lista kommer.</p>
<p>Skadade lådor, lådor som har stått otömda och frågor om ett visst brev hanteras av PostNords kundservice ${k(KALLA.pnKontakt, "PostNord")}. Vi kan inte svara på frågor om enskilda försändelser.</p>

<h2 id="rattelser">Så rättar vi fel</h2>
<p>Ett fel i en text, en jämförelse eller en beräkning rättas så här: uppgiften kontrolleras mot källan, sidan byggs om med rätt uppgift, och kontrolldatumet i avsändarrutan flyttas fram. Är det ett fel i sak, till exempel en felräknad andel eller en felaktig ortsuppgift, rättas också alla andra sidor som bygger på samma siffra, eftersom de räknas fram ur samma underlag. Rättelser i sak listas inte på varje sida, men en sida som har slagits ihop med en annan står längre ner här.</p>
<p>Ligger felet i själva underlaget, till exempel en låda som har flyttats, kan det bara rättas när PostNord lämnar ut en ny lista. För postombud från OpenStreetMap kan du rätta direkt i kartan, se <a href="#ombud">Postombud</a>.</p>

<h2 id="kontakt">Kontakt</h2>
<p>Frågor om sajten och fel i våra egna texter eller beräkningar skickas till <a href="mailto:${KONTAKT}">${KONTAKT}</a>. Skriv gärna vilken sida eller låda det gäller. Frågor om enskilda brev och paket kan vi inte svara på; dem tar PostNord hand om.</p>

<h2 id="vet-inte">Det sajten inte vet</h2>
<ul>
  <li><strong>Lördagstider.</strong> PostNords lista anger bara tiden för vardagar. Står en lördagstid på luckan gäller den, men den finns inte på kartan, och nedräkningen räknar då inte med någon lördagstömning.</li>
  <li><strong>Tillfälliga ändringar.</strong> Avvikelser runt storhelger, vägarbeten eller en låda som tillfälligt är tagen ur bruk syns inte i listan.</li>
  <li><strong>Var brevet är.</strong> Sajten vet när en låda töms, inte vart breven sedan tar vägen eller när de delas ut hos mottagaren.</li>
  <li><strong>Paketens väg.</strong> Vilket ombud ett paket går till bestämmer avsändaren och fraktbolaget. Det står i aviseringen, inte här.</li>
</ul>

<h2 id="fragor">Frågor om sajten</h2>
<h3>Är det här PostNords sajt?</h3>
<p>Nej. Brevlådorna är fristående och har inget samarbete med PostNord. Uppgifterna om lådorna kommer från PostNords brevlådelista, men sidorna och texterna är våra egna.</p>
<h3>Varför skiljer sig tiden här från skylten?</h3>
<p>Listan är från januari 2026, och PostNord kan ha ändrat tiden sedan dess. Skylten på luckan gäller alltid.</p>
<h3>Varför har min kommun ingen egen sida?</h3>
<p>En kommun med färre än tio lådor, eller en sida som skulle bli kortare än 1 500 ord, står i stället som ett avsnitt på länssidan. Alla lådor finns med, bara på en annan sida.</p>
<h3>Kostar det något eller samlar ni in uppgifter?</h3>
<p>Sajten är gratis och kräver inget konto. Platsen du delar stannar i webbläsaren och används där för avståndet till lådan eller ombudet.</p>

<h2 id="ombud">Postombud: hur heltäckande är kartan?</h2>
<p>Kartan har ${tal(o.totalt)} platser för paket: ${tal(o.ombud)} ombud i butik, ${tal(o.paketbox)} paketskåp och ${tal(o.foretagscenter)} platser för PostNord Inlämning. Gatuadress finns för ${tal(o.medAdress)} av dem och öppettider för ${tal(o.medTider)}. Post- och telestyrelsen räknade ${tal(pts.totalt)} servicepunkter för paket på ${tal(pts.unika)} olika adresser i landet 2025, varav ${tal(pts.PostNord.totalt)} hos PostNord. Kartan har alltså ungefär ${pct(o.totalt, pts.totalt)} procent av alla servicepunkter, och många ställen saknas fortfarande.</p>
<p>En butik kan ha bytt tider eller slutat som ombud sedan punkten senast ändrades. Varje ombud visar därför vilket år punkten senast ändrades. Jämför med aviseringen eller fraktbolagets app före besöket: det är fraktbolaget som bestämmer vart ett paket går, och det är inte alltid till det ställe som ligger närmast.</p>
<p>Står ett ombud fel kan du rätta det direkt i OpenStreetMap. Lämna en kartanteckning, vilket inte kräver konto ${k(KALLA.osmNote, "OpenStreetMap")}, eller logga in och ändra själv. Rättelsen kommer med här nästa gång kartdatan hämtas.</p>
<p>Brevlådorna har inget avtal med något fraktbolag, varken PostNord, Bring, DHL, Instabox, Budbee eller DSV. Fraktbolagens namn står här bara för att du ska se vilket ställe som hör till vem, och inga logotyper används. Gäller frågan ett visst paket är det fraktbolaget som kan svara.</p>
${sammanslagna.length ? `
<h2 id="flyttade">Sidor som har slagits ihop</h2>
<p>Följande adresser finns inte längre som egna sidor. Innehållet står nu på sidan till höger, och den gamla adressen skickas dit automatiskt.</p>
<ul>
${sammanslagna.map((r) => `  <li>${r.fran} → <a href="${r.till}">${r.till}</a></li>`).join("\n")}
</ul>` : ""}
</div>`,
  };
}
