// Resmål med egen sökefterfrågan (seo/sokord.md, avsnitt 2: "laddstationer sälen", "laddplats/snabbladdare ullared
// (gekås)", "laddstationer åre", "vemdalen", "gränna"). Beslutet där: inga egna URL:er, utan ett avsnitt på
// kommunsidan. Texten är skriven för varje resmål för sig; alla antal, effekter och avstånd räknas ur stationerna i
// OpenStreetMap, så avsnittet följer datan. Står en ort inte längre i datan visas inget avsnitt.
import { ST, sorteraStationer, narmasteDc, avstandKm, tal, lista, ortFor } from "./site.js";

const iOrt = (ort, kommun) => sorteraStationer(ST.filter((e) => ortFor(e) === ort && e.kommun === kommun));
const kw = (e) => (e.extra.maxKw ? `${e.extra.maxKw} kW` : "effekt ej angiven");
const ops = (st) => [...new Set(st.map((e) => e.kedja).filter(Boolean))];
const mitt = (st) => ({ lat: st.reduce((s, e) => s + e.lat, 0) / st.length, lon: st.reduce((s, e) => s + e.lon, 0) / st.length });
const narmastDcUtanfor = (st, ort) => narmasteDc(mitt(st), 1, (e) => ortFor(e) === ort)[0] ?? null;
const starkast = (st) => st.filter((e) => e.extra.dc && e.extra.maxKw).sort((a, b) => b.extra.maxKw - a.extra.maxKw)[0] ?? null;

const RESMAL = {
  falkenberg: () => {
    const st = iOrt("Ullared", "Falkenberg");
    if (!st.length) return null;
    const gekas = st.filter((e) => /Gekås/.test(e.namn));
    const nd = narmastDcUtanfor(st, "Ullared");
    return {
      id: "ullared", rubrik: "Ladda i Ullared",
      stycken: [
        `I Ullared finns ${st.length} registrerade laddstationer${gekas.length ? `, varav ${gekas.length} vid varuhuset Gekås (${lista(gekas.map(kw))})` : ""}. ${st.some((e) => e.extra.dc) ? "" : "Ingen av dem är en snabbladdare, så räkna med att ladda medan bilen står parkerad under besöket. "}${nd ? `Närmaste snabbladdare är ${nd.e.namn} i ${nd.e.ort ?? nd.e.kommun}, cirka ${tal(nd.km)} km fågelvägen, med ${kw(nd.e)}.` : ""}`,
      ],
    };
  },
  "malung-salen": () => {
    const st = iOrt("Sälen", "Malung-Sälen");
    if (!st.length) return null;
    const dc = st.filter((e) => e.extra.dc), s = starkast(st);
    const skid = st.filter((e) => /Skistar|Lindvallen|Tandådalen|Skilodge/.test(e.namn));
    return {
      id: "salen", rubrik: "Laddstationer i Sälen",
      stycken: [
        `Sälen har ${st.length} registrerade laddstationer, och ${dc.length} av dem är snabbladdare${s ? `. Kraftigast är ${s.namn} med ${s.extra.maxKw} kW` : ""}. Operatörerna är ${lista(ops(st))}.`,
        skid.length ? `Vid skidanläggningarna finns ${skid.length === 1 ? "en station" : `${skid.length} stationer`} för normalladdning (${lista(skid.map((e) => `${e.namn}, ${kw(e)}`))}). Där passar det att ladda över natten eller under skiddagen, medan snabbladdarna längs Sälenvägen är till för påfyllning på vägen dit och hem.` : null,
      ].filter(Boolean),
    };
  },
  are: () => {
    const are = iOrt("Åre", "Åre"), duved = iOrt("Duved", "Åre");
    if (!are.length) return null;
    const dcA = are.filter((e) => e.extra.dc);
    const mer = are.filter((e) => e.kedja === "Mer");
    return {
      id: "are-by", rubrik: "Ladda i Åre by och Duved",
      stycken: [
        `I själva Åre by finns ${are.length} registrerade laddstationer. ${dcA.length ? `${dcA.length === 1 ? "Den enda snabbladdaren" : `De ${dcA.length} snabbladdarna`} är ${lista(dcA.map((e) => `${e.namn} (${kw(e)})`))}; resten är för normalladdning.` : "Ingen av dem är en snabbladdare."}${mer.length >= 2 ? ` Mer driver ${mer.length} av stationerna i byn.` : ""}`,
        // Avståndet räknas från Duveds mittpunkt till byns snabbladdare, samma mått som i listan överst på sidan.
        duved.length ? `I Duved, cirka ${tal(dcA.length ? avstandKm(mitt(duved), dcA[0]) : avstandKm(mitt(are), mitt(duved)))} km fågelvägen från ${dcA.length ? dcA[0].namn : "Åre by"}, finns ${duved.length} stationer till${duved.some((e) => e.extra.dc) ? "" : ", ingen av dem snabbladdare"}. Bland dem finns ${lista(duved.slice(0, 3).map((e) => e.namn))}.` : null,
      ].filter(Boolean),
    };
  },
  harjedalen: () => {
    const v = iOrt("Vemdalen", "Härjedalen"), f = iOrt("Funäsdalen", "Härjedalen");
    if (!v.length && !f.length) return null;
    const beskriv = (st) => lista(st.map((e) => `${e.namn} (${kw(e)})`));
    return {
      id: "fjallen", rubrik: "Ladda i Vemdalen och Funäsdalen",
      stycken: [
        v.length ? `Vemdalen har ${v.length} registrerade laddstationer, ${v.filter((e) => e.extra.dc).length} av dem snabbladdare: ${beskriv(v)}.` : null,
        f.length ? `I Funäsdalen finns ${f.length}: ${beskriv(f)}.${starkast(f) && starkast(v) && starkast(f).extra.maxKw < starkast(v).extra.maxKw ? ` Den kraftigaste snabbladdaren där ger ${starkast(f).extra.maxKw} kW, mot ${starkast(v).extra.maxKw} kW i Vemdalen.` : ""}` : null,
      ].filter(Boolean),
    };
  },
  jonkoping: () => {
    const st = iOrt("Gränna", "Jönköping");
    if (!st.length) return null;
    const nd = narmastDcUtanfor(st, "Gränna");
    return {
      id: "granna", rubrik: "Laddstationer i Gränna",
      stycken: [
        `Gränna har ${st.length} registrerade laddstationer${st.some((e) => e.extra.dc) ? "" : ", alla för normalladdning"}: ${lista(st.map((e) => `${e.namn} (${kw(e)})`))}.${nd ? ` Närmaste snabbladdare är ${nd.e.namn} i ${nd.e.ort ?? nd.e.kommun}, cirka ${tal(nd.km)} km fågelvägen.` : ""}`,
      ],
    };
  },
  angelholm: () => {
    const flyg = sorteraStationer(ST.filter((e) => e.kommun === "Ängelholm" && /flygplats|airport/i.test(e.namn)));
    const tag = ST.filter((e) => e.kommun === "Ängelholm" && /järnvägsstation|resecentrum/i.test(e.namn));
    if (!flyg.length) return null;
    const nd = narmastDcUtanfor(flyg, "__ingen__");
    return {
      id: "flygplatsen", rubrik: "Ladda vid Ängelholms flygplats",
      stycken: [
        `Vid flygplatsen i ${ortFor(flyg[0])} finns ${flyg.length} registrerade laddstationer: ${lista(flyg.map((e) => `${e.namn} (${kw(e)}${e.kedja ? `, ${e.kedja}` : ""})`))}. ${flyg.some((e) => e.extra.dc) ? "" : "Alla är för normalladdning, vilket passar när bilen står parkerad under resan. "}${(() => { const u = flyg.reduce((t, e) => t + (e.extra.uttag ?? 0), 0); const max = Math.max(0, ...ST.filter((e) => e.kommun === "Ängelholm" && !flyg.includes(e)).map((e) => e.extra.uttag ?? 0)); return u >= 10 ? `Tillsammans har de ${u} registrerade uttag${flyg.every((e) => e.extra.kontakter.typ2) ? " med Typ 2" : ""}${u > max ? ", fler än på någon annan laddplats i kommunen" : ""}. ` : ""; })()}${nd ? `Närmaste snabbladdare är ${nd.e.namn} i ${nd.e.ort ?? nd.e.kommun}, cirka ${tal(nd.km)} km fågelvägen.` : ""}`,
        tag.length ? `Vid järnvägsstationen i Ängelholm finns ${tag.length === 1 ? `en station, ${tag[0].namn} (${kw(tag[0])})` : `${tag.length} stationer`}, för den som pendlar vidare med tåg.` : null,
        (() => {
          const ph = sorteraStationer(ST.filter((e) => e.kommun === "Ängelholm" && /^P-hus/i.test(e.namn)));
          return ph.length >= 2 ? `I centrum står ${ph.length} av stationerna i parkeringshus: ${lista(ph.map((e) => `${e.namn.replace(/ \(.*\)$/, "")} (${kw(e)}${e.extra.uttag ? `, ${e.extra.uttag} uttag` : ""})`))}${ops(ph).length === 1 ? `, alla drivna av ${ops(ph)[0]}` : ""}. Där betalar du normalt även för parkeringen.` : null;
        })(),
      ].filter(Boolean),
    };
  },
  gotland: () => {
    const v = sorteraStationer(ST.filter((e) => e.kommun === "Gotland" && /Visby|Visborg/.test(ortFor(e))));
    if (v.length < 4) return null;
    const dc = v.filter((e) => e.extra.dc), kund = v.filter((e) => e.extra.kund);
    const alla = ST.filter((e) => e.kommun === "Gotland");
    const hotell = v.filter((e) => /[Hh]otel|[Ss]tugby|[Hh]otell/.test(e.namn));
    return {
      id: "visby", rubrik: "Laddstationer i Visby",
      stycken: [
        `I Visby finns ${v.length} av öns ${alla.length} registrerade laddstationer. ${dc.length ? `${dc.length === 1 ? `Den enda snabbladdaren i staden är ${dc[0].namn} med ${kw(dc[0])}` : `${dc.length} av dem är snabbladdare`}; resten är för normalladdning.` : "Ingen av dem är snabbladdare."} ${kund.length ? `${kund.length} är märkta som bara för kunder${hotell.length ? ", bland annat vid hotell och stugbyar" : ""}${hotell.length ? ` som ${lista(hotell.slice(0, 3).map((e) => e.namn))}` : ""}.` : ""}`,
        (() => { const ovr = [...new Set(alla.filter((e) => e.extra.dc && !v.includes(e)).map((e) => ortFor(e)))]; return ovr.length ? `${dc.length ? `Snabbladdarna i Visby är ${lista(dc.map((e) => `${e.namn} (${kw(e)})`))}. ` : ""}Utanför staden finns snabbladdare i ${lista(ovr)}.` : null; })(),
      ],
    };
  },
  torsby: () => {
    // Skidorterna i norra Klarälvdalen: Branäs, Långberget och Hovfjället.
    const ski = sorteraStationer(ST.filter((e) => e.kommun === "Torsby" && /Branäs|Långberget|Hovfjäll/i.test(e.namn)));
    if (ski.length < 3) return null;
    const branas = ski.filter((e) => /Branäs/.test(e.namn));
    const dc = sorteraStationer(ST.filter((e) => e.kommun === "Torsby" && e.extra.dc));
    const nd = narmasteDc(mitt(branas.length ? branas : ski), 1)[0];
    const uttag = ski.reduce((s, e) => s + (e.extra.uttag ?? 0), 0);
    return {
      id: "skidorterna", rubrik: "Ladda vid Branäs, Långberget och Hovfjället",
      stycken: [
        `Vid skidorterna i kommunens norra del finns ${ski.length} registrerade laddstationer med sammanlagt ${uttag} uttag. ${branas.length ? `Branäsgruppen har ${branas.length} av dem: ${lista(branas.map((e) => `${e.namn.replace(/ \(Branäsgruppen\)$/, "")} med ${kw(e)}${e.extra.uttag ? ` och ${e.extra.uttag} uttag` : ""}`))}.` : ""}${ski.length > branas.length ? ` Vid Långberget och Hovfjället står ${lista(ski.filter((e) => !branas.includes(e)).map((e) => `${e.namn.replace(/ \(.*\)$/, "")}${e.kedja ? ` (${e.kedja})` : ""} med ${kw(e)}`))}.` : ""}`,
        `${ski.some((e) => e.extra.dc) ? "Laddarna vid skidorterna är mest för normalladdning" : "Alla laddare vid skidorterna är för normalladdning"}, så de passar när bilen står under dagen eller natten. ${nd ? `Närmaste snabbladdare från Branäs är ${nd.e.namn} i ${nd.e.ort ?? nd.e.kommun}, cirka ${tal(nd.km)} km fågelvägen, med ${kw(nd.e)}.` : ""} ${dc.length ? `I hela kommunen finns ${dc.length === 1 ? "en snabbladdare" : `${dc.length} snabbladdare`}: ${lista(dc.map((e) => `${e.namn} i ${e.ort ?? e.kommun} (${kw(e)})`))}.` : ""}`,
      ],
    };
  },
  goteborg: () => {
    const alla = ST.filter((e) => e.kommun === "Göteborg");
    const ge = sorteraStationer(alla.filter((e) => e.kedja === "Göteborg Energi"));
    if (ge.length < 10) return null;
    const uttag = ge.reduce((t, e) => t + (e.extra.uttag ?? 0), 0);
    const stora = [...ge].filter((e) => e.extra.uttag).sort((x, y) => y.extra.uttag - x.extra.uttag).slice(0, 3);
    return {
      id: "goteborg-energi", rubrik: "Göteborg Energis laddplatser i staden",
      stycken: [
        `Det kommunägda Göteborg Energi driver ${ge.length} av de ${alla.length} registrerade laddstationerna i Göteborg, med sammanlagt ${tal(uttag)} angivna uttag. ${ge.filter((e) => e.extra.dc).length} av dem är snabbladdare. De största ligger i stadsdelarna: ${lista(stora.map((e) => `${e.namn.replace(/^Göteborg Energi /, "")} i ${ortFor(e)} (${e.extra.uttag} uttag)`))}.`,
      ],
    };
  },
  hoganas: () => {
    const he = sorteraStationer(ST.filter((e) => e.kommun === "Höganäs" && e.kedja === "Höganäs Energi"));
    const kulla = sorteraStationer(ST.filter((e) => e.kommun === "Höganäs" && (ortFor(e) === "Mölle" || /Kullaberg/i.test(e.namn))));
    if (he.length < 5) return null;
    const orter = [...new Set(he.map((e) => ortFor(e)))];
    const kwSet = [...new Set(he.map(kw))];
    const dc = ST.filter((e) => e.kommun === "Höganäs" && e.extra.dc);
    return {
      id: "hoganas-energi", rubrik: "Höganäs Energis laddare och Kullaberg",
      stycken: [
        `Höganäs Energi driver ${he.length} av kommunens ${ST.filter((e) => e.kommun === "Höganäs").length} registrerade laddstationer, spridda över ${orter.length} orter: ${lista(orter)}. Alla är registrerade för ${lista(kwSet)}, och de flesta har ${he.filter((e) => e.extra.uttag === 2).length >= he.length / 2 ? "två uttag" : "ett fåtal uttag"}. Störst är ${lista(he.filter((e) => e.extra.uttag >= 4).map((e) => `${e.namn.replace(/ \(Höganäs Energi\)$/, "")} (${e.extra.uttag} uttag)`))}.`,
        kulla.length ? `Ute på Kullahalvön finns ${kulla.length} laddstationer i och kring Mölle: ${lista(kulla.map((e) => `${e.namn.replace(/ \(.*\)$/, "")} (${kw(e)}${e.kedja ? `, ${e.kedja}` : ""})`))}. ${dc.length ? `Snabbladdning finns bara inne i Höganäs, där kommunen själv har ${dc.length === 1 ? "en snabbladdare" : `${dc.length} snabbladdare`} på ${lista([...new Set(dc.map(kw))])}.` : ""}` : null,
      ].filter(Boolean),
    };
  },
  varnamo: () => {
    const kom = sorteraStationer(ST.filter((e) => e.kommun === "Värnamo" && e.kedja === "Värnamo kommun"));
    const dc = sorteraStationer(ST.filter((e) => e.kommun === "Värnamo" && e.extra.dc));
    if (dc.length < 3) return null;
    const utom = [...new Set(kom.map((e) => ortFor(e)).filter((o) => o !== "Värnamo"))];
    const bas = dc.filter((e) => /Bredastensvägen/i.test(`${e.namn} ${e.gatuadress ?? ""} ${e.extra.gataNara ?? ""}`));
    return {
      id: "snabbladdning-varnamo", rubrik: "Snabbladdning i Värnamo",
      stycken: [
        `${dc.every((e) => ortFor(e) === "Värnamo") ? `Alla ${dc.length} snabbladdare i kommunen står i Värnamo tätort` : `Kommunens ${dc.length} snabbladdare är`}: ${lista(dc.map((e) => `${e.namn} (${kw(e)})`))}.${bas.length >= 2 ? ` ${bas.length} av dem ligger vid Bredastensvägen.` : ""} Kraftigast är ${starkast(dc)?.namn ?? dc[0].namn} med ${kw(starkast(dc) ?? dc[0])}.`,
        kom.length ? `Kommunen driver själv ${kom.length} laddstationer för normalladdning${utom.length ? `, bland annat i ${lista(utom)}` : ""}.${(() => { const ensam = utom.filter((o) => ST.filter((e) => e.kommun === "Värnamo" && ortFor(e) === o).every((e) => e.kedja === "Värnamo kommun")); return ensam.length ? ` I ${lista(ensam)} är kommunens laddare de enda som finns registrerade.` : ""; })()}` : null,
      ].filter(Boolean),
    };
  },
  solna: () => {
    const arena = sorteraStationer(ST.filter((e) => e.kommun === "Solna" && (ortFor(e) === "Arenastaden" || /Råsta/i.test(e.namn))));
    if (arena.length < 2) return null;
    const n = ST.filter((e) => e.kommun === "Solna").length, utanKw = ST.filter((e) => e.kommun === "Solna" && !e.extra.maxKw).length;
    return {
      id: "arenastaden", rubrik: "Ladda vid Arenastaden",
      stycken: [
        `Kring Arenastaden och Råsta finns ${arena.length} registrerade laddstationer: ${lista(arena.map((e) => `${e.namn} (${kw(e)}${e.extra.uttag ? `, ${e.extra.uttag} uttag` : ""})`))}. ${arena.some((e) => e.extra.dc) ? `${arena.filter((e) => e.extra.dc).length === 1 ? "En av dem är snabbladdare" : `${arena.filter((e) => e.extra.dc).length} av dem är snabbladdare`}, vilket är ovanligt i Solna.` : ""}`,
        `För ${utanKw} av kommunens ${n} stationer saknas uppgift om effekt i kartan, så kontrollera laddaren i operatörens app innan du åker dit.`,
      ],
    };
  },
  smedjebacken: () => {
    const kom = ST.filter((e) => e.kommun === "Smedjebacken" && e.kedja === "Smedjebackens Kommun");
    const skola = kom.filter((e) => /skola|förskola/i.test(e.namn));
    if (kom.length < 3) return null;
    const byar = [...new Set(kom.map((e) => ortFor(e)).filter((o) => o !== "Smedjebacken"))];
    const dc = ST.filter((e) => e.kommun === "Smedjebacken" && e.extra.dc);
    const ensam = byar.filter((o) => ST.filter((e) => e.kommun === "Smedjebacken" && ortFor(e) === o).every((e) => e.kedja === "Smedjebackens Kommun"));
    return {
      id: "kommunens-laddare", rubrik: "Kommunens egna laddare i byarna",
      stycken: [
        `Smedjebackens kommun står själv som operatör för ${kom.length} av laddstationerna${skola.length ? `, och ${skola.length} av dem ligger vid skolor och förskolor` : ""}. De finns i ${lista(byar)}${kom.some((e) => ortFor(e) === "Smedjebacken") ? " och i centralorten" : ""}.${ensam.length ? ` I ${lista(ensam)} är kommunens laddare de enda som finns registrerade.` : ""}`,
        `Kommunens laddare är registrerade för ${lista([...new Set(kom.map(kw))])}, alltså laddning över flera timmar. ${dc.length ? `Snabbladdning finns ${dc.length === 1 ? `på ett ställe i kommunen, ${dc[0].namn} (${kw(dc[0])})` : `på ${dc.length} ställen i kommunen`}.` : "Någon snabbladdare finns inte registrerad i kommunen."}`,
      ],
    };
  },
  ostersund: () => {
    const flyg = sorteraStationer(ST.filter((e) => e.kommun === "Östersund" && /flygplats|airport/i.test(e.namn)));
    if (!flyg.length) return null;
    return {
      id: "flygplatsen", rubrik: "Ladda vid Åre Östersund Airport",
      stycken: [
        `På Frösön finns ${flyg.length} registrerade laddstationer med flygplatsen i namnet: ${lista(flyg.map((e) => `${e.namn} (${kw(e)})`))}. ${flyg.some((e) => e.extra.dc) ? `${flyg.filter((e) => e.extra.dc).length === 1 ? "En av dem är snabbladdare" : `${flyg.filter((e) => e.extra.dc).length} av dem är snabbladdare`}, resten är för normalladdning medan bilen står parkerad.` : "Alla är för normalladdning medan bilen står parkerad."}`,
      ],
    };
  },
};

/** Avsnitt om resmål för en kommun med egen sida, eller null. */
export const resmalFor = (k) => RESMAL[k.slug]?.() ?? null;
