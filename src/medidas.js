// Medida del código. Siempre es cuadrado: basta un lado, que incluye el margen blanco.

export const UNIDADES = ['px', 'mm', 'cm', 'm', 'in'];
const EN_MM = { mm: 1, cm: 10, m: 1000, in: 25.4 };
const PPP = 300; // puntos por pulgada: lo habitual en imprenta
export const PX_MAXIMO = 4096; // más grande, Safari en iPhone no lo dibuja
const PX_MINIMO = 64;
const MM_MINIMO = 5;
const MM_MAXIMO = 10000;

const redondo = (n) => String(+n.toFixed(n < 10 ? 2 : 1));

/** Lo que mide el archivo, o { error, limite } si la medida no sirve (la clave del aviso y [cantidad, unidad]). `mm` solo existe en unidades físicas. */
export function medir(valor, unidad) {
  const n = Number(valor);
  if (!(n > 0)) return { error: 'm_cero' };
  if (unidad === 'px') {
    if (n < PX_MINIMO) return { error: 'm_minimo', limite: [PX_MINIMO, 'px'] };
    if (n > PX_MAXIMO) return { error: 'm_maximo_px', limite: [PX_MAXIMO, 'px'] };
    return { px: Math.round(n), svg: String(Math.round(n)) };
  }
  const mm = n * EN_MM[unidad];
  if (mm < MM_MINIMO) return { error: 'm_minimo', limite: [MM_MINIMO, 'mm'] };
  if (mm > MM_MAXIMO) return { error: 'm_maximo', limite: [MM_MAXIMO / 1000, 'm'] };
  const px = Math.min(PX_MAXIMO, Math.max(PX_MINIMO, Math.round((mm / 25.4) * PPP)));
  // SVG no tiene metros
  return { mm, px, ppp: Math.round(px / (mm / 25.4)), svg: unidad === 'm' ? `${+(mm / 10).toFixed(4)}cm` : `${n}${unidad}` };
}

/** Pasa la medida a otra unidad; entre píxeles y físicas, a 300 puntos por pulgada. */
export function convertir(valor, de, a) {
  const n = Number(valor);
  if (!(n > 0) || de === a) return String(valor);
  const mm = de === 'px' ? (n / PPP) * 25.4 : n * EN_MM[de];
  if (a === 'px') return String(Math.min(PX_MAXIMO, Math.max(PX_MINIMO, Math.round((mm / 25.4) * PPP))));
  return a === 'm' ? String(+(mm / 1000).toFixed(3)) : redondo(mm / EN_MM[a]);
}

/** Avisos de la medida: { grave, avisos: [[clave, datos], …] }. `cuadros` es cuántos cuadritos tiene el código por lado, con todo y margen.
 *  `mide(cantidad, unidad)` escribe una medida como se acostumbra en el idioma de la página. */
export function explicar(m, cuadros, mide) {
  if (m.error) return { grave: true, avisos: [[m.error, m.limite && { n: mide(...m.limite) }]] };
  // Mínimo por cuadrito: 3 px en pantalla, 0.4 mm impreso
  if (m.mm ? m.mm / cuadros < 0.4 : m.px / cuadros < 3) return { grave: true, avisos: [['m_chico']] };
  if (!m.mm) return { grave: false, avisos: [['m_px', { n: m.px }]] };
  // Regla práctica: se lee hasta a unas 10 veces su ancho, sin contar el margen
  const alcance = (m.mm * (cuadros - 8)) / cuadros;
  const distancia = alcance >= 100 ? mide(Math.round(alcance / 10) / 10, 'm') : mide(Math.round(alcance), 'cm');
  return { grave: false, avisos: [['m_alcance', { distancia }], m.ppp < 150 ? ['m_borroso'] : ['m_png', { px: m.px, ppp: m.ppp }]] };
}

const TABLA = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let i = 0; i < 8; i++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = TABLA[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

/** Guarda en el PNG su medida física (bloque pHYs) para que los programas lo impriman a ese tamaño. */
export function pngConMedida(bytes, { mm, px }) {
  if (!mm) return bytes;
  const bloque = new Uint8Array(21);
  const v = new DataView(bloque.buffer);
  v.setUint32(0, 9);
  bloque.set([0x70, 0x48, 0x59, 0x73], 4); // «pHYs»
  const porMetro = Math.round(px / (mm / 1000));
  v.setUint32(8, porMetro);
  v.setUint32(12, porMetro);
  bloque[16] = 1; // unidad: metro
  v.setUint32(17, crc(bloque.subarray(4, 17)));
  // Va justo después de IHDR: 8 de firma + 25 de IHDR. Si el navegador ya puso uno, se quita.
  const partes = [bytes.subarray(0, 33), bloque];
  const vista = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let i = 33; i < bytes.length;) {
    const fin = i + 12 + vista.getUint32(i);
    if (vista.getUint32(i + 4) !== 0x70485973) partes.push(bytes.subarray(i, fin));
    i = fin;
  }
  const salida = new Uint8Array(partes.reduce((s, p) => s + p.length, 0));
  partes.reduce((i, p) => (salida.set(p, i), i + p.length), 0);
  return salida;
}

/** El mismo SVG, con el lado que se le pida. */
export const svgConMedida = (svg, lado) =>
  svg.replace(/<svg([^>]*?)>/, (_, a) => `<svg${a.replace(/\s(width|height)="[^"]*"/g, '')} width="${lado}" height="${lado}">`);
