"""Buduje kursy/matura-podstawowa/index.html ze spisu spis-zadan.xlsx i PDF-ów w zadania/ i rozwiazania/.

Uruchom z dowolnego miejsca:  python3 _generator/zbuduj.py
Potrzebne: openpyxl (pip install openpyxl) i pdftotext z pakietu poppler (brew install poppler).

Skąd co się bierze:
- arkusz „Zadania” w spisie: działy, tematy, arkusze, punkty, typ, odpowiedzi do zadań zamkniętych;
- PDF-y: na której stronie zaczyna się każde zadanie i każde rozwiązanie (pdftotext -raw, szuka „4/7 ·”);
- ARKUSZE poniżej: linki do arkuszy i zasad oceniania. CKE publikuje tylko sesję majową, próbne
  i diagnostyczne, więc czerwiec i sierpień prowadzą do kopii na arkusze.pl (kolumna „Strona z arkuszem”).
Pełnych arkuszy nie trzymamy w repo (folder arkusze/ jest w .gitignore).
"""
import html, json, os, re, subprocess, sys
from collections import OrderedDict

import openpyxl

TU = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # kursy/matura-podstawowa
CKE = "https://cke.gov.pl/images/_EGZAMIN_MATURALNY_OD_2023/"
ARKUSZE = {  # nazwa ze spisu: (arkusz, zasady oceniania)
    "maj 2023 (główna)": ("Arkusze_egzaminacyjne/2023/Matematyka/poziom_podstawowy/MMAP-P0-100-2305.pdf",
                          "Arkusze_egzaminacyjne/2023/Matematyka/poziom_podstawowy/MMAP-P0-100-2305-zasady.pdf"),
    "maj 2024 (główna)": ("Arkusze_egzaminacyjne/2024/Matematyka/poziom_podstawowy/MMAP-P0-100-A-2405-arkusz.pdf",
                          "Arkusze_egzaminacyjne/2024/Matematyka/poziom_podstawowy/MMAP-P0-100-2405-zasady.pdf"),
    "maj 2025 (główna)": ("Arkusze_egzaminacyjne/2025/Matematyka/poziom_podstawowy/MMAP-P0-100-A-2505-arkusz.pdf",
                          "Arkusze_egzaminacyjne/2025/zasady_oceniania/MMAP-P0-100-2505-zasady.pdf"),
    "maj 2026 (główna)": ("Arkusze_egzaminacyjne/2026/Matematyka/poziom_podstawowy/MMAP-P0-100-A-2605-arkusz.pdf",
                          "Arkusze_egzaminacyjne/2026/Matematyka/poziom_podstawowy/MMAP-P0-100-2605-zasady.pdf"),
    "wrzesień 2022 (próbna)": ("materialy_dodatkowe/diagnostyczne/matematyka/MMAP-P0-100-2209.pdf",
                               "materialy_dodatkowe/diagnostyczne/matematyka/MMAP-P0-100-200-300-400-660-700-Q00-2209-zasady.pdf"),
    "grudzień 2022 (próbna)": ("materialy_dodatkowe/diagnostyczne_12/matematyka/MMAP-P0-100-2212.pdf",
                               "materialy_dodatkowe/diagnostyczne_12/matematyka/MMAP-P0-100-200-300-400-700-Q00-Z00-MMAU-2212-zasady.pdf"),
    "grudzień 2023 (próbna)": ("materialy_dodatkowe/diagnostyczne_12_23/matematyka/MMAP-P0-100-A-2312-arkusz.pdf",
                               "materialy_dodatkowe/diagnostyczne_12_23/matematyka/MMAP-P0-100-200-300-400-660-Q00-K00-MMAU-100-2312-zasady.pdf"),
    "grudzień 2024 (próbna)": ("../_EGZAMIN_MATURALNY_OD_2015/Probny/2024/Matematyka/poziom_podstawowy/MMAP-P0-100-A-2412-arkusz.pdf",
                               "../_EGZAMIN_MATURALNY_OD_2015/Probny/2024/Matematyka/poziom_podstawowy/MMAP-P0-100-200-300-400-700-Q00-K00-MMAU-2412-zasady.pdf"),
    "marzec 2026 (próbna)": ("materialy_dodatkowe/probny_egzamin/2026_marzec/Matematyka/MMAP-P0-100-A-2601-arkusz.pdf",
                             "materialy_dodatkowe/probny_egzamin/2026_marzec/Matematyka/MMAP-P0-100-2601-zasady.pdf"),
    "grudzień 2026 (próbna)": ("materialy_dodatkowe/probny_egzamin/2026_grudzien/matematyka/MMAP-P0-100-A-2612-arkusz.pdf",
                               "materialy_dodatkowe/probny_egzamin/2026_grudzien/matematyka/MMAP-P0-100-2612-zasady.pdf"),
    "arkusz przykładowy CKE (formuła 2023)": ("materialy_dodatkowe/pokazowe/Matematyka_PP/MMAP-P0-100-2203.pdf",
                                              "materialy_dodatkowe/pokazowe/Matematyka_PP/MMAP-P0-100-200-300-400-660-700-Q00-2203-zasady.pdf"),
}
MIESIACE = {"styczeń": 1, "luty": 2, "marzec": 3, "kwiecień": 4, "maj": 5, "czerwiec": 6, "lipiec": 7,
            "sierpień": 8, "wrzesień": 9, "październik": 10, "listopad": 11, "grudzień": 12}


def zadan(n):
    """'1 zadanie', '3 zadania', '5 zadań', '22 zadania', '12 zadań'."""
    if n == 1:
        return "1 zadanie"
    if n % 10 in (2, 3, 4) and n % 100 not in (12, 13, 14):
        return f"{n} zadania"
    return f"{n} zadań"


def e(s):
    return html.escape(str(s), quote=True)


def data_arkusza(nazwa):
    """(rok, miesiąc) do sortowania; arkusz przykładowy CKE to marzec 2022."""
    if nazwa.startswith("arkusz przykładowy"):
        return (2022, 3)
    m, r = nazwa.split()[:2]
    return (int(r), MIESIACE[m])


def strony(pdf, nr_dzialu):
    """{ '4/7': numer strony } dla pierwszego wystąpienia znacznika „4/7 ·” w PDF."""
    n = int(subprocess.run(["pdfinfo", pdf], capture_output=True, text=True).stdout.split("Pages:")[1].split()[0])
    wynik = {}
    for s in range(1, n + 1):
        t = subprocess.run(["pdftotext", "-raw", "-f", str(s), "-l", str(s), pdf, "-"],
                           capture_output=True, text=True).stdout
        for m in re.finditer(rf"(?<![\d/])({nr_dzialu}/\d+) ·", t):
            wynik.setdefault(m.group(1), s)
    return wynik


def mb(path):
    return f"{os.path.getsize(path) / 1e6:.1f}".replace(".", ",")


def main():
    wb = openpyxl.load_workbook(os.path.join(TU, "spis-zadan.xlsx"))
    wiersze = [r for r in wb["Zadania"].iter_rows(min_row=2, values_only=True) if r[0]]
    zrodla = {r[0]: r[2] for r in wb["Arkusze"].iter_rows(min_row=2, values_only=True) if r[0]}

    pliki_z = sorted(os.listdir(os.path.join(TU, "zadania")))
    pliki_r = sorted(os.listdir(os.path.join(TU, "rozwiazania")))

    # działy w kolejności spisu
    dzialy = OrderedDict()
    for r in wiersze:
        d = dzialy.setdefault(r[1], {"tematy": OrderedDict(), "zadan": 0, "pkt": 0})
        d["tematy"].setdefault(r[2], []).append(r)
        d["zadan"] += 1
        d["pkt"] += r[6]
    pkt_razem = sum(d["pkt"] for d in dzialy.values())
    max_pkt = max(d["pkt"] for d in dzialy.values())

    problemy = []
    dane = []
    lista_dz = list(dzialy)
    tematy_all = []
    for i, (nazwa, d) in enumerate(dzialy.items(), 1):
        fz = next(f for f in pliki_z if f.startswith(f"{i:02d}-"))
        fr = next(f for f in pliki_r if f.startswith(f"{i:02d}-"))
        d["fz"], d["fr"] = "zadania/" + fz, "rozwiazania/" + fr
        sz = strony(os.path.join(TU, d["fz"]), i)
        sr = strony(os.path.join(TU, d["fr"]), i)
        for temat, zad in d["tematy"].items():
            tematy_all.append(temat)
            for r in zad:
                pz, pr = sz.get(r[0]), sr.get(r[0])
                if pz is None or pr is None:
                    problemy.append(f"{r[0]}: brak w PDF ({'zadania' if pz is None else 'rozwiązania'})")
                elif pz != r[9]:  # bierzemy stronę z PDF; spis bywa przesunięty o stronę
                    problemy.append(f"{r[0]}: spis mówi strona {r[9]}, w PDF zadanie zaczyna się na {pz}")
                dane.append([r[0], i - 1, len(tematy_all) - 1, r[3], r[5], r[6], r[7], str(r[8]), pz or r[9], pr or 1])

    arkusze = sorted({r[3] for r in wiersze}, key=data_arkusza, reverse=True)
    brak = [a for a in arkusze if a not in ARKUSZE and not zrodla.get(a, "").startswith("http")]
    if brak:
        sys.exit(f"Brak linku do arkusza: {brak}")

    # --- działy
    li = []
    for i, (nazwa, d) in enumerate(dzialy.items(), 1):
        tytul = nazwa.split(". ", 1)[1]
        udz = round(100 * d["pkt"] / pkt_razem)
        tem = []
        for t, zad in d["tematy"].items():
            pierwsza = min(dz[8] for dz in dane if dz[0] in {z[0] for z in zad})
            tem.append(f'<li><a href="{d["fz"]}#page={pierwsza}">{e(t)} <span class="n">{len(zad)}</span></a></li>')
        li.append(f"""      <li class="lesson dzial" id="dzial-{i}">
        <span class="num">{i}</span>
        <div>
          <h3><a href="{d["fz"]}">{e(tytul)}</a></h3>
          <p class="meta">{zadan(d["zadan"])} · {d["pkt"]} pkt, czyli {udz}% wszystkich punktów
            <span class="bar" aria-hidden="true"><span style="width:{round(100 * d["pkt"] / max_pkt)}%"></span></span></p>
          <ul class="tematy">{"".join(tem)}</ul>
        </div>
        <div class="acts">
          <a class="btn sm read" href="{d["fz"]}">Zadania <span class="kb">PDF, {mb(os.path.join(TU, d["fz"]))} MB</span></a>
          <a class="btn sm" href="{d["fr"]}">Rozwiązania <span class="kb">PDF, {mb(os.path.join(TU, d["fr"]))} MB</span></a>
        </div>
      </li>""")

    # --- arkusze
    na_ark = {}
    for r in wiersze:
        na_ark[r[3]] = na_ark.get(r[3], 0) + 1
    lata = OrderedDict()
    for a in arkusze:
        lata.setdefault(data_arkusza(a)[0], []).append(a)
    ark_html = []
    for rok, lst in lata.items():
        poz = []
        for a in lst:
            if a in ARKUSZE:
                u_a, u_z = (CKE + p for p in ARKUSZE[a])
                u_a, u_z = (u.replace("_EGZAMIN_MATURALNY_OD_2023/../", "") for u in (u_a, u_z))
                linki = f'<a href="{u_a}">arkusz</a> · <a href="{u_z}">zasady oceniania</a> <span class="src">CKE</span>'
            else:
                linki = f'<a href="{e(zrodla[a])}">arkusz i odpowiedzi</a> <span class="src">arkusze.pl</span>'
            poz.append(f'<li><span class="ark">{e(a)}</span> <span class="ile">{zadan(na_ark[a])} w zbiorach</span>'
                       f'<span class="links">{linki}</span></li>')
        ark_html.append(f'      <h3>{rok}</h3>\n      <ul class="arkusze">{"".join(poz)}</ul>')

    meta = {"dzialy": [d.split(". ", 1)[1] for d in lista_dz], "tematy": tematy_all,
            "pliki": [[dzialy[d]["fz"], dzialy[d]["fr"]] for d in lista_dz],
            "arkusze": arkusze}
    js_data = json.dumps({"meta": meta, "z": dane}, ensure_ascii=False, separators=(",", ":"))

    n_zad, n_ark, n_dz = len(wiersze), len(arkusze), len(dzialy)
    lata_txt = f"{min(r[4] for r in wiersze)}–{max(r[4] for r in wiersze)}"
    with open(os.path.join(TU, "_generator", "szablon.html"), encoding="utf-8") as f:
        szablon = f.read()
    out = (szablon.replace("{{N_ZAD}}", zadan(n_zad)).replace("{{N_ARK}}", str(n_ark)).replace("{{N_DZ}}", str(n_dz))
           .replace("{{LATA}}", lata_txt).replace("{{DZIALY}}", "\n".join(li))
           .replace("{{ARKUSZE}}", "\n".join(ark_html)).replace("{{DANE}}", js_data.replace("</", "<\\/")))
    with open(os.path.join(TU, "index.html"), "w", encoding="utf-8") as f:
        f.write(out)
    print(f"index.html: {n_zad} zadań, {n_dz} działów, {n_ark} arkuszy, {len(out) // 1024} KB")
    for p in problemy:
        print("UWAGA", p)


if __name__ == "__main__":
    main()
