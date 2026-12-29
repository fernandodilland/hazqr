// API pública: un módulo que se importa desde /api/v1/hazqr.js o desde el paquete /mcp.tgz. Dibuja en el equipo de quien lo usa.
// Los nombres van en inglés; por dentro usa las mismas piezas que la página.
import { QRCodeStyling } from '@liquid-js/qr-code-styling';
import { DOMImplementation, XMLSerializer as Serializador } from '@xmldom/xmldom';
import { TIPOS, leerEnlace, escribirEnlace } from './contenido.js';
import { EN_INGLES, INICIAL, PUNTOS, MARCOS, NIVELES, LISTOS_EN, sanear, opciones, revisarColores } from './estilo.js';
import { IDIOMAS, ruta } from './idiomas.js';
import { UNIDADES, medir, svgConMedida } from './medidas.js';

const SITIO = 'https://qr.fernandodilland.com';
const MEDIDA = {
  m_cero: 'size must be a number greater than zero',
  m_minimo: 'size is too small: the minimum is 64 px or 5 mm',
  m_maximo: 'size is too large: the maximum is 10 m',
  m_maximo_px: 'size is too large: the maximum is 4096 px. For print, use another unit',
};
const COLOR = {
  k_parecidos: 'Low contrast: many phones will not be able to read it.',
  k_invertido: 'The code is lighter than its background: some readers do not recognize it.',
  k_justo: 'Borderline contrast: it may fail in low light or in print.',
  k_sin_fondo: 'Transparent background: place it on a light, plain surface.',
};
const DE_ESTILO = ['style', 'color', 'logo', ...EN_INGLES.map(([en]) => en)];
const VALORES = { dots: PUNTOS, corners: MARCOS, correction: NIVELES.filter(Boolean), unit: UNIDADES, style: Object.keys(LISTOS_EN) };

/** Revisa lo recibido y lo pasa a los nombres internos. Un nombre o valor equivocado es un error, no se ignora. */
function prepara(pedido) {
  if (!pedido || typeof pedido !== 'object') throw new TypeError('Pass an object, for example { type: "url", url: "https://example.com" }');
  const { type = 'url' } = pedido;
  if (!Object.hasOwn(TIPOS, type)) throw new TypeError(`Unknown type "${type}". Use one of: ${Object.keys(TIPOS).join(', ')}`);
  const { campos, armar, revisar } = TIPOS[type];
  const datos = {};
  for (const [k, v] of Object.entries(pedido)) {
    if (k === 'type' || v === undefined || v === null || v === false) continue;
    if (!DE_ESTILO.includes(k) && !campos.some((c) => c.en === k)) throw new TypeError(`Unknown option "${k}" for type "${type}". Fields: ${campos.map((c) => c.en).join(', ')}. Look: ${DE_ESTILO.join(', ')}`);
    if (VALORES[k] && !VALORES[k].includes(v)) throw new TypeError(`${k} must be one of: ${VALORES[k].join(', ')}`);
    if (k === 'color' || k.endsWith('_color') || (k === 'background' && v !== 'transparent')) {
      if (!/^#[\da-f]{6}$/i.test(v)) throw new TypeError(`${k} must be a color like #1f1a17`);
    }
    if (k === 'logo_size' && !(v >= 15 && v <= 35)) throw new TypeError('logo_size must be between 15 and 35 (percent of the width)');
    datos[k] = v === true ? '1' : String(v);
  }
  for (const c of campos) if (c.necesario && !datos[c.en]?.trim()) throw new TypeError(`Missing "${c.en}" for type "${type}"`);
  if (type === 'wifi' && datos.security && !['WPA', 'WEP', 'none', 'nopass'].includes(datos.security)) throw new TypeError('security must be one of: WPA, WEP, none');
  for (const c of campos) if (c.tipo === 'datetime-local' && datos[c.en] && !/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?$/.test(datos[c.en])) throw new TypeError(`${c.en} must be a local date and time like 2027-01-05T10:00`);
  const { valores } = leerEnlace(escribirEnlace(type, datos));
  if (revisar?.(valores)) throw new TypeError('The event ends before it starts');
  const texto = armar(valores);
  if (!texto) throw new TypeError(`The content of type "${type}" is empty`);
  const estilo = sanear(datos);
  const m = medir(estilo.medida, estilo.unidad);
  if (m.error || (datos.size !== undefined && !(+datos.size > 0))) throw new RangeError(MEDIDA[m.error ?? 'm_cero']);
  return { type, datos, texto, estilo, m, logo: datos.logo };
}

/** The text that the code carries. */
export const content = (pedido) => prepara(pedido).texto;

/** Address that opens the same design on the site, ready to download as PNG or SVG. `language` is one of the site's languages. */
export function link(pedido, { language = 'en' } = {}) {
  const idioma = Object.keys(IDIOMAS).find((c) => c.toLowerCase() === String(language).toLowerCase());
  if (!idioma) throw new TypeError(`language must be one of: ${Object.keys(IDIOMAS).join(', ')}`);
  const { type, datos, estilo } = prepara(pedido);
  const campos = Object.fromEntries(TIPOS[type].campos.map(({ en }) => [en, datos[en]]));
  const aspecto = {};
  for (const [en, es, casilla] of [['color', 'color'], ...EN_INGLES]) {
    if (casilla ? estilo[casilla] : estilo[es] !== INICIAL[es]) aspecto[en] = estilo[es];
  }
  if (estilo.transparente) aspecto.background = 'transparent';
  return `${SITIO}${ruta(idioma)}${escribirEnlace(type, campos, aspecto)}`;
}

/** Problems that would make the code hard to scan; empty when there are none. */
export const warnings = (pedido) => {
  const r = revisarColores(prepara(pedido).estilo);
  return r ? [COLOR[r.clave]] : [];
};

const enNavegador = () => typeof document !== 'undefined' && typeof XMLSerializer !== 'undefined';

/** The code as SVG text. */
export async function svg(pedido) {
  const { texto, estilo, m, logo } = prepara(pedido);
  if (logo && !enNavegador()) throw new Error('logo only works in a browser: open link() on the site and add it there');
  if (logo && !/^data:image\//.test(logo)) throw new TypeError('logo must be an image as a data: URL');
  const o = opciones(texto, estilo, logo);
  if (!enNavegador()) {
    globalThis.XMLSerializer ??= Serializador; // la librería lo busca como global
    o.document = new DOMImplementation().createDocument(null, '');
  }
  let dibujo;
  try { dibujo = await new QRCodeStyling(o).serialize(); } catch (e) { throw new RangeError('Too much content for a QR code: shorten it or lower the correction', { cause: e }); }
  return svgConMedida(dibujo.replace(/^<\?xml.*?\?>\s*/, ''), m.svg);
}

/** The code as a PNG Blob. Only in a browser. */
export async function png(pedido) {
  if (!enNavegador()) throw new Error('png() only works in a browser: use svg()');
  const { m } = prepara(pedido);
  const url = URL.createObjectURL(new Blob([await svg(pedido)], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const lienzo = Object.assign(document.createElement('canvas'), { width: m.px, height: m.px });
    lienzo.getContext('2d').drawImage(img, 0, 0, m.px, m.px);
    return await new Promise((si, no) => lienzo.toBlob((b) => (b ? si(b) : no(new Error('The browser could not create the image'))), 'image/png'));
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Everything the functions accept: types with their fields, and the options for the look. */
export const schema = {
  types: Object.fromEntries(Object.entries(TIPOS).map(([k, { campos }]) => [k, Object.fromEntries(campos.map((c) => [c.en, {
    ...(c.necesario ? { required: true } : {}),
    ...(c.tipo === 'checkbox' ? { type: 'boolean' } : { type: 'string' }),
    ...(c.opciones ? { values: ['WPA', 'WEP', 'none'] } : {}),
    ...(c.tipo === 'datetime-local' ? { format: 'YYYY-MM-DDTHH:MM, local time' } : {}),
    ...(k === 'whatsapp' && c.en === 'phone' ? { format: 'with country code, like +1 555 010 0000' } : {}),
  }]))])),
  look: {
    style: { values: VALORES.style },
    dots: { values: PUNTOS, default: INICIAL.puntos },
    corners: { values: MARCOS, default: INICIAL.marco },
    color: { format: '#rrggbb', default: INICIAL.color },
    gradient_color: { format: '#rrggbb' },
    corner_color: { format: '#rrggbb' },
    background: { format: '#rrggbb or transparent', default: INICIAL.fondo },
    correction: { values: VALORES.correction, default: 'M, or H with a logo' },
    size: { type: 'number', default: +INICIAL.medida, description: 'Length of each side, quiet zone included' },
    unit: { values: UNIDADES, default: INICIAL.unidad },
    logo: { format: 'data: URL of an image, browsers only' },
    logo_size: { type: 'number', minimum: 15, maximum: 35, default: +INICIAL.logo },
  },
};
