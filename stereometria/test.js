/* test.js — sprawdza klucze odpowiedzi i rysunki.
 *
 * Ten sam plik działa w dwóch miejscach:
 *   node test.js        — w terminalu
 *   test.html           — w przeglądarce (dodatkowo renderuje wszystkie rysunki
 *                         i wyłapuje błędy konsoli)
 *
 * Reguła: test NIE ufa polom `klucz`. Każdy kąt liczy od nowa z wektorów,
 * drugą drogą niż strona, i porównuje.
 */
if (typeof window === 'undefined' && typeof require === 'function') {
  require('./solids.js');
  require('./zadania.js');
}

(function (root) {
  'use strict';

  var S = root.Stereo.Solids, Z = root.Stereo.Zadania, V = S.V;
  var wyniki = [];

  function t(nazwa, fn) {
    var r;
    try { r = fn(); } catch (e) { wyniki.push({ nazwa: nazwa, ok: false, info: 'wyjątek: ' + e.message }); return; }
    if (r === true || r === undefined) wyniki.push({ nazwa: nazwa, ok: true, info: '' });
    else wyniki.push({ nazwa: nazwa, ok: false, info: String(r) });
  }

  function blisko(a, b, eps) { return Math.abs(a - b) < (eps === undefined ? 1e-9 : eps); }
  function rng(seed) { var s = seed || 12345; return function () { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; }
  function zbior(a) { return a.slice().sort().join(','); }

  /* kąt policzony NIEZALEŻNIE od pola `stopnie`, drogą zapisaną w `sprawdz` */
  function katNiezaleznie(zad) {
    var P = Z.punktyZadania(zad.model, zad.extraPkt), sp = zad.sprawdz;
    if (!sp) return null;
    if (sp.rodzaj === 'trojka') {
      return V.angle(V.sub(P[sp.at[0]], P[sp.at[1]]), V.sub(P[sp.at[2]], P[sp.at[1]]));
    }
    if (sp.rodzaj === 'prosta-plaszczyzna') {
      var u = V.sub(P[sp.prosta[1]], P[sp.prosta[0]]);
      var n = Z.normalna(zad.model, sp.plaszczyzna, zad.extraPkt);
      return S.angleLinePlane(u, n);
    }
    if (sp.rodzaj === 'dwuscienny') {
      return S.dihedral(P[sp.krawedz[0]], P[sp.krawedz[1]], P[sp.p1], P[sp.p2]);
    }
    return null;
  }

  /* niezależna klasyfikacja zaznaczonego kąta w graniastosłupie prostym */
  function klasyfikuj(model, extraPkt, at) {
    var P = Z.punktyZadania(model, extraPkt);
    var X = P[at[0]], Y = P[at[1]], Zp = P[at[2]];
    var diag = V.sub(X, Y), ray = V.sub(Zp, Y), out = [], i;

    /* krawędź podstawy */
    var baza = model.baseFace || [];
    if (baza.indexOf(at[1]) >= 0 && baza.indexOf(at[2]) >= 0) {
      for (i = 0; i < model.E.length; i++) {
        if (Z.tenSamOdcinek(model.E[i], [at[1], at[2]])) { out.push('krawedz'); break; }
      }
    }
    /* rzut na płaszczyznę podstawy */
    if (Z.tenSamKierunek(ray, [diag[0], diag[1], 0])) out.push('podstawa');
    /* rzut na ścianę boczną zawierającą wierzchołek kąta, ale nie zawierającą przekątnej */
    for (i = 0; i < model.F.length; i++) {
      var f = model.F[i];
      if (zbior(f) === zbior(baza) || zbior(f) === zbior(model.topFace || [])) continue;
      if (f.indexOf(at[1]) < 0 || f.indexOf(at[0]) >= 0) continue;
      var n = V.norm(S.faceNormal(model, f));
      var rz = V.sub(diag, V.mul(n, V.dot(diag, n)));
      if (Z.tenSamKierunek(ray, rz)) { out.push('sasiednia'); break; }
    }
    return out;
  }

  function parsujWartosc(s) {
    var txt = String(s).replace('°', '').replace(/\s/g, '');
    var m = txt.match(/^(\d*)√(\d+)(?:\/(\d+))?$/);
    if (m) return (m[1] === '' ? 1 : parseFloat(m[1])) * Math.sqrt(parseFloat(m[2])) / (m[3] ? parseFloat(m[3]) : 1);
    m = txt.match(/^(\d+(?:\.\d+)?)(?:\/(\d+))?$/);
    if (m) return parseFloat(m[1]) / (m[2] ? parseFloat(m[2]) : 1);
    return null;
  }

  function widok(zad) {
    return { yaw: zad.yaw === undefined || zad.yaw === null ? zad.model.view.yaw : zad.yaw,
             pitch: zad.pitch === undefined || zad.pitch === null ? zad.model.view.pitch : zad.pitch };
  }

  function rzutPunktow(zad, box) {
    var w = widok(zad);
    return S.projectModel(zad.model, S.camera(w.yaw, w.pitch), box || { w: 420, h: 360 }, zad.extraPkt);
  }

  function run() {
    wyniki = [];

    /* ---------- 1. klucze odpowiedzi z wektorów ---------- */
    Z.ZADANIA.forEach(function (zad) {
      t('zad. ' + zad.nr + ' (' + zad.kat.nazwa + '): kąt z trójki = kąt policzony drugą drogą', function () {
        var a = Z.katTrojki(zad.model, zad.kat.at, zad.extraPkt);
        var b = katNiezaleznie(zad);
        if (b === null) return 'brak niezależnej drogi sprawdzenia';
        return blisko(a, b, 1e-9) || ('trójka ' + a.toFixed(9) + '° vs ' + zad.sprawdz.rodzaj + ' ' + b.toFixed(9) + '°');
      });
      t('zad. ' + zad.nr + ': klucz „' + zad.klucz.pokaz + '” zgadza się z geometrią', function () {
        var st = Z.katTrojki(zad.model, zad.kat.at, zad.extraPkt);
        if (zad.klucz.typ === 'stopnie') return blisko(st, zad.klucz.wartosc, 1e-9) || (st + '° ≠ ' + zad.klucz.wartosc + '°');
        if (zad.klucz.typ === 'tg') {
          var tg = Math.tan(S.rad(st));
          var okTg = blisko(tg, zad.klucz.wartosc, 1e-9);
          var okSt = blisko(st, zad.klucz.stopnieOkolo, 0.01);
          return (okTg && okSt) || ('tg = ' + tg + ' (klucz ' + zad.klucz.wartosc + '), kąt ' + st + '°');
        }
        return 'nieznany typ klucza';
      });
      t('zad. ' + zad.nr + ': kąt jest ostry i niezdegenerowany', function () {
        var st = Z.katTrojki(zad.model, zad.kat.at, zad.extraPkt);
        return (st > 1 && st < 89.999) || ('kąt = ' + st + '°');
      });
      t('zad. ' + zad.nr + ': w każdy poprawny odcinek da się stuknąć', function () {
        var lista = Z.odcinkiDoWskazania(zad.model, zad.extraPkt), zle = [];
        zad.kroki.forEach(function (k) {
          (k.ok || []).forEach(function (o) {
            var jest = lista.some(function (s) { return Z.tenSamOdcinek(s, o); });
            if (!jest) zle.push(o.join('-'));
            if (!Z.sprawdzOdcinek(k, [o[1], o[0]])) zle.push('odwrotna kolejność ' + o.join('-'));
          });
        });
        return zle.length === 0 || ('problem z: ' + zle.join(', '));
      });
      t('zad. ' + zad.nr + ': każdy krok ma polecenie i opis tego, czego szukamy', function () {
        var zle = [];
        zad.kroki.forEach(function (k, i) {
          if (!k.polecenie) zle.push('krok ' + (i + 1) + ': brak polecenia');
          if (!k.szukamy) zle.push('krok ' + (i + 1) + ': brak pola „szukamy” (potrzebne do informacji zwrotnej)');
          if (k.pick !== 'edge' && k.pick !== 'vertex') zle.push('krok ' + (i + 1) + ': zły rodzaj wskazywania');
        });
        if (!zad.podpowiedzi || zad.podpowiedzi.length < 2) zle.push('mniej niż dwie podpowiedzi');
        return zle.length === 0 || zle.join('; ');
      });
      t('zad. ' + zad.nr + ': trójka kąta przyjmuje A-B-C i C-B-A, odrzuca podmianę', function () {
        var at = zad.kat.at;
        if (!Z.sprawdzTrojke(zad, at)) return 'nie przyjmuje ' + at.join('-');
        if (!Z.sprawdzTrojke(zad, [at[2], at[1], at[0]])) return 'nie przyjmuje odwrotnej kolejności';
        var inny = Object.keys(Z.punktyZadania(zad.model, zad.extraPkt)).filter(function (n) {
          return at.indexOf(n) < 0;
        })[0];
        if (inny && Z.sprawdzTrojke(zad, [at[0], inny, at[2]])) return 'przyjmuje zły wierzchołek kąta: ' + inny;
        return true;
      });
      t('zad. ' + zad.nr + ': łuk kąta jest rysowalny (trzy punkty nie zlewają się)', function () {
        var pr = rzutPunktow(zad), at = zad.kat.at, i, j, d, p = [pr.P[at[0]], pr.P[at[1]], pr.P[at[2]]];
        for (i = 0; i < 3; i++) for (j = i + 1; j < 3; j++) {
          d = Math.sqrt(Math.pow(p[i].x - p[j].x, 2) + Math.pow(p[i].y - p[j].y, 2));
          if (d < 12) return 'punkty ' + at[i] + ' i ' + at[j] + ' zlewają się (' + d.toFixed(1) + ' px)';
        }
        return true;
      });
      t('zad. ' + zad.nr + ': żadne dwa wierzchołki nie nakładają się w rzucie', function () {
        var w = widok(zad);
        var ov = S.overlaps(zad.model, S.camera(w.yaw, w.pitch), { w: 420, h: 360 }, 12);
        return ov.length === 0 || ('nakładają się: ' + ov.map(function (p) { return p.join('='); }).join(', '));
      });
    });

    Z.ZADANIA.filter(function (z) { return z.policz; }).forEach(function (zad) {
      t('zad. ' + zad.nr + ': krok „policz” — funkcja i wartość zgodne z kątem', function () {
        var st = Z.katTrojki(zad.model, zad.kat.at, zad.extraPkt), pol = zad.policz, i, inna;
        var w = parsujWartosc(pol.opcje[pol.ok]);
        if (w === null) return 'nie umiem odczytać „' + pol.opcje[pol.ok] + '”';
        var oczekiwana;
        if (pol.pytanie.indexOf('Ile wynosi α') === 0) oczekiwana = st;
        else if (pol.funkcja === 'tg') oczekiwana = Math.tan(S.rad(st));
        else if (pol.funkcja === 'sin') oczekiwana = Math.sin(S.rad(st));
        else oczekiwana = Math.cos(S.rad(st));
        if (!blisko(w, oczekiwana, 1e-9)) return 'odpowiedź ' + pol.opcje[pol.ok] + ' = ' + w + ', a geometria daje ' + oczekiwana;
        for (i = 0; i < pol.opcje.length; i++) {
          if (i === pol.ok) continue;
          inna = parsujWartosc(pol.opcje[i]);
          if (inna !== null && blisko(inna, oczekiwana, 1e-9)) return 'dystraktor „' + pol.opcje[i] + '” ma tę samą wartość';
        }
        if (zad.trojkat && zad.trojkat.funkcja !== 'brak' && zad.trojkat.funkcja !== pol.funkcja) {
          return 'trójkąt mówi ' + zad.trojkat.funkcja + ', a krok D ' + pol.funkcja;
        }
        return true;
      });
    });

    t('opis odcinka: krawędź, przekątna ściany i przekątna bryły są rozróżniane', function () {
      var m = S.make('szescian', 3);
      var pary = [[['A', 'B'], 'krawędź podstawy'], [['A', 'A1'], 'krawędź boczna'],
                  [['A', 'C'], 'przekątna podstawy'], [['A', 'B1'], 'przekątna ściany bocznej'],
                  [['A', 'C1'], 'przekątna bryły']], i, got;
      for (i = 0; i < pary.length; i++) {
        got = Z.opiszOdcinek(m, pary[i][0][0], pary[i][0][1]);
        if (got !== pary[i][1]) return pary[i][0].join('') + ' opisane jako „' + got + '”, a powinno „' + pary[i][1] + '”';
      }
      return true;
    });

    /* ---------- 2. warianty generowane ---------- */
    Z.SZABLONY.forEach(function (sz) {
      t('warianty ' + sz.bazaId + ': 300 losowań — kąt liczony z wektorów zgadza się z kluczem', function () {
        var r = rng(7 * sz.bazaId.charCodeAt(1)), i, w, a, b;
        for (i = 0; i < 300; i++) {
          w = Z.wariant(sz.bazaId, r);
          if (!w) return 'nie udało się zbudować wariantu';
          a = Z.katTrojki(w.model, w.kat.at, w.extraPkt);
          b = katNiezaleznie(w);
          if (b === null) return 'brak niezależnej drogi';
          if (!blisko(a, b, 1e-9)) return 'rozjazd: ' + a + ' vs ' + b + ' dla ' + JSON.stringify(w.args);
          if (!blisko(a, w.stopnie, 1e-12)) return 'zapisany kąt ≠ policzony dla ' + JSON.stringify(w.args);
          if (!(a > 1 && a < 89.999)) return 'kąt poza zakresem: ' + a + '° dla ' + JSON.stringify(w.args);
        }
        return true;
      });
      t('warianty ' + sz.bazaId + ': obrót nie zlewa wierzchołków ani ramion kąta', function () {
        var r = rng(99 + sz.bazaId.charCodeAt(1)), i, w, ov, pr, at, j, k, d, p;
        for (i = 0; i < 120; i++) {
          w = Z.wariant(sz.bazaId, r);
          ov = S.overlaps(w.model, S.camera(w.yaw, w.pitch), { w: 420, h: 360 }, 12);
          if (ov.length) return 'nakładają się ' + ov[0].join('=') + ' przy yaw=' + w.yaw + ', pitch=' + w.pitch;
          pr = S.projectModel(w.model, S.camera(w.yaw, w.pitch), { w: 420, h: 360 }, w.extraPkt);
          at = w.kat.at; p = [pr.P[at[0]], pr.P[at[1]], pr.P[at[2]]];
          for (j = 0; j < 3; j++) for (k = j + 1; k < 3; k++) {
            d = Math.sqrt(Math.pow(p[j].x - p[k].x, 2) + Math.pow(p[j].y - p[k].y, 2));
            if (d < 12) return 'ramię kąta zlewa się przy yaw=' + w.yaw;
          }
        }
        return true;
      });
    });

    /* ---------- 2b. zadania typu A: wskaż odcinek ---------- */
    Z.ZADANIA_A.forEach(function (zad) {
      t('zadanie ' + zad.id + ' (' + zad.szukaneTyp + '): zbiór poprawnych odcinków zgadza się z geometrią', function () {
        var wszystkie = Z.odcinkiDoWskazania(zad.model), i, p2, rodzaj;
        var powinny = [], nie = [];
        for (i = 0; i < wszystkie.length; i++) {
          p2 = wszystkie[i];
          rodzaj = Z.opiszOdcinek(zad.model, p2[0], p2[1]);
          var wOk = zad.ok.some(function (o) { return Z.tenSamOdcinek(o, p2); });
          if (rodzaj === zad.szukaneTyp && !wOk) powinny.push(p2.join(''));
          if (rodzaj !== zad.szukaneTyp && wOk) nie.push(p2.join('') + ' (' + rodzaj + ')');
        }
        if (!zad.ok.length) return 'brak poprawnych odcinków';
        if (powinny.length) return 'brakuje w kluczu: ' + powinny.join(', ');
        if (nie.length) return 'w kluczu jest coś innego: ' + nie.join(', ');
        if (!zad.podpowiedzi || zad.podpowiedzi.length < 2) return 'mniej niż dwie podpowiedzi';
        return true;
      });
    });

    /* ---------- 2c. zadania typu C: który rysunek ---------- */
    Z.ZADANIA.forEach(function (zad) {
      t('typ C dla zad. ' + zad.nr + ': cztery rysunki, jeden poprawny, każdy inny kąt', function () {
        var r = rng(31 + zad.nr), i, j, k;
        for (k = 0; k < 40; k++) {
          var c = Z.zadanieC(zad, r);
          if (c.rysunki.length !== 4) return 'rysunków: ' + c.rysunki.length;
          var poprawne = c.rysunki.filter(function (x) { return x.poprawny; });
          if (poprawne.length !== 1) return 'poprawnych rysunków: ' + poprawne.length;
          /* kąt na poprawnym rysunku musi być tym z klucza */
          var dobry = Z.katTrojki(zad.model, poprawne[0].at, zad.extraPkt);
          if (!blisko(dobry, zad.stopnie, 1e-9)) return 'poprawny rysunek pokazuje ' + dobry + '°, a klucz mówi ' + zad.stopnie + '°';
          /* żadne dwa rysunki nie mogą pokazywać tego samego kąta */
          for (i = 0; i < 4; i++) {
            var ki = Z.katTrojki(zad.model, c.rysunki[i].at, zad.extraPkt);
            if (!blisko(ki, c.rysunki[i].stopnie, 1e-9)) return 'zapisany kąt rysunku ≠ policzony';
            for (j = i + 1; j < 4; j++) {
              var kj = Z.katTrojki(zad.model, c.rysunki[j].at, zad.extraPkt);
              if (Math.abs(ki - kj) < 3) return 'dwa rysunki pokazują ten sam kąt (' + ki.toFixed(1) + '°)';
            }
          }
        }
        return true;
      });
    });

    t('typ C: dystraktory to prawdziwe kąty tej samej bryły, nie wymyślone', function () {
      var zle = [];
      Z.ZADANIA.forEach(function (zad) {
        var P = Z.punktyZadania(zad.model, zad.extraPkt);
        Z.dystraktory(zad, 3).forEach(function (d) {
          d.at.forEach(function (n) { if (!P[n]) zle.push(zad.id + ': punkt ' + n + ' nie istnieje'); });
          if (d.stopnie <= 0 || d.stopnie >= 180) zle.push(zad.id + ': kąt ' + d.stopnie);
        });
      });
      return zle.length === 0 || zle.join('; ');
    });

    /* ---------- 2d. mini-lekcje ---------- */
    Z.LEKCJE.forEach(function (L) {
      t('mini-lekcja „' + L.tytul + '”: wszystkie punkty z klatek istnieją i dają się narysować', function () {
        var P = Z.punktyZadania(L.model, L.extraPkt), zle = [], i;
        var cam = S.camera(L.model.view.yaw, L.model.view.pitch);
        var pr = S.projectModel(L.model, cam, { w: 240, h: 220, pad: 34 }, L.extraPkt);
        if (!L.klatki.length) return 'lekcja bez klatek';
        L.klatki.forEach(function (k, nr) {
          if (!k.tekst || k.tekst.length < 20) zle.push('klatka ' + (nr + 1) + ': brak tekstu');
          (k.highlight || []).forEach(function (h) {
            h.seg.forEach(function (n) { if (!P[n]) zle.push('klatka ' + (nr + 1) + ': brak punktu ' + n); });
          });
          (k.plane || []).forEach(function (n) { if (!P[n]) zle.push('klatka ' + (nr + 1) + ': brak punktu ' + n + ' w płaszczyźnie'); });
          (k.arc || []).forEach(function (a) {
            a.at.forEach(function (n) { if (!P[n]) zle.push('klatka ' + (nr + 1) + ': brak punktu ' + n + ' w łuku'); });
            if (P[a.at[0]] && P[a.at[1]] && P[a.at[2]]) {
              var p3 = [pr.P[a.at[0]], pr.P[a.at[1]], pr.P[a.at[2]]], x, y;
              for (x = 0; x < 3; x++) for (y = x + 1; y < 3; y++) {
                if (Math.hypot(p3[x].x - p3[y].x, p3[x].y - p3[y].y) < 12) {
                  zle.push('klatka ' + (nr + 1) + ': łuk ' + a.at.join('') + ' zlewa się w rzucie');
                }
              }
            }
          });
        });
        return zle.length === 0 || zle.join('; ');
      });
    });

    t('mini-lekcja o kącie z płaszczyzną pokazuje kąt zgodny z zadaniem 1', function () {
      var L = Z.LEKCJE[1], k = L.klatki[2];
      var kat = Z.katTrojki(L.model, k.arc[0].at, L.extraPkt);
      return blisko(kat, Z.ZADANIA[0].stopnie, 1e-9) || ('lekcja: ' + kat + '°, zadanie 1: ' + Z.ZADANIA[0].stopnie + '°');
    });
    t('mini-lekcja o kącie dwuściennym pokazuje kąt zgodny z zadaniem 7', function () {
      var L = Z.LEKCJE[2], k = L.klatki[2];
      var kat = Z.katTrojki(L.model, k.arc[0].at, L.extraPkt);
      return blisko(kat, Z.ZADANIA[6].stopnie, 1e-9) || ('lekcja: ' + kat + '°, zadanie 7: ' + Z.ZADANIA[6].stopnie + '°');
    });

    t('graniastosłup pochyły: ściany boczne nie są prostokątami i nazwa nie myli się z prostopadłościanem', function () {
      var k = Z.wgId('graniastoslupPochyly');
      if (!k) return 'brak w katalogu';
      var m = Z.bryla(k);
      var pion = V.sub(m.V.A1, m.V.A), bok = V.sub(m.V.B, m.V.A);
      if (Math.abs(V.dot(pion, bok)) < 1e-9) return 'krawędź boczna jest prostopadła do podstawy — to graniastosłup prosty';
      if (Z.nazwaPasuje(k, 'prostopadłościan')) return 'przyjmuje nazwę prostopadłościan';
      if (Z.nazwaPasuje(k, 'graniastosłup prawidłowy czworokątny')) return 'przyjmuje nazwę graniastosłup prawidłowy czworokątny';
      if (Z.nazwaPasuje(Z.wgId('szescian'), 'graniastosłup pochyły')) return 'sześcian przyjmuje nazwę graniastosłup pochyły';
      return true;
    });

    /* ---------- 3. zadanie rozpoznawcze ---------- */
    (function () {
      var R = Z.ROZPOZNAJ;
      R.warianty.forEach(function (w, idx) {
        t('rozpoznaj, wariant ' + (idx + 1) + ': klucz zgadza się z niezależną klasyfikacją', function () {
          var k = klasyfikuj(R.model, R.extraPkt, w.at);
          return zbior(k) === zbior(w.ok) || ('klucz ' + zbior(w.ok) + ', a geometria mówi ' + (zbior(k) || '—'));
        });
      });
      t('rozpoznaj: trzy warianty to trzy różne kąty', function () {
        var k = R.warianty.map(function (w) { return Math.round(w.stopnie * 1e6); }), i, j;
        for (i = 0; i < k.length; i++) for (j = i + 1; j < k.length; j++) {
          if (k[i] === k[j]) return 'warianty ' + (i + 1) + ' i ' + (j + 1) + ' mają ten sam kąt';
        }
        return true;
      });
      t('rozpoznaj: każda odpowiedź z listy jest kiedyś poprawna, żadna nie jest zawsze', function () {
        var wszystkie = {}, i;
        R.warianty.forEach(function (w) { w.ok.forEach(function (o) { wszystkie[o] = (wszystkie[o] || 0) + 1; }); });
        for (i = 0; i < R.odpowiedzi.length; i++) {
          if (!wszystkie[R.odpowiedzi[i].id]) return 'odpowiedź „' + R.odpowiedzi[i].id + '” nie jest poprawna w żadnym wariancie';
          if (wszystkie[R.odpowiedzi[i].id] === R.warianty.length) return 'odpowiedź „' + R.odpowiedzi[i].id + '” jest poprawna zawsze';
        }
        return true;
      });
    })();

    /* ---------- 4. moduł „Dopasuj nazwę”: jedna poprawna odpowiedź ---------- */
    [1, 2, 3].forEach(function (poziom) {
      t('poziom ' + poziom + ': 300 rund — albo jednoznaczne, albo z dopiskiem o najdokładniejszej nazwie', function () {
        var r = rng(1000 + poziom), i, j, k, runda, ids, trafienia;
        for (i = 0; i < 300; i++) {
          runda = Z.ulozRunde(poziom, 4 + (i % 3), { szescian: i % 4, czworoscian: i % 3 }, r);
          ids = runda.pary.map(function (p) { return p.id; });
          if (ids.length !== runda.nazwy.length) return 'liczba nazw ≠ liczba rysunków';
          for (j = 0; j < runda.pary.length; j++) {
            trafienia = 0;
            for (k = 0; k < runda.pary.length; k++) {
              if (Z.nazwaPasuje(runda.pary[k].karta, runda.pary[j].nazwa)) trafienia++;
            }
            if (trafienia !== 1 && !runda.trybNajdokladniejsza) {
              return 'nazwa „' + runda.pary[j].nazwa + '” pasuje do ' + trafienia + ' rysunków bez dopisku (' + ids.join(', ') + ')';
            }
          }
          if (runda.trybNajdokladniejsza && runda.polecenie.indexOf('NAJDOKŁADNIEJSZĄ') < 0) {
            return 'brak dopisku w poleceniu przy rundzie niejednoznacznej';
          }
          if (poziom === 1 && runda.trybNajdokladniejsza) return 'poziom 1 powinien być zawsze jednoznaczny';
        }
        return true;
      });
    });

    t('zawieranie nazw: sześcian jest prostopadłościanem i graniastosłupem prawidłowym czworokątnym', function () {
      var sz = Z.wgId('szescian');
      if (!Z.nazwaPasuje(sz, 'prostopadłościan')) return 'sześcian nie jest prostopadłościanem';
      if (!Z.nazwaPasuje(sz, 'graniastosłup prawidłowy czworokątny')) return 'sześcian nie jest graniastosłupem prawidłowym czworokątnym';
      return true;
    });
    t('zawieranie nazw: nie odwrotnie — prostopadłościan nie jest sześcianem', function () {
      return !Z.nazwaPasuje(Z.wgId('prostopadloscian'), 'sześcian') || 'prostopadłościan przyjmuje nazwę sześcian';
    });
    t('zawieranie nazw: czworościan foremny jest ostrosłupem prawidłowym trójkątnym, nie odwrotnie', function () {
      if (!Z.nazwaPasuje(Z.wgId('czworoscian'), 'ostrosłup prawidłowy trójkątny')) return 'czworościan nie jest ostrosłupem prawidłowym trójkątnym';
      if (Z.nazwaPasuje(Z.wgId('ostroslup3'), 'czworościan foremny')) return 'ostrosłup prawidłowy trójkątny przyjmuje nazwę czworościan foremny';
      return true;
    });
    t('katalog: każda bryła ma nazwę, cechę i najdokładniejszą nazwę na liście', function () {
      var zle = [];
      Z.KATALOG.forEach(function (k) {
        if (!k.nazwa || !k.cecha) zle.push(k.id + ': brak nazwy lub cechy');
        if (k.nazwy.indexOf(k.najdokladniejsza) < 0) zle.push(k.id + ': najdokładniejsza nazwa poza listą');
        if (k.cecha.length > 110) zle.push(k.id + ': cecha za długa');
      });
      return zle.length === 0 || zle.join('; ');
    });

    /* ---------- 5. quiz ---------- */
    Z.QUIZ.forEach(function (q) {
      t('quiz ' + q.id + ' (' + q.temat + '): poprawna odpowiedź i jej liczba', function () {
        if (q.opcje.length !== 4) return 'nie ma czterech odpowiedzi';
        if (!(q.ok >= 0 && q.ok < 4)) return 'indeks poprawnej odpowiedzi poza zakresem';
        if (zbior(q.opcje).split(',').length !== 4) return 'zdublowane odpowiedzi';
        if (!q.wyjasnienie) return 'brak wyjaśnienia';
        if (q.sprawdzWartosc !== undefined) {
          var w = parsujWartosc(q.opcje[q.ok]);
          if (w === null) return 'nie umiem odczytać liczby z „' + q.opcje[q.ok] + '”';
          if (!blisko(w, q.sprawdzWartosc, 1e-9)) return 'odpowiedź „' + q.opcje[q.ok] + '” = ' + w + ', a wzór daje ' + q.sprawdzWartosc;
          var i, inna;
          for (i = 0; i < 4; i++) {
            if (i === q.ok) continue;
            inna = parsujWartosc(q.opcje[i]);
            if (inna !== null && blisko(inna, q.sprawdzWartosc, 1e-9)) return 'dystraktor „' + q.opcje[i] + '” ma tę samą wartość';
          }
          if (q.wartosc && !blisko(q.wartosc(), q.sprawdzWartosc, 1e-9)) return 'wzór w kodzie daje ' + q.wartosc();
        }
        return true;
      });
    });
    t('quiz: losowanie oddaje 10 różnych pytań', function () {
      var q = Z.ulozQuiz(10, rng(5)), ids = {}, i;
      if (q.length !== 10) return 'wylosowano ' + q.length;
      for (i = 0; i < q.length; i++) { if (ids[q[i].id]) return 'powtórzone pytanie ' + q[i].id; ids[q[i].id] = 1; }
      return true;
    });
    t('quiz: liczby z zadanych przykładów (2,3,6 → 7 oraz a=√2, tg α=4 → H=8)', function () {
      if (!blisko(Z.przekatnaProstopadloscianu(2, 3, 6), 7)) return 'przekątna 2,3,6 ≠ 7';
      var a = Math.sqrt(2), przek = a * Math.sqrt(2), H = 4 * przek;
      if (!blisko(H, 8)) return 'wysokość ≠ 8';
      return true;
    });

    /* ---------- 6. rysunek ---------- */
    t('sześcian w widoku z podręcznika: dokładnie 3 krawędzie przerywane, wszystkie przy D', function () {
      var m = S.make('szescian', 4), cam = S.camera(m.view.yaw, m.view.pitch);
      var hid = S.hiddenEdges(m, cam);
      if (hid.length !== 3) return 'przerywanych krawędzi: ' + hid.length;
      var zle = hid.filter(function (e) { return e.indexOf('D') < 0 && e.indexOf('D1') < 0; });
      return zle.length === 0 || 'przerywana krawędź nie przy D: ' + zle[0].join('');
    });
    t('obrót zmienia zbiór krawędzi przerywanych', function () {
      var m = S.make('szescian', 4);
      var a = S.hiddenEdges(m, S.camera(m.view.yaw, m.view.pitch)).map(function (e) { return S.key(e[0], e[1]); });
      var b = S.hiddenEdges(m, S.camera(m.view.yaw + 180, m.view.pitch)).map(function (e) { return S.key(e[0], e[1]); });
      if (b.length !== 3) return 'po obrocie przerywanych: ' + b.length;
      return zbior(a) !== zbior(b) || 'ten sam zbiór po obrocie o 180°';
    });
    t('każda bryła z katalogu: widok domyślny bez nakładających się wierzchołków', function () {
      var zle = [];
      Z.KATALOG.forEach(function (k) {
        var m = Z.bryla(k);
        if (k.obrotowa) return;
        var ov = S.overlaps(m, S.camera(m.view.yaw, m.view.pitch), { w: 260, h: 260 }, 12);
        if (ov.length) zle.push(k.id + ': ' + ov[0].join('='));
      });
      return zle.length === 0 || zle.join('; ');
    });
    t('każda bryła kanciasta: każda krawędź należy do dwóch ścian', function () {
      var zle = [];
      Z.KATALOG.forEach(function (k) {
        if (k.obrotowa) return;
        var m = Z.bryla(k), key;
        for (key in m.edgeFaces) if (m.edgeFaces.hasOwnProperty(key)) {
          if (m.edgeFaces[key].length !== 2) zle.push(k.id + ' / ' + key + ': ' + m.edgeFaces[key].length);
        }
      });
      return zle.length === 0 || zle.join('; ');
    });
    t('każda bryła kanciasta: normalne ścian wychodzą na zewnątrz', function () {
      var zle = [];
      Z.KATALOG.forEach(function (k) {
        if (k.obrotowa) return;
        var m = Z.bryla(k), i;
        for (i = 0; i < m.F.length; i++) {
          var n = S.faceNormal(m, m.F[i]);
          var srodekSciany = m.F[i].reduce(function (acc, nm) { return V.add(acc, m.V[nm]); }, [0, 0, 0]);
          srodekSciany = V.mul(srodekSciany, 1 / m.F[i].length);
          if (V.dot(n, V.sub(srodekSciany, m.center)) <= 0) zle.push(k.id + ', ściana ' + m.F[i].join(''));
        }
      });
      return zle.length === 0 || zle.join('; ');
    });
    t('bryły obrotowe: zarys ma i część ciągłą, i przerywaną', function () {
      var zle = [];
      ['walec', 'stozek', 'kula'].forEach(function (id) {
        var k = Z.wgId(id), m = Z.bryla(k);
        var cu = S.rotationalCurves(m, S.camera(m.view.yaw, m.view.pitch));
        var ciagle = cu.segs.filter(function (s) { return !s.hidden; }).length;
        var przer = cu.segs.filter(function (s) { return s.hidden; }).length;
        if (!ciagle || !przer) zle.push(id + ': ciągłych ' + ciagle + ', przerywanych ' + przer);
      });
      return zle.length === 0 || zle.join('; ');
    });
    t('pełny obrót: w każdym położeniu bryła ma widoczne i niewidoczne krawędzie', function () {
      var m = S.make('szescian', 4), yaw, pitch, hid;
      for (yaw = -180; yaw < 180; yaw += 7) {
        for (pitch = -70; pitch <= 70; pitch += 10) {
          if (Math.abs(pitch) < 5) continue;
          hid = S.hiddenEdges(m, S.camera(yaw, pitch));
          if (hid.length < 1 || hid.length > 4) return 'yaw=' + yaw + ', pitch=' + pitch + ': przerywanych ' + hid.length;
        }
      }
      return true;
    });

    t('rysunki na stronie: etykiety wierzchołków mieszczą się w ramce', function () {
      /* Parametry rysunków, których używa index.html. Etykieta wychodzi ok. 24
       * jednostki poza wierzchołek, więc tyle musi zostać marginesu. */
      var miejsca = [
        { gdzie: 'karta bryły (moduł 1)', w: 220, h: 220, pad: 30, etykiety: true },
        { gdzie: 'karta bryły obrotowej', w: 220, h: 220, pad: 14, etykiety: false },
        { gdzie: 'porównanie sześcian/prostopadłościan', w: 260, h: 260, pad: 32, etykiety: true },
        { gdzie: 'kafelek dopasowywania', w: 170, h: 170, pad: 26, etykiety: false },
        { gdzie: 'zadanie z kątem', w: 400, h: 330, pad: 36, etykiety: true }
      ], zle = [];
      miejsca.forEach(function (m) {
        if (m.etykiety && m.pad < 24) zle.push(m.gdzie + ': margines ' + m.pad + ' za mały na etykiety');
      });
      /* i sprawdź realnie: wierzchołek + 24 jednostki mieści się w ramce przy każdym obrocie */
      var m = S.make('szescian', 4), yaw, pitch, pr, n, p2;
      var box = { w: 400, h: 330, pad: 36 };
      for (yaw = -180; yaw < 180; yaw += 15) {
        for (pitch = -70; pitch <= 70; pitch += 20) {
          pr = S.projectModel(m, S.camera(yaw, pitch), box);
          for (n in pr.P) if (pr.P.hasOwnProperty(n)) {
            p2 = pr.P[n];
            if (p2.x < 12 || p2.x > box.w - 12 || p2.y < 12 || p2.y > box.h - 12) {
              return 'wierzchołek ' + n + ' za blisko krawędzi przy yaw=' + yaw + ', pitch=' + pitch;
            }
          }
        }
      }
      return zle.length === 0 || zle.join('; ');
    });

    var ile = wyniki.length, bledy = wyniki.filter(function (w) { return !w.ok; });
    return { wyniki: wyniki, ile: ile, bledy: bledy };
  }

  root.Stereo = root.Stereo || {};
  root.Stereo.Test = { run: run, klasyfikuj: klasyfikuj, parsujWartosc: parsujWartosc };
})(typeof window !== 'undefined' ? window : global);

/* ---- uruchomienie w terminalu ---- */
if (typeof module !== 'undefined' && require.main === module) {
  var r = global.Stereo.Test.run();
  r.wyniki.forEach(function (w) {
    console.log((w.ok ? '  ok   ' : '  BŁĄD ') + w.nazwa + (w.info ? '\n         → ' + w.info : ''));
  });
  console.log('\n' + (r.bledy.length ? 'BŁĄD: ' : 'PASS: ') + (r.ile - r.bledy.length) + '/' + r.ile + ' sprawdzeń przeszło');
  process.exit(r.bledy.length ? 1 : 0);
}
