// Aspecto del código y revisión de contraste.
import { UNIDADES } from './medidas.js';

// Solo figuras que leen ZXing y jsQR: con centros de estrella, corazón o diamante, marcos de hoja,
// puntos de diamante o marco y centro de distinta forma, jsQR falla (ver pruebas/).

export const PUNTOS = [['square', 'Cuadrados'], ['rounded', 'Suaves'], ['extra-rounded', 'Muy suaves'], ['dot', 'Círculos'], ['classy', 'Hoja'], ['classy-rounded', 'Hoja suave'], ['vertical-line', 'Líneas']];
export const MARCOS = [['square', 'Cuadradas'], ['extra-rounded', 'Redondeadas'], ['dot', 'Circulares']];
export const NIVELES = [['', 'Automática'], ['L', 'Baja (7 %)'], ['M', 'Media (15 %)'], ['Q', 'Alta (25 %)'], ['H', 'Máxima (30 %)']];

export const INICIAL = {
  puntos: 'square', marco: 'square', nivel: '',
  color: '#1f1a17', degradado: '', color2: '#b95c40', esquinas: '', colorEsquinas: '#b95c40',
  fondo: '#ffffff', transparente: '', logo: '25', medida: '1024', unidad: 'px',
};

export const LISTOS = {
  Clásico: {},
  Terracota: { puntos: 'rounded', marco: 'extra-rounded', color: '#8f3f27', fondo: '#fdf8f4' },
  Océano: { puntos: 'extra-rounded', marco: 'extra-rounded', color: '#0b3c6f', degradado: '1', color2: '#0b7a75' },
  Bosque: { puntos: 'classy-rounded', marco: 'extra-rounded', color: '#1d4d2b', fondo: '#f4faf3' },
  Uva: { puntos: 'dot', marco: 'dot', color: '#4a1d7a', degradado: '1', color2: '#a3195b' },
};

const esColor = (v) => /^#[\da-f]{6}$/i.test(v ?? '');
const OPCIONES = { puntos: PUNTOS, marco: MARCOS, nivel: NIVELES, unidad: UNIDADES };

/** Se queda solo con valores válidos (el enlace compartido lo pudo escribir cualquiera). */
export function sanear(datos) {
  const e = { ...INICIAL };
  for (const k of Object.keys(INICIAL)) {
    const v = datos[k];
    if (v === undefined) continue;
    if (OPCIONES[k]) { if (OPCIONES[k].some(([o]) => o === v)) e[k] = v; }
    else if (INICIAL[k].startsWith('#')) { if (esColor(v)) e[k] = v.toLowerCase(); }
    else if (k === 'logo') { if (+v >= 15 && +v <= 35) e[k] = String(+v); }
    else if (k === 'medida') { if (+v > 0) e[k] = String(+v); }
    else e[k] = v ? '1' : '';
  }
  return e;
}

/** Solo lo que cambia respecto al inicial, para que el enlace quede corto. */
export const cambios = (e) => Object.fromEntries(Object.entries(e).filter(([k, v]) => v && v !== INICIAL[k]));

const luminancia = (hex) => [1, 3, 5]
  .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  .reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);

export const contraste = (a, b) => {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

export function revisarColores(e) {
  const fondo = e.transparente ? '#ffffff' : e.fondo;
  const tintas = [e.color, ...(e.degradado ? [e.color2] : []), ...(e.esquinas ? [e.colorEsquinas] : [])];
  const menor = Math.min(...tintas.map((t) => contraste(t, fondo)));
  if (menor < 3) return { grave: true, texto: 'Los colores se parecen demasiado: muchos celulares no podrán leerlo. Usa un color más oscuro o un fondo más claro.' };
  if (tintas.some((t) => luminancia(t) > luminancia(fondo))) return { grave: true, texto: 'El código es más claro que el fondo: algunos lectores no lo reconocen. Es más seguro oscuro sobre claro.' };
  if (menor < 4.5) return { grave: false, texto: 'El contraste es justo: podría fallar con poca luz o impreso.' };
  if (e.transparente) return { grave: false, texto: 'Sin fondo, colócalo siempre sobre una superficie clara y lisa.' };
  return null;
}

const CORRIGE = { L: 0.07, M: 0.15, Q: 0.25, H: 0.3 };

/** Opciones para la librería. `logo` es una imagen en data: o nada. */
export function opciones(texto, e, logo) {
  const gradiente = e.degradado
    ? { type: 'linear', rotation: Math.PI / 4, colorStops: [{ offset: 0, color: e.color }, { offset: 1, color: e.color2 }] }
    : undefined;
  const nivel = e.nivel || (logo ? 'H' : 'M');
  // La librería pide qué parte de la corrección de errores puede tapar el logo; nunca más de la mitad
  const tapa = Math.min((+e.logo / 100) ** 2 / CORRIGE[nivel], 0.5);
  const deEsquina = e.esquinas ? { color: e.colorEsquinas } : { color: e.color, gradient: gradiente };
  return {
    data: texto,
    image: logo || undefined,
    // Con acentos o emojis, UTF-8: es lo que esperan los celulares
    qrOptions: { errorCorrectionLevel: nivel, ...(/[^\x00-\x7f]/.test(texto) ? { mode: 'unicode' } : {}) },
    imageOptions: { mode: 'center', imageSize: tapa, margin: 1 },
    dotsOptions: { type: e.puntos, color: e.color, gradient: gradiente, size: 10 },
    cornersSquareOptions: { type: e.marco, ...deEsquina },
    cornersDotOptions: { type: e.marco, ...deEsquina },
    // 4 cuadros de margen: lo que pide la norma para que el lector lo distinga
    backgroundOptions: { margin: 4, color: e.transparente ? 'rgba(255,255,255,0)' : e.fondo },
  };
}
