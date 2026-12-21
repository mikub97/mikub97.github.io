from lib import Lekcja, uruchom

L = Lekcja(7, "laczenie_tabel", "Łączenie i przekształcanie tabel",
"""Dane rzadko są w jednej tabeli. `merge` łączy tabele po wspólnej kolumnie, `concat` dokleja je jedną pod drugą,
a `pivot_table` i `melt` zmieniają układ tabeli. Przykład z krajami pochodzi z kursu Zero to Pandas.""")

L.md("""## `merge`: łączenie po kluczu

Mamy dwie tabele: dane o krajach (populacja, PKB) i łączne liczby przypadków COVID-19. Obie mają kolumnę `location`.""")
L.kod("""import pandas as pd
import matplotlib.pyplot as plt

kraje = pd.read_csv("dane/countries.csv")
covid = pd.read_csv("dane/covid-countries-data.csv")
print(kraje.shape, covid.shape)
covid.head(3)""")
L.md("""`merge` dokleja do każdego wiersza `kraje` kolumny z pasującego wiersza `covid`. `on` to wspólna kolumna,
`how="left"` zachowuje wszystkie wiersze lewej tabeli, nawet bez pary.""")
L.kod("""razem = kraje.merge(covid, on="location", how="left")
print(razem.shape)
razem.head(3)""")
L.md("""Po każdym `merge` warto sprawdzić dwie rzeczy: czy liczba wierszy się nie zmieniła i ile wierszy nie znalazło pary
(mają `NaN` w doklejonych kolumnach).""")
L.kod('razem[razem["total_cases"].isna()]')
L.md("""Inne rodzaje złączeń: `how="inner"` zostawia tylko wiersze z parą w obu tabelach, `how="outer"` wszystkie
z obu, a `how="right"` wszystkie z prawej. Gdy klucz ma różne nazwy, używamy `left_on` i `right_on`.

Po połączeniu można liczyć wskaźniki z kolumn obu tabel.""")
L.kod("""razem["przypadki_na_mln"] = razem["total_cases"] * 1e6 / razem["population"]
razem.nlargest(5, "przypadki_na_mln")[["location", "population", "total_cases", "przypadki_na_mln"]]""")

L.md("""## `concat`: doklejanie tabel

`pd.concat` skleja tabele o tych samych kolumnach jedna pod drugą, na przykład dane z dwóch plików miesięcznych.""")
L.kod("""styczen = pd.DataFrame({"klient": ["A", "B"], "kwota": [100, 250]})
luty = pd.DataFrame({"klient": ["A", "C"], "kwota": [80, 40]})
pd.concat([styczen, luty], ignore_index=True)""")
L.md("Z `axis=1` skleja serie obok siebie, dopasowując je po indeksie.")
L.kod("""ludnosc = razem.groupby("continent")["population"].sum()
przypadki = razem.groupby("continent")["total_cases"].sum()
pd.concat([ludnosc, przypadki], axis=1)""")
L.podsumowanie("`a.merge(b, on=\"kol\", how=\"left\")`: złączenie po kluczu",
               "`how=\"inner\"`, `\"outer\"`, `\"right\"`; `left_on`, `right_on`: rodzaje złączeń",
               "po `merge`: sprawdź `shape` i `NaN` w doklejonych kolumnach",
               "`pd.concat([a, b], ignore_index=True)`: tabele jedna pod drugą",
               "`pd.concat([s1, s2], axis=1)`: serie obok siebie")

L.md("""## Format długi i szeroki

Tabela notowań z lekcji 4 jest w formacie **długim**: jeden wiersz to jedna spółka w jednym dniu. Do porównywania spółek
wygodniejszy jest format **szeroki**: wiersz to dzień, kolumna to spółka. Zamienia go `pivot_table`.""")
L.kod("""df = pd.read_csv("dane/kursy_gielda.csv", parse_dates=["data"])
kursy = df.pivot_table(index="data", columns="spolka", values="kurs")
kursy.tail(3)""")
L.md("W szerokiej tabeli działania na kolumnach liczą wszystkie spółki naraz, na przykład zwroty dzienne.")
L.kod("""zwroty = kursy.pct_change() * 100
zwroty.std().round(2)""")
L.md("""`pivot_table` umie też agregować. Średni wolumen każdej spółki w każdym roku (`aggfunc` mówi, jak łączyć
wiersze, które trafiają do tej samej komórki):""")
L.kod("""df["rok"] = df["data"].dt.year
df.pivot_table(index="spolka", columns="rok", values="wolumen", aggfunc="mean").round(0)""")
L.md("`melt` robi odwrotność: z szerokiej tabeli wraca do długiej.")
L.kod("""dlugie = kursy.reset_index().melt(id_vars="data", var_name="spolka", value_name="kurs")
dlugie.head()""")
L.podsumowanie("`df.pivot_table(index=..., columns=..., values=..., aggfunc=\"sum\")`: format szeroki",
               "`df.melt(id_vars=..., var_name=..., value_name=...)`: format długi",
               "`.reset_index()`: indeks z powrotem jako kolumna")

# ---------------------------------------------------------------- zadania
L.zadania("""Dane sklepu po czyszczeniu z lekcji 6 są w `dane/zamowienia_czyste.csv`. Tabela `produkty` podaje nazwę,
kategorię i koszt zakupu każdego produktu. Rozwiązania są w pliku `_rozwiazania`.""")
L.kod("""df = pd.read_csv("dane/zamowienia_czyste.csv", parse_dates=["data"])
produkty = pd.read_csv("dane/produkty.csv")
produkty""")
L.q("Połącz `df` z `produkty` po `produkt_id` i zapisz wynik jako `s`. Sprawdź liczbę wierszy i braki w kolumnie `nazwa`.")
L.odp("""s = df.merge(produkty, on="produkt_id", how="left")
print(df.shape, s.shape)
s["nazwa"].isna().sum()""")
L.kom("3748 wierszy przed i po, zero braków: każdy produkt znalazł swój wiersz w `produkty`.")

L.q("Policz przychód każdego produktu i narysuj 5 najlepszych jako poziome słupki.")
L.odp("""top = s.groupby("nazwa")["przychod"].sum().nlargest(5)
top.sort_values().plot(kind="barh", title="Przychód: top 5")
plt.show()
top.round(0)""")
L.kom("Na czele słuchawki (ok. 149 tys.) i klawiatura (ok. 116 tys.). Elektronika dominuje.")

L.q("Dodaj kolumnę `zysk`: (`cena_jedn` − `koszt_zakupu`) × `ilosc`. Ile wynosi łączny zysk i jaki to procent przychodu?")
L.odp("""s["zysk"] = (s["cena_jedn"] - s["koszt_zakupu"]) * s["ilosc"]
print(s["zysk"].sum().round(2))
print((s["zysk"].sum() / s["przychod"].sum() * 100).round(1))""")
L.kom("183 585,10 zł, czyli 28,4% przychodu.")

L.q("Zestaw w jednej tabeli przychód, zysk i marżę procentową (zysk / przychód × 100) w każdej kategorii.")
L.odp("""kat = s.groupby("kategoria")[["przychod", "zysk"]].sum()
kat["marza"] = kat["zysk"] / kat["przychod"] * 100
kat.round(1)""")
L.kom("""Elektronika daje 62% przychodu, ale tylko 12% marży i 27% zysku. Na produktach do domu sklep zarabia dwa razy
więcej niż na elektronice, choć sprzedaje ich za połowę mniej.""")

L.q("Porównaj top 5 produktów po przychodzie i po zysku. Czy to te same produkty?")
L.odp("""print(s.groupby("nazwa")["przychod"].sum().nlargest(5).round(0))
print(s.groupby("nazwa")["zysk"].sum().nlargest(5).round(0))""")
L.kom("Tylko słuchawki i koc są w obu. Najwięcej zarabiają koc i świeca sojowa, które w przychodzie są daleko.")

L.q("Która marża jest wyższa: w kanale `www` czy `mobile`?")
L.odp("""kan = s.groupby("kanal")[["przychod", "zysk"]].sum()
(kan["zysk"] / kan["przychod"] * 100).round(1)""")
L.kom("Prawie równe: mobile 29,5%, www 28,0%.")

L.q("Zrób tabelę przychodu z miesiącami w wierszach i kategoriami w kolumnach, a potem narysuj ją jako wykres liniowy.",
    "`s.pivot_table(index=s[\"data\"].dt.month, columns=\"kategoria\", values=\"przychod\", aggfunc=\"sum\")`.")
L.odp("""mies = s.pivot_table(index=s["data"].dt.month, columns="kategoria", values="przychod", aggfunc="sum")
mies.plot(title="Przychód w miesiącach", figsize=(10, 4))
plt.show()
mies.round(0)""")
L.kom("Wszystkie kategorie rosną przez rok i mają szczyt w grudniu.")

L.q("Policz liczbę różnych zamówień w każdym kraju i kanale (`pivot_table` z `aggfunc=\"nunique\"`).")
L.odp('s.pivot_table(index="kraj", columns="kanal", values="zamowienie_id", aggfunc="nunique")')
L.kom("W każdym kraju ok. dwie trzecie zamówień idzie przez www.")

L.q("""Na tabeli `razem` policz liczbę przypadków i zgonów na kontynentach oraz śmiertelność (zgony / przypadki × 100).
Gdzie była najwyższa?""", chetni=True)
L.odp("""k = razem.groupby("continent")[["total_cases", "total_deaths"]].sum()
k["smiertelnosc"] = k["total_deaths"] / k["total_cases"] * 100
k.sort_values("smiertelnosc", ascending=False).round(2)""")
L.kom("Najwyższa w Europie (ok. 5,7%), najniższa w Azji (ok. 2%). To dane z września 2020, liczba testów mocno różniła się między krajami.")

uruchom(L)
