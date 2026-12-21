from lib import Lekcja, uruchom

L = Lekcja(2, "numpy", "NumPy: obliczenia na tablicach",
"""NumPy to biblioteka do obliczeń na tablicach liczb. Pandas, z którego korzystamy w kolejnych lekcjach,
jest zbudowany na NumPy. Pierwsza część lekcji korzysta z przykładu z kursu
[Data Analysis with Python: Zero to Pandas](https://github.com/tusharnankani/data-analysis-with-python) (licencja MIT).""")

L.md("""## Od list do tablic

Załóżmy, że plon jabłek w regionie (w tonach na hektar) da się przybliżyć sumą ważoną temperatury,
opadów i wilgotności:

`plon = w1 * temperatura + w2 * opady + w3 * wilgotnosc`

Wagi przyjmujemy z góry: 0,3, 0,2 i 0,5. Dane dla regionu Kanto to temperatura 73, opady 67 i wilgotność 43.""")
L.kod("""w1, w2, w3 = 0.3, 0.2, 0.5
kanto = [73, 67, 43]
kanto[0] * w1 + kanto[1] * w2 + kanto[2] * w3""")
L.md("Dla wielu regionów wygodniej napisać funkcję z pętlą.")
L.kod("""def plon(region, wagi):
    wynik = 0
    for x, w in zip(region, wagi):
        wynik += x * w
    return wynik

wagi = [w1, w2, w3]
plon([91, 88, 64], wagi)""")
L.md("""To, co liczy funkcja `plon` (mnożymy elementy parami i sumujemy), to **iloczyn skalarny**. NumPy ma go
gotowego. Tablicę tworzymy funkcją `np.array`.""")
L.kod("""import numpy as np

kanto = np.array([73, 67, 43])
wagi = np.array([w1, w2, w3])
print(type(kanto))
np.dot(kanto, wagi)""")
L.md("Działania na tablicach odbywają się element po elemencie, więc to samo można zapisać jako mnożenie i sumę.")
L.kod("(kanto * wagi).sum()")
L.md("""Tablice są też dużo szybsze od list. `%%time` mierzy czas wykonania komórki. Porównajmy pętlę
po milionie liczb z `np.dot`.""")
L.kod("""a = list(range(1_000_000))
b = list(range(1_000_000, 2_000_000))
a_np, b_np = np.array(a), np.array(b)""")
L.kod("""%%time
wynik = 0
for x, y in zip(a, b):
    wynik += x * y""")
L.kod("""%%time
np.dot(a_np, b_np)""")
L.md("Wersja z NumPy jest kilkadziesiąt razy szybsza, bo pętla działa w skompilowanym kodzie, a nie w Pythonie.")

L.md("""## Tablice dwuwymiarowe

Dane dla pięciu regionów zapisujemy jako jedną tablicę: wiersz to region, kolumna to cecha.""")
L.kod("""klimat = np.array([[73, 67, 43],
                   [91, 88, 64],
                   [87, 134, 58],
                   [102, 43, 37],
                   [69, 96, 70]])
klimat.shape""")
L.md("`shape` podaje wymiary: 5 wierszy i 3 kolumny. `dtype` podaje typ elementów.")
L.kod("klimat.dtype")
L.md("Mnożenie macierzowe `@` (albo `np.matmul`) liczy plon dla wszystkich regionów naraz.")
L.kod("klimat @ wagi")

L.md("""## Wczytywanie danych z pliku

Plik `dane/climate.txt` zawiera 10 000 pomiarów w trzech kolumnach. `np.genfromtxt` wczytuje go do tablicy.""")
L.kod("""klimat = np.genfromtxt("dane/climate.txt", delimiter=",", skip_header=1)
print(klimat.shape)
klimat[:3]""")
L.md("Liczymy plon dla każdego wiersza i doklejamy go jako czwartą kolumnę. `reshape(-1, 1)` zamienia wektor w kolumnę.")
L.kod("""plony = klimat @ wagi
wyniki = np.concatenate((klimat, plony.reshape(-1, 1)), axis=1)
wyniki[:3]""")
L.md("`np.savetxt` zapisuje tablicę do pliku tekstowego.")
L.kod("""np.savetxt("dane/climate_wyniki.txt", wyniki, fmt="%.2f", delimiter=",",
           header="temperature,rainfall,humidity,yield_apples", comments="")""")
L.podsumowanie("`np.array(lista)`: tablica", "`np.dot(a, b)`, `a @ b`: iloczyn skalarny i macierzowy",
               "`.shape`, `.dtype`: wymiary i typ", "`np.genfromtxt`, `np.savetxt`: odczyt i zapis pliku",
               "`np.concatenate(..., axis=1)`, `.reshape(-1, 1)`: sklejanie i zmiana kształtu")

L.md("""## Działania i broadcasting

Działania arytmetyczne z liczbą dotyczą każdego elementu.""")
L.kod("""m = np.array([[1, 2, 3], [4, 5, 6]])
print(m + 10)
print(m * 2)""")
L.md("""Gdy kształty tablic się różnią, NumPy „rozciąga” mniejszą. Wiersz o 3 elementach dodaje się do każdego
wiersza macierzy 2 × 3. To się nazywa broadcasting.""")
L.kod("m + np.array([10, 20, 30])")
L.md("Porównanie daje tablicę wartości `True` i `False`. Jej suma to liczba elementów spełniających warunek.")
L.kod("""print(m > 2)
(m > 2).sum()""")

L.md("""## Indeksowanie i wycinki

W tablicy 2D podajemy najpierw wiersze, potem kolumny. Dwukropek oznacza „wszystko”.""")
L.kod("""print(klimat[0])          # pierwszy wiersz
print(klimat[:3, 1])      # opady z trzech pierwszych wierszy
print(klimat[-1, :])      # ostatni wiersz""")
L.md("Tablicą `True` i `False` można wybrać wiersze, tak jak filtr w arkuszu.")
L.kod("""gorace = klimat[klimat[:, 0] > 90]
print(gorace.shape)
gorace[:3]""")

L.md("""## Gotowe tablice i statystyki

NumPy tworzy tablice o zadanym kształcie i liczy statystyki. Argument `axis=0` liczy wzdłuż wierszy,
czyli osobno dla każdej kolumny.""")
L.kod("""print(np.zeros((2, 3)))
print(np.arange(0, 10, 2))
print(np.linspace(0, 1, 5))""")
L.kod("""print(klimat.mean(axis=0).round(2))
print(klimat.max(axis=0))
print(klimat.std(axis=0).round(2))""")

L.md("""## Zastosowanie: zwroty i wartość inwestycji

Losowe zwroty dzienne generujemy z ustalonym ziarnem (`seed`), żeby wynik był zawsze taki sam.
Średni zwrot 0,05% dziennie, odchylenie 1%, 250 dni sesyjnych.""")
L.kod("""rng = np.random.default_rng(seed=0)
zwroty = rng.normal(0.0005, 0.01, size=250)
zwroty[:5].round(4)""")
L.md("`np.cumprod` mnoży kolejne elementy narastająco. Mnożąc `1 + zwrot`, dostajemy wartość 1 zł po każdym dniu.")
L.kod("""wartosc = 1000 * np.cumprod(1 + zwroty)
print(wartosc[:3].round(2))
print(round(wartosc[-1], 2))""")
L.md("`np.argmax` i `np.argmin` zwracają pozycję największego i najmniejszego elementu.")
L.kod("""print(np.argmin(zwroty), zwroty.min().round(4))
print((zwroty < -0.02).sum())""")
L.podsumowanie("`+ - * /` z liczbą lub tablicą: element po elemencie, broadcasting",
               "`a[w, k]`, `a[:, 0]`, `a[a[:, 0] > 90]`: indeksowanie i filtr",
               "`np.zeros`, `np.arange`, `np.linspace`: gotowe tablice",
               "`.mean(axis=0)`, `.std`, `.max`, `.sum`: statystyki",
               "`np.random.default_rng(seed)`: generator losowy", "`np.cumprod`, `np.argmax`, `np.argmin`")

# ---------------------------------------------------------------- zadania
L.zadania()
L.q("Zrób tablicę `ceny` z cenami zamknięcia z pięciu dni: 100, 102, 99, 105, 104. Policz zwroty dzienne w procentach bez pętli.",
    "`ceny[1:] / ceny[:-1] - 1`.")
L.odp("""ceny = np.array([100, 102, 99, 105, 104])
zw = (ceny[1:] / ceny[:-1] - 1) * 100
zw.round(2)""")
L.kom("2,0%, −2,94%, 6,06%, −0,95%. Zwrotów jest o jeden mniej niż cen.")

L.q("Ile wierszy w `klimat` ma opady (kolumna 1) powyżej 80 i jednocześnie wilgotność (kolumna 2) poniżej 60?",
    "warunki łączymy znakiem `&`, każdy w nawiasie.")
L.odp("((klimat[:, 1] > 80) & (klimat[:, 2] < 60)).sum()")
L.kom("1214 wierszy z 10 000.")

L.q("Policz plon dla wag 0,4, 0,4 i 0,2 i podaj średni plon oraz numer wiersza z najwyższym plonem.")
L.odp("""p = klimat @ np.array([0.4, 0.4, 0.2])
print(p.mean().round(2), p.argmax(), p.max())""")
L.kom("Średni plon 60,03, najwyższy (98,6) w wierszu 3571.")

L.q("""Portfel ma 3 akcje. Macierz `ilosci` mówi, ile sztuk każdej akcji było w portfelu w kolejnych 4 miesiącach,
a wektor `cena` podaje ceny. Policz wartość portfela w każdym miesiącu jednym działaniem.""")
L.kod("""ilosci = np.array([[10, 5, 0],
                   [10, 5, 3],
                   [8, 5, 3],
                   [8, 7, 3]])
cena = np.array([50.0, 120.0, 300.0])""")
L.odp("ilosci @ cena")
L.kom("1100, 2000, 1900 i 2140.")

L.q("""Wygeneruj 1000 symulacji rocznej inwestycji 1000 zł: macierz zwrotów o kształcie (1000, 250) z tymi samymi
parametrami co wyżej i `seed=1`. Jaki odsetek symulacji kończy się stratą?""", "`np.cumprod(..., axis=1)` albo `np.prod(..., axis=1)`.", chetni=True)
L.odp("""rng = np.random.default_rng(seed=1)
z = rng.normal(0.0005, 0.01, size=(1000, 250))
koniec = 1000 * np.prod(1 + z, axis=1)
print((koniec < 1000).mean() * 100, koniec.mean().round(2))""")
L.kom("25% symulacji kończy się stratą, choć średnio inwestycja daje ok. 1126 zł. Dodatnia średnia nie gwarantuje zysku w pojedynczym roku.")

uruchom(L)
