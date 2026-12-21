from lib import Lekcja, uruchom

L = Lekcja(1, "python_podstawy", "Podstawy Pythona",
"""Liczby, zmienne, listy, słowniki, pętle, warunki i funkcje. Wszystkie przykłady dotyczą pieniędzy:
zmian procentowych, procentu składanego i małego portfela akcji.""")

L.md("""## Python jako kalkulator

Komórkę z kodem uruchamia się skrótem `Shift + Enter`. Wynik ostatniej linijki pojawia się pod komórką.""")
L.kod("2 + 2")
L.md("Żeby wypisać kilka wyników z jednej komórki, używamy funkcji `print`.")
L.kod("""print(7 * 6)
print(10 / 4)        # dzielenie zawsze daje liczbę z przecinkiem
print(10 // 4)       # dzielenie całkowite
print(10 % 4)        # reszta z dzielenia
print(2 ** 10)       # potęga
print(round(10 / 3, 2))""")

L.md("""## Zmienne

Zmienna to nazwa, pod którą zapisujemy wartość. Znak `=` oznacza przypisanie: wartość z prawej
strony trafia do zmiennej po lewej.

Policzmy, o ile procent zmieniła się cena akcji, która kosztowała 100 zł, a teraz kosztuje 120 zł.""")
L.kod("""stara = 100
nowa = 120
zmiana = (nowa - stara) / stara * 100
zmiana""")
L.md("""Zmienna może się zmieniać. Jeśli cena spadnie z 120 z powrotem do 100 zł, spadek nie wynosi 20%,
bo liczymy go od 120.""")
L.kod("""stara = 120
nowa = 100
(nowa - stara) / stara * 100""")

L.md("""### Typy danych

Każda wartość ma typ. Najczęstsze to `int` (liczba całkowita), `float` (liczba z częścią ułamkową,
zawsze z kropką), `str` (tekst w cudzysłowie) i `bool` (`True` albo `False`).""")
L.kod("""print(type(10), type(0.07), type("AAPL"), type(5 > 3))""")
L.md("Tekst ze zmiennymi najwygodniej składać w tzw. f-stringu. Zapis `:.2f` oznacza dwa miejsca po przecinku, a `:,` separator tysięcy.")
L.kod("""kapital = 10_000      # podkreślnik poprawia czytelność, to wciąż 10000
stopa = 0.07
lata = 10
wynik = kapital * (1 + stopa) ** lata
print(f"Po {lata} latach: {wynik:,.2f} zł")""")
L.md("To jest procent składany: co roku kapitał mnożymy przez 1,07, dziesięć razy z rzędu.")
L.podsumowanie("`+ - * / // % **`: działania", "`x = 5`: przypisanie do zmiennej",
               "`type(x)`: typ wartości", "`round(x, 2)`: zaokrąglenie", "`f\"{x:,.2f}\"`: tekst z liczbą")

L.md("""## Listy

Lista przechowuje kilka wartości w jednym miejscu. Elementy numerujemy od zera, a ujemny indeks liczy od końca.""")
L.kod("""tickery = ["AAPL", "MSFT", "KO"]
ceny = [195.2, 410.5, 61.3]
print(len(tickery))
print(tickery[0], tickery[-1])
print(ceny[1:])       # wycinek: od elementu 1 do końca""")
L.md("Do listy można dopisywać elementy, a funkcje `sum`, `min` i `max` działają na całej liście.")
L.kod("""tickery.append("NVDA")
ceny.append(130.8)
print(tickery)
print(sum(ceny), min(ceny), max(ceny))""")

L.md("""## Pętla `for`

Pętla wykonuje ten sam kod dla każdego elementu listy. Kod w środku pętli jest wcięty o 4 spacje.""")
L.kod("""for t in tickery:
    print("Spółka:", t)""")
L.md("`range(1, 11)` daje liczby od 1 do 10. Tą samą pętlą policzymy procent składany rok po roku.")
L.kod("""kapital = 10_000
for rok in range(1, 11):
    kapital = kapital * 1.07
    print(rok, round(kapital, 2))""")
L.md("`zip` łączy dwie listy w pary, dzięki temu w jednej pętli mamy ticker i jego cenę.")
L.kod("""for t, c in zip(tickery, ceny):
    print(f"{t}: {c} USD")""")

L.md("""## Warunki

`if` wykonuje kod tylko wtedy, gdy warunek jest prawdziwy. `elif` i `else` obsługują pozostałe przypadki.""")
L.kod("""zmiana = -3.5
if zmiana > 0:
    print("wzrost")
elif zmiana < 0:
    print("spadek")
else:
    print("bez zmian")""")
L.md("`break` przerywa pętlę. Sprawdźmy, w którym roku kapitał przekroczy 15 000 zł.")
L.kod("""kapital = 10_000
for rok in range(1, 100):
    kapital = kapital * 1.07
    if kapital > 15_000:
        print("rok", rok, round(kapital, 2))
        break""")
L.podsumowanie("`lista[0]`, `lista[-1]`, `lista[1:3]`: element i wycinek", "`lista.append(x)`: dopisanie",
               "`len`, `sum`, `min`, `max`: funkcje na liście", "`for x in lista:`: pętla",
               "`zip(a, b)`: pary elementów", "`if / elif / else`, `break`")

L.md("""## Słowniki

Słownik przypisuje wartości do kluczy. Dobrze nadaje się na portfel: klucz to ticker, wartość to liczba akcji.""")
L.kod("""portfel = {"AAPL": 5, "MSFT": 3, "KO": 10}
print(portfel["KO"])
portfel["NVDA"] = 2
portfel""")
L.md("Pętla po `.items()` daje pary klucz i wartość.")
L.kod("""cena = {"AAPL": 195.2, "MSFT": 410.5, "KO": 61.3, "NVDA": 130.8}
wartosc = 0
for t, ile in portfel.items():
    wartosc += ile * cena[t]
print(f"Wartość portfela: {wartosc:,.2f} USD")""")

L.md("""## Funkcje

Funkcja to nazwany kawałek kodu, który można wywołać wiele razy. Przyjmuje argumenty i zwraca wynik przez `return`.""")
L.kod("""def zmiana_proc(stara, nowa):
    return (nowa - stara) / stara * 100

print(zmiana_proc(100, 120))
print(zmiana_proc(120, 100))""")
L.md("Argument może mieć wartość domyślną, której używamy, gdy go nie podamy.")
L.kod("""def procent_skladany(kapital, stopa, lata=10):
    return kapital * (1 + stopa) ** lata

print(round(procent_skladany(10_000, 0.07), 2))
print(round(procent_skladany(10_000, 0.07, lata=30), 2))""")
L.podsumowanie("`{\"klucz\": wartosc}`: słownik, `d[\"klucz\"]`: odczyt i zapis",
               "`d.items()`: pary klucz i wartość", "`def nazwa(arg):` … `return`: funkcja",
               "`arg=10`: wartość domyślna")

# ---------------------------------------------------------------- zadania
L.zadania()
L.q("Akcja kosztowała 80 zł, a teraz kosztuje 92 zł. O ile procent wzrosła? Użyj funkcji `zmiana_proc`.")
L.odp("zmiana_proc(80, 92)")
L.kom("15%.")

L.q("""Porównaj 10 000 zł zainwestowane na 4% i na 7% rocznie przez 30 lat. Ile wynosi różnica?""")
L.odp("""a = procent_skladany(10_000, 0.04, 30)
b = procent_skladany(10_000, 0.07, 30)
print(round(a, 2), round(b, 2), round(b - a, 2))""")
L.kom("32 433,98 zł i 76 122,55 zł, różnica 43 688,58 zł. Trzy punkty procentowe różnicy dają ponad dwa razy więcej pieniędzy.")

L.q("Po ilu latach 10 000 zł podwoi się przy 7% rocznie?",
    "pętla po latach, w środku `if kapital >= 20_000:` i `break`.")
L.odp("""kapital = 10_000
for rok in range(1, 100):
    kapital = kapital * 1.07
    if kapital >= 20_000:
        print(rok)
        break""")
L.kom("Po 11 latach. Reguła 72 daje szybkie przybliżenie: 72 / 7 ≈ 10,3 roku.")

L.q("""Lista `zwroty` zawiera dzienne zmiany kursu w procentach. Policz, ile było dni na plusie,
ile na minusie, i jaki był największy spadek.""")
L.kod("zwroty = [1.2, -0.4, 0.0, 2.5, -3.1, 0.7, -0.2, 1.9, -1.5, 0.3]")
L.odp("""plus = 0
minus = 0
for z in zwroty:
    if z > 0:
        plus += 1
    elif z < 0:
        minus += 1
print(plus, minus, min(zwroty))""")
L.kom("5 dni na plusie, 4 na minusie, największy spadek −3,1%.")

L.q("""Napisz funkcję `wartosc_portfela(portfel, cena)`, która dla słowników jak w części o słownikach
zwraca łączną wartość portfela. Sprawdź ją na `portfel` i `cena`.""")
L.odp("""def wartosc_portfela(portfel, cena):
    suma = 0
    for t, ile in portfel.items():
        suma += ile * cena[t]
    return suma

wartosc_portfela(portfel, cena)""")
L.kom("3 082,1 USD, tyle samo co w przykładzie (portfel z NVDA).")

L.q("""Lokata daje 6% rocznie, ale odsetki są doliczane co miesiąc (0,5% miesięcznie). Ile będzie
warte 10 000 zł po roku? Porównaj z jedną kapitalizacją roczną.""", chetni=True)
L.odp("""miesiecznie = 10_000 * (1 + 0.06 / 12) ** 12
rocznie = 10_000 * 1.06
print(round(miesiecznie, 2), round(rocznie, 2))""")
L.kom("10 616,78 zł wobec 10 600 zł. Częstsza kapitalizacja daje trochę więcej, bo odsetki też zarabiają odsetki.")

uruchom(L)
