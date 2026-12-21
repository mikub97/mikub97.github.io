from lib import Lekcja, uruchom

L = Lekcja(8, "sql", "SQL w Pythonie",
"""W firmach dane zwykle leżą w bazach danych, a pobiera się je językiem SQL. Używamy SQLite: bazy zapisanej w jednym
pliku albo w pamięci, wbudowanej w Pythona (moduł `sqlite3`). Zapytania wysyłamy z pandas, wynik wraca jako `DataFrame`.""")

L.md("""## Baza danych

Wczytujemy tabele sklepu z lekcji 6 i 7 i zapisujemy je do bazy w pamięci. `to_sql` tworzy tabelę w bazie.""")
L.kod("""import sqlite3
import pandas as pd

baza = sqlite3.connect(":memory:")
pd.read_csv("dane/zamowienia_czyste.csv").to_sql("zamowienia", baza, index=False)
pd.read_csv("dane/produkty.csv").to_sql("produkty", baza, index=False)

def sql(zapytanie):
    return pd.read_sql(zapytanie, baza)""")
L.md("Funkcja `sql` wysyła zapytanie i zwraca tabelę. Listę tabel w bazie trzyma tabela systemowa `sqlite_master`.")
L.kod('sql("SELECT name FROM sqlite_master WHERE type = \'table\'")')

L.md("""## `SELECT`, `WHERE`, `ORDER BY`, `LIMIT`

`SELECT` wybiera kolumny (`*` oznacza wszystkie), `FROM` tabelę, `LIMIT` liczbę wierszy. Słowa kluczowe SQL
piszemy zwyczajowo wielkimi literami, ale wielkość liter nie ma znaczenia.""")
L.kod('sql("SELECT * FROM zamowienia LIMIT 5")')
L.md("`WHERE` filtruje wiersze, jak `df[df[\"kol\"] > x]` w pandas. Warunki łączymy przez `AND` i `OR`, tekst piszemy w apostrofach.")
L.kod("""sql(\"\"\"
SELECT zamowienie_id, data, produkt_id, ilosc, cena_jedn
FROM zamowienia
WHERE kraj = 'DE' AND ilosc >= 3
ORDER BY cena_jedn DESC
LIMIT 5
\"\"\")""")
L.md("""`ORDER BY ... DESC` sortuje malejąco. W `SELECT` można liczyć nowe kolumny i nadawać im nazwy przez `AS`.
`IN` sprawdza, czy wartość jest na liście, a `BETWEEN` czy jest w przedziale.""")
L.kod("""sql(\"\"\"
SELECT zamowienie_id, ilosc * cena_jedn AS wartosc
FROM zamowienia
WHERE kraj IN ('CZ', 'SK') AND data BETWEEN '2024-12-01' AND '2024-12-31'
ORDER BY wartosc DESC
LIMIT 3
\"\"\")""")
L.podsumowanie("`SELECT kol1, kol2 FROM tabela`: wybór kolumn", "`WHERE warunek AND warunek`: filtr",
               "`ORDER BY kol DESC`, `LIMIT n`: sortowanie i liczba wierszy",
               "`wyrażenie AS nazwa`: nowa kolumna", "`IN (...)`, `BETWEEN a AND b`: lista i przedział")

L.md("""## `GROUP BY`

Funkcje `COUNT`, `SUM`, `AVG`, `MIN`, `MAX` liczą statystyki. Z `GROUP BY` liczą je w każdej grupie,
jak `groupby` w pandas. `COUNT(DISTINCT kol)` liczy różne wartości.""")
L.kod("""sql(\"\"\"
SELECT kraj,
       COUNT(DISTINCT zamowienie_id) AS zamowienia,
       ROUND(SUM(ilosc * cena_jedn), 2) AS przychod
FROM zamowienia
GROUP BY kraj
ORDER BY przychod DESC
\"\"\")""")
L.md("""`WHERE` filtruje wiersze **przed** grupowaniem, a `HAVING` grupy **po** grupowaniu. Klienci, którzy złożyli
co najmniej 5 zamówień:""")
L.kod("""sql(\"\"\"
SELECT klient_id, COUNT(DISTINCT zamowienie_id) AS zamowienia
FROM zamowienia
GROUP BY klient_id
HAVING zamowienia >= 5
ORDER BY zamowienia DESC
\"\"\")""")
L.md("""To samo w pandas wymaga dwóch kroków. Kolejność części zapytania jest stała:
`SELECT` – `FROM` – `JOIN` – `WHERE` – `GROUP BY` – `HAVING` – `ORDER BY` – `LIMIT`.""")

L.md("""## `JOIN`

`JOIN` łączy tabele po kluczu, jak `merge`. `LEFT JOIN` zachowuje wszystkie wiersze lewej tabeli. Tabelom nadajemy
krótkie aliasy (`z`, `p`), żeby wskazać, z której tabeli jest kolumna.""")
L.kod("""sql(\"\"\"
SELECT p.kategoria,
       ROUND(SUM(z.ilosc * z.cena_jedn), 0) AS przychod,
       ROUND(SUM(z.ilosc * (z.cena_jedn - p.koszt_zakupu)), 0) AS zysk
FROM zamowienia AS z
LEFT JOIN produkty AS p ON z.produkt_id = p.produkt_id
GROUP BY p.kategoria
\"\"\")""")
L.md("To ten sam wynik co w zadaniu 4 z lekcji 7, jednym zapytaniem.")

L.md("""## Podzapytania i `WITH`

Wynik jednego zapytania można wykorzystać w drugim. `WITH` nadaje mu nazwę i wtedy całość czyta się od góry do dołu.
Średnia wartość zamówienia (najpierw suma w zamówieniu, potem średnia):""")
L.kod("""sql(\"\"\"
WITH koszyki AS (
    SELECT zamowienie_id, SUM(ilosc * cena_jedn) AS wartosc
    FROM zamowienia
    GROUP BY zamowienie_id
)
SELECT COUNT(*) AS zamowienia, ROUND(AVG(wartosc), 2) AS srednia_wartosc
FROM koszyki
\"\"\")""")
L.md("""Z datami w SQLite pracujemy przez funkcję `strftime`: `strftime('%m', data)` daje miesiąc, `strftime('%H', czas)` godzinę.
`CASE WHEN ... THEN ... ELSE ... END` to warunek wewnątrz zapytania.""")
L.kod("""sql(\"\"\"
SELECT strftime('%m', data) AS miesiac,
       SUM(CASE WHEN kanal = 'mobile' THEN 1 ELSE 0 END) AS pozycje_mobile,
       COUNT(*) AS pozycje
FROM zamowienia
GROUP BY miesiac
LIMIT 4
\"\"\")""")
L.podsumowanie("`COUNT(*)`, `COUNT(DISTINCT kol)`, `SUM`, `AVG`, `MIN`, `MAX`, `ROUND`: funkcje agregujące",
               "`GROUP BY kol`, `HAVING warunek`: grupy i filtr grup",
               "`FROM a LEFT JOIN b ON a.klucz = b.klucz`: złączenie",
               "`WITH nazwa AS (SELECT ...)`: nazwane podzapytanie",
               "`strftime('%m', data)`, `CASE WHEN ... THEN ... ELSE ... END`: daty i warunki",
               "`pd.read_sql(zapytanie, baza)`, `df.to_sql(\"tabela\", baza)`: pandas i baza")

# ---------------------------------------------------------------- zadania
L.zadania("""Baza banku: `klienci` (wiek, miasto, segment) i `transakcje`: płatności kartą z pół roku, w tym oznaczone
oszustwa (`fraud = 1`). Wszystkie odpowiedzi pisz w SQL. Rozwiązania są w pliku `_rozwiazania`.""")
L.kod("""pd.read_csv("dane/klienci.csv").to_sql("klienci", baza, index=False)
pd.read_csv("dane/transakcje.csv").to_sql("transakcje", baza, index=False)
sql("SELECT * FROM transakcje LIMIT 3")""")
L.q("Ile jest transakcji, ilu różnych klientów płaciło i jaka jest łączna kwota?")
L.odp('sql("SELECT COUNT(*) AS transakcje, COUNT(DISTINCT klient_id) AS klienci, ROUND(SUM(kwota), 0) AS suma FROM transakcje")')
L.kom("62 663 transakcje od 1994 klientów, łącznie ok. 13,33 mln zł.")

L.q("Pokaż 10 największych transakcji: czas, klient, kategoria, kwota, kraj i `fraud`.")
L.odp("""sql(\"\"\"
SELECT czas, klient_id, kategoria, kwota, kraj, fraud
FROM transakcje
ORDER BY kwota DESC
LIMIT 10
\"\"\")""")
L.kom("4 z 10 największych transakcji to oszustwa, pozostałe to zwykłe wydatki na podróże. Sama kwota nie wystarcza, żeby odróżnić oszustwo.")

L.q("Dla każdej kategorii policz liczbę transakcji, średnią kwotę i łączną kwotę. Posortuj po łącznej kwocie.")
L.odp("""sql(\"\"\"
SELECT kategoria, COUNT(*) AS liczba, ROUND(AVG(kwota), 2) AS srednia, ROUND(SUM(kwota), 0) AS suma
FROM transakcje
GROUP BY kategoria
ORDER BY suma DESC
\"\"\")""")
L.kom("Najwięcej pieniędzy idzie na podróże (3,35 mln zł), wypłaty z bankomatów i elektronikę (po ok. 2,23 mln zł), choć najczęstsze są zakupy spożywcze (18 tys. transakcji, średnio 72 zł).")

L.q("Ile wydali klienci z każdego miasta? Połącz `transakcje` z `klienci`.")
L.odp("""sql(\"\"\"
SELECT k.miasto, COUNT(DISTINCT t.klient_id) AS klienci, ROUND(SUM(t.kwota), 0) AS suma,
       ROUND(SUM(t.kwota) / COUNT(DISTINCT t.klient_id), 0) AS na_klienta
FROM transakcje AS t
JOIN klienci AS k ON t.klient_id = k.klient_id
GROUP BY k.miasto
ORDER BY suma DESC
\"\"\")""")
L.kom("Najwięcej łącznie wydaje Warszawa (3,90 mln zł), bo ma najwięcej klientów. Na jednego klienta różnice są małe: od ok. 6,0 tys. zł (Gdańsk) do ok. 7,3 tys. zł (Łódź).")

L.q("Porównaj segmenty `standard` i `premium`: liczba klientów, średnia liczba transakcji na klienta i średnia kwota.")
L.odp("""sql(\"\"\"
SELECT k.segment, COUNT(DISTINCT t.klient_id) AS klienci,
       ROUND(1.0 * COUNT(*) / COUNT(DISTINCT t.klient_id), 1) AS transakcji_na_klienta,
       ROUND(AVG(t.kwota), 2) AS srednia_kwota
FROM transakcje AS t
JOIN klienci AS k ON t.klient_id = k.klient_id
GROUP BY k.segment
\"\"\")""")
L.kom("Klienci premium robią średnio 46,3 transakcji wobec 28,8 w segmencie standard, ale średnia kwota jest prawie taka sama (ok. 210 zł).")

L.q("Policz liczbę transakcji i odsetek oszustw dla każdej godziny doby. O jakich godzinach oszustw jest najwięcej?",
    "`CAST(strftime('%H', czas) AS INTEGER)` i `AVG(fraud)`.")
L.odp("""godziny = sql(\"\"\"
SELECT CAST(strftime('%H', czas) AS INTEGER) AS godzina, COUNT(*) AS liczba,
       ROUND(100.0 * AVG(fraud), 2) AS proc_oszustw
FROM transakcje
GROUP BY godzina
\"\"\")
godziny.plot(x="godzina", y="proc_oszustw", kind="bar", figsize=(10, 3), legend=False);""")
L.kom("Między 1 a 5 w nocy oszustwem jest 3–5% transakcji, w ciągu dnia zwykle ok. 0,1%.")

L.q("Porównaj oszustwa i zwykłe transakcje: średnia kwota, odsetek transakcji zagranicznych (`kraj <> 'PL'`) i odsetek transakcji online.")
L.odp("""sql(\"\"\"
SELECT fraud, COUNT(*) AS liczba, ROUND(AVG(kwota), 0) AS srednia_kwota,
       ROUND(100.0 * AVG(CASE WHEN kraj <> 'PL' THEN 1 ELSE 0 END), 1) AS proc_zagranica,
       ROUND(100.0 * AVG(CASE WHEN kanal = 'online' THEN 1 ELSE 0 END), 1) AS proc_online
FROM transakcje
GROUP BY fraud
\"\"\")""")
L.kom("Oszustwa to średnio 1137 zł wobec 210 zł, w 50% za granicą (zwykłe transakcje: 10%) i w 66% online (zwykłe: 22%).")

L.q("""Znajdź klientów, którzy w ciągu jednego dnia zrobili co najmniej 4 transakcje zagraniczne. Ilu z nich padło ofiarą
oszustwa (ma choć jedną transakcję z `fraud = 1` tego dnia)?""", "grupuj po `klient_id` i `date(czas)`, użyj `HAVING`.")
L.odp("""sql(\"\"\"
SELECT klient_id, date(czas) AS dzien, COUNT(*) AS zagraniczne, MAX(fraud) AS oszustwo
FROM transakcje
WHERE kraj <> 'PL'
GROUP BY klient_id, dzien
HAVING zagraniczne >= 4
ORDER BY zagraniczne DESC
\"\"\")""")
L.kom("131 takich przypadków, a oszustwo tylko w 4. Większość to klienci na wyjeździe za granicą. Ten sygnał sam w sobie daje mnóstwo fałszywych alarmów.")

L.q("""Dla każdego klienta policz średnią kwotę z całego okresu, a potem znajdź transakcje co najmniej 10 razy większe
od średniej klienta. Jaki odsetek z nich to oszustwa? Jak zmieni się, gdy dodasz warunek `kraj <> 'PL'`?""", "najpierw `WITH srednie AS (...)`, potem `JOIN`.", chetni=True)
L.odp("""zapytanie = \"\"\"
WITH srednie AS (
    SELECT klient_id, AVG(kwota) AS srednia
    FROM transakcje
    GROUP BY klient_id
)
SELECT COUNT(*) AS liczba, SUM(t.fraud) AS oszustwa, ROUND(100.0 * AVG(t.fraud), 1) AS proc_oszustw
FROM transakcje AS t
JOIN srednie AS s ON t.klient_id = s.klient_id
WHERE t.kwota >= 10 * s.srednia
\"\"\"
print(sql(zapytanie))
sql(zapytanie + " AND t.kraj <> 'PL'")""")
L.kom("277 transakcji, z czego 9 to oszustwa (3,2%). Z warunkiem `kraj <> 'PL'` zostaje 28 transakcji, z czego 5 to oszustwa (17,9%). Połączone sygnały są mocniejsze, ale większość alarmów wciąż jest fałszywa. Lepsze łączenie wielu sygnałów to model z lekcji 15.")

uruchom(L)
