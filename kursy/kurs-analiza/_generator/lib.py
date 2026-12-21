"""Generator lekcji kursu: jedna lista komorek -> NN_slug.ipynb (zadania) + NN_slug_rozwiazania.ipynb."""
import copy, os, re, sys, nbformat as nbf
from nbclient import NotebookClient

KURS = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + "/"
LICZBA_LEKCJI = 15

# Skąd komórka z danymi pobiera brakujące pliki (Colab, pojedynczo pobrany notebook).
DANE_URL = "https://mikub97.github.io/kursy/kurs-analiza/dane/"
# Tylko odczyty: pliki zapisywane przez lekcję (to_csv, savefig) nie trafiają na listę.
ODCZYT = re.compile(r"""(?:read_csv|read_excel|read_json|genfromtxt|loadtxt)\(\s*["']dane/([^"']+)["']""")


class Lekcja:
    def __init__(self, nr, slug, tytul, wstep):
        self.nr, self.slug, self.tytul = nr, slug, tytul
        self.k = []            # (rodzaj, tekst, extra)
        self.nr_zad = 0
        self.w_zadaniach = False
        self.md(f"# {nr:02d}. {tytul}\n\nKurs „Analiza danych w Pythonie”, lekcja {nr} z {LICZBA_LEKCJI}.\n\n{wstep.strip()}")

    # --- część z objaśnieniami
    def md(self, s):
        self.k.append(("md", s.strip(), None))

    def kod(self, s):
        self.k.append(("kod", s.strip(), self.w_zadaniach))

    def podsumowanie(self, *pozycje):
        self.md("Podsumowanie:\n\n" + "\n".join(f"- {p}" for p in pozycje))

    # --- zadania
    def zadania(self, wstep="Rozwiązania są w pliku `_rozwiazania` o tej samej nazwie."):
        self.w_zadaniach = True
        self.md(f"## Zadania\n\n{wstep}")

    def q(self, tresc, wskazowka=None, chetni=False):
        self.nr_zad += 1
        s = f"**Zadanie {self.nr_zad}.**{' (dla chętnych)' if chetni else ''} {tresc.strip()}"
        if wskazowka:
            s += f"\n\n*Wskazówka: {wskazowka.strip()}*"
        self.k.append(("q", s, None))

    def odp(self, s, szablon="# Twój kod"):
        self.k.append(("odp", s.strip(), szablon))

    def kom(self, s):
        self.k.append(("kom", "Odp.: " + s.strip(), None))

    # --- budowa
    def _nazwa(self, rozw):
        return f"{self.nr:02d}_{self.slug}{'_rozwiazania' if rozw else ''}.ipynb"

    def _komorka_danych(self):
        """Wstawia zaraz po tytule komórkę, która dociąga brakujące pliki z dane/.

        Lokalnie, z folderem dane/ obok notebooka, nic nie robi. W Colabie albo przy
        notebooku pobranym bez danych ściąga je ze strony. Wywoływana z zbuduj i pokaz,
        bo pokaz paruje self.k z komórkami gotowego pliku.
        """
        if getattr(self, "_z_danymi", False):
            return
        self._z_danymi = True
        pliki = []
        for r, s, e in self.k:
            if r in ("kod", "odp"):
                for f in ODCZYT.findall(s):
                    if f not in pliki:
                        pliki.append(f)
        if not pliki:
            return
        lista = ", ".join(f'"{f}"' for f in pliki)
        kod = f"""# Pobiera brakujące pliki danych (np. w Google Colab). Jeśli folder dane/ jest obok notebooka, nic nie robi.
import os, urllib.request
os.makedirs("dane", exist_ok=True)
for f in [{lista}]:
    if not os.path.exists("dane/" + f):
        print("Pobieram", f)
        urllib.request.urlretrieve("{DANE_URL}" + f, "dane/" + f)"""
        self.k.insert(1, ("kod", kod, False))

    def zbuduj(self, wykonaj=True):
        self._komorka_danych()
        meta = {"kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"},
                "language_info": {"name": "python"}}
        rz = nbf.v4.new_notebook(metadata=copy.deepcopy(meta))
        for i, (r, s, e) in enumerate(self.k):
            if i == 0:
                s = s.replace(f"# {self.nr:02d}. {self.tytul}", f"# {self.nr:02d}. {self.tytul}: rozwiązania", 1)
            c = nbf.v4.new_code_cell(s) if r in ("kod", "odp") else nbf.v4.new_markdown_cell(s)
            rz.cells.append(c)
        if wykonaj:
            NotebookClient(rz, timeout=600, kernel_name="python3",
                           resources={"metadata": {"path": KURS}}).execute()
        nbf.write(rz, KURS + self._nazwa(True))

        zd = nbf.v4.new_notebook(metadata=copy.deepcopy(meta))
        for (r, s, e), c in zip(self.k, rz.cells):
            if r in ("md", "q"):
                zd.cells.append(nbf.v4.new_markdown_cell(s))
            elif r == "kod":
                n = copy.deepcopy(c)
                if e:  # komórka podana w części z zadaniami: bez wyników
                    n.outputs, n.execution_count = [], None
                zd.cells.append(n)
            elif r == "odp":
                zd.cells.append(nbf.v4.new_code_cell(e))
        nbf.write(zd, KURS + self._nazwa(False))
        return rz

    def pokaz(self, rz, od_zadan=True, max_zn=600):
        """Wypisuje tekstowe wyniki komórek (do sprawdzania komentarzy Odp.)."""
        self._komorka_danych()
        start = False
        for (r, s, e), c in zip(self.k, rz.cells):
            if r == "md" and s.startswith("## Zadania"):
                start = True
            if od_zadan and not start:
                if r == "kod":  # pokaż też błędy w części z objaśnieniami
                    for o in c.get("outputs", []):
                        if o.get("output_type") == "error":
                            print("BŁĄD:", s[:200], o["ename"], o["evalue"])
                continue
            if r == "q":
                print("\n" + s[:120])
            elif r == "kom":
                print("   >>", s[:300])
            elif r in ("kod", "odp"):
                for o in c.get("outputs", []):
                    t = o.get("text") or o.get("data", {}).get("text/plain", "")
                    if o.get("output_type") == "error":
                        t = f"BŁĄD {o['ename']}: {o['evalue']}"
                    if "image/png" in o.get("data", {}):
                        t = (t or "") + " [wykres]"
                    if t:
                        print("   ", str(t)[:max_zn].replace("\n", "\n    "))
        md_zn = sum(len(s) for r, s, e in self.k if r in ("md", "q"))
        print(f"\n[{self._nazwa(False)}] komórek {len(self.k)}, zadań {self.nr_zad}, tekst {md_zn} zn")


def uruchom(lek):
    """Wspólne zakończenie skryptu lekcji: buduje i wypisuje wyniki (--pokaz: tylko czyta gotowy plik)."""
    if "--pokaz" in sys.argv:
        rz = nbf.read(KURS + lek._nazwa(True), as_version=4)
    else:
        rz = lek.zbuduj()
    lek.pokaz(rz, od_zadan="--wszystko" not in sys.argv)
