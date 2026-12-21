/* OЯTHO w przeglądarce: rysowanie na canvas i animacja na stronę główną.
 *
 * Plansza z góry: tor, kulka, a na krawędziach dwa „uchwyty” — pomarańczowy
 * gracza od osi x (dolna krawędź) i błękitny gracza od osi y (lewa krawędź).
 * Kolory są te same co w style.css (--orange, --sky).
 *
 * OrthoView.create(canvas, opts)  → { draw(state), unit }
 * OrthoView.demo(canvas, caption, texts)  → zapętlona animacja w trzech scenach
 * Wymaga engine.js (window.OrthoEngine).
 */
(function (global) {
  'use strict';

  var E = global.OrthoEngine;
  var C = {
    board: '#f8fafc', border: '#e5e7eb', grid: '#e2e8f0', track: '#dde6ee', trackEdge: '#c7d3de',
    ball: '#17627c', text: '#475569', orange: '#fe6015', orangeInk: '#c9470b',
    sky: '#7fb9d4', skyInk: '#2f7fa6', fall: '#dc2626'
  };
  var PAD = { l: 46, b: 46, t: 10, r: 10 };

  function create(canvas, opts) {
    opts = opts || {};
    var ctx = canvas.getContext('2d');
    var view = { unit: 1, labels: opts.labels || { x: 'oś x', y: 'oś y' } };

    function resize() {
      var cw = canvas.clientWidth || 560;
      var bw = cw - PAD.l - PAD.r, bh = bw * E.H / E.W;
      var ch = bh + PAD.t + PAD.b;
      var dpr = global.devicePixelRatio || 1;
      canvas.style.height = ch + 'px';
      canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      view.unit = bw / E.W; view.cw = cw; view.ch = ch; view.bw = bw; view.bh = bh;
    }

    function X(x) { return PAD.l + x * view.unit; }
    function Y(y) { return PAD.t + view.bh - y * view.unit; }
    view.toBoard = function (px, py) { return [(px - PAD.l) / view.unit, (PAD.t + view.bh - py) / view.unit]; };

    function rrect(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }

    /* state: { track, ball:{x,y}, grid:0..1, cross:0..1, alpha:0..1, coords:{text, go}, fall:0..1, target:[x,y] } */
    view.draw = function (s) {
      var u = view.unit;
      ctx.clearRect(0, 0, view.cw, view.ch);
      ctx.save();
      ctx.globalAlpha = s.alpha == null ? 1 : s.alpha;

      /* plansza */
      rrect(PAD.l, PAD.t, view.bw, view.bh, 10);
      ctx.fillStyle = C.board; ctx.fill();
      ctx.strokeStyle = C.border; ctx.lineWidth = 1; ctx.stroke();

      /* siatka z liczbami (poziom „współrzędne”) */
      if (s.grid) {
        ctx.save();
        ctx.globalAlpha *= s.grid;
        ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
        for (var i = 1; i < E.W; i++) { ctx.beginPath(); ctx.moveTo(X(i), Y(0)); ctx.lineTo(X(i), Y(E.H)); ctx.stroke(); }
        for (var j = 1; j < E.H; j++) { ctx.beginPath(); ctx.moveTo(X(0), Y(j)); ctx.lineTo(X(E.W), Y(j)); ctx.stroke(); }
        ctx.font = '600 11px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = C.orangeInk;
        for (i = 0; i <= E.W; i++) ctx.fillText(String(i), X(i), PAD.t + view.bh + 30);
        ctx.fillStyle = C.skyInk;
        for (j = 0; j <= E.H; j++) ctx.fillText(String(j), PAD.l - 30, Y(j));
        ctx.restore();
      }

      /* tor: szeroka łamana z zaokrąglonymi narożnikami */
      var p = s.track.points;
      function path() { ctx.beginPath(); ctx.moveTo(X(p[0][0]), Y(p[0][1])); for (var k = 1; k < p.length; k++) ctx.lineTo(X(p[k][0]), Y(p[k][1])); }
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      path(); ctx.strokeStyle = C.trackEdge; ctx.lineWidth = s.track.width * u + 2; ctx.stroke();
      path(); ctx.strokeStyle = C.track; ctx.lineWidth = s.track.width * u; ctx.stroke();
      /* start i meta: same obwódki */
      var st = p[0], en = p[p.length - 1];
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(X(st[0]), Y(st[1]), u * 0.3, 0, 7); ctx.strokeStyle = C.trackEdge; ctx.stroke();
      ctx.beginPath(); ctx.arc(X(en[0]), Y(en[1]), u * E.GOAL_R, 0, 7); ctx.strokeStyle = C.orange; ctx.stroke();

      var b = s.ball;

      /* cel ruchu w poziomie 3 */
      if (s.target) {
        ctx.save(); ctx.setLineDash([3, 4]); ctx.strokeStyle = C.text; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(X(s.target[0]), Y(s.target[1]), u * 0.22, 0, 7); ctx.stroke(); ctx.restore();
      }

      /* linie od uchwytów do kulki: tak „widać” współrzędne */
      var cross = s.cross == null ? 0.35 : s.cross;
      if (cross > 0) {
        ctx.save(); ctx.globalAlpha *= cross; ctx.setLineDash([4, 5]); ctx.lineWidth = 1.5;
        ctx.strokeStyle = C.orange; ctx.beginPath(); ctx.moveTo(X(b.x), Y(b.y)); ctx.lineTo(X(b.x), PAD.t + view.bh + 12); ctx.stroke();
        ctx.strokeStyle = C.sky; ctx.beginPath(); ctx.moveTo(X(b.x), Y(b.y)); ctx.lineTo(PAD.l - 12, Y(b.y)); ctx.stroke();
        ctx.restore();
      }

      /* szyny i uchwyty graczy */
      var ry = PAD.t + view.bh + 12, rx = PAD.l - 12;
      ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.strokeStyle = C.border;
      ctx.beginPath(); ctx.moveTo(X(0), ry); ctx.lineTo(X(E.W), ry); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(rx, Y(0)); ctx.lineTo(rx, Y(E.H)); ctx.stroke();
      rrect(X(b.x) - 11, ry - 5, 22, 10, 4); ctx.fillStyle = C.orange; ctx.fill();
      rrect(rx - 5, Y(b.y) - 11, 10, 22, 4); ctx.fillStyle = C.sky; ctx.fill();
      if (!s.grid) {
        ctx.font = '600 11px system-ui, sans-serif'; ctx.textBaseline = 'middle';
        ctx.fillStyle = C.orangeInk; ctx.textAlign = 'right';
        ctx.fillText(view.labels.x, X(E.W), ry + 18);
        ctx.save(); ctx.translate(rx - 18, Y(E.H)); ctx.rotate(-Math.PI / 2);
        ctx.fillStyle = C.skyInk; ctx.textAlign = 'right'; ctx.fillText(view.labels.y, 0, 0); ctx.restore();
      }

      /* kulka */
      ctx.beginPath(); ctx.arc(X(b.x), Y(b.y), u * 0.24, 0, 7);
      ctx.fillStyle = C.ball; ctx.fill();
      ctx.beginPath(); ctx.arc(X(b.x) - u * 0.07, Y(b.y) - u * 0.08, u * 0.07, 0, 7);
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill();
      if (s.fall) {
        ctx.beginPath(); ctx.arc(X(b.x), Y(b.y), u * (0.3 + 0.4 * (1 - s.fall)), 0, 7);
        ctx.strokeStyle = C.fall; ctx.globalAlpha *= s.fall; ctx.lineWidth = 2; ctx.stroke();
      }

      /* wpisywane współrzędne i GO (tylko w animacji) */
      if (s.coords) {
        ctx.globalAlpha = s.alpha == null ? 1 : s.alpha;
        /* prawy dolny róg: na torze „współrzędne” to puste miejsce, meta jest u góry */
        var bx = X(E.W) - 150, by = PAD.t + view.bh - 44;
        rrect(bx, by, 140, 34, 8); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = C.border; ctx.lineWidth = 1; ctx.stroke();
        ctx.font = '600 16px ui-monospace, Menlo, monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#0f1720'; ctx.fillText(s.coords.text, bx + 12, by + 17);
        rrect(bx + 92, by + 6, 40, 22, 6);
        ctx.strokeStyle = s.coords.go ? C.orange : C.border; ctx.lineWidth = s.coords.go ? 2 : 1; ctx.stroke();
        ctx.font = '700 12px system-ui, sans-serif'; ctx.textAlign = 'center';
        ctx.fillStyle = s.coords.go ? C.orangeInk : C.text; ctx.fillText('GO', bx + 112, by + 17);
      }
      ctx.restore();
    };

    view.resize = resize;
    resize();
    return view;
  }

  /* --- animacja na stronę główną ---------------------------------------- */

  var DEMO_TRACK = { width: 1.0, points: [[1, 2], [4, 2], [4, 6], [8, 2], [9, 2]] };
  var COORD_TRACK = E.TRACKS[3];
  var LOOP = 16;

  function ease(t) { return t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t); }

  /* Stan animacji w chwili t (sekundy). */
  function frame(t, texts) {
    t = t % LOOP;
    if (t < 8.6) {
      var L = E.length(DEMO_TRACK.points);
      var s = ease((t - 0.5) / 6.8) * L;
      var p = E.along(DEMO_TRACK.points, s);
      return {
        state: { track: DEMO_TRACK, ball: p, cross: 0.4, alpha: t > 8 ? 1 - (t - 8) / 0.6 : Math.min(1, t / 0.4) },
        caption: p.seg === 2 && s < L - 0.01 ? texts.diag : texts.l1
      };
    }
    var u = t - 8.6;
    var full = '(6, 4)', typed = full.slice(0, Math.max(0, Math.min(full.length, Math.floor((u - 1.0) / 0.2) + 1)));
    var m = ease((u - 3.0) / 1.8);
    return {
      state: {
        track: COORD_TRACK, ball: { x: 1 + 5 * m, y: 4 }, grid: ease(u / 0.6), cross: 0.4 + 0.6 * m,
        target: u > 2.2 && m < 1 ? [6, 4] : null,
        alpha: u > 6.9 ? 1 - (u - 6.9) / 0.5 : Math.min(1, u / 0.4),
        coords: { text: u < 1.0 ? '(' : typed, go: u > 2.2 && u < 3.2 }
      },
      caption: texts.l3
    };
  }

  function demo(canvas, caption, texts, playBtn) {
    var view = create(canvas, { labels: texts.labels });
    var t0 = null, acc = 0, running = false, visible = true, raf = 0;
    var reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function show(t) {
      var f = frame(t, texts);
      view.draw(f.state);
      if (caption.textContent !== f.caption) caption.textContent = f.caption;
    }
    function tick(now) {
      if (!running || !visible) { raf = 0; return; }
      if (t0 == null) t0 = now - acc * 1000;
      acc = (now - t0) / 1000;
      show(acc);
      raf = requestAnimationFrame(tick);
    }
    function start() { running = true; t0 = null; if (playBtn) playBtn.hidden = true; if (!raf) raf = requestAnimationFrame(tick); }

    if ('IntersectionObserver' in global) {
      new IntersectionObserver(function (es) {
        visible = es[es.length - 1].isIntersecting; /* przy szybkim przewijaniu przychodzi kilka wpisów */
        if (visible && running && !raf) { t0 = null; raf = requestAnimationFrame(tick); }
      }).observe(canvas);
    }
    global.addEventListener('resize', function () { view.resize(); show(acc); });

    if (reduced) {
      acc = 13.5; show(acc);              /* statyczna klatka: siatka i (6, 4) */
      if (playBtn) { playBtn.hidden = false; playBtn.onclick = start; }
    } else {
      acc = 1; show(acc);                 /* od razu pełna klatka, zanim sekcja wjedzie w widok */
      start();
    }
    return { frame: function (t) { acc = t; show(t); } };
  }

  global.OrthoView = { create: create, demo: demo, frame: frame };
})(window);
