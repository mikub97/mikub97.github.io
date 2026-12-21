# mikub97.github.io — strona nauczycielska

Statyczna strona osobista: żadnego Jekylla, żadnych zależności. Otwiera się
dwuklikiem z dysku i wygląda dokładnie tak, jak pod adresem publicznym — to
pełny podgląd, nie przybliżenie.

```
index.html      POLSKI — strona główna (strona nauczycielska, od 2026-12)
index_en.html   angielski, ta sama treść, pod flagą
index_pl.html   zaślepka: stary adres wersji polskiej, meta refresh na korzeń
style.css       jeden arkusz dla obu wersji, wyłącznie jasny motyw
ortho/          OЯTHO: animacja na stronę główną i gra dla dwojga pod /ortho — patrz niżej
cv.pdf          budowane z ~/Documents/Research/cv/ (patrz tamtejszy README)
abrahamson-et-al-2026-cjep-ortho.pdf        manuskrypt CJEP
from-center-to-circle-esri-2026-poster.pdf  poster z ESRI 2026
img/            portret i flagi
materialy/      hub materiałów edukacyjnych (PL): kurs + /regresja, /stereometria, /sztafeta
kurs/           kurs „Analiza danych w Pythonie": notebooki, dane, czytnik — patrz niżej
blog/           WYNIK BUDOWANIA, nie źródło — patrz niżej
.nojekyll       Pages ma nie próbować budować tego Jekyllem
.github/workflows/static.yml   deploy: wysyła katalog jak leży
```

## `blog/` — katalog, którego się nie edytuje

Pod `mikub97.github.io/blog` stoi blog podróżniczy. **Nie ma do niego żadnego
odnośnika ze strony głównej** i tak ma zostać — adres działa tylko wpisany
z palca (decyzja 2026-09-03).

**Nic tu się nie buduje.** Blog był Jekyllem w osobnym repozytorium; od
2026-09-03 jest zwykłym HTML-em i mieszka w całości tutaj. Pliki w `blog/`
edytuje się wprost — nie ma skryptu, który by je nadpisał.

```
blog/
  index.html          lista postów
  post/index.html     czytnik pojedynczego posta
  timeline/index.html oś czasu + mapa
  assets/posts.json   ← JEDYNE źródło listy postów
  assets/posts/*.md   treści
  assets/js/blog.js   wspólny loader dla trzech stron powyżej
  assets/images/
  _drafts/            szkice, poza repozytorium (patrz .gitignore)
```

### Nowy post

1. wrzuć `blog/assets/posts/RRRR-MM-DD-slug.md` (czysty markdown, bez front matter)
2. zdjęcia do `blog/assets/images/<katalog>/`
3. dopisz **jeden** wpis do `blog/assets/posts.json` — na końcu, plik jest
   w kolejności chronologicznej; ścieżka w `cover` zaczyna się od `/blog`
4. `git add blog && git commit && git push`

Trzy strony czytają ten sam JSON, więc nie ma jak się rozjechać. Przedtem ta
sama lista była wklejona w trzech miejscach naraz i to właśnie tam siedział błąd:
miniatury w dymkach mapy miały ścieżki bez `/blog` i się nie ładowały.

### Post, który ma nie wyjść

Nie ma flagi „ukryty" i nie ma być. **To repozytorium jest publiczne** — wpis
z flagą zdradzałby tytuł i lokalizację w źródle strony, a sam plik markdown
byłby do pobrania. Post nieopublikowany to po prostu post, którego tu nie ma:
ani w `posts.json`, ani w `assets/posts/`.

Szkice w robocie leżą w `blog/_drafts/`, wykluczonym przez `.gitignore`. Są
tylko na tym dysku; kopia zapasowa jest na gałęzi `brazylia` prywatnego repo
`mikub97/brasil-blog`. Gotowy szkic przenosi się do `assets/posts/` i dopisuje
do `posts.json`.

### Skąd się to wzięło

Historia i pełne oryginały zdjęć zostają w prywatnym `mikub97/brasil-blog`.
To repozytorium nie jest już z niego budowane — `scripts/build_for_site.sh`
i `_config.site.yml` tam zostały, ale ich nie uruchamiaj: nadpisałyby `blog/`
wersją sprzed przejścia na `posts.json`.

## `kurs/` i `materialy/` — materiały edukacyjne

`/materialy/` to ręcznie pisana strona z kartami: kurs i trzy interaktywne
powtórki. Nowa powtórka = nowy katalog w korzeniu + karta tutaj. Strona główna
linkuje do huba jedną linijką w sekcji Teaching / Nauczanie (EN i PL).

```
kurs/
  index.html        spis lekcji, zip, źródła danych
  lekcja.html       czytnik: ?nr=3 (zadania), ?nr=3&rozw=1 (rozwiązania)
  start.html        „Jak zacząć": Google Colab i VS Code + venv
  lekcje.json       ← JEDYNE źródło listy lekcji (tytuł, opis, liczba zadań, dane)
  kurs.js, kurs.css spis + renderer .ipynb; style tylko ponad style.css
  vendor/           marked 18.4.2 i highlight.js 11.13.0, przypięte, bez CDN
  NN_*.ipynb        notebooki — WYNIK generatora z _generator/, patrz kurs/README.md
  dane/             pliki danych, serwowane też pojedynczo (komórka z danymi ich używa)
  requirements.txt
```

Czytnik renderuje `.ipynb` w przeglądarce (fetch, jak blog), więc nie ma kopii
w HTML i nie działa z `file://` — podgląd przez `python3 -m http.server`.

**Zip kursu nie leży w repo.** `kurs/analiza-danych-python.zip` buduje krok
„Zip kursu" w `.github/workflows/static.yml` przy każdym deployu (notebooki,
`dane/`, README, requirements, bez `_generator/`). Lokalnie link do zipa daje 404;
plik jest w `.gitignore`.

Każda lekcja zaczyna się komórką, która pobiera brakujące pliki z
`https://mikub97.github.io/kurs/dane/` — dzięki niej działa przycisk Colab
i pojedynczo pobrany notebook. **Nie zmieniaj nazw plików w `dane/` ani
ścieżki `/kurs/dane/`** bez przebudowy notebooków: rozjechałyby się z kopiami,
które ludzie już pobrali.

## `ortho/` — OЯTHO w przeglądarce

Sekcja „Badania” na stronie głównej pokazuje zapętloną animację (canvas, nie GIF),
a `/ortho/` to gra dla dwojga: oś x klawisze A/D albo dolny suwak, oś y strzałki
albo boczny suwak, plus tor „Współrzędne” z polami x, y i GO. Tory są moje,
stylizowane; żadnych grafik, logo ani danych z CNK.

```
ortho/engine.js   logika bez DOM: tory, ruch, wypadnięcie, checkpoint, poziom 3
ortho/view.js     rysowanie + animacja demo (OrthoView.demo), wspólne dla obu stron
ortho/game.js     sterowanie na /ortho/
ortho/test.js     node ortho/test.js — przejazd torów, wypadnięcia, współrzędne
```

Trudność ustawiają `SPEED` i `width` torów w `engine.js`. Po zmianie torów
uruchom `node ortho/test.js`. Animacja na stronie głównej ma własny tor
(`DEMO_TRACK` w `view.js`) i podpisy podawane z HTML-a, osobno PL i EN.

## Historia i kierunek

Ta strona przeszła cztery wcielenia i warto wiedzieć, dlaczego jest, jaka jest.

1. **Wizytówka badacza** (commit `c43f27d`, 2025-09) — trzy akapity bio,
   bez dorobku, z dopiskiem o lekcjach.
2. **Wizytówka nauczyciela** (2026-09-02) — oferta korepetycji na pierwszym
   miejscu, badania jako uwiarygodnienie oferty. Blog podróżniczy wyprowadzony
   wtedy do prywatnego repo `mikub97/brasil-blog`, strona weszła do korzenia.
3. **Portfolio naukowe** (2026-09-03) — badania, publikacje i projekty
   na pierwszym planie; nauczanie zachowane, ale jako jedna sekcja niżej.
   Angielski był domyślnym językiem, polski pod flagą. **Zachowane na branchu
   `researcher`** (commit `62cc808`); Pages go nie publikuje, to archiwum.
4. **Strona nauczycielska** (2026-12, obecne) — decyzja o pójściu w edukację:
   uczniowie i rodzice jako odbiorcy, polski w korzeniu, angielski pod flagą.
   Kolejność: zajęcia, doświadczenie, badania (OЯTHO z animacją + krótka lista,
   bez nacisku), materiały, kontakt. Kontakt tylko mailowo (mikub97@gmail.com),
   bez rezerwacji online.

Kierunek na następne etapy: ujednolicony styl `/stereometria`, `/sztafeta`,
`/regresja` i wzory do stereometrii; potem baza zadań maturalnych ułożonych
tematycznie; podstrona z zapisami na grupowe zajęcia online z programowania,
kiedy oferta będzie konkretna.

## Zasady, które łatwo złamać przez przypadek

* **Stawek nie ma na stronie i nie mają wracać** (decyzja 2026-09-02). Cena jest
  ustalana w rozmowie; liczby żyją wyłącznie w `Research/projects/korepetycje/`,
  poza tym repozytorium. Reguła obejmuje też komentarze w kodzie — źródło strony
  jest publiczne.
* **Pomarańcz tylko w liniach i tekście, nigdy jako wypełnione tło.** Krótka
  kreska pod nagłówkiem sekcji, daty w listach, krawędź cytatu, obwódki pigułek.
  Jedynym wypełnieniem jest przycisk akcji. Wyróżniona kolorowym tłem karta była
  i została zdjęta — czytała się jak ranking.
* **Nowego CSS praktycznie nie potrzeba.** Cała strona składa się z komponentów,
  które już są w `style.css`. Jeśli piszesz nowy — sprawdź najpierw, czy nie
  powielasz `.cards`, `.facts`, `.pill` albo `blockquote.paper`.
* **`index.html` jest po polsku** (od 2026-12). Łatwo o pomyłkę, bo od września
  do grudnia 2026 było odwrotnie. Zmiana treści = zmiana w obu plikach,
  `index.html` i `index_en.html`.

## Czego tu nie publikować

Wynika z etyki projektu EVA i z tego, czyje to są dane:

* surowe wideo, dane pozy i bazy sesji — wszędzie są rozpoznawalne osoby trzecie,
  a EVA ma w zobowiązaniach etycznych zapis, że przetwarzanie jest w 100% offline
* treść wniosku EVA poza poziomem abstraktu — hipotezy, budżet, formularze
* prywatne repozytoria: `ORTHO_DB`, `DIMS_ORTHO_VIEWER`, `hub`, `roda`, `treino`,
  `brasil-blog`, `Zuzia_Internal`, `storytelling_study`
* niesfinansowany wniosek Impulsy — odrzucone wnioski nie są dorobkiem

## Do sprawdzenia przez człowieka

* **Licencje zdjęć w posterze ESRI.** `from-center-to-circle-esri-2026-poster.pdf`
  zawiera zdjęcia osób trzecich o niepewnym pochodzeniu (`angola.jpg`,
  `zimba.jpeg`, stockowe berimbau) — źródła w
  `Research/projects/eva/poster/`. **Sprawdź przed pushem.** Jeśli licencja jest
  niejasna: wymień zdjęcia albo zostaw sam tytuł wystąpienia bez odnośnika do PDF.
* **PDF artykułu.** Strona linkuje do manuskryptu, nie do DOI: DOI nie prowadzi
  jeszcze do opublikowanego artykułu. Adnotacja, że to wersja zaakceptowana,
  a nie ostateczna, musi zostać — nagłówek pliku mówi wprost, że prawa ma
  Canadian Psychological Association.
* **Zgoda uczniów.** „Malina W." i „Zuzia D." — imię plus inicjał, bez nazwisk
  i bez odnośników do repozytoriów. Mimo to zapytaj obie: projekty są rozpoznawalne.
* **Brak ORCID.** Dotyczy głównie wersji badawczej (branch `researcher`). Jak
  założysz, dopisz link tam, a na stronie nauczycielskiej w liście „Poza tym”.
* **OЯTHO pod nazwą stanowiska.** `/ortho/` to moja przeróbka z własnymi torami,
  z podpisem autorów gry i bez grafik CNK. Warto mimo to dać znać K. Potedze
  vel Żabik / CNK, że taka strona istnieje, zanim ktoś ją pokaże szerzej.

## Jak to jest opublikowane

`main` tego repozytorium **jest** stroną. Deploy robi
`.github/workflows/static.yml` — wysyła katalog na Pages bez budowania.
**Push publikuje.**

Stare adresy postów bloga podróżniczego zwracają 404, bez przekierowań; treść
jest w `mikub97/brasil-blog`.
