// /om: vem som står bakom, källor, hur sidorna byggs och hur man rättar fel.
const tal = (n) => n.toLocaleString("sv-SE");

export function omSida({ sidor, datum }) {
  const kommuner = sidor.filter((s) => s.sektion === "brevlada" && /^\/[a-z-]+$/.test(s.path) && !["/nara-mig", "/tomningstider", "/gul-eller-bla"].includes(s.path) && !s.path.startsWith("/sen-tomning")).length;
  const ombudssidor = sidor.filter((s) => s.sektion === "postombud").length;
  const SITE = "https://brevladorna.se";
  return {
    path: "/om",
    title: "Om Brevlådorna – källor, metod och rättelser",
    description: "Så tas brevladorna.se fram: alla lådor och tider från PostNords brevlådelista, regler från PTS och lagtext, och vad du gör när en låda är fel.",
    ld: [
      { "@context": "https://schema.org", "@type": "Organization", "@id": `${SITE}/#org`, name: "Brevlådorna", url: `${SITE}/` },
      { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Brevlådor", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: "Om sajten", item: `${SITE}/om` },
      ] },
      { "@context": "https://schema.org", "@type": "AboutPage", name: "Om Brevlådorna", url: `${SITE}/om`, dateModified: datum, inLanguage: "sv-SE", publisher: { "@id": `${SITE}/#org` } },
    ],
    html: `<div class="max-w-3xl prosa">
<nav aria-label="Brödsmulor" class="mb-6 text-sm text-muted-foreground"><a href="/">Brevlådor</a> › <span aria-current="page" class="text-foreground">Om sajten</span></nav>
<h1>Om Brevlådorna</h1>
<p class="mt-4 text-lg">Brevlådorna är en fristående karta över Sveriges brevlådor och postombud. Sajten svarar på tre frågor: var står närmaste låda, när töms den, och hinner brevet med i dag. Vi är inte PostNord eller något annat postbolag och talar inte för något av dem.</p>

<h2 id="kallor">Varifrån uppgifterna kommer</h2>
<ul>
  <li><strong>Brevlådor:</strong> PostNords brevlådelista, utlämnad i januari 2026, med alla 15 517 lådor i landet: lådnummer, postnummer, kommun, vardagstid och vilka lådor som töms varje vardag. Den avgör vilka lådor som står på sajten.</li>
  <li><strong>Postombud och bakgrundskarta:</strong> OpenStreetMap-bidragsgivare, enligt Open Database License (ODbL).</li>
  <li><strong>Folkmängd per kommun:</strong> SCB.</li>
  <li><strong>Regler och fakta:</strong> lagtext, Post- och telestyrelsen (PTS) och postbolagens egna villkor. Varje sådan uppgift har en källa med länk och datum på sidan där den står.</li>
</ul>
<p>Vi tar bara fakta från källorna. Texterna på sajten är våra egna.</p>

<h2 id="metod">Så byggs sidorna</h2>
<p>Varje gång en ny lista kommer räknas listor, kartor och siffror fram på nytt: hur många lådor en kommun har, vilka som töms sist och vilka som töms på lördagar. Just nu har ${tal(kommuner)} kommuner en egen brevlådesida och det finns ${tal(ombudssidor)} sidor om postombud. En kommun får en egen sida när den har minst tio lådor. Övriga kommuner finns som avsnitt på länssidan.</p>
<p>Senaste dataläge: <time datetime="${datum}">${datum}</time>.</p>

<h2 id="ratta">Rätta en låda som är fel</h2>
<p>Lådorna kommer från PostNords lista. Har en låda flyttats, tagits bort eller fått en ny tid rättas kartan när listan uppdateras. Skadade lådor och lådor som stått otömda tar PostNords kundservice hand om. Ett postombud som står fel kan du rätta i <a href="https://www.openstreetmap.org/note/new" rel="noopener">OpenStreetMap</a>.</p>
<p>Vi har inte själva stått vid lådorna och läst av tiderna. Skylten på lådan gäller alltid före det som står här.</p>
</div>`,
  };
}
