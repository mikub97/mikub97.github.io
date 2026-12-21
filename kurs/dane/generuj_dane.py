"""Generuje syntetyczne dane do kursu. Uruchomienie w katalogu dane/: python generuj_dane.py

Pliki: zamowienia.csv, produkty.csv (lekcje 6-8), klienci.csv, transakcje.csv, kredyty.csv (lekcje 8 i 15).
Ziarna losowania są stałe, więc dane wychodzą zawsze takie same."""
import numpy as np
import pandas as pd


def sklep():
    """zamowienia.csv i produkty.csv: roczna sprzedaż sklepu, celowo zabrudzona."""

    losowanie = np.random.default_rng(7)

    produkty = pd.DataFrame([
        ("P01", "Kubek termiczny",         "Dom",         49.0,  22.0,  9),
        ("P02", "Butelka filtrująca",      "Dom",         79.0,  41.0,  6),
        ("P03", "Słuchawki bezprzewodowe", "Elektronika", 199.0, 165.0, 10),
        ("P04", "Powerbank 10000",         "Elektronika", 129.0, 108.0,  7),
        ("P05", "Lampka biurkowa LED",     "Dom",         89.0,  52.0,  5),
        ("P06", "Notes A5",                "Biuro",       19.0,   6.0, 11),
        ("P07", "Zestaw piór",             "Biuro",       39.0,  14.0,  7),
        ("P08", "Organizer na biurko",     "Biuro",       59.0,  25.0,  5),
        ("P09", "Mysz bezprzewodowa",      "Elektronika", 99.0,  78.0,  8),
        ("P10", "Koc polarowy",            "Dom",         69.0,  30.0,  9),
        ("P11", "Świeca sojowa",           "Dom",         35.0,  11.0, 14),
        ("P12", "Klawiatura mechaniczna",  "Elektronika", 349.0, 299.0,  4),
    ], columns=["produkt_id", "nazwa", "kategoria", "cena_katalogowa", "koszt_zakupu", "waga"])

    # --- zamówienia: data (trend rosnący, grudniowa górka, słabsze weekendy) ---
    n_zam = 1900
    dni = pd.date_range("2024-01-01", "2024-12-31", freq="D")
    miesiac = np.asarray(dni.month, dtype=float)
    waga_dni = (1 + 0.08 * (miesiac - 1)) * np.where(dni.dayofweek >= 5, 0.55, 1.0)
    waga_dni = waga_dni * np.where(miesiac == 12, 1.6, 1.0)

    zam = pd.DataFrame({
        "zamowienie_id": 10001 + np.arange(n_zam),
        "data": losowanie.choice(dni, size=n_zam, p=waga_dni / waga_dni.sum()),
        "klient_id": losowanie.integers(1, 950, size=n_zam),
        "kraj": losowanie.choice(["PL", "PL", "PL", "PL", "DE", "CZ", "SK"], size=n_zam),
        "kanal": losowanie.choice(["www", "www", "mobile"], size=n_zam),
    })
    zam["data"] = pd.to_datetime(zam["data"]).dt.strftime("%Y-%m-%d")

    # --- pozycje: każde zamówienie ma 1-4 różnych produktów ---
    ile_pozycji = losowanie.choice([1, 1, 2, 2, 3, 4], size=n_zam)
    df = zam.loc[np.repeat(zam.index, ile_pozycji)].reset_index(drop=True)

    p_wagi = produkty["waga"].to_numpy() / produkty["waga"].sum()
    wybrane = losowanie.choice(produkty.index, size=len(df), p=p_wagi)
    df["produkt_id"] = produkty.loc[wybrane, "produkt_id"].to_numpy()
    df = df.drop_duplicates(subset=["zamowienie_id", "produkt_id"]).reset_index(drop=True)

    wybrane = produkty.set_index("produkt_id").loc[df["produkt_id"]]
    promocja = losowanie.choice([1.0, 1.0, 1.0, 1.0, 1.0, 0.9, 0.8], size=len(df))
    df["ilosc"] = losowanie.choice([1, 1, 1, 2, 2, 3, 4], size=len(df))
    df["cena_jedn"] = np.round(wybrane["cena_katalogowa"].to_numpy() * promocja, 2)
    df = df[["zamowienie_id", "data", "klient_id", "produkt_id", "ilosc", "cena_jedn", "kraj", "kanal"]]

    # --- i teraz celowo brudzimy dane, bo prawdziwe zawsze są brudne ---
    idx = losowanie.permutation(df.index)
    df.loc[idx[:45], "cena_jedn"] = np.nan                                  # braki ceny
    df.loc[idx[45:65], "kraj"] = np.nan                                     # braki kraju
    df.loc[idx[65:100], "ilosc"] = losowanie.choice([-1, -2, 0], size=35)   # zwroty i zera
    df.loc[idx[100], "produkt_id"] = "P01"                                  # pomyłka: 4000 szt.
    df.loc[idx[100], "ilosc"] = 4000
    df.loc[idx[100], "cena_jedn"] = 49.0

    brudny_kraj = losowanie.permutation(df.dropna(subset=["kraj"]).index)[:430]
    df.loc[brudny_kraj, "kraj"] = [
        losowanie.choice([k.lower(), " " + k, k.capitalize(), k + " "])
        for k in df.loc[brudny_kraj, "kraj"]
    ]

    df = pd.concat([df, df.sample(40, random_state=7)], ignore_index=True)   # podwójne wysłanie
    df = df.sample(frac=1, random_state=11).reset_index(drop=True)

    df.to_csv("zamowienia.csv", index=False)
    produkty.drop(columns=["waga", "cena_katalogowa"]).to_csv("produkty.csv", index=False)
    print("Gotowe. zamowienia.csv:", df.shape, "| produkty.csv:", (len(produkty), 4))

def bank():
    """klienci.csv, transakcje.csv (płatności kartą, z oznaczonymi oszustwami) i kredyty.csv (wnioski kredytowe)."""
    rng = np.random.default_rng(2026)

    # --- klienci
    n_kl = 2000
    miasta = ["Warszawa", "Kraków", "Wrocław", "Poznań", "Gdańsk", "Łódź", "Lublin", "Katowice"]
    klienci = pd.DataFrame({
        "klient_id": np.arange(1, n_kl + 1),
        "wiek": rng.integers(18, 76, size=n_kl),
        "miasto": rng.choice(miasta, size=n_kl, p=[.28, .15, .13, .11, .09, .09, .07, .08]),
        "segment": rng.choice(["standard", "premium"], size=n_kl, p=[.85, .15]),
        "data_zalozenia": pd.to_datetime("2015-01-01") + pd.to_timedelta(rng.integers(0, 3800, size=n_kl), unit="D"),
    })
    klienci["data_zalozenia"] = klienci["data_zalozenia"].dt.strftime("%Y-%m-%d")

    # --- transakcje kartowe, styczeń-czerwiec 2026
    kat = pd.DataFrame({
        "kategoria": ["spozywcze", "restauracje", "paliwo", "transport", "odziez", "elektronika", "podroze", "rozrywka", "bankomat"],
        "waga":      [30, 14, 10, 9, 8, 4, 4, 9, 12],
        "srednia":   [70, 85, 230, 25, 180, 900, 1300, 110, 300],
    })
    aktywnosc = rng.gamma(2.0, 1.0, size=n_kl) * np.where(klienci["segment"] == "premium", 1.6, 1.0)
    n_tr = 60_000
    kto = rng.choice(klienci["klient_id"], size=n_tr, p=aktywnosc / aktywnosc.sum())
    k = rng.choice(len(kat), size=n_tr, p=kat["waga"] / kat["waga"].sum())
    start = pd.Timestamp("2026-01-01")
    dzien = rng.integers(0, 181, size=n_tr)
    godzina = np.where(rng.random(n_tr) < 0.9, np.clip(rng.normal(14.5, 3.8, size=n_tr), 0, 23.99),
                       rng.uniform(0, 24, size=n_tr))
    czas = start + pd.to_timedelta(dzien, unit="D") + pd.to_timedelta(godzina * 3600, unit="s")
    kwota = np.round(kat["srednia"].to_numpy()[k] * rng.lognormal(0, 0.6, size=n_tr) * np.exp(-0.18), 2)
    kraj = rng.choice(["PL", "DE", "CZ", "ES", "IT", "GB"], size=n_tr, p=[.94, .015, .01, .015, .01, .01])
    kanal = rng.choice(["karta", "online", "blik"], size=n_tr, p=[.6, .25, .15])
    t = pd.DataFrame({"czas": czas, "klient_id": kto, "kategoria": kat["kategoria"].to_numpy()[k],
                      "kwota": kwota, "kraj": kraj, "kanal": kanal, "fraud": 0})
    t.loc[t["kategoria"] == "bankomat", "kanal"] = "karta"

    # wyjazdy: część klientów płaci przez kilka dni za granicą, także wieczorem i na wyższe kwoty
    wyjazdy = []
    for kl in rng.choice(klienci["klient_id"], size=260, replace=False):
        dzien0 = int(rng.integers(0, 175))
        ile = int(rng.integers(4, 16))
        wyjazdy.append(pd.DataFrame({
            "czas": start + pd.to_timedelta(dzien0 * 1440 + rng.integers(0, 6 * 1440, size=ile) , unit="min"),
            "klient_id": kl,
            "kategoria": rng.choice(["restauracje", "podroze", "rozrywka", "odziez", "transport", "bankomat"], size=ile),
            "kwota": np.round(rng.lognormal(np.log(180), 1.0, size=ile), 2),
            "kraj": rng.choice(["DE", "CZ", "ES", "IT", "GB", "US", "NL"]),
            "kanal": rng.choice(["karta", "online"], size=ile, p=[.8, .2]),
            "fraud": 0,
        }))
    t = pd.concat([t] + wyjazdy, ignore_index=True)

    # oszustwa: seria transakcji z przejętej karty; zwykle w nocy, online i za granicą, ale nie zawsze
    ofiary = rng.choice(klienci["klient_id"], size=70, replace=False)
    serie = []
    for kl in ofiary:
        godz = int(rng.choice([0, 1, 2, 3, 4])) if rng.random() < 0.55 else int(rng.integers(8, 23))
        minuty = int(rng.integers(0, 180)) * 1440 + godz * 60 + int(rng.integers(0, 60))
        poczatek = start + np.timedelta64(minuty, "m")
        ile = int(rng.integers(1, 6))
        serie.append(pd.DataFrame({
            "czas": poczatek + pd.to_timedelta(np.sort(rng.integers(0, 240, size=ile)), unit="min"),
            "klient_id": kl,
            "kategoria": rng.choice(["elektronika", "podroze", "odziez", "rozrywka", "spozywcze"], size=ile, p=[.4, .15, .15, .15, .15]),
            "kwota": np.round(rng.lognormal(np.log(700), 0.9, size=ile), 2),
            "kraj": rng.choice(["PL", "GB", "US", "NG", "RO", "NL"], size=ile, p=[.45, .12, .13, .1, .12, .08]),
            "kanal": rng.choice(["online", "karta", "blik"], size=ile, p=[.7, .2, .1]),
            "fraud": 1,
        }))
    t = pd.concat([t] + serie, ignore_index=True).sort_values("czas").reset_index(drop=True)
    t.insert(0, "transakcja_id", np.arange(1, len(t) + 1))
    t["czas"] = t["czas"].dt.floor("s").dt.strftime("%Y-%m-%d %H:%M:%S")

    # --- wnioski kredytowe i to, czy kredytobiorca przestał spłacać (default)
    n_kr = 6000
    wiek = rng.integers(20, 70, size=n_kr)
    dochod = np.round(rng.lognormal(np.log(6500), 0.45, size=n_kr), -1)
    staz = np.clip(np.round(rng.gamma(2.0, 2.5, size=n_kr) * (wiek - 18) / 25, 1), 0, wiek - 18)
    kwota_kr = np.round(np.clip(rng.lognormal(np.log(40_000), 0.8, size=n_kr), 2000, 400_000), -2)
    okres = rng.choice([12, 24, 36, 48, 60, 84, 120], size=n_kr, p=[.08, .17, .22, .18, .18, .1, .07])
    rata = kwota_kr * (0.01 / (1 - 1.01 ** -okres))
    inne_raty = np.round(np.where(rng.random(n_kr) < 0.45, rng.lognormal(np.log(900), 0.6, size=n_kr), 0), -1)
    dti = np.round((rata + inne_raty) / dochod, 3)
    opoznienia = rng.poisson(np.where(rng.random(n_kr) < 0.7, 0.15, 1.6))
    wlasne_m = (rng.random(n_kr) < 0.35 + 0.006 * (wiek - 20)).astype(int)
    logit = (-2.25 + 3.2 * (dti - 0.35) + 0.55 * opoznienia - 0.09 * staz - 0.35 * wlasne_m
             - 0.45 * np.log(dochod / 6500) - 0.012 * (wiek - 40) + rng.normal(0, 0.6, size=n_kr))
    default = (rng.random(n_kr) < 1 / (1 + np.exp(-logit))).astype(int)
    kredyty = pd.DataFrame({
        "wniosek_id": np.arange(1, n_kr + 1), "wiek": wiek, "dochod": dochod, "staz_pracy": staz,
        "kwota": kwota_kr, "okres_mies": okres, "rata": np.round(rata, 2), "inne_raty": inne_raty, "dti": dti,
        "opoznienia": opoznienia, "wlasne_mieszkanie": wlasne_m, "default": default,
    })
    kredyty = kredyty[kredyty["dti"] <= 1].reset_index(drop=True)   # wnioski z ratą powyżej dochodu bank odrzucił
    kredyty["wniosek_id"] = np.arange(1, len(kredyty) + 1)

    klienci.to_csv("klienci.csv", index=False)
    t.to_csv("transakcje.csv", index=False)
    kredyty.to_csv("kredyty.csv", index=False)
    print("klienci", klienci.shape, "| transakcje", t.shape, "oszustw", t["fraud"].sum(),
          "| kredyty", kredyty.shape, "default", round(kredyty["default"].mean() * 100, 1), "%")


if __name__ == "__main__":
    sklep()
    bank()
