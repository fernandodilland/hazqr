// La página del generador, en un idioma.
import { TIPOS } from '../src/contenido.js';
import { IDIOMAS, ruta } from '../src/idiomas.js';

export const SITIO = 'https://qr.fernandodilland.com';
export const escapa = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** La documentación de la API está en español e inglés. */
export const rutaApi = (idioma) => (idioma === 'es' ? '/api/' : '/en/api/');
/** Datos dentro de <script>: no se ejecutan, y ningún texto puede cerrar la etiqueta. */
const enScript = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

/** El Markdown que copia el pie: va en la página para no tener que pedirlo. */
export const copia = (md) => `<script type="application/json" id="pagina-md">${enScript(md)}</script>`;

export const POR_NOMBRE = Object.entries(IDIOMAS).sort(([, a], [, b]) => a.nombre.localeCompare(b.nombre, 'es'));
const bandera = (l, mas = '') => `<img src="/banderas/${l.bandera}.svg" width="20" height="20" alt=""${mas}>`;

export const selector = (t, actual, aDonde = ruta, lista = POR_NOMBRE) => `<nav class="cambia" aria-label="${escapa(t.cambiar_idioma)}">
      <details class="idiomas">
        <summary title="${escapa(t.cambiar_idioma)}">${bandera(IDIOMAS[actual])}<span class="oculto">${escapa(t.idioma)}: </span><span>${IDIOMAS[actual].nombre}</span></summary>
        <ul>
${lista.map(([c, l]) => `          <li><a href="${aDonde(c)}" lang="${c}" hreflang="${c}"${c === actual ? ' aria-current="true"' : ''}>${bandera(l, ' loading="lazy" decoding="async"')}<span>${l.nombre}</span></a></li>`).join('\n')}
        </ul>
      </details>
    </nav>`;

export const alternas = (aDonde, codigos, general) => [...codigos.map((c) => [c, c]), ['x-default', general]]
  .map(([h, c]) => `  <link rel="alternate" hreflang="${h}" href="${SITIO}${aDonde(c)}">`).join('\n');

export const MCP_CONFIG = `${JSON.stringify({ mcpServers: { hazqr: { command: 'npx', args: ['-y', `${SITIO}/mcp.tgz`] } } }, null, 2)}\n`;

export function pie(t, idioma, md) {
  const prompt = t.ia_prompt.replace('{llms}', `${SITIO}/llms.txt`);
  const q = encodeURIComponent(prompt);
  const fuera = [
    ['ChatGPT', `https://chatgpt.com/?hints=search&q=${q}`],
    ['Claude', `https://claude.ai/new?q=${q}`],
    ['GitHub Copilot', `https://github.com/copilot?prompt=${q}`],
    ['Perplexity', `https://www.perplexity.ai/search?q=${q}`],
  ];
  return `<footer>
    <p>${escapa(t.hecho_por).replace('{nombre}', '<a href="https://fernandodilland.com">Fernando Dilland</a>')} · <a href="https://github.com/fernandodilland/hazqr">${escapa(t.codigo_abierto)}</a> · <a href="/licencias.txt">${escapa(t.licencias)}</a></p>
    <p>${escapa(t.marca)}</p>
    <p class="pie-api">
      <span>${escapa(t.api)}</span>
      <a href="${rutaApi(idioma)}#link">URL</a>
      <a href="${rutaApi(idioma)}#javascript">JavaScript</a>
      <a href="${rutaApi(idioma)}#mcp">MCP</a>
      <a href="/api/v1/schema.json">schema.json</a>
    </p>
    <p class="pie-ia" data-copiado="${escapa(t.copiado)}">
      <span>${escapa(t.para_ia)}</span>
      <a href="${md}" data-copiar>${escapa(t.copiar_pagina)}</a>
      <a href="${md}" type="text/markdown">${escapa(t.ver_md).replace('.md', '<bdi dir="ltr">.md</bdi>')}</a>
      <a href="/llms.txt" data-copiar="${escapa(prompt)}">${escapa(t.copiar_prompt)}</a>
${fuera.map(([n, u]) => `      <a href="${escapa(u)}" rel="nofollow">${n}</a>`).join('\n')}
      <a href="/llms.txt">llms.txt</a>
      <a href="/mcp.json" data-copiar="${escapa(MCP_CONFIG)}" title="${escapa(t.ia_mcp_nota)}">${escapa(t.copiar_mcp)}</a>
    </p>
  </footer>`;
}

export const cabeza = ({ idioma, titulo, descripcion, donde, md, alternos, propia, guion, antes = '', mas = '' }) => `<!doctype html>
<html lang="${idioma}"${IDIOMAS[idioma].rtl ? ' dir="rtl"' : ''}>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
${antes}  <title>${escapa(titulo)}</title>
  <meta name="description" content="${escapa(descripcion)}">
  <link rel="canonical" href="${SITIO}${donde}">
${alternos}
  <link rel="alternate" type="text/markdown" href="${md}">
  <meta name="color-scheme" content="light">
  <meta name="theme-color" content="#ffffff">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="${IDIOMAS[idioma].og}">
  <meta property="og:url" content="${SITIO}${donde}">
  <meta property="og:site_name" content="HazQR">
  <meta property="og:title" content="${escapa(titulo)}">
  <meta property="og:description" content="${escapa(descripcion)}">
  <meta property="og:image" content="${SITIO}/social.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:site" content="@fernandodilland">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
${propia ? ['instrument-serif', 'dm-sans'].map((f) => `  <link rel="preload" href="/fuentes/${f}.woff2" as="font" type="font/woff2" crossorigin>\n`).join('') : ''}  <link rel="stylesheet" href="/css/estilos.css">
  <script type="module" src="/js/${guion}.js"></script>
${mas}</head>`;

// Lo que ya va escrito en el HTML no se repite para app.js
const SOLO_HTML = /^(titulo|descripcion|encabezado|lema|sin_js|contenido|tu_codigo|aspecto|tipo_codigo|bajar|copiar_imagen|copiar_enlace|medida|unidad|listos|puntos|esquinas|correccion|correccion_ayuda|color|fondo|color2|color_esquinas|degradado|esquinas_color|transparente|logo|imagen|logo_medida|quitar|tu_logo|preguntas|[pr]\d|hecho_por|codigo_abierto|licencias|api|marca|ia_\w+|para_ia|copiar_\w+|ver_md|idioma|cambiar_idioma)$/;

export function pagina(idioma, t, md) {
  const donde = ruta(idioma);
  const x = Object.fromEntries(Object.entries(t).map(([k, v]) => [k, escapa(v)]));
  const datos = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebApplication', name: t.encabezado.replace(/\*/g, ''), alternateName: 'HazQR', url: SITIO + donde, description: t.descripcion, inLanguage: idioma, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', browserRequirements: 'JavaScript', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, license: 'https://opensource.org/license/mit', author: { '@type': 'Person', name: 'Fernando Dilland', url: 'https://fernandodilland.com' } },
      { '@type': 'FAQPage', inLanguage: idioma, mainEntity: [1, 2, 3, 4].map((n) => ({ '@type': 'Question', name: t[`p${n}`], acceptedAnswer: { '@type': 'Answer', text: t[`r${n}`] } })) },
    ],
  };
  const paraApp = Object.fromEntries(Object.entries(t).filter(([k]) => !SOLO_HTML.test(k)));
  const color = (id, texto, mas = '') => `<div class="color"${mas}><input type="color" id="e-${id}" data-estilo="${id}"><label for="e-${id}">${texto}</label></div>`;
  const casilla = (id, texto) => `<div class="casilla"><input type="checkbox" id="e-${id}" data-estilo="${id}"><label for="e-${id}">${texto}</label></div>`;
  return `${cabeza({ idioma, titulo: t.titulo, descripcion: t.descripcion, donde, md: `${donde}index.md`, alternos: alternas(ruta, Object.keys(IDIOMAS), 'es'), propia: IDIOMAS[idioma].propia, guion: 'app', antes: idioma === 'es' ? '  <script src="/js/deteccion.js"></script>\n' : '', mas: `  <script type="application/ld+json">${enScript(datos)}</script>\n` })}
<body>
  <header class="encabezado">
    <div>
      <h1>${x.encabezado.replace(/\*(.+)\*/, '<em>$1</em>')}</h1>
      <p>${x.lema}</p>
      <noscript><p class="nota grave">${x.sin_js}</p></noscript>
    </div>
    <div class="arriba">
    <a class="boton" href="${rutaApi(idioma)}" title="${x.api}">API</a>
    ${selector(t, idioma)}
    </div>
  </header>

  <main>
    <div class="tablero">
    <section class="tarjeta contenido" aria-labelledby="t-contenido">
      <h2 id="t-contenido">${x.contenido}</h2>
      <div id="tipos" class="opciones" role="group" aria-label="${x.tipo_codigo}"></div>
      <form id="formulario" novalidate>
        <div id="campos"></div>
      </form>
      <p id="aviso-tipo" class="nota"></p>
    </section>

    <section class="tarjeta resultado" aria-labelledby="t-resultado">
      <h2 id="t-resultado">${x.tu_codigo}</h2>
      <div id="marco"><canvas id="vista" width="720" height="720" role="img" aria-label="${x.alt}"></canvas></div>
      <p id="estado" class="estado" role="status"></p>
      <div class="acciones">
        <button id="bajar-png" class="fuerte" type="button">${x.bajar.replace('{formato}', 'PNG')}</button>
        <button id="bajar-svg" type="button">${x.bajar.replace('{formato}', 'SVG')}</button>
        <button id="copiar" type="button">${x.copiar_imagen}</button>
        <button id="compartir" type="button">${x.copiar_enlace}</button>
      </div>
      <fieldset class="medida">
        <legend id="t-medida">${x.medida}</legend>
        <input type="number" id="e-medida" data-estilo="medida" min="0" step="any" inputmode="decimal" aria-labelledby="t-medida" aria-describedby="medida-info">
        <select id="e-unidad" data-estilo="unidad" aria-label="${x.unidad}"></select>
      </fieldset>
      <p id="medida-info" class="ayuda" role="status"></p>
      <p id="mensaje" class="nota" role="status"></p>
    </section>

    <section class="tarjeta aspecto" aria-labelledby="t-aspecto">
      <h2 id="t-aspecto">${x.aspecto}</h2>
      <div id="listos" class="opciones" role="group" aria-label="${x.listos}"></div>
      <div class="rejilla">
        <div class="campo"><label for="e-puntos">${x.puntos}</label><select id="e-puntos" data-estilo="puntos"></select></div>
        <div class="campo"><label for="e-marco">${x.esquinas}</label><select id="e-marco" data-estilo="marco"></select></div>
        <div class="campo"><label for="e-nivel">${x.correccion}</label><select id="e-nivel" data-estilo="nivel" aria-describedby="a-nivel"></select></div>
      </div>
      <p class="ayuda" id="a-nivel">${x.correccion_ayuda}</p>
      <div class="colores">
        ${color('color', x.color)}
        ${color('fondo', x.fondo)}
        ${color('color2', x.color2, ' id="caja-color2" hidden')}
        ${color('colorEsquinas', x.color_esquinas, ' id="caja-esquinas" hidden')}
      </div>
      ${casilla('degradado', x.degradado)}
      ${casilla('esquinas', x.esquinas_color)}
      ${casilla('transparente', x.transparente)}
      <p id="aviso-color" class="nota" role="status"></p>

      <h3>${x.logo}</h3>
      <div class="campo">
        <label for="logo">${x.imagen}</label>
        <input type="file" id="logo" accept="image/png,image/jpeg,image/webp,image/svg+xml">
      </div>
      <p id="logo-error" class="nota grave" role="status"></p>
      <div id="logo-opciones" class="logo" hidden>
        <img id="logo-mini" alt="${x.tu_logo}" width="56" height="56">
        <div class="campo">
          <label for="e-logo">${x.logo_medida}: <span id="logo-valor"></span></label>
          <input type="range" id="e-logo" data-estilo="logo" min="15" max="35" step="1">
        </div>
        <button id="logo-quitar" type="button">${x.quitar}</button>
      </div>
    </section>
    </div>

    <section class="preguntas" aria-labelledby="t-preguntas">
      <h2 id="t-preguntas">${x.preguntas}</h2>
      <dl>
${[1, 2, 3, 4].map((n) => `        <div><dt>${x[`p${n}`]}</dt><dd>${x[`r${n}`]}</dd></div>`).join('\n')}
      </dl>
    </section>
  </main>

  ${pie(t, idioma, `${donde}index.md`)}
  <script type="application/json" id="textos">${enScript(paraApp)}</script>
  ${copia(md)}
</body>
</html>
`;
}

/** La misma página, en Markdown. */
export const paginaMd = (idioma, t) => `# ${t.encabezado.replace(/\*/g, '')}

> ${t.descripcion}

${SITIO}${ruta(idioma)}

${t.lema}

## ${t.tipo_codigo}

${Object.keys(TIPOS).map((k) => `- [${t[`tipo_${k}`]}](${SITIO}${ruta(idioma)}#${k})`).join('\n')}

## ${t.preguntas}

${[1, 2, 3, 4].map((n) => `### ${t[`p${n}`]}\n\n${t[`r${n}`]}`).join('\n\n')}

## ${t.api}

${SITIO}${rutaApi(idioma)}

## ${t.para_ia}

${SITIO}/llms.txt
`;
