# Sökdata – närmasteskyddsrum.se

Insamlat 2026-12-09. Sajten har aldrig varit publicerad, så Search Console saknar data. Underlag:

1. **Googles sökordsplanerare** (`nischranking.csv`, `sokordsdata`, nov 2026): `skyddsrum` 3 600 sökningar/mån, nischen totalt cirka 4 320/mån. Toppmånad mars 2026, säsongsfaktor 2,2 (beredskapsdebatt, provlarm).
2. **Google autocomplete** (suggestqueries, hl=sv, gl=se, 2026-12-09, egen user agent, 1,1 s mellan anrop). Visar att frågan finns, inte hur stor den är. Förslagen är något vinklade mot Skåne (där anropen gjordes ifrån).
   - `skyddsrum <kommunnamn>`: 218 av 229 testade kommuner gav förslaget tillbaka (missar främst namn med bindestreck och några småkommuner). Även kommuner utan skyddsrum söks (`skyddsrum orust`, `skyddsrum vilhelmina`).
   - `skyddsrum <stadsdel/tätort>`: se `ort-efterfragan.json` (byggs av skriptet, används för att välja vilka stadsdelar som får egen sida).

## Styrande sökord per sida

| Sida | Huvudsökord | Varianter ur autocomplete |
|---|---|---|
| Startsidan `/` | närmaste skyddsrum, skyddsrum nära mig | skyddsrum nära mig karta, hitta skyddsrum, hitta närmaste skyddsrum, mitt närmaste skyddsrum, närmaste skyddsrum till mig, skyddsrum karta, skyddsrumskarta, skyddsrum karta sverige, skyddsrum app |
| Kommunsidor `/<kommun>/` | skyddsrum <kommun> | skyddsrum <kommun> karta, närmaste skyddsrum <kommun>, skyddsrum i <kommun>, skyddsrumskarta <kommun>, hur många skyddsrum finns det i <kommun> |
| Stadsdelssidor `/<kommun>/<stadsdel>/` | skyddsrum <stadsdel> | skyddsrum södermalm stockholm, skyddsrum östermalm, skyddsrum vasastan, skyddsrum frölunda/majorna/eriksberg göteborg, skyddsrum limhamn/västra hamnen malmö, skyddsrum rosendal/sunnersta/gamla uppsala, skyddsrum enskede, skyddsrum jakobsberg |
| Länssidor `/lan/<län>/` | skyddsrum <län> | hubb för kommunerna; små kommuner (1–4 skyddsrum) är avsnitt här |
| `/kommuner/` | antal skyddsrum per kommun | skyddsrum per kommun, skyddsrumsplatser per invånare |
| `/kommuner-utan-skyddsrum/` | skyddsrum <kommun utan skyddsrum> | skyddsrum orust, skyddsrum vilhelmina, skyddsrum tanum … (18 kommuner som avsnitt) |
| `/skyddsrum-i-sverige/` | hur många skyddsrum finns det i sverige | skyddsrum sverige antal, hur många skyddsrumsplatser finns det i sverige, hur många får plats i skyddsrum, stora skyddsrum, största skyddsrum |
| `/hesa-fredrik/` | hesa fredrik test 2026 | hesa fredrik signaler, hesa fredrik hur ofta, hesa fredrik test datum, vma signal, vma test, viktigt meddelande till allmänheten test, flyglarm ljud, flyglarm sverige, vma i mobilen |
| `/vad-ska-man-ha-med-sig-till-skyddsrum/` | vad ska man ha med sig till skyddsrum | vad ska man ha i skyddsrum, skyddsrum husdjur, skyddsrum för djur, skyddsrum toalett, skyddsrum utrustning |
| `/sa-fungerar-ett-skyddsrum/` | hur fungerar ett skyddsrum | hur öppnas skyddsrum, skyddsrum 48 timmar, skyddsrum skylt, skyddsrum symbol, skyddsrum ventilation, skyddsrum nödutgång, skyddsrum vad är det, skyddsrum vad gäller |
| `/skyddsrum-ny-lag-fastighetsagare/` | skyddsrum ny lag | skyddsrum nya regler, skyddsrum fastighetsägare, skyddsrum fastighetsägarens ansvar, skyddsrum brf/bostadsrättsförening, skyddsrum hyresrätt, skyddsrum villa, skyddsrum tillsyn, skyddsrum besiktning, skyddsrum egen kontroll, skyddsrum länsstyrelsen, skyddsrum vems ansvar, kommunens ansvar skyddsrum |

## Konkurrens (känd)
- MCF:s egen skyddsrumskarta (mcf.se/skyddsrumskarta, ArcGIS) tar etta på "skyddsrum", "skyddsrumskarta". Vi slår den inte på varumärkessökningar (`skyddsrumskarta mcf/msb`); vi vinner på listor i HTML (adress, platser, vägbeskrivning), jämförelser per kommun och stadsdel och snabbt verktyg på mobil.
- Kommunernas egna sidor om skyddsrum (ofta bara länk till MCF:s karta).

## Medvetet utelämnat (ingen egen sida)
- `krislåda`, `krisberedskap hemma lista`, `om krisen eller kriget kommer`: annat ämne (hemberedskap) – nämns och länkas till krisinformation.se i guiderna, ingen egen sida (ett ämne per domän).
- `skyddsrum till salu`, `skyddsrum köpa`, `skyddsrum entreprenör`, `skyddsrumsspecialisten`: kommersiell intention, inget vi har data för.
- `skyddsrum finland/norge/helsingfors/ukraina`: utanför Sverige.
