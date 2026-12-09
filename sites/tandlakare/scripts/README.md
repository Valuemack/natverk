# Datakedja – tandläkarpriser.se

| Steg | Skript | Ut |
|---|---|---|
| OSM-tandläkare | `01-hamta-osm.mjs` | `data/raw/dentist.json` |
| 1177-lista (caretype Tandvård) | `02-hamta-1177-lista.mjs` | `data/raw/1177-tandvard.json` |
| 1177-kontaktkort | `03-hamta-1177-kort.mjs` (1,1 s/anrop, 20 h cache) | `data/raw/1177-kort/*.json` |
| Sammanslagning | `10-bygg.mjs` | `data/tandlakare.json`, `data/qa.json`, `data/id-map.json` |
| Referenspriser (TLV-PDF) | `python tolka_referenspriser.py <pdf> <ut.json>` | `data/referenspriser-2026.json`, `-2027.json` |
| Kommunpriser (TLV-Excel) | `python tolka_medianpriser.py [xlsx]` | `data/kommunpriser.json` |

`node scripts/run-all.mjs` kör steg 1–4 (`--hoppa-hamtning` kör bara sammanslagningen).
Pris-PDF:er och Excel tolkas för hand när TLV publicerar nya (normalt en gång per år).

`10-bygg.mjs`: kommun väljs genom röstning mellan SCB-polygon, HSA-kommun, postnummer och postort
(SCB-polygonerna är förenklade ~300 m). Dubbletter (samma klinik med två HSA-id) slås ihop.
OSM-kliniker läggs bara till om de inte matchar en 1177-enhet (namnlikhet inom 400 m eller < 40 m).
Skripten återanvänder `sites/vardcentralen/scripts/lib*.mjs` och `sites/osm-data/scripts/lib.mjs`.
