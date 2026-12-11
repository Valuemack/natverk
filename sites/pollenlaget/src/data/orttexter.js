// Egna texter per mätort (skribent 2026-12-11). Varje text är skriven för just orten utifrån vad som sticker ut i
// dess mätningar 2024–2026 och i prognosarkivet, jämfört med grannorterna, landsdelen och alla 23 orter
// (rangordningarna togs fram med scratchpad-skript ur samma data; påståenden om plats gäller åren 2024–2026).
// Alla siffror och datum är tokens som slås upp i datan av lib/orttext.js: saknas en uppgift stoppas bygget.
// Källor: uppmätta dygnsvärden och prognosarkivet från Palynologiska laboratoriet, Naturhistoriska riksmuseet;
// mätstarterna 1973–1987 och laboratorierna från NRM:s sida "Mätstationer och laboratorium" (uppdaterad 2026-02-24,
// hämtad 2026-12-11). Ingen text här är en prognos: allt gäller säsonger som redan är mätta.
//
// Format: { rubrik, delar: [{ rubrik?, id?, stycken: [html med tokens] }] }

export const ORTTEXTER = {
  ljusdal: {
    rubrik: "Pollen i Ljusdal: en björkort",
    delar: [
      { stycken: [
        "I Ljusdal är det björken som avgör hur våren blir för den som är allergisk. Av de dagar då fällan mätte höga halter av allergipollen 2024–2026 kom de flesta från björk och nästan alla övriga från gräs. Alen, som ger besvär redan i mars längre söderut, når nästan aldrig så högt här: 2026 var det högsta dygnsvärdet av al {toppv:al:2026} korn per kubikmeter, och gränsen för höga halter är 100. Hassel har bara hittats i enstaka korn.",
      ] },
      { rubrik: "Björkåret 2024", id: "bjorkaret-2024", stycken: [
        "Det stora björkåret var 2024. Säsongen kom i gång den {start:bjork:2024} och nådde toppen den {topp:bjork:2024}, med {toppv:bjork:2024} korn per kubikmeter luft. Räknat över hela säsongen samlade fällan {summa:bjork:2024} korn, nästan tre gånger så mycket som året efter ({summa:bjork:2025}).",
        "Men en mindre topp betyder inte färre jobbiga dagar. År 2026 stannade toppen på {toppv:bjork:2026} korn, och ändå blev det {hoga:bjork:2026} dagar med höga halter av björk, lika många som 2024. Björken i Ljusdal släpper alltså pollen jämnt under flera veckor även de år då ingen enskild dag sticker ut.",
      ] },
      { rubrik: "Tallen och gräset", id: "tall-och-gras", stycken: [
        "Efter björken kommer tallen. Det högsta tallvärdet i Ljusdal mättes den {maxd:tall}: {max:tall} korn per kubikmeter. Tallpollen ger sällan allergi, men det är det gula pudret som lägger sig på bilar, altaner och vatten i början av sommaren.",
        "Gräset tar över i juni. Gräsets säsong började den {start:gras:2024} år 2024, den {start:gras:2025} år 2025 och den {start:gras:2026} år 2026. Det gav {hoga:gras:2024}, {hoga:gras:2025} och {hoga:gras:2026} dagar med höga halter (över 30 korn). Den sista dagen med höga halter av något allergipollen var {m.sistahog:2025} år 2025.",
      ] },
      { rubrik: "Prognos och mätning", id: "prognos-och-matning", stycken: [
        "Den första prognosen för Ljusdal 2024 gällde från {p.forsta:2024}, några dagar efter att fällan kommit i gång den {mp.forsta:2024}. Prognosen angav höga halter av björk {p.hd:bjork:2026} dagar 2026, medan fällan i efterhand mätte höga halter {hoga:bjork:2026} dagar. Siffrorna mäter inte samma sak: prognosen gäller ett område och vädret framåt, mätningen ett dygn på en plats.",
        "Fällan har färre mätdagar per år än nästan alla andra mätorter, {m.matdagar:2024} år 2024 och {m.matdagar:2026} år 2026, eftersom den startar först i mars och slutar runt månadsskiftet september–oktober.",
      ] },
    ],
  },

  sundsvall: {
    rubrik: "Pollen i Sundsvall: kort björksäsong, mycket al",
    delar: [
      { stycken: [
        "Sundsvall har en av de kortaste björksäsongerna i mätnätet. År 2024 räknades säsongen från {start:bjork:2024} till {slut:bjork:2024}, alltså drygt en vecka, och 2026 från {start:bjork:2026} till {slut:bjork:2026}. Längre söderut och på Gotland pågår björksäsongen ofta en månad eller mer. Det är när björken blommar som de flesta dagarna med höga halter kommer här.",
        "Det som skiljer Sundsvall från grannorten Ljusdal, 90 kilometer bort, är alen. I Ljusdal når alen nästan aldrig höga halter, men i Sundsvall gav alen {hoga:al:2024} dagar med höga halter 2024 och {hoga:al:2026} dagar 2026, och toppen 2026 var {toppv:al:2026} korn per kubikmeter den {topp:al:2026}. Den som reagerar på al kan alltså få besvär redan i mars, flera veckor före björken.",
      ] },
      { rubrik: "Gräset varierar mellan åren", id: "grasaren", stycken: [
        "Gräspollen ger sällan många jobbiga dagar så här långt norrut, men åren skiljer sig. År 2025 gav gräset {hoga:gras:2025} dagar med höga halter och en topp på {toppv:gras:2025} korn den {topp:gras:2025}. Året innan var det {hoga:gras:2024} dagar och 2026 bara {hoga:gras:2026}.",
      ] },
      { rubrik: "Prognoserna kom före fällan", id: "prognoserna", stycken: [
        "År 2024 gällde den första prognosen för Sundsvall från {p.forsta:2024}, medan fällan startade först den {mp.forsta:2024}. En prognos kan alltså ges ut innan ortens egen fälla är i gång. Under 2025 gavs {p.antal:2025} prognoser ut för Sundsvall, fler än för någon annan ort i Norrland utom Umeå.",
        "Under 2026 visade prognosen höga halter av al {p.hd:al:2026} dagar, med start den {p.fh:al:2026}. För björken var det {p.hd:bjork:2026} dagar, från den {p.fh:bjork:2026}.",
      ] },
    ],
  },

  borlange: {
    rubrik: "Pollen i Borlänge: tre olika år",
    delar: [
      { stycken: [
        "De tre senaste åren i Borlänge ser helt olika ut. År 2024 var ett björkår, 2025 ett lugnt år och 2026 ett gräsår. Fällan mätte {m.hoga:2024} dagar med höga halter av allergipollen 2024, {m.hoga:2025} dagar 2025 och {m.hoga:2026} dagar 2026.",
      ] },
      { rubrik: "2024: björken", id: "ar-2024", stycken: [
        "Björksäsongen 2024 kom i gång den {start:bjork:2024}, och redan dagen därpå, den {topp:bjork:2024}, nåddes toppen på {toppv:bjork:2024} korn per kubikmeter. Säsongen gav {hoga:bjork:2024} dagar med höga halter av björk. De följande två åren nådde björken aldrig upp till hälften av den toppen.",
      ] },
      { rubrik: "2026: gräset", id: "ar-2026", stycken: [
        "Gräset gav {hoga:gras:2026} dagar med höga halter 2026, mer än dubbelt så många som 2024 ({hoga:gras:2024}) och 2025 ({hoga:gras:2025}). Säsongen började den {start:gras:2026} och toppen kom den {topp:gras:2026}, {toppv:gras:2026} korn per kubikmeter. Samma vår gav alen {hoga:al:2026} dagar med höga halter i mars, med {toppv:al:2026} korn som högst den {topp:al:2026}.",
      ] },
      { rubrik: "Ek och ambrosia så långt norrut", id: "ek-och-ambrosia", stycken: [
        "Eken ger också besvär i Borlänge. Den gav {hoga:ek:2025} dagar med höga halter 2025, med en topp på {toppv:ek:2025} korn den {topp:ek:2025}. Malörtsambrosia, som ofta förs hit med vinden från kontinenten, nådde {max:malortsambrosia} korn den {maxd:malortsambrosia}. Det var den sista dagen med höga halter det året.",
      ] },
      { rubrik: "Prognoserna för Borlänge", id: "prognoserna", stycken: [
        "Fällan i Borlänge startar tidigare än i Gävle och Ljusdal, den {mp.forsta:2024} år 2024, och samma år gällde den första prognosen från {p.forsta:2024}. Prognoserna visade höga halter av gräs {p.hd:gras:2024} dagar 2024 och {p.hd:gras:2026} dagar 2026.",
      ] },
    ],
  },

  gavle: {
    rubrik: "Pollen i Gävle: almens och alens stad",
    delar: [
      { stycken: [
        "Gävle sticker ut med två träd som blommar tidigt. Den {maxd:alm} uppmättes {max:alm} korn almpollen per kubikmeter i Gävle, det högsta värdet för alm på någon mätort 2024–2026. Höga halter av alm, över 100 korn, har annars bara uppmätts i Skövde och Göteborg, och där bara en enda dag. Almen blommar före lövsprickningen, i slutet av mars och i april, och kommer därför före björken.",
        "Alen varierar mycket mellan åren. År 2024 nådde alen bara {toppv:al:2024} korn som högst, men 2026 blev ett toppår med {hoga:al:2026} dagar med höga halter och en säsongssumma på {summa:al:2026} korn, mot {summa:al:2024} två år tidigare.",
      ] },
      { rubrik: "Björk, tall och gräs", id: "bjork-tall-gras", stycken: [
        "Björksäsongen började den {start:bjork:2024} år 2024 men redan den {start:bjork:2025} år 2025, nästan tre veckor tidigare. Den högsta björktoppen var {toppv:bjork:2024} korn den {topp:bjork:2024}. Tallen gav {max:tall} korn den {maxd:tall}, ett av de högsta tallvärdena i hela mätnätet.",
        "Gräsets säsong startade den {start:gras:2024} år 2024 och den {start:gras:2025} år 2025, och båda åren blev det {hoga:gras:2024} dagar med höga halter av gräs. Under sommaren 2026 hade fällan ett längre mätuppehåll, så det året räknas inte i jämförelserna för gräs.",
      ] },
      { rubrik: "Prognoserna för Gävle", id: "prognoserna", stycken: [
        "Prognoserna för Gävle har visat höga halter av alm {p.hd:alm:2024} dagar både 2024 och 2025, med start den {p.fh:alm:2025} år 2025. Utöver Gävle har bara Stockholm haft prognoser med höga halter av alm, tre dagar 2025.",
      ] },
    ],
  },

  umea: {
    rubrik: "Pollen i Umeå: ek och gräs längst norrut",
    delar: [
      { stycken: [
        "Umeå är den nordligaste mätorten där ek uppmäts i någon mängd. Eken blommar sent här, och säsongen började den {start:ek:2025} år 2025 och den {start:ek:2026} år 2026. Toppen 2025 var {toppv:ek:2025} korn per kubikmeter den {topp:ek:2025}, vilket gav en dag med höga halter. I Piteå och Kiruna finns bara enstaka ekpollen.",
        "Björken kommer i maj. År 2024 och 2025 var topparna nästan lika höga, {toppv:bjork:2024} korn den {topp:bjork:2024} och {toppv:bjork:2025} korn den {topp:bjork:2025}, men 2024 gav dubbelt så mycket pollen över hela säsongen: {summa:bjork:2024} korn mot {summa:bjork:2025}. År 2026 kom björken tidigare, den {start:bjork:2026}, och gav {hoga:bjork:2026} dagar med höga halter.",
      ] },
      { rubrik: "Gräset ger besvär i juli", id: "graset", stycken: [
        "För att ligga så långt norrut har Umeå många dagar med höga halter av gräs: {hoga:gras:2025} dagar 2025 och {hoga:gras:2026} dagar 2026, med en topp på {toppv:gras:2026} korn den {topp:gras:2026}. Under 2024 var det bara {hoga:gras:2024}. Gräsets säsong pågår till början av augusti.",
      ] },
      { rubrik: "Ett av de äldsta mätställena", id: "matningarna", stycken: [
        "Pollen har mätts i Umeå sedan 1979, enligt Naturhistoriska riksmuseet. Proverna analyseras vid Miljöarkeologiska laboratoriet vid Umeå universitet, som också analyserar proverna från Sundsvall, Piteå, Storuman och Nässjö. Fällan går hela säsongen: 2024 från {mp.forsta:2024} till {mp.sista:2024}.",
        "Umeå hör till de orter som får flest prognoser, {p.antal:2025} under 2025. Prognosen visade höga halter av gräs {p.hd:gras:2026} dagar 2026, mot {p.hd:gras:2024} dagar 2024.",
      ] },
    ],
  },

  kristianstad: {
    rubrik: "Pollen i Kristianstad: gräsets högborg",
    delar: [
      { stycken: [
        "I Kristianstad är det gräset, inte björken, som ger flest dagar med höga halter. Sommaren 2026 blev extrem: gräset gav {hoga:gras:2026} dagar med höga halter, och den {topp:gras:2026} uppmättes {toppv:gras:2026} korn per kubikmeter. Det är det högsta dygnsvärdet för gräs på någon mätort 2024–2026. Säsongssumman för gräs 2026 blev {summa:gras:2026} korn, mer än dubbelt så mycket som året innan ({summa:gras:2025}).",
        "Björken var svag samma år. År 2026 gav björken bara {hoga:bjork:2026} dagar med höga halter och en säsongssumma på {summa:bjork:2026} korn, mot {summa:bjork:2024} år 2024.",
      ] },
      { rubrik: "Al och ek på våren", id: "al-och-ek", stycken: [
        "Alen kommer tidigt och kraftigt. År 2025 nådde alen {toppv:al:2025} korn den {topp:al:2025}, och 2026 gav den {hoga:al:2026} dagar med höga halter. I maj blommar eken, som 2025 gav {hoga:ek:2025} dagar med höga halter och en topp på {toppv:ek:2025} korn. Boken gav {hoga:bok:2026} dagar med höga halter 2026.",
      ] },
      { rubrik: "Ambrosia och mögel på sensommaren", id: "sensommaren", stycken: [
        "Den {maxd:malortsambrosia} uppmättes {max:malortsambrosia} korn malörtsambrosia per kubikmeter i Kristianstad, det högsta värdet för ambrosia i mätnätet. Mögelsvampen Alternaria passerade gränsen för höga halter {sp.over:alternaria:2025} dagar 2025 och {sp.over:alternaria:2026} dagar 2026, med en topp på {sp.topp:alternaria} sporer den {sp.toppd:alternaria}.",
      ] },
      { rubrik: "Prognoserna för Kristianstad", id: "prognoserna", stycken: [
        "Kristianstad får lika många prognoser som de andra orterna i Skåne och Blekinge, {p.antal:2024} under 2024. Under 2025 visade prognosen höga halter av gräs {p.hd:gras:2025} dagar och av ek {p.hd:ek:2025} dagar. Fällan startade redan den {mp.forsta:2024} år 2024.",
      ] },
    ],
  },

  vastervik: {
    rubrik: "Pollen i Västervik: eken och ett eget laboratorium",
    delar: [
      { stycken: [
        "Västervik är en av få mätorter där proverna analyseras på plats, vid Västerviks sjukhus i Region Kalmar län. Mätningarna har pågått sedan 1987 enligt Naturhistoriska riksmuseet. Fällan går från februari: {mp.forsta:2024} år 2024 och {mp.forsta:2025} år 2025.",
        "Det som sticker ut i Västervik är eken. År 2025 gav eken {hoga:ek:2025} dagar med höga halter och nådde {toppv:ek:2025} korn per kubikmeter den {topp:ek:2025}. Prognoserna visade höga halter av ek {p.hd:ek:2024} dagar 2024 och {p.hd:ek:2025} dagar 2025.",
      ] },
      { rubrik: "Björkåret kom 2025", id: "bjorkaret", stycken: [
        "Medan Norrland hade sitt stora björkår 2024 kom Västerviks 2025. Säsongssumman blev {summa:bjork:2025} korn, mot {summa:bjork:2024} år 2024 och {summa:bjork:2026} år 2026. Toppen var {toppv:bjork:2025} korn redan den {topp:bjork:2025}, samma dag som säsongen räknas ha börjat. År 2026 gav björken bara {hoga:bjork:2026} dagar med höga halter.",
      ] },
      { rubrik: "Gråbo och gräs", id: "grabo-och-gras", stycken: [
        "Den {maxd:grabo} mättes {max:grabo} korn gråbopollen per kubikmeter i Västervik, det högsta värdet för gråbo på någon mätort 2024–2026. Gräset gav {hoga:gras:2024}, {hoga:gras:2025} och {hoga:gras:2026} dagar med höga halter de tre åren och har en lång säsong, till mitten eller slutet av augusti.",
      ] },
      { rubrik: "Prognoserna slutar tidigt", id: "prognoserna", stycken: [
        "Prognoserna för Västervik slutar tidigare än för de flesta andra orter: 2024 gällde den sista till {p.slut:2024} och 2025 till {p.slut:2025}.",
      ] },
    ],
  },
  forshaga: {
    rubrik: "Pollen i Forshaga: gräset tar över",
    delar: [
      { stycken: [
        "Forshaga i Värmland har färst dagar med höga pollenhalter av alla mätorter i Götaland och Svealand 2024–2026. De dagar som finns kommer främst från gräs. Gräset har dessutom blivit värre för varje år i mätningarna: {hoga:gras:2024} dagar med höga halter 2024, {hoga:gras:2025} dagar 2025 och {hoga:gras:2026} dagar 2026. Toppen 2026 kom den {topp:gras:2026} med {toppv:gras:2026} korn per kubikmeter, och säsongen räckte till den {slut:gras:2026}.",
      ] },
      { rubrik: "Björken: ett starkt år och två svaga", id: "bjorken", stycken: [
        "Björken gav {hoga:bjork:2024} dagar med höga halter 2024 men bara {hoga:bjork:2025} dagar vardera 2025 och 2026. Ändå kom den högsta björkdagen 2025: den {topp:bjork:2025} uppmättes {toppv:bjork:2025} korn, samma dag som säsongen räknas ha börjat. Ett år med en hög topp kan alltså ge få jobbiga dagar om blomningen går fort över.",
        "Alen var nästan borta 2026. Säsongssumman blev {summa:al:2026} korn, mot {summa:al:2024} år 2024 och {summa:al:2025} år 2025, och ingen dag nådde höga halter. Hassel finns bara i små mängder i Forshaga.",
      ] },
      { rubrik: "Tallen 2026", id: "tallen", stycken: [
        "Den {maxd:tall} uppmättes {max:tall} korn tallpollen per kubikmeter. Säsongssumman för tall 2026 blev {summa:tall:2026} korn, nästan dubbelt så mycket som 2024.",
      ] },
      { rubrik: "Fällan och prognoserna", id: "fallan", stycken: [
        "Mätningarna i Forshaga kom i gång redan den {mp.forsta:2024} år 2024 och den {mp.forsta:2025} år 2025. Prognoserna visade höga halter av björk {p.hd:bjork:2024} dagar 2024 och {p.hd:bjork:2025} dagar 2025, men bara {p.hd:bjork:2026} dagar 2026. För gräs var det {p.hd:gras:2025} prognosdagar med höga halter 2025.",
      ] },
    ],
  },

  eskilstuna: {
    rubrik: "Pollen i Eskilstuna: lång historik, tidigt slut på prognoserna",
    delar: [
      { stycken: [
        "Pollen har mätts i Eskilstuna sedan 1975 enligt Naturhistoriska riksmuseet. Proverna analyseras på plats, av Unilabs vid Mälarsjukhuset i Region Sörmland. Fällan startar i februari, den {mp.forsta:2025} år 2025, och mäter till slutet av september.",
        "Prognoserna för Eskilstuna slutar tidigast av alla orter. Den sista prognosen gällde till {p.slut:2024} år 2024, medan de flesta orter får prognoser till slutet av september. Under 2024 gavs {p.antal:2024} prognoser ut för Eskilstuna.",
      ] },
      { rubrik: "Björkåret 2024", id: "bjorkaret", stycken: [
        "Den {topp:bjork:2024} uppmättes {toppv:bjork:2024} korn björkpollen per kubikmeter i Eskilstuna, och säsongen 2024 gav {summa:bjork:2024} korn sammanlagt. År 2026 blev svagt: summan stannade på {summa:bjork:2026} och det blev {hoga:bjork:2026} dagar med höga halter, mot {hoga:bjork:2024} år 2024.",
      ] },
      { rubrik: "Al i februari, ek i maj", id: "al-och-ek", stycken: [
        "Alens säsong är lång i Eskilstuna. År 2025 räknas den från den {start:al:2025}, och den gav {hoga:al:2025} dagar med höga halter. Eken är vanligare här än längre norrut: 2024 gav den {hoga:ek:2024} dagar med höga halter, med {toppv:ek:2024} korn som högst den {topp:ek:2024}.",
        "Gräset gav {hoga:gras:2024} dagar med höga halter både 2024 och 2026, och {hoga:gras:2025} dagar 2025. Även gråbo nådde höga halter en dag: den {maxd:grabo} uppmättes {max:grabo} korn, strax över gränsen på 30.",
      ] },
    ],
  },

  norrkoping: {
    rubrik: "Pollen i Norrköping: tall, björk och eget laboratorium",
    delar: [
      { stycken: [
        "I Norrköping analyseras pollenproverna på plats, vid laboratoriemedicin på Vrinnevisjukhuset i Region Östergötland. Mätningarna har pågått sedan 1985 enligt Naturhistoriska riksmuseet. Den {maxd:tall} uppmättes {max:tall} korn tallpollen per kubikmeter här, det högsta dygnsvärdet för tall på någon mätort 2024–2026. Säsongen 2025 nådde som högst {toppv:tall:2025} korn, den {topp:tall:2025}.",
      ] },
      { rubrik: "Flest prognosdagar med höga björkhalter", id: "bjork", stycken: [
        "Norrköping fick sammanlagt {p.hdsum:bjork} prognosdagar med höga halter av björk 2024–2026, flest av alla orter: {p.hd:bjork:2024} dagar 2024, {p.hd:bjork:2025} dagar 2025 och {p.hd:bjork:2026} dagar 2026. Fällan bekräftade att 2025 var ett starkt björkår, med en topp på {toppv:bjork:2025} korn den {topp:bjork:2025} och {hoga:bjork:2025} dagar med höga halter.",
        "Björksäsongen 2026 började tidigt, den {start:bjork:2026}, men blev kort och slutade den {slut:bjork:2026}.",
      ] },
      { rubrik: "Gräset håller jämn nivå", id: "gras", stycken: [
        "Gräset ger ungefär lika många jobbiga dagar varje år i Norrköping: {hoga:gras:2024}, {hoga:gras:2025} och {hoga:gras:2026} dagar med höga halter. Säsongen börjar i början av juni och toppen kommer i slutet av juni, den {topp:gras:2026} år 2026.",
        "Eken gav {hoga:ek:2025} dagar med höga halter 2025 men nästan inget pollen alls 2024, då säsongssumman bara blev {summa:ek:2024} korn. Granen, som sällan når höga halter, gjorde det {hoga:gran:2026} dagar 2026.",
      ] },
      { rubrik: "Prognoserna för Norrköping", id: "prognoserna", stycken: [
        "Prognoserna för Norrköping slutar i början av september: 2024 gällde den sista till {p.slut:2024} och 2025 till {p.slut:2025}.",
      ] },
    ],
  },

  skovde: {
    rubrik: "Pollen i Skövde: färre björkdagar för varje år",
    delar: [
      { stycken: [
        "I Skövde har björken gett färre dagar med höga halter för varje år i mätningarna: {hoga:bjork:2024} dagar 2024, {hoga:bjork:2025} dagar 2025 och {hoga:bjork:2026} dagar 2026. Säsongssumman sjönk från {summa:bjork:2024} till {summa:bjork:2026} korn. Under 2026 visade prognoserna för Skövde inte en enda dag med höga halter av björk ({p.hd:bjork:2026} dagar).",
        "Gräset är i stället det som ger flest jobbiga dagar: {hoga:gras:2024}, {hoga:gras:2025} och {hoga:gras:2026} dagar med höga halter. Den högsta gräsdagen var {toppv:gras:2024} korn den {topp:gras:2024}.",
      ] },
      { rubrik: "Alm, gran och ek", id: "alm-gran-ek", stycken: [
        "Skövde är en av bara tre mätorter där almen har nått höga halter. Det hände den {maxd:alm}, med {max:alm} korn per kubikmeter. Samma vår gav granen {toppv:gran:2024} korn den {topp:gran:2024}, ett av de högsta granvärdena i mätnätet.",
        "Eken har två starka år av tre. Den gav {hoga:ek:2024} dagar med höga halter 2024 och {hoga:ek:2026} dagar 2026, med {toppv:ek:2026} korn som högst den {topp:ek:2026}. År 2025 gav den ingen sådan dag.",
      ] },
      { rubrik: "Mögelsporer", id: "mogel", stycken: [
        "Mögelsvampen Alternaria passerade gränsen för höga halter, 100 sporer per kubikmeter, {sp.over:alternaria:2025} dagar 2025 och {sp.over:alternaria:2026} dagar 2026. Toppen var {sp.topp:alternaria} sporer den {sp.toppd:alternaria}.",
      ] },
    ],
  },
  jonkoping: {
    rubrik: "Pollen i Jönköping: sälg, al och ek",
    delar: [
      { stycken: [
        "Ingen mätort har så mycket pollen från sälg och viden som Jönköping. Sälg och viden pollineras till stor del av insekter, så på de flesta orter syns bara låga halter. Den {maxd:salg-och-viden} uppmättes ändå {max:salg-och-viden} korn per kubikmeter i Jönköping, det högsta värdet för sälg och viden i mätnätet, och 2024 gav sälg och viden {hoga:salg-och-viden:2024} dagar med höga halter. Prognoserna har också visat höga halter av sälg och viden här, {p.hd:salg-och-viden:2024} dagar 2024 och {p.hd:salg-och-viden:2026} dagar 2026, vilket ingen annan ort haft.",
      ] },
      { rubrik: "Alen och eken", id: "al-och-ek", stycken: [
        "Alen ger många jobbiga dagar i Jönköping. År 2025 räknas alsäsongen från den {start:al:2025}, och den gav {hoga:al:2025} dagar med höga halter och en säsongssumma på {summa:al:2025} korn. År 2026 var alen svag, med {hoga:al:2026} dag med höga halter.",
        "Eken nådde {toppv:ek:2025} korn per kubikmeter den {topp:ek:2025}, ett av de högsta ekvärdena i mätnätet. Den gav {hoga:ek:2024} dagar med höga halter 2024 och {hoga:ek:2025} dagar 2025.",
      ] },
      { rubrik: "Björken och tallen", id: "bjork-och-tall", stycken: [
        "Björken gav {hoga:bjork:2024} dagar med höga halter 2024 och {hoga:bjork:2025} dagar 2025, men bara {hoga:bjork:2026} dagar 2026. Topparna var ändå nästan lika höga alla tre åren, mellan {toppv:bjork:2026} och {toppv:bjork:2024} korn. Prognoserna visade höga halter av björk {p.hd:bjork:2024} dagar 2024.",
        "Tallen gav {max:tall} korn den {maxd:tall}. Gräset gav {hoga:gras:2024}, {hoga:gras:2025} och {hoga:gras:2026} dagar med höga halter de tre åren.",
      ] },
      { rubrik: "Mätningarna", id: "matningarna", stycken: [
        "Fällan i Jönköping kom i gång redan den {mp.forsta:2025} år 2025 och mätte till den {mp.sista:2025}. Proverna analyseras vid Naturhistoriska riksmuseet i Stockholm, trots att grannorten Nässjö, 32 kilometer bort, skickar sina prover till Umeå.",
      ] },
    ],
  },

  nassjo: {
    rubrik: "Pollen i Nässjö: gran, ambrosia och jämnt mycket gräs",
    delar: [
      { stycken: [
        "Nässjö är den enda mätorten där malörtsambrosia har gett så mycket pollen att vi kan räkna egna säsongsdatum. År 2024 räknas ambrosiasäsongen från den {start:malortsambrosia:2024} till den {slut:malortsambrosia:2024}, med {toppv:malortsambrosia:2024} korn som högst den {topp:malortsambrosia:2024} och {hoga:malortsambrosia:2024} dagar med höga halter. Året efter blev summan bara {summa:malortsambrosia:2025} korn, mot {summa:malortsambrosia:2024} år 2024.",
        "Den {maxd:gran} uppmättes {max:gran} korn granpollen per kubikmeter i Nässjö, det högsta värdet för gran på någon mätort 2024–2026. Granen gav {hoga:gran:2024} dagar med höga halter det året. Gran ger sällan allergiska besvär.",
      ] },
      { rubrik: "Gräset kommer varje år", id: "graset", stycken: [
        "Gräset ger nästan exakt lika många jobbiga dagar varje år i Nässjö: {hoga:gras:2024} dagar med höga halter 2024, {hoga:gras:2025} dagar 2025 och {hoga:gras:2026} dagar 2026. Säsongen är lång och har två av tre år sträckt sig in i slutet av augusti. Toppen 2025 var {toppv:gras:2025} korn den {topp:gras:2025}.",
      ] },
      { rubrik: "Björk och al", id: "bjork-och-al", stycken: [
        "Björkåret 2024 gav en säsongssumma på {summa:bjork:2024} korn och {hoga:bjork:2024} dagar med höga halter. Alen gav {hoga:al:2025} dagar med höga halter 2025, och almen var nära gränsen för höga halter samma vår, med {toppv:alm:2025} korn den {topp:alm:2025}.",
        "Prognoserna visade höga halter av björk {p.hd:bjork:2024} dagar 2024 men bara {p.hd:bjork:2026} dagar 2026, trots att fällan mätte {hoga:bjork:2026} dagar med höga halter av björk det året.",
      ] },
      { rubrik: "Proverna åker till Umeå", id: "matningarna", stycken: [
        "Pollenproverna från Nässjö analyseras vid Miljöarkeologiska laboratoriet vid Umeå universitet, som annars bara har orter i Norrland. Fällan mätte från den {mp.forsta:2026} till den {mp.sista:2026} år 2026, och under året gavs {p.antal:2026} prognoser ut för Nässjö.",
      ] },
    ],
  },

  "brakne-hoby": {
    rubrik: "Pollen i Bräkne-Hoby: al, ek och bok i Blekinge",
    delar: [
      { stycken: [
        "Bräkne-Hoby är en av två mätorter, tillsammans med Göteborg, där eken ger minst lika många jobbiga dagar som björken, räknat i snitt per år 2024–2026. Under 2026 gav eken {hoga:ek:2026} dagar med höga halter och björken {hoga:bjork:2026}. Prognoserna visade höga halter av ek {p.hd:ek:2025} dagar 2025 och {p.hd:ek:2026} dagar 2026.",
        "Alen gav sitt högsta värde den {topp:al:2026}: {toppv:al:2026} korn per kubikmeter, det näst högsta alvärdet i hela mätnätet 2024–2026. Alsäsongen 2026 gav {summa:al:2026} korn, tre gånger så mycket som 2024 ({summa:al:2024}).",
      ] },
      { rubrik: "Bokåret 2026", id: "bok", stycken: [
        "Boken blommar i maj, ungefär samtidigt som eken. År 2024 och 2025 gav den bara {summa:bok:2024} och {summa:bok:2025} korn under hela säsongen, men 2026 blev summan {summa:bok:2026}. Toppen kom den {topp:bok:2026} med {toppv:bok:2026} korn, och det blev {hoga:bok:2026} dagar med höga halter.",
      ] },
      { rubrik: "Gräs och mögel", id: "gras-och-mogel", stycken: [
        "Gräset gav {hoga:gras:2024} dagar med höga halter både 2024 och 2025, men {hoga:gras:2026} dagar 2026. Mögelsvampen Alternaria passerade gränsen för höga halter {sp.over:alternaria:2025} dagar både 2025 och 2026. Bräkne-Hoby är också den enda mätorten där mögelsvampen Epicoccum har passerat sin gräns: {sp.over:epicoccum:2026} dagar 2026, med {sp.topp:epicoccum} sporer den {sp.toppd:epicoccum}.",
      ] },
    ],
  },

  hassleholm: {
    rubrik: "Pollen i Hässleholm: hassel, gräs och bok",
    delar: [
      { stycken: [
        "Den {maxd:hassel} uppmättes {max:hassel} korn hasselpollen per kubikmeter i Hässleholm, det högsta värdet för hassel på någon mätort 2024–2026. Hassel når sällan höga halter, men 2024 gav den {hoga:hassel:2024} sådana dagar här. Hasselns säsong räknas från den {start:hassel:2024} det året.",
        "Boken satte också rekord i Hässleholm. Den {maxd:bok} nådde boken {max:bok} korn, det högsta bokvärdet i mätnätet, och 2026 gav boken {hoga:bok:2026} dagar med höga halter.",
      ] },
      { rubrik: "Gräsåret 2024", id: "graset", stycken: [
        "Gräset är det som ger flest jobbiga dagar i Hässleholm. År 2024 gav det {hoga:gras:2024} dagar med höga halter och en topp på {toppv:gras:2024} korn den {topp:gras:2024}. Säsongssumman blev {summa:gras:2024} korn. Sommaren 2026 gav gräset {hoga:gras:2026} dagar med höga halter, medan Kristianstad bara 29 kilometer bort fick {hoga:gras:2026@kristianstad}. Två fällor nära varandra kan alltså visa ganska olika gräsår.",
      ] },
      { rubrik: "Björk, al och ek", id: "trad", stycken: [
        "Björken gav {hoga:bjork:2024} dagar med höga halter både 2024 och 2025 och {hoga:bjork:2026} dagar 2026, med en topp på {toppv:bjork:2026} korn den {topp:bjork:2026}. Alen gav {hoga:al:2025} dagar med höga halter både 2025 och 2026. Eken har ökat: {hoga:ek:2024} dagar med höga halter 2024, {hoga:ek:2025} dagar 2025 och {hoga:ek:2026} dagar 2026.",
        "Tallen gav mest pollen 2026 i Hässleholm: säsongssumman blev {summa:tall:2026} korn, mot {summa:tall:2024} år 2024 och {summa:tall:2025} år 2025, och den gav {hoga:tall:2026} dagar med höga halter. Almen syns bara i små mängder; den högsta almdagen var den {maxd:alm}, med {max:alm} korn, och 2026 blev säsongssumman för alm bara {summa:alm:2026} korn.",
      ] },
      { rubrik: "Mögel och prognoser", id: "mogel-och-prognoser", stycken: [
        "Alternaria passerade gränsen för höga halter {sp.over:alternaria:2025} dagar 2025 och {sp.over:alternaria:2026} dagar 2026, med {sp.topp:alternaria} sporer som högst den {sp.toppd:alternaria}. Prognoserna visade höga halter av gräs {p.hd:gras:2025} dagar 2025.",
      ] },
    ],
  },
  kiruna: {
    rubrik: "Pollen i Kiruna: kort sommar, lite allergipollen",
    delar: [
      { stycken: [
        "Kiruna är den nordligaste mätorten, och björksäsongen börjar senare här än på någon annan ort. Björken gav höga halter bara 2024: säsongen började den {start:bjork:2024}, toppen kom den {topp:bjork:2024} med {toppv:bjork:2024} korn per kubikmeter, och det blev {hoga:bjork:2024} dagar med höga halter. Under 2025 och 2026 nådde björken aldrig gränsen på 100 korn. År 2026 blev säsongssumman bara {summa:bjork:2026} korn.",
        "Gräset har aldrig gett höga halter i Kiruna 2024–2026. Det högsta gräsvärdet var {toppv:gras:2025} korn den {topp:gras:2025}, och gränsen för höga halter av gräs är 30. Hassel och al finns bara i enstaka korn.",
      ] },
      { rubrik: "Tallen blommar sent", id: "tallen", stycken: [
        "Tallen kommer sent. År 2025 räknas tallsäsongen från den {start:tall:2025} till den {slut:tall:2025}, med toppen den {topp:tall:2025}. Det är den senaste tallsäsongen på någon mätort i underlaget. År 2026 kom toppen den {topp:tall:2026} med {toppv:tall:2026} korn.",
      ] },
      { rubrik: "Gran och sälg", id: "gran-och-salg", stycken: [
        "Prognoserna för Kiruna börjar senare än för andra orter. År 2024 gällde den första från {p.forsta:2024}, och det året gavs bara {p.antal:2024} prognoser ut. Under 2026 visade ingen prognos för Kiruna höga halter av något pollenslag, och 2024 var det björken som gav höga halter {p.hd:bjork:2024} prognosdagar.",
        "År 2025 visade prognoserna höga halter av björk {p.hd:bjork:2025} dagar, med start den {p.fh:bjork:2025}, men fällan i Kiruna mätte aldrig mer än {toppv:bjork:2025} korn björkpollen det året. En prognos gäller ett större område än själva fällan, och i fjällvärlden kan björkblomningen skilja mycket mellan dalgång och stad. Tallen gav däremot höga halter {hoga:tall:2025} dagar 2025 och {hoga:tall:2026} dagar 2026, och sälg och viden nådde som mest {max:salg-och-viden} korn den {maxd:salg-och-viden}.",
        "Granen ger lite pollen i Kiruna: {summa:gran:2024} korn under säsongen 2024 och {summa:gran:2026} korn 2026, men bara {summa:gran:2025} korn 2025. Även sälg och viden ger små mängder, som mest {summa:salg-och-viden:2024} korn under en säsong.",
      ] },
    ],
  },

  pitea: {
    rubrik: "Pollen i Piteå: björk och tall i maj och juni",
    delar: [
      { stycken: [
        "I Piteå gav tallen {hoga:tall:2024} dagar med höga halter varje år 2024–2026, fler än björken 2024 och 2025 och lika många 2026. Tallen ger sällan allergi, men den {maxd:tall} uppmättes {max:tall} korn tallpollen per kubikmeter. Tallsäsongen ligger i början av juni och följer direkt efter björkens.",
        "Björkåret 2026 började tidigt för att vara Piteå, den {start:bjork:2026}, två veckor före 2024 ({start:bjork:2024}). Det blev {hoga:bjork:2026} dagar med höga halter av björk 2026, fler än något annat år i mätningarna här.",
      ] },
      { rubrik: "Alen och gräset", id: "al-och-gras", stycken: [
        "Alen gav {hoga:al:2025} dagar med höga halter 2025 och en säsongssumma på {summa:al:2025} korn, dubbelt så mycket som 2024 och 2026. År 2024 började alsäsongen först den {start:al:2024}.",
        "Gräset ger få jobbiga dagar så här långt norrut: {hoga:gras:2024}, {hoga:gras:2025} och {hoga:gras:2026} dagar med höga halter. Toppen 2026 var {toppv:gras:2026} korn den {topp:gras:2026}. Sälg och viden nådde höga halter en dag 2024, med {toppv:salg-och-viden:2024} korn den {topp:salg-och-viden:2024}.",
      ] },
      { rubrik: "Prognoserna för Piteå", id: "prognoserna", stycken: [
        "Antalet prognoser för Piteå är jämnt: {p.antal:2024} år 2024, {p.antal:2025} år 2025 och {p.antal:2026} år 2026. Den första prognosen kom redan den {p.forsta:2024} år 2024.",
      ] },
    ],
  },

  ostersund: {
    rubrik: "Pollen i Östersund: nästan ingen al, mycket björk",
    delar: [
      { stycken: [
        "Alen ger nästan inga besvär i Östersund. Den högsta alhalten 2024–2026 var {toppv:al:2024} korn per kubikmeter den {topp:al:2024}, och de flesta år nådde alen bara måttliga halter några få dagar. Det gör Östersund till en ort där pollensäsongen i praktiken börjar med björken i maj.",
        "Björken varierar mycket. År 2024 nådde den {toppv:bjork:2024} korn den {topp:bjork:2024}, och säsongen gav {summa:bjork:2024} korn. År 2025 blev summan bara {summa:bjork:2025}. År 2026 gav björken {hoga:bjork:2026} dagar med höga halter, mer än dubbelt så många som 2025 ({hoga:bjork:2025}).",
      ] },
      { rubrik: "Gräs och ek", id: "gras-och-ek", stycken: [
        "Gräset gav {hoga:gras:2025} dagar med höga halter 2025, men bara {hoga:gras:2024} dag 2024 och {hoga:gras:2026} dagar 2026. Eken, som är ovanlig så här långt norrut, gav mer pollen 2026 än tidigare år: säsongssumman blev {summa:ek:2026} korn, mot {summa:ek:2025} år 2025.",
      ] },
      { rubrik: "Mätningarna i Östersund", id: "matningarna", stycken: [
        "Proverna från Östersund analyseras vid Pollenlaboratoriet vid Göteborgs universitet, långt från de andra orterna i Norrland, som analyseras i Umeå eller Stockholm. Fällan startar i mars, den {mp.forsta:2026} år 2026. Mögelsvampen Alternaria har mätts alla tre åren men aldrig nått gränsen för höga halter; som mest {sp.topp:alternaria} sporer den {sp.toppd:alternaria}.",
        "Den första prognosen för Östersund gällde redan från {p.forsta:2024} år 2024. Under 2026 visade prognoserna höga halter av björk {p.hd:bjork:2026} dagar.",
      ] },
    ],
  },

  visby: {
    rubrik: "Pollen i Visby: Gotlands tidiga vår och stora tallår",
    delar: [
      { stycken: [
        "På Gotland kommer alen tidigt. År 2024 räknas alsäsongen från den {start:al:2024}, och redan dagen därpå uppmättes {toppv:al:2024} korn per kubikmeter. Hasseln nådde {toppv:hassel:2024} korn den {topp:hassel:2024}, ett av de högsta hasselvärdena i mätnätet. År 2026 var alens topp {toppv:al:2026} korn den {topp:al:2026}.",
      ] },
      { rubrik: "Tallen ökar", id: "tallen", stycken: [
        "Tallen har gett mer pollen för varje år i Visby: säsongssumman var {summa:tall:2024} korn 2024, {summa:tall:2025} korn 2025 och {summa:tall:2026} korn 2026. Antalet dagar med höga halter steg från {hoga:tall:2024} till {hoga:tall:2026}.",
      ] },
      { rubrik: "Björk och gräs", id: "bjork-och-gras", stycken: [
        "Den högsta björkdagen i Visby var den {topp:bjork:2025} 2025, med {toppv:bjork:2025} korn. Prognoserna visade höga halter av björk {p.hd:bjork:2024} dagar 2024 men inte en enda dag 2026, då fällan också bara mätte {hoga:bjork:2026} dagar med höga halter.",
        "Gräset gav {hoga:gras:2024} dagar med höga halter 2024, då säsongen började redan den {start:gras:2024}. De två följande åren blev det {hoga:gras:2025} dagar vardera. Almen nådde {toppv:alm:2025} korn den {topp:alm:2025} 2025, strax under gränsen för höga halter.",
      ] },
      { rubrik: "Mätningarna på Gotland", id: "matningarna", stycken: [
        "Fällan i Visby startade redan den {mp.forsta:2024} år 2024. Alternaria mättes 2026 och kom som närmast gränsen för höga halter den {sp.toppd:alternaria}, med {sp.topp:alternaria} sporer; gränsen är 100.",
      ] },
    ],
  },

  storuman: {
    rubrik: "Pollen i Storuman: tallens rike",
    delar: [
      { stycken: [
        "I vårt underlag finns mätningar från Storuman 2025 och 2026. Båda åren var tallen det pollenslag som gav flest dagar med höga halter: {hoga:tall:2025} dagar 2025 och {hoga:tall:2026} dagar 2026. Toppen var {toppv:tall:2025} korn per kubikmeter den {topp:tall:2025} och {toppv:tall:2026} korn den {topp:tall:2026}. Tallsäsongen ligger i juni, senare än på nästan alla andra orter.",
        "Björken gav {hoga:bjork:2025} dagar med höga halter 2025, och säsongen räckte till den {slut:bjork:2025}. År 2026 var toppen {toppv:bjork:2026} korn den {topp:bjork:2026}.",
      ] },
      { rubrik: "Gräset 2025 och 2026", id: "graset", stycken: [
        "Gräset gav höga halter {hoga:gras:2025} dagar 2025, med en topp på {toppv:gras:2025} korn den {topp:gras:2025}. Året efter nådde gräset aldrig gränsen för höga halter. Granen gav {hoga:gran:2026} dagar med höga halter 2026, med {toppv:gran:2026} korn som högst den {topp:gran:2026}.",
        "Sälg och viden gav mer pollen 2026 än året före, {summa:salg-och-viden:2026} korn mot {summa:salg-och-viden:2025}, men nådde aldrig höga halter. Alen var svag båda åren; den högsta alhalten var {toppv:al:2026} korn den {topp:al:2026}. Säsongen 2025 räknas inte för alen i Storuman, eftersom mätningarna började först den {mp.forsta:2025}, när alen redan kunde ha börjat blomma.",
      ] },
      { rubrik: "Prognoser och mätning", id: "matningarna", stycken: [
        "Prognoserna visade höga halter av gräs {p.hd:gras:2025} dagar 2025. Fällan mätte från den {mp.forsta:2026} till den {mp.sista:2026} år 2026.",
      ] },
    ],
  },
  goteborg: {
    rubrik: "Pollen i Göteborg: mer ek än björk",
    delar: [
      { stycken: [
        "Göteborg är en av två mätorter, med Bräkne-Hoby, där eken ger fler jobbiga dagar än björken, räknat i snitt per år 2024–2026. Under 2025 gav eken {hoga:ek:2025} dagar med höga halter och en säsongssumma på {summa:ek:2025} korn, medan björken gav {hoga:bjork:2025}. Prognoserna visade höga halter av ek {p.hd:ek:2025} dagar 2025, med start den {p.fh:ek:2025}.",
        "Björken varierar desto mer. År 2024 nådde den {toppv:bjork:2024} korn per kubikmeter den {topp:bjork:2024}, och säsongen gav {summa:bjork:2024} korn. År 2026 blev toppen bara {toppv:bjork:2026} korn och säsongssumman {summa:bjork:2026}, och det blev {hoga:bjork:2026} dagar med höga halter.",
      ] },
      { rubrik: "Alen 2026 och gräset", id: "al-och-gras", stycken: [
        "Den {p.fh:al:2026} visade prognosen för Göteborg höga halter av al, den första sådana prognosdagen för någon ort det året. Alen gav sedan höga halter {p.hd:al:2026} prognosdagar. Fällan mätte höga halter av al {hoga:al:2026} dag 2026; toppen var {toppv:al:2026} korn den {topp:al:2026}. Året innan nådde alen {toppv:al:2025} korn den {topp:al:2025}.",
        "Gräset ger flest jobbiga dagar: {hoga:gras:2024}, {hoga:gras:2025} och {hoga:gras:2026} dagar med höga halter de tre åren. Den högsta gräsdagen var den {maxd:gras}, med {max:gras} korn.",
      ] },
      { rubrik: "Mögel och mätningarna", id: "mogel-och-matningar", stycken: [
        "Mögelsvampen Alternaria passerade gränsen för höga halter {sp.over:alternaria:2026} dagar 2026, mot {sp.over:alternaria:2025} dagar 2025, och toppen var {sp.topp:alternaria} sporer den {sp.toppd:alternaria}.",
        "Pollen har mätts i Göteborg sedan 1975 enligt Naturhistoriska riksmuseet, och proverna analyseras vid Pollenlaboratoriet vid Göteborgs universitet. Fällan har mätt från årets första dagar och åtminstone till slutet av oktober: {m.matdagar:2025} mätdagar 2025. År 2024 kom mätningarna i gång först den {mp.forsta:2024}.",
      ] },
    ],
  },

  stockholm: {
    rubrik: "Pollen i Stockholm: mätt sedan 1973",
    delar: [
      { stycken: [
        "Stockholm har den längsta mätserien i mätnätet: pollen har mätts här sedan 1973, enligt Naturhistoriska riksmuseet, och proverna analyseras på museets Palynologiska laboratorium. Fällan mäter från årets första dag och åtminstone till slutet av oktober, {m.matdagar:2025} mätdagar 2025.",
        "Björken gav sin högsta topp den {maxd:bjork}: {max:bjork} korn per kubikmeter. Säsongen 2024 gav {summa:bjork:2024} korn och {hoga:bjork:2024} dagar med höga halter. År 2026 var ett svagt björkår, med {summa:bjork:2026} korn och {hoga:bjork:2026} dagar med höga halter.",
      ] },
      { rubrik: "Alen i prognos och mätning", id: "alen", stycken: [
        "Ingen ort fick fler prognosdagar med höga halter av al än Stockholm 2025 och 2026: {p.hd:al:2025} respektive {p.hd:al:2026} dagar. Fällan visar en annan bild av 2026. Alen nådde som högst {toppv:al:2026} korn den {topp:al:2026} och gav ingen dag med höga halter, medan 2024 och 2025 gav {hoga:al:2024} sådana dagar vardera.",
        "Stockholm är också en av bara två orter, med Gävle, där prognoserna har visat höga halter av alm: {p.hd:alm:2025} dagar 2025, från den {p.fh:alm:2025}. Den uppmätta almtoppen var {max:alm} korn, under gränsen för höga halter.",
      ] },
      { rubrik: "Gräs, tall och ek", id: "gras-tall-ek", stycken: [
        "Under 2024 fick Stockholm {p.hd:gras:2024} prognosdagar med höga halter av gräs, flest av alla orter det året. Fällan mätte {hoga:gras:2024} dagar med höga halter av gräs både 2024 och 2025 och {hoga:gras:2026} dagar 2026.",
        "Tallen gav {toppv:tall:2026} korn den {topp:tall:2026}, och säsongssumman 2026 blev {summa:tall:2026} korn. Eken hade sitt största år 2024, med {summa:ek:2024} korn och en topp på {toppv:ek:2024} korn den {topp:ek:2024}.",
      ] },
    ],
  },

  malmo: {
    rubrik: "Pollen i Malmö: gräs och al i södra Skåne",
    delar: [
      { stycken: [
        "Alen är den som ger de högsta värdena i Malmö. Den {topp:al:2026} uppmättes {toppv:al:2026} korn per kubikmeter, och alsäsongen 2026 gav {summa:al:2026} korn och {hoga:al:2026} dagar med höga halter. Prognoserna visade höga halter av al {p.hd:al:2026} dagar samma vår.",
        "Björken når däremot inte så högt här. Den högsta björkdagen var den {maxd:bjork}, med {max:bjork} korn, och björken gav {hoga:bjork:2025} dagar med höga halter 2025 och {hoga:bjork:2026} dagar 2026.",
      ] },
      { rubrik: "Pollen i Skåne: Malmö jämfört med Hässleholm och Kristianstad", id: "skane", stycken: [
        "Mätorterna i Skåne visar ganska olika år. Sommaren 2026 gav gräset {hoga:gras:2026} dagar med höga halter i Malmö, {hoga:gras:2026@kristianstad} i <a href=\"/kristianstad/\">Kristianstad</a> och {hoga:gras:2026@hassleholm} i <a href=\"/hassleholm/\">Hässleholm</a>. Prognosen för Malmö visade höga halter av gräs {p.hd:gras:2026} dagar 2026, flest av alla orter det året.",
        "Björken är svagare i Malmö än längre norrut i Skåne. Den högsta björkdagen i Hässleholm var {max:bjork@hassleholm} korn och i Kristianstad {max:bjork@kristianstad}, mot {max:bjork} i Malmö. Alen når däremot höga värden i alla tre: {max:al@kristianstad} korn i Kristianstad som mest.",
      ] },
      { rubrik: "Mätningarna i Malmö", id: "matningarna", stycken: [
        "Våren 2024 saknas nästan helt i Malmö: fällan hade inga mätdagar i april och bara tre i maj det året. Därför räknas 2024 inte för de flesta trädslagen här, bland dem al, björk och ek. År 2025 kom mätningarna i gång den {mp.forsta:2025}, och 2026 gav boken {summa:bok:2026} korn, med {hoga:bok:2026} dagar med höga halter.",
      ] },
    ],
  },
};

// Stycken som handlar om prognoserna (ort: ["del.stycke"]). De visas under "När kommer pollenprognosen för X?" (OrtPrognos)
// direkt efter svarsmeningen, i stället för i ortens text ovanför, så att prognossiffrorna inte står två gånger i rad.
export const PROGNOS_STYCKEN = {
  ljusdal: ["3.0"], sundsvall: ["2.0", "2.1"], borlange: ["4.0"], gavle: ["2.0"], umea: ["2.1"], kristianstad: ["3.0"],
  vastervik: ["3.0"], forshaga: ["3.0"], eskilstuna: ["0.1"], norrkoping: ["3.0"], nassjo: ["2.1"],
  kiruna: ["2.0", "2.1"], pitea: ["2.0"], ostersund: ["2.1"], storuman: ["2.0"],
};

// Jämförelseord i texterna ("dubbelt", "tre gånger", "lika många", "för varje år") kontrolleras mot datan vid bygget
// (lib/orttext.js, kontrollera). Stämmer ett påstående inte längre stoppas bygget.
export const KONTROLLER = {
  ljusdal: ["{summa:bjork:2024} >= 2.6 * {summa:bjork:2025} && {summa:bjork:2024} < 3 * {summa:bjork:2025}", "{hoga:bjork:2026} == {hoga:bjork:2024}", "{toppv:al:2026} < 100"],
  borlange: ["{hoga:gras:2026} > 2 * {hoga:gras:2024} && {hoga:gras:2026} > 2 * {hoga:gras:2025}"],
  umea: ["{summa:bjork:2024} >= 1.9 * {summa:bjork:2025}"],
  kristianstad: ["{summa:gras:2026} > 2 * {summa:gras:2025}"],
  forshaga: ["{hoga:gras:2024} < {hoga:gras:2025} && {hoga:gras:2025} < {hoga:gras:2026}", "{summa:tall:2026} >= 1.7 * {summa:tall:2024} && {summa:tall:2026} < 2 * {summa:tall:2024}"],
  norrkoping: ["{summa:ek:2024} < 100"],
  skovde: ["{hoga:bjork:2024} > {hoga:bjork:2025} && {hoga:bjork:2025} > {hoga:bjork:2026}", "{p.hd:bjork:2026} == 0"],
  nassjo: ["{hoga:gras:2024} - {hoga:gras:2025} <= 2 && {hoga:gras:2025} - {hoga:gras:2024} <= 2 && {hoga:gras:2026} - {hoga:gras:2025} <= 2 && {hoga:gras:2025} - {hoga:gras:2026} <= 2"],
  "brakne-hoby": ["{summa:al:2026} >= 2.8 * {summa:al:2024} && {summa:al:2026} < 3.3 * {summa:al:2024}"],
  hassleholm: ["{hoga:ek:2024} < {hoga:ek:2025} && {hoga:ek:2025} < {hoga:ek:2026}", "{summa:tall:2026} > {summa:tall:2024} && {summa:tall:2026} > {summa:tall:2025}"],
  pitea: ["{hoga:tall:2024} == {hoga:tall:2025} && {hoga:tall:2025} == {hoga:tall:2026}", "{hoga:tall:2024} > {hoga:bjork:2024} && {hoga:tall:2025} > {hoga:bjork:2025} && {hoga:tall:2026} == {hoga:bjork:2026}",
    "{hoga:bjork:2026} > {hoga:bjork:2024} && {hoga:bjork:2026} > {hoga:bjork:2025}", "{summa:al:2025} >= 1.9 * {summa:al:2024} && {summa:al:2025} >= 1.9 * {summa:al:2026}"],
  ostersund: ["{hoga:bjork:2026} > 2 * {hoga:bjork:2025}"],
  visby: ["{summa:tall:2024} < {summa:tall:2025} && {summa:tall:2025} < {summa:tall:2026}", "{p.hd:bjork:2026} == 0"],
  storuman: ["{hoga:tall:2025} > {hoga:bjork:2025} && {hoga:tall:2026} > {hoga:bjork:2026}"],
  goteborg: ["{hoga:ek:2025} > {hoga:bjork:2025}"],
  stockholm: ["{hoga:al:2024} == {hoga:al:2025} && {hoga:al:2026} == 0", "{hoga:gras:2024} == {hoga:gras:2025}", "{max:alm} < 100"],
  malmo: ["{max:al} > {max:bjork}", "{max:bjork} < {max:bjork@kristianstad} && {max:bjork} < {max:bjork@hassleholm}", "{max:al@hassleholm} > 100 && {max:al@kristianstad} > 100",
    "{p.hd:gras:2026} > {p.hd:gras:2026@hassleholm} && {p.hd:gras:2026} > {p.hd:gras:2026@kristianstad}"],
};

// Svaret under "När kommer pollenprognosen för X?" (OrtPrognos), skrivet för varje ort ur prognosarkivet (granskning omg 2).
export const PROGNOS_SVAR = {
  ljusdal: "Prognoserna för Ljusdal har börjat allt tidigare: {p.forsta:2024} år 2024, {p.forsta:2025} år 2025 och redan {p.forsta:2026} år 2026.",
  sundsvall: "Sundsvall fick sin första prognos {p.forsta:2026} år 2026, samma dag som Umeå och några dagar efter orterna i södra Sverige.",
  borlange: "I Borlänge började prognoserna {p.forsta:2026} år 2026, två dagar efter de första i landet, och {p.forsta:2025} året innan.",
  gavle: "Gävles första prognos 2026 gällde från {p.forsta:2026}. Året innan dröjde den till {p.forsta:2025}, två veckor efter Stockholms.",
  umea: "År 2025 fick Umeå sin första prognos {p.forsta:2025}, tidigast av orterna i Norrland, och 2026 kom den {p.forsta:2026}.",
  kristianstad: "Kristianstad hör till orterna som får de allra första prognoserna: {p.forsta:2024} år 2024, {p.forsta:2025} år 2025 och {p.forsta:2026} år 2026.",
  vastervik: "De två senaste åren har Västervik fått sin första prognos samtidigt som Skåne, {p.forsta:2025} år 2025 och {p.forsta:2026} år 2026.",
  forshaga: "Forshaga fick sin första prognos {p.forsta:2026} år 2026, en dag efter de första orterna, och {p.forsta:2025} året innan.",
  eskilstuna: "För Eskilstuna började prognoserna {p.forsta:2026} år 2026 och {p.forsta:2025} år 2025, samma dagar som för Stockholm.",
  norrkoping: "Norrköpings första prognos 2026 gällde från {p.forsta:2026}, samtidigt som de första i landet.",
  skovde: "Skövde fick den första prognosen {p.forsta:2026} år 2026, en dag efter orterna i Skåne. År 2025 kom den {p.forsta:2025}, samma dag som där.",
  jonkoping: "I Jönköping kom den första prognosen {p.forsta:2026} år 2026, samma dag som i Malmö och Stockholm. År 2025 kom den {p.forsta:2025}, två veckor före grannorten Nässjö.",
  nassjo: "Nässjö fick sin första prognos 2026 den {p.forsta:2026}, samma dag som Jönköping, men 2025 dröjde den till {p.forsta:2025}.",
  "brakne-hoby": "Bräkne-Hoby får prognoser från säsongens första dag: {p.forsta:2026} år 2026 och {p.forsta:2025} år 2025.",
  hassleholm: "För Hässleholm gällde den första prognosen 2026 från {p.forsta:2026} och året innan från {p.forsta:2025}, samma dagar som för Kristianstad 29 kilometer bort.",
  kiruna: "Kiruna får sina prognoser sist i landet: {p.forsta:2026} år 2026, samma dag som Östersund, och {p.forsta:2025} år 2025.",
  pitea: "Piteås första prognos 2026 gällde från {p.forsta:2026}, samma dag som Storumans. År 2025 kom den {p.forsta:2025}.",
  ostersund: "Östersund fick sin första prognos 2026 först {p.forsta:2026}, samtidigt som Kiruna och sist av orterna.",
  visby: "På Gotland kom den första prognosen 2026 den {p.forsta:2026}, samma dag som i Skåne.",
  storuman: "Prognoserna för Storuman 2026 började {p.forsta:2026}, nästan en månad tidigare än 2025 ({p.forsta:2025}).",
  goteborg: "I prognosarkivet saknas Göteborg 2024. År 2025 kom den första prognosen {p.forsta:2025} och 2026 redan {p.forsta:2026}.",
  stockholm: "Stockholm får sin första prognos samma dag som Skåne: {p.forsta:2025} år 2025 och {p.forsta:2026} år 2026.",
  malmo: "Malmö fick sin första prognos 2026 den {p.forsta:2026}, och den sista gällde till {p.slut:2026}.",
};

