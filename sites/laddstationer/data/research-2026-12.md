# Faktaresearch laddstationerna.se – december 2026

Allt nedan lästes 2026-12-09 om inget annat anges. Format: uppgift – källa – läst datum.
Texten är sammanfattad med egna ord. Där något inte gick att belägga står "kunde inte beläggas".
Sidor som svarade 403 (blockerade) har inte kringgåtts.

---

## A. Öppna datakällor för laddstationer i Sverige

### A1. NOBIL
- NOBIL-data är licensierad CC BY 4.0 (licensgivare Enova). Licenstexten ska läsas innan data används. – https://info.nobil.no/api – 2026-12-09
- API-nyckel krävs. Den beställs via info.nobil.no/api och skickas ut per e-post på måndagar, onsdagar och fredagar. Någon avgift nämns inte. – https://info.nobil.no/api – 2026-12-09
- API-dokumentation: version 3 (PDF "API_NOBIL_Documentation_v3_20260816.pdf"), endpoint search_apiVer3.php. Det finns också en sida för realtid ("Sanntid"), men den beskrivs inte närmare. – https://info.nobil.no/api – 2026-12-09
- Svenska data ingår. Energimyndigheten förvaltar "Nobil Sweden". Danmark, Finland och Island tas bort ur API:t från oktober 2025. – https://info.nobil.no/ och https://info.nobil.no/nyheter/138-tesla-stations-in-sweden – 2026-12-09
- Energimyndigheten skriver att all Nobil-data är öppen och kostnadsfri, att licensen är CC-BY-4.0 och att man registrerar sig för en nyckel på info.nobil.no/api. Sidan uppdaterades senast 2022-06-01. – https://www.energimyndigheten.se/klimat/transporter/laddinfrastruktur/registrera-din-laddstation/utvecklare/ – 2026-12-09
- Operatörer skickar statiska och dynamiska data till Nobil via OCPI (2.1.1, 2.2 eller 2.2.1, där 2.2.1 rekommenderas). Registreringen är gratis. Sidan uppdaterades 2026-04-23. – https://www.energimyndigheten.se/klimat/transporter/laddinfrastruktur/registrera-din-laddstation/registrera-din-laddstation-i-databasen-nobil/ – 2026-12-09

### A2. Nationell åtkomstpunkt (NAP) enligt AFIR art. 20
- Rättsligt ansvar: enligt SFS 2024:460 § 10 ska Trafikverket se till att data görs tillgängliga genom den nationella åtkomstpunkten (AFIR art. 20.4). Enligt § 9 har Transportstyrelsen tillsyn över art. 20.2–20.3. Enligt § 12 är Energimyndigheten IDRO (art. 20.1). Förordningen trädde i kraft 2024-06-30. – https://www.svenskforfattningssamling.se/sites/default/files/sfs/2024-06/SFS2024-460.pdf – 2026-12-09
- I praktiken pekar Energimyndigheten ut Nobil. I en utlysning från 2025-05-14 krävs att laddstationen ansluts via OCPI "mot den nationella accesspunkten, i Sveriges fall databasen Nobil". – https://www.energimyndigheten.se/49a18b/globalassets/utlysningar/regionala-elektrifieringspiloter/fullstandig-utlysningstext-nyetablering-och-uppgradering-av-publika-laddningsstationer.pdf – 2026-12-09
- IDRO-sidan säger att Energimyndigheten för ett register över CPO-koder som byggs på uttag ur Nobil, och att Nobil levererar dynamiska data via OCPI. Excelregister för CPO- och eMSP-ID går att ladda ner. Sidan uppdaterades 2026-10-19. – https://www.energimyndigheten.se/en/climate/charging-infrastructure-in-sweden/identification-registration-organisation-idro/ – 2026-12-09
- Trafikverkets sida om öppna data (API, Datex II, Lastkajen) tar inte upp laddpunkter. Startsidan för trafficdata.se nämner inte heller laddpunkter, AFIR eller Nobil. – https://www.trafikverket.se/e-tjanster/hamta-data-fran-trafikverket/ och https://www.trafficdata.se/ – 2026-12-09
- **Kunde inte beläggas:** att det finns ett öppet, nyckelfritt svenskt NAP-flöde för laddpunkter i DATEX II. Den enda åtkomst som har kunnat beläggas är Nobils API, och det kräver nyckel.
- Format: AFIR-texten nämner inte DATEX II. Genomförandeförordning (EU) 2025/655 (https://eur-lex.europa.eu/eli/reg_impl/2025/655/oj/eng) reglerar enligt sekundära källor DATEX II via NAP från 2026-04-14, men EUR-Lex-texten gick inte att läsa. Datumet och kravet är därför **inte belagda från primärkällan**.

### A3. Antal publika laddpunkter (Energimyndigheten / ELIS / elbilsstatistik.se)
- Energimyndigheten anger under rubriken "Statistik november 2026" 10 695 publika laddstationer och 67 749 "anslutningar för laddning". Sidan definierar inte "anslutning" (det kan vara uttag/kontakter snarare än laddpunkter) och anger ingen källa. Den ger inga siffror per län eller kommun. Sidan uppdaterades 2026-12-07. – https://www.energimyndigheten.se/klimat/transporter/laddinfrastruktur/ – 2026-12-09
- Mobility Sweden anger 68 666 publika laddpunkter på 9 749 laddstationer i slutet av juni 2026 (+549 under juni). Mobility Sweden ska anges som källa. Pressmeddelande 2026-07-01. – https://via.tt.se/pressmeddelande/4463869/elbilarna-gar-framat-pa-en-avvaktande-personbilsmarknad – 2026-12-09
- Mobility Sweden-releaserna för oktober och november 2026 innehåller inga laddpunktssiffror. – https://via.tt.se/pressmeddelande/4664062/elbilsrekord-i-november – 2026-12-09
- elbilsstatistik.se (ELIS/Power Circle) svarade 404 både med och utan www. **Kunde inte beläggas:** aktuell ELIS-siffra, siffror per län/kommun och licens. Energimyndigheten har tagit över den svenska Nobil-förvaltningen från Power Circle (uppgiften finns bara i sekundärkälla).

### A4. Öppna data direkt från operatörer
- AFIR art. 20.3 kräver att varje operatör inrättar ett API med kostnadsfri och obegränsad tillgång till statiska och dynamiska data, och att API:t anmäls till den nationella åtkomstpunkten. – AFIR (se C1) – 2026-12-09
- **Kunde inte beläggas:** något öppet, nyckelfritt flöde från Tesla, Ionity, Mer eller Vattenfall InCharge för Sverige. Ionity har ett formulär för open data-förfrågningar (UK) på https://www.ionity.eu/open-data-request, alltså ingen öppen endpoint. Tesla.com svarade 403.

### A5. Open Charge Map
- Användarbidragen data är licensierad CC BY 4.0. Importerad tredjepartsdata omfattas av leverantörens egen upphovsrätt. Synlig källhänvisning krävs. – https://openchargemap.org/site/develop – 2026-12-09
- API-nyckel (gratis att registrera under "my apps") förväntas vid regelbunden användning och krävs vid maxresults > 250. Upprepade anrop utan nyckel kan blockeras (inlägg 2020-08-31). – https://community.openchargemap.org/t/api-keys-are-now-required/161 – 2026-12-09
- Uppgiften att anonym åtkomst helt stängdes i april 2026 finns bara i tredjepartskälla. **Kunde inte beläggas.**

---

## B. Priser för publik laddning i Sverige (operatörernas egna sidor)

Alla priser är kr/kWh inkl. moms enligt respektive sida. Ingen av sidorna anger något giltighetsdatum om inget annat sägs.

- **IONITY:** Direct (ad hoc, utan app) 6,09. IONITY Go (app) 5,79. Motion 65 kr/mån + 4,34 (årsvariant 540 kr/år + 4,51). Power 136 kr/mån + 3,47 (årsvariant 1 140 kr/år + 3,61). Sidan kallar priserna "minimipriser", säger att de kan ändras när som helst och att priset vid stationen kan vara högre. Blockeringsavgift nämns inte. (Sidan märker inte varje siffra tydligt. Koppling plan↔pris gjordes efter ordningsföljd.) – https://www.ionity.eu/se/laddnatverk/tillgang-och-betalning – 2026-12-09
- **Tesla Supercharger:** tesla.com svarade 403 (blockerat, inte kringgått). **Kunde inte beläggas** från Teslas egen sida. Enligt sökträffar på Teslas platssidor varierar priset per station och tid.
- **Mer:** För registrerade kunder är snabbladdningen tidsstyrd med "från"-priser: natt 22–07 från 3,40, låg belastning 11–16 och 20–22 från 4,68, hög belastning 07–11 och 16–20 från 5,10. Drop-in (kort i app eller terminal) har fast pris dygnet runt, men beloppet står inte på sidan. Mer Energy kostar 79 kr/mån och ger 20 % rabatt, ingen bindningstid. Fullständigt listpris visas bara i Mer Connect-appen. Blockeringsavgift nämns inte. – https://se.mer.eco/laddstationer/priser/ – 2026-12-09
- **Vattenfall InCharge:** Egna snabbladdare har tidsstyrda priser, och priset beror på effekt och tid på dygnet. Utan abonnemang eller månadsavgift. Den enda siffran är en uppskattning från artikel 2023-12-21 (cirka 4,50 kr/kWh för typisk publik laddning), som troligen är inaktuell. **Aktuellt pris kunde inte beläggas** (visas bara i appen). – https://incharge.vattenfall.se/kunskapshubb/artiklar/priserna-pa-vara-laddstationer – 2026-12-09
- **E.ON Drive – ad hoc (Direct):** "från"-priser: AC < 45 kW från 4,95, snabb < 100 kW från 5,59, ultrasnabb 100–400 kW från 6,19. Start- eller blockeringsavgift nämns inte. – https://www.edri.com/sv-se/tariffs – 2026-12-09
- **E.ON Drive Public-appen:** Member 0 kr/mån: AC 4,45, DC från 5,03. Plus 59 kr/mån (kampanj, ord. 109) med 20 kWh ingående: AC 4,39, DC från 4,99. Premium 129 kr/mån (kampanj, ord. 249) med 50 kWh ingående: AC 4,29, DC från 4,79. Kampanjerna gäller t.o.m. 2026-12-31. – https://www.edri.com/sv-se/app – 2026-12-09
- **Recharge:** Normalladdare upp till 22 kW 5,99. Snabb upp till 150 kW och ultrasnabb upp till 400 kW 6,49. Med Recharge Move (79 kr/mån) 4,49 på snabb och ultrasnabb. Priset beror på laddarens maxeffekt och på aktiveringssätt. Blockeringsavgift nämns inte. – https://rechargeinfra.com/se/priser/ – 2026-12-09
- **OKQ8 (egna laddare):** 150–200 kW 5,69 (även via kortläsare). 50 kW 5,44 (app/webb/företagskort). Sidan säger att lokala avvikelser kan förekomma. Blockeringsavgift nämns inte. – https://www.okq8.se/elbilsladdning/kostnad-ladda-elbil/ – 2026-12-09
- **Circle K (egna laddare, 300–400 kW):** 6,69 via app och vid engångsbetalning. Roaming hos Mer: AC 6,59, DC 7,09, DC > 150 kW 7,49. Roaming hos Ionity > 150 kW 6,96. Separat Extra-pris anges inte. Blockeringsavgift och datum nämns inte. – https://www.circlek.se/laddning/priser – 2026-12-09
  - Obs: Mers sida visar andra partnerpriser för Circle K (7,10/7,50/7,90). Lita på Circle K:s egen sida.
- **Allego (Sverige):** Ad hoc: AC 6,25, DC upp till 50 kW och upp till 400 kW 6,30. Allego Smart (gratis app): AC 6,25, DC 6,00. Allego Plus (€9,99/mån): AC 6,25, DC 4,40. Sidan säger att överstayavgifter "kan tillkomma" beroende på laddtyp och plats, men anger inga belopp. (Den svenska kolumnen identifierades efter ordningsföljd, så den bör dubbelkollas.) – https://www.allego.eu/pricing/ – 2026-12-09

---

## C. Belagda fakta till guider

### C1. AFIR – förordning (EU) 2023/1804 (svensk version, EUT L 234, 22.9.2023)
Källa för hela C1: https://www.regeringen.se/contentassets/cbe907c2143647ed8df206c9e3d5a020/europaparlamentets-fororodning-eu-20231804.pdf – läst 2026-12-09
- Förordningen gäller från 2024-04-13 (art. 26).
- Art. 5.1: Alla publika laddpunkter ska erbjuda engångsladdning (ad hoc). Publika laddpunkter som anläggs från 2024-04-13 ska ta emot elektronisk betalning via minst ett av följande: a) kortläsare, b) kontaktlös enhet som kan läsa betalkort, c) (bara < 50 kW) internetbaserad lösning, t.ex. QR-kod.
- Art. 5.1 tredje stycket: Från 2027-01-01 ska alla publika laddpunkter ≥ 50 kW längs TEN-T-vägnätet eller på trygga och säkra parkeringsområden ha kortläsare eller kontaktlös kortläsning. Det gäller även laddpunkter som anlagts före 2024-04-13. En terminal får betjäna flera laddpunkter i en pool. Kravet gäller inte gratis laddning.
- Art. 5.2: Vid automatisk autentisering ska användaren alltid kunna välja ad hoc-laddning i stället.
- Art. 5.3: Priserna ska vara rimliga, lätta och tydliga att jämföra, transparenta och icke-diskriminerande.
- Art. 5.4: Vid ≥ 50 kW ska ad hoc-priset baseras på pris per kWh. En användningsavgift per minut får tas ut för att undvika att platsen blockeras. Pris per kWh och eventuell minutavgift ska visas vid stationen innan laddningen startar. Vid < 50 kW ska alla priskomponenter visas i ordningen kWh, minut, laddtillfälle, övrigt. Kraven gäller laddpunkter anlagda från 2024-04-13.
- Art. 5.7: Senast 2024-10-14 ska alla publika laddpunkter vara digitalt uppkopplade.
- Art. 5.8: Laddpunkter anlagda efter 2024-04-13 eller renoverade efter 2024-10-14 ska klara smart laddning.
- Art. 5.10: Senast 2025-04-14 ska alla publika DC-laddpunkter ha fast kabel.
- Art. 3.4 a (TEN-T stomvägnät, lätta fordon): laddpooler i varje färdriktning med högst 60 km mellanrum.
  - Senast 2025-12-31: minst 400 kW per pool och minst en laddpunkt ≥ 150 kW.
  - Senast 2027-12-31: minst 600 kW per pool och minst två laddpunkter ≥ 150 kW.
- Art. 3.4 b (TEN-T övergripande vägnät; den svenska versionen skriver av misstag "stomvägnät" i led b), 60 km:
  - 2027-12-31: längs minst 50 % av vägnätet minst 300 kW och minst en laddpunkt ≥ 150 kW.
  - 2030-12-31: minst 300 kW och minst en laddpunkt ≥ 150 kW.
  - 2035-12-31: minst 600 kW och minst två laddpunkter ≥ 150 kW.
- Art. 3.1: Nationellt mål vid varje årsskifte från 2024: minst 1,3 kW publik effekt per registrerad elbil och minst 0,80 kW per laddhybrid.
- Art. 3.7–3.9: Undantag på vägar med låg trafik (ÅDT < 8 500 och < 3 000). Med ÅDT < 3 000 får avståndet vara upp till 100 km.
- Art. 20.2: Senast 2025-04-14 ska operatörer kostnadsfritt tillgängliggöra statiska data (bl.a. position, kontakttyp, effekt, öppettider) och dynamiska data (driftstatus, tillgänglighet, ad hoc-pris, om elen är 100 % förnybar).
- Art. 20.3: API med kostnadsfri och obegränsad åtkomst.
- Art. 20.4: Senast 2024-12-31 ska medlemsstaterna göra datan öppet tillgänglig via nationella åtkomstpunkter.
- Art. 20.5: EU-gemensam åtkomstpunkt senast 2026-12-31.

### C2. Snittpris på el för hushåll (SCB, halvårsstatistik, första halvåret 2026)
Källa: SCB tabell "Priser på el för hushåll … halvår" (EN0301), uttag via SCB:s öppna API – https://api.scb.se/OV0104/v1/doris/sv/ssd/START/EN/EN0301/EN0301A/SSDHalvarElHus (webbtabell: https://www.statistikdatabasen.scb.se/pxweb/sv/ssd/START__EN__EN0301__EN0301A/SSDHalvarElHus/) – läst 2026-12-09
- Totalpriset omfattar handelspris, nätpris, elskatt och moms. Kategorin 5 000–14 999 kWh/år, 2026H1: handelspris 97,76, nätpris 77,01, elskatt 36,00, moms 52,69, **totalpris 263,47 öre/kWh**. (2025H2: 239,84.)
- Kategorin 2 500–4 999 kWh/år, 2026H1: **totalt 330,38 öre/kWh** (handel 101,60, nät 126,70, skatt 36,00, moms 66,08).
- Kategorin ≥ 15 000 kWh/år, 2026H1: **totalt 234,26 öre/kWh** (handel 94,42).
- Tabellen täcker 2014H2–2026H1. Enligt SCB:s tabellförteckning uppdaterades den 2026-09-28.

### C3. Energiskatt på el 2026 (Skatteverket)
- Generell skattesats 2026: **36,0 öre/kWh** exkl. moms. 2025 var den 43,9 öre/kWh. – https://www.skatteverket.se/foretag/skatterochavdrag/punktskatter/energiskatter/skattpael – 2026-12-09
- Hushåll och tjänstesektor i vissa kommuner i norra Sverige (bl.a. hela Norrbotten, Västerbotten och Jämtland) får avdrag med 9,6 öre/kWh. – samma källa – 2026-12-09
- Sänkningen gällde från 1 januari 2026 (Skatteverkets nyhet "Sänkt skatt på el 1 januari 2026"). – https://www.skatteverket.se/foretag/skatterochavdrag/punktskatter/nyheterinompunktskatter/2025/nyheterinompunktskatter/sanktskattpael1januari2026.5.1522bf3f19aea8075ba96f.html – titeln sedd i sökresultat 2026-12-09, sidan har inte lästs i sin helhet

### C4. Laddtid och laddkurva, och laddning i vanligt eluttag
- Polestar: laddhastigheten avtar ju närmare fullt batteriet kommer. De sista 20 % (80–100 %) i ett vanligt litiumjonbatteri kan ta lika lång tid som de första 80 %. Artikel 2024-04-29. – https://www.polestar.com/us/news/how-we-charged-a-polestar-in-10-minutes/ – 2026-12-09
- Volvo (svensk sida): batteriet snabbladdas först till cirka 80 %, sedan går laddningen långsammare för att skydda batteriets livslängd. Sidan svarade 403 vid direktläsning, så uppgiften bygger bara på sökträffens utdrag. **Den är inte fullt verifierad.** – https://www.volvocars.com/se/cars/electrification/charging-your-volvo/public/ – 2026-12-09
- **Kunde inte beläggas** från myndighet: en förklaring av laddkurvan från Energimyndigheten, Trafikverket, Konsumentverket eller Elsäkerhetsverket.
- Elsäkerhetsverket avråder från att ladda elbil i vanligt Schuko-vägguttag. Sådana uttag är inte gjorda för regelbunden, långvarig hög last, och laddning där kan över tid ge brandrisk. Risken beror på strömstyrka, hur länge och hur ofta man laddar samt elanläggningens utförande och skick. En korrekt installerad laddbox rekommenderas. Sidan uppdaterades 2026-10-19. – https://elsakerhetsverket.se/privatpersoner/din-elanlaggning/bygga-och-renovera/installation-av-elbilsladdare – 2026-12-09
- Elsäkerhetsverket: laddning i korrekt installerad laddpunkt (laddbox eller laddstolpe) innebär mycket låg risk. Följ tillverkarens instruktioner för laddkabeln. Om tillverkaren anger "endast tillfälligt bruk" gäller det. Ägaren ansvarar för drift, underhåll och kontroll av elanläggningen. Senast publicerad 2026-06-01. – https://elsakerhetsverket.se/privatpersoner/din-elanlaggning/bygga-och-renovera/installation-av-elbilsladdare/sakerhetsrisker-vid-laddning-av-elbilar – 2026-12-09
- Råden att begränsa till 8–10 A, inte använda förlängningssladd och ladda under uppsikt vid tillfällig laddning förekommer i Elsäkerhetsverkets material enligt sökträffar (broschyren "Ladda elbilen" och en nyhet 2023 om stugan). Sidorna kunde inte läsas direkt (404/PDF-lista). **Inte verifierat** från läst primärtext.

### C5. Antal laddbara bilar
- Redan känt (Trafikanalys 2025: 432 709 elbilar). Ingen ny research gjordes.

---

## D. Kompletteringar under granskningen 2026-12-09

- **Eviny:** Snabbladdning 6,29 kr/kWh, normalladdning 4,59 kr/kWh, under "Våra laddningspriser" på startsidan. Moms, startavgift och minutavgift nämns inte. Aktuellt pris per station visas i appen Bilkraft; med en biltillverkares app eller bricka gäller tillverkarens priser. – https://eviny.se/ – 2026-12-09
- **Virta:** virta.global och virta.global/sv anger inga svenska priser. – 2026-12-09
- **Aimo Park / Aimo Charge:** aimopark.se anger inget laddpris. Aimo Charge-nyheten "Flexibla kWh-tariffer" (2026-09-17) visar exempelpriser 3,95/5,25/4,50 kr/kWh efter tid på dygnet och skriver att de är exempel och kan anpassas per anläggning. Inte en publik prislista. – https://www.aimocharge.se/om-aimocharge/nyheter/flexibla-kwh-tariffer/ – 2026-12-09
- **Tesla** (tesla.com/sv_se/supercharger) och **ICA** (ica.se) svarade 403. Inte kringgått.
- **Trafikanalys, Kvalitetsdeklaration Fordon i län och kommuner 2025** (publicerad 2026-02-12): variabeln Län/kommun "avser var ägaren är folkbokförd eller var företaget är registrerat". Leasingavtal på minst ett år registreras i vägtrafikregistret. – https://www.trafa.se/globalassets/statistik/vagtrafik/fordon/2026/kvalitetsdeklaration-fordon-i-lan-och-kommuner-2025.pdf – 2026-12-09
