from lib import Lekcja, uruchom

L = Lekcja(15, "scoring_i_fraud", "Scoring kredytowy i wykrywanie oszustw",
"""Dwa typowe zadania analityka w banku. Scoring: ocenić, jak prawdopodobne jest, że kredytobiorca przestanie spłacać.
Fraud: znaleźć oszukańcze transakcje wśród tysięcy zwykłych. Dane są syntetyczne (plik `dane/generuj_dane.py`),
ale ułożone tak, jak wyglądają prawdziwe.""")

L.md("""## Dane kredytowe

Jeden wiersz to jeden przyznany kredyt. `default = 1` oznacza, że kredytobiorca przestał spłacać. `dti` (debt to income)
to suma rat podzielona przez miesięczny dochód, `opoznienia` to liczba opóźnień w spłatach w przeszłości.""")
L.kod("""import pandas as pd
import numpy as np
import matplotlib.pyplot as plt

kr = pd.read_csv("dane/kredyty.csv")
print(kr.shape, round(kr["default"].mean(), 3))
kr.head()""")
L.md("Zanim zbudujemy model, sprawdzamy, czy w danych widać związek z niespłacaniem. `pd.qcut` dzieli kolumnę na grupy o równej liczności.")
L.kod("""print(kr.groupby("opoznienia")["default"].agg(["mean", "size"]).round(3))
kr.groupby(pd.qcut(kr["dti"], 5), observed=True)["default"].mean().round(3)""")
L.md("Im więcej opóźnień w przeszłości i im wyższa rata w stosunku do dochodu, tym częściej kredyt nie jest spłacany.")

L.md("""## Regresja logistyczna

Regresja logistyczna przewiduje prawdopodobieństwo. Liczy sumę ważoną cech, jak regresja liniowa, a potem przepuszcza
ją przez funkcję logistyczną, która zamienia dowolną liczbę na wartość od 0 do 1.""")
L.kod("""z = np.linspace(-6, 6, 100)
plt.plot(z, 1 / (1 + np.exp(-z)))
plt.title("Funkcja logistyczna")
plt.xlabel("suma ważona cech")
plt.ylabel("prawdopodobieństwo");""")
L.md("""Cechy mają różne skale (dochód w tysiącach, `dti` w ułamkach). `StandardScaler` sprowadza je do średniej 0
i odchylenia 1, a `make_pipeline` łączy skalowanie i model w jeden obiekt z metodami `fit` i `predict`.""")
L.kod("""from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline

CECHY = ["wiek", "dochod", "staz_pracy", "kwota", "okres_mies", "dti", "opoznienia", "wlasne_mieszkanie"]
X_ucz, X_test, y_ucz, y_test = train_test_split(kr[CECHY], kr["default"], test_size=0.25,
                                                random_state=0, stratify=kr["default"])
model = make_pipeline(StandardScaler(), LogisticRegression())
model.fit(X_ucz, y_ucz)
pd.Series(model[-1].coef_[0], index=CECHY).sort_values().round(2)""")
L.md("""Współczynniki są liczone na cechach po skalowaniu, więc można je porównywać: dodatni zwiększa ryzyko, ujemny
zmniejsza. Najsilniej działają `dti` i `opoznienia`.

`predict_proba` zwraca prawdopodobieństwo każdej klasy. Druga kolumna to prawdopodobieństwo niespłacenia, w bankowości
nazywane **PD** (probability of default).""")
L.kod("""pd_test = model.predict_proba(X_test)[:, 1]
pd.Series(pd_test).describe().round(3)""")

L.md("""## Ocena: AUC

Accuracy nie nadaje się tutaj: model, który zawsze mówi „spłaci”, ma ok. 90% trafień. Model scoringowy ocenia się po tym,
jak dobrze **porządkuje** klientów od najmniej do najbardziej ryzykownych. Mierzy to **AUC**: prawdopodobieństwo,
że losowy klient, który nie spłacił, dostał wyższe PD niż losowy klient, który spłacił. 0,5 to losowe zgadywanie, 1 to
porządek idealny. Banki podają często współczynnik Giniego = 2 · AUC − 1.""")
L.kod("""from sklearn.metrics import roc_auc_score, RocCurveDisplay

auc = roc_auc_score(y_test, pd_test)
print("AUC:", round(auc, 3), " Gini:", round(2 * auc - 1, 3))
RocCurveDisplay.from_predictions(y_test, pd_test)
plt.plot([0, 1], [0, 1], linestyle="--", color="gray");""")
L.md("""Krzywa ROC pokazuje, jaki odsetek niespłacających (oś Y) wyłapiemy kosztem odrzucenia jakiego odsetka spłacających (oś X).

## Polityka kredytowa: próg

Model daje PD, a decyzję podejmuje bank: przyznaje kredyt, gdy PD jest poniżej progu. Niższy próg to mniej kredytów,
ale mniej strat.""")
L.kod("""wyniki = []
for prog in [0.05, 0.10, 0.15, 0.20, 0.30, 1.0]:
    przyjete = pd_test < prog
    wyniki.append({"prog": prog, "odsetek_przyjetych": przyjete.mean(),
                   "default_wsrod_przyjetych": y_test[przyjete].mean()})
pd.DataFrame(wyniki).round(3)""")
L.podsumowanie("`pd.qcut(kol, 5)`: grupy o równej liczności",
               "`make_pipeline(StandardScaler(), LogisticRegression())`: skalowanie i model",
               "`model.predict_proba(X)[:, 1]`: prawdopodobieństwo klasy 1",
               "`roc_auc_score(y, p)`, Gini = 2·AUC − 1: jakość porządkowania",
               "`RocCurveDisplay.from_predictions(y, p)`: krzywa ROC", "próg PD: decyzja, ile ryzyka bank przyjmuje")

L.md("""## Wykrywanie oszustw

Transakcje kartowe z pół roku. Oszustwa (`fraud = 1`) to ok. 0,3% transakcji.""")
L.kod("""tr = pd.read_csv("dane/transakcje.csv", parse_dates=["czas"])
tr = tr.sort_values(["klient_id", "czas"]).reset_index(drop=True)
print(tr.shape, round(tr["fraud"].mean() * 100, 2))
tr.head()""")
L.md("""Przy tak rzadkiej klasie accuracy jest bezużyteczne: model, który nigdy nie zgłasza oszustwa, ma 99,7% trafień
i nie znajduje ani jednego. Liczą się precision (jaka część alarmów to oszustwa) i recall (jaką część oszustw złapano).

Same surowe kolumny to za mało. Oszustwo poznaje się po tym, że transakcja **nie pasuje do klienta**. Budujemy cechy:""")
L.kod("""tr["godzina"] = tr["czas"].dt.hour
tr["noc"] = (tr["godzina"] < 6).astype(int)
tr["zagranica"] = (tr["kraj"] != "PL").astype(int)
tr["online"] = (tr["kanal"] == "online").astype(int)
tr["log_kwota"] = np.log(tr["kwota"])

# kwota w porównaniu z typową kwotą klienta (mediana klienta, transform z lekcji 4)
tr["kwota_do_mediany"] = tr["kwota"] / tr.groupby("klient_id")["kwota"].transform("median")

# ile minut minęło od poprzedniej transakcji tego klienta
tr["minuty_od_poprzedniej"] = tr.groupby("klient_id")["czas"].diff().dt.total_seconds() / 60
tr["minuty_od_poprzedniej"] = tr["minuty_od_poprzedniej"].fillna(10_000)
tr["seria"] = (tr["minuty_od_poprzedniej"] < 60).astype(int)

tr.groupby("fraud")[["noc", "zagranica", "online", "kwota_do_mediany", "seria"]].mean().round(3)""")
L.md("""Każda cecha osobno mocno różni oszustwa od zwykłych transakcji. Model połączy je w jedno prawdopodobieństwo.

Dzielimy dane **po czasie** (lekcja 13): uczymy na styczniu–kwietniu, testujemy na maju–czerwcu.""")
L.kod("""CECHY_F = ["noc", "zagranica", "online", "log_kwota", "kwota_do_mediany", "seria"]
ucz = tr[tr["czas"] < "2026-05-01"]
test = tr[tr["czas"] >= "2026-05-01"]
print(len(ucz), ucz["fraud"].sum(), "|", len(test), test["fraud"].sum())

model_f = make_pipeline(StandardScaler(), LogisticRegression(class_weight="balanced", max_iter=1000))
model_f.fit(ucz[CECHY_F], ucz["fraud"])
p_test = model_f.predict_proba(test[CECHY_F])[:, 1]
print("AUC:", round(roc_auc_score(test["fraud"], p_test), 4))""")
L.md("""`class_weight="balanced"` każe modelowi traktować rzadką klasę tak, jakby była równie liczna jak częsta.

AUC jest wysokie, ale w praktyce pytanie brzmi: ile alarmów dziennie zespół jest w stanie sprawdzić? Ustalamy próg
i liczymy precision i recall.""")
L.kod("""from sklearn.metrics import precision_score, recall_score

dni = test["czas"].dt.date.nunique()
for prog in [0.5, 0.9, 0.99]:
    alarm = p_test >= prog
    print(f"próg {prog}: alarmów dziennie {alarm.sum() / dni:5.1f}  "
          f"precision {precision_score(test['fraud'], alarm):.2f}  recall {recall_score(test['fraud'], alarm):.2f}")""")
L.md("Wyższy próg to mniej alarmów i wyższa precision, ale więcej przepuszczonych oszustw. Wybór progu to decyzja biznesowa: ile kosztuje sprawdzenie alarmu, a ile przepuszczone oszustwo.")
L.podsumowanie("rzadka klasa: accuracy bez sensu, patrzymy na precision i recall",
               "cechy względem klienta: `kwota / transform(\"median\")`, `groupby(\"klient_id\")[\"czas\"].diff()`",
               "`LogisticRegression(class_weight=\"balanced\")`: waga rzadkiej klasy",
               "podział po czasie przy danych z kolejnych miesięcy",
               "`precision_score`, `recall_score` przy wybranym progu")

# ---------------------------------------------------------------- zadania
L.zadania()
L.q("Policz odsetek niespłaconych kredytów w grupach `wlasne_mieszkanie` (0/1) oraz w pięciu grupach dochodu (`pd.qcut`).")
L.odp("""print(kr.groupby("wlasne_mieszkanie")["default"].mean().round(3))
kr.groupby(pd.qcut(kr["dochod"], 5), observed=True)["default"].mean().round(3)""")
L.kom("Bez własnego mieszkania nie spłaca 12,1%, z własnym 8,6%. W grupie z najniższym dochodem 16,8%, z najwyższym 4,9%, ponad trzy razy mniej.")

L.q("Zbuduj model scoringowy tylko z dwóch cech: `dti` i `opoznienia`. Jakie ma AUC? Ile tracimy w stosunku do modelu z ośmioma cechami?")
L.odp("""m2 = make_pipeline(StandardScaler(), LogisticRegression()).fit(X_ucz[["dti", "opoznienia"]], y_ucz)
print(round(roc_auc_score(y_test, m2.predict_proba(X_test[["dti", "opoznienia"]])[:, 1]), 3), round(auc, 3))""")
L.kom("AUC 0,737 wobec 0,756. Dwie cechy dają większość jakości modelu, pozostałe sześć dodaje niewiele.")

L.q("Zbuduj drzewo decyzyjne (`DecisionTreeClassifier(max_depth=4)`) na tych samych ośmiu cechach. Porównaj AUC z regresją logistyczną.",
    "drzewo też ma `predict_proba`.")
L.odp("""from sklearn.tree import DecisionTreeClassifier
drz = DecisionTreeClassifier(max_depth=4, random_state=0).fit(X_ucz, y_ucz)
round(roc_auc_score(y_test, drz.predict_proba(X_test)[:, 1]), 3)""")
L.kom("AUC 0,677, wyraźnie mniej niż regresja logistyczna (0,756). Drzewo o głębokości 4 daje tylko kilkanaście różnych wartości PD, więc słabo porządkuje klientów. Gdy ryzyko rośnie płynnie razem z cechami, jak tutaj, regresja logistyczna radzi sobie lepiej.")

L.q("""Bank chce przyjmować 80% wniosków. Jaki próg PD to oznacza i jaki będzie odsetek niespłaconych wśród przyjętych?
Porównaj z odsetkiem niespłaconych bez modelu.""", "`np.quantile(pd_test, 0.8)`.")
L.odp("""prog80 = np.quantile(pd_test, 0.8)
przyjete = pd_test < prog80
print(round(prog80, 3), round(przyjete.mean(), 3), round(y_test[przyjete].mean(), 3), round(y_test.mean(), 3))""")
L.kom("Próg PD 0,162. Wśród przyjętych nie spłaca 6,4% wobec 10,3% bez modelu, czyli odsetek niespłaconych kredytów spada o ok. 40%.")

L.q("Ile procent transakcji to oszustwa w nocy (godzina < 6), a ile w dzień? Ile procent wszystkich oszustw dzieje się w nocy?")
L.odp("""print(tr.groupby("noc")["fraud"].mean().mul(100).round(3))
print(round(tr[tr["fraud"] == 1]["noc"].mean() * 100, 1))""")
L.kom("W nocy oszustwem jest 3,4% transakcji, w dzień 0,18%. W nocy dzieje się 48% oszustw, więc reguła „sprawdzaj tylko noc” pominęłaby połowę z nich.")

L.q("""Prosta reguła zamiast modelu: alarm, gdy transakcja jest w nocy **i** za granicą. Policz jej precision i recall na
zbiorze `test` i porównaj z modelem przy progu 0,9.""")
L.odp("""regula = (test["noc"] == 1) & (test["zagranica"] == 1)
print("reguła:", round(precision_score(test["fraud"], regula), 2), round(recall_score(test["fraud"], regula), 2))
alarm = p_test >= 0.9
print("model: ", round(precision_score(test["fraud"], alarm), 2), round(recall_score(test["fraud"], alarm), 2))""")
L.kom("Reguła: precision 0,11, recall 0,45. Model przy progu 0,9: precision 0,19, recall 0,79. Łapie prawie dwa razy więcej oszustw przy mniejszej liczbie fałszywych alarmów na jedno oszustwo.")

L.q("Wytrenuj model fraudowy bez cech `kwota_do_mediany` i `seria`, tylko z surowych kolumn. Jak zmienia się AUC i precision przy progu 0,9?")
L.odp("""surowe = ["noc", "zagranica", "online", "log_kwota"]
m_s = make_pipeline(StandardScaler(), LogisticRegression(class_weight="balanced", max_iter=1000)).fit(ucz[surowe], ucz["fraud"])
p_s = m_s.predict_proba(test[surowe])[:, 1]
print(round(roc_auc_score(test["fraud"], p_s), 4), round(precision_score(test["fraud"], p_s >= 0.9), 2),
      round(recall_score(test["fraud"], p_s >= 0.9), 2))""")
L.kom("AUC spada z 0,985 do 0,976, a precision przy progu 0,9 z 0,19 do 0,10 przy tym samym recall (0,79): dwa razy więcej fałszywych alarmów. Cechy liczone względem klienta dają dużą część wartości modelu.")

L.q("""Narysuj precision i recall modelu fraudowego w zależności od progu (od 0,05 do 0,99). Przy jakim progu obie są
mniej więcej równe?""", "`from sklearn.metrics import precision_recall_curve`.", chetni=True)
L.odp("""from sklearn.metrics import precision_recall_curve
prec, rec, progi = precision_recall_curve(test["fraud"], p_test)
plt.plot(progi, prec[:-1], label="precision")
plt.plot(progi, rec[:-1], label="recall")
plt.xlim(0.05, 0.99)
plt.xlabel("próg")
plt.legend()
plt.show()
i = np.argmin(np.abs(prec[:-1] - rec[:-1]))
print(round(progi[i], 3), round(prec[i], 2), round(rec[i], 2))""")
L.kom("Przy progu ok. 0,986 precision i recall wynoszą po 0,57.")

uruchom(L)
