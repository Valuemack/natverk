# Elbilar och laddhybrider i trafik per kommun (Trafikanalys, "Fordon i län och kommuner", tabell 4 och 5).
#   python -I scripts/02-trafa.py   (läser data/raw/trafa/flk<år>.xlsx, skriver data/elbilar.json)
# Filerna laddas ned öppet från https://www.trafa.se/vagtrafik/fordon/ (ingen nyckel). Uppdateras en gång per år (mars).
import json, re, sys, os, openpyxl
from datetime import date
RAW = "data/raw/trafa"
filer = sorted(f for f in os.listdir(RAW) if re.match(r"flk\d{4}\.xlsx$", f))
def las(fil, blad):
    wb = openpyxl.load_workbook(os.path.join(RAW, fil), read_only=True, data_only=True)
    ws = next(w for w in wb.worksheets if w.title.startswith(blad))
    ut = {}
    for r in ws.iter_rows(values_only=True):
        if isinstance(r[0], (int, float)) or (isinstance(r[0], str) and re.fullmatch(r"\s*\d{3,4}\s*", r[0])):
            kod = str(int(r[0])).zfill(4)
            tal = lambda v: int(v) if isinstance(v, (int, float)) else 0
            ut[kod] = {"namn": str(r[1]).strip(), "bensin": tal(r[2]), "diesel": tal(r[3]), "el": tal(r[4]), "elhybrid": tal(r[5]), "laddhybrid": tal(r[6]), "alla": tal(r[10])}
        elif isinstance(r[0], str) and r[0].strip().startswith("Hela riket"):
            ut["riket"] = {"el": int(r[4]), "laddhybrid": int(r[6]), "alla": int(r[10])}
    return ut
senast, forra = filer[-1], filer[-2]
ar = int(senast[3:7])
trafik, nyreg, trafikForra = las(senast, "Tabell 4"), las(senast, "Tabell 5"), las(forra, "Tabell 4")
kommuner = {}
for kod, k in trafik.items():
    if kod == "riket": continue
    kommuner[kod] = {"namn": k["namn"], "el": k["el"], "laddhybrid": k["laddhybrid"], "alla": k["alla"],
                     "elNyreg": nyreg.get(kod, {}).get("el"), "allaNyreg": nyreg.get(kod, {}).get("alla"),
                     "elForra": trafikForra.get(kod, {}).get("el")}
ut = {"kalla": f"Trafikanalys, Fordon i län och kommuner {ar} (tabell 4 och 5)", "url": "https://www.trafa.se/vagtrafik/fordon/",
      "ar": ar, "forraAr": int(forra[3:7]), "hamtad": date.today().isoformat(), "riket": {**trafik["riket"], "elForra": trafikForra["riket"]["el"], "elNyreg": nyreg.get("riket", {}).get("el"), "allaNyreg": nyreg.get("riket", {}).get("alla")},
      "kommuner": kommuner}
json.dump(ut, open("data/elbilar.json", "w", encoding="utf8"), ensure_ascii=False, indent=1)
print(f"elbilar.json: {len(kommuner)} kommuner, år {ar}, riket el {ut['riket']['el']}")
