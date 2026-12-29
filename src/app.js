import './comun.js';
import { QRCodeStyling } from '@liquid-js/qr-code-styling';
import { TIPOS, leerEnlace, escribirEnlace } from './contenido.js';
import { PUNTOS, MARCOS, NIVELES, LISTOS, INICIAL, sanear, cambios, revisarColores, opciones } from './estilo.js';
import { UNIDADES, medir, convertir, explicar, pngConMedida, svgConMedida } from './medidas.js';

const $ = (id) => document.getElementById(id);
const crea = (etiqueta, props = {}, ...hijos) => {
  const n = Object.assign(document.createElement(etiqueta), props);
  n.append(...hijos);
  return n;
};

// Los textos de la página, en su idioma (los pone scripts/genera.mjs desde src/idiomas/)
const IDIOMA = document.documentElement.lang;
const TEXTOS = JSON.parse($('textos').textContent);
const di = (clave, datos = {}) => TEXTOS[clave].replace(/\{(\w+)\}/g, (_, d) => datos[d]);
const REGION = IDIOMA === 'es' ? 'es-MX' : IDIOMA;
const NOMBRE_UNIDAD = { mm: 'millimeter', cm: 'centimeter', m: 'meter' };
const mide = (n, unidad) => {
  const cifras = { maximumFractionDigits: 1, numberingSystem: 'latn' };
  return NOMBRE_UNIDAD[unidad] ? n.toLocaleString(REGION, { ...cifras, style: 'unit', unit: NOMBRE_UNIDAD[unidad] }) : `${n} ${unidad}`;
};
const LADA = IDIOMA === 'es' ? { lada: '52' } : {}; // 10 dígitos sin lada: México, solo en la página en español

const EJEMPLO = 'https://qr.fernandodilland.com';
let tipo = 'url';
let estilo = { ...INICIAL };
let logo = '';
let actual = null; // { svg, texto } del código listo para descargar
let cuadros = 33; // cuadritos por lado del código dibujado, con margen
const escrito = {}; // lo capturado en cada tipo, para no perderlo al cambiar

/* Formulario del contenido */

function campo({ id, rotulo = `c_${id}`, tipo: t = 'text', ejemplo = '', opciones: lista, necesario, ayuda }) {
  const valor = escrito[tipo]?.[id] ?? '';
  let control;
  if (lista) {
    control = crea('select', {}, ...lista.map(([v, texto]) => crea('option', { value: v, textContent: TEXTOS[texto] ?? texto })));
    if (valor) control.value = valor;
  } else if (t === 'textarea') {
    control = crea('textarea', { rows: 3, placeholder: ejemplo, value: valor });
  } else if (t === 'checkbox') {
    control = crea('input', { type: 'checkbox', checked: !!valor });
  } else {
    // El enlace va como texto para aceptar direcciones sin https://
    control = crea('input', { type: t === 'url' ? 'text' : t, placeholder: ejemplo, value: valor, autocomplete: 'off' });
    if (t === 'url') control.inputMode = 'url';
  }
  control.id = `c-${id}`;
  control.name = id;
  if (['url', 'email'].includes(t) || id === 'red' || id === 'clave') Object.assign(control, { autocapitalize: 'none', spellcheck: false });
  // En árabe, hebreo, persa y urdu, estos datos se siguen escribiendo de izquierda a derecha
  if (['url', 'email', 'tel'].includes(t) || id === 'clave') control.dir = 'ltr';
  else if (['text', 'textarea'].includes(t) && !lista) control.dir = 'auto';
  if (necesario) control.required = true;
  const nombre = crea('label', { htmlFor: control.id, textContent: di(rotulo) });
  if (t === 'checkbox') return crea('div', { className: 'casilla' }, control, nombre);
  const caja = crea('div', { className: 'campo' }, nombre, control);
  if (ayuda) {
    caja.append(crea('p', { className: 'ayuda', id: `a-${id}`, textContent: di(ayuda) }));
    control.setAttribute('aria-describedby', `a-${id}`);
  }
  return caja;
}

function pintaTipo() {
  for (const b of $('tipos').children) b.setAttribute('aria-pressed', b.value === tipo);
  $('campos').replaceChildren(...TIPOS[tipo].campos.map(campo));
  $('aviso-tipo').textContent = TIPOS[tipo].aviso ? di(TIPOS[tipo].aviso) : '';
}

const valores = () => Object.fromEntries(TIPOS[tipo].campos.map(({ id }) => {
  const c = $(`c-${id}`);
  return [id, c.type === 'checkbox' ? (c.checked ? '1' : '') : c.value];
}));

/* Dibujo */

async function dibuja(svg, lado, fondo) {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.width = img.height = lado;
    img.src = url;
    await img.decode();
    const lienzo = crea('canvas', { width: lado, height: lado });
    const c = lienzo.getContext('2d', { willReadFrequently: true });
    if (fondo) { c.fillStyle = fondo; c.fillRect(0, 0, lado, lado); }
    c.drawImage(img, 0, 0, lado, lado);
    return lienzo;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Lee el código ya dibujado, en chico, como lo vería una cámara. */
async function seLee(svg, texto) {
  const { decodeQR } = await import('qr/decode.js');
  for (const lado of [360, 720]) {
    const lienzo = await dibuja(svg, lado, '#ffffff');
    try {
      if (decodeQR(lienzo.getContext('2d').getImageData(0, 0, lado, lado)) === texto) return true;
    } catch { /* no se pudo leer a este tamaño */ }
  }
  return false;
}

function estado(clase, clave) {
  $('estado').className = `estado ${clase}`;
  $('estado').dataset.clave = clave;
  $('estado').textContent = di(clave);
}

let vuelta = 0;
async function actualiza() {
  const mia = ++vuelta;
  const v = valores();
  escrito[tipo] = v;
  const problema = TIPOS[tipo].revisar?.(v);
  const texto = problema ? '' : TIPOS[tipo].armar(v, LADA);
  const colores = revisarColores(estilo);
  $('aviso-color').textContent = colores ? di(colores.clave) : '';
  $('aviso-color').classList.toggle('grave', !!colores?.grave);

  let svg;
  try {
    svg = await new QRCodeStyling(opciones(texto || EJEMPLO, estilo, logo)).serialize();
  } catch {
    if (mia !== vuelta) return;
    actual = null;
    habilita(false);
    $('vista').classList.add('ejemplo');
    return estado('mal', 'e_largo');
  }
  const lienzo = await dibuja(svg, 720);
  if (mia !== vuelta) return; // ya hay un cambio más nuevo
  cuadros = +svg.match(/viewBox="0 0 ([\d.]+)/)[1] / 10; // 10 por cuadrito, ver opciones()
  pintaMedida();
  $('vista').getContext('2d').clearRect(0, 0, 720, 720);
  $('vista').getContext('2d').drawImage(lienzo, 0, 0);
  $('vista').classList.toggle('ejemplo', !texto);
  $('marco').classList.toggle('sin-fondo', !!estilo.transparente);
  $('vista').setAttribute('aria-label', texto ? `${di('alt')}: ${di(`tipo_${tipo}`)}` : di('alt'));
  actual = texto ? { svg, texto } : null;
  habilita(!!texto);
  if (!texto) return estado('', problema || 'e_ejemplo');

  estado('', 'e_comprobando');
  const bien = await seLee(svg, texto);
  if (mia !== vuelta) return;
  if (!bien) estado('mal', 'e_mal');
  else if (colores?.grave) estado('mal', 'e_dudoso');
  else estado('bien', 'e_bien');
}

let espera;
const pronto = () => { clearTimeout(espera); espera = setTimeout(actualiza, 180); };

let hayCodigo = false;
function habilita(si) {
  hayCodigo = si;
  const sinMedida = !!medir(estilo.medida, estilo.unidad).error;
  for (const b of document.querySelectorAll('.acciones button')) b.disabled = !si || (sinMedida && b.id !== 'compartir');
}

function pintaMedida() {
  const { grave, avisos } = explicar(medir(estilo.medida, estilo.unidad), cuadros, mide);
  $('medida-info').textContent = avisos.map((a) => di(...a)).join(' ');
  $('medida-info').classList.toggle('grave', grave);
  habilita(hayCodigo);
}

/* Aspecto */

const controles = () => document.querySelectorAll('[data-estilo]');

function pintaEstilo() {
  for (const c of controles()) {
    const v = estilo[c.dataset.estilo];
    if (c.type === 'checkbox') c.checked = !!v; else c.value = v;
  }
  $('caja-color2').hidden = !estilo.degradado;
  $('caja-esquinas').hidden = !estilo.esquinas;
  $('e-fondo').disabled = !!estilo.transparente;
  $('logo-valor').textContent = `${estilo.logo} %`;
  pintaMedida();
}

for (const [id, lista, prefijo] of [['puntos', PUNTOS, 'p_'], ['marco', MARCOS, 'q_'], ['nivel', NIVELES, 'n_'], ['unidad', UNIDADES, 'u_']]) {
  $(`e-${id}`).append(...lista.map((v) => crea('option', { value: v, textContent: di(prefijo + v) })));
}
for (const c of controles()) {
  c.addEventListener('input', () => {
    if (c === $('e-unidad')) estilo.medida = convertir(estilo.medida, estilo.unidad, c.value);
    estilo[c.dataset.estilo] = c.type === 'checkbox' ? (c.checked ? '1' : '') : c.value;
    pintaEstilo();
    pronto();
  });
}
for (const [nombre, receta] of Object.entries(LISTOS)) {
  const boton = crea('button', { type: 'button', textContent: di(`l_${nombre}`) });
  const muestra = crea('span', { className: 'muestra' });
  const { color, color2, degradado } = { ...INICIAL, ...receta };
  muestra.style.background = degradado ? `linear-gradient(135deg, ${color}, ${color2})` : color;
  boton.prepend(muestra);
  boton.addEventListener('click', () => {
    estilo = { ...INICIAL, ...receta, nivel: estilo.nivel, logo: estilo.logo, medida: estilo.medida, unidad: estilo.unidad };
    pintaEstilo();
    pronto();
  });
  $('listos').append(boton);
}

/* Logo: se convierte a PNG aquí mismo, sin subirlo a ningún lado */

function muestraLogo(imagen) {
  logo = imagen;
  $('logo-error').textContent = '';
  $('logo-opciones').hidden = false;
  $('logo-mini').src = logo;
}

async function ponLogo(archivo) {
  const url = URL.createObjectURL(archivo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const [w, h] = [img.naturalWidth || 512, img.naturalHeight || 512];
    const escala = Math.min(1, 512 / Math.max(w, h));
    const lienzo = crea('canvas', { width: Math.max(1, Math.round(w * escala)), height: Math.max(1, Math.round(h * escala)) });
    lienzo.getContext('2d').drawImage(img, 0, 0, lienzo.width, lienzo.height);
    muestraLogo(lienzo.toDataURL('image/png'));
  } catch {
    $('logo-error').textContent = di('logo_error');
  } finally {
    URL.revokeObjectURL(url);
    pronto();
  }
}
$('logo').addEventListener('change', ({ target }) => { if (target.files[0]) ponLogo(target.files[0]); });
$('logo-quitar').addEventListener('click', () => {
  logo = '';
  $('logo').value = '';
  $('logo-opciones').hidden = true;
  $('logo').focus();
  pronto();
});

/* Descargar, copiar y compartir */

let borraMensaje;
function avisa(clave) {
  $('mensaje').textContent = di(clave);
  clearTimeout(borraMensaje);
  borraMensaje = setTimeout(() => { $('mensaje').textContent = ''; }, 4000);
}
const aBlob = (lienzo) => new Promise((si, no) => lienzo.toBlob((b) => (b ? si(b) : no(new Error('sin imagen'))), 'image/png'));
const png = async () => {
  const m = medir(estilo.medida, estilo.unidad);
  const blob = await aBlob(await dibuja(actual.svg, m.px));
  return new Blob([pngConMedida(new Uint8Array(await blob.arrayBuffer()), m)], { type: 'image/png' });
};

function guarda(blob, extension) {
  const url = URL.createObjectURL(blob);
  const a = crea('a', { href: url, download: `qr-${tipo}-${estilo.medida}${estilo.unidad}.${extension}` });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
$('bajar-png').addEventListener('click', async () => guarda(await png(), 'png'));
$('bajar-svg').addEventListener('click', () => {
  const lado = medir(estilo.medida, estilo.unidad).svg;
  guarda(new Blob([svgConMedida(actual.svg, lado)], { type: 'image/svg+xml' }), 'svg');
});
$('copiar').addEventListener('click', async () => {
  try {
    // Safari exige recibir la promesa en el mismo clic
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': png() })]);
    avisa('imagen_copiada');
  } catch {
    avisa('no_copia');
  }
});
$('compartir').addEventListener('click', async () => {
  const url = location.origin + location.pathname + escribirEnlace(tipo, escrito[tipo], cambios(estilo));
  try {
    await navigator.clipboard.writeText(url);
    avisa(tipo === 'wifi' && escrito.wifi.clave ? 'enlace_wifi' : logo ? 'enlace_sin_logo' : 'enlace_copiado');
  } catch {
    avisa('no_copia');
  }
});

/* Arranque */

$('tipos').append(...Object.keys(TIPOS).map((id) => {
  const b = crea('button', { type: 'button', value: id, textContent: di(`tipo_${id}`) });
  b.addEventListener('click', () => {
    escrito[tipo] = valores();
    tipo = id;
    pintaTipo();
    pronto();
  });
  return b;
}));

function abreEnlace() {
  const leido = leerEnlace(location.hash);
  if (!leido) return;
  tipo = leido.tipo;
  escrito[tipo] = leido.valores;
  estilo = sanear(leido.datos);
}

/* Cambio de idioma: lo escrito pasa a la otra página por sessionStorage y se borra al leerlo */

const GUARDADO = 'cambio-de-idioma';
document.querySelector('.idiomas').addEventListener('click', (e) => {
  const a = e.target.closest('a');
  if (!a) return;
  try { localStorage.setItem('idioma', a.lang.toLowerCase()); } catch { /* sin permiso para guardar */ }
  escrito[tipo] = valores();
  try { sessionStorage.setItem(GUARDADO, JSON.stringify({ tipo, escrito, estilo, logo })); } catch { /* no cabe o no se permite: se empieza de nuevo */ }
});
function recupera() {
  try {
    const g = JSON.parse(sessionStorage.getItem(GUARDADO));
    sessionStorage.removeItem(GUARDADO);
    if (!g || !Object.hasOwn(TIPOS, g.tipo)) return false;
    tipo = g.tipo;
    Object.assign(escrito, g.escrito);
    estilo = sanear(g.estilo);
    if (g.logo) muestraLogo(g.logo);
    return true;
  } catch { return false; }
}
$('campos').addEventListener('input', pronto);
$('formulario').addEventListener('submit', (e) => e.preventDefault());
addEventListener('hashchange', () => { abreEnlace(); pintaTipo(); pintaEstilo(); pronto(); });
if (!recupera()) abreEnlace();
pintaTipo();
pintaEstilo();
habilita(false);
actualiza();
