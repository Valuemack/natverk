// Egna texter för pollenslagen utan lång guide (bok, alm, ek, gran, sälg och viden), skrivna 2026-12-11.
// Varje text bygger på vad som sticker ut för just slaget i mätningarna 2024–2026 och i prognosarkivet
// (src/data/prognosarkiv.json). Alla siffror och datum är tokens med @ort som slås upp i datan (lib/orttext.js),
// så att texten alltid stämmer med tabellerna. Inga meningar delas mellan slagen.
// "Höga halter" = dygnsvärde över NRM:s gräns för måttliga halter; prognosdag med höga halter = nivå 5 eller högre av 7.

export const TYPTEXTER = {
  bok: {
    id: "bokaret-2026",
    rubrik: "Bokåret 2026: tio gånger mer pollen i söder",
    kalla: "säsongssummor 2024–2026 per mätort.",
    delar: [
      { stycken: [
        "Boken är ett av de slag som skiljer mest mellan åren. Under 2025 fångade fällan i <a href=\"/hassleholm/\">Hässleholm</a> bara {summa:bok:2025@hassleholm} bokpollen under hela säsongen. År 2026 blev summan {summa:bok:2026@hassleholm}, och den {maxd:bok@hassleholm} uppmättes {max:bok@hassleholm} korn per kubikmeter, det högsta bokvärdet i mätnätet 2024–2026.",
        "Samma vår gav boken mycket pollen på alla orter i söder. I <a href=\"/kristianstad/\">Kristianstad</a> gick säsongssumman från {summa:bok:2025@kristianstad} korn 2025 till {summa:bok:2026@kristianstad} korn 2026, i <a href=\"/brakne-hoby/\">Bräkne-Hoby</a> från {summa:bok:2025@brakne-hoby} till {summa:bok:2026@brakne-hoby} och i <a href=\"/goteborg/\">Göteborg</a> från {summa:bok:2025@goteborg} till {summa:bok:2026@goteborg}. <a href=\"/malmo/\">Malmö</a> fick {summa:bok:2026@malmo} korn 2026, mot {summa:bok:2025@malmo} året före.",
      ] },
      { rubrik: "Var boken syns", id: "var-boken-syns", stycken: [
        "Nästan allt bokpollen i mätningarna fångas i Skåne, Blekinge och Västsverige. På orter som Borlänge och Eskilstuna blir säsongssumman bara några enstaka korn per år. Västervik och Norrköping ligger mitt emellan: Västervik fick {summa:bok:2025@vastervik} korn 2025 och Norrköping {summa:bok:2026@norrkoping} korn 2026.",
        "Boken blommar i början av maj, samtidigt som björken är på väg att klinga av och eken ännu inte har börjat. Toppen i Kristianstad 2026 kom den {topp:bok:2026@kristianstad}. Ingen av prognoserna 2024–2026 har visat höga halter av bok på någon ort, så den som reagerar på bokpollen får hålla koll på de uppmätta halterna.",
      ] },
    ],
  },

  alm: {
    id: "almen-i-gavle",
    rubrik: "Almen i Gävle: höga halter långt norrut",
    kalla: "dygnsvärden och prognosdagar med höga halter av alm 2024–2026.",
    delar: [
      { stycken: [
        "Det högsta almvärdet i hela mätnätet kommer inte från Skåne, utan från <a href=\"/gavle/\">Gävle</a>. Den {maxd:alm@gavle} uppmättes {max:alm@gavle} korn almpollen per kubikmeter där, och säsongen 2025 gav {summa:alm:2025@gavle} korn, mer än någon annan ort något av åren. Almarna i Gävles parker och alléer ger alltså mer pollen än den vilda almen längre söderut.",
        "Prognoserna speglar detta. Gävle fick prognoser med höga halter av alm {p.hd:alm:2024@gavle} dagar 2024 och {p.hd:alm:2025@gavle} dagar 2025, och 2025 började de den {p.fh:alm:2025@gavle}. Utöver Gävle har bara <a href=\"/stockholm/\">Stockholm</a> fått sådana prognoser: {p.hd:alm:2025@stockholm} dagar 2025.",
      ] },
      { rubrik: "Övriga orter med mycket alm", id: "ovriga-orter", stycken: [
        "Två andra orter har nått höga halter av alm. <a href=\"/skovde/\">Skövde</a> fick {max:alm@skovde} korn den {maxd:alm@skovde} och en säsongssumma på {summa:alm:2024@skovde} korn det året. <a href=\"/goteborg/\">Göteborg</a> nådde {max:alm@goteborg} korn den {maxd:alm@goteborg}. I <a href=\"/nassjo/\">Nässjö</a> var toppen {max:alm@nassjo} korn den {maxd:alm@nassjo}, strax under gränsen.",
        "I <a href=\"/vastervik/\">Västervik</a> är almsäsongen tidig och jämn: {summa:alm:2024@vastervik} korn 2024 och {summa:alm:2025@vastervik} korn 2025. På orterna i inlandet av Norrland, som Östersund och Ljusdal, fångas bara några enstaka almpollen per år.",
      ] },
    ],
  },

  ek: {
    id: "eken-i-prognoserna",
    rubrik: "Eken i prognoserna och i mätningarna",
    kalla: "säsongssummor 2024–2026 och prognosdagar med höga halter av ek.",
    delar: [
      { stycken: [
        "Ek är ett av få slag utöver björk och gräs som ofta ger prognoser med höga halter. <a href=\"/brakne-hoby/\">Bräkne-Hoby</a> fick sådana prognoser {p.hd:ek:2026@brakne-hoby} dagar 2026, med start den {p.fh:ek:2026@brakne-hoby}. <a href=\"/vastervik/\">Västervik</a> fick {p.hd:ek:2024@vastervik} prognosdagar med höga halter av ek 2024 och <a href=\"/goteborg/\">Göteborg</a> {p.hd:ek:2025@goteborg} dagar 2025.",
        "Uppmätt är Bräkne-Hoby den ort som får mest ekpollen. Säsongssumman var {summa:ek:2024@brakne-hoby} korn 2024, {summa:ek:2025@brakne-hoby} korn 2025 och {summa:ek:2026@brakne-hoby} korn 2026, och den {maxd:ek@brakne-hoby} uppmättes {max:ek@brakne-hoby} korn. Stockholm hade sitt största ekår 2024, med {summa:ek:2024@stockholm} korn.",
      ] },
      { rubrik: "Eken norrut", id: "eken-norrut", stycken: [
        "På de nordligaste mätorterna är ekpollen ovanligt, men det förekommer. I <a href=\"/umea/\">Umeå</a> gav eken {summa:ek:2025@umea} korn under 2025, och i <a href=\"/ostersund/\">Östersund</a> blev summan {summa:ek:2026@ostersund} korn 2026, mot {summa:ek:2024@ostersund} år 2024.",
      ] },
    ],
  },

  gran: {
    id: "granaret-2024",
    rubrik: "Granåret 2024 och de magra åren efter",
    kalla: "säsongssummor och dygnsvärden för gran 2024–2026.",
    delar: [
      { stycken: [
        "Granen blommar rikligt vissa år och nästan inte alls andra. Vårt underlag visar det tydligt: i <a href=\"/nassjo/\">Nässjö</a> fångades {summa:gran:2024@nassjo} granpollen under 2024 men bara {summa:gran:2025@nassjo} under 2025. I <a href=\"/skovde/\">Skövde</a> var summorna {summa:gran:2024@skovde} och {summa:gran:2025@skovde}. Det högsta dygnsvärdet, {max:gran@nassjo} korn, uppmättes i Nässjö den {maxd:gran@nassjo}.",
        "År 2026 var det i stället norra Sverige som fick mest granpollen: {summa:gran:2026@umea} korn i <a href=\"/umea/\">Umeå</a> och {summa:gran:2026@storuman} i <a href=\"/storuman/\">Storuman</a>, där granen gav höga halter {hoga:gran:2026@storuman} dagar. Ingen prognos 2024–2026 har visat höga halter av gran.",
      ] },
    ],
  },

  "salg-och-viden": {
    id: "salg-i-jonkoping",
    rubrik: "Sälg och viden: mest i Jönköping",
    kalla: "säsongssummor och prognosdagar med höga halter av sälg och viden 2024–2026.",
    delar: [
      { stycken: [
        "<a href=\"/jonkoping/\">Jönköping</a> fångar mer pollen från sälg och viden än någon annan mätort, varje år 2024–2026. Säsongssumman var {summa:salg-och-viden:2024@jonkoping} korn 2024 och {summa:salg-och-viden:2026@jonkoping} korn 2026, och den {maxd:salg-och-viden@jonkoping} uppmättes {max:salg-och-viden@jonkoping} korn. Jönköping är också den enda ort som har fått prognoser med höga halter av sälg och viden: {p.hd:salg-och-viden:2024@jonkoping} dagar 2024 och {p.hd:salg-och-viden:2026@jonkoping} dagar 2026.",
        "I Västerbotten ger sälg och viden mycket pollen. I <a href=\"/storuman/\">Storuman</a> blev summan {summa:salg-och-viden:2026@storuman} korn 2026, och <a href=\"/umea/\">Umeå</a> fick {summa:salg-och-viden:2024@umea} korn 2024.",
      ] },
    ],
  },
};
