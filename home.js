/* Strona główna (index.html i index_en.html): przełącznik trybu i zakładki celów.
 *
 * Bez JS wszystko jest widoczne jedno pod drugim; ten skrypt dopiero ukrywa
 * nieaktywne części atrybutem hidden. Adres steruje widokiem:
 *   #szkoly / #schools          → tryb szkoły (id elementu z data-view)
 *   #matura, #e8, #maths, …     → właściwa zakładka (id panelu)
 *   #badania-wiecej, #research-more → rozwinięte <details>
 */
(function () {
  'use strict';

  var views = [].slice.call(document.querySelectorAll('[data-view]'));
  var modeBtns = [].slice.call(document.querySelectorAll('.switch button'));
  var tabs = [].slice.call(document.querySelectorAll('[role="tab"]'));
  var defaultMode = modeBtns.length ? modeBtns[0].getAttribute('data-mode') : null;
  var mode = defaultMode;

  var y = document.getElementById('y');
  if (y) y.textContent = new Date().getFullYear();

  function viewEl(m) {
    for (var i = 0; i < views.length; i++) if (views[i].getAttribute('data-view') === m) return views[i];
    return null;
  }

  function setMode(m, updateUrl) {
    mode = m;
    views.forEach(function (v) { v.hidden = v.getAttribute('data-view') !== m; });
    modeBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-mode') === m)); });
    if (updateUrl) {
      var url = m === defaultMode ? location.pathname + location.search : '#' + viewEl(m).id;
      history.replaceState(null, '', url);
    }
  }

  function select(i, focus) {
    tabs.forEach(function (t, j) {
      var on = i === j;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tabs[i].focus();
  }

  modeBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      setMode(b.getAttribute('data-mode'), true);
      if (window.scrollY > 0) window.scrollTo(0, 0);
    });
  });

  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { select(i, false); });
    t.addEventListener('keydown', function (e) {
      var n = tabs.length, to = null;
      if (e.key === 'ArrowRight') to = (i + 1) % n;
      else if (e.key === 'ArrowLeft') to = (i - 1 + n) % n;
      else if (e.key === 'Home') to = 0;
      else if (e.key === 'End') to = n - 1;
      if (to !== null) { e.preventDefault(); select(to, true); }
    });
  });

  // Ustawia widok według adresu. Zwraca element, do którego prowadzi adres.
  function route(initial) {
    var id = decodeURIComponent(location.hash.slice(1));
    var el = id ? document.getElementById(id) : null;
    var tabIdx = -1;
    tabs.forEach(function (t, i) { if (t.getAttribute('aria-controls') === id) tabIdx = i; });

    var view = el ? (el.hasAttribute('data-view') ? el : el.closest('[data-view]')) : null;
    if (view) setMode(view.getAttribute('data-view'), false);
    else if (initial) setMode(defaultMode, false);

    if (tabIdx >= 0) select(tabIdx, false);
    else if (initial && tabs.length) select(0, false);

    if (el && el.tagName === 'DETAILS') el.open = true;
    return el;
  }

  route(true);
  window.addEventListener('hashchange', function () {
    var el = route(false);
    if (el) el.scrollIntoView();
  });
})();
