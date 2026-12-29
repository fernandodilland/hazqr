// Genera public/ desde src/: una página por idioma, sitemap, robots, los textos para IA, la API y el paquete MCP.
// Uso: npm run build. Con --revisa no escribe nada: falla si public/ no coincide con src/.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';
import { IDIOMAS, ruta } from '../src/idiomas.js';
import { schema } from '../src/api.js';
import { SITIO, MCP_CONFIG, POR_NOMBRE, alternas, cabeza, copia, escapa, pagina, paginaMd, pie, rutaApi, selector } from './pagina.mjs';
import { API, LLMS } from './textos-api.mjs';

const RAIZ = join(import.meta.dirname, '..');
const lee = (r) => readFileSync(join(RAIZ, r), 'utf8');
const { version, license, author } = JSON.parse(lee('package.json'));

/** Un .tar con fecha cero: el mismo contenido da siempre los mismos bytes. */
function tar(archivos) {
  const partes = [];
  for (const [nombre, contenido, modo] of archivos) {
    const datos = Buffer.from(contenido);
    const h = Buffer.alloc(512);
    const pon = (s, en) => h.write(s, en, 'latin1');
    pon(`package/${nombre}`, 0);
    pon(`${modo}\0`, 100); pon('0000000\0', 108); pon('0000000\0', 116);
    pon(`${datos.length.toString(8).padStart(11, '0')}\0`, 124);
    pon('00000000000\0', 136); pon('        ', 148); pon('0', 156); pon('ustar\x0000', 257);
    pon(`${h.reduce((a, b) => a + b, 0).toString(8).padStart(6, '0')}\0 `, 148);
    partes.push(h, datos, Buffer.alloc((512 - (datos.length % 512)) % 512));
  }
  return Buffer.concat([...partes, Buffer.alloc(1024)]);
}

/** El Markdown que usan nuestras páginas: títulos, párrafos, citas, listas, tablas y código. */
export function aHtml(md) {
  const linea = (s) => escapa(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, t, u) => `<a href="${u.replace(SITIO, '')}">${t}</a>`);
  const bloques = md.trim().split(/(^```[\s\S]*?^```$)/m).flatMap((p) => (p.startsWith('```') ? [p] : p.trim().split(/\n{2,}/))).filter(Boolean);
  return bloques.map((b) => {
    if (b.startsWith('```')) return `<pre tabindex="0"><code>${escapa(b.replace(/^```\w*\n|\n```$/g, ''))}</code></pre>`;
    const t = b.match(/^(#{2,3}) (.+)$/);
    if (t) return `<h${t[1].length}>${linea(t[2])}</h${t[1].length}>`;
    if (b.startsWith('- ')) return `<ul>\n${b.split('\n').map((x) => `<li>${linea(x.slice(2))}</li>`).join('\n')}\n</ul>`;
    if (b.startsWith('| ')) {
      const [cabezas, , ...filas] = b.split('\n').map((f) => f.slice(2, -2).split(' | ').map((x) => linea(x.trim())));
      return `<div class="desliza" tabindex="0"><table>\n<thead><tr>${cabezas.map((x) => `<th scope="col">${x}</th>`).join('')}</tr></thead>\n<tbody>\n${filas.map((f) => `<tr>${f.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('\n')}\n</tbody>\n</table></div>`;
    }
    return `<p>${linea(b)}</p>`;
  }).join('\n');
}

// Anclas de las secciones, iguales en los dos idiomas y en el orden del texto (el pie enlaza a las tres primeras)
const ANCLAS = ['link', 'javascript', 'mcp', 'types', 'look', 'limits', 'license'];
function conAnclas(html) {
  let n = 0;
  const salida = html.replace(/<h2>/g, () => `<h2 id="${ANCLAS[n++]}">`);
  if (n !== ANCLAS.length) throw new Error(`La API tiene ${n} secciones y hay ${ANCLAS.length} anclas`);
  return salida;
}

function paginaApi(idioma, t) {
  const { titulo, descripcion, md } = API[idioma];
  const [, h1, lema, resto] = md.match(/^# (.+)\n\n> (.+)\n\n([\s\S]+)$/);
  const donde = rutaApi(idioma);
  return `${cabeza({ idioma, titulo, descripcion, donde, md: `${donde}index.md`, alternos: alternas(rutaApi, Object.keys(API), 'en'), propia: true, guion: 'comun' })}
<body>
  <header class="encabezado">
    <div>
      <p><a href="${ruta(idioma)}">${escapa(t.encabezado.replace(/\*/g, ''))}</a></p>
      <h1>${escapa(h1)}</h1>
      <p>${escapa(lema)}</p>
    </div>
    ${selector(t, idioma, rutaApi, POR_NOMBRE.filter(([c]) => API[c]))}
  </header>
  <main class="texto">
${conAnclas(aHtml(resto))}
  </main>
  ${pie(t, idioma, `${donde}index.md`)}
  ${copia(md)}
</body>
</html>
`;
}

export async function genera() {
  const f = {};
  const textos = Object.fromEntries(Object.keys(IDIOMAS).map((c) => [c, JSON.parse(lee(`src/idiomas/${c}.json`))]));
  for (const [c, t] of Object.entries(textos)) {
    const md = paginaMd(c, t);
    f[`${ruta(c).slice(1)}index.html`] = pagina(c, t, md);
    f[`${ruta(c).slice(1)}index.md`] = md;
  }
  for (const c of Object.keys(API)) {
    f[`${rutaApi(c).slice(1)}index.html`] = paginaApi(c, textos[c]);
    f[`${rutaApi(c).slice(1)}index.md`] = API[c].md;
  }

  const paginas = [...Object.keys(IDIOMAS).map(ruta), ...Object.keys(API).map(rutaApi)];
  f['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paginas.map((p) => `  <url><loc>${SITIO}${p}</loc></url>`).join('\n')}\n</urlset>\n`;
  f['robots.txt'] = `User-agent: *\nAllow: /\n\nSitemap: ${SITIO}/sitemap.xml\n\n# Para asistentes de IA: ${SITIO}/llms.txt\n`;
  f['llms.txt'] = `${LLMS}## Languages\n\n${POR_NOMBRE.map(([c, l]) => `- [${l.nombre}](${SITIO}${ruta(c)}index.md)`).join('\n')}\n`;
  f['llms-full.txt'] = `${LLMS}---\n\n${API.en.md}\n---\n\n${paginaMd('en', textos.en)}`;
  f['mcp.json'] = MCP_CONFIG;
  f['api/v1/schema.json'] = `${JSON.stringify(schema, null, 2)}\n`;

  const comun = { bundle: true, format: 'esm', minify: true, target: 'es2022', write: false, legalComments: 'none', absWorkingDir: RAIZ, outdir: 'x' };
  const [pagina_, deteccion, api, mcp] = await Promise.all([
    build({ ...comun, entryPoints: ['src/app.js', 'src/comun.js'], splitting: true, chunkNames: 'parte-[hash]' }),
    build({ ...comun, entryPoints: ['src/deteccion.js'], format: 'iife', define: { __CODIGOS__: JSON.stringify(Object.keys(IDIOMAS).map((c) => c.toLowerCase())) } }),
    build({ ...comun, entryPoints: { hazqr: 'src/api.js' }, conditions: ['browser'] }),
    build({ ...comun, entryPoints: ['src/mcp.js'], platform: 'node', target: 'node18', external: ['./hazqr.js'], define: { __VERSION__: JSON.stringify(version) } }),
  ]);
  for (const o of pagina_.outputFiles) f[`js/${o.path.split(/[\\/]/).pop()}`] = o.text;
  f['js/deteccion.js'] = deteccion.outputFiles[0].text;
  f['api/v1/hazqr.js'] = `/*! HazQR ${version} | MIT | ${SITIO}/licencias.txt */\n${api.outputFiles[0].text}`;
  f['mcp.tgz'] = gzipSync(tar([
    ['package.json', `${JSON.stringify({ name: 'hazqr', version, description: 'Free QR codes, drawn on your own computer: JavaScript module and MCP server', type: 'module', license, author, homepage: `${SITIO}/en/api/`, repository: 'github:fernandodilland/hazqr', exports: './hazqr.js', bin: { hazqr: 'mcp.js' }, engines: { node: '>=18' } }, null, 2)}\n`, '0000644'],
    ['hazqr.js', f['api/v1/hazqr.js'], '0000644'],
    ['mcp.js', mcp.outputFiles[0].text, '0000755'],
    ['README.md', API.en.md, '0000644'],
    ['LICENSE', lee('LICENSE'), '0000644'],
    ['THIRD-PARTY.txt', lee('public/licencias.txt'), '0000644'],
  ]), { level: 9 });
  return f;
}

if (process.argv[1] === import.meta.filename) {
  const f = await genera();
  const publica = join(RAIZ, 'public');
  const viejos = readdirSync(join(publica, 'js')).filter((n) => !f[`js/${n}`]);
  if (process.argv.includes('--revisa')) {
    const mal = Object.keys(f).filter((n) => !existsSync(join(publica, n)) || !Buffer.from(f[n]).equals(readFileSync(join(publica, n))));
    if (mal.length || viejos.length) { console.error(`public/ no está al día (npm run build): ${[...mal, ...viejos].join(', ')}`); process.exitCode = 1; }
  } else {
    for (const n of viejos) rmSync(join(publica, 'js', n));
    for (const [n, contenido] of Object.entries(f)) {
      mkdirSync(dirname(join(publica, n)), { recursive: true });
      writeFileSync(join(publica, n), contenido);
    }
    console.log(`${Object.keys(f).length} archivos`);
  }
}
