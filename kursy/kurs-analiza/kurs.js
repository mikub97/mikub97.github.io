/* Kurs „Analiza danych w Pythonie": spis lekcji i czytnik notebooków.
 *
 * Jedynym źródłem listy lekcji jest lekcje.json (tak jak posts.json w blogu).
 * Notebooki czytamy prosto z plików .ipynb i renderujemy tutaj. Nie ma kroku
 * budowania ani kopii w HTML, więc wykresy nie leżą w repozytorium dwa razy.
 *
 * W notebookach są tylko cztery rodzaje wyjść: stream, text/plain, text/html
 * (tabele pandas) i image/png. Obsługujemy też error na wypadek przyszłych lekcji.
 *
 * Ścieżki są względne, bo wszystkie strony kursu leżą w /kursy/kurs-analiza/.
 */
(function (global) {
  'use strict';

  var REPO = 'mikub97/mikub97.github.io';
  var COLAB = 'https://colab.research.google.com/github/' + REPO + '/blob/main/kursy/kurs-analiza/';

  function lekcje() {
    return fetch('lekcje.json')
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }

  function plik(lekcja, rozw) { return lekcja.plik + (rozw ? '_rozwiazania' : '') + '.ipynb'; }
  function colab(lekcja, rozw) { return COLAB + plik(lekcja, rozw); }
  function nr2(n) { return (n < 10 ? '0' : '') + n; }

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function tekst(src) { return Array.isArray(src) ? src.join('') : (src || ''); }

  /* Kody kolorów terminala z tracebacków. */
  function bezAnsi(s) { return s.replace(/\x1b\[[0-9;]*m/g, ''); }

  function zadania(n) {
    if (n === 1) return '1 zadanie';
    var d = n % 10, s = n % 100;
    return n + (d >= 2 && d <= 4 && (s < 12 || s > 14) ? ' zadania' : ' zadań');
  }

  /* --- spis lekcji (index.html) ------------------------------------------ */

  function btn(href, label, extra) {
    return '<a class="btn sm' + (extra && extra.cls ? ' ' + extra.cls : '') + '" href="' + href + '"' +
      (extra && extra.download ? ' download' : '') +
      (extra && extra.blank ? ' target="_blank" rel="noopener"' : '') + '>' + label + '</a>';
  }

  function spis(kontener) {
    lekcje().then(function (kurs) {
      kontener.innerHTML = '';
      kurs.lekcje.forEach(function (l) {
        var li = el('li', 'lesson');
        var dane = l.dane.length
          ? ' · dane: ' + l.dane.map(function (d) { return '<a href="dane/' + esc(d) + '" download>' + esc(d) + '</a>'; }).join(', ')
          : '';
        li.innerHTML =
          '<span class="num">' + nr2(l.nr) + '</span>' +
          '<div class="body">' +
            '<h3><a href="lekcja.html?nr=' + l.nr + '">' + esc(l.tytul) + '</a></h3>' +
            '<p>' + esc(l.opis) + '</p>' +
            '<p class="meta">' + zadania(l.zadania) + dane + '</p>' +
          '</div>' +
          '<div class="acts">' +
            btn('lekcja.html?nr=' + l.nr, 'Czytaj', { cls: 'read' }) +
            btn(plik(l, false), 'Notebook', { download: true }) +
            btn(plik(l, true), 'Rozwiązania', { download: true }) +
            btn(colab(l, false), 'Colab', { blank: true }) +
          '</div>';
        kontener.appendChild(li);
      });
    }).catch(function (e) {
      kontener.innerHTML = '<li class="sub">Nie udało się wczytać listy lekcji (' + esc(e.message) + ').</li>';
    });
  }

  /* --- renderer notebooka ------------------------------------------------ */

  function koloruj(kod) {
    try { return global.hljs.highlight(kod, { language: 'python', ignoreIllegals: true }).value; }
    catch (e) { return esc(kod); }
  }

  function wyjscie(o) {
    var t = o.output_type;
    if (t === 'stream') {
      return el('pre', 'nb-stream' + (o.name === 'stderr' ? ' nb-stderr' : ''), esc(tekst(o.text)));
    }
    if (t === 'error') {
      return el('pre', 'nb-stream nb-stderr', esc(bezAnsi((o.traceback || [o.ename + ': ' + o.evalue]).join('\n'))));
    }
    var d = o.data || {};
    if (d['image/png']) {
      var img = el('img');
      img.src = 'data:image/png;base64,' + tekst(d['image/png']).replace(/\n/g, '');
      img.alt = tekst(d['text/plain']) || 'wykres';
      img.loading = 'lazy';
      var f = el('div', 'nb-img'); f.appendChild(img); return f;
    }
    if (d['text/html']) return el('div', 'nb-html', tekst(d['text/html']));
    if (d['text/plain']) return el('pre', 'nb-stream', esc(tekst(d['text/plain'])));
    return null;
  }

  /* Pierwsza komórka zaczyna się od „# NN. Tytuł" i „Kurs …, lekcja N z 15." —
     to już jest w nagłówku strony, więc tu zostaje sam wstęp. */
  function bezTytulu(src) {
    return src.replace(/^# .*\n+/, '').replace(/^Kurs „.*\n+/, '');
  }

  function notebook(nb, kontener) {
    kontener.innerHTML = '';
    nb.cells.forEach(function (c, i) {
      var src = tekst(c.source);
      if (c.cell_type === 'markdown') {
        if (i === 0) src = bezTytulu(src);
        if (!src.trim()) return;
        var cls = 'nb-md';
        if (/^\*\*Zadanie \d+\./.test(src)) cls += ' nb-task';
        else if (/^Odp\.:/.test(src)) cls += ' nb-answer';
        else if (/^## /.test(src)) cls += ' nb-section';
        kontener.appendChild(el('div', cls, global.marked.parse(src)));
        return;
      }
      if (c.cell_type !== 'code') return;
      var box = el('div', 'nb-cell');
      var pre = el('pre', 'nb-code');
      var code = el('code', 'hljs language-python', koloruj(src));
      pre.appendChild(code);
      box.appendChild(pre);
      var outs = c.outputs || [];
      if (outs.length) {
        var wy = el('div', 'nb-out');
        outs.forEach(function (o) { var x = wyjscie(o); if (x) wy.appendChild(x); });
        box.appendChild(wy);
      }
      kontener.appendChild(box);
    });
  }

  /* --- czytnik (lekcja.html) ---------------------------------------------- */

  function czytnik() {
    var q = new URLSearchParams(location.search);
    var nr = parseInt(q.get('nr'), 10);
    var rozw = q.get('rozw') === '1';
    var cache = {};

    var $ = function (id) { return document.getElementById(id); };

    lekcje().then(function (kurs) {
      var L = kurs.lekcje;
      var idx = L.findIndex(function (l) { return l.nr === nr; });
      if (idx < 0) { location.replace('./'); return; }
      var l = L[idx];

      document.title = nr2(l.nr) + '. ' + l.tytul + ' · Analiza danych w Pythonie';
      $('nr').textContent = 'Lekcja ' + l.nr + ' z ' + L.length + ' · ' + zadania(l.zadania);
      $('tytul').textContent = l.tytul;
      $('opis').textContent = l.opis;
      $('dane').innerHTML = l.dane.length
        ? 'Dane: ' + l.dane.map(function (d) { return '<a href="dane/' + esc(d) + '" download>' + esc(d) + '</a>'; }).join(', ') +
          '. Pierwsza komórka notebooka sama pobierze brakujące pliki.'
        : 'Ta lekcja nie korzysta z plików danych.';

      var prev = L[idx - 1], next = L[idx + 1];
      $('pager').innerHTML =
        (prev ? '<a class="btn ghost" href="lekcja.html?nr=' + prev.nr + '">← ' + nr2(prev.nr) + '. ' + esc(prev.tytul) + '</a>' : '<span></span>') +
        (next ? '<a class="btn ghost" href="lekcja.html?nr=' + next.nr + '">' + nr2(next.nr) + '. ' + esc(next.tytul) + ' →</a>' : '<a class="btn ghost" href="./">Wszystkie lekcje</a>');

      function pokaz(r) {
        rozw = r;
        $('t-zad').setAttribute('aria-pressed', String(!r));
        $('t-rozw').setAttribute('aria-pressed', String(r));
        $('pobierz').href = plik(l, r);
        $('pobierz').textContent = r ? 'Pobierz rozwiązania (.ipynb)' : 'Pobierz notebook (.ipynb)';
        $('colab').href = colab(l, r);
        history.replaceState(null, '', 'lekcja.html?nr=' + l.nr + (r ? '&rozw=1' : ''));

        var nb = $('nb');
        var f = plik(l, r);
        if (!cache[f]) {
          nb.innerHTML = '<p class="sub">Wczytuję notebook…</p>';
          cache[f] = fetch(f).then(function (res) {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.json();
          });
        }
        cache[f].then(function (dane) {
          if (rozw !== r) return; /* w międzyczasie przełączono wersję */
          notebook(dane, nb);
        }).catch(function (e) {
          delete cache[f];
          nb.innerHTML = '<p class="sub">Nie udało się wczytać notebooka (' + esc(e.message) + '). ' +
            'Możesz go <a href="' + f + '" download>pobrać</a> i otworzyć u siebie.</p>';
        });
      }

      $('t-zad').onclick = function () { if (rozw) pokaz(false); };
      $('t-rozw').onclick = function () { if (!rozw) pokaz(true); };
      pokaz(rozw);
    }).catch(function (e) {
      $('nb').innerHTML = '<p class="sub">Nie udało się wczytać listy lekcji (' + esc(e.message) + ').</p>';
    });
  }

  global.Kurs = { spis: spis, czytnik: czytnik, notebook: notebook };
})(window);
