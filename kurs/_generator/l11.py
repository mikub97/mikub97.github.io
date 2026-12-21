from lib import Lekcja, uruchom

L = Lekcja(11, "statystyka_testy", "Statystyka: rozkłady, przedziały ufności i testy",
"""Średnia z danych to tylko oszacowanie. Statystyka mówi, na ile mu ufać i czy różnica między dwiema grupami jest
prawdziwa, czy mogła wyjść przypadkiem. Korzystamy z modułu `scipy.stats`.""")

L.kod("""import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
from scipy import stats

rng = np.random.default_rng(0)""")

L.md("""## Rozkład normalny

Rozkład normalny ma kształt dzwonu i opisują go dwie liczby: średnia i odchylenie standardowe. Wylosujmy 10 000 wartości
ze średnią 0 i odchyleniem 1.""")
L.kod("""x = rng.normal(0, 1, size=10_000)
plt.hist(x, bins=60)
plt.title("10 000 losowań z rozkładu normalnego");""")
L.md("""W rozkładzie normalnym ok. 68% wartości leży w odległości do 1 odchylenia od średniej, 95% do 2 odchyleń
i 99,7% do 3 odchyleń. To ta sama odległość `z`, którą liczyliśmy w lekcji 10.""")
L.kod("""for k in [1, 2, 3]:
    print(k, (np.abs(x) < k).mean().round(3))""")
L.md("`stats.norm.cdf(z)` podaje prawdopodobieństwo, że wartość jest mniejsza niż `z`. Szansa na wartość niższą niż −3:")
L.kod("stats.norm.cdf(-3)")

L.md("""## Czy zwroty są normalne?

Sprawdźmy zwroty dzienne S&P 500. Standaryzujemy je i liczymy dni dalej niż 3 odchylenia od średniej.""")
L.kod("""kursy = pd.read_csv("dane/kursy_usa.csv", parse_dates=["data"]).pivot_table(index="data", columns="spolka", values="kurs")
zwroty = kursy.pct_change().dropna() * 100
sp = zwroty["S&P 500"]
z = (sp - sp.mean()) / sp.std()
print("dni:", len(z))
print("dalej niż 3 odchylenia:", (z.abs() > 3).sum())
print("oczekiwane przy rozkładzie normalnym:", round(len(z) * 2 * stats.norm.cdf(-3), 1))""")
L.md("""Takich dni jest kilka razy więcej, niż przewiduje rozkład normalny. Mówi się, że zwroty mają **grube ogony**:
skrajne dni zdarzają się częściej, niż sugeruje odchylenie standardowe. Dlatego samo odchylenie zaniża ryzyko krachu.""")
L.kod("""plt.hist(z, bins=80, density=True, alpha=0.6, label="S&P 500")
os_x = np.linspace(-6, 6, 200)
plt.plot(os_x, stats.norm.pdf(os_x), label="rozkład normalny")
plt.legend()
plt.title("Zwroty standaryzowane a rozkład normalny");""")
L.podsumowanie("`rng.normal(srednia, std, size)`: losowanie z rozkładu normalnego",
               "`stats.norm.cdf(z)`, `stats.norm.pdf(x)`: dystrybuanta i gęstość",
               "68% / 95% / 99,7% w odległości 1 / 2 / 3 odchyleń", "`plt.hist(..., density=True)`: histogram jako gęstość")

L.md("""## Średnia z próby i przedział ufności

Średni zwrot dzienny S&P 500 z naszych danych to jedna liczba. Gdyby historia potoczyła się inaczej, wyszłaby inna.
Rozrzut możliwych średnich opisuje **błąd standardowy**: odchylenie podzielone przez pierwiastek z liczby obserwacji.""")
L.kod("""n = len(sp)
srednia = sp.mean()
blad = sp.std() / np.sqrt(n)
print(round(srednia, 4), round(blad, 4))""")
L.md("""**Przedział ufności 95%** to średnia ± ok. 2 błędy standardowe (dokładnie 1,96). Mówi, w jakim zakresie
prawdopodobnie leży prawdziwy średni zwrot.""")
L.kod("""print(round(srednia - 1.96 * blad, 4), round(srednia + 1.96 * blad, 4))""")
L.md("""Ten sam przedział da się wyznaczyć bez wzoru, metodą **bootstrap**: losujemy dni ze zwracaniem, tyle samo ile
mamy, liczymy średnią i powtarzamy to wiele razy. Środkowe 95% wyników to przedział ufności.""")
L.kod("""srednie = [rng.choice(sp, size=n, replace=True).mean() for _ in range(5000)]
print(np.percentile(srednie, [2.5, 97.5]).round(4))
plt.hist(srednie, bins=50)
plt.title("Średni zwrot w 5000 losowaniach bootstrap");""")
L.md("Oba sposoby dają prawie to samo. Przedział jest szeroki w porównaniu ze średnią: trzy lata to mało, żeby dokładnie poznać średni zwrot.")

L.md("""## Test hipotezy

Pytanie: czy średni zwrot dzienny S&P 500 jest większy od zera? Test zakłada **hipotezę zerową**, że nie jest
(średnia = 0), i liczy **p-value**: prawdopodobieństwo, że przy prawdziwej hipotezie zerowej dostalibyśmy średnią
co najmniej tak daleką od zera jak nasza. Małe p-value (zwykle poniżej 0,05) oznacza, że hipotezę zerową odrzucamy.""")
L.kod("""wynik = stats.ttest_1samp(sp, 0)
wynik""")
L.md("""`statistic` to średnia podzielona przez błąd standardowy, czyli o ile błędów standardowych średnia jest od zera.
Tu p ≈ 0,06, więc hipotezy zerowej nie odrzucamy: średni zwrot jest dodatni, ale przy takim rozrzucie trzy lata
danych nie wystarczą, żeby wykluczyć zero. Zgadza się to z przedziałem ufności, który zawiera zero.

Porównanie dwóch grup to test t dla dwóch prób. Czy koszyki w sklepie z lekcji 6 są droższe w kanale mobile niż w www?""")
L.kod("""zam = pd.read_csv("dane/zamowienia_czyste.csv")
zam["przychod"] = zam["ilosc"] * zam["cena_jedn"]
koszyki = zam.groupby(["zamowienie_id", "kanal"])["przychod"].sum().reset_index()
www = koszyki[koszyki["kanal"] == "www"]["przychod"]
mobile = koszyki[koszyki["kanal"] == "mobile"]["przychod"]
print(round(www.mean(), 2), round(mobile.mean(), 2))
stats.ttest_ind(www, mobile, equal_var=False)""")
L.md("""p-value jest duże: różnica średnich jest mała w porównaniu z rozrzutem koszyków i mogła wyjść przypadkiem.
Brak dowodu na różnicę to nie dowód, że różnicy nie ma, tylko że dane jej nie pokazują.""")

L.md("""## Test A/B

Sklep testuje nową stronę produktu. Połowa odwiedzających widzi starą wersję (A), połowa nową (B). Liczymy, jaki odsetek
kupił. Dane symulujemy: prawdziwa konwersja to 4,0% w A i 4,6% w B.""")
L.kod("""ab = pd.DataFrame({"wersja": np.repeat(["A", "B"], 5000)})
ab["zakup"] = np.where(ab["wersja"] == "A", rng.random(10_000) < 0.040, rng.random(10_000) < 0.046).astype(int)
tabela = pd.crosstab(ab["wersja"], ab["zakup"])
print(tabela)
ab.groupby("wersja")["zakup"].mean()""")
L.md("""`pd.crosstab` liczy wiersze w każdej kombinacji dwóch kolumn. Do porównania odsetków służy test chi-kwadrat
na takiej tabeli.""")
L.kod("""chi2, p, _, _ = stats.chi2_contingency(tabela)
p""")
L.md("""W tym losowaniu wyszło 4,30% i 4,38%: prawdziwa różnica 0,6 punktu procentowego prawie zniknęła w szumie,
a test jej nie wykrywa. Nawet przy 5000 osób w każdej grupie taka różnica nie musi wyjść istotna. Małe efekty
wymagają dużych prób. Dlatego wielkość testu A/B planuje się przed jego startem.""")
L.podsumowanie("`std / np.sqrt(n)`: błąd standardowy średniej", "`srednia ± 1.96 * blad`: przedział ufności 95%",
               "`rng.choice(x, size=n, replace=True)`, `np.percentile`: bootstrap",
               "`stats.ttest_1samp(x, 0)`: czy średnia różni się od 0",
               "`stats.ttest_ind(a, b, equal_var=False)`: czy dwie średnie się różnią",
               "`pd.crosstab(a, b)`, `stats.chi2_contingency(tabela)`: czy odsetki się różnią",
               "p-value < 0,05: odrzucamy hipotezę zerową")

# ---------------------------------------------------------------- zadania
L.zadania()
L.q("Ile dni dalej niż 3 odchylenia od średniej miała Nvidia? Ile przewiduje rozkład normalny?")
L.odp("""nv = zwroty["Nvidia"]
z_nv = (nv - nv.mean()) / nv.std()
print((z_nv.abs() > 3).sum(), round(len(nv) * 2 * stats.norm.cdf(-3), 1))""")
L.kom("7 dni wobec 2 oczekiwanych przy rozkładzie normalnym.")

L.q("Policz przedział ufności 95% dla średniego dziennego zwrotu Nvidii ze wzoru. Czy zawiera zero?")
L.odp("""b = nv.std() / np.sqrt(len(nv))
print(round(nv.mean() - 1.96 * b, 3), round(nv.mean() + 1.96 * b, 3))""")
L.kom("Od −0,036% do 0,43% dziennie. Zawiera zero, choć kurs Nvidii wzrósł w tym czasie prawie trzykrotnie.")

L.q("Zrób test `ttest_1samp` dla zwrotów każdej z ośmiu kolumn `zwroty`. Dla których średni zwrot jest istotnie większy od zera (p < 0,05)?")
L.odp("""for s in zwroty.columns:
    w = stats.ttest_1samp(zwroty[s], 0)
    print(f"{s:10} średnia {zwroty[s].mean():.3f}  p = {w.pvalue:.3f}")""")
L.kom("Dla żadnej spółki p nie spada poniżej 0,05. Najbliżej są Spotify (0,054) i S&P 500 (0,063). Wszystkie średnie są dodatnie, ale trzy lata danych dziennych to za mało, żeby wykazać to testem.")

L.q("""Czy S&P 500 rośnie częściej, niż spada? Policz odsetek dni wzrostu i zrób test dwumianowy, czy różni się od 50%.""",
    "`stats.binomtest(liczba_wzrostow, n=liczba_dni, p=0.5)`.")
L.odp("""wzrosty = (sp > 0).sum()
print(wzrosty, len(sp), round(wzrosty / len(sp) * 100, 1))
stats.binomtest(int(wzrosty), n=len(sp), p=0.5)""")
L.kom("418 z 752 dni (55,6%), p = 0,002. S&P 500 rósł istotnie częściej, niż spadał.")

L.q("""Czy wczorajszy zwrot S&P 500 mówi coś o dzisiejszym? Policz korelację zwrotu dziś ze zwrotem wczoraj
i jej p-value.""", "`sp.shift(1)` przesuwa serię o jeden dzień, `stats.pearsonr(a, b)` liczy korelację i p-value.")
L.odp("""d = pd.DataFrame({"dzis": sp, "wczoraj": sp.shift(1)}).dropna()
stats.pearsonr(d["wczoraj"], d["dzis"])""")
L.kom("Korelacja −0,07, p = 0,048. Formalnie wynik jest istotny, ale bardzo słaby: wczorajszy zwrot wyjaśnia ok. 0,5% zmienności dzisiejszego. Kto testuje wiele takich reguł, przypadkiem trafi na kilka z p < 0,05.")

L.q("Czy koszyki w weekend są droższe niż w dni robocze? Użyj danych `zam` i testu `ttest_ind`.",
    "dodaj `zam[\"weekend\"] = pd.to_datetime(zam[\"data\"]).dt.weekday >= 5` i licz wartość koszyka w grupach `zamowienie_id`, `weekend`.")
L.odp("""zam["weekend"] = pd.to_datetime(zam["data"]).dt.weekday >= 5
k = zam.groupby(["zamowienie_id", "weekend"])["przychod"].sum().reset_index()
a, b = k[k["weekend"]]["przychod"], k[~k["weekend"]]["przychod"]
print(round(a.mean(), 2), round(b.mean(), 2))
stats.ttest_ind(a, b, equal_var=False)""")
L.kom("Weekend 318,95 zł, dni robocze 347,23 zł, p = 0,09. Koszyki weekendowe są nawet tańsze, ale różnica nie jest istotna.")

L.q("""Powtórz symulację testu A/B 500 razy (za każdym razem nowe losowanie, 5000 osób w grupie) i policz, w jakim
odsetku powtórzeń p < 0,05. Potem to samo dla 20 000 osób w grupie.""", "pętla, w środku `rng.random` i `stats.chi2_contingency`.", chetni=True)
L.odp("""def moc(n, powtorzenia=500):
    istotne = 0
    for _ in range(powtorzenia):
        a = (rng.random(n) < 0.040).sum()
        b = (rng.random(n) < 0.046).sum()
        p = stats.chi2_contingency([[n - a, a], [n - b, b]])[1]
        istotne += p < 0.05
    return istotne / powtorzenia

print(moc(5000), moc(20_000))""")
L.kom("33% powtórzeń przy 5000 osobach w grupie i 85% przy 20 000. Przy 5000 osobach test wykrywa tę różnicę tylko w co trzecim przypadku. Ten odsetek to moc testu.")

uruchom(L)
