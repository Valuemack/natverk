# Tolkar TLV:s PDF "Referenspriser med dentalt material" till JSON.
# Kolumnerna hittas via rubrikernas x-läge, så samma skript klarar olika årgångars layout.
#   python scripts/tolka_referenspriser.py <pdf> <ut.json>
import json, re, sys, warnings
warnings.filterwarnings("ignore")
import fitz  # PyMuPDF

pdf, ut = sys.argv[1], sys.argv[2]
d = fitz.open(pdf)

def kolumner(sida):
    ws = sida.get_text("words")
    x = {}
    for w in ws:
        t = w[4]
        if t.startswith("Åtgärdsnummer"): x["nr"] = w[0]
        elif t.startswith("Åtgärdsnamn"): x["namn"] = w[0]
        elif t == "Tandteknisk": x["tt"] = w[0]
        elif t == "Dentalt": x["mat"] = w[0]
    ref = sorted({round(w[0]) for w in ws if w[4] == "Referenspris"})
    x["allm"], x["spec"] = ref[0], ref[1]
    return x

K = kolumner(d[0])
# Gränser: nummer < namn; namn < allm-12; allm-12 .. spec-12; spec-12 .. tt-5; tt-5 .. mat-5
PRIS = re.compile(r"^(\d{1,5}|-|–)$")

rader, blk = [], {"namn": [], "a": [], "s": [], "t": []}
for sida in d:
    ws = sorted(sida.get_text("words"), key=lambda w: (w[1], w[0]))
    linjer = []
    for w in ws:
        if linjer and abs(linjer[-1][0] - w[1]) <= 3: linjer[-1][1].append(w)
        else: linjer.append([w[1], [w]])
    for y, L in linjer:
        txt = " ".join(w[4] for w in L)
        if re.search(r"Åtgärdsnummer|Referenspris|allmäntandvård", txt): continue
        nr = None
        rad = {"a": [], "s": [], "t": []}
        for w in sorted(L, key=lambda w: w[0]):
            x, t = w[0], w[4]
            if x < K["namn"] - 3:
                if re.fullmatch(r"\d{3}", t): nr = t
            elif PRIS.match(t) and x < K["allm"] + 20:
                blk["namn"].append(t)  # siffra i namnet ("30 minuter", "högst 6 månader")
            elif PRIS.match(t):
                if x < K["spec"]: rad["a"].append(t)
                elif x < K["tt"] - 3: rad["s"].append(t)
                elif x < K["mat"] - 3: rad["t"].append(t)
            elif x < K["mat"] - 3 and not PRIS.match(t): blk["namn"].append(t)
        # Ett värde per kolumn och rad (tusental kan vara delade i två ord: "1 140").
        for k in rad:
            if rad[k] and not blk[k]: blk[k] = rad[k]
        if nr:
            def tal(a):
                s = "".join(x for x in a if x.isdigit())
                return int(s) if s else None
            rader.append({"nr": nr, "namn": " ".join(blk["namn"]).replace("elller", "eller").strip(),
                          "allman": tal(blk["a"]), "specialist": tal(blk["s"]), "tandteknik": tal(blk["t"])})
            blk = {"namn": [], "a": [], "s": [], "t": []}

json.dump(rader, open(ut, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(rader), "åtgärder ->", ut)
