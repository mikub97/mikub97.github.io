/* zadania.js — treści, klucze odpowiedzi i cała arytmetyka kątów.
 *
 * Zasada: ŻADEN wynik nie jest wpisany z ręki jako jedyne źródło prawdy.
 * Każde zadanie zna swoją bryłę, a kąt liczy się z wektorów (iloczyn skalarny).
 * Pole `klucz.stopnie` jest tylko tym, co test porównuje z wyliczeniem.
 */
(function (root) {
  'use strict';

  var S = root.Stereo.Solids;
  var V = S.V;

  function sq(x) { return Math.sqrt(x); }

  /* ---------------- 1. Katalog brył ----------------
   * nazwy[]        — WSZYSTKIE nazwy, które są poprawne dla tej bryły
   * najdokladniejsza — jedna, najbardziej szczegółowa
   */
  var KATALOG = [
    {
      id: 'szescian', typ: 'szescian', args: [3],
      nazwa: 'sześcian',
      cecha: 'Wszystkie krawędzie tej samej długości, każda ściana to kwadrat.',
      nazwy: ['sześcian', 'prostopadłościan', 'graniastosłup prawidłowy czworokątny'],
      grupa: 'graniastosłupy'
    },
    {
      id: 'prostopadloscian', typ: 'prostopadloscian', args: [4, 2.4, 2],
      nazwa: 'prostopadłościan',
      cecha: 'Sześć ścian i każda jest prostokątem — krawędzie mogą mieć trzy różne długości.',
      nazwy: ['prostopadłościan'],
      grupa: 'graniastosłupy'
    },
    {
      id: 'graniastoslup3', typ: 'graniastoslup3', args: [3, 4],
      nazwa: 'graniastosłup prawidłowy trójkątny',
      cecha: 'Dwie podstawy to trójkąty równoboczne, ściany boczne są prostokątami.',
      nazwy: ['graniastosłup prawidłowy trójkątny'],
      grupa: 'graniastosłupy'
    },
    {
      id: 'graniastoslup4', typ: 'graniastoslup4', args: [2.6, 4.4],
      nazwa: 'graniastosłup prawidłowy czworokątny',
      cecha: 'Podstawa to kwadrat, a wysokość może być zupełnie inna niż jego bok.',
      nazwy: ['graniastosłup prawidłowy czworokątny', 'prostopadłościan'],
      grupa: 'graniastosłupy'
    },
    {
      id: 'graniastoslup6', typ: 'graniastoslup6', args: [1.7, 4],
      nazwa: 'graniastosłup prawidłowy sześciokątny',
      cecha: 'Podstawa to sześciokąt foremny — sześć równych boków.',
      nazwy: ['graniastosłup prawidłowy sześciokątny'],
      grupa: 'graniastosłupy'
    },
    {
      id: 'graniastoslupPochyly', typ: 'graniastoslupPochyly', args: [2.7, 4.2, 1.9],
      nazwa: 'graniastosłup pochyły',
      cecha: 'Górna podstawa jest przesunięta w bok, więc ściany boczne to równoległoboki, nie prostokąty.',
      nazwy: ['graniastosłup pochyły'],
      grupa: 'graniastosłupy'
    },
    {
      id: 'ostroslup3', typ: 'ostroslup3', args: [3.2, 4.4],
      nazwa: 'ostrosłup prawidłowy trójkątny',
      cecha: 'Jedna podstawa — trójkąt równoboczny — i jeden wierzchołek na górze.',
      nazwy: ['ostrosłup prawidłowy trójkątny'],
      grupa: 'ostrosłupy'
    },
    {
      id: 'ostroslup4', typ: 'ostroslup4', args: [3.2, 4.2],
      nazwa: 'ostrosłup prawidłowy czworokątny',
      cecha: 'Podstawa to kwadrat, ściany boczne to cztery jednakowe trójkąty.',
      nazwy: ['ostrosłup prawidłowy czworokątny'],
      grupa: 'ostrosłupy'
    },
    {
      id: 'czworoscian', typ: 'czworoscian', args: [3.4],
      nazwa: 'czworościan foremny',
      cecha: 'Cztery ściany i każda to ten sam trójkąt równoboczny.',
      nazwy: ['czworościan foremny', 'ostrosłup prawidłowy trójkątny'],
      grupa: 'ostrosłupy'
    },
    {
      id: 'walec', typ: 'walec', args: [1.8, 4], obrotowa: true,
      nazwa: 'walec',
      cecha: 'Dwie podstawy to identyczne koła.',
      nazwy: ['walec'],
      grupa: 'bryły obrotowe'
    },
    {
      id: 'stozek', typ: 'stozek', args: [2, 4.2], obrotowa: true,
      nazwa: 'stożek',
      cecha: 'Jedna podstawa — koło — i jeden wierzchołek.',
      nazwy: ['stożek'],
      grupa: 'bryły obrotowe'
    },
    {
      id: 'kula', typ: 'kula', args: [2.4], obrotowa: true,
      nazwa: 'kula',
      cecha: 'Żadnej krawędzi i żadnej ściany — każdy punkt jest równo daleko od środka.',
      nazwy: ['kula'],
      grupa: 'bryły obrotowe'
    }
  ];

  KATALOG.forEach(function (k) { k.najdokladniejsza = k.nazwy[0]; });

  function wgId(id) {
    for (var i = 0; i < KATALOG.length; i++) if (KATALOG[i].id === id) return KATALOG[i];
    return null;
  }
  function bryla(k, args) { return S.make.apply(null, [k.typ].concat(args || k.args)); }

  /* czy nazwa `n` jest poprawna dla bryły `k` */
  function nazwaPasuje(k, n) { return k.nazwy.indexOf(n) >= 0; }

  /* ---------------- 2. Moduł „Dopasuj nazwę” ----------------
   * Runda jest jednoznaczna, gdy każda karta-nazwa pasuje do dokładnie
   * jednego rysunku. Jeśli nie — polecenie musi mówić „najdokładniejsza nazwa”.
   */
  function jednoznaczna(ids) {
    var ks = ids.map(wgId), i, j, trafienia;
    for (i = 0; i < ks.length; i++) {
      trafienia = 0;
      for (j = 0; j < ks.length; j++) if (nazwaPasuje(ks[j], ks[i].najdokladniejsza)) trafienia++;
      if (trafienia !== 1) return false;
    }
    return true;
  }

  var POZIOMY = {
    1: { opis: 'bryły wyraźnie różne', puli: ['szescian', 'ostroslup4', 'walec', 'kula', 'stozek', 'graniastoslup6'], obrot: false, proporcje: false },
    2: { opis: 'bryły podobne', puli: ['graniastoslup3', 'ostroslup3', 'graniastoslup4', 'ostroslup4', 'szescian', 'prostopadloscian', 'czworoscian', 'graniastoslupPochyly'], obrot: false, proporcje: false },
    3: { opis: 'obrócone i o nietypowych proporcjach', puli: ['graniastoslup3', 'ostroslup3', 'graniastoslup4', 'ostroslup4', 'szescian', 'prostopadloscian', 'czworoscian', 'graniastoslup6', 'graniastoslupPochyly'], obrot: true, proporcje: true }
  };

  function losuj(rng) { return rng ? rng() : Math.random(); }

  function tasuj(arr, rng) {
    var a = arr.slice(), i, j, t;
    for (i = a.length - 1; i > 0; i--) {
      j = Math.floor(losuj(rng) * (i + 1));
      t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* wagi: {id: liczba pomyłek} — mylone bryły wracają częściej */
  function wybierzWagami(puli, n, wagi, rng) {
    var pool = [], i, w;
    for (i = 0; i < puli.length; i++) {
      w = 1 + 2 * ((wagi && wagi[puli[i]]) || 0);
      for (var j = 0; j < w; j++) pool.push(puli[i]);
    }
    var wybrane = [];
    var proby = 0;
    while (wybrane.length < n && proby < 400) {
      proby++;
      var c = pool[Math.floor(losuj(rng) * pool.length)];
      if (wybrane.indexOf(c) < 0) wybrane.push(c);
    }
    /* uzupełnij, gdyby wagi zapętliły losowanie */
    for (i = 0; i < puli.length && wybrane.length < n; i++) {
      if (wybrane.indexOf(puli[i]) < 0) wybrane.push(puli[i]);
    }
    return wybrane;
  }

  function ulozRunde(poziom, ile, wagi, rng) {
    var P = POZIOMY[poziom], ids = null, i;
    ile = Math.max(4, Math.min(6, ile || 4));
    for (i = 0; i < 60; i++) {
      var kand = wybierzWagami(P.puli, ile, wagi, rng);
      if (jednoznaczna(kand)) { ids = kand; break; }
      if (poziom > 1 && i > 30) { ids = kand; break; }   /* dopuszczamy z dopiskiem */
    }
    if (!ids) ids = P.puli.slice(0, ile);
    var trybNajdokladniejsza = !jednoznaczna(ids);
    var pary = ids.map(function (id) {
      var k = wgId(id), args = k.args.slice();
      if (P.proporcje && !k.obrotowa) {
        args = args.map(function (v, idx) { return idx === args.length - 1 ? v * (0.35 + losuj(rng) * 1.6) : v; });
      }
      return {
        id: id,
        karta: k,
        args: args,
        nazwa: k.najdokladniejsza,
        yaw: P.obrot ? Math.round(-180 + losuj(rng) * 360) : null,
        pitch: P.obrot ? Math.round(8 + losuj(rng) * 34) * (losuj(rng) < 0.25 ? -1 : 1) : null
      };
    });
    return {
      poziom: poziom,
      opis: P.opis,
      pary: pary,
      nazwy: tasuj(pary.map(function (p) { return p.nazwa; }), rng),
      trybNajdokladniejsza: trybNajdokladniejsza,
      polecenie: trybNajdokladniejsza
        ? 'Dopasuj do każdego rysunku NAJDOKŁADNIEJSZĄ nazwę.'
        : 'Dopasuj nazwy do rysunków.'
    };
  }

  /* ---------------- 3. Moduł „Znajdź kąt” ---------------- */

  /* kąt trójki wierzchołków X-Y-Z (wierzchołek kąta w środku) */
  function katTrojki(model, trojka, extra) {
    function p(n) { return (extra && extra[n]) || model.V[n]; }
    return V.angle(V.sub(p(trojka[0]), p(trojka[1])), V.sub(p(trojka[2]), p(trojka[1])));
  }

  /* normalna płaszczyzny przez trzy punkty */
  function normalna(model, trzy, extra) {
    function p(n) { return (extra && extra[n]) || model.V[n]; }
    return V.cross(V.sub(p(trzy[1]), p(trzy[0])), V.sub(p(trzy[2]), p(trzy[0])));
  }

  var fmtKat = {
    stopnie: function (d) { return Math.round(d * 1000) / 1000 + '°'; }
  };

  /* Zadanie: pole `sprawdz` mówi testowi, jak policzyć ten sam kąt drugą drogą. */
  function zad(o) {
    var m = bryla({ typ: o.typ }, o.args);
    o.model = m;
    o.extraPkt = o.extra ? o.extra(m) : null;
    o.stopnie = katTrojki(m, o.kat.at, o.extraPkt);
    return o;
  }

  var ZADANIA = [
    zad({
      id: 'k1', nr: 1, typ: 'szescian', args: [4],
      bryla: 'sześcian ABCDA₁B₁C₁D₁',
      dane: 'Krawędź ma długość a.',
      pytanie: 'Jaki kąt tworzy przekątna sześcianu AC₁ z płaszczyzną podstawy?',
      interakcja: 'B',
      rysPlaszczyzna: ['A', 'B', 'C', 'D'],
      opisKata: 'kąt między przekątną sześcianu AC₁ a płaszczyzną podstawy',
      kat: { at: ['C1', 'A', 'C'], nazwa: '∠C₁AC' },
      klucz: { typ: 'tg', wartosc: Math.SQRT2 / 2, pokaz: 'tg α = √2/2', stopnieOkolo: 35.26 },
      sprawdz: { rodzaj: 'prosta-plaszczyzna', prosta: ['A', 'C1'], plaszczyzna: ['A', 'B', 'C'] },
      kroki: [
        { polecenie: 'Pokaż przekątną sześcianu AC₁.', pick: 'edge', ok: [['A', 'C1']] , szukamy: 'przekątnej sześcianu AC₁' },
        { polecenie: 'Teraz pokaż jej rzut na płaszczyznę podstawy.', pick: 'edge', ok: [['A', 'C']] , szukamy: 'rzutu przekątnej AC₁ na płaszczyznę podstawy, czyli odcinka AC' },
        { polecenie: 'Zaznacz trzy wierzchołki kąta — wierzchołek kąta w środku.', pick: 'vertex', ok3: [['C1', 'A', 'C']] , szukamy: 'trzech wierzchołków kąta, z wierzchołkiem kąta w środku' }
      ],
      trojkat: {
        opis: 'Trójkąt ACC₁ wyjęty z sześcianu (kąt prosty przy C).',
        przy: { etykieta: 'AC', wzor: 'a√2' },
        naprzeciw: { etykieta: 'CC₁', wzor: 'a' },
        przeciwprostokatna: { etykieta: 'AC₁', wzor: 'a√3' },
        funkcja: 'tg', wynik: 'tg α = a / (a√2) = √2/2'
      },
      podpowiedzi: [
        'Rzut przekątnej AC₁ na podstawę to przekątna podstawy AC — kąt szukamy między AC₁ i AC.',
        'Trójkąt ACC₁ ma kąt prosty przy C: przyprostokątne to AC = a√2 i CC₁ = a.'
      ],
      temat: 'kąt przekątnej bryły z podstawą'
    }),
    zad({
      id: 'k2', nr: 2, typ: 'prostopadloscian', args: [6, 8, 10],
      bryla: 'prostopadłościan ABCDA₁B₁C₁D₁',
      dane: 'AB = 6, BC = 8, AA₁ = 10.',
      pytanie: 'Jaki kąt tworzy przekątna AC₁ z płaszczyzną podstawy?',
      interakcja: 'B',
      rysPlaszczyzna: ['A', 'B', 'C', 'D'],
      opisKata: 'kąt między przekątną AC₁ a płaszczyzną podstawy',
      kat: { at: ['C1', 'A', 'C'], nazwa: '∠C₁AC' },
      klucz: { typ: 'stopnie', wartosc: 45, pokaz: '45°' },
      sprawdz: { rodzaj: 'prosta-plaszczyzna', prosta: ['A', 'C1'], plaszczyzna: ['A', 'B', 'C'] },
      kroki: [
        { polecenie: 'Pokaż przekątną AC₁.', pick: 'edge', ok: [['A', 'C1']] , szukamy: 'przekątnej AC₁' },
        { polecenie: 'Pokaż jej rzut na podstawę.', pick: 'edge', ok: [['A', 'C']] , szukamy: 'rzutu AC₁ na podstawę, czyli odcinka AC' },
        { polecenie: 'Zaznacz trzy wierzchołki kąta.', pick: 'vertex', ok3: [['C1', 'A', 'C']] , szukamy: 'trzech wierzchołków kąta, z wierzchołkiem kąta w środku' }
      ],
      trojkat: {
        opis: 'Trójkąt ACC₁, kąt prosty przy C.',
        przy: { etykieta: 'AC', wzor: '√(6² + 8²) = 10' },
        naprzeciw: { etykieta: 'CC₁', wzor: '10' },
        funkcja: 'tg', wynik: 'tg α = 10/10 = 1, więc α = 45°'
      },
      podpowiedzi: [
        'Najpierw policz przekątną podstawy AC z twierdzenia Pitagorasa.',
        'AC = 10 i CC₁ = 10 — trójkąt ACC₁ jest równoramienny i prostokątny.'
      ],
      temat: 'kąt przekątnej bryły z podstawą'
    }),
    zad({
      id: 'k3', nr: 3, typ: 'prostopadloscian', args: [2 * sq(3), 3, 2],
      bryla: 'prostopadłościan ABCDA₁B₁C₁D₁',
      dane: 'AB = 2√3, AA₁ = 2.',
      pytanie: 'Jaki kąt tworzy przekątna ściany AB₁ z krawędzią AB?',
      interakcja: 'B',
      opisKata: 'kąt między przekątną ściany AB₁ a krawędzią podstawy AB',
      kat: { at: ['B1', 'A', 'B'], nazwa: '∠B₁AB' },
      klucz: { typ: 'stopnie', wartosc: 30, pokaz: '30°' },
      sprawdz: { rodzaj: 'trojka', at: ['B1', 'A', 'B'] },
      kroki: [
        { polecenie: 'Pokaż przekątną ściany AB₁.', pick: 'edge', ok: [['A', 'B1']] , szukamy: 'przekątnej ściany AB₁' },
        { polecenie: 'Pokaż krawędź AB.', pick: 'edge', ok: [['A', 'B']] , szukamy: 'krawędzi AB' },
        { polecenie: 'Zaznacz trzy wierzchołki kąta.', pick: 'vertex', ok3: [['B1', 'A', 'B']] , szukamy: 'trzech wierzchołków kąta, z wierzchołkiem kąta w środku' }
      ],
      trojkat: {
        opis: 'Trójkąt ABB₁, kąt prosty przy B.',
        przy: { etykieta: 'AB', wzor: '2√3' },
        naprzeciw: { etykieta: 'BB₁', wzor: '2' },
        funkcja: 'tg', wynik: 'tg α = 2/(2√3) = √3/3, więc α = 30°'
      },
      podpowiedzi: [
        'AB₁ leży w ścianie ABB₁A₁ — to zwykły trójkąt prostokątny, nie trzeba rzutu.',
        'Kąt prosty jest przy B: przyprostokątne to AB = 2√3 i BB₁ = 2.'
      ],
      temat: 'kąt przekątnej ściany z krawędzią'
    }),
    zad({
      id: 'k4', nr: 4, typ: 'graniastoslup4', args: [3, 3 * sq(2)],
      bryla: 'graniastosłup prawidłowy czworokątny ABCDA₁B₁C₁D₁',
      dane: 'a = 3, H = 3√2.',
      pytanie: 'Jaki kąt tworzy przekątna AC₁ ze ścianą boczną BCC₁B₁?',
      interakcja: 'B',
      rysPlaszczyzna: ['B', 'C', 'C1', 'B1'],
      opisKata: 'kąt między przekątną AC₁ a ścianą boczną BCC₁B₁',
      kat: { at: ['A', 'C1', 'B'], nazwa: '∠AC₁B' },
      klucz: { typ: 'stopnie', wartosc: 30, pokaz: '30°' },
      sprawdz: { rodzaj: 'prosta-plaszczyzna', prosta: ['A', 'C1'], plaszczyzna: ['B', 'C', 'C1'] },
      kroki: [
        { polecenie: 'Pokaż przekątną AC₁.', pick: 'edge', ok: [['A', 'C1']] , szukamy: 'przekątnej AC₁' },
        { polecenie: 'Pokaż jej rzut na ścianę BCC₁B₁.', pick: 'edge', ok: [['B', 'C1']] , szukamy: 'rzutu AC₁ na ścianę BCC₁B₁, czyli odcinka BC₁' },
        { polecenie: 'Zaznacz trzy wierzchołki kąta.', pick: 'vertex', ok3: [['A', 'C1', 'B']] , szukamy: 'trzech wierzchołków kąta, z wierzchołkiem kąta w środku' }
      ],
      trojkat: {
        opis: 'Trójkąt ABC₁, kąt prosty przy B (bo AB ⊥ ściana BCC₁B₁).',
        naprzeciw: { etykieta: 'AB', wzor: '3' },
        przeciwprostokatna: { etykieta: 'AC₁', wzor: '√(9+9+18) = 6' },
        funkcja: 'sin', wynik: 'sin α = 3/6 = 1/2, więc α = 30°'
      },
      podpowiedzi: [
        'AB jest prostopadłe do ściany BCC₁B₁, więc rzutem punktu A na tę ścianę jest B.',
        'Rzutem AC₁ na ścianę jest BC₁, a kąt prosty wypada przy B — licz z sinusa.'
      ],
      temat: 'kąt prostej ze ścianą boczną'
    }),
    zad({
      id: 'k5', nr: 5, typ: 'graniastoslup4', args: [2, 2 * sq(2)],
      bryla: 'graniastosłup prawidłowy czworokątny ABCDA₁B₁C₁D₁',
      dane: 'a = 2, H = 2√2.',
      pytanie: 'Jaki kąt tworzy przekątna AC₁ z krawędzią podstawy AB?',
      interakcja: 'B',
      opisKata: 'kąt między przekątną AC₁ a krawędzią podstawy AB',
      kat: { at: ['C1', 'A', 'B'], nazwa: '∠C₁AB' },
      klucz: { typ: 'stopnie', wartosc: 60, pokaz: '60°' },
      sprawdz: { rodzaj: 'trojka', at: ['C1', 'A', 'B'] },
      kroki: [
        { polecenie: 'Pokaż przekątną AC₁.', pick: 'edge', ok: [['A', 'C1']] , szukamy: 'przekątnej AC₁' },
        { polecenie: 'Pokaż krawędź AB.', pick: 'edge', ok: [['A', 'B']] , szukamy: 'krawędzi AB' },
        { polecenie: 'Zaznacz trzy wierzchołki kąta.', pick: 'vertex', ok3: [['C1', 'A', 'B']] , szukamy: 'trzech wierzchołków kąta, z wierzchołkiem kąta w środku' }
      ],
      trojkat: {
        opis: 'Trójkąt ABC₁, kąt prosty przy B (BC₁ ⊥ AB).',
        przy: { etykieta: 'AB', wzor: '2' },
        przeciwprostokatna: { etykieta: 'AC₁', wzor: '4' },
        funkcja: 'cos', wynik: 'cos α = 2/4 = 1/2, więc α = 60°'
      },
      podpowiedzi: [
        'AB ⊥ BC i AB ⊥ BB₁, więc AB ⊥ cała ściana BCC₁B₁ — w trójkącie ABC₁ kąt prosty jest przy B.',
        'AC₁ = √(4+4+8) = 4, a przyległa przyprostokątna AB = 2 — licz z cosinusa.'
      ],
      temat: 'kąt przekątnej bryły z krawędzią'
    }),
    zad({
      id: 'k6', nr: 6, typ: 'szescian', args: [4],
      bryla: 'sześcian ABCDA₁B₁C₁D₁',
      dane: 'Krawędź ma długość a.',
      pytanie: 'Jaki kąt tworzą przekątne ścian AB₁ i AD₁?',
      interakcja: 'B',
      opisKata: 'kąt między przekątnymi ścian AB₁ i AD₁',
      kat: { at: ['B1', 'A', 'D1'], nazwa: '∠B₁AD₁' },
      klucz: { typ: 'stopnie', wartosc: 60, pokaz: '60°' },
      sprawdz: { rodzaj: 'trojka', at: ['B1', 'A', 'D1'] },
      kroki: [
        { polecenie: 'Pokaż przekątną ściany AB₁.', pick: 'edge', ok: [['A', 'B1']] , szukamy: 'przekątnej ściany AB₁' },
        { polecenie: 'Pokaż przekątną ściany AD₁.', pick: 'edge', ok: [['A', 'D1']] , szukamy: 'przekątnej ściany AD₁' },
        { polecenie: 'Zaznacz trzy wierzchołki kąta.', pick: 'vertex', ok3: [['B1', 'A', 'D1']] , szukamy: 'trzech wierzchołków kąta, z wierzchołkiem kąta w środku' }
      ],
      trojkat: {
        opis: 'Trójkąt AB₁D₁ — każdy bok jest przekątną ściany, więc ma długość a√2.',
        funkcja: 'brak', wynik: 'Trójkąt równoboczny, więc każdy kąt ma 60°.'
      },
      podpowiedzi: [
        'Dorysuj trzeci bok B₁D₁ — to też przekątna ściany (górnej).',
        'Wszystkie trzy boki mają a√2: trójkąt jest równoboczny.'
      ],
      temat: 'kąt między przekątnymi ścian'
    }),
    zad({
      id: 'k7', nr: 7, typ: 'szescian', args: [4],
      bryla: 'sześcian ABCDA₁B₁C₁D₁',
      dane: 'Punkt O to środek odcinka BD.',
      pytanie: 'Jaki kąt tworzy płaszczyzna DBC₁ z płaszczyzną podstawy?',
      interakcja: 'B',
      extra: function (m) { return { O: V.mid(m.V.B, m.V.D) }; },
      rysPlaszczyzna: ['A', 'B', 'C', 'D'],
      opisKata: 'kąt między płaszczyzną DBC₁ a płaszczyzną podstawy',
      kat: { at: ['C1', 'O', 'C'], nazwa: '∠C₁OC' },
      klucz: { typ: 'tg', wartosc: Math.SQRT2, pokaz: 'tg α = √2', stopnieOkolo: 54.74 },
      sprawdz: { rodzaj: 'dwuscienny', krawedz: ['B', 'D'], p1: 'C1', p2: 'C' },
      kroki: [
        { polecenie: 'Pokaż krawędź wspólną obu płaszczyzn — przekątną podstawy BD.', pick: 'edge', ok: [['B', 'D']] , szukamy: 'przekątnej podstawy BD — to krawędź wspólna obu płaszczyzn' },
        { polecenie: 'Pokaż odcinek OC₁ — leży w płaszczyźnie DBC₁ i jest prostopadły do BD.', pick: 'edge', ok: [['O', 'C1']] , szukamy: 'odcinka OC₁' },
        { polecenie: 'Zaznacz trzy wierzchołki kąta.', pick: 'vertex', ok3: [['C1', 'O', 'C']] , szukamy: 'trzech wierzchołków kąta, z wierzchołkiem kąta w środku' }
      ],
      trojkat: {
        opis: 'Trójkąt OCC₁, kąt prosty przy C.',
        przy: { etykieta: 'OC', wzor: 'a√2/2' },
        naprzeciw: { etykieta: 'CC₁', wzor: 'a' },
        funkcja: 'tg', wynik: 'tg α = a : (a√2/2) = √2'
      },
      podpowiedzi: [
        'Kąt dwuścienny mierzymy w punkcie, w którym OC i OC₁ są prostopadłe do krawędzi BD.',
        'OC to połowa przekątnej podstawy: OC = a√2/2, a CC₁ = a.'
      ],
      temat: 'kąt dwuścienny'
    })
  ];

  /* ---------------- krok D: „policz” ----------------
   * Dołączane po id, żeby dane zadania zostały czytelne. Test sprawdza, że
   * wskazana funkcja i wartość zgadzają się z kątem policzonym z wektorów.
   */
  var POLICZ = {
    k1: {
      funkcja: 'tg', pytanie: 'Ile wynosi tg α?',
      opcje: ['√2/2', '√2', '√3/3', '1'], ok: 0,
      dlaczego: 'Przyprostokątna AC = a√2 leży PRZY kącie, a CC₁ = a NAPRZECIW niego — to tangens.'
    },
    k2: {
      funkcja: 'tg', pytanie: 'Ile wynosi α?',
      opcje: ['30°', '45°', '60°', '75°'], ok: 1,
      dlaczego: 'AC = 10 leży przy kącie, CC₁ = 10 naprzeciw — tangens wychodzi 1.'
    },
    k3: {
      funkcja: 'tg', pytanie: 'Ile wynosi α?',
      opcje: ['30°', '45°', '60°', '90°'], ok: 0,
      dlaczego: 'AB = 2√3 przy kącie, BB₁ = 2 naprzeciw — tangens, a tg 30° = √3/3.'
    },
    k4: {
      funkcja: 'sin', pytanie: 'Ile wynosi α?',
      opcje: ['30°', '45°', '60°', '90°'], ok: 0,
      dlaczego: 'Znamy AB = 3 (naprzeciw kąta) i przeciwprostokątną AC₁ = 6 — to sinus.'
    },
    k5: {
      funkcja: 'cos', pytanie: 'Ile wynosi α?',
      opcje: ['30°', '45°', '60°', '75°'], ok: 2,
      dlaczego: 'Znamy AB = 2 (przy kącie) i przeciwprostokątną AC₁ = 4 — to cosinus.'
    },
    k7: {
      funkcja: 'tg', pytanie: 'Ile wynosi tg α?',
      opcje: ['√2/2', '1', '√2', '√3'], ok: 2,
      dlaczego: 'OC = a√2/2 przy kącie, CC₁ = a naprzeciw — tangens, czyli a : (a√2/2) = √2.'
    }
  };
  ZADANIA.forEach(function (z) { if (POLICZ[z.id]) z.policz = POLICZ[z.id]; });

  /* ---------------- opis wskazanego odcinka ----------------
   * Potrzebny do informacji zwrotnej: uczeń ma usłyszeć, CO stuknął,
   * a nie tylko „nie to”.
   */
  function opiszOdcinek(model, a, b, extraPkt) {
    var i, baza = model.baseFace || [], gora = model.topFace || [];
    if (extraPkt && (extraPkt[a] || extraPkt[b])) return 'odcinek pomocniczy';
    for (i = 0; i < model.E.length; i++) {
      if (tenSamOdcinek(model.E[i], [a, b])) {
        if (baza.indexOf(a) >= 0 && baza.indexOf(b) >= 0) return 'krawędź podstawy';
        if (gora.indexOf(a) >= 0 && gora.indexOf(b) >= 0) return 'krawędź górnej podstawy';
        if (model.apex && (a === model.apex || b === model.apex)) return 'krawędź boczna';
        return 'krawędź boczna';
      }
    }
    for (i = 0; i < model.F.length; i++) {
      if (model.F[i].indexOf(a) >= 0 && model.F[i].indexOf(b) >= 0) {
        if (i === 0) return 'przekątna podstawy';
        if (model.F[i].length === gora.length && model.F[i].indexOf(gora[0]) >= 0 && gora.indexOf(a) >= 0 && gora.indexOf(b) >= 0) {
          return 'przekątna górnej podstawy';
        }
        return 'przekątna ściany bocznej';
      }
    }
    return 'przekątna bryły';
  }

  /* ---------------- zadanie rozpoznawcze: graniastosłup prosty trójkątny ----------------
   * Ważny szczegół: w graniastosłupie prostym rzutem przekątnej ściany bocznej
   * na płaszczyznę podstawy JEST krawędź podstawy. Dla jednego wariantu dwie
   * nazwy opisują więc ten sam kąt — zadanie przyjmuje obie i tłumaczy dlaczego.
   * Dzięki temu żadne pytanie nie ma dwóch odpowiedzi „jednej poprawnej”.
   */
  var ROZPOZNAJ = (function () {
    var m = S.make('graniastoslup3', 3, 4.6);
    var extraPkt = { M: V.mid(m.V.A1, m.V.B1) };
    var warianty = [
      {
        at: ['C1', 'A', 'B'], hl: [['A', 'C1'], ['A', 'B']], ok: ['krawedz'],
        opis: 'kąt między przekątną ściany bocznej AC₁ a krawędzią podstawy AB',
        wyjasnienie: 'AB jest krawędzią podstawy, ale NIE jest rzutem AC₁ na podstawę — rzutem jest AC. To kąt przekątnej z krawędzią.'
      },
      {
        at: ['C1', 'A', 'C'], hl: [['A', 'C1'], ['A', 'C']], ok: ['podstawa', 'krawedz'],
        opis: 'kąt między przekątną ściany bocznej AC₁ a jej rzutem AC',
        wyjasnienie: 'Tutaj obie nazwy opisują ten sam kąt: AC jest krawędzią podstawy i jednocześnie rzutem AC₁ na podstawę. W graniastosłupie prostym tak jest zawsze — dlatego przyjmuję obie odpowiedzi.'
      },
      {
        at: ['C1', 'A', 'M'], hl: [['A', 'C1'], ['A', 'M']], hlRzut: [['C1', 'M']], ok: ['sasiednia'],
        opis: 'kąt między przekątną ściany bocznej AC₁ a ścianą sąsiednią ABB₁A₁',
        wyjasnienie: 'M to środek krawędzi A₁B₁. Odcinek C₁M jest prostopadły do ściany ABB₁A₁, więc AM jest rzutem AC₁ na tę ścianę.'
      }
    ];
    warianty.forEach(function (w) { w.stopnie = katTrojki(m, w.at, extraPkt); });
    return {
      id: 'rozpoznaj3', typ: 'graniastoslup3', args: [3, 4.6], model: m, extraPkt: extraPkt,
      bryla: 'graniastosłup prosty trójkątny ABCA₁B₁C₁',
      interakcja: 'C',
      pytanie: 'Zaznaczony łuk pokazuje kąt. Czym jest ten kąt?',
      odpowiedzi: [
        { id: 'krawedz', tekst: 'kątem między przekątną ściany bocznej a krawędzią podstawy' },
        { id: 'podstawa', tekst: 'kątem między przekątną ściany bocznej a płaszczyzną podstawy' },
        { id: 'sasiednia', tekst: 'kątem między przekątną ściany bocznej a ścianą sąsiednią' }
      ],
      warianty: warianty,
      temat: 'rozpoznawanie kątów'
    };
  })();

  /* ---------------- warianty generowane (typy 1–6) ---------------- */
  var SZABLONY = [
    { bazaId: 'k1', typ: 'szescian', losuj: function (r) { return [2 + Math.floor(losuj(r) * 7)]; } },
    { bazaId: 'k2', typ: 'prostopadloscian', losuj: function (r) {
        var t = [[3, 4, 5], [6, 8, 5], [5, 12, 6], [8, 15, 10], [3, 4, 10]];
        return t[Math.floor(losuj(r) * t.length)];
      } },
    { bazaId: 'k3', typ: 'prostopadloscian', losuj: function (r) {
        var a = 1 + Math.floor(losuj(r) * 5);
        return [a * sq(3), a + 1, a];
      } },
    { bazaId: 'k4', typ: 'graniastoslup4', losuj: function (r) {
        var a = 1 + Math.floor(losuj(r) * 5);
        return [a, a * sq(2)];
      } },
    { bazaId: 'k5', typ: 'graniastoslup4', losuj: function (r) {
        var a = 1 + Math.floor(losuj(r) * 5);
        return [a, a * sq(2)];
      } },
    { bazaId: 'k6', typ: 'szescian', losuj: function (r) { return [2 + Math.floor(losuj(r) * 7)]; } }
  ];

  /* ---------------- dobór widoku ----------------
   * Obrót w zadaniu nie może skleić dwóch wierzchołków w jeden punkt ani
   * zlepić ramion zaznaczanego kąta — wtedy rysunek jest nieczytelny,
   * a stuknięcie palcem niemożliwe. Dlatego widok się LOSUJE i SPRAWDZA.
   */
  var BOX = { w: 420, h: 360 };

  function parySklejone(model, extraPkt, cam, min) {
    var pr = S.projectModel(model, cam, BOX, extraPkt);
    var names = Object.keys(pr.P), out = [], i, j, a, b, d;
    for (i = 0; i < names.length; i++) {
      for (j = i + 1; j < names.length; j++) {
        a = pr.P[names[i]]; b = pr.P[names[j]];
        d = Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y));
        if (d < (min || 16)) out.push([names[i], names[j]]);
      }
    }
    return out;
  }

  function widokCzytelny(model, extraPkt, at, yaw, pitch) {
    var cam = S.camera(yaw, pitch);
    if (parySklejone(model, extraPkt, cam, 16).length) return false;
    if (at) {
      var pr = S.projectModel(model, cam, BOX, extraPkt), i, j, d;
      var p = [pr.P[at[0]], pr.P[at[1]], pr.P[at[2]]];
      for (i = 0; i < 3; i++) {
        for (j = i + 1; j < 3; j++) {
          d = Math.sqrt(Math.pow(p[i].x - p[j].x, 2) + Math.pow(p[i].y - p[j].y, 2));
          if (d < 20) return false;
        }
      }
    }
    return true;
  }

  function dobryWidok(model, extraPkt, at, rng) {
    var i, yaw, pitch;
    for (i = 0; i < 300; i++) {
      yaw = Math.round(-150 + losuj(rng) * 300);
      if (Math.abs(yaw) < 12) yaw = 22;
      pitch = Math.round(10 + losuj(rng) * 26);
      if (widokCzytelny(model, extraPkt, at, yaw, pitch)) return { yaw: yaw, pitch: pitch };
    }
    return { yaw: model.view.yaw, pitch: model.view.pitch };
  }

  function wariant(bazaId, rng) {
    var baza = null, i;
    for (i = 0; i < ZADANIA.length; i++) if (ZADANIA[i].id === bazaId) baza = ZADANIA[i];
    var szablon = null;
    for (i = 0; i < SZABLONY.length; i++) if (SZABLONY[i].bazaId === bazaId) szablon = SZABLONY[i];
    if (!baza || !szablon) return null;
    var args = szablon.losuj(rng);
    var m = S.make.apply(null, [szablon.typ].concat(args));
    var extraPkt = baza.extra ? baza.extra(m) : null;
    var stopnie = katTrojki(m, baza.kat.at, extraPkt);
    var w = dobryWidok(m, extraPkt, baza.kat.at, rng);
    return {
      id: bazaId + '-w', bazaId: bazaId, typ: szablon.typ, args: args, model: m,
      bryla: baza.bryla, pytanie: baza.pytanie, interakcja: baza.interakcja,
      kat: baza.kat, kroki: baza.kroki, podpowiedzi: baza.podpowiedzi, temat: baza.temat,
      extra: baza.extra, extraPkt: extraPkt,
      sprawdz: baza.sprawdz,
      stopnie: stopnie,
      yaw: w.yaw, pitch: w.pitch,
      dane: opisWymiarow(szablon.typ, args),
      klucz: { typ: 'stopnie-lub-tg', wartosc: stopnie, pokaz: fmtKat.stopnie(stopnie) }
    };
  }

  function opisWymiarow(typ, a) {
    if (typ === 'szescian') return 'Sześcian o krawędzi a = ' + okr(a[0]) + '.';
    if (typ === 'prostopadloscian') return 'AB = ' + okr(a[0]) + ', BC = ' + okr(a[1]) + ', AA₁ = ' + okr(a[2]) + '.';
    return 'a = ' + okr(a[0]) + ', H = ' + okr(a[1]) + '.';
  }
  function okr(x) { return Math.abs(x - Math.round(x)) < 1e-9 ? String(Math.round(x)) : (Math.round(x * 100) / 100 + '').replace('.', ','); }

  /* ---------------- wskazywanie: co można stuknąć i co jest poprawne ----------------
   * Do wskazania udostępniamy KAŻDY odcinek między nazwanymi punktami: krawędzie,
   * przekątne ścian, przekątne bryły i odcinki do punktów dodatkowych (np. O).
   * Nic nie jest „magicznie” niedostępne — uczeń może wskazać też źle.
   */
  function punktyZadania(model, extraPkt) {
    var P = {}, n;
    for (n in model.V) if (model.V.hasOwnProperty(n)) P[n] = model.V[n];
    if (extraPkt) for (n in extraPkt) if (extraPkt.hasOwnProperty(n)) P[n] = extraPkt[n];
    return P;
  }

  function odcinkiDoWskazania(model, extraPkt) {
    var names = Object.keys(punktyZadania(model, extraPkt)), out = [], i, j;
    for (i = 0; i < names.length; i++) {
      for (j = i + 1; j < names.length; j++) out.push([names[i], names[j]]);
    }
    return out;
  }

  function tenSamOdcinek(a, b) {
    return (a[0] === b[0] && a[1] === b[1]) || (a[0] === b[1] && a[1] === b[0]);
  }

  /* czy wskazany odcinek jest jednym z poprawnych (w dowolnej kolejności liter) */
  function sprawdzOdcinek(krok, wskazany) {
    var i;
    for (i = 0; i < krok.ok.length; i++) if (tenSamOdcinek(krok.ok[i], wskazany)) return true;
    return false;
  }

  function tenSamKierunek(u, v) {
    var lu = V.len(u), lv = V.len(v);
    if (lu < 1e-12 || lv < 1e-12) return false;
    return V.dot(u, v) / (lu * lv) > 1 - 1e-9;
  }

  /* Trójka wierzchołków kąta: przyjmujemy A-B-C i C-B-A, a także każde inne
   * wskazanie, które daje DOKŁADNIE ten sam kąt — ten sam wierzchołek i te same
   * kierunki ramion (np. gdy na ramieniu leży inny nazwany punkt). */
  function sprawdzTrojke(zad, trojka) {
    var P = punktyZadania(zad.model, zad.extraPkt), i, wz;
    var ok3 = (zad.kroki[zad.kroki.length - 1].ok3) || [zad.kat.at];
    if (!P[trojka[0]] || !P[trojka[1]] || !P[trojka[2]]) return false;
    for (i = 0; i < ok3.length; i++) {
      wz = ok3[i];
      if (trojka[1] !== wz[1]) continue;
      var u = V.sub(P[trojka[0]], P[trojka[1]]), w = V.sub(P[trojka[2]], P[trojka[1]]);
      var a = V.sub(P[wz[0]], P[wz[1]]), b = V.sub(P[wz[2]], P[wz[1]]);
      if ((tenSamKierunek(u, a) && tenSamKierunek(w, b)) ||
          (tenSamKierunek(u, b) && tenSamKierunek(w, a))) return true;
    }
    return false;
  }

  /* ---------------- 4. Quiz mieszany ----------------
   * Każda odpowiedź liczona wzorem; `wzor` jest tym, co test sprawdza niezależnie.
   */
  function przekatnaProstopadloscianu(a, b, c) { return sq(a * a + b * b + c * c); }

  var QUIZ = [
    {
      id: 'q1', temat: 'przekątna sześcianu',
      tresc: 'Krawędź sześcianu ma długość 5. Jaką długość ma przekątna tego sześcianu?',
      opcje: ['5√2', '5√3', '10', '5√5'],
      ok: 1,
      wartosc: function () { return przekatnaProstopadloscianu(5, 5, 5); },
      sprawdzWartosc: 5 * sq(3),
      wyjasnienie: 'Przekątna sześcianu o krawędzi a to a√3, więc 5√3.'
    },
    {
      id: 'q2', temat: 'przekątna prostopadłościanu',
      tresc: 'Prostopadłościan ma krawędzie 2, 3 i 6. Jaką długość ma jego przekątna?',
      opcje: ['6', '7', '√41', '11'],
      ok: 1,
      wartosc: function () { return przekatnaProstopadloscianu(2, 3, 6); },
      sprawdzWartosc: 7,
      wyjasnienie: '√(2² + 3² + 6²) = √49 = 7. Trzy kwadraty pod jednym pierwiastkiem — nic więcej.'
    },
    {
      id: 'q3', temat: 'wysokość z tangensa',
      tresc: 'Graniastosłup prawidłowy czworokątny ma podstawę o boku √2. Przekątna bryły tworzy z podstawą kąt α, dla którego tg α = 4. Jaka jest wysokość graniastosłupa?',
      opcje: ['4', '8', '4√2', '2'],
      ok: 1,
      wartosc: function () { return 4 * (sq(2) * sq(2)); },
      sprawdzWartosc: 8,
      wyjasnienie: 'Przekątna podstawy to √2·√2 = 2. Z tg α = H / 2 = 4 wychodzi H = 8.'
    },
    {
      id: 'q4', temat: 'kąt przekątnej bryły z podstawą',
      tresc: 'W sześcianie przekątna bryły tworzy z płaszczyzną podstawy kąt α. Ile wynosi tg α?',
      opcje: ['√2', '√3', '√2/2', '1'],
      ok: 2,
      sprawdzWartosc: Math.SQRT2 / 2,
      wyjasnienie: 'tg α = a : (a√2) = 1/√2 = √2/2 — rzutem przekątnej bryły jest przekątna podstawy.'
    },
    {
      id: 'q5', temat: 'rozpoznawanie kątów',
      tresc: 'W sześcianie ABCDA₁B₁C₁D₁ zaznaczono kąt ∠B₁AB. Co to za kąt?',
      opcje: [
        'kąt między przekątną ściany a krawędzią podstawy',
        'kąt między przekątną bryły a podstawą',
        'kąt między dwiema przekątnymi ścian',
        'kąt dwuścienny przy krawędzi AB'
      ],
      ok: 0,
      wyjasnienie: 'AB₁ jest przekątną ściany ABB₁A₁, a AB krawędzią podstawy. W tym sześcianie ten kąt ma 45°.'
    },
    {
      id: 'q6', temat: 'nazwy brył',
      tresc: 'Bryła ma dwie podstawy będące kwadratami, a wszystkie jej krawędzie są równe. Jaka to NAJDOKŁADNIEJSZA nazwa?',
      opcje: ['prostopadłościan', 'graniastosłup prawidłowy czworokątny', 'sześcian', 'ostrosłup prawidłowy czworokątny'],
      ok: 2,
      wyjasnienie: 'Wszystkie trzy pierwsze nazwy są poprawne, ale najdokładniejsza jest „sześcian”: każdy sześcian jest prostopadłościanem, ale nie odwrotnie.'
    },
    {
      id: 'q7', temat: 'przekątna prostopadłościanu',
      tresc: 'Prostopadłościan ma wymiary 3, 4 i 12. Jaką długość ma przekątna bryły?',
      opcje: ['12', '13', '√160', '14'],
      ok: 1,
      wartosc: function () { return przekatnaProstopadloscianu(3, 4, 12); },
      sprawdzWartosc: 13,
      wyjasnienie: '√(9 + 16 + 144) = √169 = 13.'
    },
    {
      id: 'q8', temat: 'kąt przekątnej ściany z krawędzią',
      tresc: 'W graniastosłupie prawidłowym czworokątnym a = 4 i H = 4. Jaki kąt tworzy przekątna ściany bocznej z krawędzią podstawy?',
      opcje: ['30°', '45°', '60°', '90°'],
      ok: 1,
      sprawdzWartosc: 45,
      wyjasnienie: 'Ściana boczna jest kwadratem 4×4, więc tg α = 4/4 = 1 i α = 45°.'
    },
    {
      id: 'q9', temat: 'nazwy brył',
      tresc: 'Ile ścian ma ostrosłup prawidłowy czworokątny?',
      opcje: ['4', '5', '6', '8'],
      ok: 1,
      sprawdzWartosc: 5,
      wyjasnienie: 'Podstawa plus cztery trójkąty boczne — razem 5.'
    },
    {
      id: 'q10', temat: 'kąt dwuścienny',
      tresc: 'W sześcianie ABCDA₁B₁C₁D₁ punkt O jest środkiem BD. Kąt ∠C₁OC to kąt między płaszczyzną DBC₁ i podstawą. Ile wynosi tg tego kąta?',
      opcje: ['√2/2', '1', '√2', '√3'],
      ok: 2,
      sprawdzWartosc: Math.SQRT2,
      wyjasnienie: 'OC = a√2/2 i CC₁ = a, więc tg α = a : (a√2/2) = √2.'
    },
    {
      id: 'q11', temat: 'przekątna ściany',
      tresc: 'Krawędź sześcianu ma 6. Jaką długość ma przekątna jego ściany?',
      opcje: ['6√2', '6√3', '12', '36'],
      ok: 0,
      sprawdzWartosc: 6 * sq(2),
      wyjasnienie: 'Ściana to kwadrat o boku 6, a jego przekątna to 6√2.'
    },
    {
      id: 'q12', temat: 'rozpoznawanie kątów',
      tresc: 'Kąt między prostą a płaszczyzną to kąt między tą prostą i…',
      opcje: [
        'jej rzutem prostokątnym na tę płaszczyznę',
        'dowolną prostą leżącą w tej płaszczyźnie',
        'prostą prostopadłą do tej płaszczyzny',
        'krawędzią bryły najbliższą tej prostej'
      ],
      ok: 0,
      wyjasnienie: 'Zawsze rzut prostokątny — i zawsze jest to kąt najmniejszy z możliwych.'
    },
    {
      id: 'q13', temat: 'kąt między przekątnymi ścian',
      tresc: 'W sześcianie ABCDA₁B₁C₁D₁ jaki kąt tworzą przekątne ścian AB₁ i AD₁?',
      opcje: ['45°', '60°', '90°', '120°'],
      ok: 1,
      sprawdzWartosc: 60,
      wyjasnienie: 'Trójkąt AB₁D₁ ma wszystkie boki równe a√2, więc jest równoboczny.'
    },
    {
      id: 'q14', temat: 'nazwy brył',
      tresc: 'Która bryła nie ma ani jednej krawędzi?',
      opcje: ['walec', 'stożek', 'kula', 'czworościan foremny'],
      ok: 2,
      wyjasnienie: 'Kula nie ma krawędzi ani ścian — tylko powierzchnię i środek.'
    }
  ];

  function ulozQuiz(ile, rng) {
    return tasuj(QUIZ, rng).slice(0, ile || 10);
  }

  /* ---------------- odcinki według rodzaju ----------------
   * Zadania typu A („stuknij przekątną ściany bocznej”) nie mają JEDNEJ
   * poprawnej odpowiedzi — poprawny jest każdy odcinek tego rodzaju.
   * Zbiór liczymy z geometrii, nie wypisujemy ręcznie.
   */
  var PRZYPADEK_N = {
    'krawędź podstawy': 'krawędzią podstawy',
    'krawędź górnej podstawy': 'krawędzią górnej podstawy',
    'krawędź boczna': 'krawędzią boczną',
    'przekątna podstawy': 'przekątną podstawy',
    'przekątna górnej podstawy': 'przekątną górnej podstawy',
    'przekątna ściany bocznej': 'przekątną ściany bocznej',
    'przekątna bryły': 'przekątną bryły'
  };
  function opiszOdcinekN(model, a, b, extraPkt) {
    var o = opiszOdcinek(model, a, b, extraPkt);
    return PRZYPADEK_N[o] || 'odcinkiem pomocniczym';
  }

  function odcinkiTypu(model, typ, extraPkt) {
    return odcinkiDoWskazania(model, extraPkt).filter(function (p) {
      return opiszOdcinek(model, p[0], p[1], extraPkt) === typ;
    });
  }

  /* opis zaznaczonego kąta zbudowany z rodzajów jego ramion */
  function opisKata(model, trojka, extraPkt) {
    return 'kąt między ' + opiszOdcinekN(model, trojka[1], trojka[0], extraPkt) + ' ' +
      etykieta(trojka[1]) + etykieta(trojka[0]) + ' a ' +
      opiszOdcinekN(model, trojka[1], trojka[2], extraPkt) + ' ' +
      etykieta(trojka[1]) + etykieta(trojka[2]);
  }
  function etykieta(n) { return S.label(n); }

  /* ---------------- zadania typu A: podświetl ---------------- */
  var ZADANIA_A = [
    {
      id: 'a1', interakcja: 'A', typ: 'graniastoslup4', args: [3, 5],
      bryla: 'graniastosłup prawidłowy czworokątny ABCDA₁B₁C₁D₁', dane: 'a = 3, H = 5.',
      pytanie: 'Pokaż dowolną przekątną ściany bocznej.',
      szukaneTyp: 'przekątna ściany bocznej', temat: 'rozpoznawanie odcinków w bryle',
      podpowiedzi: [
        'Ściana boczna to prostokąt stojący na krawędzi podstawy. Jej przekątna łączy dolny wierzchołek z górnym, ale nie z tym bezpośrednio nad nim.',
        'Na przykład A i B₁ leżą w tej samej ścianie ABB₁A₁, a odcinek AB₁ nie jest krawędzią — to właśnie przekątna ściany.'
      ]
    },
    {
      id: 'a2', interakcja: 'A', typ: 'graniastoslup4', args: [3, 5],
      bryla: 'graniastosłup prawidłowy czworokątny ABCDA₁B₁C₁D₁', dane: 'a = 3, H = 5.',
      pytanie: 'Pokaż krawędź boczną.',
      szukaneTyp: 'krawędź boczna', temat: 'rozpoznawanie odcinków w bryle',
      podpowiedzi: [
        'Krawędź boczna łączy podstawę z górną podstawą — w graniastosłupie prostym stoi pionowo.',
        'Szukaj odcinka od wierzchołka bez indeksu do tego samego wierzchołka z indeksem, np. A i A₁.'
      ]
    },
    {
      id: 'a3', interakcja: 'A', typ: 'szescian', args: [4],
      bryla: 'sześcian ABCDA₁B₁C₁D₁', dane: 'Krawędź ma długość a.',
      pytanie: 'Pokaż przekątną podstawy.',
      szukaneTyp: 'przekątna podstawy', temat: 'rozpoznawanie odcinków w bryle',
      podpowiedzi: [
        'Przekątna podstawy leży w dolnej ścianie i łączy jej przeciwległe wierzchołki.',
        'W podstawie ABCD są dwie takie przekątne: AC i BD.'
      ]
    },
    {
      id: 'a4', interakcja: 'A', typ: 'szescian', args: [4],
      bryla: 'sześcian ABCDA₁B₁C₁D₁', dane: 'Krawędź ma długość a.',
      pytanie: 'Pokaż przekątną sześcianu, czyli przekątną bryły.',
      szukaneTyp: 'przekątna bryły', temat: 'rozpoznawanie odcinków w bryle',
      podpowiedzi: [
        'Przekątna bryły przechodzi przez jej wnętrze — nie leży w żadnej ścianie.',
        'Łączy wierzchołek z tym najdalszym: np. A i C₁.'
      ]
    },
    {
      id: 'a5', interakcja: 'A', typ: 'ostroslup4', args: [3.4, 4.2],
      bryla: 'ostrosłup prawidłowy czworokątny ABCDS', dane: 'a = 3,4, H = 4,2.',
      pytanie: 'Pokaż krawędź boczną.',
      szukaneTyp: 'krawędź boczna', temat: 'rozpoznawanie odcinków w bryle',
      podpowiedzi: [
        'W ostrosłupie krawędzie boczne schodzą się w wierzchołku S.',
        'Szukaj odcinka od wierzchołka podstawy do S, np. AS.'
      ]
    }
  ];
  ZADANIA_A.forEach(function (z) {
    z.model = S.make.apply(null, [z.typ].concat(z.args));
    z.ok = odcinkiTypu(z.model, z.szukaneTyp);
  });

  /* ---------------- zadania typu C: który rysunek ----------------
   * Dystraktory to PRAWDZIWE kąty w tej samej bryle, wybierane z geometrii:
   * ten sam wierzchołek i to samo pierwsze ramię, inne drugie ramię.
   * Odpada wszystko, co ma tę samą miarę co kąt szukany — inaczej byłyby
   * dwie poprawne odpowiedzi.
   */
  function dystraktory(zad, ile, rng) {
    var P = punktyZadania(zad.model, zad.extraPkt);
    var at = zad.kat.at, nazwy = Object.keys(P), i, j;
    var dobry = katTrojki(zad.model, at, zad.extraPkt);
    var widok = S.camera(
      zad.yaw === undefined || zad.yaw === null ? zad.model.view.yaw : zad.yaw,
      zad.pitch === undefined || zad.pitch === null ? zad.model.view.pitch : zad.pitch
    );
    var pr = S.projectModel(zad.model, widok, { w: 200, h: 180, pad: 26 }, zad.extraPkt);

    function rysowalny(tr) {           /* trzy punkty nie mogą zlewać się w rzucie */
      var p = [pr.P[tr[0]], pr.P[tr[1]], pr.P[tr[2]]], a, b;
      for (a = 0; a < 3; a++) for (b = a + 1; b < 3; b++) {
        if (Math.hypot(p[a].x - p[b].x, p[a].y - p[b].y) < 14) return false;
      }
      return true;
    }
    function dodaj(lista, tr, priorytet) {
      if (tr[0] === tr[1] || tr[1] === tr[2] || tr[0] === tr[2]) return;
      var k = katTrojki(zad.model, tr, zad.extraPkt);
      if (!isFinite(k) || k < 8 || k > 100) return;          /* kąty rozwarte wyglądają dziwnie przy łuku */
      if (Math.abs(k - dobry) < 3) return;                   /* to byłby drugi poprawny rysunek */
      if (!rysowalny(tr)) return;
      lista.push({ at: tr, stopnie: k, priorytet: priorytet, opis: opisKata(zad.model, tr, zad.extraPkt) });
    }

    var kand = [];
    /* 1. najbardziej mylące: wspólne jedno ramię z kątem szukanym */
    for (i = 0; i < nazwy.length; i++) {
      dodaj(kand, [at[0], at[1], nazwy[i]], 0);
      dodaj(kand, [nazwy[i], at[1], at[2]], 0);
    }
    /* 2. dowolny inny kąt przy tym samym wierzchołku */
    for (i = 0; i < nazwy.length; i++) {
      for (j = i + 1; j < nazwy.length; j++) dodaj(kand, [nazwy[i], at[1], nazwy[j]], 1);
    }
    /* 3. gdyby wciąż było mało — ten sam rodzaj kąta przy innym wierzchołku */
    for (i = 0; i < nazwy.length; i++) {
      if (nazwy[i] === at[1]) continue;
      for (j = 0; j < nazwy.length; j++) dodaj(kand, [at[0], nazwy[i], nazwy[j]], 2);
    }

    kand.sort(function (a, b) {
      if (a.priorytet !== b.priorytet) return a.priorytet - b.priorytet;
      return Math.abs(a.stopnie - dobry) - Math.abs(b.stopnie - dobry);
    });

    /* Każdy rysunek musi pokazywać WYRAŹNIE inny kąt — także względem
     * pozostałych dystraktorów, nie tylko względem poprawnego. Inaczej dwa
     * rysunki wyglądałyby tak samo i oba byłyby „prawie dobre”. */
    var wybrane = [], uzyteTrojki = {};
    for (i = 0; i < kand.length && wybrane.length < (ile || 3); i++) {
      var kluczTr = kand[i].at.slice().sort().join('');
      if (uzyteTrojki[kluczTr]) continue;
      var kolizja = false;
      for (j = 0; j < wybrane.length; j++) {
        if (Math.abs(wybrane[j].stopnie - kand[i].stopnie) < 3) { kolizja = true; break; }
      }
      if (kolizja) continue;
      uzyteTrojki[kluczTr] = 1;
      wybrane.push(kand[i]);
    }
    return wybrane;
  }

  function zadanieC(zad, rng) {
    var dobre = { at: zad.kat.at, stopnie: zad.stopnie, opis: zad.opisKata, poprawny: true };
    var rysunki = tasuj([dobre].concat(dystraktory(zad, 3, rng)), rng);
    return {
      id: zad.id + '-C', interakcja: 'C', bazaId: zad.id,
      model: zad.model, extraPkt: zad.extraPkt, typ: zad.typ, args: zad.args,
      bryla: zad.bryla, dane: zad.dane,
      pytanie: 'Na którym rysunku zaznaczono ' + zad.opisKata + '?',
      rysunki: rysunki,
      temat: zad.temat,
      podpowiedzi: zad.podpowiedzi
    };
  }

  /* ---------------- mini-lekcje z animacją ---------------- */
  var LEKCJE = (function () {
    var kostka = S.make('szescian', 4);
    var kostka2 = S.make('szescian', 4);
    var O = V.mid(kostka2.V.B, kostka2.V.D);
    return [
      {
        id: 'l1', tytul: 'Trzy przekątne', model: kostka,
        wstep: 'W sześcianie są trzy różne „przekątne”. Mylą się najczęściej ze sobą.',
        klatki: [
          { tekst: 'Przekątna PODSTAWY leży w dolnej ścianie i łączy jej przeciwległe wierzchołki: AC. W sześcianie o krawędzi a ma długość a√2.',
            highlight: [{ seg: ['A', 'C'], cls: 'hl' }], plane: ['A', 'B', 'C', 'D'] },
          { tekst: 'Przekątna ŚCIANY BOCZNEJ leży w ścianie bocznej: AB₁. Też a√2 — bo każda ściana sześcianu to ten sam kwadrat.',
            highlight: [{ seg: ['A', 'B1'], cls: 'hl' }] },
          { tekst: 'Przekątna BRYŁY przechodzi przez środek sześcianu na wylot: AC₁. Ma a√3 i nie leży w żadnej ścianie.',
            highlight: [{ seg: ['A', 'C1'], cls: 'hl' }] },
          { tekst: 'Razem: AC = a√2 (podstawa), AB₁ = a√2 (ściana), AC₁ = a√3 (bryła). Zapamiętaj, że przekątna bryły jest najdłuższa.',
            highlight: [{ seg: ['A', 'C'], cls: 'rzut' }, { seg: ['A', 'B1'], cls: 'rzut' }, { seg: ['A', 'C1'], cls: 'hl' }] }
        ]
      },
      {
        id: 'l2', tytul: 'Kąt prostej z płaszczyzną', model: kostka,
        wstep: 'Kąt prostej z płaszczyzną to zawsze kąt z jej RZUTEM. Zobacz, skąd się bierze.',
        klatki: [
          { tekst: 'Mamy przekątną AC₁ i płaszczyznę podstawy ABCD.',
            highlight: [{ seg: ['A', 'C1'], cls: 'hl' }], plane: ['A', 'B', 'C', 'D'] },
          { tekst: 'Rzutujemy koniec C₁ prostopadle na podstawę. Pada dokładnie w C, bo CC₁ jest prostopadłe do podstawy.',
            highlight: [{ seg: ['A', 'C1'], cls: 'hl' }, { seg: ['C1', 'C'], cls: 'rzut' }], plane: ['A', 'B', 'C', 'D'] },
          { tekst: 'Rzutem całej prostej AC₁ jest odcinek AC. Kąt między AC₁ a podstawą to kąt między AC₁ a AC.',
            highlight: [{ seg: ['A', 'C1'], cls: 'hl' }, { seg: ['A', 'C'], cls: 'rzut' }], plane: ['A', 'B', 'C', 'D'],
            arc: [{ at: ['C1', 'A', 'C'], cls: 'arc' }] },
          { tekst: 'I to jest NAJMNIEJSZY kąt, jaki AC₁ tworzy z prostymi tej płaszczyzny. Każda inna prosta z podstawy da kąt większy — np. AB.',
            highlight: [{ seg: ['A', 'C1'], cls: 'hl' }, { seg: ['A', 'C'], cls: 'rzut' }, { seg: ['A', 'B'], cls: 'hl2' }],
            arc: [{ at: ['C1', 'A', 'C'], cls: 'arc' }, { at: ['C1', 'A', 'B'], cls: 'arc2', r: 0.45 }] }
        ]
      },
      {
        id: 'l3', tytul: 'Kąt dwuścienny', model: kostka2, extraPkt: { O: O },
        wstep: 'Kąt dwuścienny to kąt między dwiema półpłaszczyznami. Mierzy się go w jednym konkretnym miejscu.',
        klatki: [
          { tekst: 'Płaszczyzna DBC₁ i płaszczyzna podstawy mają wspólną krawędź: przekątną BD.',
            highlight: [{ seg: ['B', 'D'], cls: 'hl' }], plane: ['A', 'B', 'C', 'D'] },
          { tekst: 'Wybieramy punkt O na tej krawędzi — tu środek BD — i w każdej z płaszczyzn prowadzimy z niego odcinek PROSTOPADŁY do BD.',
            highlight: [{ seg: ['B', 'D'], cls: 'hl' }, { seg: ['O', 'C'], cls: 'rzut' }, { seg: ['O', 'C1'], cls: 'rzut' }],
            plane: ['A', 'B', 'C', 'D'] },
          { tekst: 'W podstawie wychodzi OC, w płaszczyźnie DBC₁ wychodzi OC₁. Kąt między nimi — ∠C₁OC — to szukany kąt dwuścienny.',
            highlight: [{ seg: ['O', 'C'], cls: 'rzut' }, { seg: ['O', 'C1'], cls: 'hl' }],
            arc: [{ at: ['C1', 'O', 'C'], cls: 'arc' }], plane: ['A', 'B', 'C', 'D'] },
          { tekst: 'Uwaga na pułapkę: gdyby wziąć odcinki nieprostopadłe do krawędzi, wyszedłby inny kąt. Prostopadłość do krawędzi jest tu najważniejsza.',
            highlight: [{ seg: ['O', 'C'], cls: 'rzut' }, { seg: ['O', 'C1'], cls: 'hl' }, { seg: ['D', 'C1'], cls: 'hl2' }],
            arc: [{ at: ['C1', 'O', 'C'], cls: 'arc' }], plane: ['A', 'B', 'C', 'D'] }
        ]
      }
    ];
  })();

  /* ---------------- eksport ---------------- */
  root.Stereo = root.Stereo || {};
  root.Stereo.Zadania = {
    KATALOG: KATALOG, wgId: wgId, bryla: bryla, nazwaPasuje: nazwaPasuje,
    jednoznaczna: jednoznaczna, POZIOMY: POZIOMY, ulozRunde: ulozRunde, tasuj: tasuj,
    ZADANIA: ZADANIA, ROZPOZNAJ: ROZPOZNAJ, SZABLONY: SZABLONY, wariant: wariant,
    katTrojki: katTrojki, normalna: normalna, QUIZ: QUIZ, ulozQuiz: ulozQuiz,
    punktyZadania: punktyZadania, odcinkiDoWskazania: odcinkiDoWskazania,
    parySklejone: parySklejone, widokCzytelny: widokCzytelny, dobryWidok: dobryWidok,
    sprawdzOdcinek: sprawdzOdcinek, sprawdzTrojke: sprawdzTrojke, tenSamOdcinek: tenSamOdcinek,
    opiszOdcinek: opiszOdcinek, POLICZ: POLICZ,
    tenSamKierunek: tenSamKierunek,
    przekatnaProstopadloscianu: przekatnaProstopadloscianu, okr: okr, fmtKat: fmtKat,
    odcinkiTypu: odcinkiTypu, opiszOdcinekN: opiszOdcinekN, opisKata: opisKata,
    ZADANIA_A: ZADANIA_A, dystraktory: dystraktory, zadanieC: zadanieC, LEKCJE: LEKCJE
  };
})(typeof window !== 'undefined' ? window : global);

if (typeof module !== 'undefined' && module.exports) {
  module.exports = (typeof window !== 'undefined' ? window : global).Stereo.Zadania;
}
