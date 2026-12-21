/* Test logiki OЯTHO bez przeglądarki: node ortho/test.js */
'use strict';
var E = require('./engine.js');
var assert = require('assert');

/* „Idealny kierowca”: jedzie do kolejnego wierzchołka, każda oś osobno. */
function drive(track) {
  var g = E.newGame(track), dt = 1 / 60, target = 1, ev = null;
  for (var i = 0; i < 60 * 120 && !g.done; i++) {
    var p = track.points[target];
    var dx = p[0] - g.x, dy = p[1] - g.y;
    var m = Math.max(Math.abs(dx), Math.abs(dy));
    if (m < 0.02 && target < track.points.length - 1) { target++; continue; }
    var k = Math.min(1, m / (E.SPEED * dt)) / (m || 1);
    ev = E.step(g, dx * k, dy * k, dt);
    assert.notStrictEqual(ev, 'fall', track.id + ': idealny kierowca wypadł przy (' + g.x + ', ' + g.y + ')');
  }
  return g;
}

E.TRACKS.filter(function (t) { return t.level === 1; }).forEach(function (t) {
  var g = drive(t);
  assert.ok(g.done, t.id + ': nie dojechał do mety');
  assert.strictEqual(g.falls, 0);
  console.log('ok  ' + t.id + ': meta po ' + g.time.toFixed(1) + ' s');
});

/* Jazda samą osią X z toru „zakręty” (pierwszy odcinek jest pionowy) musi wypaść. */
(function () {
  var t = E.TRACKS[1], g = E.newGame(t), ev = null;
  for (var i = 0; i < 600 && ev !== 'fall'; i++) ev = E.step(g, 1, 0, 1 / 60);
  assert.strictEqual(ev, 'fall');
  assert.deepStrictEqual([g.x, g.y], t.points[0], 'po wypadnięciu wraca na start odcinka');
  console.log('ok  wypadnięcie z toru i powrót na start odcinka');
})();

/* Checkpoint: po przejechaniu dwóch odcinków wypadnięcie wraca na trzeci wierzchołek. */
(function () {
  var t = E.TRACKS[0], g = E.newGame(t);
  E.moveTo(g, 5, 4); E.moveTo(g, 5, 7);
  var r = E.moveTo(g, 9, 3);
  assert.strictEqual(r.result, 'fall');
  assert.deepStrictEqual([g.x, g.y], [5, 7]);
  console.log('ok  checkpoint na początku odcinka');
})();

/* Poziom 3: wierzchołki po kolei prowadzą do mety, skrót po przekątnej wypada. */
(function () {
  var t = E.TRACKS[3], g = E.newGame(t);
  assert.strictEqual(E.moveTo(g, 1, 4).result, null);
  assert.strictEqual(E.moveTo(g, 6, 4).result, null);
  var r = E.moveTo(g, 9, 7);
  assert.strictEqual(r.result, 'fall', 'skrót z (6, 4) do (9, 7) powinien wypaść');
  assert.ok(E.planMove(t, 6, 4, 9, 7).stop[0] < 7, 'kulka zatrzymuje się przy krawędzi toru');
  assert.strictEqual(E.moveTo(g, 6, 7).result, null);
  assert.strictEqual(E.moveTo(g, 9, 7).result, 'goal');
  console.log('ok  poziom 3: (1, 4) → (6, 4) → (6, 7) → (9, 7), skrót wypada');
})();

console.log('wszystkie testy przeszły');
