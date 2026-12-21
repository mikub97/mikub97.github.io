from lib import Lekcja, uruchom

L = Lekcja(14, "klasyfikacja_drzewo", "Klasyfikacja: drzewo decyzyjne",
"""Regresja przewiduje liczbę, klasyfikacja przewiduje kategorię. Dane to ok. 26 tysięcy piosenek ze Spotify z cechami
dźwięku (taneczność, energia, głośność…) i gatunkiem playlisty. Pytanie: czy z samego dźwięku da się rozpoznać gatunek?""")

L.md("""## Dane

Komórka wczytuje plik i czyści go: usuwa utwory bez tytułu, powtórzenia, popularność 0 (brak danych), bardzo krótkie
i bardzo długie nagrania oraz wartości niemożliwe.""")
L.kod("""import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns

df = (pd.read_csv("dane/spotify_songs.csv")
      .dropna(subset=["track_name", "track_artist"])
      .drop_duplicates(subset="track_id")
      .query("track_popularity > 0")
      .query("60000 <= duration_ms <= 500000")
      .query("loudness < 0 and tempo > 0")
      .copy())
df["dlugosc_min"] = df["duration_ms"] / 60000

CECHY = ["danceability", "energy", "loudness", "speechiness", "acousticness",
         "instrumentalness", "liveness", "valence", "tempo", "dlugosc_min"]
print(df.shape)
df[CECHY + ["playlist_genre"]].head()""")
L.kod('df["playlist_genre"].value_counts()')

L.md("""## Dwie klasy: rap czy rock

Zaczynamy od dwóch gatunków. Przy klasyfikacji od razu rozdzielamy `X` i `y`, więc `train_test_split` zwraca cztery
tabele. `stratify` pilnuje, żeby proporcje gatunków były takie same w obu zbiorach.""")
L.kod("""from sklearn.model_selection import train_test_split

dwa = df[df["playlist_genre"].isin(["rap", "rock"])]
X_ucz, X_test, y_ucz, y_test = train_test_split(dwa[CECHY], dwa["playlist_genre"],
                                                test_size=0.2, random_state=1, stratify=dwa["playlist_genre"])
y_test.value_counts(normalize=True)""")
L.md("""**Baseline** dla klasyfikacji to odpowiadanie zawsze najczęstszą klasą. Tu dałoby to ok. 56% trafień.
Każdy model musi być od tego lepszy.

**Drzewo decyzyjne** zadaje po kolei pytania typu „czy `speechiness` > 0,1?” i na końcu każdej ścieżki podaje klasę.
`max_depth` ogranicza liczbę pytań na ścieżce.""")
L.kod("""from sklearn.tree import DecisionTreeClassifier, plot_tree
from sklearn.metrics import accuracy_score

drzewo = DecisionTreeClassifier(max_depth=2, random_state=1).fit(X_ucz, y_ucz)
print("uczące:  ", round(accuracy_score(y_ucz, drzewo.predict(X_ucz)), 3))
print("testowe: ", round(accuracy_score(y_test, drzewo.predict(X_test)), 3))""")
L.md("`accuracy` to odsetek trafnych odpowiedzi. Drzewo można narysować i przeczytać jak instrukcję.")
L.kod("""plt.figure(figsize=(14, 6))
plot_tree(drzewo, feature_names=CECHY, class_names=drzewo.classes_, filled=True, impurity=False, fontsize=10);""")
L.md("""Pierwsze pytanie dotyczy `speechiness` (ile w utworze jest mówionego tekstu). To ma sens: w rapie mówi się dużo,
w rocku śpiewa.""")

L.md("""## Macierz pomyłek

Samo accuracy nie mówi, w czym model się myli. **Macierz pomyłek**: wiersze to prawda, kolumny to odpowiedź modelu.""")
L.kod("""from sklearn.metrics import confusion_matrix, classification_report

prognozy = drzewo.predict(X_test)
pd.DataFrame(confusion_matrix(y_test, prognozy, labels=["rap", "rock"]),
             index=["prawda: rap", "prawda: rock"], columns=["model: rap", "model: rock"])""")
L.md("""Dla wybranej klasy (np. rap) liczy się dwie miary:

- **precision**: jaka część utworów, które model nazwał rapem, to naprawdę rap,
- **recall**: jaką część całego rapu model znalazł.

`f1` łączy obie w jedną liczbę. `classification_report` liczy je dla każdej klasy.""")
L.kod("print(classification_report(y_test, prognozy))")
L.podsumowanie("`train_test_split(X, y, ..., stratify=y)`: podział z zachowaniem proporcji klas",
               "baseline: zawsze najczęstsza klasa", "`DecisionTreeClassifier(max_depth=2).fit(X, y)`: drzewo",
               "`accuracy_score`, `confusion_matrix`, `classification_report`: ocena",
               "precision: ile z wskazanych jest trafnych; recall: ile prawdziwych znaleziono",
               "`plot_tree(drzewo, feature_names=...)`: rysunek drzewa")

L.md("""## Głębokość drzewa a przeuczenie

Głębsze drzewo zadaje więcej pytań i lepiej dopasowuje się do zbioru uczącego. Tak jak przy krzywych z lekcji 13,
w pewnym momencie zaczyna uczyć się szumu.""")
L.kod("""wyniki = []
for g in [1, 2, 3, 4, 6, 8, 10, 15, None]:
    d = DecisionTreeClassifier(max_depth=g, random_state=1).fit(X_ucz, y_ucz)
    wyniki.append({"max_depth": str(g), "uczace": accuracy_score(y_ucz, d.predict(X_ucz)),
                   "testowe": accuracy_score(y_test, d.predict(X_test)), "liscie": d.get_n_leaves()})
wyniki = pd.DataFrame(wyniki).set_index("max_depth")
wyniki.round(3)""")
L.kod('wyniki[["uczace", "testowe"]].plot(marker="o", title="Accuracy a głębokość drzewa");')
L.md("""Bez limitu (`None`) drzewo zna zbiór uczący na pamięć (100%), a na testowym wypada gorzej niż przy średniej głębokości.

`feature_importances_` mówi, które cechy drzewo wykorzystało najbardziej.""")
L.kod("""drzewo6 = DecisionTreeClassifier(max_depth=6, random_state=1).fit(X_ucz, y_ucz)
pd.Series(drzewo6.feature_importances_, index=CECHY).sort_values().plot(kind="barh", title="Ważność cech");""")

L.md("""## Sześć gatunków

Ten sam model radzi sobie z dowolną liczbą klas. Macierz pomyłek ma wtedy 36 pól, więc rysujemy ją jako mapę ciepła.""")
L.kod("""X_ucz6, X_test6, y_ucz6, y_test6 = train_test_split(df[CECHY], df["playlist_genre"], test_size=0.2,
                                                    random_state=1, stratify=df["playlist_genre"])
print("baseline:", round(y_test6.value_counts(normalize=True).max(), 3))
drzewo_6 = DecisionTreeClassifier(max_depth=8, random_state=1).fit(X_ucz6, y_ucz6)
print("testowe: ", round(accuracy_score(y_test6, drzewo_6.predict(X_test6)), 3))

gatunki = sorted(df["playlist_genre"].unique())
sns.heatmap(confusion_matrix(y_test6, drzewo_6.predict(X_test6), labels=gatunki),
            annot=True, fmt="d", xticklabels=gatunki, yticklabels=gatunki, cmap="Blues")
plt.xlabel("model")
plt.ylabel("prawda");""")
L.md("""Wynik ok. 47,5% jest prawie 2,5 raza lepszy od baseline'u (19%), ale daleki od ideału. Rap, rock i edm model
rozpoznaje w ok. 60% przypadków, pop i latin tylko w ok. 30%: te gatunki brzmią podobnie, a gatunek przypisuje
playlista, nie sam utwór.""")
L.podsumowanie("`max_depth`: pokrętło złożoności drzewa", "`drzewo.get_n_leaves()`: liczba liści",
               "`drzewo.feature_importances_`: ważność cech",
               "`sns.heatmap(confusion_matrix(...), annot=True, fmt=\"d\")`: macierz dla wielu klas")

# ---------------------------------------------------------------- zadania
L.zadania()
L.q("""Wybierz inną parę gatunków (np. `edm` i `r&b`) i zbuduj drzewo o głębokości 3. Podaj baseline, accuracy
na uczących i testowych oraz `classification_report`.""")
L.odp("""para = df[df["playlist_genre"].isin(["edm", "r&b"])]
Xu, Xt, yu, yt = train_test_split(para[CECHY], para["playlist_genre"], test_size=0.2, random_state=1,
                                  stratify=para["playlist_genre"])
d3 = DecisionTreeClassifier(max_depth=3, random_state=1).fit(Xu, yu)
print("baseline:", round(yt.value_counts(normalize=True).max(), 3))
print("uczące:", round(accuracy_score(yu, d3.predict(Xu)), 3), "testowe:", round(accuracy_score(yt, d3.predict(Xt)), 3))
print(classification_report(yt, d3.predict(Xt)))""")
L.kom("Baseline 51,2%, drzewo 83,8% na uczących i 83,2% na testowych. Dla edm precision 0,89 i recall 0,76, dla r&b odwrotnie (0,79 i 0,90): w razie wątpliwości model częściej mówi r&b.")

L.q("Dla tej pary sprawdź głębokości 1, 3, 6 i `None`. Która daje najlepsze accuracy na testowych? Przy której widać przeuczenie?")
L.odp("""for g in [1, 3, 6, None]:
    d = DecisionTreeClassifier(max_depth=g, random_state=1).fit(Xu, yu)
    print(g, round(accuracy_score(yu, d.predict(Xu)), 3), round(accuracy_score(yt, d.predict(Xt)), 3))""")
L.kom("Najlepsza jest głębokość 6 (85,9% na testowych). Bez limitu drzewo ma 100% na uczących i tylko 83,9% na testowych: to przeuczenie.")

L.q("Narysuj drzewo o głębokości 2 dla tej pary. Jakie pytanie zadaje jako pierwsze?")
L.odp("""d2 = DecisionTreeClassifier(max_depth=2, random_state=1).fit(Xu, yu)
plt.figure(figsize=(14, 6))
plot_tree(d2, feature_names=CECHY, class_names=d2.classes_, filled=True, impurity=False, fontsize=10);""")
L.kom("Czy `energy` ≤ 0,73. EDM to muzyka o wysokiej energii, r&b jest spokojniejszy.")

L.q("""Czy da się przewidzieć popularność utworu (`track_popularity`) z cech dźwięku? Użyj `DecisionTreeRegressor(max_depth=6)`
i porównaj RMSE testowe z baseline'em (średnia ze zbioru uczącego).""",
    "`from sklearn.tree import DecisionTreeRegressor`, `from sklearn.metrics import root_mean_squared_error`.")
L.odp("""from sklearn.tree import DecisionTreeRegressor
from sklearn.metrics import root_mean_squared_error, r2_score

Xu_p, Xt_p, yu_p, yt_p = train_test_split(df[CECHY], df["track_popularity"], test_size=0.2, random_state=1)
reg = DecisionTreeRegressor(max_depth=6, random_state=1).fit(Xu_p, yu_p)
print("drzewo:  ", round(root_mean_squared_error(yt_p, reg.predict(Xt_p)), 2), " R2:", round(r2_score(yt_p, reg.predict(Xt_p)), 3))
print("baseline:", round(root_mean_squared_error(yt_p, np.full(len(yt_p), yu_p.mean())), 2))""")
L.kom("RMSE 20,74 wobec 21,17 dla baseline'u, R² = 0,04. Z samego brzmienia popularności prawie nie da się przewidzieć: zależy od artysty, promocji i mody.")

L.q("""Dodaj do cech rok wydania albumu (`df["rok"] = df["track_album_release_date"].str[:4].astype(int)`) i powtórz drzewo
na sześciu gatunkach. Jak zmienia się accuracy i jak ważny jest `rok`? Co model właściwie odkrył?""", chetni=True)
L.odp("""df["rok"] = df["track_album_release_date"].str[:4].astype(int)
cechy_r = CECHY + ["rok"]
Xu_r, Xt_r, yu_r, yt_r = train_test_split(df[cechy_r], df["playlist_genre"], test_size=0.2, random_state=1,
                                          stratify=df["playlist_genre"])
d_r = DecisionTreeClassifier(max_depth=8, random_state=1).fit(Xu_r, yu_r)
print(round(accuracy_score(yt_r, d_r.predict(Xt_r)), 3))
pd.Series(d_r.feature_importances_, index=cechy_r).sort_values(ascending=False).round(3).head(4)""")
L.kom("Accuracy rośnie z 47,5% do 51,5%, a `rok` staje się najważniejszą cechą (0,21). Model nie nauczył się niczego o brzmieniu, tylko tego, że playlisty różnych gatunków zawierają utwory z różnych lat (np. rock to częściej starsze nagrania). W tych danych to pomaga, ale nowego utworu w ten sposób nie rozpozna.")

uruchom(L)
