// Prissidor per behandling. Alla belopp i texterna räknas från TLV:s data (x.R, x.kr) – inga hårdkodade priser,
// så samma siffra visas likadant på alla sidor. Texterna är skrivna för just sin behandling (ingen mall).
// Inga medicinska råd: vilken behandling som behövs avgör tandläkaren. Regler: Försäkringskassan 2026.
//
// Fält: slug, kort, titel (≤ 60 tecken), h1, besk, huvud (åtgärd som sätter priset), paket (flera åtgärder som
// räknas ihop till ett typiskt pris), kommun (åtgärd som TLV redovisar per kommun), koder (tabellen),
// svar(x), avsnitt(x) = [{ id, rubrik, stycken[] }], fragor(x) = [{ fraga, svar }].
//
// x = { R(nr) → referenspris, kr(n), pct(n), summa(koder, "allman"|"nasta"), REF_NASTA, RIKS, RANG, KP_PERIOD }

export const BEHANDLINGAR = [
  {
    slug: "undersokning", kort: "Undersökning", ikon: "🔍",
    titel: "Vad kostar en undersökning hos tandläkaren 2026?",
    h1: "Vad kostar en undersökning hos tandläkaren?",
    huvud: "101", kommun: "101",
    koder: ["101", "111", "112", "103", "113", "107", "108", "121", "127", "123", "124"],
    svar: (x) => `<strong>${x.kr(x.R("101").allman)}</strong> är TLV:s referenspris för en basundersökning hos tandläkare (åtgärd 101) under 2026 och <strong>${x.kr(x.R("101").nasta)}</strong> från ${x.REF_NASTA} – utgångspunkten för vad en undersökning kostar hos kliniken. Hos tandhygienist (111) är referenspriset ${x.kr(x.R("111").allman)}. Klinikerna sätter egna priser: riksmedianen (medianen av kommunernas medianpriser) för tandläkarens undersökning var ${x.kr(x.RIKS["101"])} i ${x.KP_PERIOD}.`,
    avsnitt: (x) => [
      { id: "vad-ingar", rubrik: "Vad ingår i priset för en undersökning", stycken: [
        `Basundersökningen är det återkommande besöket där tandläkaren går igenom tänder, tandkött och munhåla. Enligt TLV:s föreskrift ingår i åtgärd 101 diagnostik av karies, tandköttsinflammation och tandlossning genom en förenklad undersökning av tandköttet, en bedömning av munslemhinnan, käkfunktionen och befintliga kronor, broar och proteser, en riskbedömning och information om egenvård.`,
        `Röntgen ingår också. Tandläkaren får ta det antal bitewingbilder – bilder av kindtänderna från sidan – som behövs, och tas färre än fyra sådana ingår upp till fyra intraorala bilder sammanlagt. Dessutom ingår förebyggande åtgärder i upp till fem minuter, till exempel en enklare munhygieninstruktion, borttagning av en ringa mängd tandsten eller fluor på enstaka tänder.`,
        `I alla undersökningsåtgärder ingår också sådant som anamnes, behandlingsplanering, recept och remisser, foton för diagnostik och, när det behövs, en skriftlig prisuppgift eller behandlingsplan. Du ska alltså inte betala extra för att få en prisuppgift inför en behandling.`,
      ] },
      { id: "rontgen", rubrik: "När röntgen kostar extra", stycken: [
        `Mer omfattande röntgen är egna åtgärder med egna referenspriser. Ett helstatus – en serie bilder som täcker alla tänder (123) – har referenspriset ${x.kr(x.R("123").allman)}, en panoramaröntgen (124) ${x.kr(x.R("124").allman)} och ett delstatus med två till sex bilder (127) ${x.kr(x.R("127").allman)}. En enstaka bild av en tand (121) har ${x.kr(x.R("121").allman)}. Ett helstatus ersätts högst en gång per ersättningsperiod och mottagning.`,
        `Därför kan ett besök som innehåller både basundersökning och helstatus ha referenspriset ${x.kr(x.R("101").allman + x.R("123").allman)} (101 + 123), medan en vanlig basundersökning med bitewingbilder stannar vid ${x.kr(x.R("101").allman)}. Fråga gärna före besöket om större röntgen planeras.`,
      ] },
      { id: "hur-ofta", rubrik: "Hur många undersökningar som ersätts", stycken: [
        `Basundersökning hos tandläkare (101) eller tandhygienist (111, 112) räknas in i tandvårdsstödet högst två gånger per ersättningsperiod och mottagning, sammanlagt. Den kan inte kombineras med en ytterligare basundersökning eller med rådgivande samtal (201) samma dag på samma mottagning.`,
        `Den kompletterande eller akuta undersökningen (103) används för ett avgränsat problem eller för att kontrollera ett behandlingsresultat, och kan läggas till en basundersökning. Den ersätts en gång per dag och behandlare. En omfattande undersökning (107) ersätts högst två gånger per ersättningsperiod och behandlare.`,
      ] },
      { id: "tandlakare-eller-hygienist", rubrik: "Tandläkare eller tandhygienist", stycken: [
        `Många kliniker låter tandhygienisten sköta den regelbundna undersökningen för patienter med frisk mun. Referenspriset för en basundersökning hos tandhygienist (111) är ${x.kr(x.R("111").allman)}, ${x.kr(x.R("101").allman - x.R("111").allman)} lägre än hos tandläkare. Om hygienisten också gör en fullständig undersökning av tandköttsfickorna används 112, med referenspriset ${x.kr(x.R("112").allman)}.`,
        `En omfattande undersökning (107, ${x.kr(x.R("107").allman)}) och en utredning (108, ${x.kr(x.R("108").allman)}) används när tandläkaren behöver mer tid, till exempel inför en större behandling eller när flera problem ska utredas samtidigt. Hos specialist gäller högre referenspriser: en omfattande undersökning har ${x.kr(x.R("107").specialist)} som referenspris i specialisttandvården.`,
      ] },
      { id: "akut", rubrik: "Akut undersökning när det gör ont", stycken: [
        `Ett akut besök för ett avgränsat problem – en tand som värker, en lossnad fyllning – debiteras som kompletterande eller akut undersökning (103), med referenspriset ${x.kr(x.R("103").allman)} under 2026 och ${x.kr(x.R("103").nasta)} från ${x.REF_NASTA}. Sedan tillkommer själva behandlingen, till exempel en mindre smärtbehandling (301, ${x.kr(x.R("301").allman)}) eller en akut trepanation (521, ${x.kr(x.R("521").allman)}). Mer om akuta priser finns på <a href="/priser/akut-tandvard/">sidan om akut tandvård</a>.`,
      ] },
      { id: "2027", rubrik: "Nya referenspriser från 15 januari 2027", stycken: [
        `TLV höjer referenspriset för basundersökning hos tandläkare från ${x.kr(x.R("101").allman)} till ${x.kr(x.R("101").nasta)} (${x.pct(x.R("101").andring)}) och hos tandhygienist från ${x.kr(x.R("111").allman)} till ${x.kr(x.R("111").nasta)}. För röntgen blir panoramabilden ${x.kr(x.R("124").nasta)} och helstatus ${x.kr(x.R("123").nasta)}. Referenspriset styr hur mycket som räknas in i högkostnadsskyddet, men kliniken bestämmer själv sitt pris och kan ändra det när som helst – så länge prislistan i väntrummet och på webben stämmer.`,
      ] },
      { id: "stod", rubrik: "Så påverkar tandvårdsstödet undersökningen", stycken: [
        `En undersökning ligger nästan alltid under gränsen på 3 000 kr där högkostnadsskyddet börjar ge ersättning. För de flesta vuxna är det därför det allmänna tandvårdsbidraget som sänker priset: 300 kr om du fyller 24–65 år under 2026 och 600 kr om du fyller 20–23 år eller 67 år och äldre (även 66-åringar får 600 kr under 2026). Bidraget kan sparas ett år, så den som går vartannat år kan använda två bidrag vid samma besök.`,
        `Undersökningar och förebyggande vård omfattas inte av den särskilda tandvårdsersättningen för 67 år och äldre. En 70-åring betalar alltså klinikens pris för undersökningen, minus tandvårdsbidraget. Barn och unga får undersökningen avgiftsfritt till och med det år de fyller 19.`,
      ] },
    ],
    fragor: (x) => [
      { fraga: "Hur ofta behöver jag gå på undersökning?", svar: "Det bestämmer tandläkaren eller tandhygienisten utifrån din munhälsa. Kliniken kallar dig med det intervall som de bedömer passar dig." },
      { fraga: "Varför kostar undersökningen mer än referenspriset?", svar: `Referenspriset (${x.kr(x.R("101").allman)}) är inget maxpris. Kliniken får ta mer, men det som överstiger referenspriset räknas inte in i högkostnadsskyddet.` },
      { fraga: "Ingår röntgen i undersökningen?", svar: "Ja, i basundersökningen (101) ingår de bitewingbilder som behövs, eller upp till fyra intraorala bilder. Helstatus, panoramaröntgen och delstatus är egna åtgärder (123, 124, 127) och syns som separata rader på kvittot." },
      { fraga: "Kostar det extra att få en prisuppgift?", svar: "Nej. Skriftlig prisuppgift och behandlingsplan ingår i undersökningsåtgärderna enligt TLV:s föreskrift." },
    ],
  },

  {
    slug: "tandstensborttagning", kort: "Tandstensborttagning", ikon: "🪥",
    titel: "Vad kostar tandstensborttagning? Pris 2026 och egenkostnad",
    h1: "Vad kostar tandstensborttagning?",
    huvud: "207",
    koder: ["207", "208", "209", "340", "341", "342", "343", "205", "206"],
    svar: (x) => `<strong>${x.kr(x.R("207").allman)}</strong> kostar förebyggande tandstensborttagning ovanför tandköttskanten (207) i referenspris 2026, och vad den kostar utöver det styrs av omfattningen: ${x.kr(x.R("208").allman)} om den är omfattande (208) och ${x.kr(x.R("209").allman)} om den är särskilt tidskrävande (209). Räknas behandlingen som behandling av tandlossning används i stället 340–343, från ${x.kr(x.R("340").allman)} till ${x.kr(x.R("343").allman)}.`,
    avsnitt: (x) => [
      { id: "tva-satt", rubrik: "Två sätt att debitera samma tandsten", stycken: [
        `TLV skiljer på förebyggande tandstensborttagning och behandling av sjukdom. När tandsten tas bort för att förebygga problem används åtgärderna 207–209, som är förebyggande åtgärder. När tandköttet är inflammerat och tandläkaren eller tandhygienisten har konstaterat en parodontal sjukdom används i stället 340–343, som räknas som sjukdomsbehandlande åtgärder.`,
        `Skillnaden spelar roll för plånboken på två sätt. Referenspriserna skiljer sig: en omfattande förebyggande borttagning (208) har ${x.kr(x.R("208").allman)}, medan en omfattande behandling av parodontal sjukdom (341) har ${x.kr(x.R("341").allman)}. Och från det år du fyller 67 kan behandling av tandlossning ingå i den särskilda tandvårdsersättningen, där du betalar 10 procent av referenspriset – det gör inte den förebyggande tandstensborttagningen.`,
      ] },
      { id: "tid", rubrik: "Tiden avgör vilken åtgärd som används", stycken: [
        `De förebyggande åtgärderna skiljs åt av behandlingstiden. 207 omfattar upp till 15 minuter, 208 mer än 15 minuter och 209 minst 40 minuter. Görs tandstensborttagningen i samma besök som en basundersökning räknas bara tiden utöver de fem minuter förebyggande arbete som redan ingår i undersökningen. Varje åtgärd ersätts högst tre gånger per ersättningsperiod.`,
        `Även behandlingen av tandlossning har tidsgränser: 340 kräver minst 10 minuter, 341 minst 30 och 342 minst 50 minuter, medan 343 används när behandlingen tar 90 minuter eller mer samma dag. 340–343 ersätts sammanlagt högst åtta gånger per ersättningsperiod och mottagning. Det betyder att en längre behandling hos tandhygienisten kostar mer per besök, men att antalet besök som räknas in i stödet är begränsat.`,
      ] },
      { id: "hygienist", rubrik: "Oftast hos tandhygienisten", stycken: [
        `Tandstensborttagning görs ofta av tandhygienisten, gärna i samma besök som undersökningen. Ett typiskt besök kan då bestå av basundersökning hos tandhygienist (111, ${x.kr(x.R("111").allman)}) och tandstensborttagning (207, ${x.kr(x.R("207").allman)}) – sammanlagt ${x.kr(x.R("111").allman + x.R("207").allman)} till referenspris. Polering och fluor efter tandstensborttagningen ingår i 207 och 208, så en separat fluorbehandling (205 eller 206) ersätts inte samma dag på samma mottagning.`,
        `Eftersom summan oftast ligger under 3 000 kr ger högkostnadsskyddet ingen ersättning för ett sådant besök om det är periodens första. Tandvårdsbidraget dras av: med 300 kr i bidrag betalar en 40-åring ${x.kr(x.R("111").allman + x.R("207").allman - 300)} för undersökning och tandsten till referenspris.`,
      ] },
      { id: "tandlossning", rubrik: "Behandling av tandlossning (parodontit)", stycken: [
        `Behandling av parodontal sjukdom delas upp efter hur lång tid den tar: 340 (${x.kr(x.R("340").allman)}), 341 omfattande (${x.kr(x.R("341").allman)}), 342 tidskrävande (${x.kr(x.R("342").allman)}) och 343 särskilt tidskrävande (${x.kr(x.R("343").allman)}). En behandling görs ofta i flera besök, och då kan den sammanlagda kostnaden under tolv månader passera 3 000 kr så att högkostnadsskyddet börjar betala hälften.`,
        `Hos specialist i parodontologi är referenspriserna högre – 343 har till exempel ${x.kr(x.R("343").specialist)} som referenspris i specialisttandvården. Remiss till specialist bestäms av tandläkaren.`,
      ] },
      { id: "2027", rubrik: "Priserna från 15 januari 2027", stycken: [
        `I TLV:s nya föreskrifter sänks referenspriset för den enklaste tandstensborttagningen (207) från ${x.kr(x.R("207").allman)} till ${x.kr(x.R("207").nasta)}, och 208 från ${x.kr(x.R("208").allman)} till ${x.kr(x.R("208").nasta)}. Den särskilt tidskrävande (209) höjs till ${x.kr(x.R("209").nasta)}. För parodontal behandling blir 343 ${x.kr(x.R("343").nasta)}.`,
      ] },
    ],
    fragor: (x) => [
      { fraga: "Vad kostar tandstensborttagning för pensionärer?", svar: `Förebyggande tandstensborttagning (207–209) ingår inte i den särskilda tandvårdsersättningen. Behandling av tandlossning (340–343) kan ingå från det år du fyller 67; då betalar du 10 procent av referenspriset, till exempel ${x.kr(x.R("341").allman * 0.1)} för 341.` },
      { fraga: "Hur vet jag vilken åtgärd kliniken debiterar?", svar: "Åtgärdsnumret står på kvittot. Fråga gärna innan besöket vilken åtgärd som planeras och vad den kostar." },
    ],
  },

  {
    slug: "fyllning", kort: "Fyllning (laga hål)", ikon: "🦷",
    titel: "Vad kostar en fyllning hos tandläkaren 2026?",
    h1: "Vad kostar en fyllning när ett hål ska lagas?",
    huvud: "705", kommun: "705",
    koder: ["701", "702", "703", "704", "705", "706", "707", "708", "711"],
    svar: (x) => `Från <strong>${x.kr(x.R("701").allman)}</strong> för en yta på en framtand (701) till <strong>${x.kr(x.R("705").allman)}</strong> för två ytor på en kindtand (705): så varierar vad en fyllning kostar i TLV:s referenspris 2026. Från ${x.REF_NASTA} blir 705 ${x.kr(x.R("705").nasta)}. Bland mottagningarna var riksmedianen (medianen av kommunernas medianpriser) ${x.kr(x.RIKS["705"])} för en 705:a i ${x.KP_PERIOD}.`,
    avsnitt: (x) => [
      { id: "ytor", rubrik: "Priset beror på tand och antal ytor", stycken: [
        `En tand har flera ytor – mot kinden, mot tungan, tuggytan och mot grannarna. TLV:s åtgärder för fyllningar räknar hur många ytor som lagas och skiljer på framtänder och hörntänder (701–703) och kindtänder, alltså premolarer och molarer (704–706). Ju fler ytor, desto högre referenspris: på en kindtand går det från ${x.kr(x.R("704").allman)} för en yta till ${x.kr(x.R("706").allman)} för tre eller fler.`,
        `Om tanden är så skadad att en fyllning inte räcker kan tandläkaren göra en krona i plastiskt material direkt på kliniken (707, ${x.kr(x.R("707").allman)}). Behövs ett stift i roten för att fyllningen ska sitta fast tillkommer 708 med ${x.kr(x.R("708").allman)}. Enklare lagningar kan också göras av tandhygienist (711, ${x.kr(x.R("711").allman)}).`,
      ] },
      { id: "ingar", rubrik: "Det här ingår i fyllningens pris", stycken: [
        `Enligt TLV:s föreskrift ingår borttagning av karies (exkavering), torrläggning, anpassning av bettet, putsning och polering i fyllningsåtgärderna 701–706, liksom ett återbesök för kontroll. Kliniken ska alltså inte debitera dessa moment som egna åtgärder när de hör till fyllningen.`,
        `Bara fyllningsmaterial som är avsett för permanent bruk ersätts med 701–706, och inlägg räknas dit. En tillfällig fyllning, till exempel vid ett akut besök, debiteras i stället som sjukdoms- eller smärtbehandling: en enkel temporär fyllning ingår i 301 (${x.kr(x.R("301").allman)}) och en långtidstemporär i 302 (${x.kr(x.R("302").allman)}).`,
      ] },
      { id: "kostnad", rubrik: "Vad kostar en fyllning hos tandläkaren efter bidrag och högkostnadsskydd?", stycken: [
        `En enstaka fyllning kostar mindre än 3 000 kr, så om det är periodens första behandling betalar du hela priset själv, minus det allmänna tandvårdsbidraget. Med undersökning (101) och en fyllning (705) samma år blir referenspriset ${x.kr(x.R("101").allman + x.R("705").allman)} – fortfarande under gränsen för högkostnadsskyddet.`,
        `Har du redan betalat för annan tandvård under tolvmånadersperioden ändras bilden. Har du nått 3 000 kr betalar du bara hälften av den del av priset som ryms inom referenspriset, och över 15 000 kr betalar du 15 procent. Den del av priset som ligger över referenspriset betalar du alltid själv.`,
        `Från det år du fyller 67 ingår lagning av hål i den särskilda tandvårdsersättningen. Du betalar då 10 procent av referenspriset – för en 705:a ${x.kr(x.R("705").allman * 0.1)} under 2026 – och kliniken får inte ta mer än referenspriset för åtgärden.`,
      ] },
      { id: "material", rubrik: "Material och utbyte mot krona", stycken: [
        `Referenspriset för en fyllning gäller oavsett vilket fyllningsmaterial tandläkaren använder. Väljer du en krona där staten bara ersätter en fyllning blir det en utbytesåtgärd: ersättningen beräknas då på fyllningens referenspris (921 för framtand och hörntand, ${x.kr(x.R("921").allman)}, eller 922 för kindtand, ${x.kr(x.R("922").allman)}), och resten betalar du själv.`,
      ] },
      { id: "2027", rubrik: "Fyllningar blir dyrare 2027", stycken: [
        `Alla fyllningsåtgärder får högre referenspris från ${x.REF_NASTA}. En 705:a går från ${x.kr(x.R("705").allman)} till ${x.kr(x.R("705").nasta)} (${x.pct(x.R("705").andring)}), och den största lagningen på en kindtand (706) går från ${x.kr(x.R("706").allman)} till ${x.kr(x.R("706").nasta)}. För 67-åringar och äldre blir egenavgiften för en 705:a därmed ${x.kr(x.R("705").nasta * 0.1)}.`,
      ] },
    ],
    fragor: (x) => [
      { fraga: "Vad kostar en fyllning för pensionärer?", svar: `Från det år du fyller 67 betalar du 10 procent av referenspriset för lagning av hål: ${x.kr(x.R("704").allman * 0.1)} för en yta på en kindtand och ${x.kr(x.R("706").allman * 0.1)} för tre eller fler ytor (2026).` },
      { fraga: "Är vita fyllningar dyrare?", svar: "Referenspriset är detsamma oavsett material. Kliniken kan ha olika priser, så fråga efter prisuppgift innan behandlingen." },
    ],
  },

  {
    slug: "rotfyllning", kort: "Rotfyllning", ikon: "🦷",
    titel: "Vad kostar en rotfyllning? Pris 2026 och 2027",
    h1: "Vad kostar en rotfyllning?",
    huvud: "503", kommun: "503",
    koder: ["521", "520", "501", "502", "503", "504", "522", "523", "541"],
    svar: (x) => `En rotfyllning kostar från <strong>${x.kr(x.R("501").allman)}</strong> (en kanal, 501) till ${x.kr(x.R("504").allman)} (fyra eller fler kanaler, 504) i referenspris 2026, och vad just din kostar avgörs av antalet rotkanaler. Med tre kanaler (503) är referenspriset <strong>${x.kr(x.R("503").allman)}</strong> under 2026 och <strong>${x.kr(x.R("503").nasta)}</strong> från ${x.REF_NASTA} (${x.pct(x.R("503").andring)}). Bland mottagningarna var riksmedianen (medianen av kommunernas medianpriser) ${x.kr(x.RIKS["503"])} för en 503:a i ${x.KP_PERIOD}.`,
    avsnitt: (x) => [
      { id: "kanaler", rubrik: "Antalet rotkanaler avgör priset", stycken: [
        `En rotfyllning debiteras efter hur många rotkanaler som rensas och fylls: en kanal (501, ${x.kr(x.R("501").allman)}), två (502, ${x.kr(x.R("502").allman)}), tre (503, ${x.kr(x.R("503").allman)}) eller fyra och fler (504, ${x.kr(x.R("504").allman)}). Framtänder har oftast en kanal, medan kindtänder längst bak brukar ha tre eller fler. Hur många kanaler din tand har ser tandläkaren på röntgen.`,
        `Ibland tillkommer åtgärder: en komplicerad lokalisering av en rotkanal (522, ${x.kr(x.R("522").allman)}) eller borttagning av ett gammalt stift (523, ${x.kr(x.R("523").allman)}). Om roten behöver opereras från utsidan används apikalkirurgi (541) med referenspriset ${x.kr(x.R("541").allman)}.`,
      ] },
      { id: "ingar", rubrik: "Vad ingår i rotbehandlingens pris", stycken: [
        `I rotbehandlingsåtgärderna ingår enligt TLV:s föreskrift kofferdam (den gummiduk som isolerar tanden), röntgen under behandlingen, upprepade rensningar av kanalerna, temporär förslutning mellan besöken samt kontroll och behandling om du får besvär efteråt. Röntgenbilderna som tas under själva rotbehandlingen ska alltså inte debiteras som egna rader.`,
        `En rotfyllning ersätts en gång per tand: 501–504 kan inte kombineras med varandra eller med 520 för samma tand under samma ersättningsperiod hos samma behandlare. Den akuta trepanationen (521) ersätts inte samma dag som rotfyllningen och högst en gång per tand, ersättningsperiod och behandlare.`,
      ] },
      { id: "akut", rubrik: "Akut besök först, rotfyllning sedan", stycken: [
        `Vid akut tandvärk tömmer tandläkaren ofta tanden på inflammerad pulpa vid ett första besök, en akut trepanation (521, ${x.kr(x.R("521").allman)}). Rotfyllningen slutförs sedan vid ett eller flera senare besök. Görs det akuta ingreppet hos en annan tandläkare än den som slutför rotbehandlingen används 520 (${x.kr(x.R("520").allman)}).`,
      ] },
      { id: "krona", rubrik: "Rotfyllning plus krona", stycken: [
        `En rotfylld kindtand får ofta en krona efteråt. Referenspriset för en rotfyllning med tre kanaler och en tandstödd krona (800) är sammanlagt ${x.kr(x.R("503").allman + x.R("800").allman)} under 2026. Görs båda under samma tolvmånadersperiod räknas de ihop i högkostnadsskyddet: de första 3 000 kronorna betalar du själv, därefter hälften upp till 15 000 kr.`,
        `För en 40-åring som inte har haft andra tandvårdskostnader under perioden blir egenkostnaden för paketet ${x.kr(x.betala({ koder: ["503", "800"], alder: 40 }))} till referenspris, efter 300 kr i tandvårdsbidrag. Behövs dessutom en pelare med stift (802, ${x.kr(x.R("802").allman)}) blir den egna kostnaden ${x.kr(x.betala({ koder: ["503", "802", "800"], alder: 40 }))}.`,
      ] },
      { id: "2027", rubrik: "Stor höjning 2027", stycken: [
        `Rotbehandlingarna hör till de åtgärder som höjs mest i TLV:s nya föreskrifter från ${x.REF_NASTA}. Rotfyllning av en kanal går från ${x.kr(x.R("501").allman)} till ${x.kr(x.R("501").nasta)} (${x.pct(x.R("501").andring)}) och tre kanaler från ${x.kr(x.R("503").allman)} till ${x.kr(x.R("503").nasta)}. Den som planerar en rotfyllning kring årsskiftet kan alltså räkna med ett högre referenspris om behandlingen slutförs efter 15 januari – det är datumet då åtgärden slutförs som avgör vilket referenspris som gäller.`,
      ] },
      { id: "67", rubrik: "67 år och äldre", stycken: [
        `Rotbehandling är behandling vid sjukdom och smärta och kan ingå i den särskilda tandvårdsersättningen från det år du fyller 67. Då betalar du 10 procent av referenspriset – ${x.kr(x.R("503").allman * 0.1)} för en rotfyllning med tre kanaler under 2026 – och kliniken får inte ta mer än referenspriset. Tandläkaren bedömer om behandlingen uppfyller villkoren.`,
      ] },
    ],
    fragor: (x) => [
      { fraga: "Vad kostar rotfyllning och krona tillsammans?", svar: `Till referenspris ${x.kr(x.R("503").allman + x.R("800").allman)} (503 + 800) under 2026. Med högkostnadsskyddet och 300 kr i tandvårdsbidrag betalar en 40-åring ${x.kr(x.betala({ koder: ["503", "800"], alder: 40 }))} om det är periodens första behandling.` },
      { fraga: "Är rotfyllning dyrare hos specialist?", svar: `Ja, referenspriset i specialisttandvården för tre kanaler är ${x.kr(x.R("503").specialist)} (2026). Specialist i endodonti tar ofta de svåra fallen efter remiss.` },
    ],
  },

  {
    slug: "visdomstand", kort: "Dra ut tand och visdomstand", ikon: "🦷",
    titel: "Vad kostar det att dra ut en tand eller visdomstand?",
    h1: "Vad kostar det att dra ut en visdomstand eller annan tand?",
    huvud: "401",
    koder: ["403", "401", "402", "410", "404", "405"],
    svar: (x) => `Att dra ut en visdomstand kostar <strong>${x.kr(x.R("401").allman)}</strong> i referenspris 2026 om det är en vanlig uttagning (401), men vad det blir i praktiken hänger på hur svår tanden är att få ut. Måste tanden delas eller friläggas (402) är det ${x.kr(x.R("402").allman)}, och en kirurgisk borttagning – vanligt för visdomständer som inte har vuxit fram – (404) har ${x.kr(x.R("404").allman)}. Från ${x.REF_NASTA} blir 404 ${x.kr(x.R("404").nasta)}.`,
    avsnitt: (x) => [
      { id: "svarighet", rubrik: "Från enkel uttagning till operation", stycken: [
        `TLV delar upp tanduttagningar efter hur svåra de är. En enkel uttagning (403, ${x.kr(x.R("403").allman)}) används till exempel för en tand som redan sitter löst. Den vanliga uttagningen av en tand är 401. Om tandläkaren behöver dela tanden eller ta bort ben runt den blir det 402, och en kirurgisk borttagning med lambå – där tandköttet viks undan – är 404. Vid komplicerade förhållanden används 405 (${x.kr(x.R("405").allman)}).`,
        `Om flera tänder tas bort samma dag debiteras de övriga som tilläggsåtgärd 410, med referenspriset ${x.kr(x.R("410").allman)} per tand, i stället för fullt pris för varje. Den kirurgiska åtgärden 404 heter i föreskriften kirurgiskt avlägsnande av en eller flera tänder i samma kvadrant – en kvadrant är en fjärdedel av munnen, tandposition 1–8 på samma sida i samma käke. Två tänder i samma kvadrant kan alltså rymmas i en 404, och 410 kan inte läggas till i samma kvadrant samma dag.`,
        `404 och 405 ersätts bara när ingreppet görs som lambåoperation, alltså när tandköttet viks undan, och de används inte för operation av rotspetsen (apikalkirurgi). Vid den komplicerade varianten 405 ingår lugnande läkemedel i tablettform. I uttagningsåtgärderna ingår stygn, kontroll och behandling av besvär efteråt – även torrt tandhål (dry socket) – i upp till 14 dagar.`,
      ] },
      { id: "visdomstander", rubrik: "Visdomständer", stycken: [
        `En visdomstand som har vuxit fram helt kan ofta tas bort som en vanlig uttagning (401). Ligger den helt eller delvis under tandköttet eller i benet blir det en kirurgisk borttagning (404). Fyra visdomständer i fyra kvadranter vid ett och samma besök motsvarar fyra 404:or till ett referenspris av ${x.kr(4 * x.R("404").allman)} – en summa där högkostnadsskyddet gör stor skillnad.`,
        `Räkneexempel: kirurgisk borttagning av två visdomständer i olika kvadranter (två gånger 404) har referenspriset ${x.kr(2 * x.R("404").allman)}. Om det är periodens första behandling betalar en 30-åring ${x.kr(x.betala({ koder: ["404", "404"], alder: 30 }))} efter högkostnadsskyddet och 300 kr i tandvårdsbidrag. Undersökning och röntgen före ingreppet räknas in i samma period.`,
        `Ingreppen görs ibland av specialist i käkkirurgi efter remiss, där referenspriset är högre: ${x.kr(x.R("404").specialist)} för 404. Om en visdomstand ska tas bort, och var det görs, avgör tandläkaren.`,
      ] },
      { id: "efter", rubrik: "Kostnader efter uttagningen", stycken: [
        `Om tanden som tas bort syns när du ler, eller om luckan påverkar bettet, kan det bli aktuellt att ersätta den. Då blir uttagningen bara början på en större behandling – med implantat, bro eller protes. Se <a href="/priser/implantat/">vad ett implantat kostar</a> och <a href="/priser/bro/">vad en bro kostar</a>. Är det en visdomstand längst bak ersätts den normalt inte.`,
      ] },
    ],
    fragor: (x) => [
      { fraga: "Vad kostar det att dra ut en tand för en pensionär?", svar: `Tanduttagning och käkkirurgi vid sjukdom kan ingå i den särskilda tandvårdsersättningen från det år du fyller 67. Då betalar du 10 procent av referenspriset: ${x.kr(x.R("401").allman * 0.1)} för en vanlig uttagning (401) och ${x.kr(x.R("404").allman * 0.1)} för en kirurgisk (404) under 2026. Tandläkaren bedömer om villkoren är uppfyllda.` },
      { fraga: "Ingår efterkontrollen?", svar: "Ja. Stygn, kontroll och behandling av besvär efteråt, även torrt tandhål, ingår i uttagningsåtgärden i upp till 14 dagar enligt TLV:s föreskrift." },
    ],
  },

  {
    slug: "krona", kort: "Tandkrona", ikon: "👑",
    titel: "Vad kostar en tandkrona 2026? Pris och vad du betalar",
    h1: "Vad kostar en tandkrona?",
    huvud: "800", kommun: "800",
    koder: ["800", "801", "802", "803", "807", "809", "707", "921", "922"],
    svar: (x) => `<strong>${x.kr(x.R("800").allman)}</strong>: det är vad en permanent tandstödd krona (800) kostar i TLV:s referenspris under 2026, och från ${x.REF_NASTA} blir det <strong>${x.kr(x.R("800").nasta)}</strong>. Bland mottagningarna var riksmedianen (medianen av kommunernas medianpriser) ${x.kr(x.RIKS["800"])} i ${x.KP_PERIOD}. Med högkostnadsskyddet betalar en 40-åring ungefär ${x.kr(x.betala({ koder: ["800"], alder: 40 }))} om kronan är periodens första behandling och görs till referenspris.`,
    avsnitt: (x) => [
      { id: "typer", rubrik: "Olika kronor, olika referenspriser", stycken: [
        `Den vanliga kronan är 800, en permanent tandstödd krona som tillverkas av tandtekniker. Får du flera kronor i samma käke vid samma behandling debiteras den första som 800 och de övriga som 801, med det lägre referenspriset ${x.kr(x.R("801").allman)} per krona. Behöver tanden en pelare med stift för att kronan ska få fäste tillkommer 802 (laboratorieframställd, ${x.kr(x.R("802").allman)}) eller 803 (klinikframställd, ${x.kr(x.R("803").allman)}).`,
        `En semipermanent krona (807, ${x.kr(x.R("807").allman)}) används när kronan ska sitta en begränsad tid, och en långtidstemporär krona (809, ${x.kr(x.R("809").allman)}) när det slutliga resultatet behöver vänta. En krona i plastiskt material som görs direkt på kliniken (707) har ${x.kr(x.R("707").allman)}.`,
      ] },
      { id: "ingar", rubrik: "Vad ingår i kronans pris", stycken: [
        `I åtgärderna för krona och pelare ingår enligt TLV:s föreskrift ett provisorium medan den slutliga kronan tillverkas, och kontroll och justering i tre månader efter att kronan lämnats ut. Tandteknikerns arbete ingår också, inklusive all materialkostnad. Av referenspriset ${x.kr(x.R("800").allman)} för 800 är ${x.kr(x.R("800").tandteknik)} avsatt för tandteknik – det är en del av priset, inget tillägg.`,
        `En krona ersätts av tandvårdsstödet bara när tanden är tillräckligt skadad. Enligt föreskriften ska minst fyra av fem ytor vara förlorade på en kindtand, eller tre av fyra inklusive bitkanten på en framtand, eller två tredjedelar av tandkronans volym. Uppfylls inte kravet blir det en utbytesåtgärd, se nedan. En ny krona på samma tand ersätts normalt inte inom tre år.`,
      ] },
      { id: "hks", rubrik: "Kronan och högkostnadsskyddet", stycken: [
        `En krona kostar mer än 3 000 kr, så högkostnadsskyddet ger nästan alltid ersättning. Av referenspriset ${x.kr(x.R("800").allman)} betalar du de första 3 000 kronorna själv (minus tandvårdsbidraget) och hälften av resten. Om kliniken tar mer än referenspriset betalar du mellanskillnaden fullt ut – den räknas inte in i skyddet.`,
        `Med median­priset ${x.kr(x.RIKS["800"])} från ${x.KP_PERIOD} i stället för referenspriset ändras egenkostnaden för samma 40-åring till ${x.kr(x.betala({ koder: ["800"], alder: 40, pris: { "800": x.RIKS["800"] } }))}. Två kronor i samma käke (800 + 801) har sammanlagt referenspriset ${x.kr(x.R("800").allman + x.R("801").allman)} och ger en egenkostnad på ${x.kr(x.betala({ koder: ["800", "801"], alder: 40 }))}.`,
      ] },
      { id: "utbyte", rubrik: "När staten bara ersätter en fyllning", stycken: [
        `Om tandläkaren bedömer att en fyllning räcker men du väljer en krona, blir det en utbytesåtgärd. Ersättningen räknas då bara på fyllningens referenspris – 921 för en framtand eller hörntand (${x.kr(x.R("921").allman)}) och 922 för en kindtand (${x.kr(x.R("922").allman)}) – och resten av kronans pris betalar du själv. Tandläkaren ska berätta i förväg om en krona är ersättningsberättigande i ditt fall.`,
      ] },
      { id: "67", rubrik: "Kronor för dig som fyller 67 eller mer", stycken: [
        `Från 1 januari 2026 ingår kronor på de tio främre tänderna i varje käke – tandposition 1–5 på båda sidor, alltså till och med de små kindtänderna – i den särskilda tandvårdsersättningen. Där betalar du 10 procent av referenspriset, ${x.kr(x.R("800").allman * 0.1)} för en 800:a, och kliniken får inte ta mer än referenspriset. Kronor på de stora kindtänderna längre bak ersätts genom det vanliga högkostnadsskyddet: en 70-åring betalar då ${x.kr(x.betala({ koder: ["800"], alder: 70 }))} för en krona till referenspris om den är periodens första behandling, efter 600 kr i tandvårdsbidrag.`,
      ] },
      { id: "2027", rubrik: "Referenspris 2027", stycken: [
        `Från ${x.REF_NASTA} höjs referenspriset för 800 med ${x.pct(x.R("800").andring)} till ${x.kr(x.R("800").nasta)}, och 801 till ${x.kr(x.R("801").nasta)}. Hos specialist i protetik blir 800 ${x.kr(x.R("800").nastaSpecialist)}.`,
      ] },
    ],
    fragor: (x) => [
      { fraga: "Vad är priset för en tandkrona på en framtand?", svar: `Referenspriset är detsamma (${x.kr(x.R("800").allman)} för 800), men för dig som fyller 67 eller mer ingår kronor på tandposition 1–5 (framtänder, hörntänder och små kindtänder) i den särskilda tandvårdsersättningen: du betalar ${x.kr(x.R("800").allman * 0.1)}.` },
      { fraga: "Porslinskrona eller guldkrona – blir priset högre?", svar: "Referenspriset skiljer inte på material. Klinikens pris kan göra det – be om en skriftlig prisuppgift." },
    ],
  },

  {
    slug: "implantat", kort: "Tandimplantat", ikon: "🔩",
    titel: "Vad kostar ett tandimplantat 2026? Pris och räkneexempel",
    h1: "Vad kostar ett tandimplantat?",
    huvud: "850", paket: ["420", "421", "858", "850"],
    koder: ["420", "421", "422", "423", "858", "850", "852", "427", "428", "861", "865", "871"],
    svar: (x) => `Ett tandimplantat kostar <strong>${x.kr(x.summa(["420", "421", "858", "850"]))}</strong> i referenspris 2026, och vad som ingår är själva implantatet, operationen, distansen och kronan. Åtgärderna är 420, 421, 858 och 850, och från ${x.REF_NASTA} blir summan <strong>${x.kr(x.summa(["420", "421", "858", "850"], "nasta"))}</strong>. Om det är periodens första behandling betalar en 40-åring ungefär ${x.kr(x.betala({ koder: ["420", "421", "858", "850"], alder: 40 }))} själv efter högkostnadsskyddet.`,
    avsnitt: (x) => [
      { id: "delar", rubrik: "Ett implantat är flera åtgärder", stycken: [
        `Ett implantat i en enskild tandlucka debiteras inte som en åtgärd utan som flera: själva implantatet (420, ${x.kr(x.R("420").allman)}), operationen där det sätts i käkbenet (421, ${x.kr(x.R("421").allman)}), en distans som kopplar ihop implantatet och kronan (858, ${x.kr(x.R("858").allman)}) och den implantatstödda kronan (850, ${x.kr(x.R("850").allman)}). Opereras implantatet i två steg tillkommer friläggning (422, ${x.kr(x.R("422").allman)}).`,
        `Räcker inte benet kan det behövas benuppbyggnad – med egen vävnad (427, ${x.kr(x.R("427").allman)}) eller med benersättningsmaterial (428, ${x.kr(x.R("428").allman)}). Till det kommer undersökning, röntgen och ofta tomografi före operationen. Vilka moment din behandling innehåller framgår av klinikens behandlingsplan, som ska vara skriftlig vid omfattande behandlingar.`,
      ] },
      { id: "regler", rubrik: "Vad som ingår och hur många som ersätts", stycken: [
        `I själva implantatåtgärden (420) ingår enligt TLV:s föreskrift implantatet, täckskruven och läkdistansen. Operationen (421) ersätts bara tillsammans med 420. Av referenspriset för den implantatstödda kronan (850) är ${x.kr(x.R("850").tandteknik)} avsatt för tandteknik, och precis som för vanliga kronor ingår tandteknikerns arbete och material i priset.`,
        `Tandvårdsstödet har ett tak för hur mycket som ersätts per ersättningsperiod: högst sex implantat, distanser och kronor i överkäken och fyra i underkäken. Dessutom finns en treårsregel – en ny konstruktion ersätts normalt inte inom tre år från den förra. Planerar du fler implantat än så är det värt att fråga kliniken hur behandlingen fördelas.`,
      ] },
      { id: "hks", rubrik: "Högkostnadsskyddet gör störst skillnad här", stycken: [
        `Eftersom ett implantat nästan alltid kostar mer än 15 000 kr hamnar en del av priset i högkostnadsskyddets översta steg, där staten betalar 85 procent. Av referenspriset ${x.kr(x.summa(["420", "421", "858", "850"]))} betalar du de första 3 000 kronorna, hälften av de följande 12 000 och 15 procent av resten.`,
        `Görs behandlingen över två tolvmånadersperioder kan den kosta mer för dig än om allt hamnar i samma period, eftersom de första 3 000 kronorna då betalas två gånger. Försäkringskassan låter dig själv bestämma att en ny period ska börja innan den gamla har löpt ut, men startdatumet kan inte ändras i efterhand. Fråga kliniken hur behandlingen planeras innan den påbörjas.`,
        `Implantat ersätts inte alltid av tandvårdsstödet. Om en bro hade räckt men du väljer implantat blir det en utbytesåtgärd (926, ${x.kr(x.R("926").allman)}), och ersättningen räknas på det lägre beloppet. Tandläkaren ska tala om i förväg vad som gäller.`,
      ] },
      { id: "flera", rubrik: "Flera implantat och hel käke", stycken: [
        `För en tandlös käke finns färdiga åtgärder för hela konstruktionen. En implantatstödd bro i överkäken på fyra implantat (861) har referenspriset ${x.kr(x.R("861").allman)} och i underkäken (865) ${x.kr(x.R("865").allman)} – exklusive implantaten och operationen. Operation för fyra eller fler implantat (425) har ${x.kr(x.R("425").allman)}, och varje implantat (420) ${x.kr(x.R("420").allman)}.`,
        `En helkäke i överkäken på fyra implantat har därmed referenspriset ${x.kr(x.R("861").allman + 4 * x.R("420").allman + x.R("425").allman)} för bro, implantat och operation. Ett billigare alternativ är en implantatstödd täckprotes på två implantat (871, ${x.kr(x.R("871").allman)}), som går att ta ut.`,
      ] },
      { id: "67", rubrik: "Implantat för dig som fyller 67 eller mer", stycken: [
        `Implantat inom tandposition 1–5 (framtänder, hörntänder och små kindtänder) kan ingå i den särskilda tandvårdsersättningen från det år du fyller 67, och då betalar du 10 procent av referenspriset. För ett implantat med operation, distans och krona motsvarar det ${x.kr(x.summa(["420", "421", "858", "850"]) * 0.1)}. För de stora kindtänderna längre bak gäller det vanliga högkostnadsskyddet.`,
        `Konstruktioner för en hel käke – implantatstödda broar och täckproteser (861–863, 865 och 871–876) – kan enligt TLV:s föreskrift ge särskild tandvårdsersättning oavsett tandposition. För en bro i överkäken på fyra implantat (861) motsvarar 10 procent av referenspriset ${x.kr(x.R("861").allman * 0.1)}, plus 10 procent av implantat och operation.`,
      ] },
    ],
    fragor: (x) => [
      { fraga: "Vad kostar implantat i hela överkäken?", svar: `Bro på fyra implantat, fyra implantat och operation har sammanlagt referenspriset ${x.kr(x.R("861").allman + 4 * x.R("420").allman + x.R("425").allman)} (861 + 4 × 420 + 425, 2026). Undersökningar, röntgen och eventuell benuppbyggnad tillkommer.` },
      { fraga: "Ingår högkostnadsskyddet för implantat?", svar: "Ja, när implantatet är ersättningsberättigande. Ibland ersätts bara en bro (utbytesåtgärd 926) – tandläkaren ska tala om det i förväg." },
    ],
  },

  {
    slug: "bro", kort: "Tandbro", ikon: "🌉",
    titel: "Vad kostar en bro hos tandläkaren 2026?",
    h1: "Vad kostar en bro (tandbro)?",
    huvud: "804", paket: ["800", "801", "804"],
    koder: ["800", "801", "804", "805", "807", "813", "814"],
    svar: (x) => `En vanlig bro – två kronor som stöd och en hängande led i mitten (800 + 801 + 804) – kostar <strong>${x.kr(x.summa(["800", "801", "804"]))}</strong> i referenspris 2026, och vad en större bro kostar räknas på samma sätt, del för del. Från ${x.REF_NASTA} blir samma bro <strong>${x.kr(x.summa(["800", "801", "804"], "nasta"))}</strong>. Efter högkostnadsskyddet betalar en 50-åring ungefär ${x.kr(x.betala({ koder: ["800", "801", "804"], alder: 50 }))} om bron är periodens första behandling.`,
    avsnitt: (x) => [
      { id: "delar", rubrik: "Vad kostar en bro hos tandläkaren? Så räknas tandbron", stycken: [
        `En tandstödd bro ersätter en eller flera saknade tänder genom att fästas på tänderna bredvid luckan. Varje stödtand får en krona: den första i käken räknas som 800 (${x.kr(x.R("800").allman)}) och de övriga som 801 (${x.kr(x.R("801").allman)}). Varje ersatt tand i luckan är en hängande led (804, ${x.kr(x.R("804").allman)}). En bro som ersätter två tänder med två stöd blir alltså 800 + 801 + två gånger 804, sammanlagt ${x.kr(x.summa(["800", "801", "804", "804"]))}.`,
        `En limmad bro, där stödtänderna inte slipas ned till kronor, debiteras med emaljretinerat brostöd (805, ${x.kr(x.R("805").allman)} per stöd) plus hängande led. Det är billigare men passar inte i alla lägen – tandläkaren avgör.`,
      ] },
      { id: "hks", rubrik: "Bron och högkostnadsskyddet", stycken: [
        `Med en summa över 15 000 kr hamnar en del av bron i högkostnadsskyddets översta nivå, där du betalar 15 procent. Har du redan haft tandvårdskostnader under samma tolvmånadersperiod blir din egen del lägre: en 50-åring som redan har nått 3 000 kr betalar ${x.kr(x.betala({ koder: ["800", "801", "804"], alder: 50, redan: 3000, bidrag: 0 }))} för samma bro till referenspris.`,
      ] },
      { id: "reparation", rubrik: "Laga en bro", stycken: [
        `Lossnar en bro kan den ofta cementeras fast igen (811, ${x.kr(x.R("811").allman)} per stöd). En reparation med tandteknisk insats (813) har referenspriset ${x.kr(x.R("813").allman)}, och en omfattande sådan (814) ${x.kr(x.R("814").allman)}.`,
      ] },
      { id: "67", rubrik: "Bro för dig som fyller 67 eller mer", stycken: [
        `Broar inom tandposition 1–5 ingår i den särskilda tandvårdsersättningen från det år du fyller 67, så du betalar 10 procent av referenspriset: ${x.kr(x.summa(["800", "801", "804"]) * 0.1)} för en bro med två stöd och en led. Längre bak gäller det vanliga högkostnadsskyddet.`,
      ] },
    ],
    fragor: (x) => [
      { fraga: "Är bro eller implantat billigast?", svar: `Till referenspris kostar en bro med två stöd och en led ${x.kr(x.summa(["800", "801", "804"]))} och ett implantat med operation, distans och krona ${x.kr(x.summa(["420", "421", "858", "850"]))} (2026). Vad som passar avgör tandläkaren.` },
    ],
  },

  {
    slug: "tandprotes", kort: "Tandprotes", ikon: "🦷",
    titel: "Vad kostar en tandprotes 2026? Hel och delprotes",
    h1: "Vad kostar en tandprotes?",
    huvud: "828",
    koder: ["828", "827", "829", "824", "825", "822", "823", "831", "832", "833", "835", "871"],
    svar: (x) => `För en hel tandprotes i överkäken (828) eller underkäken (827) är referenspriset <strong>${x.kr(x.R("828").allman)}</strong> under 2026 och <strong>${x.kr(x.R("828").nasta)}</strong> från ${x.REF_NASTA}; vad en partiell protes kostar hänger på konstruktionen, och med gjutet skelett (824) är det ${x.kr(x.R("824").allman)}. Ingår protesen i den särskilda tandvårdsersättningen betalar en 70-åring ungefär ${x.kr(x.betala({ koder: ["828"], alder: 70 }))} för en helprotes, efter 600 kr i tandvårdsbidrag.`,
    avsnitt: (x) => [
      { id: "typer", rubrik: "Helprotes, delprotes och tillfällig protes", stycken: [
        `En helprotes ersätter alla tänder i en käke och sitter fast med sug mot gommen eller käkkammen. Görs protesen direkt när de sista tänderna tas bort kallas den immediatprotes (829, ${x.kr(x.R("829").allman)}). En delprotes ersätter några tänder och hålls på plats av klamrar runt de egna tänderna: med gjutet skelett (824) ${x.kr(x.R("824").allman)} och komplicerad (825) ${x.kr(x.R("825").allman)}.`,
        `För temporärt bruk finns enklare partiella proteser: en till tre tänder (822, ${x.kr(x.R("822").allman)}) och fyra eller fler (823, ${x.kr(x.R("823").allman)}). Sitter protesen på implantat blir det en täckprotes, se <a href="/priser/implantat/">implantat</a>.`,
      ] },
      { id: "underhall", rubrik: "Justering, lagning och rebasering", stycken: [
        `En protes behöver underhåll. En justering (831) har referenspriset ${x.kr(x.R("831").allman)}, en lagning eller ny protestand (832) ${x.kr(x.R("832").allman)} och en rebasering, där protesen anpassas till käken som förändrats (833), ${x.kr(x.R("833").allman)}. Rebasering och lagning samtidigt (835) har ${x.kr(x.R("835").allman)}.`,
        `Lagningar av protes höjs ovanligt mycket från ${x.REF_NASTA}: 832 går till ${x.kr(x.R("832").nasta)} (${x.pct(x.R("832").andring)}) och 835 till ${x.kr(x.R("835").nasta)}.`,
      ] },
      { id: "ingar", rubrik: "Vad ingår i protesens pris", stycken: [
        `I proteserna ingår enligt TLV:s föreskrift kontroll och justering i tre månader efter att protesen har lämnats ut. Behöver protesen justeras under den tiden ska det alltså inte debiteras som en ny åtgärd. Tandteknikerns arbete och material ingår också i referenspriset: av ${x.kr(x.R("828").allman)} för en hel överkäksprotes är ${x.kr(x.R("828").tandteknik)} avsatt för tandteknik.`,
        `En ny protes eller en rebasering av samma protes ersätts normalt inte inom ett år från den förra.`,
      ] },
      { id: "hks", rubrik: "Två proteser samma år", stycken: [
        `Görs hel protes i både över- och underkäken under samma tolvmånadersperiod blir referenspriset ${x.kr(x.R("828").allman + x.R("827").allman)}. Med högkostnadsskyddet betalar en 55-åring då ${x.kr(x.betala({ koder: ["828", "827"], alder: 55 }))} själv efter 300 kr i tandvårdsbidrag – staten tar resten om kliniken tar referenspris.`,
        `Från det år du fyller 67 kan avtagbara proteser ingå i den särskilda tandvårdsersättningen, enligt TLV:s föreskrift utan begränsning till de främre tänderna. Då betalar du 10 procent av referenspriset – ${x.kr(x.R("828").allman * 0.1)} för en hel överkäksprotes under 2026 – och kliniken får inte ta mer än referenspriset. Det är tillståndet i munnen som avgör om ersättningen gäller, och den bedömningen gör tandläkaren.`,
      ] },
    ],
    fragor: (x) => [
      { fraga: "Vad kostar en tandprotes i överkäken?", svar: `Referenspriset för en hel överkäksprotes (828) är ${x.kr(x.R("828").allman)} under 2026. Klinikens pris kan vara högre eller lägre.` },
    ],
  },

  {
    slug: "bettskena", kort: "Bettskena", ikon: "🌙",
    titel: "Vad kostar en bettskena hos tandläkaren 2026?",
    h1: "Vad kostar en bettskena?",
    huvud: "601",
    koder: ["601", "602", "603", "604", "607", "204"],
    svar: (x) => `Bettskenan i hård akrylat (601 i överkäken, 602 i underkäken) har referenspriset <strong>${x.kr(x.R("601").allman)}</strong> under 2026 och <strong>${x.kr(x.R("601").nasta)}</strong> från ${x.REF_NASTA}, medan en mjukplastskena (604) kostar ${x.kr(x.R("604").allman)} – vad du betalar beror alltså på vilken skena tandläkaren väljer. Om skenan görs på bettfysiologisk indikation räknas den in i högkostnadsskyddet.`,
    avsnitt: (x) => [
      { id: "typer", rubrik: "Hård skena, mjuk skena och reponeringsskena", stycken: [
        `TLV:s åtgärder för bettskenor gäller skenor som görs på bettfysiologisk indikation – alltså när tandläkaren har bedömt att besvär i käkar, käkleder eller bett behöver behandlas. Den hårda akrylatskenan (601/602) är den vanligaste. En laboratorieframställd mjukplastskena (604) har lägre referenspris, och en reponeringsskena (603) ${x.kr(x.R("603").allman)}.`,
        `En profylaxskena (204, ${x.kr(x.R("204").allman)}) är något annat: en förebyggande skena, till exempel för fluorbehandling. Bettslipning för att stabilisera bettet (607) har referenspriset ${x.kr(x.R("607").allman)}.`,
      ] },
      { id: "ingar", rubrik: "Vad ingår i skenans pris", stycken: [
        `I bettskeneåtgärderna ingår enligt TLV:s föreskrift avtryck, inslipning av skenan och uppföljning i tre månader efter att den lämnats ut. Av referenspriset ${x.kr(x.R("601").allman)} för en hård skena är ${x.kr(x.R("601").tandteknik)} avsatt för tandteknik. Högst två skenor ersätts per ersättningsperiod.`,
        `En mindre korrigering av en äldre laboratorieframställd hård skena debiteras som mindre sjukdoms- eller smärtbehandling (301, ${x.kr(x.R("301").allman)}), inte som en ny skena.`,
      ] },
      { id: "hks", rubrik: "Vad betalar du för skenan?", stycken: [
        `Referenspriset för en hård skena ligger över 3 000 kr, så högkostnadsskyddet ger ersättning även när skenan är årets första behandling. En 40-åring som får en skena till referenspris betalar ${x.kr(x.betala({ koder: ["601"], alder: 40 }))} efter 300 kr i tandvårdsbidrag och högkostnadsskyddet. Med undersökning (101) samma period blir egenkostnaden för båda ${x.kr(x.betala({ koder: ["101", "601"], alder: 40 }))}.`,
        `En skena som du köper själv utan tandläkarens bedömning, eller en snarkskena, ingår inte i det statliga tandvårdsstödet.`,
        `För dig som fyller 67 eller mer kan en bettskena som görs vid käkfunktionsstörning ingå i den särskilda tandvårdsersättningen, och då betalar du 10 procent av referenspriset: ${x.kr(x.R("601").allman * 0.1)} för en hård skena under 2026. Görs skenan av ett annat skäl gäller det vanliga högkostnadsskyddet.`,
      ] },
    ],
    fragor: (x) => [
      { fraga: "Ingår bettskena i högkostnadsskyddet?", svar: "Ja, när den görs på bettfysiologisk indikation hos tandläkaren och debiteras med någon av åtgärderna 601–604." },
    ],
  },

  {
    slug: "tandreglering", kort: "Tandreglering", ikon: "😁",
    titel: "Vad kostar tandreglering för vuxna 2026?",
    h1: "Vad kostar tandreglering för vuxna?",
    huvud: "905",
    koder: ["900", "901", "902", "903", "904", "905", "906", "907", "908"],
    svar: (x) => `Tandreglering i båda käkarna kostar <strong>${x.kr(x.R("905").allman)}</strong> i referenspris 2026 när den aktiva behandlingen pågår högst ett år (905), och vad en längre behandling kostar går upp till ${x.kr(x.R("908").allman)} (908). Den kortaste behandlingen i en käke (900) har ${x.kr(x.R("900").allman)}. För barn och unga är tandreglering avgiftsfri till och med det år de fyller 19, om regionen bedömer att den behövs.`,
    avsnitt: (x) => [
      { id: "tid", rubrik: "Behandlingstiden avgör priset", stycken: [
        `Referenspriset för tandreglering beror på två saker: om en eller två käkar behandlas och hur länge den aktiva behandlingen pågår. I en käke går referenspriset från ${x.kr(x.R("900").allman)} (högst sex månader) till ${x.kr(x.R("904").allman)} (mer än två år). I två käkar går det från ${x.kr(x.R("905").allman)} (högst ett år) till ${x.kr(x.R("908").allman)} (mer än två år).`,
        `Tandreglering för vuxna ersätts av högkostnadsskyddet bara när den är ersättningsberättigande enligt villkoren nedan. Tandläkaren eller specialisten i ortodonti bedömer vad som gäller.`,
      ] },
      { id: "villkor", rubrik: "När vuxen tandreglering ersätts", stycken: [
        `Enligt TLV:s föreskrift ersätts tandreglering när avvikelsen är funktionellt eller utseendemässigt tydligt störande, och varje tillstånd har mätbara krav. Trångställning ersätts till exempel först vid en platsbrist på minst 6 millimeter i överkäken. Det finns ingen särskild åldersgräns för vuxna – stödet gäller från det år du fyller 20, som för annan tandvård.`,
        `I åtgärderna 900–908 ingår retentionsapparatur och kontroller i upp till ett år efter att den aktiva behandlingen är avslutad. Bara en tandregleringsåtgärd ersätts per ersättningsperiod.`,
      ] },
      { id: "kostnad", rubrik: "Räkneexempel", stycken: [
        `Om en 30-åring får ersättningsberättigande tandreglering i två käkar under högst ett år (905) till referenspris, och det är periodens första behandling, blir egenkostnaden ${x.kr(x.betala({ koder: ["905"], alder: 30 }))} efter högkostnadsskyddet och tandvårdsbidraget. Hos specialist i ortodonti är referenspriset högre: ${x.kr(x.R("905").specialist)} för 905.`,
        `Från ${x.REF_NASTA} höjs referenspriserna: 905 blir ${x.kr(x.R("905").nasta)} och 908 blir ${x.kr(x.R("908").nasta)}.`,
      ] },
      { id: "specialist", rubrik: "Allmäntandläkare eller ortodontist: två referenspriser", stycken: [
        `TLV sätter ett eget, högre referenspris när en specialist i ortodonti gör behandlingen. För två käkar under högst ett år (905) är skillnaden ${x.kr(x.R("905").specialist - x.R("905").allman)}, ${Math.round((x.R("905").specialist / x.R("905").allman - 1) * 100)} procent, och för den längsta behandlingen i två käkar (908) ${x.kr(x.R("908").specialist - x.R("908").allman)}. I referenspriset ingår tandteknik för ${x.kr(x.R("905").tandteknik)} när båda käkarna behandlas och ${x.kr(x.R("901").tandteknik)} för en käke (utom den kortaste, 900, där det är ${x.kr(x.R("900").tandteknik)}).`,
        `Få kliniker publicerar fasta priser för tandreglering. Bland klinikerna i vår sammanställning är det bara <a href="/klinik/smile-of-sweden/">Smile of Sweden i Malmö</a> som har alla nio åtgärderna 900–908 i sin prislista, och där är priset exakt referenspriset. Ingen av Folktandvårdens 20 regionala prislistor som vi har hämtat anger något pris för åtgärderna 900–908. Be därför om ett skriftligt kostnadsförslag med åtgärdskod innan behandlingen börjar, så att du kan jämföra det med referenspriset ovan.`,
      ] },
    ],
    fragor: (x) => [
      { fraga: "Är tandreglering gratis för barn?", svar: "Tandvård, inklusive tandreglering som regionen bedömer behövs, är avgiftsfri till och med det år man fyller 19. Gränsen kan vara högre i någon region." },
    ],
  },

  {
    slug: "akut-tandvard", kort: "Akut tandvård", ikon: "⚡",
    titel: "Akut tandvård – vad kostar det? Priser 2026",
    h1: "Vad kostar akut tandvård?",
    huvud: "103", paket: ["103", "121", "521"],
    koder: ["103", "113", "121", "301", "302", "303", "521", "520", "401", "811"],
    svar: (x) => `Ett akut besök hos tandläkare börjar på <strong>${x.kr(x.R("103").allman)}</strong> för den akuta undersökningen (103) i referenspris 2026, och vad akut tandvård kostar totalt avgörs av det som görs vid besöket: en röntgenbild (121) ${x.kr(x.R("121").allman)} och till exempel en akut trepanation vid tandvärk (521) ${x.kr(x.R("521").allman)}. Sammanlagt ${x.kr(x.summa(["103", "121", "521"]))} till referenspris. Har du svår tandvärk när kliniken är stängd kan du ringa 1177 för råd om var du kan få hjälp.`,
    avsnitt: (x) => [
      { id: "besok", rubrik: "Vad ett akut besök består av", stycken: [
        `Det finns ingen särskild akutavgift i det statliga tandvårdsstödet. Ett akut besök debiteras med samma åtgärder som annan tandvård: först den akuta undersökningen (103 hos tandläkare, 113 hos tandhygienist med ${x.kr(x.R("113").allman)}), sedan röntgen och behandling. Sjukdoms- och smärtbehandling finns i fyra nivåer, och det är vad som görs – inte hur lång tid det tar – som avgör nivån: 301 (${x.kr(x.R("301").allman)}) gäller till exempel en enkel temporär fyllning eller spolning vid en inflammation runt en visdomstand, 302 (${x.kr(x.R("302").allman)}) en långtidstemporär fyllning, en temporär krona, tömning av en böld inklusive bedövning eller behandling av torrt tandhål, och 303 (${x.kr(x.R("303").allman)}) två långtidstemporära fyllningar eller två temporära kronor. 304 (${x.kr(x.R("304").allman)}) gäller bara de behandlingar som räknas upp i åtgärdstexten.`,
        `Bara en av 301–304 ersätts per dag hos samma behandlare, och de används inte när det finns en särskild åtgärd för behandlingen – en tanduttagning debiteras till exempel som uttagning, inte som smärtbehandling.`,
        `Om en tand behöver tas bort direkt används 401 (${x.kr(x.R("401").allman)}), och en lossnad krona som cementeras fast igen debiteras med 811 (${x.kr(x.R("811").allman)}).`,
      ] },
      { id: "jour", rubrik: "Kvällar och helger", stycken: [
        `Referenspriset är detsamma dag som natt, men kliniker med jourverksamhet sätter egna priser och kan ta mer på kvällar och helger. Den del av priset som ligger över referenspriset räknas inte in i högkostnadsskyddet. Regionernas jourtandvård har egna prislistor – fråga om priset när du ringer.`,
        `Var du kan få akut tandvård i ditt område får du veta genom att ringa 1177. Vid livshotande tillstånd, till exempel kraftig svullnad som påverkar andningen, ring 112.`,
      ] },
      { id: "stod", rubrik: "Tandvårdsstödet vid akuta besök", stycken: [
        `Ett akut besök räknas in i högkostnadsskyddet precis som annan tandvård. Om det är periodens första kostnad och summan ligger under 3 000 kr betalar du hela priset själv, minus det allmänna tandvårdsbidraget om du inte har använt det. Akut behandling vid smärta kan ingå i den särskilda tandvårdsersättningen från det år du fyller 67 – men själva undersökningen gör det inte.`,
        `För en 67-åring med akut tandvärk som behandlas med trepanation (521) blir egenavgiften för behandlingen ${x.kr(x.R("521").allman * 0.1)}, medan undersökningen och röntgen betalas som vanligt.`,
      ] },
    ],
    fragor: (x) => [
      { fraga: "Vad kostar akuttandvård på helgen?", svar: "Det beror på kliniken. Referenspriset är detsamma, men jourpriser får vara högre. Fråga när du ringer." },
    ],
  },
];

export const behandling = (slug) => BEHANDLINGAR.find((b) => b.slug === slug);
