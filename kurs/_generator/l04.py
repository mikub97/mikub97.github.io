from lib import Lekcja, uruchom

L = Lekcja(4, "groupby", "Grupowanie: groupby",
"""`groupby` dzieli tabelę na grupy i w każdej liczy to samo. Dane to trzy lata notowań ośmiu spółek:
czterech klubów piłkarskich, trzech marek sportowych i CD Projektu.""")

L.md("""## Dane

`parse_dates` zamienia kolumnę z datami na typ daty, dzięki czemu pandas umie z niej wyciągnąć rok czy miesiąc.""")
L.kod("""import pandas as pd

df = pd.read_csv("dane/kursy_gielda.csv", parse_dates=["data"])
df = df.sort_values(["spolka", "data"]).reset_index(drop=True)
df.head()""")
L.md("Jeden wiersz to jedna spółka w jednym dniu. Kurs to cena zamknięcia w walucie z kolumny `waluta`.")
L.kod("""print(df.shape)
df["spolka"].value_counts()""")

L.md("""## Jedna spółka

Zacznijmy od jednej spółki. `pct_change` liczy zmianę względem poprzedniego wiersza, czyli zwrot dzienny.""")
L.kod("""nike = df[df["spolka"] == "Nike"].copy()
nike["zwrot"] = nike["kurs"].pct_change() * 100
nike[["data", "kurs", "zwrot"]].head()""")
L.md("""Średni zwrot mówi, ile średnio zarabiała akcja dziennie. Odchylenie standardowe zwrotów mówi, jak mocno kurs
skacze. To najprostsza miara ryzyka.""")
L.kod("""print(nike["zwrot"].mean())
print(nike["zwrot"].std())""")
L.md("Żeby policzyć to samo dla ośmiu spółek, trzeba by ośmiokrotnie powtórzyć ten kod. Do tego służy `groupby`.")

L.md("""## `groupby`

Zapis czyta się jak zdanie: pogrupuj po spółce, weź kolumnę `kurs`, policz średnią.""")
L.kod('df.groupby("spolka")["kurs"].mean()')
L.md("""Zwroty też liczymy przez `groupby`. Wtedy `pct_change` działa osobno w każdej spółce i pierwszy dzień Adidasa
nie porównuje się z ostatnim dniem Ajaxu.""")
L.kod("""df["zwrot"] = df.groupby("spolka")["kurs"].pct_change() * 100
df.groupby("spolka")["zwrot"].std().sort_values(ascending=False)""")
L.md("`agg` liczy kilka statystyk naraz.")
L.kod('df.groupby("spolka")["zwrot"].agg(["mean", "std", "min", "max"]).round(2)')
L.md("Można nadać kolumnom własne nazwy i liczyć je z różnych kolumn.")
L.kod("""df.groupby("spolka").agg(
    dni=("kurs", "size"),
    sredni_wolumen=("wolumen", "mean"),
    ryzyko=("zwrot", "std"),
).round(2)""")
L.md("`first` i `last` dają pierwszą i ostatnią wartość w grupie. Z nich liczymy zmianę kursu przez trzy lata.")
L.kod("""wyniki = df.groupby("spolka")["kurs"].agg(["first", "last"])
wyniki["zmiana_proc"] = (wyniki["last"] / wyniki["first"] - 1) * 100
wyniki.sort_values("zmiana_proc", ascending=False).round(1)""")
L.podsumowanie("`df.groupby(\"g\")[\"x\"].mean()`: statystyka w każdej grupie",
               "`df.groupby(\"g\")[\"x\"].pct_change()`: obliczenie wiersz po wierszu w każdej grupie",
               "`.agg([\"mean\", \"std\"])`, `.agg(nazwa=(\"kol\", \"funkcja\"))`: kilka statystyk",
               "`\"first\"`, `\"last\"`, `\"size\"`: pierwsza, ostatnia wartość i liczba wierszy")

L.md("""## Grupowanie po kilku kolumnach

Lista kolumn w `groupby` tworzy grupy z ich kombinacji. Najpierw wyciągamy rok z daty przez `.dt.year`.""")
L.kod("""df["rok"] = df["data"].dt.year
ryzyko_rok = df.groupby(["spolka", "rok"])["zwrot"].std()
ryzyko_rok.head(8)""")
L.md("Wynik ma dwupoziomowy indeks. `unstack` przenosi drugi poziom do kolumn i daje czytelną tabelę.")
L.kod("ryzyko_rok.unstack().round(2)")

L.md("""## `transform`: wynik grupy w każdym wierszu

`agg` zwraca jeden wiersz na grupę. `transform` zwraca wynik dla każdego wiersza, więc można go od razu zapisać
jako kolumnę. Tu: o ile zwrot danego dnia odbiega od średniego zwrotu spółki.""")
L.kod("""df["sredni_zwrot_spolki"] = df.groupby("spolka")["zwrot"].transform("mean")
df["odchylenie"] = df["zwrot"] - df["sredni_zwrot_spolki"]
df[["spolka", "data", "zwrot", "sredni_zwrot_spolki", "odchylenie"]].tail(3)""")

L.md("""## Grupy z liczb: `pd.cut`

`pd.cut` dzieli liczby na przedziały. Podzielmy dni na spadki powyżej 2%, zwykłe dni i wzrosty powyżej 2%,
a potem policzmy, ile takich dni miała każda spółka.""")
L.kod("""df["dzien"] = pd.cut(df["zwrot"], bins=[-100, -2, 2, 100], labels=["spadek", "zwykly", "wzrost"])
df.groupby(["spolka", "dzien"], observed=True).size().unstack()""")
L.podsumowanie("`groupby([\"a\", \"b\"])`, `.unstack()`: grupy z dwóch kolumn i tabela",
               "`.dt.year`, `.dt.month`: część daty",
               "`.transform(\"mean\")`: statystyka grupy w każdym wierszu",
               "`pd.cut(x, bins=..., labels=...)`: przedziały", "`observed=True`: tylko istniejące grupy")

# ---------------------------------------------------------------- zadania
L.zadania()
L.q("Policz średni dzienny zwrot każdej spółki i posortuj od najwyższego.")
L.odp('df.groupby("spolka")["zwrot"].mean().sort_values(ascending=False).round(3)')
L.kom("Najwyższy ma CD Projekt (ok. 0,15% dziennie), najniższy Nike (ok. −0,12%).")

L.q("Pogrupuj po kolumnie `typ` i policz odchylenie standardowe zwrotów. Co jest spokojniejsze: kluby czy marki?")
L.odp('df.groupby("typ")["zwrot"].std().round(2)')
L.kom("Kluby 1,98, marki 2,52. W tych latach akcje marek skakały bardziej niż akcje klubów.")

L.q("Ile dni ze zmianą kursu większą niż 5% (w górę lub w dół) miała każda spółka?",
    "`df[\"zwrot\"].abs() > 5`, potem `groupby` i `sum`.")
L.odp("""df["duzy_ruch"] = df["zwrot"].abs() > 5
df.groupby("spolka")["duzy_ruch"].sum().sort_values(ascending=False)""")
L.kom("Najwięcej Puma (47) i Juventus (45), najmniej Ajax (2).")

L.q("Dla każdej spółki znajdź datę najgorszego dnia i wielkość spadku.",
    "`df.loc[df.groupby(\"spolka\")[\"zwrot\"].idxmin()]`: `idxmin` zwraca numer wiersza z minimum w każdej grupie.")
L.odp('df.loc[df.groupby("spolka")["zwrot"].idxmin(), ["spolka", "data", "zwrot"]]')
L.kom("Największy spadek miała Puma (−22,8%), drugi Nike (−20%).")

L.q("Dodaj do tabeli `wyniki` kolumnę `z_1000`: ile zostałoby z 1000 zł zainwestowanych na początku w każdą spółkę.")
L.odp("""wyniki["z_1000"] = 1000 * wyniki["last"] / wyniki["first"]
wyniki.sort_values("z_1000", ascending=False).round(0)""")
L.kom("CD Projekt ok. 2506 zł, Nike ok. 320 zł.")

L.q("Policz średni dzienny wolumen Nike w każdym roku (grupuj po `rok`).")
L.odp('df[df["spolka"] == "Nike"].groupby("rok")["wolumen"].mean().round(0)')
L.kom("Z ok. 11 mln akcji dziennie (2023, tylko grudzień) do ok. 25 mln w 2026. Im niższy kurs, tym więcej akcji przechodzi z rąk do rąk.")

L.kod('domy = pd.read_csv("dane/housing.csv")')
L.q("Na danych `domy` z lekcji 3 policz medianę ceny domu (`median_house_value`) dla każdej wartości `ocean_proximity`.")
L.odp('domy.groupby("ocean_proximity")["median_house_value"].median().sort_values()')
L.kom("Najtaniej w głębi lądu (INLAND, ok. 108 tys.), najdrożej na wyspie (ISLAND, 5 dzielnic).")

L.q("""Podziel `median_income` na trzy grupy `niski`, `sredni`, `wysoki` (granice 0, 3, 5, 20) w kolumnie
`grupa_dochodu`. Ile dzielnic jest w każdej grupie i jaka jest w niej średnia cena domu?""")
L.odp("""domy["grupa_dochodu"] = pd.cut(domy["median_income"], bins=[0, 3, 5, 20], labels=["niski", "sredni", "wysoki"])
domy.groupby("grupa_dochodu", observed=True)["median_house_value"].agg(["count", "mean"]).round(0)""")
L.kom("Średnia cena rośnie z grupą dochodu, w grupie wysokiej (ok. 329 tys.) prawie 2,5 raza wyższa niż w niskiej (ok. 134 tys.).")

L.q("Zrób tabelę średnich cen domów z wierszami `ocean_proximity` i kolumnami `grupa_dochodu`.",
    "`groupby` po dwóch kolumnach i `unstack`.", chetni=True)
L.odp('domy.groupby(["ocean_proximity", "grupa_dochodu"], observed=True)["median_house_value"].mean().unstack().round(0)')
L.kom("W każdej grupie dochodu domy w głębi lądu są najtańsze.")

uruchom(L)
