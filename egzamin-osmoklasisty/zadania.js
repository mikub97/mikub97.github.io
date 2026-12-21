/* zadania.js — bank zadań powtórki przed egzaminem ósmoklasisty (matematyka).
 *
 * Każda umiejętność ma generator, który za każdym razem losuje inne liczby.
 * Dzięki temu „druga szansa” po błędzie i kolejne podejścia nie powtarzają
 * zapamiętanego wyniku.
 *
 * Generator zwraca jedno z trzech pytań, tak jak w arkuszu CKE:
 *   abcd  { type, text, choices[4], correct, note }      wybór odpowiedzi
 *   pf    { type, text, statements[{text, truth}], note } prawda / fałsz
 *   num   { type, text, answer, unit, label, note }      wpisanie liczby
 *
 * Tu jest też kodowanie wyniku do adresu (#w=…), żeby test mógł je sprawdzić.
 * Ten sam plik działa w przeglądarce i w node (test.js).
 */
(function (root) {
  'use strict';

  let R = Math.random;
  function setRng(f) { R = f || Math.random; }

  // --- pomocnicze --------------------------------------------------------
  const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(R() * arr.length)];
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(R() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a; }
  const lcm = (a, b) => a / gcd(a, b) * b;
  const MINUS = '\u2212';

  // Liczba po polsku: przecinek dziesiętny, spacja w tysiącach od 10 000.
  function num(x) {
    const r = Math.round(x * 10000) / 10000;
    let [int, dec] = String(Math.abs(r)).split('.');
    if (int.length > 4) int = int.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
    return (r < 0 ? MINUS : '') + int + (dec ? ',' + dec : '');
  }
  // Kwoty liczymy w groszach, żeby uniknąć błędów zaokrągleń.
  const zl = (gr) => (gr % 100 === 0 ? String(gr / 100) : (gr / 100).toFixed(2).replace('.', ',')) + ' zł';
  function frac(n, d) {
    const g = gcd(n, d); n /= g; d /= g;
    if (d < 0) { n = -n; d = -d; }
    const s = d === 1 ? String(Math.abs(n)) : Math.abs(n) + '/' + d;
    return (n < 0 ? MINUS : '') + s;
  }
  const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  const sup = (n) => String(n).split('').map((c) => SUP[c]).join('');
  // Liczba mnoga: 1 krawędź, 2 krawędzie, 5 krawędzi, 22 krawędzie.
  function pl(n, one, few, many) {
    if (n === 1) return one;
    const d = n % 10, h = n % 100;
    return d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many;
  }
  // a·x + b jako tekst: 3x + 5, −x − 2, x.
  function lin(a, b) {
    let s = a === 0 ? '' : a === 1 ? 'x' : a === -1 ? MINUS + 'x' : (a < 0 ? MINUS + -a : a) + 'x';
    if (b !== 0) s += s ? (b > 0 ? ' + ' + b : ' ' + MINUS + ' ' + -b) : (b < 0 ? MINUS + -b : String(b));
    return s || '0';
  }
  const signed = (k) => (k > 0 ? ' + ' + k : k < 0 ? ' ' + MINUS + ' ' + -k : '');
  const hm = (min) => {
    const h = Math.floor(min / 60) % 24, m = min % 60;
    return h + ':' + String(m).padStart(2, '0');
  };

  // --- konstruktory pytań -----------------------------------------------
  function abcd(text, correct, distractors, note) {
    const seen = new Set([correct]);
    const wrong = [];
    for (const d of distractors) {
      if (d == null || seen.has(d) || wrong.length === 3) continue;
      seen.add(d); wrong.push(d);
    }
    if (wrong.length < 3) throw new Error('za mało dystraktorów: ' + text);
    const choices = shuffle([correct].concat(wrong));
    return { type: 'abcd', text, choices, correct: choices.indexOf(correct), note };
  }
  const PF_INTRO = 'Oceń prawdziwość zdań. Wybierz P, jeśli zdanie jest prawdziwe, albo F, jeśli jest fałszywe.';
  function pf(context, statements, note) {
    return { type: 'pf', text: context ? context + ' ' + PF_INTRO : PF_INTRO, statements, note };
  }
  function numq(text, answer, unit, note, label) {
    return { type: 'num', text, answer, unit: unit || '', label: label || '', note };
  }
  // Dwa różne typy zdań, każde losowo prawdziwe albo fałszywe.
  function twoStatements(types) {
    return shuffle(types).slice(0, 2).map((t) => t(R() < 0.5));
  }

  // --- działy ------------------------------------------------------------
  const DZIALY = [
    { id: 'liczby', name: 'Liczby i działania' },
    { id: 'procenty', name: 'Procenty' },
    { id: 'algebra', name: 'Wyrażenia i równania' },
    { id: 'proporcje', name: 'Proporcje, prędkość, skala' },
    { id: 'geometria', name: 'Trójkąty i kąty' },
    { id: 'czworokaty', name: 'Czworokąty i koło' },
    { id: 'bryly', name: 'Bryły' },
    { id: 'dane', name: 'Dane i prawdopodobieństwo' },
    { id: 'tekstowe', name: 'Zadania tekstowe' },
  ];

  const SKILLS = [];
  const skill = (s) => SKILLS.push(s);

  // ===== Liczby i działania ==============================================
  skill({
    id: 'ulamki', dzial: 'liczby', name: 'Dodawanie i odejmowanie ułamków',
    tip: 'Sprowadź ułamki do wspólnego mianownika, dopiero potem dodawaj liczniki. Na końcu skróć wynik.',
    gen() {
      for (;;) {
        const b = ri(2, 6), d = ri(2, 6), f = ri(2, 6);
        if (b === d && d === f) continue;
        const L = lcm(lcm(b, d), f);
        if (L > 30) continue;
        const a = ri(1, b - 1), c = ri(1, d - 1), e = ri(1, f - 1);
        if (gcd(a, b) !== 1 || gcd(c, d) !== 1 || gcd(e, f) !== 1) continue;
        if (a * d === c * b) continue;   // dwa razy ten sam ułamek
        const A = a * L / b, C = c * L / d, E = e * L / f, N = A + C - E;
        if (N <= 0) continue;
        const correct = frac(N, L);
        const naive = a + c - e > 0 && b + d - f > 0 ? frac(a + c - e, b + d - f) : null;
        const tail = frac(N, L) === N + '/' + L ? '' : ' = ' + correct;
        return abcd(
          'Oblicz: ' + a + '/' + b + ' + ' + c + '/' + d + ' ' + MINUS + ' ' + e + '/' + f,
          correct,
          [frac(A + C + E, L), naive, frac(N + 1, L), frac(N + 2, L), frac(N + L, L)],
          'Wspólny mianownik to ' + L + ': ' + A + '/' + L + ' + ' + C + '/' + L + ' ' + MINUS + ' ' +
            E + '/' + L + ' = ' + N + '/' + L + tail + '.'
        );
      }
    },
  });

  skill({
    id: 'potegi', dzial: 'liczby', name: 'Potęgi i pierwiastki',
    tip: 'Najpierw potęgi i pierwiastki, potem dodawanie i odejmowanie. 2³ to 2 · 2 · 2, a nie 2 · 3.',
    gen() {
      for (;;) {
        const x = pick([2, 3, 4, 5]);
        const p = x === 2 ? ri(3, 5) : x === 3 ? ri(2, 4) : x === 4 ? pick([2, 3]) : 2;
        const y = ri(2, 9), z = ri(3, 12);
        const X = Math.pow(x, p), val = X + y * y - z;
        if (val <= 0) continue;
        return numq(
          'Oblicz: ' + x + sup(p) + ' + ' + y + '² ' + MINUS + ' √' + z * z,
          val, '',
          x + sup(p) + ' = ' + X + ', ' + y + '² = ' + y * y + ', √' + z * z + ' = ' + z +
            '. Razem: ' + X + ' + ' + y * y + ' ' + MINUS + ' ' + z + ' = ' + val + '.'
        );
      }
    },
  });

  skill({
    id: 'potegi-prawa', dzial: 'liczby', name: 'Działania na potęgach, notacja wykładnicza',
    tip: 'Przy mnożeniu potęg o tej samej podstawie wykładniki się dodaje, przy potędze potęgi mnoży. Pierwiastek z sumy to nie suma pierwiastków.',
    gen() {
      const notes = [];
      const types = [
        (t) => {
          let m, n; do { m = ri(2, 6); n = ri(2, 6); } while (m + n === m * n);
          const a = ri(2, 7);
          notes.push('Przy mnożeniu wykładniki się dodaje: ' + a + sup(m) + ' · ' + a + sup(n) + ' = ' + a + sup(m + n) + '.');
          return { text: a + sup(m) + ' · ' + a + sup(n) + ' = ' + a + sup(t ? m + n : m * n), truth: t };
        },
        (t) => {
          let m, n; do { m = ri(2, 5); n = ri(2, 4); } while (m + n === m * n);
          const a = ri(2, 7);
          notes.push('Potęgę potęgi liczymy, mnożąc wykładniki: (' + a + sup(m) + ')' + sup(n) + ' = ' + a + sup(m * n) + '.');
          return { text: '(' + a + sup(m) + ')' + sup(n) + ' = ' + a + sup(t ? m * n : m + n), truth: t };
        },
        (t) => {
          const n = ri(2, 4), m = n + ri(2, 5), a = ri(2, 7);
          notes.push('Przy dzieleniu wykładniki się odejmuje: ' + a + sup(m) + ' : ' + a + sup(n) + ' = ' + a + sup(m - n) + '.');
          return { text: a + sup(m) + ' : ' + a + sup(n) + ' = ' + a + sup(t ? m - n : m + n), truth: t };
        },
        (t) => {
          let p, q; do { p = ri(2, 5); q = ri(2, 5); } while (p === q);
          if (t) {
            notes.push('√(' + p * p + ' · ' + q * q + ') = √' + p * p + ' · √' + q * q + ' = ' + p + ' · ' + q + ' = ' + p * q + '.');
            return { text: '√(' + p * p + ' · ' + q * q + ') = ' + p * q, truth: true };
          }
          const s = p * p + q * q, r = Math.sqrt(s);
          notes.push('√(' + p * p + ' + ' + q * q + ') = √' + s + (Number.isInteger(r) ? ' = ' + r : '') +
            ', a nie ' + (p + q) + ': pierwiastek z sumy to nie suma pierwiastków.');
          return { text: '√(' + p * p + ' + ' + q * q + ') = ' + (p + q), truth: false };
        },
        (t) => {
          const mant = pick([1.2, 2.5, 3.2, 4.8, 6.4, 7.5]), k = ri(3, 6);
          const val = Math.round(mant * Math.pow(10, k));
          notes.push(num(mant) + ' · 10' + sup(k) + ' = ' + num(val) + ' (przecinek przesuwamy o ' + k + ' ' + pl(k, 'miejsce', 'miejsca', 'miejsc') + ' w prawo).');
          return { text: num(mant) + ' · 10' + sup(k) + ' = ' + num(t ? val : val * 10), truth: t };
        },
      ];
      const st = twoStatements(types);
      return pf('', st, notes.join('\n'));
    },
  });

  // ===== Procenty ========================================================
  function multipleOf(p, lo, hi) {
    const step = 100 / gcd(p, 100);
    return step * ri(Math.ceil(lo / step), Math.floor(hi / step));
  }

  skill({
    id: 'procent-liczby', dzial: 'procenty', name: 'Procent danej liczby',
    tip: 'p% liczby to p/100 tej liczby. 25% to ćwierć, 50% to połowa, 10% to jedna dziesiąta.',
    gen() {
      const p = pick([5, 10, 15, 20, 25, 30, 40, 60, 75]);
      const t = ri(0, 2);
      const N = multipleOf(p, t === 0 ? 40 : 80, t === 0 ? 200 : 400);
      const ans = p * N / 100;
      const text = [
        'W szkole jest ' + N + ' uczniów ósmych klas. ' + p + '% z nich dojeżdża do szkoły rowerem. Ilu to uczniów?',
        'Książka ma ' + N + ' stron. Ola przeczytała już ' + p + '% książki. Ile stron przeczytała?',
        'Kurtka kosztowała ' + N + ' zł. Sklep obniżył jej cenę o ' + p + '%. O ile złotych potaniała kurtka?',
      ][t];
      return numq(text, ans, t === 2 ? 'zł' : '',
        p + '% to ' + frac(p, 100) + ', więc liczymy ' + N + ' · ' + frac(p, 100) + ' = ' + num(ans) + '.');
    },
  });

  skill({
    id: 'liczba-z-procentu', dzial: 'procenty', name: 'Liczba z danego procentu',
    tip: 'Jeśli p% to K, policz najpierw 1% (K : p), a potem 100%.',
    gen() {
      const p = pick([10, 20, 25, 40, 50, 75]);
      const X = multipleOf(p, 40, 400), K = p * X / 100;
      const t = R() < 0.5;
      const text = t
        ? 'Ola przeczytała już ' + p + '% książki, czyli ' + K + ' stron. Ile stron ma cała książka?'
        : p + '% uczniów szkoły, czyli ' + K + ' osób, wzięło udział w konkursie. Ilu uczniów jest w szkole?';
      return abcd(text, num(X),
        [num(K * p / 100), num(K * (100 + p) / 100), num(X - K), num(2 * K), num(X + K), num(X * 2)],
        p + '% to ' + K + ', więc 1% to ' + num(K / p) + ', a 100% to ' + num(K / p) + ' · 100 = ' + num(X) + '.');
    },
  });

  skill({
    id: 'podwyzka', dzial: 'procenty', name: 'Podwyżki i obniżki',
    tip: 'Każdą zmianę procentową liczy się od aktualnej ceny. Podwyżka o 10% i obniżka o 10% nie znoszą się.',
    gen() {
      if (R() < 0.5) {
        const C = pick([80, 120, 150, 200, 250, 300, 400, 500]) * 100, p = pick([10, 20]);
        const up = C * (100 + p) / 100, res = up * (100 - p) / 100;
        return abcd(
          'Kurtka kosztowała ' + zl(C) + '. Najpierw podrożała o ' + p + '%, a potem potaniała o ' + p + '%. Ile kosztuje teraz?',
          zl(res),
          [zl(C), zl(C * (10000 + p * p) / 10000), zl(C * (100 - p) / 100), zl(up)],
          'Po podwyżce: ' + zl(C) + ' · ' + num(1 + p / 100) + ' = ' + zl(up) +
            '. Obniżkę liczymy już od nowej ceny: ' + zl(up) + ' · ' + num(1 - p / 100) + ' = ' + zl(res) +
            '. Dlatego cena nie wraca do ' + zl(C) + '.'
        );
      }
      const p = pick([10, 20, 25, 40]);
      const X = multipleOf(p, 40, 400), K = X * (100 - p) / 100;
      return abcd(
        'Po obniżce o ' + p + '% bluza kosztuje ' + zl(K * 100) + '. Ile kosztowała przed obniżką?',
        zl(X * 100),
        [zl(K * (100 + p)), zl((K + p) * 100), zl((X + 10) * 100), zl((X - 10) * 100)],
        'Po obniżce zostaje ' + (100 - p) + '% ceny. ' + (100 - p) + '% to ' + zl(K * 100) + ', więc 1% to ' +
          zl(K * 100 / (100 - p)) + ', a 100% to ' + zl(X * 100) + '. Doliczenie ' + p + '% do nowej ceny daje za mało, bo ' +
          p + '% z mniejszej kwoty to mniej.'
      );
    },
  });

  skill({
    id: 'punkty-procentowe', dzial: 'procenty', name: 'Punkty procentowe',
    tip: 'Różnica dwóch procentów to punkty procentowe. Zmiana w procentach liczy się względem stanu wyjściowego.',
    gen() {
      let a, delta, rel;
      do {
        a = pick([10, 20, 25, 40, 50]); delta = pick([5, 10, 20]); rel = delta / a * 100;
      } while (!Number.isInteger(rel) || a + delta > 90);
      const b = a + delta, t1 = R() < 0.5, t2 = R() < 0.5;
      return pf(
        'W pewnej szkole odsetek uczniów, którzy dojeżdżają rowerem, wzrósł z ' + a + '% do ' + b + '%.',
        [
          { text: 'Odsetek wzrósł o ' + (t1 ? delta : rel) + ' punktów procentowych.', truth: t1 },
          { text: 'Odsetek wzrósł o ' + (t2 ? rel : delta) + '%.', truth: t2 },
        ],
        'Różnica ' + b + '% ' + MINUS + ' ' + a + '% = ' + delta + ' punktów procentowych. W procentach liczymy względem stanu wyjściowego: ' +
          delta + ' : ' + a + ' = ' + num(rel / 100) + ', czyli ' + rel + '%.'
      );
    },
  });

  // ===== Wyrażenia i równania ============================================
  skill({
    id: 'rownanie', dzial: 'algebra', name: 'Równania liniowe',
    tip: 'Wymnóż nawiasy, przenieś niewiadome na jedną stronę, liczby na drugą (zmieniając znak), podziel przez współczynnik.',
    gen() {
      for (;;) {
        const x = ri(1, 9), a = ri(2, 4), b = ri(1, 6), c = a + ri(1, 4), s = R() < 0.5 ? 1 : -1;
        const k = a * s * b - (c - a) * x;
        if (k === 0) continue;
        const left = a + '(x ' + (s > 0 ? '+ ' : MINUS + ' ') + b + ')';
        return numq(
          'Rozwiąż równanie: ' + left + ' = ' + c + 'x' + signed(k),
          x, '',
          'Po wymnożeniu: ' + lin(a, a * s * b) + ' = ' + lin(c, k) + '. Niewiadome na prawo, liczby na lewo: ' +
            num(a * s * b - k) + ' = ' + lin(c - a, 0) + ', więc x = ' + x + '.',
          'x ='
        );
      }
    },
  });

  skill({
    id: 'redukcja', dzial: 'algebra', name: 'Upraszczanie wyrażeń',
    tip: 'Minus przed nawiasem zmienia znaki wszystkich wyrazów w nawiasie. Liczbę przed nawiasem mnożymy przez każdy wyraz.',
    gen() {
      let a, c; do { a = ri(2, 5); c = ri(1, 5); } while (a === c);
      const b = ri(1, 6), d = ri(1, 6);
      const second = (c === 1 ? '' : c) + '(x ' + MINUS + ' ' + d + ')';
      return abcd(
        'Wyrażenie ' + a + '(x + ' + b + ') ' + MINUS + ' ' + second + ' po uproszczeniu jest równe:',
        lin(a - c, a * b + c * d),
        [lin(a - c, a * b - c * d), lin(a + c, a * b + c * d), lin(a - c, a * b + d), lin(a - c, b + c * d), lin(a + c, a * b - c * d)],
        a + '(x + ' + b + ') = ' + lin(a, a * b) + ', a ' + MINUS + second + ' = ' + lin(-c, c * d) +
          ' (minus zmienia znaki). Razem: ' + lin(a - c, a * b + c * d) + '.'
      );
    },
  });

  skill({
    id: 'wzor', dzial: 'algebra', name: 'Przekształcanie wzorów',
    tip: 'Rób z wzorem to samo, co z równaniem: tę samą operację po obu stronach, aż szukana zostanie sama.',
    gen() {
      const t = pick([
        ['Ze wzoru na pole trójkąta P = a · h / 2 wyznacz h.', 'h = 2P / a', ['h = P / (2a)', 'h = 2a / P', 'h = P · a / 2'],
          'Mnożymy obie strony przez 2: 2P = a · h. Dzielimy przez a: h = 2P / a.'],
        ['Ze wzoru v = s / t wyznacz t.', 't = s / v', ['t = v / s', 't = s · v', 't = v ' + MINUS + ' s'],
          'Mnożymy obie strony przez t: v · t = s. Dzielimy przez v: t = s / v.'],
        ['Ze wzoru na obwód prostokąta Obw = 2a + 2b wyznacz b.', 'b = (Obw ' + MINUS + ' 2a) / 2',
          ['b = Obw ' + MINUS + ' 2a', 'b = Obw / 2 ' + MINUS + ' 2a', 'b = (Obw + 2a) / 2'],
          'Odejmujemy 2a: Obw ' + MINUS + ' 2a = 2b. Dzielimy przez 2: b = (Obw ' + MINUS + ' 2a) / 2.'],
        ['Ze wzoru na objętość prostopadłościanu V = a · b · c wyznacz c.', 'c = V / (a · b)',
          ['c = V ' + MINUS + ' a · b', 'c = a · b / V', 'c = V · a · b'],
          'Dzielimy obie strony przez a · b: c = V / (a · b).'],
      ]);
      return abcd(t[0], t[1], t[2], t[3]);
    },
  });

  skill({
    id: 'uklad-rownania', dzial: 'algebra', name: 'Układanie równania z treści',
    tip: 'Oznacz niewiadomą, zapisz każdą wielkość z treści za pomocą x, a potem przetłumacz zdanie „razem…” na równanie.',
    gen() {
      const t = ri(0, 2);
      if (t === 0) {
        const x = ri(8, 14), k = ri(22, 32), S = 2 * x + k;
        return abcd(
          'Ania ma x lat. Jej tata jest o ' + k + ' lat starszy. Razem mają ' + S + ' lat. Które równanie pozwala obliczyć wiek Ani?',
          'x + (x + ' + k + ') = ' + S,
          ['x + ' + k + 'x = ' + S, 'x + ' + k + ' = ' + S, 'x + (x ' + MINUS + ' ' + k + ') = ' + S],
          'Tata ma x + ' + k + ' lat. Razem: x + (x + ' + k + ') = ' + S + '.'
        );
      }
      if (t === 1) {
        const x = ri(4, 12), m = ri(2, 5), S = (m + 1) * x;
        return abcd(
          'W pudełku są kule czerwone i niebieskie, razem ' + S + '. Niebieskich jest ' + m +
            ' razy więcej niż czerwonych. Oznacz przez x liczbę kul czerwonych. Które równanie jest poprawne?',
          'x + ' + m + 'x = ' + S,
          ['x + (x + ' + m + ') = ' + S, m + 'x = ' + S, 'x + x/' + m + ' = ' + S],
          '„' + m + ' razy więcej” to mnożenie: niebieskich jest ' + m + 'x. Razem: x + ' + m + 'x = ' + S + '.'
        );
      }
      const x = ri(30, 80), k = ri(5, 25), S = 2 * x - k;
      return abcd(
        'Kasia ma o ' + k + ' zł mniej niż Tomek. Razem mają ' + S + ' zł. Oznacz przez x kwotę Tomka. Które równanie jest poprawne?',
        'x + (x ' + MINUS + ' ' + k + ') = ' + S,
        ['x + (x + ' + k + ') = ' + S, 'x ' + MINUS + ' ' + k + ' = ' + S, '2x = ' + S + ' ' + MINUS + ' ' + k],
        'Kasia ma x ' + MINUS + ' ' + k + ' zł. Razem: x + (x ' + MINUS + ' ' + k + ') = ' + S + '.'
      );
    },
  });

  // ===== Proporcje, prędkość, skala ======================================
  skill({
    id: 'predkosc', dzial: 'proporcje', name: 'Prędkość, droga, czas',
    tip: 's = v · t, v = s : t, t = s : v. Minuty zamień na godziny: 30 min = 0,5 h, 15 min = 1/4 h.',
    gen() {
      const t = ri(0, 2);
      if (t === 0) {
        const v = pick([40, 50, 60, 80, 90, 100, 120]), h = pick([1.5, 2, 2.5, 3, 3.5, 4]), s = v * h;
        return numq(
          'Samochód przejechał ' + num(s) + ' km ze stałą prędkością ' + v + ' km/h. Ile godzin trwała jazda?',
          h, 'h',
          't = s : v = ' + num(s) + ' : ' + v + ' = ' + num(h) + ' h' + (Number.isInteger(h) ? '.' : ', czyli ' + Math.floor(h) + ' h 30 min.')
        );
      }
      if (t === 1) {
        for (;;) {
          const v = pick([12, 14, 15, 16, 18, 20, 24]), h = pick([1.5, 2, 2.5, 3]), s = v * h;
          if (!Number.isInteger(s)) continue;
          const tt = Number.isInteger(h) ? h + ' h' : Math.floor(h) + ' h 30 min';
          return numq(
            'Rowerzysta przejechał ' + s + ' km w ' + tt + '. Z jaką średnią prędkością jechał?',
            v, 'km/h',
            tt + ' = ' + num(h) + ' h. v = s : t = ' + s + ' : ' + num(h) + ' = ' + v + ' km/h.'
          );
        }
      }
      for (;;) {
        const v = pick([40, 60, 80, 90, 120]), m = pick([15, 20, 30, 40, 45]), s = v * m / 60;
        if (!Number.isInteger(s)) continue;
        return numq(
          'Pociąg jedzie ze stałą prędkością ' + v + ' km/h. Jaką drogę pokona w ' + m + ' minut?',
          s, 'km',
          m + ' min = ' + frac(m, 60) + ' h. s = v · t = ' + v + ' · ' + frac(m, 60) + ' = ' + s + ' km.'
        );
      }
    },
  });

  skill({
    id: 'skala', dzial: 'proporcje', name: 'Skala i plan',
    tip: 'Skala 1 : 50 000 znaczy: 1 cm na mapie to 50 000 cm w terenie, czyli 500 m. 1 km = 100 000 cm.',
    gen() {
      if (R() < 0.6) {
        const S = pick([10000, 20000, 25000, 50000, 100000, 200000]), d = ri(2, 12), km = d * S / 100000;
        return numq(
          'Na mapie w skali 1 : ' + num(S) + ' odległość między dwiema miejscowościami wynosi ' + d + ' cm. Ile to kilometrów w terenie?',
          km, 'km',
          '1 cm na mapie to ' + num(S) + ' cm = ' + num(S / 100) + ' m = ' + num(S / 100000) + ' km. ' +
            d + ' · ' + num(S / 100000) + ' = ' + num(km) + ' km.'
        );
      }
      const S = pick([50000, 100000, 200000, 500000]), cm = ri(2, 15), km = cm * S / 100000;
      return numq(
        'Dwie miejscowości dzieli w terenie ' + num(km) + ' km. Ile centymetrów wynosi ta odległość na mapie w skali 1 : ' + num(S) + '?',
        cm, 'cm',
        '1 cm na mapie to ' + num(S / 100000) + ' km w terenie. ' + num(km) + ' : ' + num(S / 100000) + ' = ' + cm + ' cm.'
      );
    },
  });

  skill({
    id: 'proporcjonalnosc', dzial: 'proporcje', name: 'Proporcjonalność prosta i odwrotna',
    tip: 'Zapytaj, czy przy dwa razy większej jednej wielkości druga rośnie dwa razy (prosta), czy maleje dwa razy (odwrotna).',
    gen() {
      if (R() < 0.5) {
        for (;;) {
          const n1 = ri(2, 6), t1 = pick([6, 8, 9, 10, 12, 15, 18, 20, 24]), n2 = ri(2, 8);
          if (n2 === n1 || (n1 * t1) % n2) continue;
          const ans = n1 * t1 / n2;
          return abcd(
            'Przy ' + n1 + ' pompach basen opróżnia się w ' + t1 + ' h. Ile godzin to potrwa przy ' + n2 +
              ' pompach? Wszystkie pompy pracują jednakowo szybko.',
            num(ans) + ' h',
            [(t1 * n2) % n1 ? null : num(t1 * n2 / n1) + ' h', t1 + n1 - n2 > 0 ? num(t1 + n1 - n2) + ' h' : null,
             num(t1 + n2 - n1) + ' h', num(t1 * 2) + ' h', num(ans + 1) + ' h', num(ans + 2) + ' h'],
            'To proporcjonalność odwrotna: więcej pomp, krócej. Praca to ' + n1 + ' · ' + t1 + ' = ' + n1 * t1 +
              ' „pompogodzin”, więc ' + n1 * t1 + ' : ' + n2 + ' = ' + num(ans) + ' h.'
          );
        }
      }
      const n1 = ri(3, 6), p = pick([150, 250, 320, 280, 450, 180]), n2 = ri(7, 12);
      return abcd(
        'Za ' + n1 + ' ' + pl(n1, 'zeszyt', 'zeszyty', 'zeszytów') + ' zapłacono ' + zl(n1 * p) +
          '. Ile trzeba zapłacić za ' + n2 + ' ' + pl(n2, 'zeszyt', 'zeszyty', 'zeszytów') + ' w tej samej cenie?',
        zl(n2 * p),
        [zl(n1 * p + (n2 - n1) * 100), zl((n2 + 1) * p), zl((n2 - 1) * p), zl(2 * n1 * p), zl(n2 * p + 100), zl(n2 * p - 50)],
        'Jeden zeszyt kosztuje ' + zl(n1 * p) + ' : ' + n1 + ' = ' + zl(p) + '. ' + n2 + ' · ' + zl(p) + ' = ' + zl(n2 * p) + '.'
      );
    },
  });

  skill({
    id: 'jednostki', dzial: 'proporcje', name: 'Zamiana jednostek',
    tip: '1 h = 60 min, więc 0,5 h = 30 min, a 0,2 h = 12 min. 1 m² = 100 cm · 100 cm = 10 000 cm². 1 l = 1 dm³.',
    gen() {
      const notes = [];
      const types = [
        (t) => {
          const [d, ok, bad, n] = pick([
            ['2,5 h', '2 h 30 min', '2 h 50 min', '0,5 h = 30 min'],
            ['0,75 h', '45 min', '75 min', '0,75 · 60 min = 45 min'],
            ['1,2 h', '1 h 12 min', '1 h 20 min', '0,2 h = 0,2 · 60 min = 12 min'],
            ['1,25 h', '1 h 15 min', '1 h 25 min', '0,25 h = 15 min'],
          ]);
          notes.push(d + ' = ' + ok + ', bo ' + n + '.');
          return { text: d + ' = ' + (t ? ok : bad), truth: t };
        },
        (t) => {
          const [l, ok, bad, n] = pick([
            ['1 m²', '10\u00a0000 cm²', '100 cm²', '1 m² to kwadrat 100 cm × 100 cm'],
            ['1 dm²', '100 cm²', '10 cm²', '1 dm² to kwadrat 10 cm × 10 cm'],
            ['1 km²', '1\u00a0000\u00a0000 m²', '1000 m²', '1 km² to kwadrat 1000 m × 1000 m'],
          ]);
          notes.push(l + ' = ' + ok + ', bo ' + n + '.');
          return { text: l + ' = ' + (t ? ok : bad), truth: t };
        },
        (t) => {
          const [l, ok, bad, n] = pick([
            ['1 l', '1 dm³', '100 cm³', '1 l = 1 dm³ = 1000 cm³'],
            ['1 m³', '1000 l', '100 l', '1 m³ = 1000 dm³, a 1 dm³ = 1 l'],
            ['0,5 l', '500 cm³', '50 cm³', '1 l = 1000 cm³'],
          ]);
          notes.push(l + ' = ' + ok + ', bo ' + n + '.');
          return { text: l + ' = ' + (t ? ok : bad), truth: t };
        },
        (t) => {
          const [l, ok, bad] = pick([['36 km/h', '10 m/s', '3,6 m/s'], ['72 km/h', '20 m/s', '7,2 m/s'], ['54 km/h', '15 m/s', '5,4 m/s']]);
          notes.push(l + ' = ' + ok + ': 1 km/h = 1000 m : 3600 s, więc km/h dzielimy przez 3,6.');
          return { text: l + ' = ' + (t ? ok : bad), truth: t };
        },
      ];
      const st = twoStatements(types);
      return pf('', st, notes.join('\n'));
    },
  });

  // ===== Trójkąty i kąty =================================================
  skill({
    id: 'katy', dzial: 'geometria', name: 'Kąty w trójkącie',
    tip: 'Suma kątów w trójkącie to 180°. W trójkącie równoramiennym kąty przy podstawie są równe.',
    gen() {
      const t = ri(0, 2);
      if (t === 0) {
        const a = ri(25, 85), b = ri(25, 165 - a), c = 180 - a - b;
        return numq('W trójkącie dwa kąty mają ' + a + '° i ' + b + '°. Ile stopni ma trzeci kąt?', c, '°',
          'Suma kątów w trójkącie to 180°: 180° ' + MINUS + ' ' + a + '° ' + MINUS + ' ' + b + '° = ' + c + '°.');
      }
      if (t === 1) {
        const b = ri(35, 80), c = 180 - 2 * b;
        return numq('W trójkącie równoramiennym kąt przy podstawie ma ' + b + '°. Ile stopni ma kąt między ramionami?', c, '°',
          'Oba kąty przy podstawie mają po ' + b + '°: 180° ' + MINUS + ' 2 · ' + b + '° = ' + c + '°.');
      }
      const a = 2 * ri(10, 70), b = (180 - a) / 2;
      return numq('W trójkącie równoramiennym kąt między ramionami ma ' + a + '°. Ile stopni ma kąt przy podstawie?', b, '°',
        'Na dwa równe kąty przy podstawie zostaje 180° ' + MINUS + ' ' + a + '° = ' + (180 - a) + '°, czyli po ' + b + '°.');
    },
  });

  const TRIPLES = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 16, 20], [7, 24, 25], [15, 20, 25]];
  skill({
    id: 'pitagoras', dzial: 'geometria', name: 'Twierdzenie Pitagorasa',
    tip: 'a² + b² = c², gdzie c to przeciwprostokątna (naprzeciw kąta prostego, najdłuższa). Szukając przyprostokątnej, odejmuj.',
    gen() {
      const [a, b, c] = pick(TRIPLES);
      if (R() < 0.5) {
        return numq('Przyprostokątne trójkąta prostokątnego mają ' + a + ' cm i ' + b + ' cm. Ile centymetrów ma przeciwprostokątna?',
          c, 'cm', a + '² + ' + b + '² = ' + a * a + ' + ' + b * b + ' = ' + c * c + ', a √' + c * c + ' = ' + c + '.');
      }
      const [x, y] = R() < 0.5 ? [a, b] : [b, a];
      return numq('Przeciwprostokątna trójkąta prostokątnego ma ' + c + ' cm, a jedna z przyprostokątnych ' + x +
        ' cm. Ile centymetrów ma druga przyprostokątna?',
        y, 'cm', c + '² ' + MINUS + ' ' + x + '² = ' + c * c + ' ' + MINUS + ' ' + x * x + ' = ' + y * y + ', a √' + y * y + ' = ' + y + '.');
    },
  });

  skill({
    id: 'pole-zlozone', dzial: 'geometria', name: 'Pole figury złożonej',
    tip: 'Podziel figurę na prostokąty i trójkąty albo policz większą figurę i odejmij to, czego brakuje.',
    gen() {
      const t = ri(0, 2);
      const a = ri(8, 14), b = ri(5, 9);
      if (t === 0) {
        const s = ri(2, Math.min(a, b) - 2);
        return numq('Z prostokąta o wymiarach ' + a + ' cm na ' + b + ' cm wycięto w rogu kwadrat o boku ' + s +
          ' cm. Jakie pole ma pozostała figura?', a * b - s * s, 'cm²',
          a + ' · ' + b + ' ' + MINUS + ' ' + s + ' · ' + s + ' = ' + a * b + ' ' + MINUS + ' ' + s * s + ' = ' + (a * b - s * s) + ' cm².');
      }
      if (t === 1) {
        let p, q; do { p = ri(2, a - 2); q = ri(2, b - 1); } while ((p * q) % 2);
        return numq('Z prostokąta o wymiarach ' + a + ' cm na ' + b + ' cm odcięto w rogu trójkąt prostokątny o przyprostokątnych ' +
          p + ' cm i ' + q + ' cm. Jakie pole ma pozostała figura?', a * b - p * q / 2, 'cm²',
          'Pole trójkąta: ' + p + ' · ' + q + ' : 2 = ' + p * q / 2 + ' cm². ' + a * b + ' ' + MINUS + ' ' + p * q / 2 + ' = ' + (a * b - p * q / 2) + ' cm².');
      }
      let h; do { h = ri(3, 8); } while ((a * h) % 2);
      return numq('Na dłuższym boku prostokąta o wymiarach ' + a + ' cm na ' + b + ' cm zbudowano trójkąt o wysokości ' + h +
        ' cm. Jakie pole ma cała figura?', a * b + a * h / 2, 'cm²',
        'Prostokąt: ' + a + ' · ' + b + ' = ' + a * b + ' cm². Trójkąt: ' + a + ' · ' + h + ' : 2 = ' + a * h / 2 + ' cm². Razem ' + (a * b + a * h / 2) + ' cm².');
    },
  });

  skill({
    id: 'nierownosc-trojkata', dzial: 'geometria', name: 'Warunek istnienia trójkąta',
    tip: 'Trójkąt istnieje tylko wtedy, gdy najdłuższy bok jest krótszy od sumy dwóch pozostałych.',
    gen() {
      const notes = [];
      const one = (t) => {
        const a = ri(2, 9), b = ri(2, 9);
        const c = t ? ri(Math.abs(a - b) + 1, a + b - 1) : a + b + ri(0, 3);
        const s = [a, b, c].sort((x, y) => x - y);
        const ok = s[2] < s[0] + s[1];
        notes.push(s.join(', ') + ': ' + s[2] + (ok ? ' < ' : ' ≥ ') + s[0] + ' + ' + s[1] + ' = ' + (s[0] + s[1]) +
          (ok ? ', więc trójkąt istnieje.' : ', więc trójkąta nie da się zbudować.'));
        return { text: 'Z odcinków o długościach ' + s.join(' cm, ') + ' cm można zbudować trójkąt.', truth: ok };
      };
      return pf('', [one(R() < 0.5), one(R() < 0.5)], notes.join('\n'));
    },
  });

  // ===== Czworokąty i koło ===============================================
  skill({
    id: 'trapez', dzial: 'czworokaty', name: 'Pole trapezu',
    tip: 'P = (a + b) · h / 2: suma podstaw razy wysokość, podzielone przez 2.',
    gen() {
      let a, b, h; do { a = ri(4, 14); b = ri(2, a - 1); h = ri(3, 9); } while (((a + b) * h) % 2);
      const P = (a + b) * h / 2;
      return numq('Podstawy trapezu mają ' + a + ' cm i ' + b + ' cm, a jego wysokość ' + h + ' cm. Oblicz pole trapezu.', P, 'cm²',
        'P = (' + a + ' + ' + b + ') · ' + h + ' : 2 = ' + (a + b) + ' · ' + h + ' : 2 = ' + P + ' cm².');
    },
  });

  const pi = (k, unit) => (k === 1 ? '' : num(k)) + 'π ' + unit;
  skill({
    id: 'kolo', dzial: 'czworokaty', name: 'Pole koła i długość okręgu',
    tip: 'Pole koła: πr². Długość okręgu: 2πr. Jeśli masz średnicę, najpierw podziel ją przez 2.',
    gen() {
      const t = ri(0, 2);
      if (t === 0) {
        const r = ri(2, 9);
        return abcd('Promień koła ma ' + r + ' cm. Jakie jest pole tego koła?', pi(r * r, 'cm²'),
          [pi(2 * r, 'cm²'), pi(r, 'cm²'), pi(4 * r * r, 'cm²'), pi(r * r + 1, 'cm²')],
          'P = πr² = π · ' + r + '² = ' + pi(r * r, 'cm²') + '.');
      }
      if (t === 1) {
        const d = 2 * ri(2, 8), r = d / 2;
        return abcd('Średnica koła ma ' + d + ' cm. Jakie jest pole tego koła?', pi(r * r, 'cm²'),
          [pi(d * d, 'cm²'), pi(d, 'cm²'), pi(r, 'cm²'), pi(2 * d, 'cm²')],
          'Promień to połowa średnicy: r = ' + r + ' cm. P = π · ' + r + '² = ' + pi(r * r, 'cm²') + '.');
      }
      const r = ri(2, 9);
      return abcd('Promień okręgu ma ' + r + ' cm. Jaka jest długość tego okręgu?', pi(2 * r, 'cm'),
        [pi(r * r, 'cm'), pi(r, 'cm'), pi(4 * r, 'cm'), pi(2 * r + 2, 'cm')],
        'L = 2πr = 2 · π · ' + r + ' = ' + pi(2 * r, 'cm') + '.');
    },
  });

  skill({
    id: 'czworokaty-pola', dzial: 'czworokaty', name: 'Pola rombu, równoległoboku i kwadratu',
    tip: 'Romb: iloczyn przekątnych przez 2. Równoległobok: bok razy wysokość opuszczona na ten bok. Kwadrat z obwodu: najpierw bok.',
    gen() {
      const t = ri(0, 2);
      if (t === 0) {
        let e, f; do { e = ri(4, 16); f = ri(3, 12); } while ((e * f) % 2);
        return numq('Przekątne rombu mają ' + e + ' cm i ' + f + ' cm. Oblicz pole rombu.', e * f / 2, 'cm²',
          'P = e · f / 2 = ' + e + ' · ' + f + ' : 2 = ' + e * f / 2 + ' cm².');
      }
      if (t === 1) {
        const a = ri(5, 14), h = ri(3, 9);
        return numq('Bok równoległoboku ma ' + a + ' cm, a wysokość opuszczona na ten bok ma ' + h + ' cm. Oblicz pole równoległoboku.',
          a * h, 'cm²', 'P = a · h = ' + a + ' · ' + h + ' = ' + a * h + ' cm².');
      }
      const a = ri(3, 12);
      return numq('Obwód kwadratu wynosi ' + 4 * a + ' cm. Jakie jest pole tego kwadratu?', a * a, 'cm²',
        'Bok: ' + 4 * a + ' : 4 = ' + a + ' cm. Pole: ' + a + ' · ' + a + ' = ' + a * a + ' cm².');
    },
  });

  // ===== Bryły ===========================================================
  skill({
    id: 'prostopadloscian', dzial: 'bryly', name: 'Objętość prostopadłościanu',
    tip: 'V = a · b · c. 1 litr = 1 dm³ = 1000 cm³.',
    gen() {
      if (R() < 0.5) {
        const a = ri(2, 10), b = ri(2, 10), c = ri(2, 10);
        return numq('Prostopadłościan ma krawędzie długości ' + a + ' cm, ' + b + ' cm i ' + c + ' cm. Oblicz jego objętość.',
          a * b * c, 'cm³', 'V = ' + a + ' · ' + b + ' · ' + c + ' = ' + a * b * c + ' cm³.');
      }
      const a = pick([40, 50, 60, 80]), b = pick([20, 30, 40]), c = pick([30, 40, 50]), V = a * b * c;
      return numq('Akwarium ma kształt prostopadłościanu o wymiarach ' + a + ' cm × ' + b + ' cm × ' + c +
        ' cm. Ile litrów wody mieści akwarium wypełnione po brzegi?', V / 1000, 'l',
        'V = ' + a + ' · ' + b + ' · ' + c + ' = ' + num(V) + ' cm³. 1 l = 1000 cm³, więc ' + num(V) + ' : 1000 = ' + num(V / 1000) + ' l.');
    },
  });

  skill({
    id: 'szescian', dzial: 'bryly', name: 'Sześcian: krawędzie, pole, objętość',
    tip: 'Sześcian ma 12 równych krawędzi i 6 ścian-kwadratów. Pole powierzchni to 6a², objętość a³.',
    gen() {
      const a = ri(2, 9), t = ri(0, 2);
      if (t === 0) {
        return numq('Suma długości wszystkich krawędzi sześcianu wynosi ' + 12 * a + ' cm. Oblicz pole powierzchni tego sześcianu.',
          6 * a * a, 'cm²', 'Krawędź: ' + 12 * a + ' : 12 = ' + a + ' cm. Pole: 6 · ' + a + '² = 6 · ' + a * a + ' = ' + 6 * a * a + ' cm².');
      }
      if (t === 1) {
        return numq('Pole powierzchni sześcianu wynosi ' + 6 * a * a + ' cm². Oblicz objętość tego sześcianu.',
          a * a * a, 'cm³', 'Jedna ściana: ' + 6 * a * a + ' : 6 = ' + a * a + ' cm², więc krawędź ma ' + a + ' cm. V = ' + a + '³ = ' + a * a * a + ' cm³.');
      }
      return numq('Objętość sześcianu wynosi ' + a * a * a + ' cm³. Jaka jest suma długości wszystkich jego krawędzi?',
        12 * a, 'cm', a + '³ = ' + a * a * a + ', więc krawędź ma ' + a + ' cm. Krawędzi jest 12: 12 · ' + a + ' = ' + 12 * a + ' cm.');
    },
  });

  const KATNY = { 3: 'trójkątny', 4: 'czworokątny', 5: 'pięciokątny', 6: 'sześciokątny', 7: 'siedmiokątny', 8: 'ośmiokątny' };
  const BRYLA = {
    graniastoslup: { name: 'Graniastosłup', k: (n) => 3 * n, w: (n) => 2 * n, s: (n) => n + 2,
      rule: 'Graniastosłup n-kątny ma 3n krawędzi, 2n wierzchołków i n + 2 ściany.' },
    ostroslup: { name: 'Ostrosłup', k: (n) => 2 * n, w: (n) => n + 1, s: (n) => n + 1,
      rule: 'Ostrosłup n-kątny ma 2n krawędzi, n + 1 wierzchołków i n + 1 ścian.' },
  };
  const CECHA = {
    k: ['krawędź', 'krawędzie', 'krawędzi'],
    w: ['wierzchołek', 'wierzchołki', 'wierzchołków'],
    s: ['ścianę', 'ściany', 'ścian'],
  };
  skill({
    id: 'graniastoslupy', dzial: 'bryly', name: 'Graniastosłupy i ostrosłupy',
    tip: 'Graniastosłup n-kątny: 3n krawędzi, 2n wierzchołków, n + 2 ściany. Ostrosłup n-kątny: 2n krawędzi, n + 1 wierzchołków i ścian.',
    gen() {
      const notes = new Set();
      const used = new Set();
      const one = (t) => {
        let typ, c, key;
        do { typ = pick(['graniastoslup', 'ostroslup']); c = pick(['k', 'w', 's']); key = typ + c; } while (used.has(key));
        used.add(key);
        const n = ri(3, 8), B = BRYLA[typ], other = BRYLA[typ === 'graniastoslup' ? 'ostroslup' : 'graniastoslup'];
        const ok = B[c](n);
        let val = ok;
        if (!t) { val = other[c](n); if (val === ok) val = ok + 2; }
        notes.add(B.rule);
        return { text: B.name + ' ' + KATNY[n] + ' ma ' + val + ' ' + pl(val, ...CECHA[c]) + '.', truth: val === ok };
      };
      const st = [one(R() < 0.5), one(R() < 0.5)];
      return pf('', st, Array.from(notes).join('\n'));
    },
  });

  // ===== Dane i prawdopodobieństwo =======================================
  skill({
    id: 'srednia', dzial: 'dane', name: 'Średnia arytmetyczna',
    tip: 'Średnia = suma wszystkich wartości : ich liczba. Jeśli znasz średnią, sumę odzyskasz, mnożąc średnią przez liczbę wartości.',
    gen() {
      if (R() < 0.5) {
        for (;;) {
          const xs = [ri(1, 10), ri(1, 10), ri(1, 10), ri(1, 10), ri(1, 10)];
          const s = xs.reduce((a, b) => a + b, 0);
          if (s % 5) continue;
          return numq('Oblicz średnią arytmetyczną liczb: ' + xs.join(', ') + '.', s / 5, '',
            'Suma: ' + xs.join(' + ') + ' = ' + s + '. Liczb jest 5: ' + s + ' : 5 = ' + s / 5 + '.');
        }
      }
      const opts = [];
      for (const m of [3, 3.5, 4, 4.5]) for (const d of [0.2, 0.4, 0.6]) {
        const x = Math.round((5 * (m + d) - 4 * m) * 100) / 100;
        if (Number.isInteger(x) && x >= 2 && x <= 6) opts.push([m, m + d, x]);
      }
      const [m, m2, x] = pick(opts);
      return numq('Średnia ocen Kuby z czterech sprawdzianów wynosi ' + num(m) + '. Jaką ocenę musi dostać z piątego sprawdzianu, żeby średnia wyniosła ' +
        num(m2) + '?', x, '',
        'Suma czterech ocen: 4 · ' + num(m) + ' = ' + num(4 * m) + '. Suma pięciu ma wynosić 5 · ' + num(m2) + ' = ' + num(5 * m2) +
          '. Brakuje ' + num(5 * m2) + ' ' + MINUS + ' ' + num(4 * m) + ' = ' + x + '.');
    },
  });

  skill({
    id: 'mediana', dzial: 'dane', name: 'Mediana',
    tip: 'Najpierw uporządkuj liczby od najmniejszej. Mediana to środkowa liczba, a przy parzystej liczbie danych średnia dwóch środkowych.',
    gen() {
      for (;;) {
        const n = pick([5, 6, 7]);
        const xs = Array.from({ length: n }, () => ri(1, 20));
        const s = xs.slice().sort((a, b) => a - b);
        const med = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
        const unsortedMid = n % 2 ? xs[(n - 1) / 2] : (xs[n / 2 - 1] + xs[n / 2]) / 2;
        if (unsortedMid === med) continue;
        const mean = xs.reduce((a, b) => a + b, 0) / n;
        const d = [num(unsortedMid)];
        if (n % 2 === 0) d.push(num(s[n / 2 - 1]), num(s[n / 2]));
        if (Number.isInteger(mean * 2)) d.push(num(mean));
        d.push(num(med + 1), num(med - 1), num(med + 2));
        const how = n % 2
          ? 'Liczb jest ' + n + ', więc mediana to środkowa liczba: ' + num(med) + '.'
          : 'Liczb jest ' + n + ', więc mediana to średnia dwóch środkowych: (' + s[n / 2 - 1] + ' + ' + s[n / 2] + ') : 2 = ' + num(med) + '.';
        return abcd('Dane są liczby: ' + xs.join(', ') + '. Mediana tych liczb jest równa:', num(med), d,
          'Porządkujemy: ' + s.join(', ') + '. ' + how);
      }
    },
  });

  const KOSTKA = [
    ['parzystej liczby oczek', [2, 4, 6]],
    ['liczby oczek większej niż 4', [5, 6]],
    ['liczby oczek podzielnej przez 3', [3, 6]],
    ['liczby oczek, która jest liczbą pierwszą', [2, 3, 5]],
    ['szóstki', [6]],
    ['liczby oczek mniejszej niż 5', [1, 2, 3, 4]],
  ];
  skill({
    id: 'prawdopodobienstwo', dzial: 'dane', name: 'Prawdopodobieństwo',
    tip: 'Prawdopodobieństwo = liczba wyników sprzyjających : liczba wszystkich wyników.',
    gen() {
      if (R() < 0.5) {
        const r = ri(1, 8), b = ri(1, 8), g = ri(1, 8), all = r + b + g;
        const [name, k] = pick([['czerwona', r], ['niebieska', b], ['zielona', g]]);
        return abcd('W pudełku są kule: czerwone (' + r + '), niebieskie (' + b + ') i zielone (' + g +
          '). Losujemy jedną kulę. Jakie jest prawdopodobieństwo, że będzie ' + name + '?',
          frac(k, all), [all - k > 0 ? frac(k, all - k) : null, frac(all - k, all), '1/3', frac(1, all), frac(k + 1, all), frac(k, all + 1), '1/2', frac(k, 2 * all)],
          'Wszystkich kul jest ' + r + ' + ' + b + ' + ' + g + ' = ' + all + ', sprzyjających ' + k + '. P = ' + k + '/' + all +
            (frac(k, all) === k + '/' + all ? '.' : ' = ' + frac(k, all) + '.'));
      }
      const [ev, fav] = pick(KOSTKA), k = fav.length;
      return abcd('Rzucamy raz sześcienną kostką do gry. Jakie jest prawdopodobieństwo wyrzucenia ' + ev + '?',
        frac(k, 6), [frac(6 - k, 6), '1/6', frac(k, 5), '1/2', '1/3', '2/3', '5/6'],
        'Sprzyjające wyniki: ' + fav.join(', ') + '. To ' + k + ' z 6 możliwych: ' + k + '/6' +
          (frac(k, 6) === k + '/6' ? '.' : ' = ' + frac(k, 6) + '.'));
    },
  });

  // ===== Zadania tekstowe ================================================
  skill({
    id: 'zakupy', dzial: 'tekstowe', name: 'Zakupy i reszta',
    tip: 'Zapisz, co wiesz: cena razy liczba sztuk, a potem odejmij od całej kwoty. Kwoty licz w złotych i groszach.',
    gen() {
      const n = ri(2, 5), p = pick([120, 180, 230, 250, 340, 450]), e = ri(31, 99) * 10;
      const S = n * p + e;
      return numq('Ola kupiła ' + n + ' ' + pl(n, 'zeszyt', 'zeszyty', 'zeszytów') + ' po ' + zl(p) + ' i długopis. Zapłaciła ' + zl(S) +
        '. Ile kosztował długopis?', e / 100, 'zł',
        n + ' · ' + zl(p) + ' = ' + zl(n * p) + '. ' + zl(S) + ' ' + MINUS + ' ' + zl(n * p) + ' = ' + zl(e) + '.');
    },
  });

  skill({
    id: 'bilety', dzial: 'tekstowe', name: 'Ile najwięcej? Interpretacja reszty',
    tip: 'Podziel i zastanów się, co znaczy reszta: sztuk kupuje się całe, więc wynik zaokrąglasz w dół (a miejsc w autobusie potrzeba w górę).',
    gen() {
      for (;;) {
        const p = pick([240, 280, 340, 380, 460, 520, 360]), M = pick([20, 30, 50]) * 100;
        if (M % p === 0) continue;
        const k = Math.floor(M / p);
        return numq('Bilet kosztuje ' + zl(p) + '. Ile najwięcej biletów można kupić za ' + zl(M) + '?', k, '',
          zl(M) + ' : ' + zl(p) + ' ≈ ' + num(Math.floor(M / p * 100) / 100) + '. Bilety są całe, więc ' + k + '. Za ' + (k + 1) +
            ' trzeba by zapłacić ' + zl((k + 1) * p) + ', czyli za dużo.');
      }
    },
  });

  skill({
    id: 'zegar', dzial: 'tekstowe', name: 'Obliczenia zegarowe',
    tip: 'Zamień minuty na godziny i minuty (135 min = 2 h 15 min, nie 1 h 35 min) i dodawaj osobno godziny i minuty.',
    gen() {
      const start = ri(8, 19) * 60 + pick([15, 30, 40, 45, 50]);
      const d = pick([75, 95, 105, 110, 125, 135, 150, 145]);
      const end = start + d, h = Math.floor(d / 60), m = d % 60;
      const wrongHM = d >= 100 ? start + Math.floor(d / 100) * 60 + (d % 100) : null;
      return abcd('Film zaczął się o ' + hm(start) + ' i trwał ' + d + ' minut. O której godzinie się skończył?', hm(end),
        [wrongHM != null ? hm(wrongHM) : null, hm(end - 60), hm(end + 60), hm(end - 10), hm(end + 20)],
        d + ' min = ' + h + ' h ' + m + ' min. ' + hm(start) + ' + ' + h + ' h = ' + hm(start + h * 60) + ', + ' + m + ' min = ' + hm(end) + '.');
    },
  });

  // --- sprawdzanie odpowiedzi -------------------------------------------
  // Przyjmuje „2,5”, „2.5”, „5/2”, „x = 5”, „10 000”, „51 cm²”.
  function parseNum(s) {
    s = String(s).trim().replace(/[\u2212\u2013]/g, '-').replace(/\s+/g, '').replace(/^[a-zA-Z]+=/, '');
    const m = s.match(/^(-?\d+(?:[.,]\d+)?)(?:\/(\d+(?:[.,]\d+)?))?/);
    if (!m) return NaN;
    let v = parseFloat(m[1].replace(',', '.'));
    if (m[2]) v /= parseFloat(m[2].replace(',', '.'));
    return v;
  }
  const isCorrectNum = (q, input) => Math.abs(parseNum(input) - q.answer) < 1e-6;

  const byId = {};
  SKILLS.forEach((s) => { byId[s.id] = s; });

  // --- wynik w adresie ---------------------------------------------------
  // { v:1, n: imię, d: 'RRRR-MM-DD', m: 'd9' | 'd18' | 't:<dział>', t: minuty,
  //   r: [[id umiejętności, 2|1|0], …] } → JSON → UTF-8 → base64url.
  // Format się nie zmienia: linki wysłane jeszcze ze Sztafety działają dalej.
  function zakoduj(r) {
    const bytes = new TextEncoder().encode(JSON.stringify(r));
    let bin = '';
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function odkoduj(code) {
    try {
      const bin = atob(String(code).replace(/-/g, '+').replace(/_/g, '/'));
      const r = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
      if (!r || r.v !== 1 || !Array.isArray(r.r)) return null;
      r.r = r.r.filter((x) => Array.isArray(x) && byId[x[0]] && [0, 1, 2].indexOf(x[1]) >= 0);
      r.n = typeof r.n === 'string' ? r.n.slice(0, 30) : '';
      return r.r.length ? r : null;
    } catch (e) { return null; }
  }

  root.E8 = root.E8 || {};
  root.E8.Zadania = {
    DZIALY, SKILLS, byId, setRng, parseNum, isCorrectNum, num, shuffle, zakoduj, odkoduj,
    skillsOf: (dzial) => SKILLS.filter((s) => s.dzial === dzial),
  };
})(typeof window !== 'undefined' ? window : globalThis);

if (typeof module !== 'undefined' && module.exports) {
  module.exports = (typeof window !== 'undefined' ? window : globalThis).E8.Zadania;
}
