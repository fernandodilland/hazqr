// Usa la página en Chrome con las mismas cabeceras de producción, descarga los códigos
// y los lee con ZXing y jsQR, dos lectores que la página no usa.
import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright-core';
import { readBarcodes, prepareZXingModule } from 'zxing-wasm/reader';
import jsQR from 'jsqr';
import { IDIOMAS, ruta as rutaDe } from '../src/idiomas.js';
import { content } from '../src/api.js';
import { TIPOS } from '../src/contenido.js';
import { PUNTOS, MARCOS } from '../src/estilo.js';

const raiz = join(import.meta.dirname, '../public');
const TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png' };
let navegador, servidor, origen;

before(async () => {
  prepareZXingModule({ overrides: { wasmBinary: await readFile(join(import.meta.dirname, '../node_modules/zxing-wasm/dist/reader/zxing_reader.wasm')) } });
  const csp = (await readFile(join(raiz, '_headers'), 'utf8')).match(/Content-Security-Policy: (.*)/)[1];
  servidor = http.createServer(async (q, r) => {
    const ruta = q.url.split('?')[0];
    try {
      const datos = await readFile(join(raiz, ruta.endsWith('/') ? `${ruta}index.html` : ruta));
      r.writeHead(200, { 'content-type': TIPO[extname(ruta)] ?? 'text/html', 'content-security-policy': csp }).end(datos);
    } catch { r.writeHead(404).end(); }
  }).listen(0, '127.0.0.1');
  await new Promise((s) => servidor.once('listening', s));
  origen = process.env.SITIO ?? `http://127.0.0.1:${servidor.address().port}`;
  navegador = await chromium.launch({ channel: 'chrome', args: process.env.CHROME_ARGS?.split('|') });
});
after(async () => { await navegador?.close(); servidor.close(); });

async function abre(opciones = {}) {
  const contexto = await navegador.newContext({ acceptDownloads: true, locale: 'es-MX', ...opciones });
  const p = await contexto.newPage();
  p.fallas = []; p.pedidos = [];
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) p.fallas.push(m.text()); });
  p.on('pageerror', (e) => p.fallas.push(String(e)));
  p.on('request', (q) => p.pedidos.push(q.url()));
  return p;
}
const listo = (p) => p.waitForFunction(() => ['e_bien', 'e_dudoso', 'e_mal'].includes(document.getElementById('estado').dataset.clave), null, { timeout: 15000 });
const pinta = (p, cambios) => p.evaluate((c) => {
  document.getElementById('estado').dataset.clave = '';
  for (const [id, v] of Object.entries(c)) {
    const e = document.getElementById(id);
    if (e.type === 'checkbox') e.checked = v; else e.value = v;
    e.dispatchEvent(new Event('input', { bubbles: true }));
  }
}, cambios);

async function descarga(p, boton) {
  const [d] = await Promise.all([p.waitForEvent('download'), p.click(boton)]);
  return { datos: await readFile(await d.path()), nombre: d.suggestedFilename() };
}

/** Convierte a píxeles, sobre blanco y al tamaño pedido, y lee con los dos lectores. */
async function lee(p, datos, mime, lado) {
  const plano = await p.context().newPage(); // sin la CSP del sitio
  const px = await plano.evaluate(async ([b64, m, n]) => {
    const img = new Image();
    img.src = `data:${m};base64,${b64}`;
    await img.decode();
    const c = Object.assign(document.createElement('canvas'), { width: n, height: n }).getContext('2d');
    c.fillStyle = '#fff'; c.fillRect(0, 0, n, n); c.drawImage(img, 0, 0, n, n);
    let s = ''; const d = c.getImageData(0, 0, n, n).data;
    for (let i = 0; i < d.length; i += 32768) s += String.fromCharCode(...d.subarray(i, i + 32768));
    return btoa(s);
  }, [datos.toString('base64'), mime, lado]);
  await plano.close();
  const data = new Uint8ClampedArray(Buffer.from(px, 'base64'));
  const [z] = await readBarcodes({ data, width: lado, height: lado, colorSpace: 'srgb' }, { formats: ['QRCode'], tryInvert: false });
  return { zxing: z?.text, jsqr: jsQR(data, lado, lado, { inversionAttempts: 'dontInvert' })?.data };
}
const ambos = (r, texto, nota) => { assert.equal(r.zxing, texto, `ZXing: ${nota}`); assert.equal(r.jsqr, texto, `jsQR: ${nota}`); };

const LOGO = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><circle cx="100" cy="100" r="98" fill="#b95c40"/><path d="M60 60h80v80H60z" fill="#fff"/></svg>');
const ponLogo = (p) => p.setInputFiles('#logo', { name: 'logo.svg', mimeType: 'image/svg+xml', buffer: LOGO });

const CASOS = {
  url: { url: 'ejemplo.com/ruta?a=1&b=ñ' },
  text: { texto: 'Acentos: áéíóú ñ ¿qué? y emoji 🚀\nsegunda línea' },
  wifi: { red: 'Casa; "Ñandú"', clave: 'a:b\\c,d', seguridad: 'WPA' },
  contact: { nombre: 'José', apellido: 'Núñez', tel: '+528112345678', correo: 'jose@ejemplo.com', empresa: 'Uno, Dos' },
  whatsapp: { tel: '8112345678', mensaje: '¡Hola! ¿Precio?' },
  phone: { tel: '+528112345678' },
  sms: { tel: '+528112345678', mensaje: 'Hola' },
  email: { correo: 'a@ejemplo.com', asunto: 'Cotización', mensaje: 'Línea 1' },
  maps: { lugar: '25.6693, -100.3098' },
  event: { titulo: 'Junta', inicio: '2027-01-05T10:00', fin: '2027-01-05T11:00', lugar: 'Sala 2' },
};

describe('página', { concurrency: 4 }, () => {

test('los 10 tipos se descargan en PNG y SVG y se leen', { timeout: 60000 }, async () => {
  assert.deepEqual(Object.keys(CASOS).sort(), Object.keys(TIPOS).sort());
  await Promise.all(Object.entries(CASOS).map(async ([tipo, v]) => {
    const p = await abre();
    await p.goto(origen);
    await p.click(`#tipos button[value=${tipo}]`);
    await pinta(p, Object.fromEntries(Object.entries(v).map(([k, x]) => [`c-${k}`, x])));
    await listo(p);
    assert.match(await p.textContent('#estado'), /Comprobado/, tipo);
    const texto = TIPOS[tipo].armar(v, { lada: '52' });
    const png = await descarga(p, '#bajar-png');
    assert.equal(png.datos.readUInt32BE(16), 1024);
    ambos(await lee(p, png.datos, 'image/png', 1024), texto, `${tipo} png`);
    const svg = await descarga(p, '#bajar-svg');
    assert.match(svg.nombre, /\.svg$/);
    assert.match(svg.datos.toString(), /<svg[^>]* width="1024" height="1024"/);
    ambos(await lee(p, svg.datos, 'image/svg+xml', 600), texto, `${tipo} svg`);
    assert.deepEqual(p.fallas, []);
    assert.deepEqual(p.pedidos.filter((u) => !u.startsWith(origen) && !/^(blob|data):/.test(u)), [], 'no debe salir nada a otro sitio');
    await p.context().close();
  }));
});

/** Lo mismo que se ve en pantalla, a 500 px y sobre blanco, sin pasar por la descarga. */
async function leePantalla(p) {
  const px = await p.evaluate(() => {
    const c = Object.assign(document.createElement('canvas'), { width: 500, height: 500 }).getContext('2d');
    c.fillStyle = '#fff'; c.fillRect(0, 0, 500, 500); c.drawImage(document.getElementById('vista'), 0, 0, 500, 500);
    let s = ''; const d = c.getImageData(0, 0, 500, 500).data;
    for (let i = 0; i < d.length; i += 32768) s += String.fromCharCode(...d.subarray(i, i + 32768));
    return btoa(s);
  });
  const data = new Uint8ClampedArray(Buffer.from(px, 'base64'));
  const [z] = await readBarcodes({ data, width: 500, height: 500, colorSpace: 'srgb' }, { formats: ['QRCode'], tryInvert: false });
  return { zxing: z?.text, jsqr: jsQR(data, 500, 500, { inversionAttempts: 'dontInvert' })?.data };
}

const COMBOS = PUNTOS.flatMap((a) => MARCOS.map((b) => [a, b]));
for (const logo of [0, 25, 35]) test(`las ${COMBOS.length} combinaciones de estilo se leen, logo ${logo} %`, { timeout: 60000 }, async () => {
  const texto = 'https://ejemplo.com/una-ruta-normal?origen=cartel';
  const p = await abre();
  await p.goto(origen);
  await pinta(p, { 'c-url': texto });
  if (logo) { await ponLogo(p); await p.waitForSelector('#logo-opciones:not([hidden])'); await pinta(p, { 'e-logo': String(logo) }); }
  const malos = [];
  for (const [a, b] of COMBOS) {
    await pinta(p, { 'e-puntos': a, 'e-marco': b });
    await listo(p);
    const dicho = await p.textContent('#estado');
    const r = await leePantalla(p);
    if (r.zxing !== texto || r.jsqr !== texto || !/Comprobado/.test(dicho)) malos.push(`${a}/${b} zxing=${r.zxing === texto} jsqr=${r.jsqr === texto} ${dicho}`);
  }
  assert.deepEqual(malos, []);
  assert.deepEqual(p.fallas, []);
  await p.context().close();
});

test('estilos listos, colores y avisos', { timeout: 60000 }, async () => {
  const p = await abre();
  await p.goto(origen);
  await pinta(p, { 'c-url': 'https://ejemplo.com' });
  await ponLogo(p);
  for (const b of await p.$$('#listos button')) {
    await p.evaluate(() => { document.getElementById('estado').dataset.clave = ''; });
    await b.click();
    await listo(p);
    assert.equal(await p.textContent('#aviso-color'), '');
    ambos(await lee(p, (await descarga(p, '#bajar-png')).datos, 'image/png', 500), 'https://ejemplo.com', await b.textContent());
  }
  await pinta(p, { 'e-transparente': true });
  await listo(p);
  ambos(await lee(p, (await descarga(p, '#bajar-png')).datos, 'image/png', 500), 'https://ejemplo.com', 'transparente sobre blanco');
  await pinta(p, { 'e-transparente': false, 'e-degradado': false, 'e-color': '#ffee88', 'e-fondo': '#ffffff' });
  await listo(p);
  assert.match(await p.textContent('#aviso-color'), /se parecen demasiado/);
  assert.doesNotMatch(await p.textContent('#estado'), /Comprobado/);
  await pinta(p, { 'e-color': '#ffffff', 'e-fondo': '#000000' });
  await listo(p);
  assert.match(await p.textContent('#aviso-color'), /más claro que el fondo/);
  assert.deepEqual(p.fallas, []);
  await p.context().close();
});

test('límites, enlace compartido y copiar', { timeout: 60000 }, async () => {
  const p = await abre({ permissions: ['clipboard-read', 'clipboard-write'] });
  await p.goto(`${origen}/#wifi&1=Mi%20red&2=clave1234&3=WPA&s=300x300`);
  await listo(p);
  assert.equal(await p.inputValue('#c-red'), 'Mi red');
  await p.selectOption('#e-puntos', 'dot');
  await p.click('#compartir');
  await p.waitForFunction(() => document.getElementById('mensaje').textContent.startsWith('Enlace copiado. Incluye la contraseña'));
  const url = await p.evaluate(() => navigator.clipboard.readText());
  assert.match(url, /#wifi&red=Mi%20red&clave=clave1234&seguridad=WPA&puntos=dot&medida=300$/);
  await listo(p);
  await p.click('#copiar');
  await p.waitForFunction(() => document.getElementById('mensaje').textContent === 'Imagen copiada.');
  assert.deepEqual(await p.evaluate(async () => (await navigator.clipboard.read())[0].types), ['image/png']);
  await p.click('#tipos button[value=text]');
  await pinta(p, { 'c-texto': 'x'.repeat(4000) });
  await p.waitForFunction(() => /demasiado contenido/.test(document.getElementById('estado').textContent));
  assert.equal(await p.isDisabled('#bajar-png'), true);
  await pinta(p, { 'c-texto': 'corto' });
  await listo(p);
  assert.equal(await p.isDisabled('#bajar-png'), false);
  assert.deepEqual(p.fallas, []);
  await p.context().close();
});

test('la medida física queda en los archivos y el código se lee', { timeout: 60000 }, async () => {
  const p = await abre();
  await p.goto(origen);
  const texto = 'https://ejemplo.com';
  await pinta(p, { 'c-url': texto });
  await listo(p);
  assert.match(await p.textContent('#medida-info'), /1024 × 1024 px/);
  // [unidad, medida, px del PNG, píxeles por metro, medida del SVG]
  for (const [unidad, medida, px, porMetro, svg] of [['cm', '5', 591, 11820, '5cm'], ['mm', '30', 354, 11800, '30mm'], ['in', '2', 600, 11811, '2in'], ['m', '1.5', 4096, 2731, '150cm'], ['px', '800', 800, null, '800']]) {
    await pinta(p, { 'e-unidad': unidad });
    await pinta(p, { 'e-medida': medida });
    await listo(p);
    const a = await descarga(p, '#bajar-png');
    assert.equal(a.nombre, `qr-url-${medida}${unidad}.png`);
    assert.equal(a.datos.readUInt32BE(16), px);
    const i = a.datos.indexOf('pHYs');
    assert.equal(i > 0 ? a.datos.readUInt32BE(i + 4) : null, porMetro, unidad);
    ambos(await lee(p, a.datos, 'image/png', 600), texto, `${medida} ${unidad}`);
    const b = await descarga(p, '#bajar-svg');
    assert.ok(b.datos.toString().includes(` width="${svg}" height="${svg}"`), unidad);
    ambos(await lee(p, b.datos, 'image/svg+xml', 600), texto, `svg ${medida} ${unidad}`);
  }
  await pinta(p, { 'e-medida': '' });
  assert.equal(await p.isDisabled('#bajar-png'), true);
  assert.match(await p.textContent('#medida-info'), /mayor que cero/);
  await pinta(p, { 'e-medida': '2.54', 'e-unidad': 'px' });
  assert.match(await p.textContent('#medida-info'), /mínimo/);
  assert.deepEqual(p.fallas, []);
  await p.context().close();
});

const CODIGOS = Object.keys(IDIOMAS);
for (let i = 0; i < 6; i++) test(`idiomas ${i + 1} de 6: sin errores, sin desbordes y con el código comprobado`, { timeout: 90000 }, async () => {
  for (const c of CODIGOS.filter((_, n) => n % 6 === i)) {
    const p = await abre({ viewport: { width: 320, height: 800 } });
    await p.goto(origen + rutaDe(c));
    const t = JSON.parse(await readFile(join(import.meta.dirname, `../src/idiomas/${c}.json`), 'utf8'));
    assert.deepEqual(await p.evaluate(() => [document.documentElement.lang, document.documentElement.dir, document.querySelector('.idiomas [aria-current]').lang, document.title]), [c, IDIOMAS[c].rtl ? 'rtl' : '', c, t.titulo]);
    const sale = () => p.evaluate(() => {
      const anchos = [...document.querySelectorAll('button, select, label, h1, h2, h3, legend, .estado, .ayuda, .idiomas summary, .boton, footer a, dt, dd')].filter((e) => e.offsetParent && !e.closest('.oculto'));
      return [document.documentElement.scrollWidth > innerWidth ? 'página' : '', ...anchos.filter((e) => { const r = e.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1 || (e.matches('button') && e.scrollWidth > e.clientWidth + 1); }).map((e) => e.id || e.textContent.slice(0, 30))].filter(Boolean);
    });
    await pinta(p, { 'e-degradado': true, 'e-esquinas': true, 'e-transparente': true, 'e-unidad': 'cm', 'e-medida': '5' });
    for (const k of Object.keys(TIPOS)) {
      await p.click(`#tipos button[value=${k}]`);
      assert.deepEqual(await sale(), [], `${c} ${k}`);
    }
    await p.click('#tipos button[value=phone]');
    await pinta(p, { 'c-tel': '+15550100000' });
    await listo(p);
    assert.equal(await p.textContent('#estado'), t.e_bien, c);
    assert.doesNotMatch(await p.evaluate(() => document.body.innerText), /undefined|\{\w+\}|NaN/, c);
    await p.click('.idiomas summary');
    assert.deepEqual(await sale(), [], `${c} con la lista abierta`);
    assert.ok(await p.evaluate(() => { const r = document.querySelector('.idiomas ul').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }), `${c}: la lista cabe`);
    assert.deepEqual(p.fallas, [], c);
    await p.context().close();
  }
});

test('la portada abre en el idioma del navegador', { timeout: 60000 }, async () => {
  await Promise.all(Object.entries({
    'es-AR': '/', 'en-GB': '/en/', 'pt-PT': '/pt-br/', 'nb-NO': '/no/', 'zh-TW': '/zh-hant/', 'zh-CN': '/zh-hans/', 'he-IL': '/he/', 'fil-PH': '/fil/', 'sw-KE': '/',
  }).map(async ([locale, va]) => {
    const p = await abre({ locale });
    await p.goto(origen, { waitUntil: 'networkidle' });
    assert.equal(new URL(p.url()).pathname, va, locale);
    assert.deepEqual(p.fallas, []);
    await p.context().close();
  }));
  // Lo elegido a mano manda; un diseño compartido y los buscadores se quedan donde están
  const p = await abre({ locale: 'fr-FR' });
  await p.goto(origen);
  await p.waitForURL('**/fr/');
  await p.click('.idiomas summary');
  await p.click('.idiomas a[lang=es]');
  await p.waitForFunction(() => document.documentElement.lang === 'es' && document.querySelector('#tipos button'));
  await p.goto(origen, { waitUntil: 'networkidle' });
  assert.equal(new URL(p.url()).pathname, '/');
  await p.goto(`${origen}/de/`);
  await p.click('.idiomas summary');
  await p.click('.idiomas a[lang=ja]');
  await p.waitForURL('**/ja/');
  await p.goto(origen);
  await p.waitForURL('**/ja/');
  await p.context().close();
  for (const [ruta, mas] of [['/#url&url=a.mx', {}], ['/', { userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1)' }], ['/ko/', {}]]) {
    const q = await abre({ locale: 'fr-FR', ...mas });
    await q.goto(origen + ruta, { waitUntil: 'networkidle' });
    assert.equal(new URL(q.url()).pathname, ruta.split('#')[0]);
    await q.context().close();
  }
});

test('cambiar de idioma conserva lo escrito, el estilo y el logo', { timeout: 60000 }, async () => {
  const p = await abre();
  await p.goto(origen);
  await p.click('#tipos button[value=wifi]');
  await pinta(p, { 'c-red': 'Mi red', 'c-clave': 'clave1234', 'e-puntos': 'dot' });
  await ponLogo(p);
  await p.waitForSelector('#logo-opciones:not([hidden])');
  await p.click('.idiomas summary');
  assert.equal(await p.locator('.idiomas li').count(), 42);
  await p.click('.idiomas a[lang=fr]');
  await p.waitForURL('**/fr/');
  await listo(p);
  assert.deepEqual([await p.inputValue('#c-red'), await p.inputValue('#c-clave'), await p.inputValue('#e-puntos'), await p.isVisible('#logo-mini')], ['Mi red', 'clave1234', 'dot', true]);
  assert.equal(await p.evaluate(() => sessionStorage.length), 0, 'no debe quedar guardado');
  assert.ok(!p.pedidos.some((u) => /clave1234/.test(u)));
  await p.click('.idiomas summary');
  await p.keyboard.press('Escape');
  assert.equal(await p.evaluate(() => document.querySelector('.idiomas').open), false);
  assert.deepEqual(p.fallas, []);
  await p.context().close();
});

test('pie para IA: copia la página, el prompt y el MCP sin pedir nada', { timeout: 60000 }, async () => {
  const p = await abre({ permissions: ['clipboard-read', 'clipboard-write'] });
  for (const donde of ['/', '/ar/', '/en/api/']) {
    await p.goto(origen + donde);
    p.pedidos.length = 0;
    const [pagina, prompt, mcp] = await p.$$('.pie-ia [data-copiar]');
    const copia = async (a) => {
      const antes = await a.textContent();
      await a.click();
      await p.waitForFunction(([e, x]) => e.textContent !== x, [a, antes]);
      return p.evaluate(() => navigator.clipboard.readText());
    };
    assert.equal(await copia(pagina), await readFile(join(raiz, `${donde}index.md`), 'utf8'));
    assert.match(await copia(prompt), /https:\/\/qr\.fernandodilland\.com\/llms\.txt/);
    assert.equal(await copia(mcp), await readFile(join(raiz, 'mcp.json'), 'utf8'));
    assert.deepEqual(p.pedidos.filter((u) => !u.endsWith('/favicon.svg')), []);
  }
  assert.deepEqual(p.fallas, []);
  await p.context().close();
});

test('la API se encuentra arriba y en el pie, y cada enlace llega a su sección', { timeout: 60000 }, async () => {
  for (const [desde, va] of [['/', '/api/'], ['/ar/', '/en/api/'], ['/en/', '/en/api/']]) {
    const p = await abre();
    await p.goto(origen + desde);
    const enlaces = await p.$$eval('.boton, .pie-api a', (a) => a.map((e) => e.getAttribute('href')));
    assert.deepEqual(enlaces, [va, `${va}#link`, `${va}#javascript`, `${va}#mcp`, '/api/v1/schema.json']);
    await p.click('.boton');
    await p.waitForURL(`**${va}`);
    for (const e of enlaces.slice(1, 4)) assert.equal(await p.locator(`h2${e.slice(va.length)}`).count(), 1, e);
    assert.deepEqual(p.fallas, []);
    await p.context().close();
  }
});

test('los enlaces en inglés de llms.txt abren el diseño', { timeout: 60000 }, async () => {
  const ejemplos = (await readFile(join(raiz, 'llms.txt'), 'utf8')).match(/^- https:\/\/\S+#\S+$/gm).map((l) => new URL(l.slice(2)));
  assert.equal(ejemplos.length, 4);
  for (const u of ejemplos) {
    const p = await abre();
    await p.goto(origen + u.pathname + u.hash);
    await listo(p);
    const datos = Object.fromEntries(u.hash.slice(1).split('&').slice(1).map((x) => x.split('=').map(decodeURIComponent)));
    const r = await leePantalla(p);
    ambos(r, content({ type: u.hash.slice(1).split('&')[0], ...datos }), u.hash);
    await p.context().close();
  }
});

test('la API se importa desde otro sitio, y sus PNG y SVG se leen', { timeout: 60000 }, async () => {
  const p = await abre();
  await p.route('https://otro.example/', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>otro</title>' }));
  await p.goto('https://otro.example/');
  const url = process.env.SITIO ? `${origen}/api/v1/hazqr.js` : `data:text/javascript;base64,${(await readFile(join(raiz, 'api/v1/hazqr.js'))).toString('base64')}`;
  const pedido = { type: 'wifi', ssid: 'Café', password: 'a;b', style: 'ocean', size: 5, unit: 'cm' };
  const [svg, png] = await p.evaluate(async ([u, o]) => {
    const q = await import(u);
    const logo = 'data:image/svg+xml;base64,' + btoa('<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><circle cx="10" cy="10" r="10" fill="#b95c40"/></svg>');
    const b = new Uint8Array(await (await q.png({ ...o, logo })).arrayBuffer());
    return [await q.svg(o), btoa(b.reduce((t, x) => t + String.fromCharCode(x), ''))];
  }, [url, pedido]);
  assert.match(svg, /^<svg[^>]* width="5cm" height="5cm"/);
  ambos(await lee(p, Buffer.from(svg), 'image/svg+xml', 600), content(pedido), 'svg de la API');
  ambos(await lee(p, Buffer.from(png, 'base64'), 'image/png', 591), content(pedido), 'png de la API');
  assert.deepEqual(p.fallas, []);
  await p.context().close();
});

test('en celular no se desborda', { timeout: 30000 }, async () => {
  for (const width of [320, 390]) {
    const p = await abre({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await p.goto(origen);
    for (const t of Object.keys(TIPOS)) {
      await p.click(`#tipos button[value=${t}]`);
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${t} a ${width}`);
    }
    await p.context().close();
  }
});

});
