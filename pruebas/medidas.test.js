import test from 'node:test';
import assert from 'node:assert/strict';
import { medir, convertir, explicar } from '../src/medidas.js';
import { leerEnlace, escribirEnlace } from '../src/contenido.js';
import { sanear } from '../src/estilo.js';

const mide = (n, u) => `${n} ${u}`;

test('medir: 300 ppp, tope de píxeles y límites', () => {
  assert.deepEqual(medir('5', 'cm'), { mm: 50, px: 591, ppp: 300, svg: '5cm' });
  assert.equal(medir('1', 'in').px, 300);
  assert.equal(medir('2', 'm').px, 4096);
  assert.equal(medir('2', 'm').svg, '200cm');
  for (const [v, u] of [['', 'cm'], ['0', 'px'], ['-3', 'cm'], ['1e9', 'px'], ['4097', 'px'], ['63', 'px'], ['4', 'mm'], ['11', 'm'], ['x', 'cm']]) assert.ok(medir(v, u).error, `${v} ${u}`);
});

test('convertir entre unidades', () => {
  assert.equal(convertir('5', 'cm', 'mm'), '50');
  assert.equal(convertir('5', 'cm', 'm'), '0.05');
  assert.equal(convertir('2.54', 'cm', 'in'), '1');
  assert.equal(convertir('1024', 'px', 'cm'), '8.67');
  assert.equal(convertir('5', 'cm', 'px'), '591');
  assert.equal(convertir('', 'cm', 'mm'), '');
});

test('avisa si es muy chico o si conviene SVG', () => {
  assert.equal(explicar(medir('1', 'cm'), 60, mide).grave, true);
  assert.equal(explicar(medir('100', 'px'), 60, mide).grave, true);
  assert.deepEqual(explicar(medir('5', 'cm'), 33, mide).avisos, [['m_alcance', { distancia: '38 cm' }], ['m_png', { px: 591, ppp: 300 }]]);
  assert.deepEqual(explicar(medir('1', 'm'), 33, mide).avisos, [['m_alcance', { distancia: '7.6 m' }], ['m_borroso']]);
  assert.deepEqual(explicar(medir('11', 'm'), 33, mide).avisos, [['m_maximo', { n: '10 m' }]]);
});

test('la medida viaja en el enlace, también desde los antiguos', () => {
  const e = sanear(leerEnlace(escribirEnlace('url', { url: 'https://a.mx' }, { medida: '5', unidad: 'cm' })).datos);
  assert.deepEqual([e.medida, e.unidad], ['5', 'cm']);
  assert.equal(sanear(leerEnlace('#url&1=a.mx&s=500x500').datos).medida, '500');
  assert.deepEqual([sanear({ medida: '-1', unidad: 'km' }).medida, sanear({ medida: '-1', unidad: 'km' }).unidad], ['1024', 'px']);
});
