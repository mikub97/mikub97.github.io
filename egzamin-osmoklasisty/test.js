/* test.js — sprawdza generatory zadań i kodowanie wyniku.
 *
 * Ten sam plik działa w dwóch miejscach:
 *   node test.js        — w terminalu
 *   test.html           — w przeglądarce (dodatkowo wyłapuje błędy konsoli)
 *
 * Reguła: test NIE ufa polom `answer` ani `correct` tam, gdzie da się je
 * przeliczyć z treści zadania drugą drogą. Każdy generator losuje 400 razy
 * ze stałym ziarnem, więc wynik jest powtarzalny.
 */
if (typeof window === 'undefined' && typeof require === 'function') {
  require('./zadania.js');
}

(function (root) {
  'use strict';

  var Z = root.E8.Zadania;
  var LOSOWAN = 400;
  var BAD = /undefined|NaN|null|Infinity|\[object/;

  function run() {
    var wyniki = [];
    function t(nazwa, fn) {
      var r;
      try { r = fn(); } catch (e) { wyniki.push({ nazwa: nazwa, ok: false, info: 'wyjątek: ' + e.message }); return; }
      if (r === true || r === undefined) wyniki.push({ nazwa: nazwa, ok: true, info: '' });
      else wyniki.push({ nazwa: nazwa, ok: false, info: String(r) });
    }
    function pokaz(q) { return JSON.stringify(q).slice(0, 240); }

    var ziarno = 12345;
    Z.setRng(function () { ziarno = (ziarno * 1103515245 + 12345) % 2147483648; return ziarno / 2147483648; });

    /* ---------- 1. Każda umiejętność: kształt pytania ---------- */
    t('każdy dział ma co najmniej jedną umiejętność', function () {
      var puste = Z.DZIALY.filter(function (d) { return !Z.skillsOf(d.id).length; });
      return !puste.length || 'puste działy: ' + puste.map(function (d) { return d.id; }).join(', ');
    });

    Z.SKILLS.forEach(function (sk) {
      t(sk.id + ': ' + LOSOWAN + ' losowań, poprawny kształt', function () {
        if (!Z.DZIALY.some(function (d) { return d.id === sk.dzial; })) return 'nieznany dział ' + sk.dzial;
        if (!sk.tip || !sk.name) return 'brak nazwy albo wskazówki';
        var teksty = {}, ile = 0, i, q, typed;
        for (i = 0; i < LOSOWAN; i++) {
          q = sk.gen();
          if (BAD.test(JSON.stringify(q))) return 'podejrzany tekst: ' + pokaz(q);
          if (!q.note) return 'brak wyjaśnienia: ' + pokaz(q);
          var klucz = q.text + (q.statements ? q.statements.map(function (x) { return x.text; }).join() : '');
          if (!teksty[klucz]) { teksty[klucz] = 1; ile++; }
          if (q.type === 'abcd') {
            var rozne = {};
            q.choices.forEach(function (c) { rozne[c] = 1; });
            if (q.choices.length !== 4 || Object.keys(rozne).length !== 4) return 'odpowiedzi nie są 4 różne: ' + pokaz(q);
            if (!(q.correct >= 0 && q.correct < 4)) return 'zły indeks: ' + pokaz(q);
          } else if (q.type === 'pf') {
            if (q.statements.length !== 2 || q.statements.some(function (x) { return typeof x.truth !== 'boolean'; })) return 'zdania P/F: ' + pokaz(q);
          } else if (q.type === 'num') {
            if (!isFinite(q.answer)) return 'odpowiedź nie jest liczbą: ' + pokaz(q);
            /* odpowiedź wpisana tak, jak zrobiłby to uczeń (z przecinkiem), musi przejść */
            typed = String(q.answer).replace('.', ',');
            if (!Z.isCorrectNum(q, typed)) return 'poprawna odpowiedź nie przechodzi: ' + typed;
            if (Z.isCorrectNum(q, String(q.answer + 1))) return 'zła odpowiedź przechodzi: ' + pokaz(q);
          } else return 'nieznany typ ' + q.type;
        }
        var min = sk.id === 'wzor' ? 4 : 5;
        return ile >= min || 'za mało różnych wariantów: ' + ile;
      });
    });

    /* ---------- 2. Przeliczenia drugą drogą ---------- */
    function ev(expr) { return Function('"use strict";return (' + expr + ')')(); }
    var POT = '⁰¹²³⁴⁵⁶⁷⁸⁹';
    function toJs(s) {
      return s.replace(/\u2212/g, '-').replace(/·/g, '*').replace(/:/g, '/').replace(/√(\d+)/g, 'Math.sqrt($1)')
        .replace(/(\d+)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, function (m, b, e) {
          return 'Math.pow(' + b + ',' + e.split('').map(function (c) { return POT.indexOf(c); }).join('') + ')';
        });
    }
    function ulamek(s) { var p = s.replace('\u2212', '-').split('/').map(Number); return p[1] ? p[0] / p[1] : p[0]; }
    function przelicz(id, fn) {
      t(id + ': wynik zgodny z przeliczeniem', function () {
        for (var i = 0; i < 300; i++) {
          var q = Z.byId[id].gen(), r = fn(q);
          if (r !== true) return r + ': ' + pokaz(q);
        }
        return true;
      });
    }

    przelicz('ulamki', function (q) {
      var v = ev(toJs(q.text.replace('Oblicz: ', '')));
      return Math.abs(ulamek(q.choices[q.correct]) - v) < 1e-9 || 'zły wynik';
    });
    przelicz('potegi', function (q) {
      return ev(toJs(q.text.replace('Oblicz: ', ''))) === q.answer || 'zły wynik';
    });
    przelicz('rownanie', function (q) {
      var m = toJs(q.text.replace('Rozwiąż równanie: ', '')).replace(/(\d)\(/g, '$1*(').replace(/(\d)x/g, '$1*x').split('=');
      var x = '(' + q.answer + ')';
      return Math.abs(ev(m[0].replace(/x/g, x)) - ev(m[1].replace(/x/g, x))) < 1e-9 || 'x nie spełnia równania';
    });
    przelicz('pitagoras', function (q) {
      var n = q.text.match(/\d+/g).map(Number);
      if (q.text.indexOf('Przyprostokątne') === 0) return n[0] * n[0] + n[1] * n[1] === q.answer * q.answer || 'zła przeciwprostokątna';
      return n[1] * n[1] + q.answer * q.answer === n[0] * n[0] || 'zła przyprostokątna';
    });
    przelicz('nierownosc-trojkata', function (q) {
      for (var i = 0; i < q.statements.length; i++) {
        var st = q.statements[i], b = st.text.match(/\d+/g).map(Number).sort(function (p, r) { return p - r; });
        if ((b[2] < b[0] + b[1]) !== st.truth) return 'zła ocena zdania „' + st.text + '”';
      }
      return true;
    });
    przelicz('mediana', function (q) {
      var xs = q.text.match(/liczby: ([\d, ]+)\./)[1].split(', ').map(Number).sort(function (p, r) { return p - r; });
      var k = xs.length, med = k % 2 ? xs[(k - 1) / 2] : (xs[k / 2 - 1] + xs[k / 2]) / 2;
      return Number(q.choices[q.correct].replace(',', '.')) === med || 'zła mediana';
    });
    przelicz('srednia', function (q) {
      if (q.text.indexOf('Oblicz') !== 0) return true;
      var ys = q.text.match(/liczb: ([\d, ]+)\./)[1].split(', ').map(Number);
      return ys.reduce(function (p, r) { return p + r; }) / ys.length === q.answer || 'zła średnia';
    });
    przelicz('graniastoslupy', function (q) {
      var KAT = { 'trójkątny': 3, 'czworokątny': 4, 'pięciokątny': 5, 'sześciokątny': 6, 'siedmiokątny': 7, 'ośmiokątny': 8 };
      for (var i = 0; i < q.statements.length; i++) {
        var st = q.statements[i], m = st.text.match(/^(\S+) (\S+) ma (\d+) (\S+)\.$/);
        var n = KAT[m[2]], g = m[1] === 'Graniastosłup', co = m[4];
        var ok = co.indexOf('kraw') === 0 ? (g ? 3 * n : 2 * n) : co.indexOf('wierz') === 0 ? (g ? 2 * n : n + 1) : (g ? n + 2 : n + 1);
        if ((Number(m[3]) === ok) !== st.truth) return 'zła ocena zdania „' + st.text + '”';
      }
      return true;
    });

    /* ---------- 3. Odczyt odpowiedzi ucznia ---------- */
    t('parseNum: przecinek, kropka, ułamek, „x =”, spacje, jednostki, minus', function () {
      var P = [['2,5', 2.5], ['2.5', 2.5], ['5/2', 2.5], ['x = 5', 5], ['x=5', 5], ['10 000', 10000], ['51 cm²', 51], ['\u22123', -3], ['abc', NaN]];
      for (var i = 0; i < P.length; i++) {
        var v = Z.parseNum(P[i][0]), e = P[i][1];
        if (!(e !== e ? v !== v : v === e)) return P[i][0] + ' → ' + v + ', powinno ' + e;
      }
      return true;
    });

    /* ---------- 4. Wynik w adresie ---------- */
    t('wynik: zakoduj → odkoduj daje to samo, także z polskim imieniem', function () {
      var r = { v: 1, n: 'Łucja Żak', d: '2026-12-21', m: 'd18', t: 14, r: [['ulamki', 2], ['potegi', 0], ['mediana', 1]] };
      var back = Z.odkoduj(Z.zakoduj(r));
      return JSON.stringify(back) === JSON.stringify(r) || 'różnica: ' + JSON.stringify(back);
    });
    t('wynik: kod jest bezpieczny w adresie (base64url)', function () {
      var c = Z.zakoduj({ v: 1, n: '???>>>~~~', d: '2026-12-21', m: 'd9', t: 1, r: [['ulamki', 2]] });
      return /^[A-Za-z0-9_-]+$/.test(c) || 'niedozwolone znaki: ' + c;
    });
    t('wynik: link wysłany jeszcze ze Sztafety otwiera się tak samo', function () {
      /* kod w formacie dawnej Sztafety (sztafeta/#w=…), wpisany na sztywno: zmiana kodowania go zepsuje */
      var r = Z.odkoduj('eyJ2IjoxLCJuIjoiT2xhIiwiZCI6IjIwMjYtMTItMjEiLCJtIjoiZDkiLCJ0Ijo1LCJyIjpbWyJ1bGFta2kiLDJdXX0');
      return (r && r.n === 'Ola' && r.m === 'd9' && r.r.length === 1) || 'nie odczytano: ' + JSON.stringify(r);
    });
    t('wynik: śmieci i nieznane umiejętności są odrzucane', function () {
      if (Z.odkoduj('to-nie-jest-kod') !== null) return 'śmieci przeszły';
      var r = Z.odkoduj(Z.zakoduj({ v: 1, n: 'x', d: '', m: 'd9', t: 1, r: [['nie-ma-takiej', 2], ['ulamki', 7]] }));
      return r === null || 'przeszło: ' + JSON.stringify(r);
    });

    Z.setRng(null);
    var bledy = wyniki.filter(function (w) { return !w.ok; });
    return { wyniki: wyniki, ile: wyniki.length, bledy: bledy };
  }

  root.E8.Test = { run: run };
})(typeof window !== 'undefined' ? window : global);

/* ---- uruchomienie w terminalu ---- */
if (typeof module !== 'undefined' && require.main === module) {
  var r = global.E8.Test.run();
  r.wyniki.forEach(function (w) {
    console.log((w.ok ? '  ok   ' : '  BŁĄD ') + w.nazwa + (w.info ? '\n         → ' + w.info : ''));
  });
  console.log('\n' + (r.bledy.length ? 'BŁĄD: ' : 'PASS: ') + (r.ile - r.bledy.length) + '/' + r.ile + ' sprawdzeń przeszło');
  process.exit(r.bledy.length ? 1 : 0);
}
