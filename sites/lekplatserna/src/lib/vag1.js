// SEO-test våg 1 (SEO-plan avsnitt 10, godkänd 2026-12-02). Testsidorna får ny titel, svaret först och
// avsnitt med fakta från kommunernas egna webbplatser. Varje stycke har sina källor (id i KALLOR).
// Allt är läst på källan 2026-12-02 och skrivet med egna ord. Saknas en uppgift står den inte här.
// Kontrollsidorna (seo-test.json) ändras inte här.

export const HAMTAD = "2026-12-02";

export const KALLOR = {
  // Vallentuna
  vallentuna_abyholm: ["Vallentuna kommun – Åbyholm", "https://www.vallentuna.se/bygga-bo-och-miljo/byggprojekt-och-storre-utvecklingsomraden/centrala-vallentuna/abyholm/"],
  vallentuna_haga: ["Vallentuna kommun – Haga naturlekplats", "https://www.vallentuna.se/uppleva-och-gora/lekplatser-och-parker/haga-naturlekplats"],
  vallentuna_snapptuna: ["Vallentuna kommun – Aktivitetspark Snapptuna", "https://www.vallentuna.se/uppleva-och-gora/idrott-motion-och-anlaggningar/aktivitetspark-snapptuna"],
  vallentuna_fel: ["Vallentuna kommun – Felanmälan gator och parker", "https://www.vallentuna.se/trafik-och-gator/gator-och-parker/felanmalan-gator-och-parker"],
  // Nacka
  nacka_lek: ["Nacka kommun – Lekplatser", "https://www.nacka.se/uppleva--gora/friluftsliv-motion/lekplatser/"],
  nacka_skotsel: ["Nacka kommun – Parkskötsel", "https://www.nacka.se/boende-miljo/natur-och-parker/skotsel-av-park-och-naturmark/parkskotsel/"],
  nacka_nya: ["Nacka kommun – Nya lekplatser i Nacka (2024)", "https://www.nacka.se/stadsutveckling-trafik/nyheter-om-stadsutveckling-och-trafik/2024/09/nya-lekplatser-i-nacka/"],
  nacka_boo: ["Nacka kommun – Lekplatser i Boo", "https://www.nacka.se/uppleva--gora/friluftsliv-motion/lekplatser/lekplatser-i-boo/"],
  nacka_sickla: ["Nacka kommun – Lekplatser på Sicklaön", "https://www.nacka.se/uppleva--gora/friluftsliv-motion/lekplatser/lekplatser-pa-sicklaon/"],
  nacka_fisksatra: ["Nacka kommun – Lekplatser i Fisksätra och Saltsjöbaden", "https://www.nacka.se/uppleva--gora/friluftsliv-motion/lekplatser/lekplatser-i-fisksatra-saltsjobaden/"],
  nacka_alta: ["Nacka kommun – Lekplatser i Älta", "https://www.nacka.se/uppleva--gora/friluftsliv-motion/lekplatser/lekplatser-i-alta/"],
  // Stockholm
  sthlm_ralambshov: ["Stockholms stad – Rålambshovsparkens parklek", "https://parker.stockholm/hitta-lekplatser-parklekar-plaskdammar/parklek/ralambshovsparkens-parklek"],
  sthlm_plaskdamm: ["Stockholms stad – Rålambshovsparkens plaskdamm", "https://parker.stockholm/hitta-lekplatser-parklekar-plaskdammar/plaskdamm/ralambshovsparkens-plaskdamm"],
  sthlm_peters: ["Stockholms stad – Peters park", "https://parker.stockholm/hitta-lekplatser-parklekar-plaskdammar/lekplats/peters-park"],
  sthlm_trekant: ["Stockholms stad – Trekantsparken", "https://parker.stockholm/parker/trekantsparken/"],
  sthlm_parklek90: ["Stockholms stad – Utställningar hyllar Stockholms parklekar (pressmeddelande 27 augusti 2026)", "https://via.tt.se/pressmeddelande/4517650/utstallningar-pa-sergels-torg-och-i-stockholmsrummet-hyllar-stockholms-parklekar"],
  sthlm_hitta: ["Stockholms stad – Hitta lekplatser, parklekar och plaskdammar", "https://parker.stockholm/hitta-lekplatser-parklekar-plaskdammar/"],
  // Göteborg
  gbg_skotsel: ["Göteborgs Stad – Skötsel och renhållning av lekplatser", "https://goteborg.se/wps/portal/start/uppleva-och-gora/parker-och-lekplatser/lekplatser/skotsel-och-renhallning-av-lekplatser"],
  gbg_hitta: ["Göteborgs Stad – Hitta lekplatser", "https://goteborg.se/wps/portal/start/uppleva-och-gora/parker-och-lekplatser/lekplatser/hitta-lekplatser"],
  gbg_utflykt: ["Göteborgs Stad – Utflyktslekplatser", "https://goteborg.se/wps/portal/start/uppleva-och-gora/parker-och-lekplatser/lekplatser/utflyktslekplatser"],
  gbg_galaxen: ["Göteborgs Stad – Galaxens utflyktslekplats", "https://goteborg.se/wps/portal/start/goteborg-vaxer/hitta-projekt/stadsomrade-nordost/bergsjon/galaxens-utflyktslekplats"],
  gbg_lek: ["Göteborgs Stad – Lekplatser", "https://goteborg.se/lekplatser"],
  // Partille, Varberg, Halmstad, Borås, Lerum, Härryda
  partille_lek: ["Partille kommun – Lekplatser", "https://www.partille.se/uppleva--gora/idrott--friluftsliv/lekplatser/"],
  partille_stadsparken: ["Partille kommun – Stadsparken", "https://www.partille.se/uppleva--gora/motesplatser--lokaler/stadsparken/"],
  varberg_lek: ["Varbergs kommun – Lekplatser", "https://www.varberg.se/lekplatser"],
  halmstad_lek: ["Halmstads kommun – Lekplatser", "https://www.halmstad.se/upplevaochgora/idrottmotionochfriluftsliv/friluftslivochmotion/lekplatser.n560.html"],
  halmstad_plan: ["Halmstads kommun – Plan för lekplatser", "https://www.halmstad.se/upplevaochgora/idrottmotionochfriluftsliv/friluftslivochmotion/planforlekplatser.11572.html"],
  boras_lek: ["Borås Stad – Lekplatser", "https://www.boras.se/upplevaochgora/lekplatserochaktivitetsplatser/lekplatser.4.3cc917c815870110c12a1fcb.html"],
  lerum_lek: ["Lerums kommun – Lekplatser", "https://lerum.se/kultur-och-fritid/ung-i-lerum/lekplatser"],
  lerum_namn: ["Lerums kommun – Lerums lekplatser ska namnges (2026)", "https://lerum.se/nyheter/nyhetsarkiv---lerum.se/2026-02-19-lerums-lekplatser-ska-namnges"],
  lerum_forslag: ["Lerums kommun – e-förslag om toaletter vid Spindelskogen", "https://sjalvservice.lerum.se/forslag/show/3797"],
  harryda_lek: ["Härryda kommun – Lekplatser", "https://www.harryda.se/lekplats"],
  harryda_wendelsberg: ["Härryda kommun – Wendelsbergs park- och friluftsområde", "https://www.harryda.se/byggaboochmiljo/natur/naturomradenochnaturreservat/wendelsbergparkochfriluftsomrade.4.c0a4fce181800179104d32.html"],
  // Örebro, Linköping, Umeå, Uppsala, Västerås
  orebro_lek: ["Örebro kommun – Lekplatser och lekmiljöer", "https://www.orebro.se/kultur--fritid/natur--parker/lekplatser--lekmiljoer.html"],
  orebro_hagen: ["Örebro kommun – Hagen temalek", "https://www.orebro.se/kultur--fritid/natur--parker/lekplatser--lekmiljoer/hagen-temalek.html"],
  orebro_ornsro: ["Örebro kommun – Örnsroparkens lekmiljöer", "https://www.orebro.se/kultur--fritid/natur--parker/lekplatser--lekmiljoer/ornsroparkens-lekmiljoer.html"],
  orebro_lundby: ["Örebro kommun – Lundbyparken", "https://orebro.se/kultur--fritid/natur--parker/parker/lundbyparken.html"],
  orebro_varbergaskogen: ["Örebro kommun – Varbergaskogens lekmiljöer", "https://www.orebro.se/kultur--fritid/natur--parker/lekplatser--lekmiljoer/varbergaskogens-lekmiljoer.html"],
  linkoping_lek: ["Linköpings kommun – Lekplatser", "https://www.linkoping.se/uppleva-och-gora/barn-och-unga/lekplatser"],
  linkoping_berga: ["Linköpings kommun – Berga stadsdelslekplats är klar (2025)", "https://www.linkoping.se/aktuellt/aktuellt/2025-10-30-berga-stadsdelslekplats-ar-klar---valkommen-att-leka-och-umgas"],
  umea_lek: ["Umeå kommun – Lekplatser", "https://www.umea.se/upplevaochgora/idrottmotionochfriluftsliv/friluftslivochmotion/lekplatser.4.27a2de8b172da059ace126.html"],
  umea_tomtebo: ["Umeå kommun – Tomtebo äventyrslekplats", "https://www.umea.se/upplevaochgora/idrottmotionochfriluftsliv/friluftslivochmotion/lekplatser/tomteboaventyrslekplats.4.127db83418e5499b1bc737c8.html"],
  umea_hedlunda: ["Umeå kommun – Hedlundadungens äventyrslekplats", "https://www.umea.se/upplevaochgora/idrottmotionochfriluftsliv/friluftslivochmotion/lekplatser/hedlundadungensaventyrslekplats.4.127db83418e5499b1bc7549e.html"],
  umea_data: ["Umeå kommun – öppna data, lekparker", "https://opendata.umea.se/explore/dataset/gop_lekparker/information/?flg=sv"],
  uppsala_lek: ["Uppsala kommun – Lekplatser, lekmiljöer och spontanidrott", "https://www.uppsala.se/kommun-och-politik/sa-arbetar-vi-med-olika-amnen/sa-arbetar-vi-med-grona-fragor/parker-och-lekplatser/lekplatser-lekmiljoer-och-spontanidrott/"],
  uppsala_parker: ["Uppsala kommun – Parker", "https://www.uppsala.se/kultur-idrott-fritid/plats/parker/"],
  uppsala_fel: ["Uppsala kommun – Lekplatser", "https://www.uppsala.se/kultur-idrott-fritid/plats/lekplatser/"],
  uppsala_vasalek: ["Uppsala kommun – Vasaparkens lekplats", "https://www.uppsala.se/vasaparkenslekplats"],
  uppsala_vasaparken: ["Uppsala kommun – Vasaparken", "https://www.uppsala.se/kultur-och-fritid/natur-parker-och-friluftsliv/parker-lekplatser-och-hundrastgardar/parker/vasaparken/"],
  uppsala_frode: ["Uppsala kommun – Frodeparken", "https://www.uppsala.se/kultur-idrott-fritid/plats/parker/frodeparken/"],
  uppsala_hammar: ["Uppsala kommun – Hammarparkens detaljplan", "https://bygg.uppsala.se/planerade-omraden/eriksberg/hammarparkens-detaljplan/"],
  uppsala_gottsunda: ["Uppsala kommun – Gottsundagipen naturlek", "https://www.uppsala.se/kultur-idrott-fritid/plats/lekplatser/gottsundagipen-naturlek"],
  uppsala_gottsunda_ny: ["Uppsala kommun – Ny naturlek öppnar i Gottsundagipen (2026)", "https://www.uppsala.se/kommun-och-politik/nyheter-och-pressmeddelanden/2026/ny-naturlek-oppnar-i-gottsundagipen/"],
  vasteras_lek: ["Västerås stad – Lekplatser", "https://www.vasteras.se/uppleva-och-gora/idrott-motion-och-friluftsliv/lekplatser.html"],
  vasteras_rudbeck: ["Västerås stad – Rudbecksparken", "https://www.vasteras.se/uppleva-och-gora/idrott-motion-och-friluftsliv/natur-och-parker/parker-och-gronomraden/parker-och-gronomraden/rudbecksparken.html"],
  // Skellefteå, Lund, Malmö, Kävlinge, Östersund
  skelleftea_en: ["Skellefteå kommun – Playgrounds", "https://skelleftea.se/en/invanare/startpage/see-and-do/outdoor-life/summer-in-skelleftea/playgrounds"],
  skelleftea_nyckelpigan: ["Skellefteå kommun – Nyckelpigan", "https://skelleftea.se/invanare/startsida/uppleva-och-gora/friluftsliv-och-natur/sommar-i-skelleftea/lekplatser/lekplatser/nyckelpigan"],
  skelleftea_spindel: ["Skellefteå kommun – Spindellekplatsen", "https://skelleftea.se/invanare/startsida/uppleva-och-gora/friluftsliv-och-natur/sommar-i-skelleftea/lekplatser/lekplatser/spindellekplatsen"],
  lund_lek: ["Lunds kommun – Lekplatser", "https://lund.se/uppleva-och-gora/natur-lekplatser-och-parker/lekplatser"],
  lund_stangby: ["Lunds kommun – Stångby", "https://lund.se/stadsutveckling-och-trafik/stadsutvecklingsomraden/stangby"],
  lund_byaparken: ["Lunds kommun – Byaparken", "https://lund.se/uppleva-och-gora/natur-lekplatser-och-parker/parker/byaparken"],
  lund_klimatleken: ["Lunds kommun – Klimatleken", "https://lund.se/uppleva-och-gora/natur-lekplatser-och-parker/lekplatser/klimatleken"],
  malmo_tema: ["Malmö stad – Temalekplatser", "https://malmo.se/Uppleva-och-gora/For-familjer-barn-och-unga/Temalekplatser.html"],
  malmo_utegym: ["Malmö stad – Utegym", "https://malmo.se/utegym"],
  malmo_odling: ["Malmö stad – Djupadals odlingsområde", "https://malmo.se/Uppleva-och-gora/Fritidsaktiviteter/Kolonier-och-odling/Odlingslotter/Djupadals-odlingsomrade.html"],
  kavlinge_lek: ["Kävlinge kommun – Lekplatser", "https://www.kavlinge.se/uppleva-och-gora/fritidsaktiviteter/lekplatser"],
  kavlinge_1977: ["Kävlinge kommun – Ur arkivet: kommunen köper Sjöbobadet 1977", "https://www.kavlinge.se/nyhetsarkiv/nyhetsarkiv-allmant/2024-01-31-ur-arkivet-kommunen-koper-sjobobadet-1977"],
  kavlinge_strand: ["Kävlinge kommun – Barsebäckstrand", "https://www.kavlinge.se/uppleva-och-gora/fritidsaktiviteter/badplatser-hamnar-batar-fiske/barsebackstrand"],
  ostersund_lek: ["Östersunds kommun – Lekplatser", "https://www.ostersund.se/uppleva-och-gora/idrott-fritid-och-friluftsliv/lekplatser.html"],
  ostersund_besok: ["Östersunds kommun – Besök en lekplats eller park", "https://www.ostersund.se/uppleva-och-gora/tips-pa-fritidsaktiviteter/besok-en-lekplats-eller-park.html"],
  // Andra kommuner (temasidan och länssidan för Stockholm)
  huddinge_visattra: ["Huddinge kommun – Visättra naturlekplats", "https://www.huddinge.se/fritid-natur-och-kultur/lekplatser-och-parker/lekplatser-i-kommunen/visattra-naturlekplats"],
  kungalv_kotten: ["Kungälvs kommun – Lekplats Kotten", "https://www.kungalv.se/kultur--fritid/utomhusaktiviteter/lekplatser/kotten/"],
  taby_skogsleken: ["Täby kommun – Skogsleken", "https://www.taby.se/uppleva-och-gora/natur-och-friluftsliv/lekplatser/skogsleken"],
  taby_vattentorn: ["Täby kommun – Vattentornsleken", "https://www.taby.se/uppleva-och-gora/natur-och-friluftsliv/lekplatser/vattentornsleken"],
  helsingborg_lek: ["Helsingborgs stad – Lekplatser", "https://helsingborg.se/uppleva-och-gora/friluftsliv-och-motion/lekplatser/"],
  vasby_verkstader: ["Upplands Väsby kommun – Barnens Wäsby Verkstäder", "https://www.upplandsvasby.se/trafik-och-resor/torg-och-allmanna-platser/lekplatser/barnens-wasby-verkstader.html"],
  vasby_tidsresan: ["Upplands Väsby kommun – Ny temalekplats sätter kurs mot Väsbys historia (2026)", "https://www.upplandsvasby.se/arkiv/nyheter/2026-02-11-ny-temalekplats-satter-kurs-mot-vasbys-historia"],
  kungsbacka_lek: ["Kungsbacka kommun – Lekplatser", "https://kungsbacka.se/uppleva-och-gora/motion-och-friluftsliv/friluftsliv-och-motion/lekplatser"],
  // Myndigheter
  boverket_krav: ["Boverket – Krav på lekplatser", "https://www.boverket.se/sv/PBL-kunskapsbanken/lov--byggande/tillsyn/exempel-pa-tillsynsomraden/lekplatser/krav-pa-lekplatser/"],
  boverket_tomt: ["Boverket – Lekplats på tomt", "https://www.boverket.se/sv/PBL-kunskapsbanken/regler-om-byggande/tomter/lekplats/"],
  boverket_tillsyn: ["Boverket – Tillsyn i praktiken", "https://www.boverket.se/sv/PBL-kunskapsbanken/lov--byggande/tillsyn/exempel-pa-tillsynsomraden/lekplatser/tillsyn-i-praktiken/"],
  boverket_psl: ["Boverket – Produktsäkerhetslagen och lekplatser", "https://www.boverket.se/sv/PBL-kunskapsbanken/lov--byggande/tillsyn/exempel-pa-tillsynsomraden/lekplatser/produktsakerhetslagen/"],
  boverket_lekotoper: ["Boverket – Lekotoper", "https://www.boverket.se/sv/samhallsplanering/stadsutveckling/halsa-forst/lek-och-rorelse/lekotoper/"],
  konsumentverket_lek: ["Konsumentverket – Lekplatser", "https://konsumentverket.se/for-foretag/produktsakerhet/produktsakerhetslagen/sakra-varor/lekplatser"],
};

// ---------------------------------------------------------------- kommunsidor (spår B)
// titel(n) ska rymmas på 60 tecken. ingress läggs efter sajtens egen svarsmening. avsnitt: { id, rubrik, stycken, lista }.
export const KOMMUN = {
  vallentuna: {
    titel: (n) => `Lekplats i Vallentuna – ${n} lekplatser, Åbyholm och Haga`,
    beskrivning: (n) => `Alla ${n} lekplatser i Vallentuna. ✓ Nya Åbyholmsparken (2025) ✓ Haga naturlekplats med linbana ✓ Snapptuna ✓ Närmaste lekplats och vägbeskrivning.`,
    ingress: "Nyast är Åbyholmsparken i centrala Vallentuna, som invigdes sommaren 2025. I skogen vid Sturevägen 37B ligger Haga naturlekplats med naturtema och linbana.",
    avsnitt: [
      { id: "abyholmsparken", rubrik: "Åbyholmsparken – nya lekplatsen i centrala Vallentuna", stycken: [
        ["Kommunen invigde lekplatsen i Åbyholmsparken sommaren 2025. Den är uppdelad i zoner, en för de minsta och en för större barn. De större får en klätterställning med rutschkana, en hinderbana med balansgång, karusell och studsmattor. De minsta har ett lekhus med egen liten rutschkana och en sandlåda, och det finns flera gungor.", ["vallentuna_abyholm"]],
        ["Tillgänglighet och framkomlighet var viktiga när parken planerades, skriver kommunen. Marken släpper igenom regnvatten, och underlaget skiftar mellan olika delar av lekplatsen. Här finns många bänkar i både sol och skugga, cykelställ och ängsytor för fjärilar och andra pollinerare. Dammen i naturområdet bredvid har staket.", ["vallentuna_abyholm"]],
      ] },
      { id: "haga-naturlekplats", rubrik: "Haga naturlekplats vid Sturevägen", stycken: [
        ["Haga naturlekplats ligger i skogen på Sturevägen 37B och har naturtema. Kommunen räknar upp sju sorters lek: gungor, balanslek, linbana, karusell, sandlåda, fjädergungor och lekhus. Kommunens sida nämner varken toalett, grillplats eller parkering.", ["vallentuna_haga"]],
      ] },
      { id: "snapptuna", rubrik: "Snapptuna – för barn som vuxit ur lekplatsen", stycken: [
        ["Aktivitetsparken Snapptuna på Banvägen 300 är öppen året runt. Den har ingen egen parkering. Kommunen hänvisar i stället till parkeringen vid Ormsta station eller vid Rosendalsskolans norra del.", ["vallentuna_snapptuna"]],
      ] },
      { id: "felanmalan", rubrik: "Trasigt redskap i Vallentuna?", stycken: [
        ["Fel i gator och parker anmäls i kommunens e-tjänst för felanmälan, som också finns som app i telefonen. Kontaktcenter svarar på 08-587 850 00.", ["vallentuna_fel", "vallentuna_haga"]],
      ] },
    ],
  },
  goteborg: {
    titel: () => "Lekplatser i Göteborg – Plikta, utflyktslekplatser och karta",
    beskrivning: (n) => `${n} lekplatser i Göteborg. ✓ Plikta med 25 meter lång rutschkana ✓ Positivparken öppen dygnet runt ✓ Felanmälan med lekplatsnummer ✓ Närmaste lekplats.`,
    ingress: "Göteborgs Stad sköter själv 290 av dem. Bland stadens utflyktslekplatser finns Plikta i Slottsskogen med en 25 meter lång rutschkana och Positivparken, som är öppen dygnet runt. Vår lista är längre än stadens eftersom den också har med lekplatser som andra än staden förvaltar.",
    avsnitt: [
      { id: "utflyktslekplatser", rubrik: "Utflyktslekplatserna som staden lyfter fram", lista: [
        ["Plikta, Slottsskogen", "Bemannad lekplats med bland annat en 25 meter lång rutschkana. Man kan låna lekredskap och grilla. Pliktaklubben har öppen fritidsverksamhet för barn mellan 9 och 14 år.", ["gbg_utflykt"]],
        ["Positivparken", "Öppen dygnet runt. Här finns grillplatser och en toalett som besökare får låna.", ["gbg_utflykt"]],
        ["Angeredsparken", "Cirkustema. Vattenleken ska vara igång 1 maj–30 september, men stadens lekplatslista meddelar att den är avstängd på grund av tekniska fel.", ["gbg_utflykt", "gbg_hitta"]],
        ["Hisingsparken", "En fruktträdgård med ett fyra meter högt äpple i trä att klättra i, och en bondgårdsdel med linbana.", ["gbg_utflykt"]],
        ["Jubileumsparken", "Öppnade i augusti 2022. Där står ett tjugotal lekskulpturer.", ["gbg_utflykt"]],
        ["Azaleadalens naturlek", "Formad som en skogsstig där barn i olika åldrar leker och lär sig om naturen.", ["gbg_hitta"]],
      ] },
      { id: "skotsel", rubrik: "Så sköts Göteborgs lekplatser", stycken: [
        ["Stadsmiljöförvaltningen ansvarar för 290 lekplatser. De städas minst en gång i veckan och säkerhetsbesiktigas varje år mot de europeiska standarderna SS-EN 1176 och 1177. Ett trasigt redskap ska lagas eller bytas ut inom tio arbetsdagar. Sedan 1 juli 2019 är det förbjudet att röka på lekplatserna.", ["gbg_skotsel"]],
        ["Många lekplatser i staden har ett lekplatsnummer. Skriv det i felanmälan, så hittar staden rätt plats direkt. Felanmälan görs under gator, torg och parker på stadens webbplats.", ["gbg_hitta", "gbg_lek"]],
      ] },
      { id: "galaxen", rubrik: "Lekplatsarbeten: Galaxen i Bergsjön blir utflyktslekplats", stycken: [
        ["Stadsdelslekplatsen Galaxen i Bergsjön ska byggas om till utflyktslekplats. Bygget är planerat att börja hösten 2027, och lekplatsen ska stå klar 2028.", ["gbg_galaxen"]],
      ] },
    ],
  },
  orebro: {
    titel: () => "Lekplatser i Örebro – temalekar, ombyggnader 2026 och karta",
    beskrivning: (n) => `${n} lekplatser i Örebro. ✓ Hagen temalek och Örnsroparken ✓ Nya anläggningar 2026: Brunnsparken, Rostaparkerna, Marieberg ✓ Felanmälan ✓ Närmaste lekplats.`,
    ingress: "Örebro kommun ansvarar för omkring 170 av dem. Under 2026 byggs lekplatserna i Brunnsparken, Rostaparkerna, Marieberg och Örnsköldsparken om, och Lundbyparken stod klar våren 2026.",
    avsnitt: [
      { id: "typer", rubrik: "Fyra sorters lekplatser i Örebro", stycken: [
        ["Kommunen skiljer på utflyktslekplatser, stadsdelsparker, områdeslekplatser och närlekplatser. Områdeslekplatserna är medelstora och är framför allt tänkta som mötesplatser i bostadsområdet.", ["orebro_lek"]],
        ["Boverket nämner Örebro som förebild för lekotoper, alltså lekmiljöer som i första hand byggs med naturen som material.", ["boverket_lekotoper"]],
      ] },
      { id: "ombyggnad", rubrik: "Nya och ombyggda lekplatsanläggningar 2024–2026", stycken: [
        ["Under 2026 fortsätter arbetet i Brunnsparken, Rostaparkerna, Marieberg och Örnsköldsparken. Västhagaparken, Lillegårdslunden och Malmplan står också på tur. Den nya lekplatsen i Brunnsparken får temat folkpark.", ["orebro_lek"]],
        ["Lundbyparken byggdes om 2024–2025 och var klar våren 2026. Lekplatsen har temat sand och vatten och en stor klätterställning formad som ett skepp. I parken finns också en brygga, två grillplatser och sittplatser.", ["orebro_lundby"]],
      ] },
      { id: "temalekar", rubrik: "Temalekar och lekmiljöer i Örebro", lista: [
        ["Hagen temalek", "Mellan Ladugårdsängen och Södra Ladugårdsängen. Temat är det gamla bondesamhället, med lekhus, lada, en riktig gammal traktor och en gris och en häst i trä. Här finns en drottninggunga, vanliga gungor och kompisgunga. Bygget började i augusti 2020.", ["orebro_hagen"]],
        ["Örnsroparken", "Vatten är temat: vattenpumpar, en lekbäck, ett klättertorn med åtta meter hög rutschkana och dubbel linbana. Vid Svartån finns bryggor, sittplatser och grillplats, och parken har ett utegym för seniorer.", ["orebro_ornsro"]],
        ["Varbergaskogen", "Lekmiljö i skogen. I Fantasigläntan finns stockar att balansera på, och Sagostigen slutar vid en groddamm. Kommunen uppmanar barnen att bygga kojor.", ["orebro_varbergaskogen"]],
      ] },
      { id: "felanmalan", rubrik: "Felanmälan i Örebro", stycken: [
        ["Trasiga redskap anmäls via länken Felanmäl lekplatser på kommunens sida om lekplatser och lekmiljöer.", ["orebro_lek"]],
      ] },
    ],
  },
  nacka: {
    titel: () => "Lekplatser i Nacka – temalekplatser, grillplatser och karta",
    beskrivning: (n) => `${n} lekplatser i Nacka. ✓ Cirkus i Rudsjöparken, båtar på Båthöjden, fåglar i Sickla ✓ Grillplatser ✓ Nya lekplatser 2024 ✓ Närmaste lekplats.`,
    ingress: "Kommunen ansvarar själv för cirka 100 av dem och säkerhetsbesiktigar alla varje år. Många har tema, till exempel cirkus i Rudsjöparken, fåglar i Sickla Park och båtar på Båthöjden i Fisksätra.",
    avsnitt: [
      { id: "temalekplatser", rubrik: "Nackas temalekplatser", lista: [
        ["Rudsjöparken, Rudsjövägen 4", "Cirkustema. En av kommunens bäst tillgänglighetsanpassade lekplatser. I en träddunge finns en skyddad grillplats med stockar. Staket saknas, men en mur går runt de centrala delarna.", ["nacka_sickla"]],
        ["Ekudden, Ekuddsvägen 1", "Temat är den förtrollade skogen, och här finns grillplats.", ["nacka_sickla"]],
        ["Sickla Park, Sickla strand 45", "Fågeltema.", ["nacka_sickla"]],
        ["Vikdalsvägen", "Djungeltema.", ["nacka_sickla"]],
        ["Lilla Kvarnholmen, Rågvägen 12", "Kvarnholmen i miniatyr, med bland annat lekbåten Tre kronor.", ["nacka_sickla"]],
        ["Ormparken, Orminge", "Småbarnslek med ormtema.", ["nacka_boo"]],
        ["Båthöjden, Fisksätra", "Båttema med lekskepp och linbana.", ["nacka_fisksatra"]],
        ["Knut Wallenbergsparken, Saltsjöbaden", "Temat är villastaden.", ["nacka_fisksatra"]],
        ["Södra Hedvigslund, Alpvägen 88", "Trädgårdstema efter kolonilotterna intill, och grill.", ["nacka_alta"]],
        ["Ältadalen", "Tre delar för olika åldrar med bitema i småbarnsdelen, utegym och grillplats.", ["nacka_alta"]],
      ] },
      { id: "nya-2024", rubrik: "Två nya lekplatser hösten 2024", stycken: [
        ["I september 2024 öppnade två nya lekplatser. Telegrafberget i Orminge har klätternät under tak, minikarusell, sandlåda, koja, gungor och en utsiktsplats. Rudsjökroken i Velamsund, Rudsjökroken 2D, har bollplan, basketkorg, skateramp, gungor, rutschkana och en lekkoja med serveringsdisk.", ["nacka_nya", "nacka_boo"]],
      ] },
      { id: "velamsund", rubrik: "Velamsund och Braxenparken: grill, toalett och staket", stycken: [
        ["Velamsunds lekplats ligger vid gården i Velamsunds naturreservat. Där finns grillplats och toalett i husen intill. Parkeringen ligger cirka 200 meter bort, och lekplatsen har inget staket. Braxenparken i Saltsjöbaden är belyst men saknar också staket.", ["nacka_boo", "nacka_fisksatra"]],
      ] },
      { id: "besiktning", rubrik: "Besiktning och felanmälan i Nacka", stycken: [
        ["Alla lekplatser som kommunen ansvarar för säkerhetsbesiktigas varje år. Besiktningen görs av en oberoende besiktningsman mot den senaste europeiska standarden för lekredskap. Fel anmäls via kommunens sida för felanmälan och synpunkter.", ["nacka_skotsel", "nacka_lek"]],
      ] },
    ],
  },
  varberg: {
    titel: (n) => `Lekplatser i Varberg – ${n} st, utflyktslekplatser och karta`,
    beskrivning: (n) => `${n} lekplatser i Varberg med redskap, storlek och upprustningsår. ✓ Kommunens mål: lekplats inom 10–15 minuter ✓ Närmaste lekplats ✓ Vägbeskrivning.`,
    ingress: "Kommunens mål är att alla som bor i en ort med fler än 250 invånare ska kunna gå till en stadsdels- eller tätortslekplats på 10–15 minuter.",
    avsnitt: [
      { id: "riktlinje", rubrik: "Varbergs lekplatsriktlinje i korthet", stycken: [
        ["Stadsdels- och tätortslekplatser är den vanligaste sortens lekplats i kommunen. Utflyktslekplatserna är större och tar emot fler besökare åt gången. På sikt vill kommunen utveckla en handfull sådana på strategiska platser.", ["varberg_lek"]],
        ["Hamn- och gatuförvaltningen sköter de kommunala lekplatserna. Reglerna finns samlade i kommunens lekplatsriktlinje.", ["varberg_lek"]],
      ] },
    ],
  },
  partille: {
    titel: (n) => `Lekplatser i Partille – ${n} st, Stadsparken och karta`,
    beskrivning: (n) => `${n} lekplatser i Partille. ✓ Stadsparken med klätterbäver och vattenspel ✓ Besiktas varje vår ✓ Närmaste lekplats ✓ Vägbeskrivning.`,
    ingress: "Kommunens egna lekplatser och bollplaner besiktas varje vår. Mest känd är Stadsparken med en stor klätterbäver och vattenspel.",
    avsnitt: [
      { id: "stadsparken", rubrik: "Stadsparken i Partille", stycken: [
        ["I Stadsparken finns ett lek- och klätterområde för små barn med en stor bäver att klättra på. Där finns också porlande vattenspel och en hinderbana för ungdomar och vuxna.", ["partille_stadsparken"]],
      ] },
      { id: "besiktning", rubrik: "Besiktning, karta och felanmälan", stycken: [
        ["Partille kommun besiktar sina lekplatser och bollplaner varje vår. Alla kommunala lekplatser finns på kommunens interaktiva karta, och trasig utrustning felanmäls i kommunens e-tjänst.", ["partille_lek"]],
      ] },
    ],
  },
  halmstad: {
    titel: () => "Lekplatser i Halmstad – temalekplatser, linbana och karta",
    beskrivning: (n) => `${n} lekplatser i Halmstad. ✓ Djungeltema i Norre katt ✓ 40 meter linbana på Sagoängen ✓ Piratlekplatsen i Tylösand ✓ Närmaste lekplats.`,
    ingress: "Kommunens större lekplatser har ofta tema, från djungeln i Norre katts park till bronsåldern i Albinsros, och på Sagoängen på Galgberget finns en 40 meter lång linbana.",
    avsnitt: [
      { id: "tema", rubrik: "Halmstads temalekplatser", lista: [
        ["Norre katts lekplats", "Djungeltema och ett nästan nio meter högt klättertorn.", ["halmstad_lek"]],
        ["Sagoängen, Galgberget", "En 40 meter lång linbana. Torrtoalett finns.", ["halmstad_lek"]],
        ["Albinsros", "Bronsålderstema, efter arkeologiska fynd på platsen.", ["halmstad_lek"]],
        ["Fysiklekplatsen, Oskarström", "Lek blandas med fysikens och matematikens lagar.", ["halmstad_lek"]],
        ["Östra strandens lekplats", "Temat är hav och strand.", ["halmstad_lek"]],
        ["Piratlekplatsen, Tylösand", "Ett stort sjörövarskepp.", ["halmstad_lek"]],
      ] },
      { id: "plan", rubrik: "Halmstads plan för lekplatser", stycken: [
        ["Teknik- och fritidsnämnden antog Plan för lekplatser den 21 juni 2021. Kommunen erbjuder tre typer av lekplatser på allmän plats. De flesta ligger i bostadsområdena, men det finns också ett antal större. Fel anmäls via självservice på kommunens webbplats.", ["halmstad_plan", "halmstad_lek"]],
      ] },
    ],
  },
  linkoping: {
    titel: () => "Lekplatser i Linköping – Berga, utflyktslekplatser och karta",
    beskrivning: (n) => `${n} lekplatser i Linköping. ✓ Nya Berga stadsdelslekplats med vattenlek och studsmattor ✓ Rökförbud ✓ Felanmälan ✓ Närmaste lekplats.`,
    ingress: "Kommunen har själv omkring 150 lekplatser. Nyast är stadsdelslekplatsen i Berga vid Knektgatan, med vattenlek, studsmattor och fullstor basketplan.",
    avsnitt: [
      { id: "typer", rubrik: "Utflykts-, stadsdels- och närlekplatser", stycken: [
        ["Linköpings kommun delar in lekplatserna i utflyktslekplatser, stadsdelslekplatser och närlekplatser. Stadsdelslekplatserna är byggda för att locka även tonåringar och vuxna. Vid alla lekplatser gäller rökförbud.", ["linkoping_lek"]],
        ["Fel anmäls i kommunens e-formulär eller till Kontakt Linköping på 013-20 60 00.", ["linkoping_lek"]],
      ] },
      { id: "berga", rubrik: "Berga stadsdelslekplats (klar 2025)", stycken: [
        ["Lekplatsen vid Knektgatan i Berga rustades om under 2024 och 2025. Där finns studsmattor, pulkabacke, fullstor basketplan, cykelramper, vattenlek med utedusch, beachvolleyplan, utegym och konstgräsplan. Kommunen skriver att den har lagt stor vikt vid tillgängligheten.", ["linkoping_berga"]],
      ] },
    ],
  },
  umea: {
    titel: () => "Lekplatser i Umeå – äventyrslekplatser, Tomtebo och karta",
    beskrivning: (n) => `${n} lekplatser i Umeå. ✓ Äventyrslekplatser: Tomtebo, Hedlundadungen, Ersboda, Umedalen ✓ Toalett vid Tomtebo ✓ Närmaste lekplats.`,
    ingress: "Kommunens mål är en lekplats eller lekmiljö inom 250 meter från bostaden. De fyra största är äventyrslekplatserna i Ersboda, Hedlundadungen, Tomtebo och Umedalen.",
    avsnitt: [
      { id: "aventyr", rubrik: "Umeås äventyrslekplatser", lista: [
        ["Tomtebo äventyrslekplats", "Vid Nydalasjöns södra strand. Höga klätternät, klätterställningar, karusell, labyrint, linbana och vattenlek. Intill finns en tillgänglighetsanpassad toalett med skötbord, och parkering vid Kålhagsvägen.", ["umea_tomtebo"]],
        ["Hedlundadungens äventyrslekplats", "Främst för äldre barn, men yngre får också plats. Klätterpyramider, vattenlek och en fontän på sommaren.", ["umea_hedlunda"]],
        ["Ersboda och Umedalen", "Kommunens två andra äventyrslekplatser.", ["umea_lek"]],
      ] },
      { id: "riktlinjer", rubrik: "Riktlinjer för lekplatser i Umeå", stycken: [
        ["Kommunen har lekplatser i Umeå tätort och i Sävar, Hörnefors, Holmsund och Obbola. Tekniska nämnden har antagit riktlinjer för lekplatser och lekmiljöer, och nya lekplatser ska klara tillgänglighetskraven i Boverkets föreskrifter för allmänna platser (ALM 2).", ["umea_lek"]],
        ["Gator och parker publicerar sina lekparker som öppna data, och de ingår i vår lista.", ["umea_data"]],
      ] },
    ],
  },
  uppsala: {
    titel: () => "Lekplatser i Uppsala – Vasaparken, naturlek och karta",
    beskrivning: (n) => `${n} lekplatser i Uppsala. ✓ Vasaparkens utflyktslekplats med linbana och vattenlek ✓ Ny naturlek i Gottsundagipen (2026) ✓ Närmaste lekplats.`,
    ingress: "Uppsala kommun har omkring 160 egna lekplatser i sina cirka 260 parker. Sommaren 2026 öppnade en ny naturlek i Gottsundagipen.",
    avsnitt: [
      { id: "vasaparken", rubrik: "Vasaparkens lekplats – utflyktslekplatsen i Luthagen", stycken: [
        ["Lekplatsen i Vasaparken är en utflyktslekplats i främre Luthagen. Här finns linbana, karusell, sand- och vattenlek med dusch och ett delvis inhägnat område för de minsta. Toaletten finns inne på Biotopia, och parkering finns vid Vasagatan.", ["uppsala_vasalek"]],
      ] },
      { id: "gottsundagipen", rubrik: "Gottsundagipens naturlek (öppnade 2026)", stycken: [
        ["Kommunen öppnade naturleken i norra Gottsundagipen den 18 juni 2026. Barnen klättrar på stora stenar och stockar, bygger kojor av pinnar och leker i sanden. Det finns också lekskulpturer i trä, linbana, lekkök, naturstigar och vindskydd.", ["uppsala_gottsunda", "uppsala_gottsunda_ny"]],
      ] },
      { id: "skotsel", rubrik: "Tillsyn och besiktning i Uppsala", stycken: [
        ["Kommunens personal tittar till lekplatserna varje vecka. En gång om året besiktas de av besiktare som är certifierade av Sereno Certifiering AB. Fel och synpunkter lämnas via kommunens felanmälan.", ["uppsala_lek", "uppsala_fel"]],
        ["I Eriksberg ska lekparken i Hammarparken rustas upp med nya lekytor, möbler och redskap. Detaljplanen vann laga kraft den 6 november 2023.", ["uppsala_hammar"]],
      ] },
    ],
  },
  boras: {
    titel: () => "Lekplatser i Borås – 7 utflyktslekplatser, karta och redskap",
    beskrivning: (n) => `${n} lekplatser i Borås med tema, tillgänglighet och upprustningsår. ✓ Lekfortet, Ramnaparken och 5 till ✓ Närmaste lekplats.`,
    ingress: "Borås Stad har cirka 160 lekplatser på parkmark, och sju av dem är utflyktslekplatser, bland annat Lekfortet i Annelundsparken och Ramnaparken.",
    avsnitt: [
      { id: "utflykt", rubrik: "Borås sju utflyktslekplatser", stycken: [
        ["Staden räknar sju utflyktslekplatser: Lekfortet i Annelundsparken, Lilla Ekarängen, Ramnaparken, Sjöboparken, Stadsparken, Almenäs och Sjömarken.", ["boras_lek"]],
        ["Lekplatserna säkerhetsbesiktigas en gång om året och funktionskontrolleras fyra gånger om året.", ["boras_lek"]],
      ] },
    ],
  },
  vasteras: {
    titel: () => "Lekplatser i Västerås – temalekplatser och 120 kommunala",
    beskrivning: (n) => `${n} lekplatser i Västerås. ✓ Temalekplatser: Stadsparken, Bäckby, Himlahöjden, Poesiparken ✓ Fel åtgärdas dagen efter ✓ Närmaste lekplats.`,
    ingress: "Omkring 120 av dem är kommunala. Fyra har tydligt tema: stranden i Stadsparken, rymden i Bäckby, sagorna på Himlahöjden och Tranströmers poesi i Poesiparken.",
    avsnitt: [
      { id: "tema", rubrik: "Temalekplatser i Västerås", lista: [
        ["Stadsparkens lekplats", "Strandtema med piratskepp, delfiner och surfbräda.", ["vasteras_lek"]],
        ["Bäckby", "Rymdtema med inspiration från Tintin.", ["vasteras_lek"]],
        ["Himlahöjden", "Sagotema med drake, piratskepp och djur, med blinkningar till Bröderna Lejonhjärta.", ["vasteras_lek"]],
        ["Poesiparken", "Poesi och insekter efter Tomas Tranströmers diktning, med stora insekter, fåglar, svampar och växter.", ["vasteras_lek"]],
        ["Viktor Larssons plats", "Grönska, en lång klättervägg, rutschkana och studsmatta.", ["vasteras_lek"]],
        ["Lillhamra", "Ett stort klätterhus med rutschkana.", ["vasteras_lek"]],
        ["Lögarängen", "Stora redskap i dova färger för äldre barn, med delar som låter.", ["vasteras_lek"]],
      ] },
      { id: "skotsel", rubrik: "Tillsyn, besiktning och felanmälan", stycken: [
        ["Lekplatserna tillses varannan vecka på sommaren och en gång i månaden på vintern, och de säkerhetsbesiktigas en gång om året. Ett trasigt redskap som är en säkerhetsrisk ska vara åtgärdat senast dagen efter anmälan. Fel anmäls till Kontaktcenter på 021-39 00 00 (val 3) eller i stadens formulär.", ["vasteras_lek"]],
      ] },
    ],
  },
  // ---- Våg 3 (startsidan och storstäderna, 2026-12-03). Lästa på källan 2026-12-03.
  stockholm: {
    hamtad: "2026-12-03",
    titel: (n) => `Lekplats i Stockholm – ${n} lekplatser och parklekarna`,
    beskrivning: (n) => `${n} lekplatser i Stockholm. ✓ Parklekar med personal sedan 1936 ✓ Rålambshovsparken med plaskdamm ✓ Peters park ✓ Närmaste lekplats från din position.`,
    ingress: "Utöver vanliga lekplatser driver Stockholms stad parklekar, lekplatser med personal där barnen kan vara gratis. Staden har haft parklekar sedan 1936.",
    avsnitt: [
      { id: "parklekar", rubrik: "Parklekarna – Stockholms lekplatser med personal", stycken: [
        ["En parklek är öppen för alla barn och har vuxna på plats som håller i fria fritidsaktiviteter. Kulturförvaltningen samordnar parklekarna och beskriver dem som mötesplatser för lek, rörelse, skapande och vila utan krav på prestation.", ["sthlm_parklek90"]],
        ["Verksamheten fyllde 90 år 2026. Under hösten visade staden utställningen Lekfull stad med bilder, intervjuer och föremål från parklekarna, i montrar på Sergels torg (27 augusti–28 september) och i Stockholmsrummet i Kulturhuset Stadsteatern (till 30 november).", ["sthlm_parklek90"]],
        ["Hur många parklekar som finns i dag anger inte staden i pressmeddelandet. Stadens egen sökfunktion på parker.stockholm låter dig filtrera fram lekplatser, parklekar och plaskdammar i hela staden.", ["sthlm_parklek90", "sthlm_hitta"]],
      ] },
      { id: "tre-lekplatser", rubrik: "Tre lekplatser i Stockholm som staden beskriver närmare", lista: [
        ["Rålambshovsparkens parklek, Kungsholmen", "Bemannad, med lekstuga där toaletten har skötbord och rymmer en elrullstol. Plaskdammen bredvid är 235 kvadratmeter och omkring två decimeter djup och fylls vecka 21–34.", ["sthlm_ralambshov", "sthlm_plaskdamm"]],
        ["Peters park, Björkhagen", "Parken växte till nästan dubbel storlek vid upprustningen 2018. Den har studsmatta, kompisgunga, grillplats och ett skärmtak mot regn och sol, och småbarnsdelen har staket runt.", ["sthlm_peters"]],
        ["Fruktlekparken i Trekantsparken, Liljeholmen", "Fruktskulpturer av konstnären Johan Ferner som barnen får klättra på. Parkdelen närmast Liljeholmstorget är avstängd till 2035 för bygget av tunnelbanans gula linje.", ["sthlm_trekant"]],
      ] },
    ],
  },
  malmo: {
    hamtad: "2026-12-03",
    titel: (n) => `Lekplats i Malmö – ${n} lekplatser och 24 temalekplatser`,
    beskrivning: (n) => `${n} lekplatser i Malmö. ✓ Alla 24 temalekplatser, från Djurlekplatsen i Beijers park till Hyllie vattenpark ✓ Fågelbogunga och toalett ✓ Närmaste lekplats.`,
    ingress: "Malmö stad har byggt 24 temalekplatser med specialbyggda attraktioner kring ett tema; den första var Djurlekplatsen i Beijers park.",
    avsnitt: [
      { id: "temalekplatser-malmo", rubrik: "Malmös temalekplatser", stycken: [
        ["Staden själv skriver att ett tjugotal av lekplatserna har tema, men listan på malmo.se räknar upp 24. Av dem är 14 märkta med fågelbogunga, 10 med offentlig toalett och 7 med tillgänglig gunga.", ["malmo_tema"]],
      ], lista: [
        ["Djurlekplatsen, Beijers park", "Stadens första temalekplats, med giraffer och krokodiler. Tillgänglig gunga och toalett.", ["malmo_tema"]],
        ["Den hemliga staden, Hyllievångsparken", "En småstad i miniatyr där en puma med lysande ögon gömmer sig. Fågelbogunga och toalett.", ["malmo_tema"]],
        ["Hyllie vattenpark", "Vid foten av vattentornet intill Hyllie station. Barnen experimenterar med vatten, som är på från maj till oktober.", ["malmo_tema"]],
        ["Nangijalalekplatsen, Oxie", "Byggd kring Bröderna Lejonhjärta och den första lekplatsen i Malmö med Astrid Lindgrens berättelser som förebild.", ["malmo_tema"]],
        ["Öresundslekplatsen, Ribban", "Böljande landskap med undervattenstema nära havet. Tillgänglig gunga och toalett.", ["malmo_tema"]],
        ["Mary Anderssons lekplats, Arildsplan i Sorgenfri", "Stadsdelslekplats med Hollywood och områdets egen historia som tema.", ["malmo_tema"]],
        ["Rymdlekplatsen och Sollekplatsen", "På den ena klättrar barnen in i satelliten Sputnik 1, på den andra finns solsystemet och utsikt mot Turning Torso.", ["malmo_tema"]],
        ["Cirkuslekplatsen och Trädgårdslekplatsen", "Manege, linbana och studsmatta på den ena; en åtta meter lång snigel att balansera på och ett flygande växthus på den andra.", ["malmo_tema"]],
      ] },
    ],
  },
  helsingborg: {
    hamtad: "2026-12-03",
    titel: (n) => `Lekplats i Helsingborg – ${n} lekplatser och temalekarna`,
    beskrivning: (n) => `${n} lekplatser i Helsingborg. ✓ Dinosaurielekan, Surflekan och Söderlekan ✓ Nya Ballonglekan (2026) och Blå lekan ✓ Närmaste lekplats från din position.`,
    ingress: "Helsingborgs stad anger själv att den har ungefär 200 lekplatser. Nyast är Ballonglekan i Ödåkra från hösten 2026.",
    avsnitt: [
      { id: "temalekar", rubrik: "Helsingborgs temalekar", lista: [
        ["Dinosaurielekan, Fredriksdal", "Dinosauriertema.", ["helsingborg_lek"]],
        ["Djungellekan, Oceanhamnen", "Djungeltema.", ["helsingborg_lek"]],
        ["Medeltidslekan, Slottshagen", "Medeltidstema.", ["helsingborg_lek"]],
        ["Söderlekan, Gustav Adolfs torg", "Kända byggnader på Söder i miniatyr.", ["helsingborg_lek"]],
        ["Surflekan, Gröningen", "Surftema, invigd våren 2020.", ["helsingborg_lek"]],
        ["Rymdlekan, Planteringen", "Rymdtema; staden beskriver den som tillgänglig.", ["helsingborg_lek"]],
        ["Polislekan, Ringstorp, och Tut tut, Eneborg", "Polis respektive trafik som tema.", ["helsingborg_lek"]],
        ["Skepp O'hoj, Ödåkra, och Safarileken, Mariastaden", "Pirater och skepp respektive safari.", ["helsingborg_lek"]],
        ["Bondgårdslekan, Wilson park, och Ryktborsten, Laröd", "Två lekplatser med bondgårdstema.", ["helsingborg_lek"]],
        ["Regnbågslekan, Högasten", "Går i regnbågens färger.", ["helsingborg_lek"]],
        ["Jordbodalens lekplats och Hinderbanan i Mariastaden", "Hinderbanor; i Jordbodalen också lek i naturmaterial.", ["helsingborg_lek"]],
        ["Parkleken, Furutorpsplatsen", "Ombyggd lekplats med en yta för studsmattor.", ["helsingborg_lek"]],
        ["Gröna lekan, Mörarp, och Vikingsbergslekan, Vikingsbergsparken", "Två lekplatser som staden nämner vid namn, men utan att ange något tema.", ["helsingborg_lek"]],
      ] },
      { id: "nytt", rubrik: "Nya och ombyggda lekplatser i Helsingborg", stycken: [
        ["Ballonglekan i Ödåkra, med ballonger och flygning som tema, är ny sedan hösten 2026. Fladdermuslekan i Adolfsberg byggdes om och var klar sommaren 2026, och Blå lekan i Rydebäck gjordes hösten 2025 om till en större utflyktslekplats med undervattenstema.", ["helsingborg_lek"]],
        ["Prinsessor och drakar på Drottninghög rustas upp, och en ny lekplats, Stadslekan, planeras i Stadsparken. Lekstråket är inte en enskild lekplats utan ett stråk mellan Fredriksdal och Drottninghög.", ["helsingborg_lek"]],
      ] },
    ],
  },
  ostersund: {
    titel: () => "Lekplatser i Östersund – Hornsberg, Badhusparken och karta",
    beskrivning: (n) => `${n} lekplatser i Östersund. ✓ Cykeltema på Hornsberg ✓ Tillgänglig lek i Badhusparken och Lövbergaparken ✓ Vinterlek ✓ Närmaste lekplats.`,
    ingress: "Kommunen har ett 60-tal egna lekplatser. De går att använda på vintern, men snön röjs inte.",
    avsnitt: [
      { id: "lekplatser", rubrik: "Lekplatser som kommunen lyfter fram", lista: [
        ["Badhusparken", "Stor och välbesökt, med plant underlag för barnvagn och rullstol, gunga med högt ryggstöd och snurrkopp.", ["ostersund_lek"]],
        ["Lövbergaparken, Björkbacka", "Delvis tillgänglig: rullstolsgunga, gunga med högt ryggstöd, sandbord, lekstuga med rutschkana med extra stöd och en ledlina för synskadade barn. Rullstolsgungan används med en vuxen.", ["ostersund_lek"]],
        ["Hornsberg, Frösön", "Cykeltema vid Storsjön: vägar med skyltar, rondell och viadukt, skulpturer av älg och ren, studsmattor i marknivå och grillplats.", ["ostersund_lek"]],
        ["Tallbacksparken", "Klätterborg med bro över ett dike och ett fikaflak.", ["ostersund_lek"]],
        ["Falkfångarvägen, Torvalla", "För de yngre: scen, sittplatser, konstgräs med sand, stor kompisgunga och studsmattor i marknivå.", ["ostersund_lek"]],
        ["Postvägen, Brunflo", "Upprustad och öppnad igen i maj 2025, med nya sittplatser, hängmattor, nytt underlag och nya redskap.", ["ostersund_lek"]],
        ["Birgers äventyrspark", "I Dalhemsparken på Frösön.", ["ostersund_besok"]],
      ] },
      { id: "vinter", rubrik: "Vinter och felanmälan", stycken: [
        ["Gungorna sitter kvar året runt, men kommunen snöröjer inte lekplatserna. Redskapen besiktas varje år. Det som är trasigt anmäls via kommunens felanmälan för gator, torg och parker.", ["ostersund_lek"]],
      ] },
    ],
  },
};

// ---------------------------------------------------------------- enhetssidor (spår A)
// Nyckel: kommunSlug/enhetSlug. ingress står efter H1 före sajtens redskapsmening. status visas i CTA:n.
export const ENHET = {
  "vasteras/herrgardet-rudbecksparken-vasteras": {
    titel: "Rudbecksparkens lekplats, Herrgärdet i Västerås – redskap",
    h1: "Lekplatsen i Rudbecksparken, Herrgärdet",
    ingress: "Lekplatsen ligger i Rudbecksparken mellan Vallingatan och Herrgärdsgatan i Västerås. Den är belyst men inte tillgänglighetsanpassad, enligt Västerås stads lekplatsdata.",
    avsnitt: [
      { id: "parken", rubrik: "Om Rudbecksparken", stycken: [
        ["Rudbecksparken är en av Västerås ursprungliga parker, anlagd 1915–1919. Den är stadsdelspark för dem som bor i centrum, på Herrgärdet och på Östermalm. Förutom lekplatsen finns en vattenspegel med fontän, en hundrastgård och konstverk.", ["vasteras_rudbeck"]],
      ] },
      { id: "skotsel", rubrik: "Så sköts lekplatsen", stycken: [
        ["Västerås stad tittar till sina omkring 120 lekplatser varannan vecka på sommaren och en gång i månaden på vintern, och besiktar dem en gång om året. Ett trasigt redskap som är farligt ska åtgärdas senast dagen efter anmälan. Ring Kontaktcenter på 021-39 00 00 (val 3).", ["vasteras_lek"]],
      ] },
    ],
  },
  "boras/tomteparken": {
    titel: "Tomteparken, Sjöbo i Borås – tillgänglig lekplats",
    h1: "Tomteparken i Sjöbo, Borås",
    ingress: "Tomteparken är en tillgänglighetsanpassad lekplats i stadsdelen Sjöbo i Borås. Den rustades senast upp 2013 och saknar belysning, enligt Borås Stads öppna data.",
    avsnitt: [
      { id: "sjobo", rubrik: "Utflyktslekplats i samma stadsdel", stycken: [
        ["Sjöboparken, en bit bort i samma stadsdel, är en av Borås sju utflyktslekplatser. De andra är Lekfortet i Annelundsparken, Lilla Ekarängen, Ramnaparken, Stadsparken, Almenäs och Sjömarken.", ["boras_lek"]],
      ] },
      { id: "skotsel", rubrik: "Besiktning", stycken: [
        ["Borås Stad har cirka 160 lekplatser på parkmark. De säkerhetsbesiktigas en gång om året och funktionskontrolleras fyra gånger om året.", ["boras_lek"]],
      ] },
    ],
  },
  "lerum/spindelskogen-floda": {
    titel: "Spindelskogen i Floda – tillgänglig lekplats med studsmatta",
    h1: "Spindelskogen i Floda",
    ingress: "Spindelskogen ligger på Rurik Holms väg 3 i Floda och är en av Lerums kommuns tillgänglighetsanpassade lekplatser. Lekställningen har ramper, och karusellen är byggd så att den går att använda med rullstol.",
    avsnitt: [
      { id: "tillganglighet", rubrik: "Tillgänglighet i Spindelskogen", stycken: [
        ["Kommunen skriver att ytorna är delvis tillgänglighetsanpassade, med gummimatta på vissa delar. Det betyder att alla delar av lekplatsen inte är lika lätta att nå med rullstol eller rollator.", ["lerum_lek"]],
      ] },
      { id: "toalett", rubrik: "Finns det toalett vid Spindelskogen?", stycken: [
        ["Kommunens lekplatssida säger inget om toalett. Ett e-förslag om självrengörande toaletter vid Spindelskogen fick 88 röster 2020 och fick statusen bifallet, men om toaletten har byggts framgår inte av kommunens sidor.", ["lerum_lek", "lerum_forslag"]],
      ] },
      { id: "lerum", rubrik: "Lerums lekplatser och felanmälan", stycken: [
        ["Lekplatssidan räknar 41 lekplatser i kommunen, medan en nyhet från februari 2026 talar om 40 allmänna lekplatser som ska få namn. Trasiga redskap anmäls i e-tjänsten Felanmäl lekplats.", ["lerum_lek", "lerum_namn"]],
      ] },
    ],
  },
  "malmo/djupadalsparken-limhamn": {
    titel: "Djupadalsparken i Limhamn – lekplats med snurrgunga",
    h1: "Lekplatsen i Djupadalsparken, Limhamn",
    ingress: "Lekplatsen i Djupadalsparken i Limhamn är en stadsdelslekplats enligt Malmö stads öppna data.",
    avsnitt: [
      { id: "parken", rubrik: "Mer att göra i Djupadalsparken", stycken: [
        ["I parken finns ett av Malmös utegym, med tre motionsslingor för den som vill träna medan barnen leker. Djupadals odlingsområde, som byggdes på 1980-talet, ligger också i parken.", ["malmo_utegym", "malmo_odling"]],
        ["Djupadalsparken finns inte med bland Malmös ett tjugotal temalekplatser. Vill ni till en sådan, se listan över Malmös temalekplatser.", ["malmo_tema"]],
      ] },
    ],
  },
  "halmstad/gunillaparkens-lekplats-halmstad": {
    titel: "Gunillaparkens lekplats i Halmstad – kompisgunga och karta",
    ingress: "Gunillaparkens lekplats ligger inne i Halmstad.",
    avsnitt: [
      { id: "halmstad", rubrik: "Lekplatser och felanmälan i Halmstad", stycken: [
        ["Halmstads plan för lekplatser antogs den 21 juni 2021 och delar in kommunens lekplatser på allmän plats i tre typer. Fel anmäls via självservice på kommunens webbplats.", ["halmstad_plan", "halmstad_lek"]],
      ] },
    ],
  },
  "halmstad/pippiparken-norr": {
    titel: "Pippiparken i Halmstad – lekplats med kompisgunga",
    ingress: "Pippiparken ligger på Norr i Halmstad, nära Gunillaparken.",
    avsnitt: [
      { id: "tema", rubrik: "Temalekplatser i Halmstad", stycken: [
        ["Halmstads kommun beskriver inte Pippiparken som temalekplats. Kommunens större temalekplatser är bland annat Norre katts lekplats med djungeltema och ett nästan nio meter högt klättertorn, Sagoängen på Galgberget med 40 meter linbana och Piratlekplatsen i Tylösand.", ["halmstad_lek"]],
      ] },
    ],
  },
  "stockholm/fruktparken-liljeholmen": {
    titel: "Fruktparken i Liljeholmen – lekplats i Trekantsparken",
    h1: "Fruktparken (Fruktlekparken) i Liljeholmen",
    ingress: "Fruktparken, som Stockholms stad kallar Fruktlekparken, är en av två lekplatser i Trekantsparken vid Liljeholmstorget och sjön Trekanten.",
    avsnitt: [
      { id: "skulpturer", rubrik: "Fruktskulpturerna", stycken: [
        ["Skulpturerna i Fruktlekparken är gjorda av konstnären Johan Ferner, född 1959. De är tänkta att lekas på och är en del av lekplatsen.", ["sthlm_trekant"]],
      ] },
      { id: "byggen", rubrik: "Avstängningar i Trekantsparken", stycken: [
        ["Trekantsparken anlades på 1980-talet. Delen närmast Liljeholmstorget är avstängd till 2035 medan gula tunnelbanelinjen byggs, och mellan 2026 och 2028 rustas gång- och cykelvägarna runt sjön upp. Stadens sida säger inte om just lekplatsen berörs. Hägersten-Älvsjö stadsdelsförvaltning svarar på 08-508 22 000.", ["sthlm_trekant"]],
      ] },
    ],
  },
  "stockholm/tagparken-vastberga": {
    titel: "Tågparken i Västberga – lekplats, redskap och karta",
    ingress: "Tågparken är en namngiven lekplats i Västberga i Stockholm.",
    avsnitt: [],
  },
  "uppsala/nybyparken": {
    titel: "Nybyparken i Uppsala – lekplats med kompisgunga",
    h1: "Lekplatsen i Nybyparken, Uppsala",
    ingress: "Lekplatsen i Nybyparken ligger i Nyby i Uppsala. Den är inte tillgänglighetsanpassad och saknar belysning, enligt Uppsala kommuns öppna data.",
    avsnitt: [
      { id: "skotsel", rubrik: "Tillsyn och felanmälan i Uppsala", stycken: [
        ["Uppsala kommun tittar till sina omkring 160 lekplatser varje vecka och låter certifierade besiktare gå igenom dem en gång om året. Fel lämnas via kommunens felanmälan.", ["uppsala_lek", "uppsala_fel"]],
      ] },
    ],
  },
  "varberg/brunnsberg-granvagen-53-varberg": {
    titel: "Brunnsberg, Granvägen 53 i Varberg – lekplats med grillplats",
    ingress: "Lekplatsen vid Granvägen 53 i Brunnsberg är en stadsdels- och tätortslekplats, upprustad 2019 enligt Varbergs kommuns öppna data.",
    avsnitt: [
      { id: "typ", rubrik: "Vad är en stadsdels- och tätortslekplats?", stycken: [
        ["Det är den vanligaste sortens lekplats i Varbergs kommun. Målet är att alla som bor i en ort med fler än 250 invånare ska kunna gå till en sådan på 10–15 minuter. Hamn- och gatuförvaltningen sköter de kommunala lekplatserna.", ["varberg_lek"]],
      ] },
    ],
  },
  "goteborg/lekplats-99-majorna": {
    titel: "Lekplats 99 i Majorna, Göteborg – redskap och felanmälan",
    ingress: "Lekplats 99 ligger i Majorna i Göteborg och sköts av Göteborgs Stad.",
    avsnitt: [
      { id: "nummer", rubrik: "Lekplatsnummer och felanmälan", stycken: [
        ["Göteborgs Stad har gett många lekplatser ett nummer, och numret ska anges vid felanmälan. Namnet Lekplats 99 kommer från öppna kartdata och ser ut att vara ett sådant nummer, men det har vi inte kunnat bekräfta hos staden.", ["gbg_hitta"]],
        ["Staden städar sina 290 lekplatser minst en gång i veckan och besiktar dem varje år. Ett trasigt redskap ska lagas eller bytas inom tio arbetsdagar.", ["gbg_skotsel"]],
      ] },
    ],
  },
  "harryda/skogsleken-wendelsbergsparken-molnlycke": {
    titel: "Skogsleken i Wendelsbergsparken, Mölnlycke – lekplats i trä",
    h1: "Skogsleken i Wendelsbergsparken, Mölnlycke",
    ingress: "Skogsleken ligger längs elljusspåret väster om Stortjärn i Wendelsbergsparken i Mölnlycke. Alla lekredskap är gjorda av massivt trä som kommer från träd i kommunen.",
    avsnitt: [
      { id: "parkering", rubrik: "Parkering vid Wendelsbergsparken", stycken: [
        ["Det finns ett begränsat antal parkeringsplatser vid Wendelsbergs folkhögskola och vid Massetjärnsparkeringen. Därifrån är det cirka tio minuters promenad.", ["harryda_wendelsberg"]],
      ] },
      { id: "omradet", rubrik: "Grillplatser och naturstig i området", stycken: [
        ["Mellan 2020 och 2022 rustade kommunen upp gångstigar, grillplatser och utegym i Wendelsbergsområdet. Två grillplatser fick nytt skick och ett vindskydd byggdes. Barnens naturstig invigdes redan 2012.", ["harryda_wendelsberg"]],
      ] },
      { id: "harryda", rubrik: "Härrydas lekplatser", stycken: [
        ["Det finns 24 allmänna lekplatser i Härryda kommun, och alla håller europeisk standard. Fel anmäls via länken Felanmäl lekplats på kommunens lekplatssida.", ["harryda_lek"]],
      ] },
    ],
  },
  "skelleftea/nyckelpigan-skelleftea-vastra": {
    titel: "Nyckelpigan, Storsvängen 6A i Skellefteå – lekplats",
    h1: "Nyckelpigan, Storsvängen 6A",
    ingress: "Nyckelpigan är en närlekplats på Storsvängen 6A i västra Skellefteå, nära busshållplatsen Löten. Kommunen beskriver balanslek, gungor och gungdjur, sandlek och klätterställningar.",
    avsnitt: [
      { id: "fel", rubrik: "Fel på Nyckelpigan?", stycken: [
        ["Skellefteå kommun vill att fel på lekplatser anmäls direkt till Kundtjänst på 0910-73 50 00. Kommunen ansvarar för 97 allmänna lekplatser och rustar upp i snitt tre eller fyra om året.", ["skelleftea_nyckelpigan", "skelleftea_en"]],
      ] },
    ],
  },
  "skelleftea/spindellekplatsen-skelleftea-sodra": {
    titel: "Spindellekplatsen, Södergatan 31 – spindeltorn i Skellefteå",
    h1: "Spindellekplatsen, Södergatan 31",
    ingress: "Spindellekplatsen är en stadsdelslekplats på Södergatan 31 i södra Skellefteå, nära busshållplatsen Krokusvägen. Mitt på lekplatsen står ett spindeltorn.",
    avsnitt: [
      { id: "tillgang", rubrik: "Tillgänglighet", stycken: [
        ["När Skellefteå kommun rustar upp en lekplats anpassas den så att barn och föräldrar med funktionsnedsättning åtminstone delvis kan använda den. Spindellekplatsen rustades senast 2014 enligt kommunens öppna data.", ["skelleftea_spindel"]],
        ["Fel på lekplatsen anmäls till kommunens Kundtjänst på 0910-73 50 00.", ["skelleftea_nyckelpigan"]],
      ] },
    ],
  },
  "uppsala/hammarparken-eriksberg": {
    titel: "Hammarparken i Eriksberg, Uppsala – lekplats och upprustning",
    h1: "Lekplatsen i Hammarparken, Eriksberg",
    ingress: "Lekplatsen i Hammarparken ligger i Eriksberg i Uppsala. Kommunen planerar att rusta upp lekparken med nya lekytor, nya möbler och ny lekutrustning.",
    avsnitt: [
      { id: "upprustning", rubrik: "Upprustningen av Hammarparken", stycken: [
        ["Upprustningen ingår i detaljplanen för Hammarparken, som vann laga kraft den 6 november 2023. Kommunen skriver att lekytor och möbler ska fräschas upp och att lekutrustningen byts ut.", ["uppsala_hammar"]],
        ["Fram till dess gäller samma skötsel som på Uppsalas andra lekplatser: tillsyn varje vecka och årlig besiktning av certifierade besiktare.", ["uppsala_lek"]],
      ] },
    ],
  },
  "uppsala/vasaparken-uppsala": {
    titel: "Vasaparkens lekplats i Uppsala – linbana, vattenlek, toalett",
    h1: "Vasaparkens lekplats i Uppsala",
    ingress: "Vasaparkens lekplats är en utflyktslekplats i främre Luthagen med linbana, karusell och sand- och vattenlek. Toalett finns inne på Biotopia, och parkering vid Vasagatan.",
    avsnitt: [
      { id: "lekplatsen", rubrik: "Det här finns på lekplatsen", stycken: [
        ["Uppsala kommun lyfter fram linbanan, karusellen och sand- och vattenleken med dusch. För de minsta finns ett område som är delvis inhägnat.", ["uppsala_vasalek"]],
      ] },
      { id: "parken", rubrik: "Biotopia och resten av Vasaparken", stycken: [
        ["Vasaparken ligger vid Vasagatan 1B. Där finns en damm, ett uteklassrum och Biotopia, ett biologiskt museum med kafé.", ["uppsala_vasaparken"]],
      ] },
    ],
    status: "Utflyktslekplats · toalett på Biotopia",
  },
  "lund/lantbrukslekan-stangby": {
    titel: "Lantbrukslekan i Stångby – temalekplats i Byaparken",
    h1: "Lantbrukslekan i Byaparken, Stångby",
    ingress: "Lantbrukslekan är temalekplatsen i Byaparken, Stångbys nya stadsdelspark som invigdes sommaren 2024.",
    avsnitt: [
      { id: "byaparken", rubrik: "Byaparken", stycken: [
        ["Förutom Lantbrukslekan har Byaparken hundrastgård, utegym, beachhandboll, beachvolleyboll och en skateyta.", ["lund_stangby"]],
        ["Parken är cirka sju hektar och har en liten amfiteater, en damm och en dagvattenkanal. I utegymmet används just nu bara två maskiner. De andra är borttagna i väntan på en utredning från Konsumentverket.", ["lund_byaparken"]],
      ] },
      { id: "lund", rubrik: "Lunds lekplatser", stycken: [
        ["Lunds kommun har drygt 170 lekplatser, och nya tillkommer varje år. Fel anmäls via kommunens felanmälan.", ["lund_lek"]],
      ] },
    ],
  },
  "stockholm/peters-park-bjorkhagen": {
    titel: "Peters park i Björkhagen – lekplats med studsmatta och grill",
    redskapFranKommun: true,
    ingress: "Peters park ligger på Halmstadsvägen 20 i Björkhagen och rustades upp 2018, då parken blev nästan dubbelt så stor. Småbarnsdelen är inhägnad.",
    avsnitt: [
      { id: "redskap", rubrik: "Det här finns i Peters park", stycken: [
        ["Enligt Stockholms stad finns klätterställning, kompisgunga, studsmatta, rutschkana, basketkorg, flera sorters lekhus, sandlåda, gungor och gungdjur. Det finns en del för äldre barn och en asfaltyta för trehjulingar.", ["sthlm_peters"]],
        ["Det finns också en grillplats och ett tak som skyddar mot regn och sol. Stadens sida nämner ingen toalett.", ["sthlm_peters"]],
      ] },
    ],
  },
  "stockholm/ralambshovsparkens-parklek-marieberg": {
    titel: "Rålambshovsparkens parklek – öppettider och plaskdamm",
    ingress: "Rålambshovsparkens parklek på Smedsuddsvägen 6 är en bemannad lekplats. Den har öppet måndag–fredag 9–17 och lördagar 10–15 jämna veckor. Inne i lekstugan finns toalett med skötbord.",
    avsnitt: [
      { id: "jul", rubrik: "Öppettider i jul och nyår", stycken: [
        ["Den 16 december är parkleken öppen 13–17. Den är stängd 24, 25 och 26 december, 31 december och 1 januari 2027. Telefon: 076-120 80 07.", ["sthlm_ralambshov"]],
      ] },
      { id: "ute", rubrik: "Ute och inne", stycken: [
        ["Ute finns klätterställningar, gungor, skateramp, studsmatta, rutschkanor, sandlåda, lekhus och en liten konstgräsplan. Man kan spela pingis, bordshockey, fotboll och innebandy, och det finns dockteater. Personalen lånar ut racketar, klubbor och bollar, cyklar från vår till höst och pulkor och hjälmar på vintern.", ["sthlm_ralambshov"]],
        ["I lekstugan finns pingis, airhockey, sällskapsspel och en kafédel. Entrén är steglös, och toaletten rymmer en elrullstol. På begäran tar personalen fram hjälpmedel som sele-gunga och sandleksaker.", ["sthlm_ralambshov"]],
      ] },
      { id: "plaskdamm", rubrik: "Plaskdammen", stycken: [
        ["Plaskdammen är 235 kvadratmeter och cirka 20 centimeter djup. Den har vatten vecka 21–34, och hundar får inte vara där.", ["sthlm_plaskdamm"]],
      ] },
    ],
    status: "Parklek · mån–fre 9–17",
    redskapFranKommun: true, // stadens lista skiljer sig från öppna kartdata (ingen linbana där)
  },
  "kavlinge/piratlekplatsen-sjobo": {
    titel: "Piratlekplatsen på Barsebäckstrand – grill och toaletter",
    h1: "Piratlekplatsen på Barsebäckstrand (Sjöbo)",
    ingress: "Piratlekplatsen ligger på Barsebäckstrand, det gamla Sjöbobadet i Kävlinge kommun. Den är byggd som ett strandat skepp med linor, gungor, klätterlek och karusell, och intill finns grillplats och tillgänglighetsanpassade toaletter.",
    avsnitt: [
      { id: "strand", rubrik: "Grill, toaletter och strand", stycken: [
        ["Vid lekplatsen finns grillplats med bänkar, en sandplan med mål och nät och toaletter som är tillgänglighetsanpassade. Stranden är just nu inte tillgänglig med rullstol eftersom rampen är trasig. Vid stenpiren finns hundbad.", ["kavlinge_strand"]],
      ] },
      { id: "historia", rubrik: "Från Sjöbobadet till Barsebäckstrand", stycken: [
        ["Kävlinge kommun köpte det så kallade Sjöbobadet 1977. Platsen heter i dag Barsebäckstrand och har under senare år fått lekplatsen med pirattema.", ["kavlinge_1977"]],
        ["Kommunen har nästan 40 lekplatser, och fel anmäls via kommunens lekplatssida.", ["kavlinge_lek"]],
      ] },
    ],
  },
  "uppsala/frodeparken": {
    titel: "Frodeparken i Uppsala – tillgänglig lekplats med kompisgunga",
    h1: "Lekplatsen i Frodeparken, Uppsala",
    ingress: "Frodeparken på Salagatan 49B är en park från 1930-talet med lekplats och blomplanteringar. Lekplatsen är tillgänglighetsanpassad och belyst, enligt Uppsala kommuns öppna data.",
    avsnitt: [
      { id: "skotsel", rubrik: "Tillsyn och felanmälan", stycken: [
        ["Kommunens personal ser till lekplatsen varje vecka, och den besiktas en gång om året. Fel lämnas via kommunens felanmälan.", ["uppsala_lek", "uppsala_fel", "uppsala_frode"]],
      ] },
    ],
  },
};

// ---------------------------------------------------------------- länssidor (spår A)
export const LAN = {
  orebro: {
    titel: (n) => `Lekplatser i Örebro län – ${n} st och Örebros temalekar`,
    ingress: "Örebro kommun ansvarar själv för omkring 170 lekplatser och bygger om flera under 2026.",
    avsnitt: [
      { id: "orebro-kommun", rubrik: "Örebro kommuns lekplatsanläggningar", stycken: [
        ["Under 2026 bygger Örebro kommun om lekplatserna i Brunnsparken, Rostaparkerna, Marieberg och Örnsköldsparken. Lundbyparken, med temat sand och vatten och en klätterställning formad som ett skepp, var klar våren 2026.", ["orebro_lek", "orebro_lundby"]],
        ["Till utflyktsmålen hör Hagen temalek med bondgårdstema och en riktig gammal traktor, och Örnsroparken med lekbäck, vattenpumpar och en åtta meter hög rutschkana.", ["orebro_hagen", "orebro_ornsro"]],
      ] },
    ],
    lankar: [["orebro", "Lekplatser i Örebro kommun"]],
  },
  stockholm: {
    titel: () => "Lekplatser i Stockholms län – kommun för kommun",
    ingress: "Kommunerna i länet beskriver sina lekplatser olika. Nacka anger ett antal, Stockholm har bemannade parklekar och Täby, Huddinge och Upplands Väsby lyfter fram natur- och temalekplatser.",
    avsnitt: [
      { id: "kommunerna", rubrik: "Vad kommunerna själva berättar", lista: [
        ["Nacka", "Cirka 100 lekplatser som kommunen ansvarar för, alla säkerhetsbesiktigade varje år. Många har tema, till exempel cirkus i Rudsjöparken.", ["nacka_lek", "nacka_skotsel", "nacka_sickla"]],
        ["Stockholm", "Bemannade parklekar, till exempel Rålambshovsparkens parklek, som har öppet vardagar 9–17 och plaskdamm vecka 21–34.", ["sthlm_ralambshov", "sthlm_plaskdamm"]],
        ["Vallentuna", "Nya Åbyholmsparken invigdes sommaren 2025, och Haga naturlekplats har linbana.", ["vallentuna_abyholm", "vallentuna_haga"]],
        ["Täby", "Skogsleken i Byleparken är naturinspirerad och byggd för barn 1–9 år. Vattentornsleken i Ensta har pilkojor, balanslek och rutschkana i en barkslänt.", ["taby_skogsleken", "taby_vattentorn"]],
        ["Huddinge", "Visättra naturlekplats har redskap och möbler främst i trä, lekhus och djurskulpturer.", ["huddinge_visattra"]],
        ["Upplands Väsby", "Barnens Wäsby Verkstäder i Vilundaparken har ortens industrihistoria som tema, och temalekplatsen Tidsresan byggs i Runby.", ["vasby_verkstader", "vasby_tidsresan"]],
      ] },
    ],
    lankar: [["vallentuna", "Lekplatser i Vallentuna"], ["nacka", "Lekplatser i Nacka"], ["stockholm", "Lekplatser i Stockholm"]],
  },
  jamtland: {
    titel: () => "Lekplatser i Jämtlands län – Östersund och alla kommuner",
    ingress: "Flest finns i Östersund, där kommunen själv har ett 60-tal lekplatser.",
    avsnitt: [
      { id: "ostersund", rubrik: "Lekplatser i Östersund", stycken: [
        ["Östersunds kommun lyfter fram Hornsberg på Frösön, med cykeltema och studsmattor i marknivå, och Badhusparken och Lövbergaparken, som båda har tillgängliga redskap. Postvägens lekplats i Brunflo öppnade igen efter upprustning i maj 2025. Lekplatserna snöröjs inte på vintern.", ["ostersund_lek"]],
      ] },
    ],
    lankar: [["ostersund", "Lekplatser i Östersund"]],
  },
};

// ---------------------------------------------------------------- temasidan /temalekplatser/ (spår B)
export const TEMA = {
  boverket: [
    ["Boverket beskriver lekotoper som lekmiljöer där utformningen i första hand bygger på naturbaserade lösningar, och nämner Örebro kommun som förebild. Naturmiljöer kallas där okodade: de talar inte om för barnen hur de ska leka, och just därför blir leken friare än bland färdiga redskap.", ["boverket_lekotoper"]],
  ],
  natur: { id: "naturlekplatser-exempel", rubrik: "Naturlekplatser som kommunerna själva beskriver", lista: [
    ["Haga naturlekplats, Vallentuna", "I skogen vid Sturevägen 37B, med naturtema, gungor, balanslek, linbana, karusell, sandlåda, fjädergungor och lekhus.", ["vallentuna_haga"]],
    ["Gottsundagipens naturlek, Uppsala", "Öppnade i juni 2026. Stora stenar och stockar att klättra på, pinnar för kojbygge, sandlek, lekskulpturer i trä, linbana, lekkök, naturstigar och vindskydd.", ["uppsala_gottsunda", "uppsala_gottsunda_ny"]],
    ["Varbergaskogen, Örebro", "Fantasigläntan har stockar att balansera på, och Sagostigen slutar vid en groddamm. Barnen uppmuntras att bygga kojor.", ["orebro_varbergaskogen"]],
    ["Visättra naturlekplats, Huddinge", "Redskap och möbler främst i trä, lekhus och djurskulpturer på ett underlag av grus, bark och gräs.", ["huddinge_visattra"]],
    ["Lekplats Kotten, Kungälv", "I Fontins naturområde vid Svarte mosse, med snidade trädjur, ett fågelbo och en hinderbana.", ["kungalv_kotten"]],
    ["Skogsleken i Byleparken, Täby", "Naturinspirerad lekplats för barn mellan 1 och 9 år, med spänger ut i sumpskogen intill.", ["taby_skogsleken"]],
    ["Vattentornsleken, Täby", "I skogen vid vattentornet i Ensta: pilkojor, balanslek och en rutschkana i en barkslänt.", ["taby_vattentorn"]],
    ["Klimatleken, Lund", "I Höjeådalens naturreservat, med lekmiljöer i naturmaterial, en koja och en linbana.", ["lund_klimatleken"]],
    ["Azaleadalens naturlek, Göteborg", "Formad som en skogsstig där barn i olika åldrar leker och lär sig om naturen.", ["gbg_hitta"]],
    ["Skogsleken i Wendelsbergsparken, Härryda", "Längs elljusspåret väster om Stortjärn i Mölnlycke. Alla redskap är i massivt trä från kommunens egna träd.", ["harryda_wendelsberg"]],
  ] },
  teman: { id: "fler-teman", rubrik: "Temalekplatser i fler kommuner", lista: [
    ["Helsingborg", "Ett 20-tal lekplatser med tema, bland andra Dinosaurielekan vid Fredriksdal, Djungellekan i Oceanhamnen, Medeltidslekan i Slottshagen, Rymdlekan och Blå lekan med undervattenstema.", ["helsingborg_lek"]],
    ["Västerås", "Strand i Stadsparken, rymden i Bäckby, sagor på Himlahöjden och Tomas Tranströmers poesi i Poesiparken.", ["vasteras_lek"]],
    ["Nacka", "Cirkus i Rudsjöparken, den förtrollade skogen på Ekudden, fåglar i Sickla Park, djungel på Vikdalsvägen, båtar på Båthöjden och villastaden i Knut Wallenbergsparken.", ["nacka_sickla", "nacka_fisksatra"]],
    ["Halmstad", "Djungel i Norre katts park, bronsålder i Albinsros, fysik i Oskarström, hav och strand på Östra stranden och ett sjörövarskepp i Tylösand.", ["halmstad_lek"]],
    ["Örebro", "Bondesamhället i Hagen temalek, vatten i Örnsroparken och, från 2026, folkpark i Brunnsparken.", ["orebro_hagen", "orebro_ornsro", "orebro_lek"]],
    ["Lund och Kävlinge", "Lantbrukslekan i Stångbys nya Byaparken (2024) och Piratlekplatsen på Barsebäckstrand, byggd som ett strandat skepp.", ["lund_stangby", "kavlinge_strand"]],
    ["Upplands Väsby och Kungsbacka", "Barnens Wäsby Verkstäder har ortens industrihistoria som tema, och Tidsresan byggs i Runby. Kungsbacka har temalekplatsen Fågel, fisk eller mittemellan vid Borgmästarlekplatsen.", ["vasby_verkstader", "vasby_tidsresan", "kungsbacka_lek"]],
  ] },
  sakerhet: { id: "sakerhet", rubrik: "Säkerhet: vem ansvarar och vilka regler gäller?", stycken: [
    ["Det är ägaren av lekplatsen och redskapen som ansvarar för att plan- och bygglagens krav följs, och det är normalt fastighetsägaren, till exempel kommunen eller en skola. Ansvaret kan lämnas över till någon annan, men då ska det stå i arrende- eller hyresavtalet.", ["boverket_krav", "konsumentverket_lek"]],
    ["Enligt plan- och bygglagen (8 kap. 15 §) ska lekplatser underhållas så att risken för olycksfall begränsas, och underhållet av skydd mot olyckor bedöms strängare än annat underhåll. Fasta lekredskap på en tomt ska utformas och placeras så att risken för skador begränsas, och under redskap där barn kan falla ska underlaget vara stötdämpande (Boverkets föreskrifter BFS 2024:13, 5 kap. 2 §).", ["boverket_krav", "boverket_tomt"]],
    ["Konsumentverket har tillsyn över produktsäkerhetslagen, som också gäller lekredskap oavsett när de tillverkades. De europeiska standarderna SS-EN 1176 för lekredskap och SS-EN 1177 för stötdämpande underlag är det vanliga sättet att visa att redskapen är säkra. Enligt europastandarderna, som Boverket hänvisar till, bör kontrollen ske i tre nivåer: löpande okulär kontroll, funktionskontroll varje månad eller kvartal och en årlig säkerhetsbesiktning av någon med särskild kompetens.", ["boverket_psl", "konsumentverket_lek"]],
    ["Byggnadsnämnden i kommunen har tillsyn över lekplatserna. Så här gör några kommuner i praktiken: Göteborg besiktar sina 290 lekplatser varje år och lagar trasiga redskap inom tio arbetsdagar, och i Västerås ska ett farligt fel vara åtgärdat dagen efter anmälan.", ["boverket_tillsyn", "gbg_skotsel", "vasteras_lek"]],
  ] },
};