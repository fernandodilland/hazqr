import { QRCodeStyling } from '@liquid-js/qr-code-styling';
import { TIPOS, leerEnlace, escribirEnlace } from './contenido.js';
import { PUNTOS, MARCOS, NIVELES, LISTOS, INICIAL, sanear, cambios, revisarColores, opciones } from './estilo.js';
import { UNIDADES, medir, convertir, explicar, pngConMedida } from './medidas.js';

const $ = (id) => document.getElementById(id);
const crea = (etiqueta, props = {}, ...hijos) => {
  const n = Object.assign(document.createElement(etiqueta), props);
  n.append(...hijos);
  return n;
};

const EJEMPLO = 'https://qr.fernandodilland.com';
let tipo = 'url';
let estilo = { ...INICIAL };
let logo = '';
let actual = null; // { svg, texto } del código listo para descargar
let cuadros = 33; // cuadritos por lado del código dibujado, con margen
const escrito = {}; // lo capturado en cada tipo, para no perderlo al cambiar

/* Formulario del contenido */

function campo({ id, etiqueta, tipo: t = 'text', ejemplo = '', opciones: lista, necesario, ayuda }) {
  const valor = escrito[tipo]?.[id] ?? '';
  let control;
  if (lista) {
    control = crea('select', {}, ...lista.map(([v, texto]) => crea('option', { value: v, textContent: texto })));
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
  if (necesario) control.required = true;
  const rotulo = crea('label', { htmlFor: control.id, textContent: etiqueta });
  if (t === 'checkbox') return crea('div', { className: 'casilla' }, control, rotulo);
  const caja = crea('div', { className: 'campo' }, rotulo, control);
  if (ayuda) {
    caja.append(crea('p', { className: 'ayuda', id: `a-${id}`, textContent: ayuda }));
    control.setAttribute('aria-describedby', `a-${id}`);
  }
  return caja;
}

function pintaTipo() {
  for (const b of $('tipos').children) b.setAttribute('aria-pressed', b.value === tipo);
  $('campos').replaceChildren(...TIPOS[tipo].campos.map(campo));
  $('aviso-tipo').textContent = TIPOS[tipo].aviso ?? '';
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

function estado(clase, texto) {
  $('estado').className = `estado ${clase}`;
  $('estado').textContent = texto;
}

let vuelta = 0;
async function actualiza() {
  const mia = ++vuelta;
  const v = valores();
  escrito[tipo] = v;
  const problema = TIPOS[tipo].revisar?.(v);
  const texto = problema ? '' : TIPOS[tipo].armar(v);
  const colores = revisarColores(estilo);
  $('aviso-color').textContent = colores?.texto ?? '';
  $('aviso-color').classList.toggle('grave', !!colores?.grave);

  let svg;
  try {
    svg = await new QRCodeStyling(opciones(texto || EJEMPLO, estilo, logo)).serialize();
  } catch {
    if (mia !== vuelta) return;
    actual = null;
    habilita(false);
    $('vista').classList.add('ejemplo');
    return estado('mal', 'Es demasiado contenido para un código QR. Acórtalo o baja la corrección de errores.');
  }
  const lienzo = await dibuja(svg, 720);
  if (mia !== vuelta) return; // ya hay un cambio más nuevo
  cuadros = +svg.match(/viewBox="0 0 ([\d.]+)/)[1] / 10; // 10 por cuadrito, ver opciones()
  pintaMedida();
  $('vista').getContext('2d').clearRect(0, 0, 720, 720);
  $('vista').getContext('2d').drawImage(lienzo, 0, 0);
  $('vista').classList.toggle('ejemplo', !texto);
  $('marco').classList.toggle('sin-fondo', !!estilo.transparente);
  $('vista').setAttribute('aria-label', texto ? `Código QR de tipo ${TIPOS[tipo].nombre}` : 'Código QR de ejemplo');
  actual = texto ? { svg, texto } : null;
  habilita(!!texto);
  if (!texto) return estado('', problema || 'Este es un ejemplo. Llena los datos para hacer el tuyo.');

  estado('', 'Comprobando que se pueda leer…');
  const bien = await seLee(svg, texto);
  if (mia !== vuelta) return;
  if (!bien) estado('mal', 'No logramos leerlo. Prueba con más contraste, un logo más chico u otro estilo de puntos.');
  else if (colores?.grave) estado('mal', 'Aquí sí se leyó, pero con estos colores puede fallar en otros celulares.');
  else estado('bien', 'Comprobado: se lee bien.');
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
  const { grave, texto } = explicar(medir(estilo.medida, estilo.unidad), cuadros);
  $('medida-info').textContent = texto;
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

for (const [id, lista] of [['puntos', PUNTOS], ['marco', MARCOS], ['nivel', NIVELES], ['unidad', UNIDADES]]) {
  $(`e-${id}`).append(...lista.map(([v, t]) => crea('option', { value: v, textContent: t })));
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
  const boton = crea('button', { type: 'button', textContent: nombre });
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
    logo = lienzo.toDataURL('image/png');
    $('logo-error').textContent = '';
    $('logo-opciones').hidden = false;
    $('logo-mini').src = logo;
  } catch {
    $('logo-error').textContent = 'No se pudo abrir esa imagen. Usa PNG, JPG, WebP o SVG.';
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
function avisa(texto) {
  $('mensaje').textContent = texto;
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
  const a = crea('a', { href: url, download: `qr-${TIPOS[tipo].nombre.toLowerCase()}-${estilo.medida}${estilo.unidad}.${extension}` });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
$('bajar-png').addEventListener('click', async () => guarda(await png(), 'png'));
$('bajar-svg').addEventListener('click', () => {
  const lado = medir(estilo.medida, estilo.unidad).svg;
  guarda(new Blob([actual.svg.replace(/<svg([^>]*?)>/, (todo, a) => `<svg${a.replace(/\s(width|height)="[^"]*"/g, '')} width="${lado}" height="${lado}">`)], { type: 'image/svg+xml' }), 'svg');
});
$('copiar').addEventListener('click', async () => {
  try {
    // Safari exige recibir la promesa en el mismo clic
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': png() })]);
    avisa('Imagen copiada.');
  } catch {
    avisa('Este navegador no permite copiar imágenes. Usa Descargar PNG.');
  }
});
$('compartir').addEventListener('click', async () => {
  const url = location.origin + location.pathname + escribirEnlace(tipo, escrito[tipo], cambios(estilo));
  try {
    await navigator.clipboard.writeText(url);
    avisa(`Enlace copiado${logo ? ', sin el logo' : ''}. ${tipo === 'wifi' ? 'Incluye la contraseña: compártelo con cuidado.' : 'Incluye lo que escribiste.'}`);
  } catch {
    avisa('Este navegador no permitió copiar el enlace.');
  }
});

/* Arranque */

$('tipos').append(...Object.entries(TIPOS).map(([id, { nombre }]) => {
  const b = crea('button', { type: 'button', value: id, textContent: nombre });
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

$('campos').addEventListener('input', pronto);
$('formulario').addEventListener('submit', (e) => e.preventDefault());
addEventListener('hashchange', () => { abreEnlace(); pintaTipo(); pintaEstilo(); pronto(); });
abreEnlace();
pintaTipo();
pintaEstilo();
habilita(false);
actualiza();
