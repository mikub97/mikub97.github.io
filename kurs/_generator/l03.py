from lib import Lekcja, uruchom

L = Lekcja(3, "pandas_podstawy", "Pandas: tabele danych",
"""Pandas służy do pracy z danymi w tabelach, podobnie jak arkusz kalkulacyjny. Dane to spis z Kalifornii z 1990 roku:
jeden wiersz to jedna dzielnica, z medianą wartości domu, medianą dochodu i liczbą mieszkańców.""")

L.md("""## Wczytanie pliku CSV

Bibliotekę importujemy zwyczajowo jako `pd`. Funkcja `pd.read_csv` wczytuje plik do obiektu `DataFrame`.""")
L.kod("""import pandas as pd

domy = pd.read_csv("dane/housing.csv")
type(domy)""")
L.kod("domy")
L.md("Notebook pokazuje początek i koniec tabeli. Metoda `info` podaje liczbę wierszy, typy kolumn i liczbę niepustych wartości.")
L.kod("domy.info()")
L.md("Kolumna `total_bedrooms` ma 20 433 wartości zamiast 20 640, czyli ma braki. Zajmiemy się nimi w lekcji o czyszczeniu danych. `describe` podaje statystyki kolumn liczbowych.")
L.kod("domy.describe().round(2)")
L.md("`shape` to liczba wierszy i kolumn, `columns` to nazwy kolumn.")
L.kod("""print(domy.shape)
domy.columns""")
L.podsumowanie("`pd.read_csv(plik)`: wczytanie CSV", "`.info()`: kolumny, typy, braki",
               "`.describe()`: statystyki", "`.shape`, `.columns`: wymiary i nazwy kolumn")

L.md("""## Kolumny i wiersze

Kolumnę wybieramy nazwą w nawiasach kwadratowych. Pojedyncza kolumna to obiekt `Series`: tablica NumPy z etykietami.""")
L.kod("""ceny = domy["median_house_value"]
print(type(ceny))
ceny.head()""")
L.md("Lista nazw w nawiasach daje tabelę z wybranymi kolumnami.")
L.kod('domy[["median_income", "median_house_value"]].head(3)')
L.md("""Wiersz wybieramy przez `.loc` (po etykiecie) albo `.iloc` (po pozycji). Pojedynczą wartość przez `.at`.
`head` i `tail` pokazują początek i koniec, `sample` losowe wiersze.""")
L.kod("domy.loc[100]")
L.kod("""print(domy.at[100, "median_house_value"])
domy.iloc[-3:]""")
L.kod("domy.sample(5, random_state=0)")
L.md("""Wybrana część tabeli może wskazywać na te same dane co oryginał. Jeśli będziemy ją zmieniać, robimy kopię
przez `.copy()`, wtedy zmiany nie dotkną oryginału.""")
L.kod("kopia = domy.copy()")
L.podsumowanie("`df[\"kol\"]`, `df[[\"a\", \"b\"]]`: kolumna i kilka kolumn",
               "`.loc[etykieta]`, `.iloc[pozycja]`, `.at[w, \"kol\"]`: wiersz i wartość",
               "`.head()`, `.tail()`, `.sample(n)`: podgląd", "`.copy()`: niezależna kopia")

L.md("""## Statystyki kolumny

Metody `mean`, `median`, `min`, `max`, `sum` i `std` liczą statystyki całej kolumny.""")
L.kod("""print(ceny.mean())
print(ceny.median())
print(ceny.min(), ceny.max())""")
L.md("""Średnia jest wyższa od mediany: kilka bardzo drogich dzielnic podciąga średnią w górę. Przy cenach i dochodach
mediana lepiej opisuje typową wartość.

Dla kolumn tekstowych przydają się `unique`, `nunique` i `value_counts`.""")
L.kod("""print(domy["ocean_proximity"].nunique())
domy["ocean_proximity"].value_counts()""")

L.md("""## Filtrowanie wierszy

Porównanie kolumny z wartością daje serię `True` i `False`. Wstawiona w nawiasy kwadratowe wybiera wiersze z `True`.""")
L.kod("""drogie = domy[domy["median_house_value"] > 400_000]
len(drogie)""")
L.md("Warunki łączymy przez `&` (i) oraz `|` (lub). Każdy warunek musi być w nawiasie.")
L.kod("""wybrane = domy[(domy["median_income"] > 8) & (domy["ocean_proximity"] == "INLAND")]
wybrane[["median_income", "median_house_value", "ocean_proximity"]].head()""")
L.md("Średnia z serii `True` i `False` to odsetek wierszy spełniających warunek.")
L.kod('(domy["median_house_value"] > 400_000).mean() * 100')
L.md("""Na końcu widać coś nietypowego: najwyższa cena w danych to dokładnie 500 001. Tyle dzielnic ma tę wartość:""")
L.kod('(domy["median_house_value"] == 500_001).sum()')
L.md("""To nie jest prawdziwa cena, tylko górny limit, którym autorzy spisu zastąpili wyższe wartości. Takie rzeczy
trzeba wyłapywać, zanim zaczniemy wyciągać wnioski z danych.""")
L.podsumowanie("`.mean()`, `.median()`, `.min()`, `.max()`, `.sum()`, `.std()`: statystyki",
               "`.unique()`, `.nunique()`, `.value_counts()`: wartości w kolumnie",
               "`df[df[\"kol\"] > x]`: filtr", "`&`, `|`, nawiasy: kilka warunków",
               "`(warunek).mean()`: odsetek")

L.md("""## Nowe kolumny i sortowanie

Działania na kolumnach wykonują się dla wszystkich wierszy naraz. Wynik zapisujemy jako nową kolumnę.""")
L.kod("""domy["osoby_na_dom"] = (domy["population"] / domy["households"]).round(2)
domy[["population", "households", "osoby_na_dom"]].head()""")
L.md("Kolumnę usuwamy przez `drop`. Bez przypisania wyniku tabela się nie zmieni.")
L.kod("""domy = domy.drop(columns=["osoby_na_dom"])
domy.columns""")
L.md("`sort_values` sortuje wiersze. `ascending=False` oznacza od największej. `nlargest` i `nsmallest` to skróty.")
L.kod('domy.sort_values("median_income", ascending=False).head()')
L.kod('domy.nlargest(3, "population")[["population", "households", "median_house_value"]]')

L.md("""## Zapis do pliku

`to_csv` zapisuje tabelę. `index=False` pomija numery wierszy.""")
L.kod('drogie.to_csv("dane/drogie_dzielnice.csv", index=False)')
L.podsumowanie("`df[\"nowa\"] = df[\"a\"] / df[\"b\"]`: nowa kolumna", "`.drop(columns=[...])`: usunięcie",
               "`.sort_values(\"kol\", ascending=False)`, `.nlargest(n, \"kol\")`: sortowanie",
               "`.round(2)`: zaokrąglenie", "`.to_csv(plik, index=False)`: zapis")

# ---------------------------------------------------------------- zadania
L.zadania("""Zadania 1–6 dotyczą tabeli `domy`. Zadania 7–12 to dane o krajach, przetłumaczone z ćwiczeń kursu
Zero to Pandas. Rozwiązania są w pliku `_rozwiazania`.""")
L.q("Ile procent dzielnic ma medianę wartości domu powyżej 200 000?")
L.odp('(domy["median_house_value"] > 200_000).mean() * 100')
L.kom("42,2%.")

L.q("Wybierz dzielnice, w których `housing_median_age` jest mniejsze niż 20, a `median_income` większe niż 5. Ile ich jest?")
L.odp("""nowe_bogate = domy[(domy["housing_median_age"] < 20) & (domy["median_income"] > 5)]
len(nowe_bogate)""")
L.kom("1662 dzielnice.")

L.q("Policz średnią cenę domu dla dzielnic z populacją powyżej 2000 i porównaj ze średnią dla wszystkich.")
L.odp("""print(domy[domy["population"] > 2000]["median_house_value"].mean())
print(domy["median_house_value"].mean())""")
L.kom("Ok. 201,4 tys. w dużych dzielnicach wobec ok. 206,9 tys. ogółem. Różnica jest niewielka: liczba mieszkańców mało mówi o cenie.")

L.q("Dodaj kolumnę `udzial_sypialni`: `total_bedrooms` podzielone przez `total_rooms`, zaokrąglone do 2 miejsc. Jaka jest jej mediana?")
L.odp("""domy["udzial_sypialni"] = (domy["total_bedrooms"] / domy["total_rooms"]).round(2)
domy["udzial_sypialni"].median()""")
L.kom("0,2: co piąte pomieszczenie to sypialnia.")

L.q("Porównaj medianę `median_income` w 100 najtańszych i w 100 najdroższych dzielnicach.", "`nsmallest` i `nlargest`.")
L.odp("""print(domy.nsmallest(100, "median_house_value")["median_income"].median())
print(domy.nlargest(100, "median_house_value")["median_income"].median())""")
L.kom("1,69 wobec 8,98 (w dziesiątkach tysięcy dolarów rocznie). W najdroższych dzielnicach dochód jest ponad pięć razy wyższy.")

L.q("Ile dzielnic ma cenę równą limitowi 500 001? Zrób tabelę `domy_bez_limitu` bez nich i zapisz jej średnią cenę.")
L.odp("""print((domy["median_house_value"] == 500_001).sum())
domy_bez_limitu = domy[domy["median_house_value"] < 500_001]
domy_bez_limitu["median_house_value"].mean()""")
L.kom("965 dzielnic. Bez nich średnia spada z ok. 206,9 tys. do ok. 192,5 tys.")

L.kod("""kraje = pd.read_csv("dane/countries.csv")
kraje.head()""")
L.q("Ile krajów jest w tabeli `kraje`?", "`.shape`.")
L.odp("""liczba_krajow = kraje.shape[0]
liczba_krajow""", "liczba_krajow = ...\nliczba_krajow")
L.kom("210 krajów.")

L.q("Wypisz kontynenty bez powtórzeń.", "`.unique()`.")
L.odp('kraje["continent"].unique()')
L.kom("Asia, Europe, Africa, North America, South America, Oceania.")

L.q("Ile wynosi łączna populacja wszystkich krajów?")
L.odp('kraje["population"].sum()')
L.kom("Ok. 7,76 mld.")

L.q("Pokaż 10 najludniejszych krajów.", "`sort_values` i `head`.")
L.odp('kraje.sort_values("population", ascending=False).head(10)')
L.kom("Na czele Chiny, Indie i USA.")

L.q("Dodaj kolumnę `gdp`: populacja razy PKB na mieszkańca. Które 5 krajów ma największy PKB?")
L.odp("""kraje["gdp"] = kraje["population"] * kraje["gdp_per_capita"]
kraje.nlargest(5, "gdp")[["location", "gdp"]]""")
L.kom("Chiny, USA, Indie, Japonia, Niemcy. W tych danych PKB liczony jest według parytetu siły nabywczej, dlatego Chiny są przed USA.")

L.q("Wśród krajów z populacją powyżej 100 mln znajdź 10 z najniższym PKB na mieszkańca.")
L.odp('kraje[kraje["population"] > 1e8].sort_values("gdp_per_capita").head(10)')
L.kom("Na czele Etiopia, Bangladesz i Nigeria.")

L.q("""Policz średnią długość życia na świecie ważoną populacją: suma (długość życia × populacja) podzielona przez
łączną populację. Dlaczego różni się od zwykłej średniej?""", chetni=True)
L.odp("""wazona = (kraje["life_expectancy"] * kraje["population"]).sum() / kraje["population"].sum()
print(wazona, kraje["life_expectancy"].mean())""")
L.kom("Ok. 72,7 roku wobec 73,5. Zwykła średnia liczy każdy kraj tak samo, a ważona uwzględnia, że w dużych krajach mieszka więcej ludzi.")

uruchom(L)
