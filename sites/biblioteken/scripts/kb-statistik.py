"""KB:s officiella biblioteksstatistik (Sveriges officiella statistik) per kommun -> data/kb-statistik.json.

Källa: Kungliga biblioteket, "Slutlig officiell statistik (tabeller)", fliken Folkbibliotek.
Filen publiceras en gång per år (maj) på
https://www.kb.se/for-bibliotekssektorn/biblioteksstatistik/hamta-ut-biblioteksstatistik.html
och hämtas via KB:s permanenta URN-länk. bibstat.kb.se spärrar robotar i robots.txt och används därför inte.

Körs för hand när en ny årgång kommer (kräver Python 3 + openpyxl):
    python scripts/kb-statistik.py [urn]   (standard: urn:nbn:se:kb:publ-781 = statistikåret 2025)
"""
import json, sys, tempfile, urllib.request, os, datetime
import openpyxl

URN = sys.argv[1] if len(sys.argv) > 1 else "urn:nbn:se:kb:publ-781"
AR = 2025
URL = f"https://urn.kb.se/resolve?urn={URN}"

# Rubrik i rad 2 på fliken Folkbibliotek -> vårt fältnamn. Matchas på rubrikens början.
FALT = {
    "bemannade": "Antal bemannade serviceställen som ingår i svaret",
    "integrerade": "varav antal integrerade serviceställen",
    "obemannade": "Antal obemannade utlåningsställen",
    "bokbussar": "Antal bokbussar som biblioteket administrerar",
    "bokbusshallplatser": "Antal fasta bokbuss-hållplatser",
    "invanare": "Antal kommun-invånare",
    "invanare_0_17": "Antal kommun-invånare 0-17 år",
    "arsverken": "Totalt antal årsverken",
    "driftskostnad": "Totala driftskostnader kronor",
    "kostnad_media": "Kostnad fysiska medier",
    "kostnad_emedia": "Kostnad e-medier",
    "intakt_avgifter": "Intäkt av försenings-, reservationsavgifter och försäljning",
    "bestand": "Totalt fysiskt bestånd",
    "lan_fysiska": "Totalt antal fysiska lån",
    "lan_bocker_initiala": "Initiala fysiska lån böcker med skriven text",
    "lan_barn": "Utlån av tryckta böcker och seriella publikationer för barn och unga",
    "fjarrinlan": "Totalt antal fjärrINlån",
    "fjarrutlan": "Totalt antal fjärrUTlån",
    "e_nedladdningar": "Antal nedladdningar e-böcker, ljudbok, talbok",
    "besok": "Antal fysiska besök på bemannade serviceställen",
    "aktiva_lantagare": "Totalt antal aktiva låntagare",
    "aktiva_under18": "varav aktiva låntagare som är under 18 år",
    "dagar_huvud": "Öppet antal dagar per år - biblioteket med längst öppettid",
    "timmar_huvud": "Öppet antal timmar per vecka - biblioteket med längst öppettid",
    "timmar_ovriga": "Öppet antal timmar per vecka - summa andra serviceställen",
    "meroppet_huvud": "varav antal timmar meröppet per vecka - biblioteket med längst öppettid",
    "meroppet_ovriga": "varav antal timmar meröppet per vecka - summa av andra serviceställen",
    "kvall_helg_huvud": "varav antal öppettimmar per vecka efter kl. 18 eller lö/sö - biblioteket med längst",
    "kvall_helg_ovriga": "varav antal öppettimmar per vecka efter kl. 18 eller lö/sö - summa andra",
    "aktiviteter": "Totalt antal aktivitetstillfällen",
    "aktiviteter_barn": "varav totalt antal aktivitetstillfällen - för barn och unga",
    "sagostunder": "Totalt antal berättar- eller sagostunder",
    "forfattarbesok": "Totalt antal författarbesök",
    "datakurser": "Totalt antal data-/internetkurs",
    "publika_datorer": "Totalt antal publika datorer",
    "sittplatser": "Totalt antal sittplatser inkl. studieplatser",
}

def tal(v):
    if v is None or isinstance(v, str):
        try:
            return float(str(v).replace(" ", "").replace(",", ".")) if v not in (None, "") else None
        except ValueError:
            return None
    return float(v)

def main():
    fil = os.path.join(tempfile.gettempdir(), f"kb-tabeller-{AR}.xlsx")
    if not os.path.exists(fil):
        urllib.request.urlretrieve(URL, fil)
    wb = openpyxl.load_workbook(fil, read_only=True, data_only=True)
    ws = wb["Folkbibliotek"]
    rader = list(ws.iter_rows(values_only=True))
    rubrik = [str(c or "").replace("\xa0", " ").strip() for c in rader[1]]
    kol = {}
    for namn, borjan in FALT.items():
        idx = [i for i, r in enumerate(rubrik) if r.startswith(borjan)]
        if not idx:
            raise SystemExit(f"Hittar inte kolumnen '{borjan}'")
        kol[namn] = idx[0]
    i_kod = rubrik.index("Kommunkod")
    i_huvudman = rubrik.index("Huvudman")
    i_pub = rubrik.index("Kan publiceras?")
    kommuner = {}
    for r in rader[2:]:
        kod = str(r[i_kod] or "").strip()
        if len(kod) != 4 or not kod.isdigit() or r[2] not in ("folkbib", "folkskolbib"):
            continue
        if str(r[i_pub] or "").strip() != "Ja" or str(r[i_huvudman] or "") != "kommun":
            continue
        k = kommuner.setdefault(kod, {"organisationer": [], **{f: None for f in FALT}})
        k["organisationer"].append({"namn": r[0], "sigel": r[1]})
        for f, i in kol.items():
            v = tal(r[i])
            if v is None:
                continue
            if f in ("invanare", "invanare_0_17", "dagar_huvud", "timmar_huvud", "meroppet_huvud", "kvall_helg_huvud"):
                k[f] = max(k[f] or 0, v)  # samma kommun, inte summerbart
            else:
                k[f] = (k[f] or 0) + v
    ut = {
        "kalla": "Kungliga biblioteket, Bibliotek 2025 – slutlig officiell statistik (tabeller), fliken Folkbibliotek",
        "url": URL, "statistikar": AR, "hamtad": datetime.date.today().isoformat(),
        "kommuner": {k: {f: (round(v, 2) if isinstance(v, float) else v) for f, v in d.items()} for k, d in sorted(kommuner.items())},
    }
    mal = os.path.join(os.path.dirname(__file__), "..", "data", "kb-statistik.json")
    with open(mal, "w", encoding="utf-8") as f:
        json.dump(ut, f, ensure_ascii=False, indent=1)
    print(f"{len(kommuner)} kommuner -> {mal}")

if __name__ == "__main__":
    main()
