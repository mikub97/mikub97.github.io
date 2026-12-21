from lib import Lekcja, uruchom

L = Lekcja(13, "train_test_przeuczenie", "Zbiór uczący i testowy, przeuczenie",
"""Model ocenia się na danych, których nie widział przy nauce. Inaczej łatwo zbudować model, który zapamiętał dane,
zamiast nauczyć się zależności. Ten problem nazywa się przeuczeniem.""")

L.kod("""import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import warnings
warnings.filterwarnings("ignore")   # numpy ostrzega przy bardzo krętych krzywych, robimy je celowo

sklep = pd.DataFrame({
    "reklama":  [1.0, 2.0, 2.5, 3.0, 4.0, 4.5, 5.0, 6.0, 7.0, 7.5, 8.5, 9.5],
    "przychod": [24, 27, 31, 28, 33, 36, 34, 39, 43, 41, 47, 49],
})
# ten sam sklep, 36 miesięcy, z budżetami do 28,5 tys. zł (dane wymyślone)
sklep3 = pd.DataFrame({
    "reklama":  [12.8, 20.4, 14.2, 19.8, 28.5, 13.1, 26.5, 20.2, 4.1, 23.1, 8.3, 16.7,
                 27.0, 11.1, 28.5, 25.9, 1.1, 4.3, 7.7, 6.4, 8.5, 27.8, 4.9, 27.9,
                 23.6, 28.2, 8.5, 6.5, 26.3, 24.0, 7.4, 14.6, 6.8, 20.4, 2.9, 6.2],
    "przychod": [53.3, 63.5, 52.5, 62.9, 67.2, 55.1, 64.0, 63.5, 38.5, 63.7, 40.9, 61.0,
                 67.7, 49.0, 67.6, 63.4, 29.9, 43.4, 44.0, 45.2, 45.3, 68.7, 41.0, 63.5,
                 63.7, 62.9, 47.7, 42.6, 62.1, 65.7, 46.1, 57.6, 45.0, 66.5, 33.9, 40.9],
})""")

L.md("""## Model, który zna odpowiedzi na pamięć

Przez 12 punktów da się przeprowadzić krzywą stopnia 11, która trafia w każdy z nich. `np.polyval` liczy wartości
krzywej o podanych współczynnikach.""")
L.kod("""x, y = sklep["reklama"], sklep["przychod"]
wsp = np.polyfit(x, y, 11)
print("suma kwadratów reszt:", round(((y - np.polyval(wsp, x)) ** 2).sum(), 6))

siatka = np.linspace(1, 9.5, 300)
a, b = np.polyfit(x, y, 1)
plt.scatter(x, y, color="black", zorder=3)
plt.plot(siatka, np.polyval(wsp, siatka), label="stopień 11")
plt.plot(siatka, a * siatka + b, label="prosta")
plt.ylim(0, 80)
plt.legend();""")
L.md("""Krzywa przechodzi przez wszystkie punkty, ale między nimi wariuje. Przy reklamie za 9 tys. zł obie prognozy
wyglądają tak:""")
L.kod("""print(round(np.polyval(wsp, 9.0), 1), round(a * 9.0 + b, 1))""")
L.md("Zerowy błąd na danych, na których model się uczył, nic nie mówi o tym, jak poradzi sobie z nowymi danymi.")

L.md("""## Podział na zbiór uczący i testowy

Losujemy część danych (zwykle 70–80%) do nauki, a resztę odkładamy. Model widzi tylko zbiór uczący, a oceniamy go
na testowym. `train_test_split` ze `sklearn` robi podział, `random_state` ustala losowanie.""")
L.kod("""from sklearn.model_selection import train_test_split

uczace, testowe = train_test_split(sklep3, test_size=0.25, random_state=1)
print(len(uczace), len(testowe))""")
L.md("""Błąd mierzymy przez **RMSE**: pierwiastek ze średniej kwadratów reszt. Jest w tych samych jednostkach co `y`,
więc czyta się go jako typową pomyłkę modelu.""")
L.kod("""def rmse(prawdziwe, prognoza):
    return np.sqrt(((prawdziwe - prognoza) ** 2).mean())

wyniki = []
for stopien in range(1, 13):
    w = np.polyfit(uczace["reklama"], uczace["przychod"], stopien)
    wyniki.append({"stopien": stopien,
                   "rmse_uczace": rmse(uczace["przychod"], np.polyval(w, uczace["reklama"])),
                   "rmse_testowe": rmse(testowe["przychod"], np.polyval(w, testowe["reklama"]))})
wyniki = pd.DataFrame(wyniki).set_index("stopien")
wyniki.round(2)""")
L.kod("""wyniki.plot(marker="o", logy=True, title="Błąd a złożoność modelu")
plt.ylabel("RMSE (tys. zł, skala log.)");""")
L.md("""Błąd uczący spada z każdym stopniem. Błąd testowy najpierw spada (model uczy się prawdziwego kształtu: przychód
rośnie coraz wolniej), a przy najwyższych stopniach gwałtownie rośnie: model dopasowuje się do szumu. To jest
**przeuczenie**. Od stopnia 2 błąd testowy spada już tylko trochę, więc wybieramy najprostszy z dobrych modeli.""")
L.podsumowanie("`np.polyfit(x, y, stopien)`, `np.polyval(wsp, x)`: krzywa wielomianowa",
               "`train_test_split(dane, test_size=0.25, random_state=1)`: podział",
               "RMSE = `np.sqrt(((y - p) ** 2).mean())`: typowa pomyłka",
               "błąd uczący spada zawsze, testowy rośnie przy przeuczeniu")

L.md("""## Baseline i prawdziwe dane

Wynik modelu trzeba z czymś porównać. Najprostszy **baseline** to prognoza średnią ze zbioru uczącego dla każdego wiersza.
Model, który nie bije baseline'u, jest bezużyteczny. Na danych o domach `sklearn` liczy RMSE funkcją `root_mean_squared_error`.""")
L.kod("""from sklearn.linear_model import LinearRegression
from sklearn.metrics import root_mean_squared_error, r2_score

domy = pd.read_csv("dane/housing.csv").dropna()
cechy = ["median_income", "housing_median_age", "total_rooms", "population", "households"]
X_ucz, X_test, y_ucz, y_test = train_test_split(domy[cechy], domy["median_house_value"], test_size=0.2, random_state=0)

model = LinearRegression().fit(X_ucz, y_ucz)
print("model    uczące:", round(root_mean_squared_error(y_ucz, model.predict(X_ucz))),
      " testowe:", round(root_mean_squared_error(y_test, model.predict(X_test))))
print("baseline testowe:", round(root_mean_squared_error(y_test, np.full(len(y_test), y_ucz.mean()))))
print("R2 testowe:", round(r2_score(y_test, model.predict(X_test)), 3))""")
L.md("""Błąd na teście jest podobny do błędu uczącego, więc model liniowy z kilkoma cechami się nie przeucza. Jest za to
mało dokładny: myli się typowo o ok. 77 tys. USD, przy baseline ok. 116 tys.

## Walidacja krzyżowa

Wynik na jednym zbiorze testowym zależy od losowania. **Walidacja krzyżowa** dzieli dane na `k` części, każdą
po kolei używa jako testowej i uśrednia wyniki.""")
L.kod("""from sklearn.model_selection import cross_val_score

wyniki_cv = cross_val_score(LinearRegression(), domy[cechy], domy["median_house_value"],
                            cv=5, scoring="neg_root_mean_squared_error")
print((-wyniki_cv).round(0))
print(round(-wyniki_cv.mean()))""")
L.md("""Pięć wyników różni się od siebie o kilkanaście tysięcy. Pojedynczy podział mógł dać każdą z tych liczb.

## Podział po czasie

Gdy dane są ułożone w czasie (kursy, sprzedaż dzień po dniu), losowy podział oszukuje: model uczy się na dniach
z przyszłości i przewiduje przeszłość. Prawidłowo: uczymy na wcześniejszym okresie, testujemy na późniejszym.""")
L.kod("""kursy = pd.read_csv("dane/kursy_usa.csv", parse_dates=["data"]).pivot_table(index="data", columns="spolka", values="kurs")
zwroty = kursy.pct_change().dropna() * 100
pol = len(zwroty) // 2
ucz, test = zwroty.iloc[:pol], zwroty.iloc[pol:]
print(ucz.index.min().date(), ucz.index.max().date(), "|", test.index.min().date(), test.index.max().date())""")
L.podsumowanie("baseline: prognoza średnią ze zbioru uczącego",
               "`root_mean_squared_error(y, p)`, `r2_score(y, p)`: miary z `sklearn.metrics`",
               "`cross_val_score(model, X, y, cv=5, scoring=...)`: walidacja krzyżowa",
               "dane w czasie: uczymy na przeszłości (`iloc[:pol]`), testujemy na przyszłości")

# ---------------------------------------------------------------- zadania
L.zadania()
L.q("Podziel `sklep3` 70/30 z `random_state=7`. Dopasuj prostą na uczących i policz RMSE na uczących i testowych.")
L.odp("""u7, t7 = train_test_split(sklep3, test_size=0.3, random_state=7)
a7, b7 = np.polyfit(u7["reklama"], u7["przychod"], 1)
print(len(u7), len(t7))
print(round(rmse(u7["przychod"], a7 * u7["reklama"] + b7), 2), round(rmse(t7["przychod"], a7 * t7["reklama"] + b7), 2))""")
L.kom("RMSE 3,52 na uczących i 3,08 na testowych (25 i 11 miesięcy). Błąd testowy jest nawet niższy: prosta się nie przeuczyła, ale jest za prosta, bo przychód rośnie coraz wolniej.")

L.q("Na tym samym podziale dopasuj krzywe stopnia 2 i 10. Zrób tabelkę: stopień, RMSE uczące, RMSE testowe (stopnie 1, 2, 10). Który model wybierasz?")
L.odp("""tab = []
for st in [1, 2, 10]:
    w = np.polyfit(u7["reklama"], u7["przychod"], st)
    tab.append({"stopien": st, "uczace": rmse(u7["przychod"], np.polyval(w, u7["reklama"])),
                "testowe": rmse(t7["przychod"], np.polyval(w, t7["reklama"]))})
pd.DataFrame(tab).round(2)""")
L.kom("Stopień 2 obniża błąd testowy z 3,08 do 2,07, a stopień 10 na tym podziale do 1,75. Przy 11 miesiącach testowych to może być przypadek: w eksperymencie z lekcji stopień 10 wypadał gorzej niż 5–9. Bezpieczniejszy jest stopień 2, a wybór warto sprawdzić walidacją krzyżową.")

L.q("Prosta z 12 miesięcy (`sklep`) przewiduje przychód przy reklamie za 20 tys. zł. Porównaj prognozę ze średnim przychodem w miesiącach `sklep3` z reklamą 18–22 tys. zł.",
    "`sklep3[sklep3[\"reklama\"].between(18, 22)]`.")
L.odp("""print(round(a * 20 + b, 1))
print(round(sklep3[sklep3["reklama"].between(18, 22)]["przychod"].mean(), 1))""")
L.kom("Prosta przewiduje 79,4 tys. zł, a naprawdę było średnio 64,1 tys. zł. Ekstrapolacja poza zakres danych zawyżyła prognozę o ok. 15 tys. zł.")

L.q("Na danych `domy` dopasuj prostą tylko z `housing_median_age` (podział jak w lekcji, `random_state=0`). Porównaj RMSE testowe z baseline'em.")
L.odp("""m_wiek = LinearRegression().fit(X_ucz[["housing_median_age"]], y_ucz)
print(round(root_mean_squared_error(y_test, m_wiek.predict(X_test[["housing_median_age"]]))))""")
L.kom("115 118 USD wobec 115 720 dla baseline'u. Model z samym wiekiem domu jest praktycznie tak samo dobry jak zgadywanie średniej.")

L.q("""Mały zbiór uczący: weź 30 losowych dzielnic (`domy.sample(30, random_state=s)`) dla `s` od 0 do 9, naucz na nich
prostą dochód → cena i policz RMSE na wszystkich pozostałych dzielnicach. Jak bardzo wyniki się różnią?""")
L.odp("""for s in range(10):
    mala = domy.sample(30, random_state=s)
    reszta = domy.drop(mala.index)
    a_m, b_m = np.polyfit(mala["median_income"], mala["median_house_value"], 1)
    print(s, round(a_m), round(rmse(reszta["median_house_value"], a_m * reszta["median_income"] + b_m)))""")
L.kom("Nachylenie waha się od ok. 34 tys. do 70 tys., a RMSE na pozostałych dzielnicach od ok. 84 tys. do 100 tys. Z 30 punktów model wychodzi za każdym razem inny.")

L.q("Kolega mówi: „mój model ma R² = 0,999”. Jakie jedno pytanie mu zadasz? Odpowiedz w komentarzu.")
L.odp("# Na jakich danych liczyłeś R²: uczących czy testowych, których model nie widział?")
L.kom("Na jakich danych to policzył. R² 0,999 na zbiorze uczącym to typowy objaw przeuczenia, liczy się wynik na danych testowych.")

L.q("""Policz betę każdej spółki względem S&P 500 osobno na `ucz` i na `test` (podział po czasie z lekcji). Dla której spółki
beta zmieniła się najbardziej?""", "beta = `a.cov(b) / b.var()` z lekcji 9.")
L.odp("""bety = pd.DataFrame({
    "beta_ucz": ucz.cov()["S&P 500"] / ucz["S&P 500"].var(),
    "beta_test": test.cov()["S&P 500"] / test["S&P 500"].var(),
}).drop("S&P 500")
bety["roznica"] = bety["beta_test"] - bety["beta_ucz"]
bety.round(2).sort_values("roznica")""")
L.kom("Najbardziej zmieniły się bety Spotify (z 1,12 na 0,34) i Apple (z 1,22 na 0,67). Beta policzona na przeszłości nie musi pasować do przyszłości.")

L.q("""Dla Apple porównaj R² regresji Apple ← S&P 500 przy podziale po czasie (`ucz` / `test`) i przy podziale losowym
(`train_test_split(zwroty, test_size=0.5, random_state=1)`). Który wynik jest uczciwszy?""", chetni=True)
L.odp("""m = LinearRegression().fit(ucz[["S&P 500"]], ucz["Apple"])
print("po czasie:", round(r2_score(test["Apple"], m.predict(test[["S&P 500"]])), 3))
u_l, t_l = train_test_split(zwroty, test_size=0.5, random_state=1)
m_l = LinearRegression().fit(u_l[["S&P 500"]], u_l["Apple"])
print("losowo:   ", round(r2_score(t_l["Apple"], m_l.predict(t_l[["S&P 500"]])), 3))""")
L.kom("Po czasie R² = 0,04, przy podziale losowym 0,41. Uczciwszy jest podział po czasie: losowy miesza dni z obu okresów i ukrywa to, że związek Apple z rynkiem osłabł w drugim okresie.")

uruchom(L)
