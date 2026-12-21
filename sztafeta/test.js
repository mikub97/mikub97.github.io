/* test.js: sprawdza generatory zadań Sztafety.
 *   node sztafeta/test.js
 * Każdy generator losuje 400 razy (z ziarnem). Test nie ufa polom answer
 * ani correct tam, gdzie da się je przeliczyć z treści drugą drogą.
 */
const Z = require('./zadania.js');
let s = 12345;
Z.setRng(() => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; });

const bledy = [];
const zle = (id, msg, q) => bledy.push(id + ': ' + msg + (q ? '\n   ' + JSON.stringify(q).slice(0, 300) : ''));
const BAD = /undefined|NaN|null|Infinity|\[object/;

for (const sk of Z.SKILLS) {
  if (!Z.DZIALY.some((d) => d.id === sk.dzial)) zle(sk.id, 'nieznany dział');
  if (!sk.tip || !sk.name) zle(sk.id, 'brak nazwy albo wskazówki');
  const teksty = new Set();
  for (let i = 0; i < 400; i++) {
    let q;
    try { q = sk.gen(); } catch (e) { zle(sk.id, 'wyjątek: ' + e.message); break; }
    const all = JSON.stringify(q);
    if (BAD.test(all)) { zle(sk.id, 'podejrzany tekst', q); break; }
    if (!q.note) zle(sk.id, 'brak wyjaśnienia', q);
    teksty.add(q.text + (q.statements ? q.statements.map((x) => x.text).join() : ''));
    if (q.type === 'abcd') {
      if (q.choices.length !== 4 || new Set(q.choices).size !== 4) { zle(sk.id, 'odpowiedzi nie są 4 różne', q); break; }
      if (!(q.correct >= 0 && q.correct < 4)) { zle(sk.id, 'zły indeks', q); break; }
    } else if (q.type === 'pf') {
      if (q.statements.length !== 2 || q.statements.some((x) => typeof x.truth !== 'boolean')) { zle(sk.id, 'zdania P/F', q); break; }
    } else if (q.type === 'num') {
      if (!Number.isFinite(q.answer)) { zle(sk.id, 'odpowiedź nie jest liczbą', q); break; }
      // Odpowiedź wpisana tak, jak zrobiłby to uczeń (z przecinkiem), musi przejść.
      const typed = String(q.answer).replace('.', ',');
      if (!Z.isCorrectNum(q, typed)) { zle(sk.id, 'poprawna odpowiedź nie przechodzi: ' + typed, q); break; }
      if (Z.isCorrectNum(q, String(q.answer + 1))) { zle(sk.id, 'zła odpowiedź przechodzi', q); break; }
    } else zle(sk.id, 'nieznany typ ' + q.type);
  }
  if (teksty.size < (sk.id === 'wzor' ? 4 : 5)) zle(sk.id, 'za mało różnych wariantów: ' + teksty.size);
}

// --- przeliczenia drugą drogą -------------------------------------------
const ev = (expr) => Function('"use strict";return (' + expr + ')')();
const toJs = (t) => t.replace(/\u2212/g, '-').replace(/·/g, '*').replace(/:/g, '/').replace(/√(\d+)/g, 'Math.sqrt($1)')
  .replace(/(\d+)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (m, b, e) => b + '**' + e.split('').map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join(''));
function frac(str) { const [a, b] = str.replace('\u2212', '-').split('/').map(Number); return b ? a / b : a; }

for (let i = 0; i < 300; i++) {
  let q = Z.byId['ulamki'].gen();
  const v = ev(toJs(q.text.replace('Oblicz: ', '')));
  if (Math.abs(frac(q.choices[q.correct]) - v) > 1e-9) zle('ulamki', 'zły wynik', q);
  q = Z.byId['potegi'].gen();
  if (ev(toJs(q.text.replace('Oblicz: ', ''))) !== q.answer) zle('potegi', 'zły wynik', q);
  q = Z.byId['rownanie'].gen();
  const m = toJs(q.text.replace('Rozwiąż równanie: ', '')).replace(/(\d)\(/g, '$1*(').replace(/(\d)x/g, '$1*x').split('=');
  const x = q.answer;
  if (Math.abs(ev(m[0].replace(/x/g, '(' + x + ')')) - ev(m[1].replace(/x/g, '(' + x + ')'))) > 1e-9) zle('rownanie', 'x nie spełnia', q);
  q = Z.byId['katy'].gen();
  q = Z.byId['pitagoras'].gen();
  const n = q.text.match(/\d+/g).map(Number);
  if (q.text.startsWith('Przyprostokątne')) { if (n[0] ** 2 + n[1] ** 2 !== q.answer ** 2) zle('pitagoras', 'zła przeciwprostokątna', q); }
  else if (n[1] ** 2 + q.answer ** 2 !== n[0] ** 2) zle('pitagoras', 'zła przyprostokątna', q);
  q = Z.byId['nierownosc-trojkata'].gen();
  for (const st of q.statements) {
    const [a, b, c] = st.text.match(/\d+/g).map(Number).sort((p, r) => p - r);
    if ((c < a + b) !== st.truth) zle('nierownosc-trojkata', 'zła ocena', st);
  }
  q = Z.byId['mediana'].gen();
  const xs = q.text.match(/liczby: ([\d, ]+)\./)[1].split(', ').map(Number).sort((p, r) => p - r);
  const k = xs.length, med = k % 2 ? xs[(k - 1) / 2] : (xs[k / 2 - 1] + xs[k / 2]) / 2;
  if (Number(q.choices[q.correct].replace(',', '.')) !== med) zle('mediana', 'zła mediana', q);
  q = Z.byId['srednia'].gen();
  if (q.text.startsWith('Oblicz')) {
    const ys = q.text.match(/liczb: ([\d, ]+)\./)[1].split(', ').map(Number);
    if (ys.reduce((p, r) => p + r) / ys.length !== q.answer) zle('srednia', 'zła średnia', q);
  }
  q = Z.byId['graniastoslupy'].gen();
  const KAT = { 'trójkątny': 3, 'czworokątny': 4, 'pięciokątny': 5, 'sześciokątny': 6, 'siedmiokątny': 7, 'ośmiokątny': 8 };
  for (const st of q.statements) {
    const [, bryla, kat, val, co] = st.text.match(/^(\S+) (\S+) ma (\d+) (\S+)\.$/);
    const nn = KAT[kat], g = bryla === 'Graniastosłup';
    const ok = co.startsWith('kraw') ? (g ? 3 * nn : 2 * nn) : co.startsWith('wierz') ? (g ? 2 * nn : nn + 1) : (g ? nn + 2 : nn + 1);
    if ((Number(val) === ok) !== st.truth) zle('graniastoslupy', 'zła ocena', st);
  }
}

// --- parser odpowiedzi --------------------------------------------------
const P = [['2,5', 2.5], ['2.5', 2.5], ['5/2', 2.5], ['x = 5', 5], ['x=5', 5], ['10 000', 10000], ['51 cm²', 51], ['\u22123', -3], ['abc', NaN]];
for (const [inp, exp] of P) {
  const v = Z.parseNum(inp);
  if (!(Number.isNaN(exp) ? Number.isNaN(v) : v === exp)) zle('parseNum', inp + ' → ' + v);
}

if (bledy.length) { console.log('BŁĘDY (' + bledy.length + '):\n' + bledy.slice(0, 30).join('\n')); process.exit(1); }
console.log('OK: ' + Z.SKILLS.length + ' umiejętności w ' + Z.DZIALY.length + ' działach, po 400 losowań, przeliczenia zgodne.');
