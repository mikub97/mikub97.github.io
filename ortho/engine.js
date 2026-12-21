/* OЯTHO w przeglądarce: logika gry, bez DOM.
 *
 * Uproszczona przeróbka stanowiska z Centrum Nauki Kopernik: dwoje graczy
 * prowadzi kulkę przez tor, jedno steruje osią X, drugie osią Y. Tory są
 * moje, stylizowane — to nie są tory z wystawy.
 *
 * Układ jak w matematyce: plansza 10 × 8 jednostek, (0, 0) w lewym dolnym
 * rogu, y rośnie do góry. Tor to łamana; kulka jest „na torze”, dopóki jej
 * środek leży nie dalej niż width/2 od łamanej (zaokrąglone narożniki).
 *
 * Działa w przeglądarce (window.OrthoEngine) i w node (module.exports),
 * żeby dało się ją testować bez przeglądarki: node ortho/test.js
 */
(function (global) {
  'use strict';

  var W = 10, H = 8;

  /* level 1: sterowanie ciągłe (klawisze, suwaki).
     level 3: wpisuje się współrzędne i GO, kulka jedzie prosto do punktu. */
  var TRACKS = [
    { id: 'proste',  name: 'Rozgrzewka', level: 1, width: 1.2,
      points: [[1, 4], [5, 4], [5, 7], [9, 7]] },
    { id: 'zakrety', name: 'Zakręty', level: 1, width: 0.9,
      points: [[1, 1], [1, 6], [4, 6], [4, 2], [7, 2], [7, 6], [9, 6]] },
    { id: 'skosy',   name: 'Skosy', level: 1, width: 0.9,
      points: [[1, 1], [3, 1], [6, 4], [6, 7], [9, 4]] },
    { id: 'wspolrzedne', name: 'Współrzędne', level: 3, width: 0.9,
      points: [[1, 1], [1, 4], [6, 4], [6, 7], [9, 7]] }
  ];

  var SPEED = 2.0;          /* jednostki na sekundę, na każdą oś osobno */
  var GOAL_R = 0.45;        /* jak blisko końca łamanej trzeba dojechać */

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* Odległość punktu od odcinka i parametr rzutu t ∈ [0, 1]. */
  function distSeg(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
    var t = L2 ? clamp(((px - ax) * dx + (py - ay) * dy) / L2, 0, 1) : 0;
    var qx = ax + t * dx, qy = ay + t * dy;
    return { d: Math.hypot(px - qx, py - qy), t: t };
  }

  /* Najbliższy odcinek toru: { d, seg, t }. Przy remisie (kulka na wierzchołku)
     wygrywa późniejszy odcinek: dojechanie do narożnika to już następny odcinek. */
  function nearest(track, x, y) {
    var p = track.points, best = { d: Infinity, seg: 0, t: 0 };
    for (var i = 0; i < p.length - 1; i++) {
      var r = distSeg(x, y, p[i][0], p[i][1], p[i + 1][0], p[i + 1][1]);
      if (r.d <= best.d + 1e-9) best = { d: r.d, seg: i, t: r.t };
    }
    return best;
  }

  function onTrack(track, x, y) { return nearest(track, x, y).d <= track.width / 2; }

  function newGame(track) {
    var s = track.points[0];
    return { track: track, x: s[0], y: s[1], checkpoint: 0, falls: 0, time: 0, done: false };
  }

  function atGoal(g) {
    var e = g.track.points[g.track.points.length - 1];
    return Math.hypot(g.x - e[0], g.y - e[1]) <= GOAL_R;
  }

  /* Postęp: najdalszy odcinek, na którym kulka była. Po wypadnięciu wraca
     na początek tego odcinka, a nie na start całego toru. */
  function remember(g) {
    var n = nearest(g.track, g.x, g.y);
    if (n.seg > g.checkpoint) g.checkpoint = n.seg;
  }

  function fall(g) {
    g.falls++;
    var p = g.track.points[g.checkpoint];
    g.x = p[0]; g.y = p[1];
  }

  /* Poziom 1: jeden krok. vx, vy ∈ [-1, 1] — każdy gracz daje swoją oś.
     Zwraca null, 'fall' albo 'goal'. */
  function step(g, vx, vy, dt) {
    if (g.done) return null;
    g.time += dt;
    g.x = clamp(g.x + clamp(vx, -1, 1) * SPEED * dt, 0, W);
    g.y = clamp(g.y + clamp(vy, -1, 1) * SPEED * dt, 0, H);
    if (!onTrack(g.track, g.x, g.y)) { fall(g); return 'fall'; }
    remember(g);
    if (atGoal(g)) { g.done = true; return 'goal'; }
    return null;
  }

  /* Poziom 3: przejazd prosto do (tx, ty). Sprawdzamy odcinek gęsto
     próbkowany; jeśli wychodzi poza tor, zwracamy punkt wypadnięcia.
     { ok, stop: [x, y] } — stop to miejsce, gdzie kulka się zatrzyma. */
  function planMove(track, x, y, tx, ty) {
    var L = Math.hypot(tx - x, ty - y), n = Math.max(2, Math.ceil(L / 0.02));
    for (var i = 1; i <= n; i++) {
      var px = x + (tx - x) * i / n, py = y + (ty - y) * i / n;
      if (!onTrack(track, px, py)) return { ok: false, stop: [px, py] };
    }
    return { ok: true, stop: [tx, ty] };
  }

  /* Wykonanie ruchu z poziomu 3 na stanie gry (natychmiast; animuje widok). */
  function moveTo(g, tx, ty) {
    var plan = planMove(g.track, g.x, g.y, tx, ty);
    if (!plan.ok) { fall(g); return { result: 'fall', plan: plan }; }
    g.x = tx; g.y = ty;
    remember(g);
    if (atGoal(g)) { g.done = true; return { result: 'goal', plan: plan }; }
    return { result: null, plan: plan };
  }

  /* Punkt na łamanej w odległości s od początku (do animacji demo). */
  function along(points, s) {
    for (var i = 0; i < points.length - 1; i++) {
      var a = points[i], b = points[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (s <= L) return { x: a[0] + (b[0] - a[0]) * s / L, y: a[1] + (b[1] - a[1]) * s / L, seg: i };
      s -= L;
    }
    var e = points[points.length - 1];
    return { x: e[0], y: e[1], seg: points.length - 2 };
  }

  function length(points) {
    var L = 0;
    for (var i = 0; i < points.length - 1; i++) L += Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]);
    return L;
  }

  var api = {
    W: W, H: H, SPEED: SPEED, GOAL_R: GOAL_R, TRACKS: TRACKS,
    nearest: nearest, onTrack: onTrack, newGame: newGame, step: step,
    planMove: planMove, moveTo: moveTo, along: along, length: length
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.OrthoEngine = api;
})(this);
