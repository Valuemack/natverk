// Omgång 3 (ägarens godkännande 2026-12-11): invånarnas omdöme (Kolada N00590, CC BY 4.0), barn 0–12 år per kommun och
// län (SCB BefolkningNy, CC0), barn 0–14 år per DeSO 2025 (SCB FolkmDesoAldKon, CC0) med DeSO-gränserna (SCB geodata,
// CC0). Gränserna och råsvaren sparas i radata/scb/ (gitignorerad); bara små härledda filer skrivs till data/.
// Körs från sites/lekplatserna:  node scripts/omg3-data.mjs
//   data/kolada-lekplatser.json  { kalla, hamtad, ar:[…], v: { "<kod>": { "<år>": andel } } }  (kommun 4 siffror, län "00LL", riket "0000")
//   data/scb-barn.json           { kalla, ar, barn: { "<kod>": barn 0–12 }, folk: { "<kod>": totalt } }  (kommun, län "LL", riket "00")
//   data/deso-lek.json           { kalla, ar, deso: { "<desokod>": [kommunkod, barn0_14, folk, antalLekplatser, lat, lon] }, lek: { "<lekplats-id>": "<desokod>" } }
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const RA = resolve(process.cwd(), "../../radata/scb");
mkdirSync(RA, { recursive: true });
const idag = new Date().toISOString().slice(0, 10);
const json = async (url, opt) => { const r = await fetch(url, opt); if (!r.ok) throw new Error(`${url} svarade ${r.status}`); return r.json(); };
const vanta = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- Kolada N00590 ----------
{
  const AR = [2021, 2022, 2023, 2024, 2025];
  const v = {};
  let url = `https://api.kolada.se/v3/data/kpi/N00590/year/${AR.join(",")}`;
  while (url) {
    const j = await json(url);
    for (const x of j.values) {
      const t = x.values.find((y) => y.gender === "T");
      if (t?.value == null || !/^\d{4}$/.test(x.municipality)) continue;
      (v[x.municipality] ??= {})[x.period] = t.value;
    }
    url = j.next_url ?? j.next_page ?? null;
  }
  writeFileSync("data/kolada-lekplatser.json", JSON.stringify({ kalla: "Kolada (RKA), nyckeltal N00590: andel invånare som anser att det finns ett bra utbud av lekplatser och parklekar, ur SCB:s medborgarundersökning. CC BY 4.0", hamtad: idag, ar: AR, v }));
  console.log("Kolada:", Object.keys(v).length, "områden");
}

// ---------- SCB barn 0–12 per kommun/län/riket ----------
{
  const U = "https://api.scb.se/OV0104/v1/doris/sv/ssd/BE/BE0101/BE0101A/BefolkningNy";
  const meta = await json(U);
  const ar = meta.variables.find((x) => x.code === "Tid").values.at(-1);
  const reg = meta.variables.find((x) => x.code === "Region").values.filter((r) => r.length <= 4);
  const q = (alder) => ({ query: [
    { code: "Region", selection: { filter: "item", values: reg } },
    { code: "Alder", selection: { filter: "item", values: alder } },
    { code: "ContentsCode", selection: { filter: "item", values: ["BE0101N1"] } },
    { code: "Tid", selection: { filter: "item", values: [ar] } },
  ], response: { format: "json" } });
  const post = (b) => json(U, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) });
  const barn = {}, folk = {};
  for (const d of (await post(q(Array.from({ length: 13 }, (_, i) => String(i))))).data) barn[d.key[0]] = (barn[d.key[0]] ?? 0) + Number(d.values[0]);
  await vanta(1500);
  for (const d of (await post(q(["tot"])).catch(() => null))?.data ?? []) folk[d.key[0]] = Number(d.values[0]);
  writeFileSync("data/scb-barn.json", JSON.stringify({ kalla: `SCB, folkmängd efter region och ålder (BE0101, BefolkningNy), 31 december ${ar}, CC0`, ar: Number(ar), barn, folk }));
  console.log("SCB barn:", Object.keys(barn).length, "regioner, år", ar, "riket", barn["00"]);
}

// ---------- DeSO 2025: gränser och barn 0–14 ----------
{
  const gfil = resolve(RA, "deso_2025.geojson");
  if (!existsSync(gfil)) {
    const r = await fetch("https://geodata.scb.se/geoserver/stat/wfs?service=WFS&request=GetFeature&version=2.0.0&typeNames=stat:DeSO_2025&outputFormat=application/json&srsName=EPSG:4326");
    if (!r.ok) throw new Error(`DeSO-gränser: ${r.status}`);
    writeFileSync(gfil, await r.text());
  }
  const G = JSON.parse(readFileSync(gfil, "utf8"));
  const U = "https://api.scb.se/OV0104/v1/doris/sv/ssd/BE/BE0101/BE0101Y/FolkmDesoAldKon";
  const pfil = resolve(RA, "deso_alder_2025.json");
  if (!existsSync(pfil)) {
    const meta = await json(U);
    const ar = meta.variables.find((x) => x.code === "Tid").values.at(-1);
    const reg = meta.variables.find((x) => x.code === "Region").values.filter((r) => r.endsWith("_DeSO2025"));
    const ut = { ar, data: [] };
    for (let i = 0; i < reg.length; i += 3000) {
      const b = { query: [
        { code: "Region", selection: { filter: "item", values: reg.slice(i, i + 3000) } },
        { code: "Alder", selection: { filter: "item", values: ["totalt", "-4", "5-9", "10-14"] } },
        { code: "Kon", selection: { filter: "item", values: ["1+2"] } },
        { code: "Tid", selection: { filter: "item", values: [ar] } },
      ], response: { format: "json" } };
      const j = await json(U, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) });
      ut.data.push(...j.data);
      await vanta(1500);
    }
    writeFileSync(pfil, JSON.stringify(ut));
  }
  const P = JSON.parse(readFileSync(pfil, "utf8"));
  const pop = {};
  for (const d of P.data) {
    const kod = d.key[0].replace("_DeSO2025", "");
    const x = (pop[kod] ??= { barn: 0, folk: 0 });
    const n = Number(d.values[0]) || 0;
    if (d.key[1] === "totalt") x.folk = n; else x.barn += n;
  }
  // Polygoner med omslutande rektangel för snabb punkt-i-polygon.
  const ringar = (g) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates);
  const omr = G.features.map((f) => {
    const kod = f.properties.desokod ?? f.properties.deso ?? f.properties.DeSO ?? Object.values(f.properties).find((v) => /^\d{4}[ABC]\d{4}$/.test(String(v)));
    const polys = ringar(f.geometry);
    let x0 = 99, y0 = 99, x1 = -99, y1 = -99, sx = 0, sy = 0, n = 0;
    for (const p of polys) for (const [x, y] of p[0]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); sx += x; sy += y; n++; }
    return { kod, polys, bb: [x0, y0, x1, y1], c: [sy / n, sx / n] };
  });
  const iRing = (x, y, r) => { let inne = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if (((yi > y) !== (yj > y)) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inne = !inne; } return inne; };
  const iPoly = (x, y, p) => iRing(x, y, p[0]) && !p.slice(1).some((h) => iRing(x, y, h));
  const hitta = (lat, lon) => omr.find((o) => lon >= o.bb[0] && lon <= o.bb[2] && lat >= o.bb[1] && lat <= o.bb[3] && o.polys.some((p) => iPoly(lon, lat, p)))?.kod ?? null;
  const RAA = JSON.parse(readFileSync(resolve(process.cwd(), "../parkering-lek/data/lekplatser.json"), "utf8")).filter((e) => e.kommun && e.lat != null);
  const lek = {}, antal = {};
  // Lekplats -> DeSO sparas bara för sidor med visningar eller skydd (sokordskartan), resten räknas bara per område.
  const karta = JSON.parse(readFileSync("seo/sokordskarta.json", "utf8")).sidor;
  const viktiga = new Set(Object.entries(karta).filter(([u, s]) => u.split("/").length === 4 && (s.skyddad || (s.primart?.visn90 ?? 0) + (s.sekundara ?? []).reduce((a, x) => a + (x.visn90 ?? 0), 0) > 0)).map(([u]) => u.split("/")[2]));
  for (const e of RAA) { const k = hitta(e.lat, e.lon); if (!k) continue; antal[k] = (antal[k] ?? 0) + 1; if (viktiga.has(e.slug) || viktiga.has(`lekplats-${String(e.id).replace(/\D/g, "")}`)) lek[e.id] = k; }
  const deso = {};
  for (const o of omr) { const p = pop[o.kod]; if (!p) continue; deso[o.kod] = [o.kod.slice(0, 4), p.barn, p.folk, antal[o.kod] ?? 0, +o.c[0].toFixed(4), +o.c[1].toFixed(4)]; }
  writeFileSync("data/deso-lek.json", JSON.stringify({ kalla: `SCB, DeSO 2025 (gränser, CC0) och folkmängd efter DeSO och ålder ${P.ar} (FolkmDesoAldKon, CC0)`, ar: Number(P.ar), deso, lek }));
  console.log("DeSO:", Object.keys(deso).length, "områden,", Object.keys(lek).length, "lekplatser placerade av", RAA.length);
}
