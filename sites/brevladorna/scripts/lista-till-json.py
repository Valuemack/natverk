# Gör om PostNords brevlådelista (kalldata/brevlador-2026-01-08.xlsx) till JSON som sla-ihop-tider.mjs läser.
#   python scripts/lista-till-json.py
# Värdena lämnas som de är (ortnamnen har trasiga å/ä/ö som lagas i sla-ihop-tider.mjs).
import json, pathlib, openpyxl
rot = pathlib.Path(__file__).resolve().parent.parent
wb = openpyxl.load_workbook(rot / "kalldata/brevlador-2026-01-08.xlsx", read_only=True, data_only=True)
ws = wb.worksheets[0]
rader = ws.iter_rows(values_only=True)
rubrik = [str(h).strip() if h is not None else "" for h in next(rader)]
ut = []
for r in rader:
    d = dict(zip(rubrik, r))
    if d.get("BlomId") is None: continue
    ut.append(d)
print(rubrik)
print(len(ut), ut[0])
(rot / "kalldata/brevlador-2026-01-08.json").write_text(json.dumps(ut, ensure_ascii=False, default=str), encoding="utf-8")
