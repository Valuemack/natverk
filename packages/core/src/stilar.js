// Layoutprofil per sajt (nyckel = site.tema). Innehållet är detsamma, men varje sajt får
// eget sidskal (sidhuvud, meny, sidfot), egen typografi och egna varianter av svarsrutan,
// listorna och rubrikerna – så att sajterna inte ser ut som samma mall med olika färg.
//   skal:   list | centrerad | band | sido | kompakt | tidning
//   typ:    sans | humanist | serif | bok | geometrisk | teknisk | rund
//   svar:   kant | ruta | topp | citat | bubbla | ram
//   lista:  kort | rutnat | rader | numrerad | zebra
//   rubrik: ingen | linje | stapel | versal | ornament | prick
//   fot:    rad | kolumner | centrerad | mork
//   smula:  avgränsare i brödsmulorna
//   bredd:  innehållets maxbredd i px
//   logga:  true = sajten har public/logga.webp och favicon-*.png (skript: packages/core/scripts/loggor.mjs)
export const STANDARD = { skal: "list", typ: "sans", svar: "kant", lista: "kort", rubrik: "ingen", fot: "rad", smula: "›", bredd: 860, logga: false };

export const STILAR = {
  kalender:  { skal: "tidning",   typ: "serif",      svar: "citat",  lista: "rader",    rubrik: "linje",    fot: "centrerad", smula: "/", bredd: 780, logga: true },
  apotek:    { skal: "list",      typ: "humanist",   svar: "ruta",   lista: "rutnat",   rubrik: "stapel",   fot: "kolumner",  smula: "›", bredd: 940, logga: true },
  vard:      { skal: "band",      typ: "sans",       svar: "topp",   lista: "rader",    rubrik: "prick",    fot: "mork",      smula: "→", bredd: 980, logga: true },
  bibliotek: { skal: "centrerad", typ: "bok",        svar: "citat",  lista: "kort",     rubrik: "ornament", fot: "centrerad", smula: "·", bredd: 800, logga: true },
  vatten:    { skal: "kompakt",   typ: "rund",       svar: "bubbla", lista: "rutnat",   rubrik: "ingen",    fot: "mork",      smula: "›", bredd: 1000, logga: true },
  loppis:    { skal: "sido",      typ: "serif",      svar: "ram",    lista: "zebra",    rubrik: "versal",   fot: "rad",       smula: "/", bredd: 900, logga: true },
  skola:     { skal: "centrerad", typ: "rund",       svar: "ruta",   lista: "numrerad", rubrik: "prick",    fot: "kolumner",  smula: "›", bredd: 880, logga: true },
  vuxen:     { skal: "sido",      typ: "humanist",   svar: "topp",   lista: "rader",    rubrik: "linje",    fot: "mork",      smula: "→", bredd: 920, logga: true },
  bensin:    { skal: "kompakt",   typ: "teknisk",    svar: "ram",    lista: "zebra",    rubrik: "versal",   fot: "kolumner",  smula: "/", bredd: 1040, logga: true },
  sim:       { skal: "band",      typ: "geometrisk", svar: "bubbla", lista: "kort",     rubrik: "stapel",   fot: "rad",       smula: "·", bredd: 900, logga: true },
  pollen:    { skal: "list",      typ: "geometrisk", svar: "citat",  lista: "numrerad", rubrik: "ornament", fot: "mork",      smula: "→", bredd: 840, logga: true },
  trafik:    { skal: "band",      typ: "teknisk",    svar: "ruta",   lista: "zebra",    rubrik: "linje",    fot: "centrerad", smula: "›", bredd: 1020, logga: true },
  natur:     { skal: "kompakt",   typ: "humanist",     svar: "topp",   lista: "rutnat",   rubrik: "prick",    fot: "rad",       smula: "/", bredd: 960, logga: true },
  jour:      { skal: "sido",      typ: "sans",       svar: "kant",   lista: "numrerad", rubrik: "versal",   fot: "centrerad", smula: "›", bredd: 900, logga: true },
  namnsdag:  { skal: "tidning",   typ: "bok",        svar: "ram",    lista: "kort",     rubrik: "stapel",   fot: "kolumner",  smula: "·", bredd: 820, logga: true },
};

export const stilFor = (tema) => ({ ...STANDARD, ...(STILAR[tema] ?? {}) });

// <head>-taggar för ikonerna: den gamla vektor-faviconen för sajter utan egen logga, annars PNG i flera storlekar.
export const ikonLankar = (tema) => stilFor(tema).logga
  ? `<link rel="icon" href="/favicon-48.png" sizes="48x48" type="image/png"><link rel="icon" href="/favicon-192.png" sizes="192x192" type="image/png"><link rel="apple-touch-icon" href="/apple-touch-icon.png">`
  : `<link rel="icon" href="/favicon.svg" type="image/svg+xml">`;

// CSS-variabler och klasser på <body> som styr skal, typografi och komponentvarianter (se stilar.css).
export const stilVar = (site) => {
  const s = stilFor(site.tema ?? "kalender");
  return `:root{--farg:${site.farg};--bredd:${s.bredd}px;--smula:"${s.smula}"}`;
};
export const kroppKlass = (tema) => {
  const s = stilFor(tema);
  return [`tema-${tema}`, `skal-${s.skal}`, `typ-${s.typ}`, `svar-${s.svar}`, `lista-${s.lista}`, `rubrik-${s.rubrik}`].join(" ");
};
