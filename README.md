# mikub97.github.io — strona nauczycielska

Statyczna strona osobista: żadnego Jekylla, żadnych zależności. Otwiera się
dwuklikiem z dysku i wygląda dokładnie tak, jak pod adresem publicznym — to
pełny podgląd, nie przybliżenie.

```
index.html      POLSKI — strona główna (strona nauczycielska, od 2026-12)
index_en.html   angielski, ten sam układ, pod linkiem „EN”
index_pl.html   zaślepka: stary adres wersji polskiej, meta refresh na korzeń
style.css       jeden arkusz, wyłącznie jasny motyw, wygląd wariantu C dla całej witryny:
                na górze paleta, fonty i komponenty podstron, na dole strona główna (body.home)
home.js         strona główna: przełącznik rodzic/szkoła i zakładki celów
cv.pdf          budowane z ~/Documents/Research/cv/ (patrz tamtejszy README)
abrahamson-et-al-2026-cjep-ortho.pdf        manuskrypt CJEP
from-center-to-circle-esri-2026-poster.pdf  poster z ESRI 2026
img/            portret i flagi
img/logos/      loga placówek do osi czasu w „Doświadczeniu” (96 px, ze stron placówek)
egzamin-osmoklasisty/  powtórka z matematyki przed E8 (dawniej Sztafeta, /sztafeta/ przekierowuje)
materialy/      hub materiałów edukacyjnych (PL): kurs + /regresja, /stereometria, /egzamin-osmoklasisty
kursy/          wszystkie kursy:
  kurs-analiza/   „Analiza danych w Pythonie": notebooki, dane, czytnik — patrz niżej
  kurs-scratch/   kurs Scratch dla dzieci 8–11 lat (PL), samodzielny plik HTML
  kurs-roblox/    kurs Roblox dla dzieci 10–14 lat (PL), połowa lutego–maj, 14 spotkań
  kurs-python/    kurs Python dla młodzieży 13–17 lat (PL), samodzielny plik HTML
  matura-podstawowa/  zadania z matur PP według działów — patrz niżej
kurs/, kurs-roblox/  tylko przekierowania ze starych adresów (patrz niżej)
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

## `kursy/kurs-analiza/` i `materialy/` — materiały edukacyjne

`/materialy/` to ręcznie pisana strona z kartami: kurs i trzy interaktywne
powtórki. Nowa powtórka = nowy katalog w korzeniu + karta tutaj. Strona główna
linkuje do huba z górnego paska („Materiały” obok „EN”, w EN „Materials (in Polish)”).

```
kursy/kurs-analiza/
  index.html        spis lekcji, zip, źródła danych
  lekcja.html       czytnik: ?nr=3 (zadania), ?nr=3&rozw=1 (rozwiązania)
  start.html        „Jak zacząć": Google Colab i VS Code + venv
  lekcje.json       ← JEDYNE źródło listy lekcji (tytuł, opis, liczba zadań, dane)
  kurs.js, kurs.css spis + renderer .ipynb; style tylko ponad style.css
  vendor/           marked 18.4.2 i highlight.js 11.13.0, przypięte, bez CDN
  NN_*.ipynb        notebooki — WYNIK generatora z _generator/, patrz kursy/kurs-analiza/README.md
  dane/             pliki danych, serwowane też pojedynczo (komórka z danymi ich używa)
  requirements.txt
```

Czytnik renderuje `.ipynb` w przeglądarce (fetch, jak blog), więc nie ma kopii
w HTML i nie działa z `file://` — podgląd przez `python3 -m http.server`.

**Zip kursu nie leży w repo.** `kursy/kurs-analiza/analiza-danych-python.zip` buduje krok
„Zip kursu" w `.github/workflows/static.yml` przy każdym deployu (notebooki,
`dane/`, README, requirements, bez `_generator/`). Lokalnie link do zipa daje 404;
plik jest w `.gitignore`.

Każda lekcja zaczyna się komórką, która pobiera brakujące pliki z
`https://mikub97.github.io/kursy/kurs-analiza/dane/` — dzięki niej działa przycisk
Colab i pojedynczo pobrany notebook. **Nie zmieniaj nazw plików w `dane/`** bez
przebudowy notebooków: rozjechałyby się z kopiami, które ludzie już pobrali.

**Stare adresy.** Do 2026-12-21 kurs leżał w `/kurs/`, a Roblox w `/kurs-roblox/`.
W repo zostały tam tylko przekierowania (`kurs/index.html`, `start.html`,
`lekcja.html` z zachowaniem `?nr=…`, `kurs-roblox/index.html`). Notebooki pobrane
wcześniej ściągają dane z `/kurs/dane/`, więc deploy (krok „Stare adresy kursu”)
kopiuje tam `dane/` i zip. Nie usuwaj tego kroku.

## Historia i kierunek

Ta strona przeszła pięć wcieleń i warto wiedzieć, dlaczego jest, jaka jest.

1. **Wizytówka badacza** (commit `c43f27d`, 2025-09) — trzy akapity bio,
   bez dorobku, z dopiskiem o lekcjach.
2. **Wizytówka nauczyciela** (2026-09-02) — oferta korepetycji na pierwszym
   miejscu, badania jako uwiarygodnienie oferty. Blog podróżniczy wyprowadzony
   wtedy do prywatnego repo `mikub97/brasil-blog`, strona weszła do korzenia.
3. **Portfolio naukowe** (2026-09-03) — badania, publikacje i projekty
   na pierwszym planie; nauczanie zachowane, ale jako jedna sekcja niżej.
   Angielski był domyślnym językiem, polski pod flagą. **Zachowane na branchu
   `researcher`** (commit `62cc808`); Pages go nie publikuje, to archiwum.
4. **Strona nauczycielska** (2026-12) — decyzja o pójściu w edukację.
   Dwóch odbiorców: **rodzice i uczniowie** oraz **szkoły i placówki**, które
   mogą polecać uczniów i współpracować (kursy E8/matura, informatyka
   i programowanie, analiza danych w liceum, polecenia uczniów). Polski
   w korzeniu, angielski pod flagą. Kolejność: zajęcia, dla szkół,
   doświadczenie, badania (OЯTHO tekstem + krótka lista, bez nacisku),
   materiały, kontakt. Kontakt tylko mailowo (mikub97@gmail.com), bez
   rezerwacji online. Animacja i gra OЯTHO były na stronie przez jeden dzień
   (commit `4f0b4d4`) i zostały zdjęte: nie pasowały. Kod jest w historii gita.
5. **Wariant C** (2026-12-21, obecne) — ta sama treść, nowy układ. Przełącznik
   w nagłówku: **Rodzice i uczniowie** (pytanie „Jak mogę Ci pomóc?”, zakładki
   celów, każdy cel z własnym tematem maila) albo **Szkoły i placówki** (oferta
   współpracy). Wspólne: doświadczenie jako dwie osie czasu z logami placówek (widoczne), skrót badań, a pełne badania
   w zwijanym `<details>`. Link do materiałów jest w pasku u góry. Adresy do ogłoszeń: `#szkoly`, `#e8`, `#matura`,
   `#edukacja-domowa`, `#analiza-danych`, `#programowanie`, `#doswiadczenie`,
   `#badania`, `#badania-wiecej` (rozwija badania)
   (EN: `#schools`, `#maths`, `#programming`, `#data-analysis`, `#polish-exams`,
   `#experience`, `#research`, `#research-more`). Bez JS wszystko jest widoczne jedno pod drugim, a treść
   zostaje w HTML. Fonty: Bricolage Grotesque i Inter z Google Fonts.

### Dalsze kroki

1. **Artykuł o uczeniu się ucieleśnionym** (embodied learning): czym jest, co
   mówią badania (OЯTHO jako przykład: najpierw ruch, potem symbole), jak to
   wygląda na lekcji. Pisany dla rodziców i nauczycieli, nie dla recenzentów.
2. **Materiały z matematyki**: wzory do stereometrii. Styl podstron ujednolicony
   2026-12-21: `materialy/`, `kursy/kurs-analiza/` i `hub/` biorą wygląd ze `style.css`,
   a `stereometria/`, `egzamin-osmoklasisty/` i `regresja/` mają własne style z tą samą paletą, fontami
   i ciemnym paskiem u góry.
3. **Baza zadań maturalnych**: poziom podstawowy jest (`kursy/matura-podstawowa/`, 2026-12-22),
   rozszerzony jeszcze nie.
4. **Grupowe zajęcia online z programowania**: podstrona z zapisami, kiedy
   oferta będzie konkretna.

## Powtórki: `stereometria/` i `egzamin-osmoklasisty/`

Obie są zbudowane tak samo, bez wspólnego CSS z resztą witryny:

```
index.html   cała strona: style i logika w środku, karty modułów, ciemny pasek u góry
zadania.js   treści i klucze odpowiedzi (Stereo.Zadania / E8.Zadania), działa też w node
test.js      sprawdzenia: `node test.js` w terminalu albo test.html w przeglądarce
test.html    to samo w przeglądarce, plus błędy konsoli
```

Test nie ufa kluczom: tam, gdzie się da, liczy wynik drugą drogą. Powtórka E8
trzyma wynik w adresie (`#w=…`) i w `localStorage` pod kluczami `sztafeta-*`.
Nie zmieniaj ani kodowania wyniku, ani nazw kluczy: linki wysłane nauczycielom
i historia uczniów przestałyby działać (test pilnuje kodowania).

## Zasady, które łatwo złamać przez przypadek

* **Stawek nie ma na stronie i nie mają wracać** (decyzja 2026-09-02). Cena jest
  ustalana w rozmowie; liczby żyją wyłącznie w `Research/projects/korepetycje/`,
  poza tym repozytorium. Reguła obejmuje też komentarze w kodzie — źródło strony
  jest publiczne.
* **Pomarańcz tylko w liniach i tekście, nigdy jako wypełnione tło.** Daty
  w listach, krawędź cytatu, ramka zdjęcia, obrys fokusu.
  Jedynym wypełnieniem jest przycisk akcji. Wyróżniona kolorowym tłem karta była
  i została zdjęta — czytała się jak ranking. Na stronie głównej przycisk akcji
  ma kolor `#c9470b`, a nie `#fe6015`, bo biały tekst na jasnym pomarańczu nie
  ma kontrastu 4.5:1. Jasna brzoskwinia pod „Jak zaczynamy” to tło ramki, nie akcent.
* **Nowego CSS praktycznie nie potrzeba.** Podstrony (`materialy/`, `kursy/`,
  `hub/`) składają się z komponentów z górnej części `style.css`:
  ciemny `header`, `.page-head` (jasnoniebieski pas), `.card` (ramka 2 px),
  `.btn`/`.btn.primary`, `.pill`, `.facts`, `blockquote.paper`, ciemna stopka.
  Strona główna ma własny układ pod `body.home` i zeruje tam wspólne reguły
  dla `header`, `section` i `footer`.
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

## Zadania maturalne: `kursy/matura-podstawowa/`

```
spis-zadan.xlsx   źródło: każde zadanie z działem, tematem, arkuszem, punktami, typem i odpowiedzią
zadania/          13 zbiorów w PDF (NN-dzial.pdf), rozwiazania/ tak samo
arkusze/          pełne arkusze, tylko lokalnie (.gitignore): strona linkuje do CKE
_generator/       zbuduj.py + szablon.html → index.html
```

`index.html` jest generowany, nie edytuj go ręcznie. Po zmianie spisu albo PDF-ów:
`python3 _generator/zbuduj.py` (potrzebuje `openpyxl` i `pdftotext` z poppler). Generator
sam znajduje w PDF-ach strony zadań i rozwiązań (znacznik „4/7 ·”) i wypisuje różnice ze
spisem. Linki do arkuszy są w słowniku `ARKUSZE` w `zbuduj.py`. CKE publikuje tylko maj,
próbne i diagnostyczne. Czerwiec i sierpień prowadzą do arkusze.pl (kolumna „Strona z
arkuszem” w spisie). Nowy arkusz z CKE trzeba tam dopisać, inaczej generator się zatrzyma.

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
* **Zadania CKE na stronie.** Zbiory w `kursy/matura-podstawowa/` to wycinki z arkuszy CKE.
  Źródło jest podpisane w PDF-ach i w stopce strony. Warto potwierdzić w regulaminie CKE,
  że takie wykorzystanie (edukacyjne, bez opłat) jest w porządku.
* **Zgoda uczniów.** „Malina W." i „Zuzia D." — imię plus inicjał, bez nazwisk
  i bez odnośników do repozytoriów. Mimo to zapytaj obie: projekty są rozpoznawalne.
* **Brak ORCID.** Dotyczy głównie wersji badawczej (branch `researcher`). Jak
  założysz, dopisz link tam, a na stronie nauczycielskiej w liście „Poza tym”.
* **Oferta dla szkół.** Sekcja „Dla szkół” opisuje formy współpracy wybrane
  2026-12 (kursy, informatyka, analiza danych, polecenia uczniów). Przy
  „informowaniu nauczyciela o postępach” obowiązuje zgoda rodziców — tak jest
  na stronie i tak ma zostać.

## Jak to jest opublikowane

`main` tego repozytorium **jest** stroną. Deploy robi
`.github/workflows/static.yml` — wysyła katalog na Pages bez budowania.
**Push publikuje.**

Stare adresy postów bloga podróżniczego zwracają 404, bez przekierowań; treść
jest w `mikub97/brasil-blog`.
