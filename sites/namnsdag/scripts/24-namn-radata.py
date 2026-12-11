# Härleder små JSON-filer ur de stora nedladdade filerna i natverk/radata/namn/ (gitignorerad, godkänt av ägaren
# 2026-12-11). Bara sajtens namn sparas (lista: data/_sidnamn.txt, skapas av scripts/sidnamn.mjs). Bara Pythons standardbibliotek.
#  - DVV (Finland), Etunimitilasto 2026-08-04, CC BY 4.0 -> data/dvv-finland.json (antal per förnamn, alla förnamn och förstanamn)
#  - SCB/SND, Statistik över namn efter födelseland 2020 (Dahlgren), CC BY 4.0, SCB anges som källa -> data/namn-fodelseland.json
#  - Språkbanken, Svenska namn 2023 (Zechner 2025), CC BY 4.0 -> data/swename2023.json (antal bärare 2023, närmaste liknande namn)
# Kör: python scripts/24-namn-radata.py
import csv, io, json, os, re, sys, zipfile, datetime
ROT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RA = os.path.join(ROT, "..", "..", "radata", "namn")
NAMN = [x.strip() for x in open(os.path.join(ROT, "data", "_sidnamn.txt"), encoding="utf-8") if x.strip()]
LAG = {n.lower(): n for n in NAMN}
idag = datetime.date.today().isoformat()
def skriv(f, d):
    with open(os.path.join(ROT, "data", f), "w", encoding="utf-8") as h: json.dump(d, h, ensure_ascii=False, indent=1); h.write("\n")

# --- DVV (xlsx: delade strängar + blad) ---
x = zipfile.ZipFile(os.path.join(RA, "etunimitilasto-2026-08-04-dvv.xlsx"))
ss = re.findall(r"<si>(.*?)</si>", x.read("xl/sharedStrings.xml").decode("utf-8"), re.S)
ss = ["".join(re.findall(r"<t[^>]*>(.*?)</t>", s, re.S)) for s in ss]
def blad(nr):
    xml = x.read(f"xl/worksheets/sheet{nr}.xml").decode("utf-8")
    ut = {}
    for rad in re.findall(r"<row[^>]*>(.*?)</row>", xml, re.S):
        celler = re.findall(r'<c r="([A-Z]+)\d+"([^>]*)>(?:<v>(.*?)</v>)?', rad)
        v = {}
        for kol, attr, val in celler:
            if val is None: continue
            v[kol] = ss[int(val)] if 't="s"' in attr else val
        if "A" in v and "B" in v and re.match(r"^\d+$", str(v["B"])): ut[v["A"]] = int(v["B"])
    return ut
# Blad: 1 Miehet kaikki, 2 Miehet ens (förstanamn), 4 Naiset kaikki, 5 Naiset ens
fi = {"M": {"alla": blad(1), "forsta": blad(2)}, "K": {"alla": blad(4), "forsta": blad(5)}}
dvv = {}
for kon, d in fi.items():
    for typ, tab in d.items():
        for n, c in tab.items():
            if n.lower() in LAG: dvv.setdefault(LAG[n.lower()], {}).setdefault(kon, {})[typ] = c
skriv("dvv-finland.json", {"kalla": "Myndigheten för digitalisering och befolkningsdata (DVV), Finland: Etunimitilasto 2026-08-04 (förnamn bland personer i befolkningsdatasystemet)", "url": "https://avoindata.suomi.fi/data/sv/dataset/57282ad6-3ab1-48fb-983a-8aba5ff8d29a", "licens": "CC BY 4.0", "hamtad": idag, "namn": dvv})
print("dvv", len(dvv))

# --- Födelseland (long-filer: name,total,country,persons,isocode) ---
z = zipfile.ZipFile(os.path.join(RA, "namn-fodelseland-2020.zip"))
fl = {}
for fil, kon in (("women_long.csv", "K"), ("men_long.csv", "M")):
    with z.open(fil) as h:
        for r in csv.DictReader(io.TextIOWrapper(h, encoding="utf-8")):
            n = LAG.get(r["name"].lower())
            # Värdet 1 är SCB:s markering för ett litet, sekretessmaskat antal (inte en person): tas inte med.
            if not n or r["persons"] in ("", "0", "1"): continue
            o = fl.setdefault(n, {}).setdefault(kon, {"total": int(r["total"]), "land": {}})
            o["land"][r["country"]] = int(r["persons"])
for n in list(fl):
    for kon in list(fl[n]):
        v = fl[n][kon]
        # Hela totalen sekretessmaskad (allt i Ospecificerade länder): ingen uppgift om födelseland.
        if v["land"].get("Ospecificerade länder", 0) >= v["total"]: del fl[n][kon]; continue
        v["land"] = dict(sorted(v["land"].items(), key=lambda kv: -kv[1])[:8])
    if not fl[n]: del fl[n]
skriv("namn-fodelseland.json", {"kalla": "SCB, Statistik över namn efter födelseland 2020 (sammanställd av Dahlgren, Göteborgs universitet, via Svensk nationell datatjänst)", "url": "https://doi.org/10.5878/s91g-y391", "licens": "CC BY 4.0, SCB anges som källa", "hamtad": idag, "not": "Folkbokförda 31 december 2020 efter tilltalsnamn och födelseland (totalen stämmer med SCB:s tilltalsnamn 2020); namn med färre än fem bärare är uteslutna och små antal är sekretessmaskade av SCB (värdet 1 i källfilen, tas inte med) och namn där hela totalen ligger under Ospecificerade länder saknar uppgift", "namn": fl})
print("fodelseland", len(fl))

# --- Språkbanken (tab-separerat, latin-1) ---
s = zipfile.ZipFile(os.path.join(RA, "swename2023.zip"))
sw = {}
for fil, kon in (("swename2023-linktable-f.txt", "K"), ("swename2023-linktable-m.txt", "M")):
    for rad in s.read(fil).decode("latin-1").splitlines():
        d = rad.split("\t")
        if len(d) < 2 or not d[1].isdigit(): continue
        n = LAG.get(d[0].lower())
        if not n: continue
        o = {"antal": int(d[1])}
        if len(d) >= 4 and d[2].isdigit() and int(d[2]) >= 5: o["variantAv"] = d[3].capitalize()
        sw.setdefault(n, {})[kon] = o
skriv("swename2023.json", {"kalla": "Språkbanken Text, Svenska namn 2023 (Zechner, Niklas 2025), förnamn med minst två bärare i Sverige 2023", "url": "https://doi.org/10.23695/6cna-hr56", "licens": "CC BY 4.0", "hamtad": idag, "namn": sw})
print("swename", len(sw))
