/* OЯTHO w przeglądarce: gra dla dwojga na stronie /ortho/.
 *
 * Gracz od osi x: klawisze A / D albo suwak poziomy.
 * Gracz od osi y: strzałki ↑ / ↓ albo suwak pionowy.
 * Suwak ustawia miejsce, do którego kulka jedzie (z tą samą prędkością co
 * z klawiatury), więc na telefonie dwie osoby trzymają po jednym suwaku.
 * Tor „Współrzędne” (poziom 3): wpisuje się x i y, GO, kulka jedzie prosto.
 * Nic nie jest zapisywane ani wysyłane.
 */
(function () {
  'use strict';
  var E = window.OrthoEngine;
  var $ = function (id) { return document.getElementById(id); };

  var canvas = $('plansza');
  var view = OrthoView.create(canvas);
  var sx = $('suwak-x'), sy = $('suwak-y');
  sx.max = E.W; sy.max = E.H;

  var game, keys = {}, target = { x: null, y: null }, started = false, anim = null, flash = 0, last = 0;

  function fmt(t) { return t.toFixed(1).replace('.', ',') + ' s'; }
  function status(html) { $('status').innerHTML = html; }

  function hud() {
    $('czas').textContent = fmt(game.time);
    $('upadki').textContent = String(game.falls);
  }

  function wybierz(id) {
    var t = E.TRACKS.filter(function (t) { return t.id === id; })[0] || E.TRACKS[0];
    game = E.newGame(t); started = false; anim = null; flash = 0;
    target = { x: null, y: null };
    sx.value = game.x; sy.value = game.y;
    var lvl3 = t.level === 3;
    $('ster-ciagle').hidden = lvl3;
    $('ster-wsp').hidden = !lvl3;
    document.querySelectorAll('[data-tor]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-tor') === t.id));
    });
    status(lvl3
      ? 'Kulka stoi w punkcie (1, 1). Wpiszcie, dokąd ma pojechać, i naciśnijcie GO. Kulka jedzie po linii prostej: jeśli wyjedzie z toru, wraca.'
      : 'Jedna osoba steruje klawiszami <kbd>A</kbd> <kbd>D</kbd>, druga strzałkami <kbd>↑</kbd> <kbd>↓</kbd>. Na telefonie: każde bierze jeden suwak.');
    hud();
  }

  function koniec() {
    status('<strong>Meta!</strong> Czas: ' + fmt(game.time) + ', wypadnięcia: ' + game.falls +
      '. Zagrajcie jeszcze raz albo wybierzcie następny tor.');
  }

  /* --- pętla gry ---------------------------------------------------------- */
  function loop(now) {
    var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    if (game.track.level === 1 && !game.done) {
      var vx = (keys.d ? 1 : 0) - (keys.a ? 1 : 0);
      var vy = (keys.up ? 1 : 0) - (keys.down ? 1 : 0);
      if (vx) target.x = null; else if (target.x != null) vx = Math.max(-1, Math.min(1, (target.x - game.x) * 4));
      if (vy) target.y = null; else if (target.y != null) vy = Math.max(-1, Math.min(1, (target.y - game.y) * 4));
      if (vx || vy) {
        if (!started) { started = true; status('Jedziecie. Meta to pomarańczowe kółko.'); }
        var ev = E.step(game, vx, vy, dt);
        if (ev === 'fall') { flash = 1; target = { x: null, y: null }; status('Kulka wypadła z toru i wraca na początek odcinka.'); }
        if (ev === 'goal') koniec();
        if (target.x == null) sx.value = game.x;
        if (target.y == null) sy.value = game.y;
      } else if (started) {
        game.time += dt; /* przy ruchu czas dolicza E.step, w postoju liczymy tutaj */
      }
    }
    if (anim) przejazd(dt);
    else if (game.track.level === 3 && started && !game.done) game.time += dt;
    flash = Math.max(0, flash - dt * 1.5);
    view.draw({ track: game.track, ball: { x: anim ? anim.x : game.x, y: anim ? anim.y : game.y },
      grid: game.track.level === 3 ? 1 : 0, cross: game.track.level === 3 ? 0.8 : 0.35,
      target: anim ? anim.to : null, fall: flash });
    hud();
    requestAnimationFrame(loop);
  }

  /* --- poziom 3: przejazd do wpisanego punktu ----------------------------- */
  function go() {
    if (anim || game.done) return;
    var tx = parseFloat($('wsp-x').value.replace(',', '.')), ty = parseFloat($('wsp-y').value.replace(',', '.'));
    if (isNaN(tx) || isNaN(ty) || tx < 0 || tx > E.W || ty < 0 || ty > E.H) {
      status('Wpiszcie x od 0 do ' + E.W + ' i y od 0 do ' + E.H + '.'); return;
    }
    var from = [game.x, game.y], plan = E.planMove(game.track, game.x, game.y, tx, ty);
    anim = { x: from[0], y: from[1], to: [tx, ty], stop: plan.stop, ok: plan.ok, t0: game.time };
    started = true;
    status('Kulka jedzie do (' + tx + ', ' + ty + ')…');
  }

  function przejazd(dt) {
    game.time += dt;
    var dx = anim.stop[0] - anim.x, dy = anim.stop[1] - anim.y, d = Math.hypot(dx, dy), s = E.SPEED * 1.4 * dt;
    if (d > s) { anim.x += dx / d * s; anim.y += dy / d * s; return; }
    var r = E.moveTo(game, anim.to[0], anim.to[1]);
    anim = null;
    if (r.result === 'fall') { flash = 1; status('Po drodze kulka wypadła z toru i wróciła na początek odcinka. Spróbujcie krótszego ruchu.'); }
    else if (r.result === 'goal') koniec();
    else status('Kulka jest w (' + game.x + ', ' + game.y + '). Dokąd dalej?');
  }

  /* --- wejście ------------------------------------------------------------ */
  var MAP = { a: 'a', A: 'a', d: 'd', D: 'd', ArrowUp: 'up', ArrowDown: 'down' };
  window.addEventListener('keydown', function (e) {
    if (e.target && e.target.tagName === 'INPUT' && e.target.type !== 'range') return;
    var k = MAP[e.key]; if (!k || game.track.level !== 1) return;
    keys[k] = true; e.preventDefault();
  });
  window.addEventListener('keyup', function (e) { var k = MAP[e.key]; if (k) keys[k] = false; });
  window.addEventListener('blur', function () { keys = {}; });

  sx.addEventListener('input', function () { target.x = parseFloat(sx.value); });
  sy.addEventListener('input', function () { target.y = parseFloat(sy.value); });

  $('go').addEventListener('click', go);
  $('ster-wsp').addEventListener('submit', function (e) { e.preventDefault(); go(); });
  $('od-nowa').addEventListener('click', function () { wybierz(game.track.id); });
  document.querySelectorAll('[data-tor]').forEach(function (b) {
    b.addEventListener('click', function () { wybierz(b.getAttribute('data-tor')); });
  });
  window.addEventListener('resize', function () { view.resize(); });

  wybierz(E.TRACKS[0].id);
  requestAnimationFrame(loop);
})();
