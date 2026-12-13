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

const voz=require('../narracion.js');
test('Atlas lee decimales, signos y aproximaciones con hasta seis decimales',()=>{
  assert.deepEqual(voz.numero(-3.05).partes,['menos','3','coma','0','5']);
  assert.deepEqual(voz.numero(3.75).partes,['3','coma','70','y','5']);
  assert.deepEqual(voz.numero(0.000001).partes,['0','coma','0','0','0','0','0','1']);
  assert.equal(voz.numero(1/3).texto,'aproximadamente 0,333333');
  assert.equal(voz.numero(0.1+0.2).texto,'0,3');
});
test('Escalas numéricas en español y suma máxima del laboratorio',()=>{
  assert.deepEqual(voz.entero(100),['100']);
  assert.deepEqual(voz.entero(101),['ciento','1']);
  assert.deepEqual(voz.entero(21001),['veintiun','mil','1']);
  assert.deepEqual(voz.entero(31000001),['30','y','un','millones','1']);
  assert.deepEqual(voz.entero(1e12),['billon']);
  assert.deepEqual(voz.entero(2e15),['2','mil','billones']);
  for(let i=0;i<=2000;i++)for(const parte of voz.entero(i))assert.ok(voz.cortes[parte]);
});
test('Texto, pasos y cortes válidos en todos los casos del laboratorio',()=>{
  for(const input of ['8','-1 -1 -1','2 3 5','-3 -1 -1 5','2,5 3,5 4 10','1 1 2 2 3 3','1 1 2 2 3 3 4 4 5 5','-1000000000000 1000000000000',Array(1999).fill('999999999999').join(' ')+' 1']){
    const s=resumir(parsear(input)), {lineas,pasos}=voz.crear(s);
    const {piezas,inicios,duracion}=voz.secuencia(pasos);
    assert.equal(inicios.length,lineas.length);
    assert.equal(inicios.length,s.rango===0?2:4);
    assert.ok(inicios.every((x,i)=>i===0||x>inicios[i-1]));
    assert.ok(piezas.every(({inicio,fin,ms})=>fin>inicio&&ms>=0&&ms+fin-inicio<=duracion*1000));
    assert.ok(pasos.flat().includes(s.modas.length>4?'tabla':s.modas.length>1?'varias':s.n===1?'solo':s.rango===0?'iguales':s.modas.length?'moda':'sinModa'));
  }
});
