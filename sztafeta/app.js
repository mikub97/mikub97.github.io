/* app.js: Sztafeta na Szczyt dla jednego ucznia.
 *
 * Tryby: diagnoza krótka (1 zadanie z działu), pełna (2 z działu),
 * trening jednego działu (8 zadań). Po błędnej odpowiedzi: wyjaśnienie
 * i druga szansa na tej samej umiejętności z innymi liczbami.
 * Wynik każdej umiejętności: 2 = od razu, 1 = po wyjaśnieniu, 0 = do powtórki.
 *
 * Stan sesji leży w localStorage (przeżywa przeładowanie w środku lekcji).
 * Wynik jest zakodowany w adresie (#w=…): ten link uczeń wysyła nauczycielowi.
 * Żadnych danych nie wysyłamy na serwer.
 */
(function () {
  'use strict';

  const Z = window.Sztafeta;
  const KEY = 'sztafeta-v3', HIST = 'sztafeta-historia', NAME = 'sztafeta-imie';
  const TRENING_N = 8, MAX_Q_MS = 5 * 60 * 1000;
  const OUT = { 2: 'od razu', 1: 'po wyjaśnieniu', 0: 'do powtórki' };
  const LETTERS = ['A', 'B', 'C', 'D'];

  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* tryb prywatny */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* */ } },
  };
  try { localStorage.removeItem('sztafeta-na-szczyt-v2'); } catch (e) { /* stara wersja dla dwojga */ }

  const dzialName = (id) => (Z.DZIALY.find((d) => d.id === id) || { name: id }).name;
  function modeLabel(m) {
    if (m === 'd9') return 'diagnoza krótka';
    if (m === 'd18') return 'diagnoza pełna';
    if (m && m.indexOf('t:') === 0) return 'trening: ' + dzialName(m.slice(2));
    return 'sesja';
  }
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const plDate = (iso) => { const [y, m, d] = String(iso).split('-'); return d && m ? Number(d) + '.' + m + '.' + y : ''; };

  let state = null;        // bieżąca sesja
  let qStart = 0;          // kiedy pokazano bieżące zadanie
  let result = null;       // wyświetlany wynik
  let lengthChoice = 'd9';

  function show(screen) {
    ['ekran-start', 'ekran-gra', 'ekran-wynik'].forEach((id) => { $(id).hidden = id !== screen; });
    window.scrollTo(0, 0);
  }

  // --- start ---------------------------------------------------------------
  function buildQueue(mode) {
    if (mode === 'd9' || mode === 'd18') {
      const per = mode === 'd9' ? 1 : 2;
      const q = [];
      Z.DZIALY.forEach((d) => { Z.shuffle(Z.skillsOf(d.id)).slice(0, per).forEach((s) => q.push(s.id)); });
      return q;
    }
    const skills = Z.skillsOf(mode.slice(2)).map((s) => s.id);
    let q = [];
    while (q.length < TRENING_N) q = q.concat(Z.shuffle(skills));
    return q.slice(0, TRENING_N);
  }

  function startSession(mode) {
    state = { mode, queue: buildQueue(mode), idx: 0, attempt: 1, q: null, items: [], elapsed: 0, after: null, date: today() };
    nextQuestion();
  }

  function renderStart() {
    const box = $('dzialy');
    box.textContent = '';
    Z.DZIALY.forEach((d) => {
      const b = el('button', 'btn sm', d.name);
      b.type = 'button';
      b.addEventListener('click', () => { saveName($('imie').value); startSession('t:' + d.id); });
      box.appendChild(b);
    });
    $('imie').value = store.get(NAME) || '';

    const saved = store.get(KEY);
    $('wznow').hidden = !(saved && saved.queue);
    if (saved && saved.queue) {
      $('wznow-opis').textContent = modeLabel(saved.mode) + ', zadanie ' + Math.min(saved.idx + 1, saved.queue.length) + ' z ' + saved.queue.length + '.';
    }

    const hist = store.get(HIST) || [];
    $('historia').hidden = !hist.length;
    const list = $('historia-lista');
    list.textContent = '';
    hist.forEach((h) => {
      const r = decode(h.code);
      if (!r) return;
      const c = counts(r.r);
      const li = el('li');
      li.appendChild(el('span', null, plDate(r.d) + ' · ' + modeLabel(r.m) + (r.n ? ' · ' + r.n : '')));
      const a = el('a', null, c[2] + '/' + r.r.length + ' od razu, zobacz');
      a.href = '#w=' + h.code;
      li.appendChild(a);
      list.appendChild(li);
    });
    show('ekran-start');
  }

  function saveName(v) { v = String(v || '').trim().slice(0, 30); store.set(NAME, v); return v; }

  // --- gra -----------------------------------------------------------------
  function nextQuestion() {
    if (state.idx >= state.queue.length) { finish(); return; }
    const sk = Z.byId[state.queue[state.idx]];
    if (!state.q) state.q = sk.gen();
    state.after = null;
    store.set(KEY, state);
    renderQuestion();
  }

  function renderTrack() {
    const t = $('track');
    t.textContent = '';
    state.queue.forEach((id, i) => {
      const li = el('li');
      if (i < state.items.length) li.className = 'o' + state.items[i].o;
      else if (i === state.idx) li.className = 'cur';
      t.appendChild(li);
    });
  }

  function renderQuestion() {
    show('ekran-gra');
    const q = state.q, sk = Z.byId[state.queue[state.idx]];
    $('tryb-opis').textContent = modeLabel(state.mode);
    $('licznik').textContent = 'Zadanie ' + (state.idx + 1) + ' z ' + state.queue.length;
    renderTrack();
    $('q-dzial').textContent = dzialName(sk.dzial);
    $('q-skill').textContent = sk.name;
    $('q-druga').hidden = state.attempt !== 2;
    $('q-text').textContent = q.text;
    $('feedback').hidden = true;
    $('dalej').hidden = true;

    const box = $('odp');
    box.textContent = '';
    if (q.type === 'abcd') renderAbcd(box, q);
    else if (q.type === 'pf') renderPf(box, q);
    else renderNum(box, q);
    qStart = Date.now();
    if (q.type !== 'num') $('q-text').focus();
  }

  function renderAbcd(box, q) {
    const wrap = el('div', 'choices');
    q.choices.forEach((c, i) => {
      const b = el('button', 'choice');
      b.type = 'button';
      b.appendChild(el('span', 'letter', LETTERS[i]));
      b.appendChild(el('span', null, c));
      b.addEventListener('click', () => {
        wrap.querySelectorAll('.choice').forEach((x, j) => {
          x.disabled = true;
          if (j === q.correct) x.classList.add('is-correct');
          else if (j === i) x.classList.add('is-wrong');
        });
        answered(i === q.correct, LETTERS[q.correct] + '. ' + q.choices[q.correct]);
      });
      wrap.appendChild(b);
    });
    box.appendChild(wrap);
    box.appendChild(el('p', 'hint', 'Możesz też nacisnąć klawisz A, B, C albo D.'));
  }

  function renderPf(box, q) {
    const picks = [null, null];
    const wrap = el('div', 'pf');
    const check = el('button', 'btn', 'Sprawdź');
    check.type = 'button';
    check.disabled = true;
    q.statements.forEach((st, i) => {
      const row = el('div', 'pf-row');
      row.appendChild(el('span', 'st', st.text));
      const btns = el('div', 'pf-btns');
      btns.setAttribute('role', 'group');
      btns.setAttribute('aria-label', 'Zdanie ' + (i + 1) + ': prawda czy fałsz');
      ['P', 'F'].forEach((v) => {
        const b = el('button', 'pf-btn', v);
        b.type = 'button';
        b.setAttribute('aria-pressed', 'false');
        b.setAttribute('aria-label', v === 'P' ? 'Prawda' : 'Fałsz');
        b.addEventListener('click', () => {
          picks[i] = v === 'P';
          btns.querySelectorAll('.pf-btn').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
          check.disabled = picks.some((p) => p === null);
        });
        btns.appendChild(b);
      });
      row.appendChild(btns);
      wrap.appendChild(row);
    });
    check.addEventListener('click', () => {
      let all = true;
      wrap.querySelectorAll('.pf-row').forEach((row, i) => {
        const ok = picks[i] === q.statements[i].truth;
        all = all && ok;
        row.classList.add(ok ? 'is-correct' : 'is-wrong');
        row.appendChild(el('span', 'mark', (ok ? '✓ ' : '✗ ') + 'poprawnie: ' + (q.statements[i].truth ? 'P' : 'F')));
        row.querySelectorAll('.pf-btn').forEach((x) => { x.disabled = true; });
      });
      check.hidden = true;
      answered(all, q.statements.map((s) => (s.truth ? 'P' : 'F')).join(', '));
    });
    box.appendChild(wrap);
    box.appendChild(el('p', 'hint', 'Za zadanie jest punkt tylko wtedy, gdy oba zdania ocenisz dobrze.'));
    const row = el('div', 'check-row');
    row.appendChild(check);
    box.appendChild(row);
  }

  function renderNum(box, q) {
    const form = el('form', 'num-row');
    form.noValidate = true;
    if (q.label) form.appendChild(el('span', 'lbl', q.label));
    const inp = el('input');
    inp.type = 'text';
    inp.inputMode = 'decimal';
    inp.autocomplete = 'off';
    inp.setAttribute('aria-label', 'Twoja odpowiedź' + (q.unit ? ' (w ' + q.unit + ')' : ''));
    form.appendChild(inp);
    if (q.unit) form.appendChild(el('span', 'unit', q.unit));
    const b = el('button', 'btn', 'Sprawdź');
    b.type = 'submit';
    form.appendChild(b);
    const hint = el('p', 'hint', 'Ułamki dziesiętne wpisuj z przecinkiem, np. 2,5.');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (Number.isNaN(Z.parseNum(inp.value))) {
        hint.textContent = 'Wpisz liczbę, np. 12 albo 2,5.';
        hint.classList.add('warn');
        inp.focus();
        return;
      }
      const ok = Z.isCorrectNum(q, inp.value);
      inp.readOnly = true;
      inp.classList.add(ok ? 'is-correct' : 'is-wrong');
      b.hidden = true;
      answered(ok, (q.label ? q.label + ' ' : '') + Z.num(q.answer) + (q.unit ? ' ' + q.unit : ''));
    });
    box.appendChild(form);
    box.appendChild(hint);
    inp.focus();
  }

  function answered(ok, correctText) {
    state.elapsed += Math.min(Date.now() - qStart, MAX_Q_MS);
    const id = state.queue[state.idx];
    const fb = $('feedback');
    let title;
    if (ok) {
      state.items.push({ s: id, o: state.attempt === 1 ? 2 : 1 });
      state.after = 'next';
      title = state.attempt === 1 ? 'Dobrze!' : 'Dobrze! Tym razem się udało.';
    } else if (state.attempt === 1) {
      state.after = 'retry';
      title = 'Nie tym razem. Przeczytaj wyjaśnienie i spróbuj podobnego zadania.';
    } else {
      state.items.push({ s: id, o: 0 });
      state.after = 'next';
      title = 'Znowu nie. Ten temat trafi do powtórki, to też jest dobra informacja.';
    }
    fb.className = 'feedback ' + (ok ? 'ok' : 'bad');
    $('fb-title').textContent = title;
    $('fb-answer').textContent = ok ? '' : 'Poprawna odpowiedź: ' + correctText + '.';
    $('fb-answer').hidden = ok;
    $('fb-note').textContent = state.q.note;
    fb.hidden = false;

    const last = state.after === 'next' && state.idx === state.queue.length - 1;
    const btn = $('dalej');
    btn.textContent = state.after === 'retry' ? 'Spróbuj podobnego zadania' : last ? 'Zobacz wynik' : 'Dalej';
    btn.hidden = false;
    renderTrack();
    store.set(KEY, state);
    btn.focus({ preventScroll: true });
    fb.scrollIntoView({ block: 'nearest' });
  }

  function proceed() {
    if (state.after === 'retry') {
      const sk = Z.byId[state.queue[state.idx]];
      let q, n = 0;
      do { q = sk.gen(); n++; } while (q.text === state.q.text && JSON.stringify(q) === JSON.stringify(state.q) && n < 20);
      state.q = q;
      state.attempt = 2;
    } else {
      state.idx++;
      state.attempt = 1;
      state.q = null;
    }
    nextQuestion();
  }

  document.addEventListener('keydown', (e) => {
    if ($('ekran-gra').hidden || !state || !state.q || state.q.type !== 'abcd' || state.after) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const i = LETTERS.indexOf(e.key.toUpperCase());
    if (i < 0) return;
    const b = $('odp').querySelectorAll('.choice')[i];
    if (b && !b.disabled) { e.preventDefault(); b.click(); }
  });

  // --- wynik ---------------------------------------------------------------
  function encode(r) {
    const bytes = new TextEncoder().encode(JSON.stringify(r));
    let bin = '';
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decode(code) {
    try {
      const bin = atob(String(code).replace(/-/g, '+').replace(/_/g, '/'));
      const r = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
      if (!r || r.v !== 1 || !Array.isArray(r.r)) return null;
      r.r = r.r.filter((x) => Array.isArray(x) && Z.byId[x[0]] && [0, 1, 2].indexOf(x[1]) >= 0);
      r.n = typeof r.n === 'string' ? r.n.slice(0, 30) : '';
      return r.r.length ? r : null;
    } catch (e) { return null; }
  }
  const counts = (items) => items.reduce((c, x) => { c[x[1]]++; return c; }, { 0: 0, 1: 0, 2: 0 });

  function finish() {
    const r = { v: 1, n: store.get(NAME) || '', d: state.date, m: state.mode, t: Math.max(1, Math.round(state.elapsed / 60000)), r: state.items.map((x) => [x.s, x.o]) };
    const code = encode(r);
    const hist = (store.get(HIST) || []).filter((h) => h.code !== code);
    hist.unshift({ code });
    store.set(HIST, hist.slice(0, 8));
    store.del(KEY);
    state = null;
    history.replaceState(null, '', '#w=' + code);
    renderResult(r, code);
  }

  function renderResult(r, code) {
    result = { r, code };
    const c = counts(r.r);
    $('wynik-h').textContent = r.n ? 'Wynik: ' + r.n : 'Wynik';
    $('wynik-opis').textContent = 'Sztafeta na Szczyt, ' + modeLabel(r.m) + ' · ' + r.r.length + ' zadań' +
      (r.d ? ' · ' + plDate(r.d) : '') + (r.t ? ' · około ' + r.t + ' min' : '');

    const score = $('score');
    score.textContent = '';
    [[2, 'od razu'], [1, 'po wyjaśnieniu'], [0, 'do powtórki']].forEach(([o, label]) => {
      const d = el('div', 's' + o);
      d.appendChild(el('b', null, String(c[o])));
      d.appendChild(el('span', null, label));
      score.appendChild(d);
    });

    // Mapa: dział → umiejętność → kropki kolejnych podejść.
    const mapa = $('mapa');
    mapa.textContent = '';
    Z.DZIALY.forEach((d) => {
      const rows = {};
      r.r.forEach(([id, o]) => { if (Z.byId[id].dzial === d.id) (rows[id] = rows[id] || []).push(o); });
      const ids = Object.keys(rows);
      if (!ids.length) return;
      const box = el('div', 'map-dzial');
      box.appendChild(el('h3', null, d.name));
      ids.forEach((id) => {
        const os = rows[id], worst = Math.min.apply(null, os);
        const row = el('div', 'map-row');
        const left = el('span');
        const dots = el('span', 'dots');
        os.forEach((o) => { const s = el('span', 'dot o' + o); s.title = OUT[o]; dots.appendChild(s); });
        left.appendChild(dots);
        left.appendChild(document.createTextNode(Z.byId[id].name));
        row.appendChild(left);
        row.appendChild(el('span', 'chip o' + worst, os.length > 1 ? OUT[worst] + ' (' + os.filter((o) => o === 2).length + '/' + os.length + ' od razu)' : OUT[worst]));
        box.appendChild(row);
      });
      mapa.appendChild(box);
    });
    const leg = el('p', 'legend');
    [2, 1, 0].forEach((o) => { const s = el('span'); s.appendChild(el('span', 'dot o' + o)); s.appendChild(document.createTextNode(OUT[o])); leg.appendChild(s); });
    mapa.appendChild(leg);

    // Co powtórzyć: najpierw „do powtórki”, potem „po wyjaśnieniu”.
    const worstBy = {};
    r.r.forEach(([id, o]) => { worstBy[id] = Math.min(o, worstBy[id] == null ? 2 : worstBy[id]); });
    const todo = Object.keys(worstBy).filter((id) => worstBy[id] < 2).sort((a, b) => worstBy[a] - worstBy[b]);
    const list = $('powtorka-lista'), tr = $('powtorka-trening');
    list.textContent = '';
    tr.textContent = '';
    if (!todo.length) {
      list.appendChild(el('li', null, 'Wszystko od razu. Spróbuj pełnej diagnozy albo treningu działu, który wydaje Ci się najtrudniejszy.'));
    }
    const dz = [];
    todo.forEach((id) => {
      const sk = Z.byId[id];
      const li = el('li');
      li.appendChild(el('strong', null, sk.name));
      li.appendChild(document.createTextNode(' · ' + dzialName(sk.dzial) + ' '));
      li.appendChild(el('span', 'chip o' + worstBy[id], OUT[worstBy[id]]));
      li.appendChild(el('span', 'tip', sk.tip));
      list.appendChild(li);
      if (dz.indexOf(sk.dzial) < 0) dz.push(sk.dzial);
    });
    dz.slice(0, 4).forEach((d) => {
      const b = el('button', 'btn', 'Ćwicz: ' + dzialName(d));
      b.type = 'button';
      b.addEventListener('click', () => { history.replaceState(null, '', location.pathname); startSession('t:' + d); });
      tr.appendChild(b);
    });

    $('imie-wynik').value = r.n || '';
    $('kopiuj-status').textContent = '';
    $('udostepnij').hidden = !navigator.share;
    show('ekran-wynik');
  }

  function resultLink() { return location.origin + location.pathname + '#w=' + result.code; }
  function resultText() {
    const r = result.r, c = counts(r.r);
    const worstBy = {};
    r.r.forEach(([id, o]) => { worstBy[id] = Math.min(o, worstBy[id] == null ? 2 : worstBy[id]); });
    const names = (o) => Object.keys(worstBy).filter((id) => worstBy[id] === o).map((id) => Z.byId[id].name).join('; ');
    const lines = [
      'Sztafeta na Szczyt: ' + modeLabel(r.m) + ', ' + r.r.length + ' zadań',
      [r.n, plDate(r.d), r.t ? 'około ' + r.t + ' min' : ''].filter(Boolean).join(' · '),
      'Od razu: ' + c[2] + ', po wyjaśnieniu: ' + c[1] + ', do powtórki: ' + c[0],
    ];
    if (names(0)) lines.push('Do powtórki: ' + names(0));
    if (names(1)) lines.push('Po wyjaśnieniu: ' + names(1));
    lines.push(resultLink());
    return lines.join('\n');
  }

  // Zmiana imienia na ekranie wyniku przepisuje link (i wpis w historii).
  $('imie-wynik').addEventListener('change', () => {
    const n = saveName($('imie-wynik').value);
    const old = result.code;
    result.r.n = n;
    result.code = encode(result.r);
    const hist = (store.get(HIST) || []).map((h) => (h.code === old ? { code: result.code } : h));
    store.set(HIST, hist);
    history.replaceState(null, '', '#w=' + result.code);
    $('wynik-h').textContent = n ? 'Wynik: ' + n : 'Wynik';
  });

  function copy(text, msg) {
    const done = () => { $('kopiuj-status').textContent = msg; };
    const fallback = () => {
      const ta = el('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { $('kopiuj-status').textContent = 'Nie udało się skopiować. Skopiuj adres z paska przeglądarki.'; }
      ta.remove();
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  }
  const syncName = () => { if ($('imie-wynik').value.trim() !== (result.r.n || '')) $('imie-wynik').dispatchEvent(new Event('change')); };
  $('kopiuj-link').addEventListener('click', () => { syncName(); copy(resultLink(), 'Skopiowano link. Wklej go w wiadomości do nauczyciela.'); });
  $('kopiuj-tekst').addEventListener('click', () => { syncName(); copy(resultText(), 'Skopiowano wynik jako tekst, razem z linkiem.'); });
  $('udostepnij').addEventListener('click', () => {
    syncName();
    navigator.share({ title: 'Sztafeta na Szczyt: wynik', text: resultText().replace(/\n[^\n]*$/, ''), url: resultLink() }).catch(() => {});
  });

  $('jeszcze-raz').addEventListener('click', () => {
    const m = result.r.m;
    history.replaceState(null, '', location.pathname);
    startSession(m === 'd9' || m === 'd18' || (m && Z.skillsOf(m.slice(2)).length) ? m : 'd9');
  });
  $('do-startu').addEventListener('click', (e) => { e.preventDefault(); history.replaceState(null, '', location.pathname); renderStart(); });

  // --- start: przyciski ------------------------------------------------------
  document.querySelectorAll('[data-dlugosc]').forEach((b) => {
    b.addEventListener('click', () => {
      lengthChoice = b.getAttribute('data-dlugosc');
      document.querySelectorAll('[data-dlugosc]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      $('czas-diagnozy').textContent = lengthChoice === 'd9' ? 'Około 10–15 minut.' : 'Około 20–30 minut.';
    });
  });
  $('start-diagnoza').addEventListener('click', () => { saveName($('imie').value); startSession(lengthChoice); });
  $('imie').addEventListener('change', () => saveName($('imie').value));
  $('wznow-tak').addEventListener('click', () => { state = store.get(KEY); resume(); });
  $('wznow-nie').addEventListener('click', () => { store.del(KEY); renderStart(); });
  $('przerwij').addEventListener('click', () => { store.set(KEY, state); state = null; renderStart(); });
  $('dalej').addEventListener('click', proceed);

  // Po przeładowaniu w trakcie wyjaśnienia idziemy dalej: wynik zadania jest już zapisany.
  function resume() {
    if (!state || !state.queue) { renderStart(); return; }
    if (state.after) proceed();
    else nextQuestion();
  }

  // --- adres -----------------------------------------------------------------
  function route() {
    const m = location.hash.match(/^#w=([A-Za-z0-9_-]+)$/);
    if (m) {
      const r = decode(m[1]);
      if (r) { renderResult(r, m[1]); return; }
    }
    renderStart();
  }
  window.addEventListener('hashchange', route);

  const y = $('y');
  if (y) y.textContent = new Date().getFullYear();
  route();
})();
