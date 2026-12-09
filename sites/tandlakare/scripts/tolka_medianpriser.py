# TLV:s kommunvisa prisuppgifter (Tandpriskollen, december 2024) -> data/kommunpriser.json
# Källa: bilaga till TLV:s pressmeddelande 2025-02-18 (medianpris_atg_december_2024.xlsx).
import json, sys, openpyxl
src = sys.argv[1] if len(sys.argv) > 1 else "data/kallfiler/tlv-medianpris-december-2024.xlsx"
wb = openpyxl.load_workbook(src, read_only=True, data_only=True)
ut = {}
for r in list(wb.worksheets[0].iter_rows(values_only=True))[1:]:
    lan, kommun, atg, lag, med, hog = r[:6]
    if not kommun or atg is None: continue
    k = ut.setdefault(kommun.strip(), {"lan": lan.strip(), "atgarder": {}})
    k["atgarder"][str(atg)] = {"lagst": lag, "median": med, "hogst": hog}
json.dump({"kalla": "TLV, Tandpriskollen: lägsta, median- och högsta pris per kommun (mottagningarnas medianpriser), december 2024",
           "period": "2024-12", "kommuner": ut}, open("data/kommunpriser.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(ut), "kommuner")
