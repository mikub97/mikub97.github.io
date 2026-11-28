/* solids.js — wspólny moduł rysujący bryły ze współrzędnych 3D.
 *
 * Jedno źródło prawdy dla WSZYSTKICH rysunków na stronie: nie ma tu ani jednego
 * obrazka i ani jednej biblioteki. Każda bryła to lista wierzchołków 3D, lista
 * krawędzi i lista ścian; SVG powstaje przez rzut równoległy.
 *
 * Zwykły <script> (bez ES modules), żeby strona otwierała się dwuklikiem
 * z dysku. W Node działa wszystko poza draw() — rysowanie dotyka DOM-u.
 */
(function (root) {
  'use strict';

  var PI = Math.PI;
  function rad(d) { return d * PI / 180; }
  function deg(r) { return r * 180 / PI; }

  /* ---------------- wektory ---------------- */
  var V = {
    sub: function (a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; },
    add: function (a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; },
    mul: function (a, k) { return [a[0] * k, a[1] * k, a[2] * k]; },
    dot: function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; },
    cross: function (a, b) {
      return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    },
    len: function (a) { return Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); },
    norm: function (a) { var l = V.len(a); return l === 0 ? [0, 0, 0] : V.mul(a, 1 / l); },
    mid: function (a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; },
    /* kąt między wektorami, w stopniach */
    angle: function (u, v) {
      var c = V.dot(u, v) / (V.len(u) * V.len(v));
      if (c > 1) c = 1; if (c < -1) c = -1;
      return deg(Math.acos(c));
    }
  };

  /* ---------------- kamera: rzut równoległy ----------------
   * yaw   — obrót bryły wokół pionu (oś z)
   * pitch — nachylenie kamery; dodatni = patrzymy z góry
   * ex/eu — poziom i pion ekranu, ed — kierunek patrzenia (większe = dalej)
   */
  function camera(yawDeg, pitchDeg) {
    var A = rad(yawDeg), P = rad(pitchDeg);
    var ca = Math.cos(A), sa = Math.sin(A), cp = Math.cos(P), sp = Math.sin(P);
    return {
      yaw: yawDeg, pitch: pitchDeg,
      ex: [ca, -sa, 0],
      eu: [sa * sp, ca * sp, cp],
      ed: [sa * cp, ca * cp, -sp]
    };
  }

  /* domyślny „widok z podręcznika”: widać ścianę przednią, prawą i górną,
   * a w sześcianie ABCDA₁B₁C₁D₁ schowany jest wierzchołek D */
  var VIEW = { yaw: -22, pitch: 14 };

  /* ---------------- bryły ---------------- */

  function vertexMap(names, pts) {
    var V2 = {};
    for (var i = 0; i < names.length; i++) V2[names[i]] = pts[i];
    return V2;
  }

  function finish(model) {
    var names = Object.keys(model.V), i;
    var c = [0, 0, 0];
    for (i = 0; i < names.length; i++) c = V.add(c, model.V[names[i]]);
    model.center = V.mul(c, 1 / names.length);
    var r = 0;
    for (i = 0; i < names.length; i++) r = Math.max(r, V.len(V.sub(model.V[names[i]], model.center)));
    if (model.extraRadius) r = Math.max(r, model.extraRadius);
    model.radius = r || 1;
    if (!model.view) model.view = { yaw: VIEW.yaw, pitch: VIEW.pitch };
    if (!model.E) model.E = [];
    if (!model.F) model.F = [];
    /* mapa krawędź → ściany, do wyznaczania linii przerywanych */
    model.edgeFaces = {};
    for (i = 0; i < model.E.length; i++) model.edgeFaces[key(model.E[i][0], model.E[i][1])] = [];
    for (i = 0; i < model.F.length; i++) {
      var f = model.F[i];
      for (var j = 0; j < f.length; j++) {
        var k = key(f[j], f[(j + 1) % f.length]);
        if (model.edgeFaces[k]) model.edgeFaces[k].push(i);
      }
    }
    return model;
  }

  function key(a, b) { return a < b ? a + '|' + b : b + '|' + a; }

  /* graniastosłup: podstawa jako lista [x,y] przeciwnie do ruchu wskazówek
   * patrząc z góry, nazwy A,B,C,… dla podstawy i A1,B1,… dla góry.
   * `skos` przesuwa górną podstawę w bok — tak powstaje graniastosłup POCHYŁY,
   * w którym ściany boczne są równoległobokami, a nie prostokątami. */
  function prism(base, h, names, extra, skos) {
    var n = base.length, i, pts = [], all = [];
    var sx = skos ? skos[0] : 0, sy = skos ? skos[1] : 0;
    for (i = 0; i < n; i++) { pts.push([base[i][0], base[i][1], 0]); all.push(names[i]); }
    for (i = 0; i < n; i++) { pts.push([base[i][0] + sx, base[i][1] + sy, h]); all.push(names[i] + '1'); }
    var E = [], F = [], bottom = [], top = [];
    for (i = 0; i < n; i++) {
      var a = names[i], b = names[(i + 1) % n];
      E.push([a, b]);                 /* krawędzie podstawy */
      E.push([a + '1', b + '1']);     /* krawędzie górne */
      E.push([a, a + '1']);           /* krawędzie boczne */
      F.push([a, b, b + '1', a + '1']);
      bottom.push(names[n - 1 - i]);  /* odwrócona kolejność: normalna w dół */
      top.push(names[i] + '1');
    }
    var m = { kind: 'poly', V: vertexMap(all, pts), E: E, F: [bottom].concat(F, [top]) };
    m.baseFace = names.slice();
    m.topFace = top;
    if (extra) for (var k in extra) if (extra.hasOwnProperty(k)) m[k] = extra[k];
    return finish(m);
  }

  /* ostrosłup: podstawa + wierzchołek S */
  function pyramid(base, h, names, extra) {
    var n = base.length, i, pts = [], all = [];
    for (i = 0; i < n; i++) { pts.push([base[i][0], base[i][1], 0]); all.push(names[i]); }
    pts.push([0, 0, h]); all.push('S');
    var E = [], F = [], bottom = [];
    for (i = 0; i < n; i++) {
      var a = names[i], b = names[(i + 1) % n];
      E.push([a, b]);
      E.push([a, 'S']);
      F.push([a, b, 'S']);
      bottom.push(names[n - 1 - i]);
    }
    var m = { kind: 'poly', V: vertexMap(all, pts), E: E, F: [bottom].concat(F) };
    m.baseFace = names.slice();
    m.apex = 'S';
    if (extra) for (var k in extra) if (extra.hasOwnProperty(k)) m[k] = extra[k];
    return finish(m);
  }

  function sqBase(a, b) {           /* prostokąt a×b wyśrodkowany */
    b = (b === undefined) ? a : b;
    return [[-a / 2, -b / 2], [a / 2, -b / 2], [a / 2, b / 2], [-a / 2, b / 2]];
  }
  function triBase(a) {             /* trójkąt równoboczny, AB z przodu */
    var ht = a * Math.sqrt(3) / 2;
    return [[-a / 2, -ht / 3], [a / 2, -ht / 3], [0, 2 * ht / 3]];
  }
  function hexBase(a) {             /* sześciokąt foremny, AB z przodu */
    var out = [], i, ang;
    for (i = 0; i < 6; i++) { ang = rad(240 + 60 * i); out.push([a * Math.cos(ang), a * Math.sin(ang)]); }
    return out;
  }

  var ABCD = ['A', 'B', 'C', 'D'];
  var ABC = ['A', 'B', 'C'];
  var ABCDEF = ['A', 'B', 'C', 'D', 'E', 'F'];

  var build = {
    szescian: function (a) { return prism(sqBase(a, a), a, ABCD, { dims: { a: a } }); },
    prostopadloscian: function (a, b, c) { return prism(sqBase(a, b), c, ABCD, { dims: { a: a, b: b, c: c } }); },
    graniastoslup3: function (a, h) { return prism(triBase(a), h, ABC, { dims: { a: a, h: h } }); },
    graniastoslup4: function (a, h) { return prism(sqBase(a, a), h, ABCD, { dims: { a: a, h: h } }); },
    graniastoslup6: function (a, h) { return prism(hexBase(a), h, ABCDEF, { dims: { a: a, h: h } }); },
    graniastoslupPochyly: function (a, h, skos) {
      return prism(sqBase(a, a), h, ABCD, { dims: { a: a, h: h, skos: skos }, pochyly: true }, [skos, 0]);
    },
    ostroslup3: function (a, h) { return pyramid(triBase(a), h, ABC, { dims: { a: a, h: h } }); },
    ostroslup4: function (a, h) { return pyramid(sqBase(a, a), h, ABCD, { dims: { a: a, h: h } }); },
    czworoscian: function (a) { return pyramid(triBase(a), a * Math.sqrt(2 / 3), ABC, { dims: { a: a } }); },
    walec: function (r, h) {
      return finish({ kind: 'walec', r: r, h: h, V: { Oo: [0, 0, 0], Og: [0, 0, h] }, extraRadius: Math.sqrt(r * r + h * h / 4) });
    },
    stozek: function (r, h) {
      return finish({ kind: 'stozek', r: r, h: h, V: { Oo: [0, 0, 0], S: [0, 0, h] }, extraRadius: Math.sqrt(r * r + h * h / 4) });
    },
    kula: function (r) {
      return finish({ kind: 'kula', r: r, V: { Oo: [0, 0, 0] }, extraRadius: r });
    }
  };

  function make(type) {
    var fn = build[type];
    if (!fn) throw new Error('nieznana bryła: ' + type);
    return fn.apply(null, Array.prototype.slice.call(arguments, 1));
  }

  /* ---------------- rzut ---------------- */

  /* Zwraca { P:{nazwa:{x,y,d}}, scale, cam } w układzie SVG (y rośnie w dół). */
  function projectModel(model, cam, box, extraPoints) {
    var w = box.w, h = box.h, pad = box.pad === undefined ? 30 : box.pad;
    var scale = (Math.min(w, h) / 2 - pad) / model.radius;
    var cx = w / 2, cy = h / 2;
    var P = {}, name;
    function put(name, p) {
      var q = V.sub(p, model.center);
      P[name] = {
        x: cx + scale * V.dot(q, cam.ex),
        y: cy - scale * V.dot(q, cam.eu),
        d: V.dot(q, cam.ed),
        p: p
      };
    }
    for (name in model.V) if (model.V.hasOwnProperty(name)) put(name, model.V[name]);
    if (extraPoints) for (name in extraPoints) if (extraPoints.hasOwnProperty(name)) put(name, extraPoints[name]);
    return { P: P, scale: scale, cam: cam, cx: cx, cy: cy, model: model };
  }

  /* normalna ściany (na zewnątrz, bo wierzchołki są przeciwnie do wskazówek
   * zegara patrząc z zewnątrz) */
  function faceNormal(model, face) {
    var a = model.V[face[0]], b = model.V[face[1]], c = model.V[face[2]];
    return V.cross(V.sub(b, a), V.sub(c, a));
  }

  function faceIsVisible(model, face, cam) {
    return V.dot(faceNormal(model, face), cam.ed) < 0;
  }

  /* Bryły są wypukłe, więc krawędź jest niewidoczna dokładnie wtedy, gdy
   * wszystkie ściany, do których należy, są odwrócone tyłem. */
  function hiddenEdges(model, cam) {
    var out = [], i, j, faces, hidden;
    for (i = 0; i < model.E.length; i++) {
      faces = model.edgeFaces[key(model.E[i][0], model.E[i][1])] || [];
      if (!faces.length) continue;
      hidden = true;
      for (j = 0; j < faces.length; j++) {
        if (faceIsVisible(model, model.F[faces[j]], cam)) { hidden = false; break; }
      }
      if (hidden) out.push(model.E[i]);
    }
    return out;
  }

  function isHiddenEdge(model, cam, a, b) {
    var hid = hiddenEdges(model, cam), i;
    for (i = 0; i < hid.length; i++) if (key(hid[i][0], hid[i][1]) === key(a, b)) return true;
    return false;
  }

  /* pary wierzchołków, które w rzucie zlewają się w jeden punkt */
  function overlaps(model, cam, box, minDist) {
    var pr = projectModel(model, cam, box || { w: 300, h: 300 });
    var names = Object.keys(model.V), out = [], i, j, a, b, dx, dy;
    minDist = minDist || 14;
    for (i = 0; i < names.length; i++) {
      for (j = i + 1; j < names.length; j++) {
        a = pr.P[names[i]]; b = pr.P[names[j]];
        dx = a.x - b.x; dy = a.y - b.y;
        if (Math.sqrt(dx * dx + dy * dy) < minDist) out.push([names[i], names[j]]);
      }
    }
    return out;
  }

  /* ---------------- geometria pomocnicza do zadań ---------------- */

  /* punkty na łuku kąta ABC, w 3D, żeby łuk leżał w płaszczyźnie kąta */
  function arcPoints(a, b, c, r, n) {
    var u = V.norm(V.sub(a, b)), v = V.norm(V.sub(c, b)), out = [], i, t, s, ang;
    ang = rad(V.angle(u, v));
    n = n || 16;
    if (ang < 1e-9) return [V.add(b, V.mul(u, r))];
    for (i = 0; i <= n; i++) {
      t = i / n;
      /* interpolacja sferyczna między u i v */
      s = Math.sin(ang);
      var w = V.add(V.mul(u, Math.sin((1 - t) * ang) / s), V.mul(v, Math.sin(t * ang) / s));
      out.push(V.add(b, V.mul(V.norm(w), r)));
    }
    return out;
  }

  /* rzut punktu p na płaszczyznę przez q o normalnej n */
  function projectOnPlane(p, q, n) {
    var nn = V.norm(n);
    return V.sub(p, V.mul(nn, V.dot(V.sub(p, q), nn)));
  }

  /* kąt między prostą (wektor u) a płaszczyzną o normalnej n */
  function angleLinePlane(u, n) {
    var c = Math.abs(V.dot(V.norm(u), V.norm(n)));
    if (c > 1) c = 1;
    return deg(Math.asin(c));
  }

  /* kąt dwuścienny przy krawędzi e1e2 między półpłaszczyznami z punktami p i q */
  function dihedral(e1, e2, p, q) {
    var e = V.norm(V.sub(e2, e1));
    var u = V.sub(p, e1); u = V.sub(u, V.mul(e, V.dot(u, e)));
    var v = V.sub(q, e1); v = V.sub(v, V.mul(e, V.dot(v, e)));
    return V.angle(u, v);
  }

  /* ---------------- krzywe brył obrotowych ----------------
   * Wszystko liczone z współrzędnych 3D: okręgi są próbkowane i rzutowane,
   * więc obracają się razem z resztą i same dzielą się na część widoczną
   * i zasłoniętą.
   */
  function ringPoints(r, z, n) {
    var out = [], i, t;
    n = n || 72;
    for (i = 0; i < n; i++) { t = 2 * PI * i / n; out.push([r * Math.cos(t), r * Math.sin(t), z]); }
    return out;
  }

  /* dzieli zamknięty pierścień na kawałki ciągłe i przerywane */
  function splitRing(pts, isHidden) {
    var segs = [], cur = null, i, hid;
    for (i = 0; i <= pts.length; i++) {
      var p = pts[i % pts.length];
      hid = isHidden(p);
      if (!cur || cur.hidden !== hid) {
        if (cur) { cur.pts.push(p); segs.push(cur); }
        cur = { hidden: hid, pts: [p] };
      } else cur.pts.push(p);
    }
    if (cur) segs.push(cur);
    return segs;
  }

  function rotationalCurves(model, cam) {
    var r = model.r, h = model.h || 0, segs = [], lines = [], i;
    var capTopVisible = cam.ed[2] < 0;      /* patrzymy z góry → widać górną pokrywę */
    var capBottomVisible = cam.ed[2] > 0;

    if (model.kind === 'walec') {
      var bottom = ringPoints(r, 0), top = ringPoints(r, h);
      segs = segs.concat(splitRing(bottom, function (p) {
        return !capBottomVisible && (p[0] * cam.ed[0] + p[1] * cam.ed[1]) > 0;
      }));
      segs = segs.concat(splitRing(top, function (p) {
        return !capTopVisible && (p[0] * cam.ed[0] + p[1] * cam.ed[1]) > 0;
      }));
      /* tworzące na zarysie: promień prostopadły do kierunku patrzenia */
      var th = Math.atan2(-cam.ed[0], cam.ed[1]);
      for (i = 0; i < 2; i++) {
        var t = th + i * PI, px = r * Math.cos(t), py = r * Math.sin(t);
        lines.push({ a: [px, py, 0], b: [px, py, h], hidden: false });
      }
    } else if (model.kind === 'stozek') {
      var base = ringPoints(r, 0);
      segs = segs.concat(splitRing(base, function (p) {
        if (capBottomVisible) return false;
        return (h * (p[0] * cam.ed[0] + p[1] * cam.ed[1]) + r * cam.ed[2]) > 0;
      }));
      /* tworzące na zarysie: normalna stożka prostopadła do kierunku patrzenia */
      var R = Math.sqrt(cam.ed[0] * cam.ed[0] + cam.ed[1] * cam.ed[1]);
      var K = -r * cam.ed[2] / h, phi = Math.atan2(cam.ed[1], cam.ed[0]);
      if (R > 1e-9 && Math.abs(K / R) <= 1) {
        var da = Math.acos(K / R);
        for (i = 0; i < 2; i++) {
          var tt = phi + (i ? -da : da);
          lines.push({ a: [r * Math.cos(tt), r * Math.sin(tt), 0], b: [0, 0, h], hidden: false });
        }
      }
    } else if (model.kind === 'kula') {
      /* zarys: okrąg w płaszczyźnie prostopadłej do patrzenia, z bazy ekranu */
      var sil = [], n = 72;
      for (i = 0; i < n; i++) {
        var a = 2 * PI * i / n;
        sil.push(V.add(V.mul(cam.ex, r * Math.cos(a)), V.mul(cam.eu, r * Math.sin(a))));
      }
      segs.push({ hidden: false, pts: sil.concat([sil[0]]) });
      /* równik: tylna połowa przerywana */
      segs = segs.concat(splitRing(ringPoints(r, 0), function (p) {
        return V.dot(p, cam.ed) > 0;
      }));
    }
    return { segs: segs, lines: lines };
  }

  /* ---------------- rysowanie (tylko przeglądarka) ---------------- */

  var NS = 'http://www.w3.org/2000/svg';
  var SUB = { '1': '₁', '2': '₂' };

  function label(name) {
    return name.replace(/([A-Z])(\d)/, function (m, L, d) { return L + (SUB[d] || d); });
  }

  function el(tag, attrs) {
    var e = document.createElementNS(NS, tag), k;
    if (attrs) for (k in attrs) if (attrs.hasOwnProperty(k)) e.setAttribute(k, attrs[k]);
    return e;
  }

  function polyline(pts, cls) {
    var d = '', i;
    for (i = 0; i < pts.length; i++) d += (i ? ' L' : 'M') + pts[i].x.toFixed(2) + ' ' + pts[i].y.toFixed(2);
    return el('path', { d: d, class: cls, fill: 'none' });
  }

  function distToSeg(px, py, a, b) {
    var dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy;
    var t = L === 0 ? 0 : ((px - a.x) * dx + (py - a.y) * dy) / L;
    if (t < 0) t = 0; if (t > 1) t = 1;
    var qx = a.x + t * dx, qy = a.y + t * dy;
    return Math.sqrt((px - qx) * (px - qx) + (py - qy) * (py - qy));
  }

  /* draw(host, model, opts) → uchwyt
   * opts:
   *   w,h          rozmiar viewBox (domyślnie 300×300)
   *   rotate       czy można obracać palcem/myszą (domyślnie true)
   *   labels       czy pisać litery wierzchołków (domyślnie true)
   *   extra        dodatkowe punkty 3D, np. {O:[x,y,z]}
   *   segments     dodatkowe odcinki do wskazywania: [['A','C1'],…]
   *   highlight    [{seg:['A','C1'], cls:'hl'},…] albo [['A','C1'],…]
   *   arc          ['C1','A','C'] — łuk kąta, wierzchołek w środku
   *   plane        ['A','B','C','D'] — zacieniowana płaszczyzna
   *   pick         'edge' | 'vertex' | 'both' | null
   *   onPick       funkcja({kind:'edge'|'vertex', id, a, b})
   */
  function draw(host, model, opts) {
    opts = opts || {};
    var box = { w: opts.w || 300, h: opts.h || 300, pad: opts.pad === undefined ? 30 : opts.pad };
    var cam = camera(
      opts.yaw === undefined ? model.view.yaw : opts.yaw,
      opts.pitch === undefined ? model.view.pitch : opts.pitch
    );
    var svg = el('svg', {
      viewBox: '0 0 ' + box.w + ' ' + box.h,
      class: 'solid' + (opts.rotate === false ? '' : ' grab'),
      role: 'img'
    });
    if (opts.aria) svg.setAttribute('aria-label', opts.aria);
    var gPlane = el('g'), gHidden = el('g'), gVisible = el('g'), gCon = el('g'),
        gLab = el('g'), gHit = el('g', { class: 'hit' });
    svg.appendChild(gPlane); svg.appendChild(gHidden); svg.appendChild(gVisible);
    svg.appendChild(gCon); svg.appendChild(gLab); svg.appendChild(gHit);
    host.innerHTML = '';
    host.appendChild(svg);

    /* W stanie trzymamy tylko obrót. Podświetlenia, łuk i płaszczyzna są
     * czytane z `opts` przy każdym rysowaniu, żeby strona mogła je zmieniać
     * w locie (np. dopisać odcinek po dobrej odpowiedzi) i nie rozjechać się
     * z kopią sprzed chwili. */
    var state = { yaw: cam.yaw, pitch: cam.pitch };
    var pr = null;

    function normHl(h) {
      if (!h) return [];
      return h.map(function (x) { return x.seg ? x : { seg: x, cls: 'hl' }; });
    }

    function clear(g) { while (g.firstChild) g.removeChild(g.firstChild); }

    function render() {
      var c = camera(state.yaw, state.pitch);
      var jpx = naPiksel();
      /* Litery wierzchołków mają być czytelne niezależnie od tego, jak duży
       * jest rysunek na ekranie: rozmiar i odsunięcie podajemy w pikselach
       * ekranu i przeliczamy na jednostki viewBox. Margines rośnie razem
       * z nimi, więc etykieta nigdy nie wychodzi poza ramkę. */
      var fontU = 13 * jpx, offU = 13 * jpx;
      var boxR = {
        w: box.w, h: box.h,
        pad: opts.labels === false ? box.pad : Math.max(box.pad, 26 * jpx)
      };
      pr = projectModel(model, c, boxR, opts.extra);
      var P = pr.P, i, j;
      clear(gPlane); clear(gHidden); clear(gVisible); clear(gCon); clear(gLab); clear(gHit);

      if (opts.plane) {
        var d = '';
        for (i = 0; i < opts.plane.length; i++) {
          var q = P[opts.plane[i]];
          d += (i ? ' L' : 'M') + q.x.toFixed(2) + ' ' + q.y.toFixed(2);
        }
        gPlane.appendChild(el('path', { d: d + ' Z', class: 'plane' }));
      }

      svg.style.setProperty('--kreska', (1.9 * jpx).toFixed(2));
      if (model.kind === 'poly') {
        var hid = {}, hidList = hiddenEdges(model, c);
        for (i = 0; i < hidList.length; i++) hid[key(hidList[i][0], hidList[i][1])] = true;
        for (i = 0; i < model.E.length; i++) {
          var a = model.E[i][0], b = model.E[i][1];
          var line = el('line', {
            x1: P[a].x.toFixed(2), y1: P[a].y.toFixed(2),
            x2: P[b].x.toFixed(2), y2: P[b].y.toFixed(2),
            class: 'edge'
          });
          if (hid[key(a, b)]) { line.setAttribute('class', 'edge hidden-edge'); gHidden.appendChild(line); }
          else gVisible.appendChild(line);
        }
      } else {
        var cu = rotationalCurves(model, c);
        for (i = 0; i < cu.segs.length; i++) {
          var pts = cu.segs[i].pts.map(function (p) {
            var q = V.sub(p, model.center);
            return { x: pr.cx + pr.scale * V.dot(q, c.ex), y: pr.cy - pr.scale * V.dot(q, c.eu) };
          });
          (cu.segs[i].hidden ? gHidden : gVisible)
            .appendChild(polyline(pts, 'edge' + (cu.segs[i].hidden ? ' hidden-edge' : '')));
        }
        for (i = 0; i < cu.lines.length; i++) {
          var s = cu.lines[i];
          var pa = V.sub(s.a, model.center), pb = V.sub(s.b, model.center);
          gVisible.appendChild(el('line', {
            x1: (pr.cx + pr.scale * V.dot(pa, c.ex)).toFixed(2),
            y1: (pr.cy - pr.scale * V.dot(pa, c.eu)).toFixed(2),
            x2: (pr.cx + pr.scale * V.dot(pb, c.ex)).toFixed(2),
            y2: (pr.cy - pr.scale * V.dot(pb, c.eu)).toFixed(2),
            class: 'edge'
          }));
        }
      }

      /* odcinki konstrukcyjne: przekątne, rzuty, podświetlenia */
      var hls = normHl(opts.highlight);
      for (i = 0; i < hls.length; i++) {
        var hl = hls[i], s0 = P[hl.seg[0]], s1 = P[hl.seg[1]];
        if (!s0 || !s1) continue;
        gCon.appendChild(el('line', {
          x1: s0.x.toFixed(2), y1: s0.y.toFixed(2), x2: s1.x.toFixed(2), y2: s1.y.toFixed(2),
          class: hl.cls
        }));
      }

      /* łuk kąta */
      if (opts.arc) {
        var arcs = (opts.arc[0] && opts.arc[0].at) ? opts.arc : [{ at: opts.arc, cls: 'arc' }];
        for (i = 0; i < arcs.length; i++) {
          var t = arcs[i].at;
          if (!P[t[0]] || !P[t[1]] || !P[t[2]]) continue;
          var rr = Math.min(
            V.len(V.sub(P[t[0]].p, P[t[1]].p)),
            V.len(V.sub(P[t[2]].p, P[t[1]].p))
          ) * (arcs[i].r || 0.3);
          var ap = arcPoints(P[t[0]].p, P[t[1]].p, P[t[2]].p, rr).map(function (p) {
            var q = V.sub(p, model.center);
            return { x: pr.cx + pr.scale * V.dot(q, c.ex), y: pr.cy - pr.scale * V.dot(q, c.eu) };
          });
          gCon.appendChild(polyline(ap, arcs[i].cls || 'arc'));
        }
      }

      /* wierzchołki, kropki i litery — z rozsuwaniem nakładających się */
      if (opts.labels !== false) {
        var names = Object.keys(P), taken = [];
        for (i = 0; i < names.length; i++) {
          var n = names[i], p = P[n];
          if (opts.hideLabels && opts.hideLabels.indexOf(n) >= 0) continue;
          gLab.appendChild(el('circle', { cx: p.x.toFixed(2), cy: p.y.toFixed(2), r: (2.6 * jpx).toFixed(2), class: 'vtx' }));
          /* kierunek etykiety: na zewnątrz od środka rysunku */
          var vx = p.x - pr.cx, vy = p.y - pr.cy, L = Math.sqrt(vx * vx + vy * vy) || 1;
          vx /= L; vy /= L;
          var off = offU, lx = p.x + vx * off, ly = p.y + vy * off;
          /* jeśli miejsce zajęte przez inną etykietę — odsuń prostopadle */
          for (j = 0; j < taken.length; j++) {
            var dd = Math.sqrt((lx - taken[j].x) * (lx - taken[j].x) + (ly - taken[j].y) * (ly - taken[j].y));
            if (dd < fontU * 1.15) { lx += -vy * fontU * 1.15; ly += vx * fontU * 1.15; break; }
          }
          taken.push({ x: lx, y: ly });
          var far = Math.sqrt((lx - p.x) * (lx - p.x) + (ly - p.y) * (ly - p.y));
          if (far > offU * 1.3) {   /* etykieta odsunięta — dorysuj linię odniesienia */
            gLab.appendChild(el('line', {
              x1: p.x.toFixed(2), y1: p.y.toFixed(2),
              x2: (p.x + (lx - p.x) * 0.72).toFixed(2), y2: (p.y + (ly - p.y) * 0.72).toFixed(2),
              class: 'leader'
            }));
          }
          var tx = el('text', {
            x: lx.toFixed(2), y: (ly + fontU * 0.33).toFixed(2), class: 'vlab',
            'font-size': fontU.toFixed(1)
          });
          tx.textContent = label(n);
          gLab.appendChild(tx);
        }
      }

      /* wierzchołki wskazane przez ucznia */
      if (opts.wybrane) {
        for (i = 0; i < opts.wybrane.length; i++) {
          var wv = P[opts.wybrane[i]];
          if (!wv) continue;
          gCon.appendChild(el('circle', { cx: wv.x.toFixed(2), cy: wv.y.toFixed(2), r: (6.5 * jpx).toFixed(2), class: 'sel' }));
        }
      }

      /* warstwa trafień: duże niewidoczne pola na krawędziach i wierzchołkach */
      if (opts.pick) {
        var segs = pickSegments(), vs = Object.keys(P), jp = naPiksel();
        if (opts.pick === 'edge' || opts.pick === 'both') {
          for (i = 0; i < segs.length; i++) {
            var sa = P[segs[i][0]], sb = P[segs[i][1]];
            if (!sa || !sb) continue;
            gHit.appendChild(el('line', {
              x1: sa.x.toFixed(2), y1: sa.y.toFixed(2), x2: sb.x.toFixed(2), y2: sb.y.toFixed(2),
              class: 'hit-seg', 'stroke-width': (PROG_KRAWEDZ_PX * jp).toFixed(1),
              'data-id': segs[i][0] + segs[i][1]
            }));
          }
        }
        if (opts.pick === 'vertex' || opts.pick === 'both') {
          for (i = 0; i < vs.length; i++) {
            gHit.appendChild(el('circle', {
              cx: P[vs[i]].x.toFixed(2), cy: P[vs[i]].y.toFixed(2),
              r: (PROG_WIERZCHOLEK_PX * jp).toFixed(1),
              class: 'hit-vtx', 'data-id': vs[i]
            }));
          }
        }
      }
    }

    /* Ile jednostek viewBox wypada na jeden piksel ekranu. Na telefonie rysunek
     * jest wyświetlany mniejszy niż viewBox, więc próg trafienia podany
     * w pikselach musi być przeliczony — inaczej w wierzchołek nie da się trafić. */
    function naPiksel() {
      var r = svg.getBoundingClientRect();
      if (!r.width || r.width < 10) return 1;
      return box.w / r.width;
    }
    var PROG_WIERZCHOLEK_PX = 26, PROG_KRAWEDZ_PX = 24;

    function pickSegments() {
      if (opts.segments) return opts.segments;
      return model.E;
    }

    /* ---- obrót palcem i myszą (Pointer Events: jeden kod na oba) ---- */
    var drag = null;
    function pt(ev) {
      var r = svg.getBoundingClientRect();
      return {
        x: (ev.clientX - r.left) / r.width * box.w,
        y: (ev.clientY - r.top) / r.height * box.h
      };
    }
    svg.addEventListener('pointerdown', function (ev) {
      drag = { x: ev.clientX, y: ev.clientY, yaw: state.yaw, pitch: state.pitch, moved: 0, at: pt(ev) };
      if (svg.setPointerCapture) { try { svg.setPointerCapture(ev.pointerId); } catch (e) {} }
    });
    svg.addEventListener('pointermove', function (ev) {
      if (!drag) return;
      var dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
      drag.moved = Math.max(drag.moved, Math.abs(dx) + Math.abs(dy));
      if (opts.rotate === false || drag.moved < 6) return;
      ev.preventDefault();
      state.yaw = drag.yaw - dx * 0.5;
      state.pitch = Math.max(-72, Math.min(72, drag.pitch + dy * 0.4));
      if (Math.abs(state.pitch) < 5) state.pitch = state.pitch >= 0 ? 5 : -5;
      render();
    });
    function up(ev) {
      if (!drag) return;
      var wasTap = drag.moved < 6, where = drag.at;
      drag = null;
      if (wasTap && opts.pick && opts.onPick) {
        var hit = nearest(where.x, where.y);
        if (hit) opts.onPick(hit);
      }
      if (wasTap && opts.onTap) opts.onTap(ev);
    }
    svg.addEventListener('pointerup', up);
    svg.addEventListener('pointercancel', function () { drag = null; });

    /* najbliższy cel w metryce ekranowej — nie kolejność w DOM-ie */
    function nearest(x, y) {
      var P = pr.P, best = null, i, d, jp = naPiksel();
      var progV = PROG_WIERZCHOLEK_PX * jp, progE = PROG_KRAWEDZ_PX * jp;
      if (opts.pick === 'vertex' || opts.pick === 'both') {
        var vs = Object.keys(P);
        for (i = 0; i < vs.length; i++) {
          d = Math.sqrt((x - P[vs[i]].x) * (x - P[vs[i]].x) + (y - P[vs[i]].y) * (y - P[vs[i]].y));
          if (d < progV && (!best || d < best.d)) best = { kind: 'vertex', id: vs[i], d: d };
        }
        if (best) return best;
      }
      if (opts.pick === 'edge' || opts.pick === 'both') {
        var segs = pickSegments(), kand = [];
        for (i = 0; i < segs.length; i++) {
          if (!P[segs[i][0]] || !P[segs[i][1]]) continue;
          d = distToSeg(x, y, P[segs[i][0]], P[segs[i][1]]);
          if (d < progE) kand.push({ kind: 'edge', id: segs[i][0] + segs[i][1], a: segs[i][0], b: segs[i][1], d: d });
        }
        kand.sort(function (p1, p2) { return p1.d - p2.d; });
        if (kand.length) {
          best = kand[0];
          /* Dwa odcinki krzyżują się w rzucie (np. przekątne podstawy w środku
           * ściany). Zgadywanie, który uczeń miał na myśli, byłoby nieuczciwe —
           * lepiej powiedzieć, że trzeba stuknąć dalej od przecięcia. */
          if (kand.length > 1 && (kand[1].d - kand[0].d) < 4 * jp) {
            best.niejednoznaczne = [kand[0], kand[1]];
          }
        }
      }
      return best;
    }

    render();

    return {
      svg: svg,
      model: model,
      render: render,
      reset: function () { state.yaw = model.view.yaw; state.pitch = model.view.pitch; render(); },
      rotateTo: function (yaw, pitch) { state.yaw = yaw; state.pitch = pitch; render(); },
      setHighlight: function (h) { opts.highlight = h || []; render(); },
      addHighlight: function (seg, cls) {
        opts.highlight = normHl(opts.highlight);
        opts.highlight.push({ seg: seg, cls: cls || 'hl' });
        render();
      },
      setArc: function (a) { opts.arc = a; render(); },
      setPlane: function (p) { opts.plane = p; render(); },
      opts: opts,
      state: state
    };
  }

  root.Stereo = root.Stereo || {};
  root.Stereo.V = V;
  root.Stereo.Solids = {
    V: V, camera: camera, VIEW: VIEW, make: make, build: build,
    prism: prism, pyramid: pyramid, sqBase: sqBase, triBase: triBase, hexBase: hexBase,
    projectModel: projectModel, faceNormal: faceNormal, faceIsVisible: faceIsVisible,
    hiddenEdges: hiddenEdges, isHiddenEdge: isHiddenEdge, overlaps: overlaps,
    arcPoints: arcPoints, projectOnPlane: projectOnPlane, angleLinePlane: angleLinePlane,
    dihedral: dihedral, rotationalCurves: rotationalCurves, ringPoints: ringPoints,
    label: label, key: key, draw: draw, rad: rad, deg: deg
  };
})(typeof window !== 'undefined' ? window : global);

if (typeof module !== 'undefined' && module.exports) {
  module.exports = (typeof window !== 'undefined' ? window : global).Stereo.Solids;
}
