from lib import Lekcja, uruchom

L = Lekcja(5, "wykresy", "Wykresy: matplotlib, pandas i seaborn",
"""Matplotlib rysuje wykresy, pandas ma do niego skróty (`.plot`), a seaborn dodaje gotowe wykresy statystyczne.
Część o wykresie liniowym korzysta z przykładu z kursu Zero to Pandas.""")

L.kod("""import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns""")

L.md("""## Wykres liniowy

Lista z plonami jabłek (w tonach na hektar) w kolejnych latach. `plt.plot` łączy punkty linią.
Średnik na końcu ukrywa techniczny opis obiektu, który zwraca funkcja.""")
L.kod("""lata = [2010, 2011, 2012, 2013, 2014, 2015]
jablka = [0.895, 0.91, 0.919, 0.926, 0.929, 0.931]
plt.plot(lata, jablka);""")
L.md("Wykres bez opisów osi i tytułu trudno przeczytać. Dodajemy je, a przy dwóch liniach także legendę i znaczniki punktów.")
L.kod("""pomarancze = [0.962, 0.941, 0.930, 0.923, 0.918, 0.908]
plt.plot(lata, jablka, marker="o")
plt.plot(lata, pomarancze, marker="x", linestyle="--")
plt.xlabel("Rok")
plt.ylabel("Plon (t/ha)")
plt.title("Plony w regionie Kanto")
plt.legend(["Jabłka", "Pomarańcze"]);""")
L.md("""`plt.figure(figsize=(szerokość, wysokość))` ustawia rozmiar wykresu w calach.

Dane z tabeli rysujemy metodą `.plot` w pandas. Kursy dwóch spółek w czasie:""")
L.kod("""df = pd.read_csv("dane/kursy_gielda.csv", parse_dates=["data"])
nike = df[df["spolka"] == "Nike"]
adidas = df[df["spolka"] == "Adidas"]

plt.figure(figsize=(10, 4))
plt.plot(nike["data"], nike["kurs"], label="Nike (USD)")
plt.plot(adidas["data"], adidas["kurs"], label="Adidas (EUR)")
plt.ylabel("Kurs")
plt.title("Kursy akcji")
plt.legend();""")
L.md("Kursy w różnych walutach nie nadają się do porównywania na jednej osi. W lekcji 9 przeliczymy je na wspólny start = 100.")
L.podsumowanie("`plt.plot(x, y)`: wykres liniowy", "`plt.xlabel`, `plt.ylabel`, `plt.title`, `plt.legend`: opisy",
               "`marker`, `linestyle`, `label`: wygląd linii", "`plt.figure(figsize=(10, 4))`: rozmiar")

L.md("""## Histogram

Histogram pokazuje rozkład jednej kolumny: na ile przedziałów (`bins`) dzielimy wartości i ile wierszy wpada do każdego.""")
L.kod("""domy = pd.read_csv("dane/housing.csv")
plt.hist(domy["median_house_value"], bins=50)
plt.xlabel("Mediana wartości domu (USD)")
plt.ylabel("Liczba dzielnic")
plt.title("Rozkład cen domów");""")
L.md("""Wysoki słupek na prawym końcu to limit 500 001 z lekcji 3. Na histogramie widać go od razu, w tabeli trzeba go szukać.

To samo można narysować przez pandas: `domy["median_house_value"].plot(kind="hist", bins=50)`.""")

L.md("""## Wykres słupkowy

Słupki porównują wartości między grupami. Najczęściej rysujemy wynik `groupby`.""")
L.kod("""ceny_wg_polozenia = domy.groupby("ocean_proximity")["median_house_value"].median().sort_values()
ceny_wg_polozenia.plot(kind="barh")
plt.xlabel("Mediana ceny (USD)")
plt.ylabel("")
plt.title("Cena domu a odległość od oceanu");""")
L.md("`kind=\"bar\"` daje słupki pionowe, `kind=\"barh\"` poziome. Przy długich nazwach grup poziome są czytelniejsze.")

L.md("""## Wykres punktowy

Wykres punktowy (scatter) pokazuje, czy dwie kolumny idą w parze. Przy wielu punktach `alpha` (przezroczystość)
i `s` (wielkość) pomagają zobaczyć, gdzie jest ich najwięcej.""")
L.kod("""plt.scatter(domy["median_income"], domy["median_house_value"], alpha=0.1, s=5)
plt.xlabel("Mediana dochodu (10 tys. USD)")
plt.ylabel("Mediana ceny domu (USD)")
plt.title("Dochód a cena domu");""")
L.md("Seaborn rysuje to samo i od razu koloruje punkty według kategorii (`hue`).")
L.kod("""sns.scatterplot(data=domy, x="longitude", y="latitude", hue="ocean_proximity", s=5)
plt.title("Dzielnice Kalifornii");""")
L.md("Bez mapy, z samych współrzędnych, widać kształt Kalifornii i wybrzeże.")

L.md("""## Wykres pudełkowy

Wykres pudełkowy pokazuje rozkład w każdej grupie: kreska w środku to mediana, pudełko to środkowe 50% wartości,
wąsy sięgają typowego zakresu, a kropki to wartości odstające.""")
L.kod("""sns.boxplot(data=df, x="spolka", y="kurs")
plt.xticks(rotation=45)
plt.title("Rozkład kursów");""")
L.md("Pudełka różnią się głównie poziomem ceny, bo spółki kosztują bardzo różnie. Ciekawsze są zwroty dzienne:")
L.kod("""df["zwrot"] = df.groupby("spolka")["kurs"].pct_change() * 100
sns.boxplot(data=df, x="spolka", y="zwrot")
plt.xticks(rotation=45)
plt.ylabel("Zwrot dzienny (%)")
plt.title("Rozkład zwrotów dziennych");""")

L.md("""## Mapa ciepła

Mapa ciepła koloruje komórki tabeli według wartości. Przydaje się do tabel z `groupby` i `unstack`.""")
L.kod("""df["rok"] = df["data"].dt.year
ryzyko = df.groupby(["spolka", "rok"])["zwrot"].std().unstack()
sns.heatmap(ryzyko, annot=True, fmt=".1f", cmap="Reds")
plt.title("Odchylenie zwrotów dziennych (%)");""")
L.podsumowanie("`plt.hist(x, bins=50)`: histogram", "`seria.plot(kind=\"bar\")`, `kind=\"barh\"`: słupki",
               "`plt.scatter(x, y, alpha=0.1, s=5)`, `sns.scatterplot(..., hue=\"kol\")`: punkty",
               "`sns.boxplot(data=df, x=\"grupa\", y=\"wartosc\")`: rozkład w grupach",
               "`sns.heatmap(tabela, annot=True)`: mapa ciepła", "`plt.xticks(rotation=45)`: obrót podpisów")

L.md("""## Kilka wykresów obok siebie i zapis

`plt.subplots` tworzy siatkę wykresów. Każdy rysujemy na osobnej osi `ax`, a metody mają przedrostek `set_`.""")
L.kod("""fig, axes = plt.subplots(1, 2, figsize=(12, 4))
axes[0].hist(domy["median_income"], bins=40)
axes[0].set_title("Dochód")
axes[1].hist(domy["housing_median_age"], bins=40)
axes[1].set_title("Wiek domów")
plt.tight_layout()
plt.savefig("dane/histogramy.png", dpi=150)""")
L.md("""`tight_layout` poprawia odstępy, a `savefig` zapisuje wykres do pliku. `savefig` wywołujemy przed końcem komórki.

Który wykres wybrać:

| Pytanie | Wykres |
|---|---|
| jak zmienia się w czasie | liniowy |
| jak rozkładają się wartości jednej kolumny | histogram |
| porównanie grup | słupkowy |
| czy dwie kolumny idą w parze | punktowy |
| rozkład w kilku grupach naraz | pudełkowy |
| tabela dwóch kategorii | mapa ciepła |""")

# ---------------------------------------------------------------- zadania
L.zadania()
L.q("Narysuj histogram `median_income` (40 przedziałów) z tytułem i opisami osi. Czy rozkład jest symetryczny?")
L.odp("""plt.hist(domy["median_income"], bins=40)
plt.xlabel("Mediana dochodu (10 tys. USD)")
plt.ylabel("Liczba dzielnic")
plt.title("Rozkład dochodu");""")
L.kom("Nie: większość dzielnic ma dochód 2–5, a długi ogon ciągnie się w prawo. To typowy kształt dla dochodów.")

L.q("Narysuj histogram `housing_median_age` (30 przedziałów). Ile dzielnic ma największą wartość tej kolumny? Co to oznacza?")
L.odp("""plt.hist(domy["housing_median_age"], bins=30)
plt.title("Wiek domów")
plt.show()
print(domy["housing_median_age"].max(), (domy["housing_median_age"] == domy["housing_median_age"].max()).sum())""")
L.kom("1273 dzielnice mają wiek dokładnie 52. To znów limit, jak przy cenie 500 001: starsze domy zapisano jako 52.")

L.q("Narysuj słupki pionowe z liczbą dzielnic w każdej kategorii `ocean_proximity`.", "`value_counts()` zwraca serię, którą można narysować.")
L.odp("""domy["ocean_proximity"].value_counts().plot(kind="bar")
plt.ylabel("Liczba dzielnic")
plt.xticks(rotation=0)
plt.title("Położenie dzielnic");""")
L.kom("Najwięcej dzielnic jest w odległości do godziny od oceanu (<1H OCEAN), na wyspie tylko 5.")

L.q("Narysuj wykres punktowy `total_rooms` i `households`. Policz korelację tych kolumn.", "`domy[\"a\"].corr(domy[\"b\"])`.")
L.odp("""plt.scatter(domy["total_rooms"], domy["households"], alpha=0.1, s=5)
plt.xlabel("Pokoje")
plt.ylabel("Gospodarstwa")
plt.show()
domy["total_rooms"].corr(domy["households"])""")
L.kom("Korelacja ok. 0,92: punkty układają się prawie w linię. Więcej pokoi w dzielnicy oznacza po prostu więcej gospodarstw.")

L.q("Narysuj współrzędne dzielnic (`longitude`, `latitude`), kolorując punkty według ceny.",
    "`plt.scatter(..., c=domy[\"median_house_value\"], cmap=\"viridis\", s=3)` i `plt.colorbar()`.")
L.odp("""plt.figure(figsize=(7, 6))
plt.scatter(domy["longitude"], domy["latitude"], c=domy["median_house_value"], cmap="viridis", s=3)
plt.colorbar(label="Cena (USD)")
plt.title("Ceny domów w Kalifornii");""")
L.kom("Najdroższe dzielnice leżą na wybrzeżu, w okolicach San Francisco i Los Angeles.")

L.q("Narysuj wykres pudełkowy `median_house_value` w podziale na `ocean_proximity` i zapisz go do pliku `dane/ceny_box.png`.")
L.odp("""sns.boxplot(data=domy, x="ocean_proximity", y="median_house_value")
plt.title("Cena domu a położenie")
plt.savefig("dane/ceny_box.png", dpi=150)""")
L.kom("W głębi lądu (INLAND) mediana jest najniższa, a w każdej grupie widać sufit 500 001.")

L.q("Narysuj kurs Juventusu i jego średnią z ostatnich 50 dni na jednym wykresie.",
    "`juve[\"kurs\"].rolling(50).mean()` liczy średnią z 50 ostatnich wierszy.")
L.odp("""juve = df[df["spolka"] == "Juventus"].copy()
juve["srednia_50"] = juve["kurs"].rolling(50).mean()
plt.figure(figsize=(10, 4))
plt.plot(juve["data"], juve["kurs"], label="kurs")
plt.plot(juve["data"], juve["srednia_50"], label="średnia 50 dni")
plt.legend()
plt.title("Juventus");""")
L.kom("Średnia ruchoma wygładza wykres. Kiedy kurs jest pod średnią, trend jest spadkowy.")

L.q("""Plik `dane/anscombe.csv` zawiera cztery zbiory punktów (kolumna `dataset`). Policz dla każdego średnią `x`,
średnią `y` i korelację, a potem narysuj je na czterech wykresach. Co z tego wynika?""",
    "`sns.relplot(data=a, x=\"x\", y=\"y\", col=\"dataset\", col_wrap=2)`.", chetni=True)
L.odp("""a = pd.read_csv("dane/anscombe.csv")
print(a.groupby("dataset")[["x", "y"]].mean().round(2))
print(a.groupby("dataset")[["x", "y"]].corr().round(2))
sns.relplot(data=a, x="x", y="y", col="dataset", col_wrap=2, height=3);""")
L.kom("Wszystkie cztery zbiory mają te same średnie (9 i 7,5) i korelację 0,82, a na wykresach wyglądają zupełnie inaczej. Same statystyki nie wystarczą, dane trzeba obejrzeć.")

uruchom(L)
