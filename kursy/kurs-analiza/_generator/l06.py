from lib import Lekcja, uruchom

L = Lekcja(6, "czyszczenie_i_daty", "Czyszczenie danych i daty",
"""Prawdziwe dane mają braki, powtórzone wiersze, literówki i wartości niemożliwe. Zanim cokolwiek policzymy,
trzeba je znaleźć i zdecydować, co z nimi zrobić. Część z objaśnieniami korzysta z dziennych danych o COVID-19
we Włoszech z kursu Zero to Pandas, zadania z danych sklepu internetowego.""")

L.kod("""import pandas as pd
import matplotlib.pyplot as plt

covid = pd.read_csv("dane/italy-covid-daywise.csv")
covid.info()""")
L.md("Plik zawiera dzienne liczby nowych przypadków, zgonów i testów. Kolumna `new_tests` ma 135 wartości z 248.")

L.md("""## Braki danych

Brak wartości pandas zapisuje jako `NaN`. `isna` zwraca `True` w pustych komórkach, a `sum` liczy je w każdej kolumnie.""")
L.kod("covid.isna().sum()")
L.md("""`NaN` to nie to samo co zero. Tu oznacza, że Włochy nie podawały jeszcze dziennej liczby testów.
`first_valid_index` zwraca pierwszy wiersz z wartością.""")
L.kod("""i = covid["new_tests"].first_valid_index()
covid.loc[i - 2 : i + 2]""")
L.md("""Z brakami można zrobić trzy rzeczy: usunąć wiersze (`dropna`), wpisać wartość zastępczą (`fillna`)
albo zostawić je i pamiętać o nich przy liczeniu. Statystyki w pandas pomijają `NaN`, ale wiersze z brakami
nie zawsze można po prostu usunąć: tu stracilibyśmy wszystkie dni sprzed kwietnia.""")
L.kod("""print(len(covid.dropna()))
print(len(covid.dropna(subset=["new_cases"])))
covid["new_tests"].fillna(0).head(3)""")

L.md("""## Wartości niemożliwe

`describe` szybko pokazuje wartości, które nie powinny wystąpić. Liczba nowych przypadków nie może być ujemna.""")
L.kod("covid.describe().round(1)")
L.kod('covid[covid["new_cases"] < 0]')
L.md("""20 czerwca liczba przypadków wynosi −148. To korekta wcześniejszych danych albo błąd zapisu. Możliwe rozwiązania:
wpisać 0, wpisać średnią z sąsiednich dni albo usunąć wiersz. Wybór zależy od tego, do czego użyjemy danych.
Tu wpiszemy średnią z dnia przed i dnia po, korzystając z `.at`.""")
L.kod("""covid.at[172, "new_cases"] = (covid.at[171, "new_cases"] + covid.at[173, "new_cases"]) / 2
covid.loc[171:173]""")
L.podsumowanie("`.isna().sum()`: braki w kolumnach", "`.dropna()`, `.dropna(subset=[\"kol\"])`: usunięcie wierszy z brakami",
               "`.fillna(wartosc)`: wpisanie wartości", "`.first_valid_index()`: pierwszy niepusty wiersz",
               "`.describe()` i filtr: wyszukiwanie wartości niemożliwych", "`.at[w, \"kol\"] = x`: poprawka jednej wartości")

L.md("""## Duplikaty i tekst

`duplicated` zaznacza wiersze identyczne z którymś wcześniejszym, `drop_duplicates` je usuwa.""")
L.kod("""maly = pd.DataFrame({"klient": ["Ala", "Ola", "Ala", "Ewa"], "kraj": [" pl", "PL", " pl", "De"]})
print(maly.duplicated().sum())
maly = maly.drop_duplicates()
maly""")
L.md("""Tekst bywa zapisany niejednolicie: małe i wielkie litery, spacje na końcach. Metody tekstowe są dostępne
przez `.str` i działają na całej kolumnie.""")
L.kod("""maly["kraj"] = maly["kraj"].str.strip().str.upper()
maly["kraj"].value_counts()""")
L.md("Inne przydatne: `.str.lower()`, `.str.replace(\"a\", \"b\")`, `.str.contains(\"tekst\")`, `.str.len()`.")

L.md("""## Daty

Kolumna `date` ma typ `object`, czyli tekst. `pd.to_datetime` zamienia ją na daty.""")
L.kod("""covid["date"] = pd.to_datetime(covid["date"])
covid["date"].dtype""")
L.md("Z dat przez `.dt` wyciągamy rok, miesiąc, dzień tygodnia (0 to poniedziałek) albo nazwę dnia.")
L.kod("""covid["miesiac"] = covid["date"].dt.month
covid["dzien_tyg"] = covid["date"].dt.weekday
covid[["date", "miesiac", "dzien_tyg"]].tail(3)""")
L.md("Teraz można grupować po miesiącach.")
L.kod('covid.groupby("miesiac")[["new_cases", "new_deaths", "new_tests"]].sum()')
L.md("""Datę można też ustawić jako indeks. Wtedy `resample` grupuje po okresach: `"W"` to tydzień, `"ME"` miesiąc.
Tygodniowe sumy wygładzają dzienne wahania.""")
L.kod("""tygodnie = covid.set_index("date")["new_cases"].resample("W").sum()
tygodnie.plot(figsize=(10, 4), title="Nowe przypadki tygodniowo");""")
L.md("Z datami da się też filtrować i liczyć różnice.")
L.kod("""maj = covid[(covid["date"] >= "2020-05-01") & (covid["date"] < "2020-06-01")]
print(len(maj))
print(covid["date"].max() - covid["date"].min())""")
L.podsumowanie("`.duplicated()`, `.drop_duplicates()`: duplikaty",
               "`.str.strip()`, `.str.upper()`, `.str.contains()`: tekst",
               "`pd.to_datetime(kol)`: tekst na daty", "`.dt.month`, `.dt.weekday`, `.dt.day_name()`, `.dt.strftime(\"%Y-%m\")`: części daty",
               "`.set_index(\"data\").resample(\"W\").sum()`: sumy w okresach",
               "`df[df[\"data\"] >= \"2020-05-01\"]`: filtr po dacie")

# ---------------------------------------------------------------- zadania
L.zadania("""Plik `dane/zamowienia.csv` to roczna sprzedaż sklepu internetowego: jeden wiersz to jeden produkt w zamówieniu.
Dane są celowo zabrudzone. Plik `dane/produkty.csv` przyda się w lekcji 7.""")
L.kod("""df = pd.read_csv("dane/zamowienia.csv")
df.head()""")
L.q("Ile wierszy ma `df`? W których kolumnach są braki i ile?")
L.odp("""print(df.shape)
df.isna().sum()""")
L.kom("3869 wierszy. Braki: 46 w `cena_jedn` i 20 w `kraj`.")

L.q("Ile jest zduplikowanych wierszy? Usuń je i sprawdź `df.shape`.")
L.odp("""print(df.duplicated().sum())
df = df.drop_duplicates()
df.shape""")
L.kom("40 duplikatów, zostaje 3829 wierszy. Zamówienie zostało wysłane do systemu dwa razy.")

L.q("Usuń wiersze bez ceny (`cena_jedn`). Dlaczego nie wpisujemy w nie zera?")
L.odp("""df = df.dropna(subset=["cena_jedn"])
df.shape""")
L.kom("Zostaje 3784 wierszy. Zero zaniżyłoby przychód, a ceny nie da się odtworzyć: ten sam produkt bywał w promocji.")

L.q("Pokaż `value_counts()` kolumny `kraj`. Ujednolić zapis, a braki zastąp tekstem `nieznany`.")
L.odp("""print(df["kraj"].value_counts().head(8))
df["kraj"] = df["kraj"].str.strip().str.upper().fillna("nieznany")
df["kraj"].value_counts()""")
L.kom("Z 20 różnych zapisów zostają PL, SK, DE, CZ i nieznany.")

L.q("Ile wierszy ma `ilosc` mniejszą lub równą zero? Zostaw tylko dodatnie.")
L.odp("""print((df["ilosc"] <= 0).sum())
df = df[df["ilosc"] > 0].copy()
df.shape""")
L.kom("35 wierszy (zwroty i zera). Zostaje 3749.")

L.q("Pokaż 3 wiersze z największą `ilosc`. Czy któryś wygląda podejrzanie? Usuń go.")
L.odp("""print(df.nlargest(3, "ilosc"))
df = df[df["ilosc"] <= 100].copy()
df.shape""")
L.kom("4000 kubków w jednym zamówieniu to pomyłka albo zamówienie hurtowe. Ten jeden wiersz to 196 tys. zł, ok. 23% przychodu sklepu, gdyby go zostawić. Zostaje 3748 wierszy.")

L.q("Dodaj kolumnę `przychod` (`ilosc` × `cena_jedn`) i policz łączny przychód. Ile było różnych zamówień i klientów?",
    "`nunique()` liczy różne wartości.")
L.odp("""df["przychod"] = df["ilosc"] * df["cena_jedn"]
print(df["przychod"].sum().round(2))
print(df["zamowienie_id"].nunique(), df["klient_id"].nunique())""")
L.kom("645 317,10 zł z 1885 zamówień od 829 klientów.")

L.q("""Ile wynosi średnia wartość zamówienia? Uwaga: jeden wiersz to jedna pozycja, a nie całe zamówienie.""",
    "najpierw zsumuj `przychod` w każdym zamówieniu.")
L.odp("""print(df["przychod"].mean().round(2))
df.groupby("zamowienie_id")["przychod"].sum().mean().round(2)""")
L.kom("342,34 zł. Średnia z wierszy (ok. 172 zł) to średnia wartość pozycji, a nie koszyka.")

L.q("Zamień `data` na daty i policz przychód w każdym miesiącu. Narysuj go jako wykres słupkowy.")
L.odp("""df["data"] = pd.to_datetime(df["data"])
miesiace = df.groupby(df["data"].dt.month)["przychod"].sum()
miesiace.plot(kind="bar", title="Przychód w miesiącach")
plt.show()
miesiace.round(0)""")
L.kom("Przychód rośnie przez cały rok, od ok. 32 tys. w styczniu do ok. 102 tys. w grudniu (święta).")

L.q("Policz przychód w każdym dniu tygodnia. Kiedy sklep sprzedaje najmniej?", "`.dt.day_name()`.")
L.odp('df.groupby(df["data"].dt.day_name())["przychod"].sum().sort_values().round(0)')
L.kom("W weekendy: w sobotę i niedzielę po ok. 50 tys., w dni robocze ok. 100–120 tys.")

L.q("Zapisz oczyszczone dane do `dane/zamowienia_czyste.csv` bez indeksu. Przydadzą się w lekcjach 7 i 8.")
L.odp('df.to_csv("dane/zamowienia_czyste.csv", index=False)')

uruchom(L)
