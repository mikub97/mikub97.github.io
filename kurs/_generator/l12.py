from lib import Lekcja, uruchom

L = Lekcja(12, "regresja_liniowa", "Regresja liniowa",
"""Regresja liniowa dopasowuje prostą do punktów i pozwala przewidywać jedną liczbę na podstawie innych. Zaczynamy od
małych danych sklepu, potem ceny domów w Kalifornii i model z wieloma kolumnami w `scikit-learn`.""")

L.kod("""import pandas as pd
import numpy as np
import matplotlib.pyplot as plt

sklep = pd.DataFrame({
    "reklama":  [1.0, 2.0, 2.5, 3.0, 4.0, 4.5, 5.0, 6.0, 7.0, 7.5, 8.5, 9.5],   # tys. zł miesięcznie
    "przychod": [24, 27, 31, 28, 33, 36, 34, 39, 43, 41, 47, 49],              # tys. zł
})
plt.scatter(sklep["reklama"], sklep["przychod"])
plt.xlabel("Reklama (tys. zł)")
plt.ylabel("Przychód (tys. zł)");""")

L.md("""## Prosta i reszty

Prosta to `y = a · x + b`. `a` (nachylenie) mówi, o ile rośnie `y`, gdy `x` rośnie o 1. `b` (wyraz wolny) to `y`
przy `x = 0`. Spróbujmy prostej `a = 3`, `b = 20` i policzmy **reszty**: różnice między prawdziwym przychodem a prognozą.""")
L.kod("""t = sklep.copy()
t["prognoza"] = 3 * t["reklama"] + 20
t["reszta"] = t["przychod"] - t["prognoza"]
print("suma kwadratów reszt:", (t["reszta"] ** 2).sum())
t.head()""")
L.md("""Reszty podnosimy do kwadratu, żeby dodatnie i ujemne się nie znosiły. **Metoda najmniejszych kwadratów** wybiera
prostą z najmniejszą sumą kwadratów reszt. Liczy ją `np.polyfit` (1 oznacza wielomian stopnia 1, czyli prostą).""")
L.kod("""a, b = np.polyfit(sklep["reklama"], sklep["przychod"], 1)
prognoza = a * sklep["reklama"] + b
print(round(a, 3), round(b, 3))
print("suma kwadratów reszt:", round(((sklep["przychod"] - prognoza) ** 2).sum(), 2))""")
L.kod("""plt.scatter(sklep["reklama"], sklep["przychod"])
x = np.array([0, 10])
plt.plot(x, a * x + b, color="red")
plt.xlabel("Reklama (tys. zł)")
plt.ylabel("Przychód (tys. zł)")
plt.title("Prosta najmniejszych kwadratów");""")
L.md("""Każdy dodatkowy tysiąc złotych na reklamę wiąże się średnio z ok. 2,9 tys. zł przychodu więcej.

## Jak dobra jest prosta: R²

**R²** mówi, jaką część zmienności `y` wyjaśnia prosta: 1 to wszystkie punkty na prostej, 0 to prosta nie pomaga
wcale. Przy jednej zmiennej R² to kwadrat korelacji.""")
L.kod("""r = sklep["reklama"].corr(sklep["przychod"])
r ** 2""")
L.podsumowanie("`y = a * x + b`: prosta, `a` nachylenie, `b` wyraz wolny", "reszta = prawdziwe − prognoza",
               "`a, b = np.polyfit(x, y, 1)`: prosta najmniejszych kwadratów", "R² = `x.corr(y) ** 2` przy jednej zmiennej")

L.md("""## Prawdziwe dane: dochód a cena domu

`median_income` jest w dziesiątkach tysięcy dolarów, więc `a` mówi, o ile dolarów rośnie cena przy dochodzie
wyższym o 10 tys. USD rocznie.""")
L.kod("""domy = pd.read_csv("dane/housing.csv")
a, b = np.polyfit(domy["median_income"], domy["median_house_value"], 1)
print(round(a), round(b), round(domy["median_income"].corr(domy["median_house_value"]) ** 2, 3))""")
L.kod("""plt.scatter(domy["median_income"], domy["median_house_value"], alpha=0.1, s=4)
x = np.array([0, 15])
plt.plot(x, a * x + b, color="red")
plt.xlabel("Mediana dochodu (10 tys. USD)")
plt.ylabel("Mediana ceny (USD)");""")
L.md("""Prosta wyjaśnia ok. 47% zmienności cen. Na wykresie widać też poziomą linię na 500 001: limit z lekcji 3.
Dzielnice z obciętą ceną wpływają na prostą, zadanie 4 sprawdza, jak bardzo.""")

L.md("""## `scikit-learn`: wiele zmiennych

`scikit-learn` (`sklearn`) to biblioteka z modelami uczenia maszynowego. Każdy model używa tych samych kroków:
tworzymy model, uczymy go metodą `fit(X, y)`, przewidujemy metodą `predict(X)`. `X` to tabela z kolumnami
wejściowymi (cechami), `y` to kolumna, którą przewidujemy.""")
L.kod("""from sklearn.linear_model import LinearRegression

model = LinearRegression()
model.fit(domy[["median_income"]], domy["median_house_value"])
print(model.coef_, model.intercept_)""")
L.md("Wynik jest taki sam jak z `polyfit`. Teraz dodajmy kolejne kolumny. `total_bedrooms` ma braki, więc pomijamy wiersze z brakami.")
L.kod("""d = domy.dropna().copy()
d["pokoje_na_dom"] = d["total_rooms"] / d["households"]
d["osoby_na_dom"] = d["population"] / d["households"]
cechy = ["median_income", "housing_median_age", "pokoje_na_dom", "osoby_na_dom"]

model = LinearRegression().fit(d[cechy], d["median_house_value"])
pd.Series(model.coef_, index=cechy).round(1)""")
L.md("""Każdy współczynnik mówi, o ile zmienia się prognoza, gdy dana cecha rośnie o 1, **a pozostałe się nie zmieniają**.
`score` zwraca R².""")
L.kod('model.score(d[cechy], d["median_house_value"])')
L.md("""Kolumny tekstowej, jak `ocean_proximity`, model nie przyjmie bezpośrednio. `pd.get_dummies` zamienia ją na
kolumny 0/1, po jednej na kategorię. `drop_first=True` usuwa jedną z nich: jest kategorią odniesienia.""")
L.kod("""polozenie = pd.get_dummies(d["ocean_proximity"], drop_first=True, dtype=int)
X = pd.concat([d[cechy], polozenie], axis=1)
model = LinearRegression().fit(X, d["median_house_value"])
print(round(model.score(X, d["median_house_value"]), 3))
pd.Series(model.coef_, index=X.columns).round(0)""")
L.md("Współczynnik `INLAND` mówi, o ile tańszy jest dom w głębi lądu niż porównywalny dom w kategorii odniesienia (`<1H OCEAN`).")
L.podsumowanie("`model = LinearRegression()`, `model.fit(X, y)`, `model.predict(X)`: schemat sklearn",
               "`model.coef_`, `model.intercept_`: współczynniki", "`model.score(X, y)`: R²",
               "`pd.get_dummies(kol, drop_first=True, dtype=int)`: kategorie jako kolumny 0/1")

L.md("""## Pułapki

1. **Najpierw wykres.** Dane z lekcji 5 (Anscombe) dają cztery identyczne proste, choć tylko jedna z nich ma sens.
2. **Ekstrapolacja.** Prosta opisuje dane w zakresie, w którym je mamy. Prognoza daleko poza nim to zgadywanie.
3. **Korelacja to nie przyczyna.** Wyższy dochód w dzielnicy nie podnosi ceny domów sam z siebie. Obie liczby zależą
   od tego, gdzie dzielnica leży.""")
L.kod("""a_ans = pd.read_csv("dane/anscombe.csv")
for nazwa, g in a_ans.groupby("dataset"):
    a_s, b_s = np.polyfit(g["x"], g["y"], 1)
    print(nazwa, round(a_s, 2), round(b_s, 2), round(g["x"].corr(g["y"]) ** 2, 2))""")

# ---------------------------------------------------------------- zadania
L.zadania()
L.q("Właściciel sklepu twierdzi, że `przychód = 2,5 · reklama + 24`. Policz sumę kwadratów reszt dla jego prostej. Czy jest lepsza od prostej z `polyfit`?")
L.odp("""wl = 2.5 * sklep["reklama"] + 24
((sklep["przychod"] - wl) ** 2).sum()""")
L.kom("40,81 wobec 23,33 dla prostej z `polyfit`. Prosta właściciela jest gorsza: żadna prosta nie ma mniejszej sumy kwadratów reszt niż ta z metody najmniejszych kwadratów.")

L.q("Użyj prostej z `polyfit` dla sklepu, żeby przewidzieć przychód przy reklamie za 5,5 i za 20 tys. zł. Której prognozie nie ufać?")
L.odp("""a_s, b_s = np.polyfit(sklep["reklama"], sklep["przychod"], 1)
print(round(a_s * 5.5 + b_s, 1), round(a_s * 20 + b_s, 1))""")
L.kom("37,3 i 79,4 tys. zł. Drugiej prognozie nie należy ufać: to ekstrapolacja, bo w danych reklama nie przekracza 9,5 tys. zł.")

L.q("Zrób regresję `housing_median_age` → `median_house_value`. Ile wynosi R²? Co to mówi o wieku domu jako podstawie prognozy?")
L.odp("""a_w, b_w = np.polyfit(domy["housing_median_age"], domy["median_house_value"], 1)
print(round(a_w), round(domy["housing_median_age"].corr(domy["median_house_value"]) ** 2, 4))""")
L.kom("R² = 0,011. Wiek domu prawie nic nie mówi o cenie, prosta jest niemal pozioma (968 USD na rok wieku).")

L.q("Policz `a` i R² dla regresji dochód → cena bez dzielnic z ceną 500 001. Porównaj z wynikiem na wszystkich danych.")
L.odp("""bez = domy[domy["median_house_value"] < 500_001]
a2, b2 = np.polyfit(bez["median_income"], bez["median_house_value"], 1)
print(round(a2), round(bez["median_income"].corr(bez["median_house_value"]) ** 2, 3))""")
L.kom("a = 39 987 wobec 41 794, R² = 0,413 wobec 0,473. Wynik zależy od tego, co zrobimy z obciętymi wartościami, więc trzeba to napisać razem z modelem.")

L.q("Model z czterema cechami i położeniem (`X`, ostatni model w lekcji): przewidź ceny dla 5 pierwszych wierszy `d` i porównaj z prawdziwymi.")
L.odp("""porownanie = pd.DataFrame({"prawdziwa": d["median_house_value"].head(), "prognoza": model.predict(X.head()).round(0)})
porownanie""")
L.kom("Prognozy mylą się o kilkadziesiąt tysięcy dolarów, w piątym wierszu o ponad 80 tys. R² = 0,6 to wciąż duża część zmienności, której model nie wyjaśnia.")

L.q("""Policz betę Nvidii z lekcji 9 jako nachylenie regresji zwrotów Nvidii względem zwrotów S&P 500 (`polyfit`).
Sprawdź, czy wychodzi tyle samo co `cov / var`.""")
L.odp("""kursy = pd.read_csv("dane/kursy_usa.csv", parse_dates=["data"]).pivot_table(index="data", columns="spolka", values="kurs")
zwroty = kursy.pct_change().dropna() * 100
beta, wyraz = np.polyfit(zwroty["S&P 500"], zwroty["Nvidia"], 1)
print(round(beta, 4), round(zwroty["Nvidia"].cov(zwroty["S&P 500"]) / zwroty["S&P 500"].var(), 4))
print("R2:", round(zwroty["Nvidia"].corr(zwroty["S&P 500"]) ** 2, 3))""")
L.kom("2,266 obiema metodami. R² = 0,473: ruchy rynku wyjaśniają prawie połowę dziennych ruchów Nvidii.")

L.q("""Dodaj do modelu z wieloma cechami kolumny `longitude` i `latitude`. O ile wzrosło R²? Dlaczego tak mało, skoro
na mapie z lekcji 5 widać, że położenie mocno wpływa na cenę?""", chetni=True)
L.odp("""X2 = pd.concat([X, d[["longitude", "latitude"]]], axis=1)
m2 = LinearRegression().fit(X2, d["median_house_value"])
print(round(model.score(X, d["median_house_value"]), 3), round(m2.score(X2, d["median_house_value"]), 3))""")
L.kom("Z 0,598 do 0,610. Model liniowy umie opisać tylko zależność typu „im dalej na zachód, tym drożej”, a drogie są konkretne skupiska wokół San Francisco i Los Angeles. Część położenia opisuje już `ocean_proximity`. Modele nieliniowe, jak drzewo z lekcji 14, radzą sobie z tym lepiej.")

uruchom(L)
