import test from 'node:test';
import assert from 'node:assert/strict';
import { TIPOS, enlace, leerEnlace, escribirEnlace } from '../src/contenido.js';
import { sanear, contraste, revisarColores, INICIAL } from '../src/estilo.js';

const arma = (tipo, v) => TIPOS[tipo].armar(v, { lada: '52' });

test('enlace: agrega https solo si falta', () => {
  assert.equal(enlace('ejemplo.com'), 'https://ejemplo.com');
  assert.equal(enlace('http://ejemplo.com'), 'http://ejemplo.com');
  assert.equal(enlace('localhost:8080/a'), 'https://localhost:8080/a');
  assert.equal(enlace('mailto:a@b.mx'), 'mailto:a@b.mx');
  assert.equal(enlace('  '), '');
});

test('Wi-Fi: escapa los caracteres especiales y respeta espacios', () => {
  assert.equal(arma('wifi', { red: 'Casa; "Ñ"', clave: 'a:b\\c, d ', seguridad: 'WPA', oculta: '1' }), 'WIFI:T:WPA;S:Casa\\; \\"Ñ\\";P:a\\:b\\\\c\\, d ;H:true;;');
  assert.equal(arma('wifi', { red: 'Libre', clave: '', seguridad: 'WPA' }), 'WIFI:T:nopass;S:Libre;;');
  assert.equal(arma('wifi', { red: '', clave: 'x' }), '');
});

test('WhatsApp: lada de México con 10 dígitos, y la que se escriba con +', () => {
  assert.equal(arma('whatsapp', { tel: '81 1234 5678', mensaje: 'Hola & adiós' }), 'https://wa.me/528112345678?text=Hola%20%26%20adi%C3%B3s');
  assert.equal(arma('whatsapp', { tel: '+1 (555) 010-0000' }), 'https://wa.me/15550100000');
  assert.equal(arma('whatsapp', { tel: '+34 612 345 67' }), 'https://wa.me/3461234567');
});

test('contacto y evento: formato y escape', () => {
  const c = arma('contact', { nombre: 'Ana', apellido: 'López', empresa: 'Uno, Dos; Tres', tel: '+52 81 1234 5678' });
  assert.match(c, /^BEGIN:VCARD\r\nVERSION:3\.0\r\nN:López;Ana;;;\r\nFN:Ana López\r\nORG:Uno\\, Dos\\; Tres\r\nTEL;TYPE=CELL:\+528112345678\r\nEND:VCARD$/);
  const e = arma('event', { titulo: 'Junta', inicio: '2027-01-05T10:00', fin: '2027-01-05T11:30', notas: 'uno\ndos' });
  assert.match(e, /DTSTART:20270105T100000\r\nDTEND:20270105T113000\r\nDESCRIPTION:uno\\ndos/);
  assert.equal(TIPOS.whatsapp.armar({ tel: '8112345678' }), 'https://wa.me/8112345678');
  assert.ok(TIPOS.event.revisar({ inicio: '2027-01-05T10:00', fin: '2027-01-05T09:00' }));
});

test('los enlaces compartidos con la versión anterior siguen abriendo', () => {
  assert.deepEqual(leerEnlace('#wifi&1=Mi%20red&2=clave&3=Ninguna&s=300x300').valores, { red: 'Mi red', clave: 'clave', seguridad: 'nopass' });
  assert.deepEqual(leerEnlace('#location&1=25.6&2=-100.3').valores, { lugar: '25.6, -100.3' });
  assert.equal(leerEnlace('#drive&1=https%3A%2F%2Fa.mx').valores.url, 'https://a.mx');
  assert.equal(leerEnlace('#nada'), null);
  assert.equal(leerEnlace('#constructor'), null);
  assert.doesNotThrow(() => leerEnlace('#url&1=%E0%A4%A'));
});

test('el enlace compartido regresa los mismos datos', () => {
  const v = { red: 'A&B=C', clave: 'ñ#1%', seguridad: 'WPA', oculta: '' };
  const l = leerEnlace(escribirEnlace('wifi', v, { color: '#112233', puntos: 'dot' }));
  assert.deepEqual(l.valores, { red: 'A&B=C', clave: 'ñ#1%', seguridad: 'WPA' });
  assert.equal(sanear(l.datos).color, '#112233');
  assert.equal(sanear(l.datos).puntos, 'dot');
});

test('un enlace con estilos inválidos no pasa', () => {
  assert.deepEqual(sanear({ color: 'red"><x', puntos: 'otro', logo: '900' }), INICIAL);
});

test('contraste', () => {
  assert.equal(Math.round(contraste('#000000', '#ffffff')), 21);
  assert.equal(revisarColores(INICIAL), null);
  assert.equal(revisarColores({ ...INICIAL, color: '#ffee00' }).grave, true);
  assert.equal(revisarColores({ ...INICIAL, color: '#ffffff', fondo: '#000000' }).grave, true);
  assert.equal(revisarColores({ ...INICIAL, degradado: '1', color2: '#ffee00' }).grave, true);
});
