from lib import Lekcja, uruchom

L = Lekcja(9, "gielda_zwroty_ryzyko", "Giełda: zwroty, ryzyko, korelacje i beta",
"""Trzy lata notowań indeksu S&P 500 i siedmiu spółek amerykańskich. Liczymy, ile zarobiłaby inwestycja, jak bardzo
skakał kurs, jak duże były spadki od szczytu i na ile spółki chodzą razem z rynkiem.""")

L.md("""## Dane w formacie szerokim

Plik jest w formacie długim. `pivot_table` z lekcji 7 robi z niego tabelę z datami w wierszach i spółkami w kolumnach.""")
L.kod("""import pandas as pd
import numpy as np
import matplotlib.pyplot as plt

df = pd.read_csv("dane/kursy_usa.csv", parse_dates=["data"])
kursy = df.pivot_table(index="data", columns="spolka", values="kurs")
print(kursy.shape)
kursy.tail(3).round(2)""")
L.md("S&P 500 to indeks 500 największych spółek w USA. Traktujemy go jako „rynek”, z którym porównujemy pojedyncze spółki.")

L.md("""## Wspólny start = 100

Kursy mają różne rzędy wielkości. Dzielimy każdą kolumnę przez jej pierwszą wartość i mnożymy przez 100: wynik mówi,
ile byłoby warte 100 zł zainwestowane pierwszego dnia.""")
L.kod("""start100 = kursy / kursy.iloc[0] * 100
start100.plot(figsize=(10, 5), title="Wartość 100 zł zainwestowanych 5 grudnia 2023")
plt.ylabel("zł");""")
L.kod('start100.iloc[-1].sort_values(ascending=False).round(1)')

L.md("""## Zwroty dzienne

Zwrot dzienny to zmiana kursu wobec poprzedniej sesji. `pct_change` liczy go dla wszystkich kolumn naraz,
`dropna` usuwa pierwszy wiersz bez poprzednika.""")
L.kod("""zwroty = kursy.pct_change().dropna() * 100
zwroty.head(3).round(2)""")
L.md("""Zwrotów dziennych nie wolno sumować, żeby dostać zwrot za cały okres. Procenty się składają: łączny zwrot to
iloczyn `(1 + r)` minus 1. Porównajmy oba sposoby z faktyczną zmianą kursu Tesli.""")
L.kod("""r = zwroty["Tesla"] / 100
print("suma:      ", round(zwroty["Tesla"].sum(), 1))
print("iloczyn:   ", round(((1 + r).prod() - 1) * 100, 1))
print("faktycznie:", round((kursy["Tesla"].iloc[-1] / kursy["Tesla"].iloc[0] - 1) * 100, 1))""")
L.md("Iloczyn zgadza się z faktyczną zmianą, suma nie.")
L.podsumowanie("`df.pivot_table(index=\"data\", columns=\"spolka\", values=\"kurs\")`: tabela szeroka",
               "`kursy / kursy.iloc[0] * 100`: wspólny start = 100",
               "`kursy.pct_change() * 100`: zwroty dzienne", "`(1 + r).prod() - 1`: łączny zwrot ze zwrotów dziennych")

L.md("""## Ryzyko

Odchylenie standardowe zwrotów dziennych mówi, jak mocno kurs skacze. W finansach podaje się je w skali roku:
mnożymy przez pierwiastek z 252, bo tyle jest sesji w roku. To jest **zmienność roczna**.""")
L.kod("""ryzyko = pd.DataFrame({
    "zwrot_proc": (kursy.iloc[-1] / kursy.iloc[0] - 1) * 100,
    "zmiennosc_roczna": zwroty.std() * np.sqrt(252),
})
ryzyko.sort_values("zmiennosc_roczna").round(1)""")
L.md("Wykres ryzyko–zwrot pokazuje obie liczby naraz. `plt.annotate` podpisuje punkty.")
L.kod("""plt.scatter(ryzyko["zmiennosc_roczna"], ryzyko["zwrot_proc"])
for nazwa, w in ryzyko.iterrows():
    plt.annotate(nazwa, (w["zmiennosc_roczna"], w["zwrot_proc"]))
plt.xlabel("Zmienność roczna (%)")
plt.ylabel("Zwrot za 3 lata (%)")
plt.title("Ryzyko a zwrot");""")
L.md("""Wyższe ryzyko nie gwarantuje wyższego zwrotu. Daje tylko szansę na niego, razem z ryzykiem dużej straty.

Druga miara ryzyka to **obsunięcie** (drawdown): o ile procent kurs jest poniżej swojego dotychczasowego maksimum.
`cummax` daje maksimum od początku do danego dnia.""")
L.kod("""szczyt = kursy.cummax()
obsuniecie = (kursy / szczyt - 1) * 100
obsuniecie[["S&P 500", "Tesla"]].plot(figsize=(10, 4), title="Obsunięcie od szczytu (%)")
obsuniecie.min().sort_values().round(1)""")
L.md("Najgorsze obsunięcie mówi, ile inwestor stracił w najgorszym momencie, gdyby kupił na szczycie.")

L.md("""## Okna kroczące

`rolling(n)` liczy statystykę z ostatnich `n` wierszy, osobno dla każdego dnia. Średnia z 50 sesji wygładza kurs.""")
L.kod("""nv = kursy[["Nvidia"]].copy()
nv["srednia_50"] = nv["Nvidia"].rolling(50).mean()
nv.plot(figsize=(10, 4), title="Nvidia i średnia z 50 sesji");""")
L.md("Odchylenie z 30 ostatnich sesji pokazuje, jak zmienność zmienia się w czasie.")
L.kod("""zm30 = zwroty["S&P 500"].rolling(30).std() * np.sqrt(252)
zm30.plot(figsize=(10, 3), title="S&P 500: zmienność roczna liczona z 30 sesji")
print(zm30.idxmax().date(), round(zm30.max(), 1))""")
L.podsumowanie("`zwroty.std() * np.sqrt(252)`: zmienność roczna",
               "`kursy.cummax()`, `kursy / szczyt - 1`: obsunięcie od szczytu",
               "`.rolling(50).mean()`, `.rolling(30).std()`: statystyki kroczące",
               "`plt.annotate(tekst, (x, y))`: podpis punktu", "`.iterrows()`: pętla po wierszach")

L.md("""## Korelacje i beta

`corr` liczy korelację każdej kolumny z każdą: 1 oznacza, że zwroty idą razem, 0 brak związku, −1 ruch przeciwny.""")
L.kod("""import seaborn as sns
kor = zwroty.corr()
sns.heatmap(kor, annot=True, fmt=".2f", cmap="RdBu_r", vmin=-1, vmax=1)
plt.title("Korelacje zwrotów dziennych");""")
L.md("""**Beta** mówi, o ile procent zmienia się zwykle spółka, gdy rynek zmienia się o 1%. Beta 2 to spółka, która
wzmacnia ruchy rynku, beta 0,5 to spółka spokojniejsza od rynku. Liczy się ją jako kowariancję zwrotów spółki
i rynku podzieloną przez wariancję zwrotów rynku.""")
L.kod("""rynek = zwroty["S&P 500"]
beta_nvidia = zwroty["Nvidia"].cov(rynek) / rynek.var()
beta_nvidia""")
L.md("W lekcji 12 zobaczymy, że beta to nachylenie prostej regresji zwrotów spółki względem zwrotów rynku.")
L.kod("""plt.scatter(rynek, zwroty["Nvidia"], alpha=0.4, s=8)
x = np.linspace(rynek.min(), rynek.max(), 2)
plt.plot(x, beta_nvidia * x, color="red")
plt.xlabel("S&P 500 (%)")
plt.ylabel("Nvidia (%)")
plt.title("Zwroty dzienne Nvidii wobec rynku");""")
L.podsumowanie("`zwroty.corr()`: macierz korelacji", "`a.cov(b) / b.var()`: beta spółki względem rynku")

# ---------------------------------------------------------------- zadania
L.zadania()
L.q("Która spółka ma najwyższą zmienność roczną, a która najniższą? Ile razy większa jest zmienność Tesli od zmienności S&P 500?")
L.odp("""print(ryzyko["zmiennosc_roczna"].sort_values().round(1))
ryzyko.loc["Tesla", "zmiennosc_roczna"] / ryzyko.loc["S&P 500", "zmiennosc_roczna"]""")
L.kom("Najwyższą zmienność ma Tesla (58,6%), najniższą sam S&P 500 (15,7%), a ze spółek Coca-Cola (16,8%). Tesla jest ok. 3,7 raza bardziej zmienna niż rynek.")

L.q("Pokaż 5 najgorszych i 5 najlepszych sesji S&P 500. Czy najgorsze i najlepsze dni leżą blisko siebie w czasie?")
L.odp("""print(zwroty["S&P 500"].nsmallest(5).round(2))
print(zwroty["S&P 500"].nlargest(5).round(2))""")
L.kom("Najgorsze były 3 i 4 kwietnia 2025, a najlepszy 9 kwietnia 2025 (+9,5%), kilka dni później. Podobnie w listopadzie 2026. Duże spadki i duże wzrosty przychodzą razem, w okresach nerwowości.")

L.q("Narysuj histogramy zwrotów dziennych S&P 500 i Nvidii na jednym wykresie (`alpha=0.5`, 80 przedziałów).")
L.odp("""plt.hist(zwroty["Nvidia"], bins=80, alpha=0.5, label="Nvidia")
plt.hist(zwroty["S&P 500"], bins=80, alpha=0.5, label="S&P 500")
plt.legend()
plt.xlabel("Zwrot dzienny (%)")
plt.title("Rozkład zwrotów dziennych");""")
L.kom("Rozkład Nvidii jest dużo szerszy. Oba są skupione wokół zera i mają pojedyncze dni bardzo daleko od środka.")

L.q("W ilu procentach sesji kurs Nvidii był powyżej swojej średniej z 50 sesji? A S&P 500?")
L.odp("""for s in ["Nvidia", "S&P 500"]:
    nad = kursy[s] > kursy[s].rolling(50).mean()
    print(s, round(nad.mean() * 100, 1))""")
L.kom("Nvidia 59,8% sesji, S&P 500 70,1%. Przy rosnącym trendzie kurs częściej jest nad średnią niż pod nią.")

L.q("Policz betę wszystkich siedmiu spółek względem S&P 500 i posortuj od najwyższej.",
    "pętla po `zwroty.columns.drop(\"S&P 500\")` albo `zwroty.cov()[\"S&P 500\"] / rynek.var()`.")
L.odp("""bety = zwroty.cov()["S&P 500"] / rynek.var()
bety.drop("S&P 500").sort_values(ascending=False).round(2)""")
L.kom("Tesla (2,28) i Nvidia (2,27) wzmacniają ruchy rynku ponad dwukrotnie, Apple (1,00) chodzi jak rynek, a Coca-Cola i J&J mają betę ok. 0: w tym okresie w ogóle nie szły za rynkiem.")

L.q("Które dwie spółki są najmniej skorelowane z rynkiem? Policz korelacje z S&P 500 i posortuj.")
L.odp('kor["S&P 500"].drop("S&P 500").sort_values().round(2)')
L.kom("Coca-Cola (−0,03) i J&J (−0,01). To nie błąd w pliku, świeże dane z Yahoo dają to samo. Ze sobą te dwie spółki są skorelowane (0,43).")

L.q("""Portfel: po 1/7 kwoty w każdą z siedmiu spółek, bez dokupowania. Policz jego wartość ze startem 100
(średnia z kolumn `start100` bez S&P 500), jego zmienność roczną i największe obsunięcie. Porównaj z S&P 500.""",
    "`portfel = start100.drop(columns=\"S&P 500\").mean(axis=1)`.")
L.odp("""portfel = start100.drop(columns="S&P 500").mean(axis=1)
zw_p = portfel.pct_change().dropna() * 100
print("koniec:", round(portfel.iloc[-1], 1), "zmienność:", round(zw_p.std() * np.sqrt(252), 1),
      "obsunięcie:", round((portfel / portfel.cummax() - 1).min() * 100, 1))
print("S&P 500 koniec:", round(start100["S&P 500"].iloc[-1], 1), "zmienność:", round(ryzyko.loc["S&P 500", "zmiennosc_roczna"], 1),
      "obsunięcie:", round(obsuniecie["S&P 500"].min(), 1))""")
L.kom("Portfel kończy na 210,1 wobec 159,8 dla S&P 500, ma większą zmienność (23,1% wobec 15,7%) i głębsze obsunięcie (−23,3% wobec −18,9%). Jego zmienność jest jednak dużo niższa niż średnia zmienność spółek w portfelu (ok. 35%): spółki nie spadają naraz, więc ich wahania częściowo się znoszą. To jest dywersyfikacja.")

L.q("""Policz betę Nvidii w oknach po 120 sesji (okno przesuwane o jedną sesję) i narysuj ją. Czy beta jest stała?""",
    "`zwroty[\"Nvidia\"].rolling(120).cov(rynek) / rynek.rolling(120).var()`.", chetni=True)
L.odp("""beta_120 = zwroty["Nvidia"].rolling(120).cov(rynek) / rynek.rolling(120).var()
beta_120.plot(figsize=(10, 3), title="Beta Nvidii, okno 120 sesji")
plt.show()
print(beta_120.min().round(2), beta_120.max().round(2))""")
L.kom("Beta Nvidii wahała się od 1,64 do 3,22. Nie jest stała, więc beta z jednego okresu nie musi pasować do następnego. Wrócimy do tego w lekcji 13.")

uruchom(L)
