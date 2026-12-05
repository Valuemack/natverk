// Fasta uppgifter från förstahandskällor som sidorna räknar med. Varje block har källa och kontrolldatum.
// Ändra bara här när källan ändras; sidorna räknar fram allt annat själva.

/** Skatteverket: energiskatt och koldioxidskatt i kr per liter (bensin MK1, diesel MK1). Perioderna stämda mot källan 2026-12-03. */
export const SKATT = {
  kalla: "https://www.skatteverket.se/foretag/skatterochavdrag/punktskatter/energiskatter/skattesatserochvissabelopp.4.15532c7b1442f256bae5e56.html",
  sankning: "https://www.skatteverket.se/foretag/skatterochavdrag/punktskatter/nyheterinompunktskatter/2026/nyheterinompunktskatter/tillfalligtsanktkoldioxidskattpabensinochdiesel.5.3129d65419ef1497c06893.html",
  kontrollerad: "2026-12-03",
  perioder: [
    { fran: "2026-01-01", till: "2026-04-30", bensin: { energi: 1.52, co2: 3.27 }, diesel: { energi: 1.15, co2: 2.811 } },
    { fran: "2026-05-01", till: "2026-06-30", bensin: { energi: 0.70, co2: 3.27 }, diesel: { energi: 0.831, co2: 2.811 } },
    { fran: "2026-07-01", till: "2026-09-30", bensin: { energi: 0.70, co2: 0.87 }, diesel: { energi: 0.831, co2: 0.411 } },
    { fran: "2026-10-01", till: "2026-11-30", bensin: { energi: 1.52, co2: 0.87 }, diesel: { energi: 1.15, co2: 0.411 } },
    { fran: "2026-12-01", till: "2026-12-31", bensin: { energi: 1.52, co2: 3.27 }, diesel: { energi: 1.15, co2: 2.811 } },
    { fran: "2027-01-01", till: null, bensin: { energi: 1.62, co2: 3.27 }, diesel: { energi: 1.231, co2: 2.815 } },
  ],
};
export const periodFor = (d) => SKATT.perioder.find((p) => p.fran <= d && (!p.till || p.till >= d)) ?? null;
export const periodFore = (p) => SKATT.perioder[SKATT.perioder.indexOf(p) - 1] ?? null;
export const nastaPeriod = (d) => SKATT.perioder.find((p) => p.fran > d) ?? null;
export const punkt = (s) => s.energi + s.co2;

/** Mervärdesskattelagen (2023:200): 25 % (9 kap. 2 §), punktskatterna ingår i beskattningsunderlaget (8 kap. 13 §). */
export const MOMS = { sats: 0.25, kalla: "https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/mervardesskattelag-2023200_sfs-2023-200/" };

/** Energimyndigheten, värmevärden: kWh per liter (fordonsgas kWh per kg). Kontrollerad 2026-11-25. */
export const ENERGI = {
  kalla: "https://www.energimyndigheten.se/statistik/ovrig-energistatistik/varmevarden-och-densiteter/",
  kontrollerad: "2026-11-25",
  bensin95: 8.94, bensin98: 8.94, diesel: 9.8, e85: 6.59, hvo100: 9.44, biogas: 13.8,
};

/** Lag (2017:1201) om reduktion av växthusgasutsläpp från bensin och diesel, 5 §, och förordning (2025:589). Procent. Kontrollerad 2026-11-25. */
export const REDUKTION = {
  lag: "https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/lag-20171201-om-reduktion-av-vaxthusgasutslapp_sfs-2017-1201/",
  energimyndigheten: "https://www.energimyndigheten.se/klimat/transporter/reduktionsplikt/",
  kontrollerad: "2026-11-25",
  nivaer: [
    { ar: "2018", bensin: 2.6, diesel: 19.3, not: "införd 1 juli 2018" },
    { ar: "2020", bensin: 4.2, diesel: 21 },
    { ar: "2021", bensin: 6, diesel: 26 },
    { ar: "2022", bensin: 7.8, diesel: 30.5 },
    { ar: "2023", bensin: 7.8, diesel: 30.5 },
    { ar: "2024", bensin: 6, diesel: 6, not: "sänkt från 1 januari" },
    { ar: "2025", bensin: 10, diesel: 10, not: "10 % från 1 juli" },
    { ar: "2026", bensin: 10, diesel: 10 },
    { ar: "2027–2030", bensin: 10, diesel: 10, not: "beslutad nivå" },
  ],
};

/**
 * Drivkraft Sverige, "Årsmedelspriser motorbränslen": pumppris på bemannad station med skatt och moms, kr/l.
 * [år, 95, varav skatt och moms, diesel, varav skatt och moms]. Avläst ur tabellversionen (arkiverad 2021-07-31). Kontrollerad 2026-11-27.
 */
export const DRIVKRAFT = {
  kalla: "https://drivkraftsverige.se/fakta-statistik/priser/",
  arkiv: "https://web.archive.org/web/20210731034619/https://drivkraftsverige.se/statistik/priser/mer-prisstatistik/arsmedelpriser-motorbransle/",
  rader: [
    [1960, 0.74, 0.42, 0.58, 0.33], [1965, 0.77, 0.51, 0.61, 0.35], [1970, 0.84, 0.59, 0.67, 0.41], [1971, 0.96, 0.68, 0.77, 0.48],
    [1972, 0.96, 0.68, 0.74, 0.48], [1973, 1.04, 0.71, 0.82, 0.48], [1974, 1.33, 0.75, 0.55, 0.05], [1975, 1.37, 0.78, 0.5, 0.06],
    [1976, 1.55, 0.83, 0.59, 0.06], [1977, 1.59, 0.84, 0.6, 0.06], [1978, 1.81, 1.01, 0.66, 0.06], [1979, 2.14, 1.1, 0.98, 0.07],
    [1980, 2.88, 1.46, 1.48, 0.13], [1981, 3.48, 1.64, 1.84, 0.25], [1982, 3.86, 1.7, 2.33, 0.36], [1983, 4.07, 1.71, 2.52, 0.42],
    [1984, 4.14, 1.86, 2.85, 0.53], [1985, 4.57, 2.33, 3.05, 0.53], [1986, 4.01, 2.19, 2.3, 0.53], [1987, 4.02, 2.3, 2.57, 0.76],
    [1988, 4.28, 2.58, 2.67, 0.88], [1989, 4.59, 2.64, 3.22, 1.03], [1990, 6.29, 4.06, 4.78, 1.9], [1991, 6.45, 4.26, 5.16, 2.29],
    [1992, 6.26, 4.2, 4.92, 2.24], [1993, 7.67, 5.41, 6.02, 2.99], [1994, 7.52, 5.42, 7.06, 4.23], [1995, 7.57, 5.55, 6.8, 4.25],
    [1996, 7.87, 5.77, 6.55, 4.34], [1997, 8.27, 6.02, 6.65, 4.46], [1998, 8.1, 6.09, 6.3, 4.46], [1999, 8.4, 6.11, 6.66, 4.5],
    [2000, 9.57, 6.38, 8.44, 4.61], [2001, 9.52, 6.4, 8.7, 4.78], [2002, 9.37, 6.49, 8.41, 4.8], [2003, 9.46, 6.6, 7.95, 4.77],
    [2004, 10.05, 6.8, 8.66, 5.06],
  ],
};

/** SCB, KPI/Levnadskostnadsindex, årsmedel (juli 1914 = 100), tabell KPILevindexAr. Kontrollerad 2026-11-27. */
export const KPI = {
  kalla: "https://www.statistikdatabasen.scb.se/pxweb/sv/ssd/START__PR__PR0101__PR0101A/KPILevindexAr/",
  bas: 2025,
  varden: {
    1960: 407, 1965: 487, 1970: 605, 1971: 650, 1972: 689, 1973: 735, 1974: 808, 1975: 887, 1976: 979, 1977: 1090, 1978: 1200, 1979: 1286,
    1980: 1461, 1981: 1638, 1982: 1778, 1983: 1937, 1984: 2092, 1985: 2246, 1986: 2341, 1987: 2440, 1988: 2582, 1989: 2748,
    1990: 3036, 1991: 3319, 1992: 3395, 1993: 3553, 1994: 3631, 1995: 3723, 1996: 3740, 1997: 3760, 1998: 3754, 1999: 3772,
    2000: 3809, 2001: 3902, 2002: 3986, 2003: 4063, 2004: 4078, 2005: 4097, 2006: 4152, 2007: 4244, 2008: 4390, 2009: 4378,
    2010: 4434, 2011: 4550, 2012: 4590, 2013: 4588, 2014: 4580, 2015: 4578, 2016: 4623, 2017: 4706, 2018: 4798, 2019: 4884,
    2020: 4908, 2021: 5014, 2022: 5434, 2023: 5898, 2024: 6065, 2025: 6107,
  },
};
export const iDagensPengar = (v, ar) => (v != null && KPI.varden[ar] ? (v * KPI.varden[KPI.bas]) / KPI.varden[ar] : null);

/**
 * OKQ8, "Prishistorik företag" (xlsx på okq8.se/foretag/priser/): listpris inkl. moms per dag 2007-08-01–2026-11-26.
 * Sammanställt ur filen 2026-11-27: prisändringar per år för 95 och diesel, och per veckodag (mån–sön) [antal, varav upp, varav ned].
 */
export const OKQ8_HISTORIK = {
  kalla: "https://www.okq8.se/foretag/priser/",
  fran: "2007-08-01", till: "2026-11-26",
  andringarPerAr: {
    b95: { 2008: 133, 2009: 153, 2010: 85, 2011: 91, 2012: 99, 2013: 105, 2014: 99, 2015: 114, 2016: 113, 2017: 103, 2018: 111, 2019: 111, 2020: 119, 2021: 116, 2022: 190, 2023: 159, 2024: 151, 2025: 119, 2026: 160 },
    diesel: { 2008: 142, 2009: 152, 2010: 81, 2011: 67, 2012: 84, 2013: 95, 2014: 79, 2015: 111, 2016: 102, 2017: 85, 2018: 109, 2019: 105, 2020: 108, 2021: 101, 2022: 213, 2023: 178, 2024: 138, 2025: 122, 2026: 175 },
  },
  snittAndring: {
    b95: { 2008: 0.15, 2009: 0.13, 2010: 0.12, 2011: 0.14, 2012: 0.13, 2013: 0.13, 2014: 0.12, 2015: 0.13, 2016: 0.13, 2017: 0.12, 2018: 0.13, 2019: 0.14, 2020: 0.14, 2021: 0.14, 2022: 0.32, 2023: 0.19, 2024: 0.16, 2025: 0.16, 2026: 0.32 },
    diesel: { 2008: 0.21, 2009: 0.13, 2010: 0.12, 2011: 0.15, 2012: 0.12, 2013: 0.13, 2014: 0.11, 2015: 0.13, 2016: 0.13, 2017: 0.12, 2018: 0.13, 2019: 0.12, 2020: 0.13, 2021: 0.14, 2022: 0.38, 2023: 0.23, 2024: 0.21, 2025: 0.19, 2026: 0.47 },
  },
  veckodag: {
    b95: [[523, 298, 225], [468, 223, 245], [412, 179, 233], [493, 245, 248], [468, 267, 201], [2, 2, 0], [5, 3, 2]],
    diesel: [[519, 282, 237], [434, 215, 219], [414, 185, 229], [477, 242, 235], [441, 243, 198], [4, 3, 1], [5, 3, 2]],
  },
};
