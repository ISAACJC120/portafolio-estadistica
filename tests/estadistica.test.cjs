const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parsear, resumir } = require('../estadistica.js');

test('ejemplo base y efecto real de un valor extremo', () => {
  const base = resumir(parsear('4; 6; 6; 8; 11'));
  const extremo = resumir(parsear('4; 6; 6; 8; 41'));
  assert.equal(base.media, 7); assert.equal(base.mediana, 6); assert.deepEqual(base.modas, [6]);
  assert.equal(extremo.media, 13); assert.equal(extremo.mediana, 6);
});
test('mediana par y distribución sin moda', () => {
  const s = resumir([4, 1, 3, 2]);
  assert.equal(s.media, 2.5); assert.equal(s.mediana, 2.5); assert.deepEqual(s.modas, []);
  assert.equal(s.rango, 3); assert.equal(s.frecuencias.reduce((a, f) => a + f.cantidad, 0), s.n);
});
test('dos modas y datos negativos', () => {
  const s = resumir([-2, -2, 0, 6, 6]);
  assert.deepEqual(s.modas, [-2, 6]); assert.equal(s.mediana, 0); assert.equal(s.media, 1.6);
});
test('separadores decimales y separación de observaciones', () => {
  assert.deepEqual(parsear('2,5; 3.5\n-4 +0 .75'), [2.5, 3.5, -4, 0, .75]);
  assert.deepEqual(parsear('1,2'), [1.2]);
  assert.deepEqual(parsear('1;2'), [1, 2]);
});
test('rechaza entradas vacías, ambiguas, no finitas y demasiado grandes', () => {
  for (const text of ['', ' ', '1,2,3', '1e3', 'NaN', 'Infinity', '1000000000001', '1;hola']) assert.throws(() => parsear(text));
  for (const values of [[], [Infinity], [NaN], ['4'], [1e13]]) assert.throws(() => resumir(values));
});
test('límite de 2000 valores y validación de 2001', () => {
  assert.equal(resumir(Array(2000).fill(3)).media, 3);
  assert.throws(() => parsear(Array(2001).fill('1').join(';')));
  assert.throws(() => resumir(Array(2001).fill(1)));
});
test('no modifica la lista original y conserva la suma en cancelación', () => {
  const list = [1e12, .001, -1e12]; const original = [...list];
  const s = resumir(list);
  assert.deepEqual(list, original); assert.equal(s.suma, .001);
});
test('un único dato y todos los valores iguales', () => {
  const single = resumir([0]); assert.equal(single.media, 0); assert.equal(single.mediana, 0); assert.deepEqual(single.modas, []);
  const equal = resumir([5, 5, 5]); assert.equal(equal.rango, 0); assert.deepEqual(equal.modas, [5]);
});
