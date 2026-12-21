# Analiza danych w Pythonie

Każda lekcja ma dwa pliki: `NN_temat.ipynb` (wykład i zadania) i `NN_temat_rozwiazania.ipynb`.
Notebooki czytają dane z folderu `dane/`. Pierwsza komórka każdej lekcji pobiera brakujące pliki
z `https://mikub97.github.io/kursy/kurs-analiza/dane/`, więc w Colabie i przy pojedynczo pobranym notebooku nic nie trzeba wgrywać.

Lekcje można czytać w przeglądarce: https://mikub97.github.io/kursy/kurs-analiza/ (tam też instrukcja „Jak zacząć”).

| Nr | Temat | Dane |
|----|-------|------|
| 01 | Python: zmienne, listy, pętle, funkcje | – |
| 02 | NumPy | climate.txt |
| 03 | pandas: wczytywanie, wybieranie, filtrowanie | housing.csv, countries.csv |
| 04 | groupby i agregacje | kursy_gielda.csv, housing.csv |
| 05 | Wykresy: matplotlib i seaborn | housing.csv, kursy_gielda.csv, anscombe.csv |
| 06 | Czyszczenie danych i daty | italy-covid-daywise.csv, zamowienia.csv, produkty.csv |
| 07 | Łączenie tabel: merge, concat, pivot | zamowienia_czyste.csv, produkty.csv, countries.csv, covid-countries-data.csv, kursy_gielda.csv |
| 08 | SQL w Pythonie (sqlite) | zamowienia_czyste.csv, produkty.csv, klienci.csv, transakcje.csv |
| 09 | Giełda: zwroty, ryzyko, beta | kursy_usa.csv |
| 10 | Zmienność w interwałach 30 min (z-score, wstęgi Bollingera) | kursy_30min.csv |
| 11 | Statystyka i testy | zamowienia_czyste.csv, kursy_usa.csv |
| 12 | Regresja liniowa | housing.csv, anscombe.csv, kursy_usa.csv |
| 13 | Zbiór testowy i przeuczenie | housing.csv, kursy_usa.csv |
| 14 | Klasyfikacja, drzewo decyzyjne | spotify_songs.csv |
| 15 | Scoring kredytowy i wykrywanie oszustw | kredyty.csv, transakcje.csv |

Lekcja 06 zapisuje `dane/zamowienia_czyste.csv`, z którego korzystają lekcje 07, 08 i 11.

## Dane

- `zamowienia.csv`, `produkty.csv`, `klienci.csv`, `transakcje.csv`, `kredyty.csv` są fikcyjne. Generuje je `dane/generuj_dane.py` (stałe ziarno, więc wynik jest zawsze ten sam).
- `kursy_*.csv`: Yahoo Finance. `kursy_30min.csv` obejmuje okres 21.09–11.12.2026.
- `climate.txt`, `countries.csv`, `italy-covid-daywise.csv`, `covid-countries-data.csv`: kurs Zero to Pandas (Jovian), licencja MIT. Stamtąd pochodzi też część przykładów.
- `housing.csv`: California Housing z repozytorium ageron/handson-ml2.
- `spotify_songs.csv`: TidyTuesday 2020-01-21.
- `anscombe.csv`: seaborn-data.

## Generator

Notebooki powstają ze skryptów w `_generator/` (`python3 l10.py` przebudowuje lekcję 10).
Skrypt uruchamia rozwiązania od góry do dołu. Wersję z zadaniami tworzy z nich, usuwając kod odpowiedzi.

Generator sam dopisuje komórkę z danymi zaraz po tytule (`Lekcja._komorka_danych` w `lib.py`). Listę plików
bierze z wywołań `read_csv`/`genfromtxt` w kodzie lekcji, więc pliki zapisywane przez lekcję (`to_csv`, `savefig`)
na nią nie trafiają. Lekcje 02, 03 i 05 zapisują przy przebudowie pliki do `dane/`. Są w `.gitignore`.

Nowa lekcja:
1. skrypt `_generator/lNN.py` (wzór: dowolna istniejąca lekcja), `python3 lNN.py`,
2. wpis w `lekcje.json`: nr, plik, tytuł, jednozdaniowy opis, liczba zadań i dane (te same co w komórce z danymi),
3. jeśli jest nowy plik danych, dopisz go do sekcji „Dane” w `index.html`.
