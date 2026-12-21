from lib import Lekcja, uruchom

L = Lekcja(10, "zmiennosc_30min", "Zmienność w ciągu dnia: kurs co 30 minut",
"""Pomysł na analizę: pobrać kursy co 30 minut, policzyć średnią i odchylenie standardowe z całego okresu, a potem dla
każdej półgodziny sprawdzić, o ile odchyleń kurs jest od średniej. Z tego ocenić, jak bardzo kurs jest niestabilny,
porównać różne tygodnie i znaleźć wydarzenia, które za tym stoją. Najpierw robimy dokładnie to, potem sprawdzamy,
co ta miara naprawdę mierzy.""")

L.md("""## Dane

Yahoo Finance udostępnia świece 30-minutowe tylko z ostatnich 60 dni. Plik `dane/kursy_30min.csv` zawiera je
dla czterech spółek, od 21 września do 11 grudnia 2026. Funkcja `pobierz` ściąga świeże dane, przyda się w ostatnim zadaniu.""")
L.kod('''import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import json, urllib.request

def pobierz(ticker):
    """Ostatnie 60 dni z Yahoo Finance, świeca co 30 minut, czas lokalny giełdy."""
    url = f"https://query1.finance.yahoo.com/v8/finance/chart/{ticker}?range=60d&interval=30m"
    zapytanie = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(zapytanie, timeout=30) as odp:
        res = json.load(odp)["chart"]["result"][0]
    strefa = res["meta"]["exchangeTimezoneName"]
    czas = pd.to_datetime(res["timestamp"], unit="s", utc=True).tz_convert(strefa).tz_localize(None)
    q = res["indicators"]["quote"][0]
    return pd.DataFrame({"czas": czas, "kurs": q["close"], "wolumen": q["volume"]}).dropna()

df = pd.read_csv("dane/kursy_30min.csv", parse_dates=["czas"])
df["kurs"] = df["kurs"].round(2)
df["dzien"] = df["czas"].dt.strftime("%Y-%m-%d")
df["tydzien"] = (df["czas"] - pd.to_timedelta(df["czas"].dt.weekday, unit="D")).dt.strftime("%Y-%m-%d")
df.head()''')
L.md("""Jeden wiersz to jedna spółka w jednej półgodzinie. `kurs` to cena na koniec świecy, `tydzien` to data
poniedziałku tygodnia, do którego należy świeca.""")
L.kod('df.groupby("spolka").agg(swiece=("kurs", "size"), od=("czas", "min"), do=("czas", "max"))')
L.md("""Spółki amerykańskie mają mniej świec, bo sesja w Nowym Jorku trwa 6,5 godziny (9:30–16:00, 13 świec dziennie),
a w Europie 8 godzin.""")

L.md("""## Pomysł: odległość od średniej w odchyleniach standardowych

Weźmy Nike i jeden tydzień. Liczymy średni kurs i odchylenie standardowe kursu.""")
L.kod("""nike = df[df["spolka"] == "Nike"].copy()
t = nike[nike["tydzien"] == "2026-12-07"].copy()
sr = t["kurs"].mean()
std = t["kurs"].std()
print(len(t), round(sr, 2), round(std, 2))""")
L.md("""Dla każdej świecy liczymy `z = (kurs − średnia) / odchylenie`. `z = 2` oznacza, że kurs jest dwa odchylenia
standardowe powyżej średniej, `z = −1` jedno poniżej.""")
L.kod("""t["z"] = (t["kurs"] - sr) / std
t["odl"] = t["z"].abs()
t.nlargest(5, "odl")[["czas", "kurs", "z"]]""")
L.md("""Na wykresie zaznaczamy średnią i linie ±1 i ±2 odchylenia. `use_index=False` rysuje świece jedna po drugiej,
bez pustych przerw na noce i weekendy.""")
L.kod("""ax = t.plot(y="kurs", use_index=False, figsize=(10, 4), legend=False, title="Nike, tydzień od 7 grudnia")
ax.axhline(sr, color="black")
for k in [1, 2]:
    ax.axhline(sr + k * std, color="gray", linestyle="--")
    ax.axhline(sr - k * std, color="gray", linestyle="--")""")
L.md("Średnia z wartości `True` i `False` to odsetek. Jaki procent świec jest dalej niż 1 i dalej niż 2 odchylenia od średniej?")
L.kod("""print((t["odl"] > 1).mean() * 100)
print((t["odl"] > 2).mean() * 100)""")

L.md("""## Wszystkie tygodnie naraz

Żeby policzyć `z` osobno w każdym tygodniu, potrzebujemy średniej i odchylenia tygodnia w każdym wierszu.
Służy do tego `transform` z lekcji 4.""")
L.kod("""sr_tyg = nike.groupby("tydzien")["kurs"].transform("mean")
std_tyg = nike.groupby("tydzien")["kurs"].transform("std")
nike["z"] = (nike["kurs"] - sr_tyg) / std_tyg
nike["daleko"] = nike["z"].abs() > 1

tygodnie = nike.groupby("tydzien").agg(std_kursu=("kurs", "std"), daleko_proc=("daleko", "mean"))
tygodnie["daleko_proc"] = tygodnie["daleko_proc"] * 100
tygodnie.round(2)""")
L.md("Mamy 12 tygodni. Zadania sprawdzają, czy te dwie kolumny dobrze mierzą niestabilność kursu.")
L.podsumowanie("`z = (x - x.mean()) / x.std()`: odległość od średniej w odchyleniach standardowych",
               "`(z.abs() > 1).mean() * 100`: procent wartości dalej niż 1 odchylenie",
               "`ax.axhline(y)`: pozioma linia na wykresie", "`plot(use_index=False)`: wykres bez przerw w czasie",
               "`groupby(...).transform(\"mean\")`: statystyka tygodnia w każdym wierszu")

# ---------------------------------------------------------------- zadania
L.zadania()
L.q("""Ile razy największe `std_kursu` jest większe od najmniejszego? A największe `daleko_proc` od najmniejszego?
Dlaczego procent świec „daleko” prawie się nie zmienia? Odpowiedz w komentarzu.""")
L.odp("""print(tygodnie["std_kursu"].max() / tygodnie["std_kursu"].min())
print(tygodnie["daleko_proc"].max() / tygodnie["daleko_proc"].min())""")
L.kom("""Odchylenie kursu różni się ok. 7,6 raza, procent świec „daleko” tylko ok. 1,9 raza (od 25% do 46%). Każdy
tydzień mierzymy jego własnym odchyleniem: w nerwowym tygodniu jedno odchylenie to dużo dolarów, w spokojnym mało.
Procent mówi o kształcie wykresu, a nie o tym, jak bardzo kurs skacze. Do porównywania tygodni się nie nadaje.""")

L.q("""Kurs `rowny` rośnie o 0,1% co świecę przez 65 świec (jeden tydzień) i ani razu nie spada. Policz dla niego `z`
i procent świec dalej niż 1 odchylenie. Narysuj go.""")
L.kod("rowny = pd.DataFrame({'kurs': 100 * 1.001 ** np.arange(65)})")
L.odp("""rowny["z"] = (rowny["kurs"] - rowny["kurs"].mean()) / rowny["kurs"].std()
print((rowny["z"].abs() > 1).mean() * 100)
rowny.plot(y="kurs", figsize=(10, 3), legend=False);""")
L.kom("43% świec jest dalej niż 1 odchylenie, tyle samo albo więcej niż w 9 z 12 tygodni Nike, choć ten kurs w ogóle nie skacze.")

L.q("""Narysuj kurs Nike z tygodnia `2026-11-16`. O ile procent zmienił się od pierwszej do ostatniej świecy?
Na którym miejscu jest ten tydzień, jeśli posortować `tygodnie` po `std_kursu`?""")
L.odp("""t16 = nike[nike["tydzien"] == "2026-11-16"]
t16.plot(y="kurs", use_index=False, figsize=(10, 4), legend=False)
plt.show()
print((t16["kurs"].iloc[-1] / t16["kurs"].iloc[0] - 1) * 100)
tygodnie.sort_values("std_kursu", ascending=False).head(3)""")
L.kom("""Spadek o 14,4% i największe `std_kursu` ze wszystkich tygodni (1,81). Odchylenie kursu jest duże, bo kurs przez
cały tydzień szedł w dół. Mierzy więc też kierunek, a nie tylko skakanie.""")

L.md("""Odchylenie kursu miesza dwie rzeczy: kierunek i skakanie. Zwrot, czyli zmiana od świecy do świecy, zostawia
tylko skakanie. To samo liczyliśmy dla dni w lekcji 4.""")
L.q("Dodaj do `nike` kolumnę `zwrot`: zmianę kursu względem poprzedniej świecy w procentach.")
L.odp("""nike["zwrot"] = nike["kurs"].pct_change() * 100
nike[["czas", "kurs", "zwrot"]].head()""")

L.q("""Dodaj do `tygodnie` kolumnę `std_zwrotu` i posortuj malejąco po niej. Który tydzień był najbardziej nerwowy?
Na którym miejscu jest teraz `2026-11-16`? Narysuj `std_zwrotu` jako wykres słupkowy.""")
L.odp("""tygodnie["std_zwrotu"] = nike.groupby("tydzien")["zwrot"].std()
tygodnie["std_zwrotu"].plot(kind="bar", figsize=(10, 3), title="Odchylenie zwrotów 30-minutowych")
plt.show()
tygodnie.sort_values("std_zwrotu", ascending=False).round(2)""")
L.kom("""Najbardziej nerwowe były tygodnie `2026-09-28` i `2026-11-02` (0,87). `2026-11-16` spadł na 3. miejsce (0,79):
spadek był duży, ale skakanie nie największe.""")

L.q("""Policz `zwrot` dla wszystkich spółek w `df` (osobno w każdej, przez `groupby`) i odchylenie zwrotów każdej
spółki. Która skacze najbardziej? Dlaczego tu nie da się porównać odchylenia kursu?""")
L.odp("""df["zwrot"] = df.groupby("spolka")["kurs"].pct_change() * 100
df.groupby("spolka")["zwrot"].std().sort_values(ascending=False)""")
L.kom("""Manchester United 0,78, Nike 0,68, CD Projekt 0,49, Adidas 0,44. Odchylenie kursu jest w walucie spółki:
Nike kosztuje ok. 35 USD, CD Projekt ok. 280 zł. Zwroty są w procentach, więc można je porównywać.""")

L.md("""Pomysł z odległością od średniej da się uratować: średnią liczymy nie z całego tygodnia, tylko z ostatnich
13 świec (jeden dzień sesji w USA). Tak działają **wstęgi Bollingera**, których używają traderzy, zwykle z 20 świec i ±2 odchylenia.
`kolumna.rolling(13).mean()` to średnia z bieżącej i 12 poprzednich wartości, `.rolling(13).std()` działa tak samo.""")
L.q("Dodaj do `nike` kolumny `sr_13`, `std_13` i `z_13`. Dlaczego pierwsze wiersze mają `NaN`?")
L.odp("""nike["sr_13"] = nike["kurs"].rolling(13).mean()
nike["std_13"] = nike["kurs"].rolling(13).std()
nike["z_13"] = (nike["kurs"] - nike["sr_13"]) / nike["std_13"]
nike[["czas", "kurs", "sr_13", "std_13", "z_13"]].iloc[10:16]""")
L.kom("Pierwsze 12 wierszy nie ma jeszcze 13 świec wstecz.")

L.q("Narysuj kurs ze wstęgami (`sr_13` oraz `sr_13 ± 2·std_13`) dla tygodni `2026-11-16` i `2026-11-23`.",
    """```python
w = nike[nike["tydzien"].isin(["2026-11-16", "2026-11-23"])].copy()
w["gora"] = w["sr_13"] + 2 * w["std_13"]
w["dol"] = w["sr_13"] - 2 * w["std_13"]
w.plot(y=["kurs", "sr_13", "gora", "dol"], use_index=False, figsize=(12, 4))
```""")
L.odp("""w = nike[nike["tydzien"].isin(["2026-11-16", "2026-11-23"])].copy()
w["gora"] = w["sr_13"] + 2 * w["std_13"]
w["dol"] = w["sr_13"] - 2 * w["std_13"]
w.plot(y=["kurs", "sr_13", "gora", "dol"], use_index=False, figsize=(12, 4));""")
L.kom("Kurs wychodzi poza wstęgę tam, gdzie nagle przyspiesza, a nie tam, gdzie jest daleko od średniej tygodnia.")

L.q("Dodaj do `tygodnie` kolumnę `poza_wstega`: procent świec z |`z_13`| > 2. Porównaj ją z `std_zwrotu`.")
L.odp("""nike["poza"] = nike["z_13"].abs() > 2
tygodnie["poza_wstega"] = nike.groupby("tydzien")["poza"].mean() * 100
tygodnie.round(2)""")
L.kom("""Teraz procent naprawdę się zmienia: od 0% (`2026-09-21`) do 16% (`2026-11-02`). Najbardziej nerwowy tydzień
(`2026-11-02`) wychodzi ten sam co w `std_zwrotu`.""")

L.q("Pokaż 5 świec Nike z największym |`zwrot`|. O której godzinie były?")
L.odp("""nike["odl_zwrot"] = nike["zwrot"].abs()
nike.nlargest(5, "odl_zwrot")[["czas", "kurs", "zwrot"]]""")
L.kom("""Wszystkie o 9:30, w pierwszej świecy dnia. Zbiera ona to, co stało się od zamknięcia poprzedniej sesji:
spółki podają wyniki po sesji albo przed nią.""")

L.q("Policz odchylenie zwrotów dla każdej godziny dnia i narysuj wykres słupkowy.",
    "`nike[\"czas\"].dt.strftime(\"%H:%M\")` daje godzinę jako tekst.")
L.odp("""nike["godzina"] = nike["czas"].dt.strftime("%H:%M")
nike.groupby("godzina")["zwrot"].std().plot(kind="bar", figsize=(10, 3));""")
L.kom("Świeca 9:30 ma odchylenie 1,88, pozostałe godziny 0,3–0,7. Po otwarciu kurs uspokaja się w ciągu godziny.")

L.q("""Znajdź w wiadomościach (np. „Nike stock” i data), co się stało przed świecą z największym spadkiem i 17 listopada.
Pokaż wszystkie świece z 17 listopada: jak zaczął się ten dzień, a jak skończył? Odpowiedz w komentarzu.""")
L.odp('nike[nike["dzien"] == "2026-11-17"][["czas", "kurs", "zwrot"]]')
L.kom("""1 października po sesji Nike podało wyniki kwartalne: przychody spadły, a prognoza na cały rok była słaba.
2 października o 9:30 kurs spadł o 5,6%. 17 listopada był dzień inwestora (Investor Day): kurs otworzył się wyżej,
a w ciągu dnia spadł o ponad 6%, gdy Nike zapowiedziało spadek sprzedaży do 2028 roku. Dane dzienne pokazują tylko
−6%, a 30-minutowe także odwrócenie w trakcie dnia.""")

L.q("""Pobierz świeże dane Nike: `swieze = pobierz("NKE")`. Nike podaje kolejne wyniki kwartalne 17 grudnia 2026.
Porównaj `std_zwrotu` tygodnia z wynikami z tygodniem wcześniej.""", chetni=True)
L.odp("""swieze = pobierz("NKE")
swieze["tydzien"] = (swieze["czas"] - pd.to_timedelta(swieze["czas"].dt.weekday, unit="D")).dt.strftime("%Y-%m-%d")
swieze["zwrot"] = swieze["kurs"].pct_change() * 100
swieze.groupby("tydzien")["zwrot"].std().tail(4)""")
L.kom("Wynik zależy od dnia uruchomienia. Przed 17 grudnia tygodnia z wynikami jeszcze nie ma w danych.")

uruchom(L)
